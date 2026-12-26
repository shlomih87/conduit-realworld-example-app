const { startApi } = require("./support/api");
const { User, sequelize } = require("../../models");

describe("API", () => {
  let api;

  beforeAll(async () => {
    api = await startApi();
  });

  afterAll(async () => {
    await api.close();
  });

  const signUp = () =>
    api.request("POST", "/api/users", {
      body: {
        user: { username: "ann", email: "ann@example.com", password: "secret" },
      },
    });

  it("runs against the PostgreSQL test database", async () => {
    const [[row]] = await sequelize.query(
      "SELECT current_database() AS name, version() AS version",
    );

    expect(row.name).toBe(process.env.TEST_DB_NAME);
    expect(row.version).toMatch(/^PostgreSQL/);
  });

  it("registers a user, stores it and accepts its token", async () => {
    const created = await signUp();
    expect(created.status).toBe(201);
    expect(await User.count()).toBe(1);

    const current = await api.request("GET", "/api/user", {
      token: created.body.user.token,
    });
    expect(current.status).toBe(200);
    expect(current.body.user.username).toBe("ann");
  });

  it("starts each test with empty tables", async () => {
    expect(await User.count()).toBe(0);

    const { status, body } = await api.request("GET", "/api/articles");
    expect(status).toBe(200);
    expect(body).toEqual({ articles: [], articlesCount: 0 });
  });

  it("answers unknown routes and missing articles with 404", async () => {
    const route = await api.request("GET", "/api/nope");
    expect(route.status).toBe(404);
    expect(route.body).toEqual({ errors: { body: ["Not found"] } });

    const article = await api.request("GET", "/api/articles/nope");
    expect(article.status).toBe(404);
    expect(article.body).toEqual({ errors: { body: ["Article not found "] } });
  });
});
