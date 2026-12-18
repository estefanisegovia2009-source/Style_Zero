const jwt = require("jsonwebtoken");
const pool = require("../config/db");

async function verificarCliente(req, res, next) {
  try {
    const authorization = req.headers.authorization;

    if (!authorization?.startsWith("Bearer ")) {
      return res.status(401).json({
        error: "Debes iniciar sesión",
      });
    }

    const token = authorization.split(" ")[1];

    let datos;

    try {
      datos = jwt.verify(
        token,
        process.env.CLIENTE_JWT_SECRET,
        {
          algorithms: ["HS256"],
          issuer: "stylezero",
          audience: "clientes",
        }
      );
    } catch {
      return res.status(401).json({
        error: "Sesión inválida o vencida",
      });
    }

    const resultado = await pool.query(
      `SELECT id, nombre, telefono
       FROM clientes_cuentas
       WHERE id = $1 AND activo = TRUE`,
      [datos.sub]
    );

    if (resultado.rows.length === 0) {
      return res.status(401).json({
        error: "Cuenta no disponible",
      });
    }

    req.cliente = resultado.rows[0];

    next();

  } catch (error) {
    console.error("Error de autenticación:", error.message);

    return res.status(500).json({
      error: "Error al verificar la sesión",
    });
  }
}

module.exports = verificarCliente;