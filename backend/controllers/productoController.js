const pool = require("../config/db");
const { createClient } = require("@supabase/supabase-js");
const { randomUUID } = require("crypto");

function obtenerStorage() {
  const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    }
  );

  return supabase.storage.from("productos");
}

// VALIDAR PRODUCTO

function validarProducto(datos) {
  const nombre = String(datos.nombre || "").trim();
  const descripcion = String(datos.descripcion || "").trim();
  const precio = Number(datos.precio);
  const stock = Number(datos.stock);

  if (
    !nombre ||
    nombre.length > 150 ||
    descripcion.length > 2000 ||
    datos.precio == null ||
    String(datos.precio).trim() === "" ||
    datos.stock == null ||
    String(datos.stock).trim() === "" ||
    !Number.isFinite(precio) ||
    precio <= 0 ||
    precio > 9999999999 ||
    !Number.isInteger(stock) ||
    stock < 0 ||
    stock > 2147483647 ||
    !["true", "false", true, false].includes(datos.activo)
  ) {
    return null;
  }

  return {
    nombre,
    descripcion,
    precio,
    stock,
    activo:
      datos.activo === true ||
      datos.activo === "true",
  };
}

// SUBIR IMAGEN

async function subirImagen(archivo) {
  if (!archivo) return null;

  const formatos = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
  };

  const extension = formatos[archivo.mimetype];

  if (!extension) {
    throw new Error("Formato de imagen no permitido");
  }

  const buffer = archivo.buffer;

  const jpeg =
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff;

  const png =
    buffer.subarray(0, 8).toString("hex") ===
    "89504e470d0a1a0a";

  const webp =
    buffer.subarray(0, 4).toString() === "RIFF" &&
    buffer.subarray(8, 12).toString() === "WEBP";

  if (
    (extension === "jpg" && !jpeg) ||
    (extension === "png" && !png) ||
    (extension === "webp" && !webp)
  ) {
    throw new Error("El archivo no es una imagen válida");
  }

  const ruta = `${randomUUID()}.${extension}`;

  const storage = obtenerStorage();

  const { error } = await storage.upload(
    ruta,
    archivo.buffer,
    {
      contentType: archivo.mimetype,
      cacheControl: "3600",
      upsert: false,
    }
  );

  if (error) {
    throw new Error("No se pudo subir la imagen");
  }

  const { data } = storage.getPublicUrl(ruta);

  return {
    imagen_url: data.publicUrl,
    imagen_path: ruta,
  };
}

// ELIMINAR IMAGEN DEL STORAGE

async function eliminarImagen(ruta) {
  if (!ruta) return;

  try {
    const { error } = await obtenerStorage().remove([ruta]);

    if (error) {
      console.error("Error al eliminar imagen:", error);
    }
  } catch (error) {
    console.error("Error de almacenamiento:", error);
  }
}

// CATÁLOGO PÚBLICO

async function obtenerProductos(req, res) {
  try {
    const resultado = await pool.query(
      `SELECT
         id,
         nombre,
         descripcion,
         precio,
         stock,
         imagen_url
       FROM productos
       WHERE activo = TRUE
       ORDER BY id DESC`
    );

    res.set("Cache-Control", "no-store");

    return res.json({
      productos: resultado.rows,
    });

  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: "Error al consultar productos",
    });
  }
}

// TODOS LOS PRODUCTOS DEL ADMINISTRADOR

async function obtenerProductosAdmin(req, res) {
  try {
    const resultado = await pool.query(
      `SELECT *
       FROM productos
       ORDER BY id DESC`
    );

    res.set("Cache-Control", "no-store");

    return res.json({
      productos: resultado.rows,
    });

  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: "Error al consultar productos",
    });
  }
}

// CREAR PRODUCTO

async function crearProducto(req, res) {
  const datos = validarProducto(req.body || {});

  if (!datos) {
    return res.status(400).json({
      error: "Completá correctamente los datos",
    });
  }

  let imagen = null;

  try {
    imagen = await subirImagen(req.file);

    const resultado = await pool.query(
      `INSERT INTO productos
       (
         nombre,
         descripcion,
         precio,
         stock,
         imagen_url,
         imagen_path,
         activo
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        datos.nombre,
        datos.descripcion,
        datos.precio,
        datos.stock,
        imagen?.imagen_url || null,
        imagen?.imagen_path || null,
        datos.activo,
      ]
    );

    return res.status(201).json({
      mensaje: "Producto creado correctamente",
      producto: resultado.rows[0],
    });

  } catch (error) {
    if (imagen) {
      await eliminarImagen(imagen.imagen_path);
    }

    console.error(error);

    return res.status(500).json({
      error: "No se pudo crear el producto. Revisá los datos y la imagen.",
    });
  }
}

// EDITAR PRODUCTO

async function actualizarProducto(req, res) {
  const { id } = req.params;
  const datos = validarProducto(req.body || {});

  if (!/^\d+$/.test(id) || !datos) {
    return res.status(400).json({
      error: "Datos inválidos",
    });
  }

  let imagenNueva = null;
  let cliente = null;
  let confirmado = false;

  try {
    imagenNueva = await subirImagen(req.file);

    cliente = await pool.connect();

    await cliente.query("BEGIN");

    const anterior = await cliente.query(
      `SELECT *
       FROM productos
       WHERE id = $1
       FOR UPDATE`,
      [id]
    );

    if (anterior.rows.length === 0) {
      await cliente.query("ROLLBACK");

      if (imagenNueva) {
        await eliminarImagen(imagenNueva.imagen_path);
      }

      return res.status(404).json({
        error: "Producto no encontrado",
      });
    }

    const productoAnterior = anterior.rows[0];

    const resultado = await cliente.query(
      `UPDATE productos
       SET nombre = $1,
           descripcion = $2,
           precio = $3,
           stock = $4,
           activo = $5,
           imagen_url = $6,
           imagen_path = $7
       WHERE id = $8
       RETURNING *`,
      [
        datos.nombre,
        datos.descripcion,
        datos.precio,
        datos.stock,
        datos.activo,
        imagenNueva
          ? imagenNueva.imagen_url
          : productoAnterior.imagen_url,
        imagenNueva
          ? imagenNueva.imagen_path
          : productoAnterior.imagen_path,
        id,
      ]
    );

    await cliente.query("COMMIT");
    confirmado = true;

    if (imagenNueva && productoAnterior.imagen_path) {
      await eliminarImagen(productoAnterior.imagen_path);
    }

    return res.json({
      mensaje: "Producto actualizado correctamente",
      producto: resultado.rows[0],
    });

  } catch (error) {
    if (cliente && !confirmado) {
      try {
        await cliente.query("ROLLBACK");
      } catch (errorRollback) {
        console.error(errorRollback);
      }
    }

    if (imagenNueva && !confirmado) {
      await eliminarImagen(imagenNueva.imagen_path);
    }

    console.error(error);

    return res.status(500).json({
      error: "No se pudo actualizar el producto",
    });

  } finally {
    if (cliente) cliente.release();
  }
}

// ELIMINAR PRODUCTO

async function eliminarProducto(req, res) {
  const { id } = req.params;

  if (!/^\d+$/.test(id)) {
    return res.status(400).json({
      error: "Producto inválido",
    });
  }

  try {
    const resultado = await pool.query(
      `DELETE FROM productos
       WHERE id = $1
       RETURNING imagen_path`,
      [id]
    );

    if (resultado.rows.length === 0) {
      return res.status(404).json({
        error: "Producto no encontrado",
      });
    }

    await eliminarImagen(
      resultado.rows[0].imagen_path
    );

    return res.json({
      mensaje: "Producto eliminado correctamente",
    });

  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: "No se pudo eliminar el producto",
    });
  }
}

module.exports = {
  obtenerProductos,
  obtenerProductosAdmin,
  crearProducto,
  actualizarProducto,
  eliminarProducto,
};