const pool = require("../config/db");

// HORARIOS DE ATENCIÓN

const HORARIOS_ADMIN = [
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

// CONSULTAR AGENDA

async function obtenerTurnosAdmin(req, res) {
  try {
    const { fecha } = req.query;

    if (!fecha || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
      return res.status(400).json({
        error: "Seleccioná una fecha válida",
      });
    }

    const resultado = await pool.query(
      `SELECT
         t.id,
         t.cliente_nombre AS nombre,
         t.cliente_telefono AS telefono,
         TO_CHAR(t.fecha, 'YYYY-MM-DD') AS fecha,
         TO_CHAR(t.hora, 'HH24:MI') AS hora,
         t.estado,
         s.nombre AS servicio,
         COALESCE(t.precio_reservado, s.precio) AS precio,
         s.duracion
       FROM turnos t
       JOIN servicios s ON t.servicio_id = s.id
       WHERE t.fecha = $1
       ORDER BY t.hora ASC`,
      [fecha]
    );

    const turnos = resultado.rows;

    const confirmados = turnos.filter(
      (t) => t.estado === "CONFIRMADO"
    );

    const cancelados = turnos.filter(
      (t) => t.estado === "CANCELADO"
    );

    const realizados = turnos.filter(
      (t) => t.estado === "REALIZADO"
    );

    const ingresosPrevistos = confirmados.reduce(
      (total, t) => total + Number(t.precio),
      0
    );

    const ingresosRealizados = realizados.reduce(
      (total, t) => total + Number(t.precio),
      0
    );

    res.set("Cache-Control", "no-store");

    return res.json({
      fecha,

      turnos: turnos.filter(
        (turno) => turno.estado !== "CANCELADO"
      ),

      resumen: {
        confirmados: confirmados.length,
        cancelados: cancelados.length,
        realizados: realizados.length,
        ingresosPrevistos,
        ingresosRealizados,
      },
    });

  } catch (error) {
    console.error("Error al consultar agenda:", error);

    return res.status(500).json({
      error: "Error al consultar los turnos",
    });
  }
}

// MARCAR TURNO COMO REALIZADO O CANCELADO

async function cambiarEstadoTurno(req, res) {
  const { id } = req.params;
  const { estado } = req.body || {};

  if (!/^\d+$/.test(id)) {
    return res.status(400).json({
      error: "Turno inválido",
    });
  }

  if (!["REALIZADO", "CANCELADO"].includes(estado)) {
    return res.status(400).json({
      error: "Estado inválido",
    });
  }

  try {
    const resultado = await pool.query(
      `UPDATE turnos
       SET estado = $1,
           actualizado_en = NOW(),
           realizado_en = CASE
             WHEN $1 = 'REALIZADO' THEN NOW()
             ELSE realizado_en
           END,
           cancelado_en = CASE
             WHEN $1 = 'CANCELADO' THEN NOW()
             ELSE cancelado_en
           END
       WHERE id = $2
         AND estado = 'CONFIRMADO'
         AND (
           $1 = 'CANCELADO'
           OR fecha + hora <=
             (NOW() AT TIME ZONE 'America/Argentina/Buenos_Aires')
         )
       RETURNING id, estado`,
      [estado, id]
    );

    if (resultado.rows.length === 0) {
      return res.status(409).json({
        error: "El turno no está disponible para esta acción",
      });
    }

    return res.json({
      mensaje:
        estado === "REALIZADO"
          ? "Corte registrado como realizado"
          : "Turno cancelado correctamente",

      turno: resultado.rows[0],
    });

  } catch (error) {
    console.error("Error al cambiar estado:", error);

    return res.status(500).json({
      error: "Error al actualizar el turno",
    });
  }
}

// REPROGRAMAR TURNO

async function reprogramarTurnoAdmin(req, res) {
  const { id } = req.params;
  const { fecha, hora } = req.body || {};

  if (!/^\d+$/.test(id)) {
    return res.status(400).json({
      error: "Turno inválido",
    });
  }

  if (
    typeof fecha !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(fecha) ||
    !HORARIOS_ADMIN.includes(hora)
  ) {
    return res.status(400).json({
      error: "Fecha u horario inválido",
    });
  }

  const dia = new Date(`${fecha}T00:00:00Z`);

  if (
    Number.isNaN(dia.getTime()) ||
    dia.toISOString().slice(0, 10) !== fecha ||
    dia.getUTCDay() === 0
  ) {
    return res.status(400).json({
      error: "Fecha inválida o barbería cerrada",
    });
  }

  try {
    const resultado = await pool.query(
      `UPDATE turnos
       SET fecha = $1,
           hora = $2,
           actualizado_en = NOW(),
           recordatorio_enviado = FALSE
       WHERE id = $3
         AND estado = 'CONFIRMADO'
         AND ($1::date + $2::time) >
           (NOW() AT TIME ZONE 'America/Argentina/Buenos_Aires')
       RETURNING id, fecha, hora, estado`,
      [fecha, hora, id]
    );

    if (resultado.rows.length === 0) {
      return res.status(409).json({
        error: "No se puede reprogramar ese turno",
      });
    }

    return res.json({
      mensaje: "Turno reprogramado correctamente",
      turno: resultado.rows[0],
    });

  } catch (error) {

    if (error.message === "AGENDA_CERRADA") {
      return res.status(409).json({
        error: "La barbería no atiende en esa fecha u horario",
      });
    }

    if (error.code === "23505") {
      return res.status(409).json({
        error: "Ese horario ya está reservado",
      });
    }

    console.error("Error al reprogramar:", error);

    return res.status(500).json({
      error: "Error al reprogramar el turno",
    });
  }
}

// CONSULTAR CLIENTES E HISTORIAL SIN EMAIL

async function obtenerClientes(req, res) {
  try {
    const resultado = await pool.query(
      `SELECT
         (
           ARRAY_AGG(
             cliente_nombre
             ORDER BY created_at DESC, id DESC
           )
         )[1] AS nombre,

         cliente_telefono AS telefono,

         COUNT(*)::int AS total_turnos,

         COUNT(*) FILTER (
           WHERE estado = 'REALIZADO'
         )::int AS cortes_realizados,

         COUNT(*) FILTER (
           WHERE estado = 'CANCELADO'
         )::int AS cancelaciones,

         TO_CHAR(
           MAX(fecha) FILTER (
             WHERE estado = 'REALIZADO'
           ),
           'YYYY-MM-DD'
         ) AS ultima_visita

       FROM turnos

       WHERE cliente_telefono IS NOT NULL
         AND TRIM(cliente_telefono) <> ''

       GROUP BY cliente_telefono

       ORDER BY nombre ASC`
    );

    res.set("Cache-Control", "no-store");

    return res.json({
      clientes: resultado.rows,
    });

  } catch (error) {
    console.error("Error al consultar clientes:", error);

    return res.status(500).json({
      error: "Error al consultar los clientes",
    });
  }
}

// CONSULTAR TODOS LOS SERVICIOS

async function obtenerServiciosAdmin(req, res) {
  try {
    const resultado = await pool.query(
      `SELECT
         id,
         nombre,
         precio,
         duracion,
         activo
       FROM servicios
       ORDER BY id ASC`
    );

    res.set("Cache-Control", "no-store");

    return res.json({
      servicios: resultado.rows,
    });

  } catch (error) {
    console.error("Error al consultar servicios:", error);

    return res.status(500).json({
      error: "Error al consultar servicios",
    });
  }
}

// VALIDAR DATOS DEL SERVICIO

function servicioValido(datos) {
  return (
    typeof datos.nombre === "string" &&
    datos.nombre.trim().length > 0 &&
    datos.nombre.trim().length <= 100 &&
    typeof datos.precio === "number" &&
    Number.isFinite(datos.precio) &&
    datos.precio > 0 &&
    datos.precio <= 9999999999 &&
    Number.isInteger(datos.duracion) &&
    datos.duracion >= 5 &&
    datos.duracion <= 45 &&
    typeof datos.activo === "boolean"
  );
}

// CREAR NUEVO SERVICIO

async function crearServicioAdmin(req, res) {
  const datos = req.body || {};

  if (!servicioValido(datos)) {
    return res.status(400).json({
      error: "Completá correctamente los datos del servicio",
    });
  }

  try {
    const resultado = await pool.query(
      `INSERT INTO servicios
        (nombre, precio, duracion, activo)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        datos.nombre.trim(),
        datos.precio,
        datos.duracion,
        datos.activo,
      ]
    );

    return res.status(201).json({
      mensaje: "Servicio creado correctamente",
      servicio: resultado.rows[0],
    });

  } catch (error) {
    console.error("Error al crear servicio:", error);

    return res.status(500).json({
      error: "No se pudo crear el servicio",
    });
  }
}

// EDITAR SERVICIO Y PRECIO

async function actualizarServicioAdmin(req, res) {
  const { id } = req.params;
  const datos = req.body || {};

  if (!/^\d+$/.test(id) || !servicioValido(datos)) {
    return res.status(400).json({
      error: "Datos del servicio inválidos",
    });
  }

  try {
    const resultado = await pool.query(
      `UPDATE servicios
       SET nombre = $1,
           precio = $2,
           duracion = $3,
           activo = $4
       WHERE id = $5
       RETURNING *`,
      [
        datos.nombre.trim(),
        datos.precio,
        datos.duracion,
        datos.activo,
        id,
      ]
    );

    if (resultado.rows.length === 0) {
      return res.status(404).json({
        error: "Servicio no encontrado",
      });
    }

    return res.json({
      mensaje: "Servicio actualizado correctamente",
      servicio: resultado.rows[0],
    });

  } catch (error) {
    console.error("Error al actualizar servicio:", error);

    return res.status(500).json({
      error: "No se pudo actualizar el servicio",
    });
  }
}

// EXPORTAR FUNCIONES

module.exports = {
  obtenerTurnosAdmin,
  cambiarEstadoTurno,
  reprogramarTurnoAdmin,
  obtenerClientes,
  obtenerServiciosAdmin,
  crearServicioAdmin,
  actualizarServicioAdmin,
};