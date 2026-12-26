require("dotenv").config();
const env = process.env.NODE_ENV || "development";
const PORT = process.env.PORT || 3001;
const app = require("./app");
const prepareDatabase = require("./database/prepareDatabase");
const { sequelize } = require("./models");

(async () => {
  try {
    await prepareDatabase(sequelize);
    console.log(`Connection with ${env} database has been established.`);
  } catch (error) {
    console.error("Unable to prepare the database:", error);
    process.exit(1);
  }

  app.listen(PORT, (error) => {
    if (error) throw error;
    console.log(`Server running on http://localhost:${PORT}`);
  });
})();
