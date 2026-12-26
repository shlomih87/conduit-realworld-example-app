const path = require("path");

const assertTestDatabase = ({ TEST_DB_NAME, DEV_DB_NAME }) => {
  if (!TEST_DB_NAME?.endsWith("_test")) {
    throw new Error(
      "Integration tests erase their database: TEST_DB_NAME must be set in backend/.env and end in _test",
    );
  }
  if (TEST_DB_NAME === DEV_DB_NAME) {
    throw new Error(
      "Integration tests erase their database: TEST_DB_NAME must differ from DEV_DB_NAME",
    );
  }
};

// Call before requiring the app: models and helper/jwt.js read these on load.
const loadTestEnvironment = () => {
  require("dotenv").config({
    path: path.join(__dirname, "../../../.env"),
    quiet: true,
  });
  process.env.NODE_ENV = "test";
  process.env.JWT_KEY = "integration-test-key";
  assertTestDatabase(process.env);
};

module.exports = { assertTestDatabase, loadTestEnvironment };
