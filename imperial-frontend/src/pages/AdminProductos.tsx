
import { useEffect, useState } from "react";

import {
  Plus,
  Pencil,
  Trash2,
  Package,
  ImagePlus,
  X,
  Save,
} from "lucide-react";

import { supabase } from "../lib/supabase";
import { toast } from "sonner";
import "./Productos.css";

const API = import.meta.env.VITE_API_URL || "/api";

type Producto = {
  id: number | string;
  nombre: string;
  descripcion: string;
  precio: number | string;
  stock: number;
  imagen_url: string | null;
  activo: boolean;
};

function AdminProductos() {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const [modal, setModal] = useState(false);
  const [editando, setEditando] = useState<Producto | null>(null);

  const [nombre, setNombre] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [precio, setPrecio] = useState("");
  const [stock, setStock] = useState("");
  const [activo, setActivo] = useState(true);

  const [imagen, setImagen] = useState<File | null>(null);
  const [preview, setPreview] = useState("");

  // PETICIONES PRIVADAS

  async function peticionPrivada(
    ruta: string,
    opciones: RequestInit = {}
  ) {
    const { data } = await supabase.auth.getSession();

    if (!data.session) {
      throw new Error("Debés iniciar sesión");
    }

    const respuesta = await fetch(`${API}${ruta}`, {
      ...opciones,
      cache: "no-store",
      headers: {
        Authorization: `Bearer ${data.session.access_token}`,
      },
    });

    const resultado = await respuesta.json();

    if (!respuesta.ok) {
      throw new Error(
        resultado.error || "Error en la operación"
      );
    }

    return resultado;
  }

  // CARGAR PRODUCTOS

  async function cargarProductos() {
    setCargando(true);
    setError("");

    try {
      const resultado = await peticionPrivada(
        "/admin/productos"
      );

      setProductos(resultado.productos);

    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "No se pudieron cargar los productos"
      );

    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargarProductos();
  }, []);

  // PREVISUALIZAR IMAGEN

  useEffect(() => {
    if (!imagen) {
      setPreview(editando?.imagen_url || "");
      return;
    }

    const url = URL.createObjectURL(imagen);

    setPreview(url);

    return () => URL.revokeObjectURL(url);

  }, [imagen, editando]);

  // NUEVO PRODUCTO

  function nuevoProducto() {
    setEditando(null);
    setNombre("");
    setDescripcion("");
    setPrecio("");
    setStock("0");
    setActivo(true);
    setImagen(null);
    setPreview("");
    setModal(true);
  }

  // EDITAR PRODUCTO

  function editarProducto(producto: Producto) {
    setEditando(producto);

    setNombre(producto.nombre);
    setDescripcion(producto.descripcion || "");
    setPrecio(String(producto.precio));
    setStock(String(producto.stock));
    setActivo(producto.activo);

    setImagen(null);
    setPreview(producto.imagen_url || "");

    setModal(true);
  }

  // SELECCIONAR IMAGEN

  function seleccionarImagen(archivo?: File) {
    if (!archivo) return;

    const permitidos = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!permitidos.includes(archivo.type)) {
      toast.error("Elegí una imagen JPG, PNG o WEBP");
      return;
    }

    if (archivo.size > 5 * 1024 * 1024) {
      toast.error("La imagen no puede superar los 5 MB");
      return;
    }

    setImagen(archivo);
  }

  // GUARDAR PRODUCTO

  async function guardarProducto() {
    if (guardando) return;

    if (
      !nombre.trim() ||
      !precio.trim() ||
      !stock.trim() ||
      !Number.isFinite(Number(precio)) ||
      Number(precio) <= 0 ||
      !Number.isInteger(Number(stock)) ||
      Number(stock) < 0
    ) {
      toast.error("Completá correctamente los datos");
      return;
    }

    setGuardando(true);

    try {
      const formulario = new FormData();

      formulario.append("nombre", nombre.trim());
      formulario.append("descripcion", descripcion.trim());
      formulario.append("precio", precio);
      formulario.append("stock", stock);
      formulario.append("activo", String(activo));

      if (imagen) {
        formulario.append("imagen", imagen);
      }

      const ruta = editando
        ? `/admin/productos/${editando.id}`
        : "/admin/productos";

      const resultado = await peticionPrivada(
        ruta,
        {
          method: editando ? "PUT" : "POST",
          body: formulario,
        }
      );

      toast.success(resultado.mensaje);

      setModal(false);
      setImagen(null);

      await cargarProductos();

    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "No se pudo guardar el producto"
      );

    } finally {
      setGuardando(false);
    }
  }

  // ELIMINAR PRODUCTO

  async function eliminarProducto(producto: Producto) {
    if (guardando) return;

    if (
      !window.confirm(
        `¿Eliminar permanentemente ${producto.nombre}?`
      )
    ) {
      return;
    }

    setGuardando(true);

    try {
      const resultado = await peticionPrivada(
        `/admin/productos/${producto.id}`,
        {
          method: "DELETE",
        }
      );

      toast.success(resultado.mensaje);

      await cargarProductos();

    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "No se pudo eliminar el producto"
      );

    } finally {
      setGuardando(false);
    }
  }

  const stockTotal = productos.reduce(
    (total, producto) => total + producto.stock,
    0
  );

  const sinStock = productos.filter(
    (producto) => producto.stock === 0
  ).length;

  const activos = productos.filter(
    (producto) => producto.activo
  ).length;

  return (
    <section className="productos-admin">

      <p className="admin-subtitle">
        Administrá los productos y el stock de tu barbería.
      </p>

      <div className="productos-estadisticas">

        <article>
          <Package size={24} />
          <p>Productos registrados</p>
          <h2>{productos.length}</h2>
        </article>

        <article>
          <p>Stock total</p>
          <h2>{stockTotal}</h2>
        </article>

        <article>
          <p>Sin stock</p>
          <h2>{sinStock}</h2>
        </article>

        <article>
          <p>Productos activos</p>
          <h2>{activos}</h2>
        </article>

      </div>

      <div className="productos-barra">

        <h2>Mis productos</h2>

        <button
          className="producto-btn"
          onClick={nuevoProducto}
          disabled={guardando || cargando || !!error}
        >
          <Plus size={20} />
          Nuevo producto
        </button>

      </div>

      {cargando && (
        <p>Cargando productos...</p>
      )}

      {error && (
        <div>
          <p>{error}</p>

          <button
            className="producto-btn"
            onClick={cargarProductos}
          >
            Reintentar
          </button>
        </div>
      )}

      {!cargando && !error && productos.length === 0 && (
        <div className="productos-vacio">

          <Package size={45} />

          <h3>Todavía no tenés productos</h3>

          <p>Agregá tu primer producto al catálogo.</p>

        </div>
      )}

      <div className="productos-grid">

        {!cargando && !error && productos.map((producto) => (
          <article
            className="producto-card"
            key={producto.id}
          >

            <div className="producto-imagen">

              {producto.imagen_url ? (
                <img
                  src={producto.imagen_url}
                  alt={producto.nombre}
                  loading="lazy"
                />
              ) : (
                <Package size={45} />
              )}

            </div>

            <div className="producto-contenido">

              <span
                className={
                  producto.activo
                    ? "producto-activo"
                    : "producto-inactivo"
                }
              >
                {producto.activo ? "Activo" : "Inactivo"}
              </span>

              <h3>{producto.nombre}</h3>

              <p>{producto.descripcion}</p>

              <h2>
                ${Number(producto.precio).toLocaleString("es-AR")}
              </h2>

              <p
                className={
                  producto.stock === 0
                    ? "producto-sin-stock"
                    : "producto-en-stock"
                }
              >
                Stock: {producto.stock} unidades
              </p>

              <div className="producto-acciones">

                <button
                  className="producto-btn secundario"
                  disabled={guardando}
                  onClick={() => editarProducto(producto)}
                >
                  <Pencil size={17} />
                  Editar
                </button>

                <button
                  className="producto-btn peligro"
                  disabled={guardando}
                  onClick={() => eliminarProducto(producto)}
                >
                  <Trash2 size={17} />
                  Eliminar
                </button>

              </div>

            </div>

          </article>
        ))}

      </div>

      {/* FORMULARIO DE PRODUCTOS */}

      {modal && (
        <div className="producto-modal-fondo">

          <section
            className="producto-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Formulario de producto"
          >

            <div className="producto-modal-header">

              <h2>
                {editando
                  ? "Editar producto"
                  : "Nuevo producto"}
              </h2>

              <button
                className="producto-cerrar"
                disabled={guardando}
                onClick={() => setModal(false)}
                aria-label="Cerrar"
              >
                <X size={23} />
              </button>

            </div>

            <fieldset
              disabled={guardando}
              className="producto-formulario"
            >

              <label>Imagen del producto</label>

              <label className="producto-upload">

                {preview ? (
                  <img
                    src={preview}
                    alt="Vista previa"
                  />
                ) : (
                  <>
                    <ImagePlus size={45} />
                    <strong>Seleccionar imagen</strong>
                    <small>JPG, PNG o WEBP · Máximo 5 MB</small>
                  </>
                )}

                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) =>
                    seleccionarImagen(e.target.files?.[0])
                  }
                />

              </label>

              {preview && (
                <small>
                  Tocá la imagen para reemplazarla.
                </small>
              )}

              <label>Nombre del producto</label>

              <input
                value={nombre}
                maxLength={150}
                placeholder="Ej. Cera modeladora"
                onChange={(e) => setNombre(e.target.value)}
              />

              <label>Descripción</label>

              <textarea
                value={descripcion}
                maxLength={2000}
                placeholder="Descripción del producto"
                rows={3}
                onChange={(e) =>
                  setDescripcion(e.target.value)
                }
              />

              <div className="producto-form-fila">

                <div>

                  <label>Precio ($)</label>

                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={precio}
                    placeholder="15000"
                    onChange={(e) =>
                      setPrecio(e.target.value)
                    }
                  />

                </div>

                <div>

                  <label>Stock disponible</label>

                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={stock}
                    onChange={(e) =>
                      setStock(e.target.value)
                    }
                  />

                </div>

              </div>

              <label className="producto-checkbox">

                <input
                  type="checkbox"
                  checked={activo}
                  onChange={(e) =>
                    setActivo(e.target.checked)
                  }
                />

                Mostrar en el catálogo público

              </label>

              <button
                className="producto-btn guardar"
                onClick={guardarProducto}
                disabled={guardando}
              >

                <Save size={20} />

                {guardando
                  ? "Guardando..."
                  : "Guardar producto"}

              </button>

            </fieldset>

          </section>

        </div>
      )}

    </section>
  );
}

export default AdminProductos;
