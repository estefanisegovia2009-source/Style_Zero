const pool = require("../config/db");

const {
  enviarEmailNuevoTurno,
  enviarWhatsAppNuevoTurno,
  enviarWhatsAppConfirmacionCliente,
} = require("../services/notificacionService");

// HORARIOS DE ATENCIÓN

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

// FECHA ACTUAL EN ARGENTINA

function fechaHoyArgentina() {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Buenos_Aires",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const valor = (tipo) =>
    partes.find((parte) => parte.type === tipo).value;

  return `${valor("year")}-${valor("month")}-${valor("day")}`;
}

// VALIDAR FECHA

function fechaEsValida(fecha) {
  if (
    typeof fecha !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(fecha)
  ) {
    return false;
  }

  const [anio, mes, dia] = fecha.split("-").map(Number);

  const fechaUTC = new Date(Date.UTC(anio, mes - 1, dia));

  return (
    fechaUTC.getUTCFullYear() === anio &&
    fechaUTC.getUTCMonth() === mes - 1 &&
    fechaUTC.getUTCDate() === dia
  );
}

// COMPROBAR HORARIOS PASADOS

function horaYaPaso(fecha, hora) {
  if (fecha !== fechaHoyArgentina()) return false;

  const ahora = new Intl.DateTimeFormat("en-GB", {
    timeZone: "America/Argentina/Buenos_Aires",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date());

  const [horasActuales, minutosActuales] =
    ahora.split(":").map(Number);

  const [horasTurno, minutosTurno] =
    hora.split(":").map(Number);

  const totalActual =
    horasActuales * 60 + minutosActuales;

  const totalTurno =
    horasTurno * 60 + minutosTurno;

  return totalTurno <= totalActual;
}

// CONSULTAR CONFIGURACIÓN DE LA BARBERÍA

async function obtenerHorariosHabilitados(fecha) {
  const resultado = await pool.query(
    `SELECT horarios
     FROM configuracion_agenda
     WHERE id = 1
       AND EXTRACT(DOW FROM $1::date)::integer = ANY(dias)
       AND NOT ($1::date = ANY(fechas_bloqueadas))`,
    [fecha]
  );

  const horariosConfigurados =
    resultado.rows[0]?.horarios || [];

  return HORARIOS.filter(
    (hora) => horariosConfigurados.includes(hora)
  );
}

// CONSULTAR DISPONIBILIDAD

async function obtenerDisponibilidad(req, res) {
  try {
    const { fecha } = req.query;

    if (!fechaEsValida(fecha)) {
      return res.status(400).json({
        error: "La fecha no es válida",
      });
    }

    if (fecha < fechaHoyArgentina()) {
      return res.status(400).json({
        error: "No se pueden reservar fechas anteriores a hoy",
      });
    }

    res.set("Cache-Control", "no-store");

    // CONSULTAR HORARIOS HABILITADOS

    const horariosHabilitados =
      await obtenerHorariosHabilitados(fecha);

    if (horariosHabilitados.length === 0) {
      return res.json({
        fecha,
        horarios: [],
      });
    }

    // CONSULTAR HORARIOS OCUPADOS

    const resultado = await pool.query(
      `SELECT TO_CHAR(hora, 'HH24:MI') AS hora
       FROM turnos
       WHERE fecha = $1
         AND barbero_id = 1
         AND estado <> 'CANCELADO'`,
      [fecha]
    );

    const ocupados = new Set(
      resultado.rows.map((fila) => fila.hora)
    );

    let horarios = horariosHabilitados.filter(
      (hora) => !ocupados.has(hora)
    );

    if (fecha === fechaHoyArgentina()) {
      horarios = horarios.filter(
        (hora) => !horaYaPaso(fecha, hora)
      );
    }

    return res.json({
      fecha,
      horarios,
    });

  } catch (error) {
    console.error(
      "Error al obtener disponibilidad:",
      error
    );

    return res.status(500).json({
      error: "Error al obtener disponibilidad",
    });
  }
}

// CREAR NUEVO TURNO

async function crearTurno(req, res) {
  const {
    servicio_id,
    fecha,
    hora,
    nombre: nombreInvitado,
    telefono: telefonoInvitado,
  } = req.body || {};

  // UTILIZAR DATOS DE LA CUENTA SI HAY SESIÓN

  const nombre = req.cliente
    ? req.cliente.nombre
    : nombreInvitado;

  const telefono = req.cliente
    ? req.cliente.telefono
    : telefonoInvitado;

  const clienteCuentaId = req.cliente?.id ?? null;

  // VALIDAR DATOS

  if (
    !servicio_id ||
    !fecha ||
    !hora ||
    !nombre ||
    !telefono
  ) {
    return res.status(400).json({
      error: "Completá todos los datos",
    });
  }

  if (
    typeof nombre !== "string" ||
    !nombre.trim() ||
    typeof telefono !== "string" ||
    !/^\+\d{10,15}$/.test(telefono)
  ) {
    return res.status(400).json({
      error: "Ingresá un nombre y WhatsApp válidos",
    });
  }

  if (
    !Number.isInteger(Number(servicio_id)) ||
    Number(servicio_id) <= 0
  ) {
    return res.status(400).json({
      error: "Servicio inválido",
    });
  }

  if (!fechaEsValida(fecha)) {
    return res.status(400).json({
      error: "La fecha no es válida",
    });
  }

  if (fecha < fechaHoyArgentina()) {
    return res.status(400).json({
      error: "No se puede reservar una fecha anterior a hoy",
    });
  }

  if (!HORARIOS.includes(hora)) {
    return res.status(400).json({
      error: "El horario no es válido",
    });
  }

  if (horaYaPaso(fecha, hora)) {
    return res.status(400).json({
      error: "Ese horario ya pasó",
    });
  }

  try {

    // COMPROBAR CONFIGURACIÓN DE LA BARBERÍA

    const horariosHabilitados =
      await obtenerHorariosHabilitados(fecha);

    if (!horariosHabilitados.includes(hora)) {
      return res.status(409).json({
        error: "La barbería no atiende en esa fecha u horario",
      });
    }

    // COMPROBAR SERVICIO ACTIVO

    const servicioResult = await pool.query(
      `SELECT id, nombre, precio, duracion
       FROM servicios
       WHERE id = $1 AND activo = TRUE`,
      [servicio_id]
    );

    if (servicioResult.rows.length === 0) {
      return res.status(404).json({
        error: "Servicio no encontrado o desactivado",
      });
    }

    const servicio = servicioResult.rows[0];

    // COMPROBAR HORARIO DISPONIBLE

    const ocupado = await pool.query(
      `SELECT id
       FROM turnos
       WHERE barbero_id = 1
         AND fecha = $1
         AND hora = $2
         AND estado <> 'CANCELADO'`,
      [fecha, hora]
    );

    if (ocupado.rows.length > 0) {
      return res.status(409).json({
        error: "Ese horario ya está reservado",
      });
    }

    // GUARDAR RESERVA Y VINCULAR CUENTA DEL CLIENTE

    const resultado = await pool.query(
      `INSERT INTO turnos
         (
           usuario_id,
           cliente_cuenta_id,
           barbero_id,
           servicio_id,
           fecha,
           hora,
           estado,
           cliente_nombre,
           cliente_telefono,
           cliente_email
         )
       SELECT
         NULL,
         $6,
         1,
         id,
         $2::date,
         $3::time,
         'CONFIRMADO',
         $4,
         $5,
         NULL
       FROM servicios
       WHERE id = $1
         AND activo = TRUE
       RETURNING *`,
      [
        servicio_id,
        fecha,
        hora,
        nombre.trim(),
        telefono,
        clienteCuentaId,
      ]
    );

    if (resultado.rows.length === 0) {
      return res.status(409).json({
        error: "El servicio ya no está disponible",
      });
    }

    const turno = resultado.rows[0];

    // DATOS PARA LAS NOTIFICACIONES

    const datosTurno = {
      nombre: nombre.trim(),
      telefono,
      email: null,
      fecha,
      hora,
      servicio: servicio.nombre,
      precio: turno.precio_reservado ?? servicio.precio,
      token_gestion: turno.token_gestion,
    };

    // NOTIFICACIONES AL BARBERO Y AL CLIENTE

    const envios = await Promise.allSettled([
      Promise.resolve().then(() =>
        enviarEmailNuevoTurno(datosTurno)
      ),

      Promise.resolve().then(() =>
        enviarWhatsAppNuevoTurno(datosTurno)
      ),

      Promise.resolve().then(() =>
        enviarWhatsAppConfirmacionCliente(datosTurno)
      ),
    ]);

    function estadoEnvio(resultadoEnvio) {
      return resultadoEnvio.status === "fulfilled" &&
        resultadoEnvio.value
        ? "enviado"
        : "no_enviado";
    }

    envios.forEach((envio, indice) => {
      if (envio.status === "rejected") {
        console.error(
          `Error en notificación ${indice}:`,
          envio.reason
        );
      }
    });

    res.set("Cache-Control", "no-store");

    return res.status(201).json({
      mensaje: "Turno reservado correctamente",
      turno,

      notificaciones: {
        emailBarbero: estadoEnvio(envios[0]),
        whatsappBarbero: estadoEnvio(envios[1]),
        whatsappCliente: estadoEnvio(envios[2]),
      },
    });

  } catch (error) {

    if (error.message === "AGENDA_CERRADA") {
      return res.status(409).json({
        error: "La barbería no atiende en esa fecha u horario",
      });
    }

    if (error.code === "23505") {
      return res.status(409).json({
        error: "Ese horario acaba de ser reservado",
      });
    }

    console.error("Error al crear el turno:", error);

    return res.status(500).json({
      error: "Error al crear el turno",
    });
  }
}

// VALIDAR TOKEN PRIVADO

function tokenEsValido(token) {
  return (
    typeof token === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token)
  );
}

// CONSULTAR UN TURNO

async function obtenerTurno(req, res) {
  const { token } = req.params;

  if (!tokenEsValido(token)) {
    return res.status(400).json({
      error: "Enlace inválido",
    });
  }

  try {
    const resultado = await pool.query(
      `SELECT
         t.id,
         t.cliente_nombre AS nombre,
         TO_CHAR(t.fecha, 'YYYY-MM-DD') AS fecha,
         TO_CHAR(t.hora, 'HH24:MI') AS hora,
         t.estado,
         s.nombre AS servicio,
         COALESCE(t.precio_reservado, s.precio) AS precio
       FROM turnos t
       JOIN servicios s ON t.servicio_id = s.id
       WHERE t.token_gestion = $1`,
      [token]
    );

    if (resultado.rows.length === 0) {
      return res.status(404).json({
        error: "Turno no encontrado",
      });
    }

    res.set("Cache-Control", "no-store");

    return res.json(resultado.rows[0]);

  } catch (error) {
    console.error("Error al consultar turno:", error);

    return res.status(500).json({
      error: "Error al consultar el turno",
    });
  }
}

// MODIFICAR FECHA Y HORARIO

async function modificarTurno(req, res) {
  const { token } = req.params;
  const { fecha, hora } = req.body || {};

  if (!tokenEsValido(token)) {
    return res.status(400).json({
      error: "Enlace inválido",
    });
  }

  if (!fechaEsValida(fecha)) {
    return res.status(400).json({
      error: "Fecha inválida",
    });
  }

  if (!HORARIOS.includes(hora)) {
    return res.status(400).json({
      error: "Horario inválido",
    });
  }

  if (
    fecha < fechaHoyArgentina() ||
    horaYaPaso(fecha, hora)
  ) {
    return res.status(400).json({
      error: "No podés elegir un horario pasado",
    });
  }

  try {

    // VALIDAR HORARIOS CONFIGURADOS

    const horariosHabilitados =
      await obtenerHorariosHabilitados(fecha);

    if (!horariosHabilitados.includes(hora)) {
      return res.status(409).json({
        error: "La barbería no atiende en esa fecha u horario",
      });
    }

    const resultado = await pool.query(
      `UPDATE turnos
       SET fecha = $1,
           hora = $2,
           actualizado_en = NOW(),
           recordatorio_enviado = FALSE
       WHERE token_gestion = $3
         AND estado = 'CONFIRMADO'
         AND (fecha + hora) >
           (NOW() AT TIME ZONE 'America/Argentina/Buenos_Aires')
         AND ($1::date + $2::time) >
           (NOW() AT TIME ZONE 'America/Argentina/Buenos_Aires')
       RETURNING id, fecha, hora, estado`,
      [fecha, hora, token]
    );

    if (resultado.rows.length === 0) {
      return res.status(404).json({
        error: "No se encontró un turno activo que se pueda modificar",
      });
    }

    res.set("Cache-Control", "no-store");

    return res.json({
      mensaje: "Turno modificado correctamente",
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

    console.error("Error al modificar turno:", error);

    return res.status(500).json({
      error: "Error al modificar el turno",
    });
  }
}

// CANCELAR UN TURNO

async function cancelarTurno(req, res) {
  const { token } = req.params;

  if (!tokenEsValido(token)) {
    return res.status(400).json({
      error: "Enlace inválido",
    });
  }

  try {
    const resultado = await pool.query(
      `UPDATE turnos
       SET estado = 'CANCELADO',
           cancelado_en = NOW(),
           actualizado_en = NOW()
       WHERE token_gestion = $1
         AND estado = 'CONFIRMADO'
         AND (fecha + hora) >
           (NOW() AT TIME ZONE 'America/Argentina/Buenos_Aires')
       RETURNING id, fecha, hora, estado`,
      [token]
    );

    if (resultado.rows.length === 0) {
      return res.status(404).json({
        error: "No se encontró un turno activo que se pueda cancelar",
      });
    }

    res.set("Cache-Control", "no-store");

    return res.json({
      mensaje: "Turno cancelado correctamente",
      turno: resultado.rows[0],
    });

  } catch (error) {
    console.error("Error al cancelar turno:", error);

    return res.status(500).json({
      error: "Error al cancelar el turno",
    });
  }
}

// EXPORTAR FUNCIONES

module.exports = {
  obtenerDisponibilidad,
  crearTurno,
  obtenerTurno,
  modificarTurno,
  cancelarTurno,
};