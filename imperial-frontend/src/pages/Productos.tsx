
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Package,
  MessageCircle,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

import "./Productos.css";

const API = import.meta.env.VITE_API_URL || "/api";

const WHATSAPP = String(
  import.meta.env.VITE_BARBERO_WHATSAPP || ""
).replace(/\D/g, "");

type Producto = {
  id: number | string;
  nombre: string;
  descripcion: string;
  precio: number | string;
  stock: number;
  imagen_url: string | null;
};

function Productos() {
  const navigate = useNavigate();

  const [productos, setProductos] = useState<Producto[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function cargarProductos() {
      setCargando(true);
      setError("");

      try {
        const respuesta = await fetch(
          `${API}/productos`,
          {
            cache: "no-store",
            signal: controller.signal,
          }
        );

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
          throw new Error(
            resultado.error ||
            "No se pudieron cargar los productos"
          );
        }

        if (!controller.signal.aborted) {
          setProductos(resultado.productos);
        }

      } catch (error) {
        if (!controller.signal.aborted) {
          setError(
            error instanceof Error
              ? error.message
              : "Error de conexión"
          );
        }

      } finally {
        if (!controller.signal.aborted) {
          setCargando(false);
        }
      }
    }

    cargarProductos();

    return () => controller.abort();

  }, [version]);

  function enlaceWhatsApp(producto: Producto) {
    const mensaje =
      `Hola! Vi el producto ${producto.nombre} ` +
      `en la página de Style ZerØ. ` +
      `Quería consultar para comprarlo.`;

    return (
      `https://wa.me/${WHATSAPP}` +
      `?text=${encodeURIComponent(mensaje)}`
    );
  }

  return (
    <main className="catalogo-publico">

      <header className="catalogo-header">

        <button
          className="catalogo-volver"
          onClick={() => navigate("/")}
          aria-label="Volver al inicio"
        >
          <ArrowLeft size={24} />
        </button>

        <strong>STYLE ZERØ</strong>

        <div />

      </header>

      <section className="catalogo-portada">

        <small>STYLE ZERØ / SHOP</small>

        <h1>Nuestros productos</h1>

        <p>
          Llevá el estilo de la barbería a tu casa.
          Descubrí nuestros productos de cuidado personal.
        </p>

      </section>

      {cargando && (
        <p className="catalogo-mensaje">
          Cargando productos...
        </p>
      )}

      {error && (
        <div className="catalogo-mensaje">

          <p>{error}</p>

          <button
            className="producto-btn"
            onClick={() => setVersion((v) => v + 1)}
          >
            Reintentar
          </button>

        </div>
      )}

      {!cargando && !error && productos.length === 0 && (
        <div className="productos-vacio">

          <Package size={45} />

          <h3>Próximamente nuevos productos</h3>

          <p>Estamos preparando nuestro catálogo.</p>

        </div>
      )}

      <section className="productos-grid">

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

              <h3>{producto.nombre}</h3>

              <p>{producto.descripcion}</p>

              <h2>
                ${Number(producto.precio).toLocaleString("es-AR")}
              </h2>

              <span
                className={
                  producto.stock > 0
                    ? "producto-en-stock"
                    : "producto-sin-stock"
                }
              >
                {producto.stock > 0
                  ? "Disponible"
                  : "Agotado"}
              </span>

              {producto.stock > 0 ? (

                WHATSAPP.length >= 10 &&
                WHATSAPP.length <= 15 ? (

                  <a
                    className="producto-btn comprar"
                    href={enlaceWhatsApp(producto)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <MessageCircle size={20} />
                    Consultar por WhatsApp
                  </a>

                ) : (

                  <p>Consultá en la barbería.</p>

                )

              ) : (

                <button
                  className="producto-btn"
                  disabled
                >
                  Sin stock
                </button>

              )}

            </div>

          </article>
        ))}

      </section>

    </main>
  );
}

export default Productos;
