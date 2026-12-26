const { loadTestEnvironment } = require("./environment");

loadTestEnvironment();

const { sequelize } = require("../../../models");

beforeEach(async () => {
  await sequelize.truncate({ cascade: true, restartIdentity: true });
});

afterAll(async () => {
  await sequelize.close();
});
