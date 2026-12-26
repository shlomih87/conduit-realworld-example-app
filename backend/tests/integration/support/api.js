const { once } = require("events");
const app = require("../../../app");

/** Serves the app on a free port and returns a small JSON client for it. */
const startApi = async () => {
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const request = async (method, path, { token, body } = {}) => {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        ...(body !== undefined && { "Content-Type": "application/json" }),
        ...(token && { Authorization: `Token ${token}` }),
      },
      body: JSON.stringify(body),
    });
    return { status: response.status, body: await response.json() };
  };

  const close = async () => {
    server.close();
    server.closeAllConnections();
    await once(server, "close");
  };

  return { request, close };
};

module.exports = { startApi };
