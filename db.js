require('dotenv').config({ quiet: true });
const { Sequelize } = require('sequelize');

// Единственное подключение к PostgreSQL. Параметры берутся из файла .env
const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 5432,
    dialect: 'postgres',
    logging: false
  }
);

module.exports = sequelize;
