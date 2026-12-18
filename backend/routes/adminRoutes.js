const express = require("express");

const verificarAdmin = require("../middlewares/authMiddleware");

const {
  obtenerTurnosAdmin,
  cambiarEstadoTurno,
  reprogramarTurnoAdmin,
  obtenerClientes,
  obtenerServiciosAdmin,
  crearServicioAdmin,
  actualizarServicioAdmin,
} = require("../controllers/adminController");

const {
  crearTurno,
} = require("../controllers/turnoController");

const {
  obtenerConfiguracion,
  guardarConfiguracion,
} = require("../controllers/configuracionController");

const router = express.Router();

router.use(verificarAdmin);

// PERFIL

router.get("/perfil", (req, res) => {
  res.set("Cache-Control", "no-store");

  res.json({
    administrador: req.admin,
  });
});

// TURNOS

router.get("/turnos", obtenerTurnosAdmin);

router.post("/turnos", crearTurno);

router.patch(
  "/turnos/:id/estado",
  cambiarEstadoTurno
);

router.put(
  "/turnos/:id/reprogramar",
  reprogramarTurnoAdmin
);

// CLIENTES

router.get("/clientes", obtenerClientes);

// SERVICIOS Y PRECIOS

router.get("/servicios", obtenerServiciosAdmin);

router.post("/servicios", crearServicioAdmin);

router.put(
  "/servicios/:id",
  actualizarServicioAdmin
);

// CONFIGURACIÓN

router.get(
  "/configuracion",
  obtenerConfiguracion
);

router.put(
  "/configuracion",
  guardarConfiguracion
);

module.exports = router;