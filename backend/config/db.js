
const path = require("path");
const fs = require("fs");

require("dotenv").config({
  path: path.join(__dirname, "../.env"),
});

const { Pool } = require("pg");

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,

  ssl: {
    rejectUnauthorized: true,
    ca: fs.readFileSync(
      path.join(__dirname, "../prod-ca-2021.crt"),
      "utf8"
    ),
  },

  max: 5,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

pool.query("SELECT NOW()")
  .then(() => {
    console.log("Conexion exitosa con Supabase");
    console.log("Base de datos:", process.env.DB_NAME);
  })
  .catch((error) => {
    console.error(
      "Error al conectar con Supabase:",
      error.message
    );
  });

pool.on("error", (error) => {
  console.error("Error de PostgreSQL:", error.message);
});

module.exports = pool;
