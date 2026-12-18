const express = require("express");

const verificarCliente = require(
  "../middlewares/clienteAuthMiddleware"
);

const {
  obtenerDisponibilidad,
  crearTurno,
  obtenerTurno,
  modificarTurno,
  cancelarTurno,
} = require("../controllers/turnoController");

const router = express.Router();

// AUTENTICACIÓN OPCIONAL

function clienteOpcional(req, res, next) {
  if (!req.headers.authorization) {
    return next();
  }

  return verificarCliente(req, res, next);
}

// CONSULTAR DISPONIBILIDAD

router.get("/disponibilidad", obtenerDisponibilidad);

// RESERVAR TURNO

router.post(
  "/turnos",
  clienteOpcional,
  crearTurno
);

// CONSULTAR RESERVA

router.get("/turnos/:token", obtenerTurno);

// MODIFICAR RESERVA

router.put("/turnos/:token", modificarTurno);

// CANCELAR RESERVA

router.patch(
  "/turnos/:token/cancelar",
  cancelarTurno
);

module.exports = router;