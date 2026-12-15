
const nodemailer = require("nodemailer");

// CONFIGURACIÓN DE CORREO

function crearTransporter() {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_APP_PASSWORD) {
    return null;
  }

  return nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_APP_PASSWORD,
    },
  });
}

// CONFIGURACIÓN DE WHATSAPP META

function limpiarTelefono(numero) {
  if (!numero) return null;

  const limpio = String(numero).replace(/\D/g, "");

  return /^\d{10,15}$/.test(limpio) ? limpio : null;
}

async function enviarWhatsApp(numero, mensaje) {
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const version = process.env.WHATSAPP_API_VERSION || "v25.0";

  const telefono = limpiarTelefono(numero);

  if (!token || !phoneId || !telefono) {
    console.log("WhatsApp no configurado correctamente");
    return false;
  }

  try {
    const respuesta = await fetch(
      `https://graph.facebook.com/${version}/${phoneId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: telefono,
          type: "text",
          text: {
            body: mensaje,
          },
        }),
      }
    );

    const datos = await respuesta.json();

    if (!respuesta.ok) {
      console.error("Error de WhatsApp:", datos.error);
      return false;
    }

    console.log("WhatsApp aceptado por Meta:", datos.messages?.[0]?.id);
    return true;

  } catch (error) {
    console.error("Error al enviar WhatsApp:", error.message);
    return false;
  }
}

// MENSAJE DE CONFIRMACIÓN

function crearMensaje(turno, esCliente) {
  const precio = Number(turno.precio).toLocaleString("es-AR");

  if (esCliente) {
    return `✂️ *STYLE ZERØ - TURNO CONFIRMADO*\n\n` +
      `Hola ${turno.nombre}!\n\n` +
      `Tu turno fue reservado correctamente.\n\n` +
      `💈 Servicio: ${turno.servicio}\n` +
      `📅 Fecha: ${turno.fecha}\n` +
      `🕐 Hora: ${turno.hora}\n` +
      `💵 Precio: $${precio}\n\n` +
      `¡Gracias por elegirnos!\n` +
      `Te esperamos en Style ZerØ.`;
  }

  return `✂️ *NUEVO TURNO - STYLE ZERØ*\n\n` +
    `Cliente: ${turno.nombre}\n` +
    `Teléfono: ${turno.telefono}\n` +
    `Email: ${turno.email}\n` +
    `Servicio: ${turno.servicio}\n` +
    `Fecha: ${turno.fecha}\n` +
    `Hora: ${turno.hora}\n` +
    `Precio: $${precio}`;
}

// AVISO AL BARBERO

async function enviarWhatsAppNuevoTurno(turno) {
  return enviarWhatsApp(
    process.env.BARBER_WHATSAPP,
    crearMensaje(turno, false)
  );
}

// CONFIRMACIÓN AL CLIENTE

async function enviarWhatsAppConfirmacionCliente(turno) {
  return enviarWhatsApp(
    turno.telefono,
    crearMensaje(turno, true)
  );
}

// MODIFICACIÓN DEL TURNO

async function enviarWhatsAppTurnoModificado(turno) {
  const mensaje =
    `✂️ *STYLE ZERØ - TURNO MODIFICADO*\n\n` +
    `Hola ${turno.nombre}!\n\n` +
    `Tu turno fue modificado correctamente.\n\n` +
    `💈 Servicio: ${turno.servicio}\n` +
    `📅 Nueva fecha: ${turno.fecha}\n` +
    `🕐 Nuevo horario: ${turno.hora}\n\n` +
    `¡Te esperamos!`;

  return enviarWhatsApp(turno.telefono, mensaje);
}

// CANCELACIÓN DEL TURNO

async function enviarWhatsAppTurnoCancelado(turno) {
  const mensaje =
    `✂️ *STYLE ZERØ - TURNO CANCELADO*\n\n` +
    `Hola ${turno.nombre}!\n\n` +
    `Tu turno fue cancelado correctamente.\n\n` +
    `📅 Fecha: ${turno.fecha}\n` +
    `🕐 Hora: ${turno.hora}\n\n` +
    `Podés volver a reservar cuando quieras.`;

  return enviarWhatsApp(turno.telefono, mensaje);
}

// RECORDATORIO DEL TURNO

async function enviarWhatsAppRecordatorio(turno) {
  const mensaje =
    `🔔 *RECORDATORIO - STYLE ZERØ*\n\n` +
    `Hola ${turno.nombre}!\n\n` +
    `Te recordamos que tenés un turno reservado.\n\n` +
    `💈 Servicio: ${turno.servicio}\n` +
    `📅 Fecha: ${turno.fecha}\n` +
    `🕐 Hora: ${turno.hora}\n\n` +
    `¡Te esperamos!`;

  return enviarWhatsApp(turno.telefono, mensaje);
}

// EMAIL AL BARBERO

async function enviarEmailNuevoTurno(turno) {
  const transporter = crearTransporter();

  if (!transporter || !process.env.NOTIFY_EMAIL) {
    return false;
  }

  await transporter.sendMail({
    from: `"Style ZerØ" <${process.env.EMAIL_USER}>`,
    to: process.env.NOTIFY_EMAIL,
    subject: `Nuevo turno - ${turno.fecha} ${turno.hora}`,
    text: crearMensaje(turno, false),
  });

  return true;
}

// EMAIL AL CLIENTE

async function enviarEmailConfirmacionCliente(turno) {
  const transporter = crearTransporter();

  if (!transporter || !turno.email) {
    return false;
  }

  await transporter.sendMail({
    from: `"Style ZerØ" <${process.env.EMAIL_USER}>`,
    to: turno.email,
    subject: "Tu turno en Style ZerØ quedó confirmado",
    text: crearMensaje(turno, true),
  });

  return true;
}

module.exports = {
  enviarEmailNuevoTurno,
  enviarWhatsAppNuevoTurno,
  enviarEmailConfirmacionCliente,
  enviarWhatsAppConfirmacionCliente,
  enviarWhatsAppTurnoModificado,
  enviarWhatsAppTurnoCancelado,
  enviarWhatsAppRecordatorio,
};
