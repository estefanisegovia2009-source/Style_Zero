const express = require("express");

const {
  obtenerDisponibilidad,
  crearTurno,
  obtenerTurno,
  modificarTurno,
  cancelarTurno,
} = require("../controllers/turnoController");

const router = express.Router();

// Consultar horarios disponibles
router.get("/disponibilidad", obtenerDisponibilidad);

// Reservar un turno
router.post("/turnos", crearTurno);

// Consultar una reserva
router.get("/turnos/:token", obtenerTurno);

// Modificar fecha y horario
router.put("/turnos/:token", modificarTurno);

// Cancelar una reserva
router.patch("/turnos/:token/cancelar", cancelarTurno);

module.exports = router;