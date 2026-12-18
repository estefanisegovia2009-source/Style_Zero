require("dotenv").config();

const express = require("express");
const cors = require("cors");

const pool = require("./config/db");

const turnoRoutes = require("./routes/turnoRoutes");
const adminRoutes = require("./routes/adminRoutes");
const productoRoutes = require("./routes/productoRoutes");
const clienteRoutes = require("./routes/clienteRoutes");

const app = express();

if (!process.env.CLIENTE_JWT_SECRET ||
    process.env.CLIENTE_JWT_SECRET.length < 64) {
  throw new Error("Falta configurar CLIENTE_JWT_SECRET");
}

// CONFIGURACIÓN

app.use(
  cors({
    origin:
      process.env.FRONTEND_URL ||
      "http://localhost:5173",
  })
);

app.use(express.json());

// ESTADO DEL BACKEND

app.get("/api/health", (_req, res) => {
  res.json({
    mensaje: "Backend funcionando",
  });
});

// SERVICIOS PÚBLICOS

app.get("/api/servicios", async (_req, res) => {
  try {
    const resultado = await pool.query(
      `SELECT id, nombre, precio, duracion
       FROM servicios
       WHERE activo = TRUE
       ORDER BY id ASC`
    );

    res.set("Cache-Control", "no-store");

    return res.json({
      servicios: resultado.rows,
    });

  } catch (error) {
    console.error(
      "Error al consultar servicios:",
      error
    );

    return res.status(500).json({
      error: "Error al consultar servicios",
    });
  }
});

// RUTAS DE CLIENTES

app.use("/api/clientes", clienteRoutes);

// RUTAS DE PRODUCTOS

app.use("/api", productoRoutes);

// RUTAS DEL ADMINISTRADOR

app.use("/api/admin", adminRoutes);

// RUTAS PÚBLICAS DE RESERVAS

app.use("/api", turnoRoutes);

module.exports = app;