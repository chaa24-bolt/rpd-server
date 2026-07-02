require("dotenv").config();

const { Pool } = require("pg");

const pool = new Pool({
  user: process.env.DB_USER || "postgres",
  host: process.env.DB_HOST || "127.0.0.1",
  database: process.env.DB_NAME || "Rpd",
  password: process.env.DB_PASSWORD || "12345",
  port: parseInt(process.env.DB_PORT || "5432", 10),
});

module.exports = { pool };