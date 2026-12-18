const pool = require("../config/db");

const HORARIOS = [
  "10:00",
  "10:45",
  "11:30",
  "12:15",
  "13:00",
  "13:45",
  "14:30",
  "15:15",
  "16:00",
  "16:45",
  "17:30",
  "18:15",
  "19:30",
];

// VALIDAR FECHA

function fechaValida(fecha) {
  if (
    typeof fecha !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(fecha)
  ) {
    return false;
  }

  const dia = new Date(`${fecha}T00:00:00Z`);

  return (
    !Number.isNaN(dia.getTime()) &&
    dia.toISOString().slice(0, 10) === fecha
  );
}

// OBTENER CONFIGURACIÓN

async function obtenerConfiguracion(req, res) {
  try {
    const resultado = await pool.query(
      `SELECT
         dias,
         horarios,
         ARRAY(
           SELECT fecha::text
           FROM unnest(fechas_bloqueadas) AS fecha
           ORDER BY fecha
         ) AS fechas_bloqueadas
       FROM configuracion_agenda
       WHERE id = 1`
    );

    if (!resultado.rows.length) {
      return res.status(404).json({
        error: "Configuración no encontrada",
      });
    }

    res.set("Cache-Control", "no-store");

    return res.json({
      configuracion: resultado.rows[0],
    });

  } catch (error) {
    console.error(
      "Error al obtener configuración:",
      error
    );

    return res.status(500).json({
      error: "No se pudo cargar la configuración",
    });
  }
}

// GUARDAR CONFIGURACIÓN

async function guardarConfiguracion(req, res) {
  try {
    const {
      dias,
      horarios,
      fechas_bloqueadas,
    } = req.body || {};

    if (
      !Array.isArray(dias) ||
      dias.length > 6 ||
      !dias.every(
        (dia) =>
          Number.isInteger(dia) &&
          dia >= 1 &&
          dia <= 6
      ) ||
      !Array.isArray(horarios) ||
      horarios.length > HORARIOS.length ||
      !horarios.every(
        (hora) => HORARIOS.includes(hora)
      ) ||
      !Array.isArray(fechas_bloqueadas) ||
      fechas_bloqueadas.length > 366 ||
      !fechas_bloqueadas.every(fechaValida)
    ) {
      return res.status(400).json({
        error: "La configuración contiene datos inválidos",
      });
    }

    const diasUnicos = [
      ...new Set(dias),
    ].sort((a, b) => a - b);

    const horariosUnicos = [
      ...new Set(horarios),
    ].sort();

    const fechasUnicas = [
      ...new Set(fechas_bloqueadas),
    ].sort();

    const resultado = await pool.query(
      `UPDATE configuracion_agenda
       SET dias = $1,
           horarios = $2,
           fechas_bloqueadas = $3
       WHERE id = 1`,
      [
        diasUnicos,
        horariosUnicos,
        fechasUnicas,
      ]
    );

    if (!resultado.rowCount) {
      return res.status(404).json({
        error: "Configuración no encontrada",
      });
    }

    return res.json({
      mensaje: "Configuración guardada correctamente",

      configuracion: {
        dias: diasUnicos,
        horarios: horariosUnicos,
        fechas_bloqueadas: fechasUnicas,
      },
    });

  } catch (error) {
    console.error(
      "Error al guardar configuración:",
      error
    );

    return res.status(500).json({
      error: "No se pudo guardar la configuración",
    });
  }
}

module.exports = {
  obtenerConfiguracion,
  guardarConfiguracion,
};