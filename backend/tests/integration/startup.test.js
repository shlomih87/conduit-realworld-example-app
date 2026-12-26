const { spawn } = require("child_process");
const path = require("path");
const { Article, sequelize } = require("../../models");
const prepareDatabase = require("../../database/prepareDatabase");
const { assertTestDatabase } = require("./support/environment");

const LISTENING = "Server running";

/** Runs the real entry point until it listens (then stops it) or exits. */
const runServer = (env = {}) =>
  new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ["index.js"], {
      cwd: path.join(__dirname, "../.."),
      env: { ...process.env, PORT: "0", ...env },
    });
    let output = "";
    let listened = false;
    const onData = (data) => {
      output += data;
      if (!listened && output.includes(LISTENING)) {
        listened = true;
        child.kill();
      }
    };
    child.stdout.on("data", onData);
    child.stderr.on("data", onData);
    child.on("error", reject);
    child.on("close", (exitCode) => resolve({ exitCode, listened, output }));
  });

describe("Server startup", () => {
  it("keeps columns that are not in the models, with their data", async () => {
    await sequelize.query('ALTER TABLE "Articles" ADD COLUMN "legacy" TEXT');
    try {
      await Article.create({ slug: "a", title: "A" });
      await sequelize.query(`UPDATE "Articles" SET "legacy" = 'kept'`);

      const { listened, output } = await runServer();

      expect(listened, output).toBe(true);
      const [rows] = await sequelize.query('SELECT "legacy" FROM "Articles"');
      expect(rows).toEqual([{ legacy: "kept" }]);
    } finally {
      await sequelize.query('ALTER TABLE "Articles" DROP COLUMN "legacy"');
    }
  });

  it("adds missing columns before listening", async () => {
    await sequelize.query('ALTER TABLE "Articles" DROP COLUMN "body"');
    try {
      const { listened, output } = await runServer();

      expect(listened, output).toBe(true);
      const columns = await sequelize
        .getQueryInterface()
        .describeTable("Articles");
      expect(columns).toHaveProperty("body");
    } finally {
      await prepareDatabase(sequelize);
    }
  });

  it("exits without listening when a schema change fails", async () => {
    await sequelize.query('ALTER TABLE "Articles" DROP COLUMN "body"');
    try {
      const { exitCode, listened, output } = await runServer({
        PGOPTIONS: "-c default_transaction_read_only=on",
      });

      expect(output).toContain("read-only transaction");
      expect(listened).toBe(false);
      expect(exitCode).toBe(1);
    } finally {
      await prepareDatabase(sequelize);
    }
  });

  it("exits without listening when the database is unreachable", async () => {
    const { exitCode, listened, output } = await runServer({
      TEST_DB_NAME: "conduit_missing_test",
    });

    expect(output).toContain("does not exist");
    expect(listened).toBe(false);
    expect(exitCode).toBe(1);
  });
});

describe("Test database guard", () => {
  it.each([
    ["missing", {}],
    ["without the _test suffix", { TEST_DB_NAME: "conduit" }],
    ["shared with dev", { TEST_DB_NAME: "x_test", DEV_DB_NAME: "x_test" }],
  ])("rejects a name that is %s", (_, env) => {
    expect(() => assertTestDatabase(env)).toThrow("TEST_DB_NAME must");
  });

  it("accepts a separate _test database", () => {
    expect(() =>
      assertTestDatabase({ TEST_DB_NAME: "x_test", DEV_DB_NAME: "x" }),
    ).not.toThrow();
  });
});
