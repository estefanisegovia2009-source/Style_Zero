const express = require("express");
const { rateLimit } = require("express-rate-limit");

const verificarCliente = require(
  "../middlewares/clienteAuthMiddleware"
);

const {
  registrarCliente,
  iniciarSesion,
  obtenerPerfil,
  obtenerMisTurnos,
} = require("../controllers/clienteController");

const router = express.Router();

// LIMITAR INTENTOS DE INICIO DE SESIÓN

const limitarIntentos = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: "Demasiados intentos. Intentá más tarde",
  },
});

// REGISTRAR CLIENTE

router.post(
  "/registro",
  limitarIntentos,
  registrarCliente
);

// INICIAR SESIÓN

router.post(
  "/login",
  limitarIntentos,
  iniciarSesion
);

// CONSULTAR PERFIL

router.get(
  "/perfil",
  verificarCliente,
  obtenerPerfil
);

// CONSULTAR MIS TURNOS

router.get(
  "/turnos",
  verificarCliente,
  obtenerMisTurnos
);

// EXPORTAR RUTAS

module.exports = router;