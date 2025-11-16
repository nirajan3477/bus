const { Sequelize } = require('sequelize');

const dbUrl = process.env.DATABASE_URL;
if (!dbUrl) {
  console.error('DATABASE_URL missing in env');
  process.exit(1);
}

// Determine if we need SSL (only for external databases)
const isLocal = dbUrl.includes('localhost') || dbUrl.includes('db:');
const dialectOptions = isLocal ? {} : {
  ssl: { require: true, rejectUnauthorized: false }
};

const sequelize = new Sequelize(dbUrl, {
  dialect: 'postgres',
  logging: false,
  dialectOptions
});

async function testDb() {
  await sequelize.authenticate();
}

module.exports = { sequelize, testDb };
