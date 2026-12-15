const { createClient } = require("@supabase/supabase-js");
const pool = require("../config/db");

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_PUBLISHABLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  }
);

async function verificarAdmin(req, res, next) {
  try {
    const authorization = req.headers.authorization;

    if (!authorization || !authorization.startsWith("Bearer ")) {
      return res.status(401).json({
        error: "Debes iniciar sesión",
      });
    }

    const token = authorization.split(" ")[1];

    const { data, error } = await supabase.auth.getUser(token);

    if (error || !data.user) {
      return res.status(401).json({
        error: "Sesión inválida o vencida",
      });
    }

    const resultado = await pool.query(
      `SELECT usuario_id, nombre
       FROM administradores
       WHERE usuario_id = $1
       AND activo = TRUE`,
      [data.user.id]
    );

    if (resultado.rows.length === 0) {
      return res.status(403).json({
        error: "No tienes permisos de administrador",
      });
    }

    req.admin = resultado.rows[0];

    next();

  } catch (error) {
    console.error("Error de autenticación:", error.message);

    return res.status(500).json({
      error: "Error al verificar el administrador",
    });
  }
}

module.exports = verificarAdmin;