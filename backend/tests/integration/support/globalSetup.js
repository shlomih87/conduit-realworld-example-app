import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

const createDatabaseIfMissing = async () => {
  const { Client } = require("pg");
  const name = process.env.TEST_DB_NAME;
  const client = new Client({
    host: process.env.TEST_DB_HOSTNAME,
    user: process.env.TEST_DB_USERNAME,
    password: process.env.TEST_DB_PASSWORD,
    database: "postgres",
  });

  await client.connect();
  try {
    const { rowCount } = await client.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [name],
    );
    if (!rowCount) {
      await client.query(`CREATE DATABASE ${client.escapeIdentifier(name)}`);
    }
  } finally {
    await client.end();
  }
};

export const setup = async () => {
  require("./environment").loadTestEnvironment();
  await createDatabaseIfMissing();

  const { sequelize } = require("../../../models");
  try {
    await sequelize.sync({ force: true });
  } finally {
    await sequelize.close();
  }
};
