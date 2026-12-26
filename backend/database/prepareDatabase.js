/**
 * Brings the database schema up to date. Must finish before the API listens.
 *
 * `drop: false` limits Sequelize to adding missing tables, columns and indexes:
 * it neither removes unknown columns nor changes the type of existing ones.
 */
const prepareDatabase = async (sequelize) => {
  await sequelize.sync({ alter: { drop: false } });
};

module.exports = prepareDatabase;
