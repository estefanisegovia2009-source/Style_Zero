const express = require("express");
const multer = require("multer");

const verificarAdmin = require("../middlewares/authMiddleware");

const {
  obtenerProductos,
  obtenerProductosAdmin,
  crearProducto,
  actualizarProducto,
  eliminarProducto,
} = require("../controllers/productoController");

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
    fields: 5,
    fieldSize: 10000,
  },

  fileFilter: (req, file, cb) => {
    const permitidos = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!permitidos.includes(file.mimetype)) {
      return cb(
        new Error("Solo se permiten imágenes JPG, PNG o WEBP")
      );
    }

    cb(null, true);
  },
});

function recibirImagen(req, res, next) {
  upload.single("imagen")(req, res, (error) => {
    if (error) {
      return res.status(400).json({
        error:
          error.code === "LIMIT_FILE_SIZE"
            ? "La imagen no puede superar los 5 MB"
            : error.message,
      });
    }

    next();
  });
}

// RUTA PÚBLICA

router.get(
  "/productos",
  obtenerProductos
);

// RUTAS PRIVADAS

router.get(
  "/admin/productos",
  verificarAdmin,
  obtenerProductosAdmin
);

router.post(
  "/admin/productos",
  verificarAdmin,
  recibirImagen,
  crearProducto
);

router.put(
  "/admin/productos/:id",
  verificarAdmin,
  recibirImagen,
  actualizarProducto
);

router.delete(
  "/admin/productos/:id",
  verificarAdmin,
  eliminarProducto
);

module.exports = router;