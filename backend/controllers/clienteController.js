const pool = require("../config/db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// NORMALIZAR TELÉFONO ARGENTINO

function normalizarTelefono(telefono) {
  if (typeof telefono !== "string") return "";

  const numero = telefono.replace(/[\s()-]/g, "");

  if (/^\d{10}$/.test(numero)) {
    return `+549${numero}`;
  }

  return numero;
}

// GENERAR SESIÓN DEL CLIENTE

function generarToken(cliente) {
  return jwt.sign(
    {},
    process.env.CLIENTE_JWT_SECRET,
    {
      algorithm: "HS256",
      subject: String(cliente.id),
      issuer: "stylezero",
      audience: "clientes",
      expiresIn: "30d",
    }
  );
}

// REGISTRAR CLIENTE

async function registrarCliente(req, res) {
  try {
    const { nombre, telefono, password } = req.body || {};

    const whatsapp = normalizarTelefono(telefono);

    if (
      typeof nombre !== "string" ||
      !nombre.trim() ||
      nombre.trim().length > 100 ||
      !/^\+[1-9]\d{9,14}$/.test(whatsapp) ||
      typeof password !== "string" ||
      password.length < 8 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return res.status(400).json({
        error: "Ingresá datos válidos y una contraseña de al menos 8 caracteres",
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const resultado = await pool.query(
      `INSERT INTO clientes_cuentas
       (nombre, telefono, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, nombre, telefono`,
      [
        nombre.trim(),
        whatsapp,
        passwordHash,
      ]
    );

    const cliente = resultado.rows[0];

    res.set("Cache-Control", "no-store");

    return res.status(201).json({
      mensaje: "Cuenta creada correctamente",
      cliente,
      token: generarToken(cliente),
    });

  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        error: "No se pudo registrar ese número",
      });
    }

    console.error("Error al registrar cliente:", error.message);

    return res.status(500).json({
      error: "No se pudo crear la cuenta",
    });
  }
}

// INICIAR SESIÓN

async function iniciarSesion(req, res) {
  try {
    const { telefono, password } = req.body || {};

    const whatsapp = normalizarTelefono(telefono);

    if (
      !/^\+[1-9]\d{9,14}$/.test(whatsapp) ||
      typeof password !== "string" ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return res.status(400).json({
        error: "Ingresá datos válidos",
      });
    }

    const resultado = await pool.query(
      `SELECT id, nombre, telefono, password_hash
       FROM clientes_cuentas
       WHERE telefono = $1 AND activo = TRUE`,
      [whatsapp]
    );

    const cliente = resultado.rows[0];

    if (
      !cliente ||
      !(await bcrypt.compare(password, cliente.password_hash))
    ) {
      return res.status(401).json({
        error: "WhatsApp o contraseña incorrectos",
      });
    }

    res.set("Cache-Control", "no-store");

    return res.json({
      mensaje: "Sesión iniciada correctamente",
      cliente: {
        id: cliente.id,
        nombre: cliente.nombre,
        telefono: cliente.telefono,
      },
      token: generarToken(cliente),
    });

  } catch (error) {
    console.error("Error de inicio de sesión:", error.message);

    return res.status(500).json({
      error: "No se pudo iniciar sesión",
    });
  }
}

// OBTENER PERFIL

async function obtenerPerfil(req, res) {
  res.set("Cache-Control", "no-store");

  return res.json({
    cliente: req.cliente,
  });
}

// OBTENER TURNOS DEL CLIENTE

async function obtenerMisTurnos(req, res) {
  try {
    const resultado = await pool.query(
      `SELECT
         t.id,
         TO_CHAR(t.fecha, 'YYYY-MM-DD') AS fecha,
         TO_CHAR(t.hora, 'HH24:MI') AS hora,
         t.estado,
         s.nombre AS servicio,
         COALESCE(t.precio_reservado, s.precio) AS precio,
         t.token_gestion
       FROM turnos t
       JOIN servicios s ON t.servicio_id = s.id
       WHERE t.cliente_cuenta_id = $1
       ORDER BY t.fecha DESC, t.hora DESC`,
      [req.cliente.id]
    );

    res.set("Cache-Control", "no-store");

    return res.json({
      turnos: resultado.rows,
    });

  } catch (error) {
    console.error("Error al consultar turnos:", error.message);

    return res.status(500).json({
      error: "No se pudieron obtener tus turnos",
    });
  }
}

module.exports = {
  registrarCliente,
  iniciarSesion,
  obtenerPerfil,
  obtenerMisTurnos,
};