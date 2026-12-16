import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import InstalarApp from "../components/InstalarApp";

import {
  ArrowRight,
  MapPin,
  ShoppingBag,
  Package,
} from "lucide-react";

const API = import.meta.env.VITE_API_URL || "/api";

type Producto = {
  id: number | string;
  nombre: string;
  descripcion: string;
  precio: number | string;
  stock: number;
  imagen_url: string | null;
};

function Inicio() {
  const [productos, setProductos] = useState<Producto[]>([]);

  // CARGAR PRODUCTOS ACTIVOS

  useEffect(() => {
    const controller = new AbortController();

    async function cargarProductos() {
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
          throw new Error(resultado.error);
        }

        if (!controller.signal.aborted) {
          setProductos(resultado.productos);
        }

      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Error al cargar productos:", error);
          setProductos([]);
        }
      }
    }

    cargarProductos();

    return () => controller.abort();

  }, []);

  const hayProductos = productos.length > 0;

  return (
    <main className="inicio-page">

      {/* ENCABEZADO */}

      <header className="inicio-header">

        <div className="brand">

          <span className="brand-main">
            Style ZerØ
          </span>

          <span className="brand-sub">
            BARBER STUDIO
          </span>

        </div>

        <a
          className="location-button"
          href="https://maps.app.goo.gl/dhrQK5jfZaMcPRLp8"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Ver ubicación de Style ZerØ en Google Maps"
        >
          <MapPin size={20} />
        </a>

      </header>

      {/* SECCIÓN PRINCIPAL */}

      <section className="hero-section">

        <span className="hero-label">
          BARBERÍA · BUENOS AIRES
        </span>

        <div className="hero-actions">

          <Link
            to="/reservar"
            className="btn-primary"
          >
            Reservar turno
            <ArrowRight size={22} />
          </Link>

          {/* MOSTRAR BOTÓN SOLO SI HAY PRODUCTOS */}

          {hayProductos && (
            <Link
              to="/productos"
              className="inicio-btn-productos"
            >
              <ShoppingBag size={21} />

              Ver productos

              <ArrowRight size={20} />
            </Link>
          )}

          {/* INSTALAR APLICACIÓN */}

          <InstalarApp />

          <p>
            Reservá tu turno en Style ZerØ y elegí el
            servicio que mejor va con vos.
            Cortes, diseño y barba.
          </p>

        </div>

      </section>

      {/* MOSTRAR SECCIÓN SOLO SI HAY PRODUCTOS */}

      {hayProductos && (

        <section className="inicio-productos">

          <div className="inicio-productos-titulo">

            <span>STYLE ZERØ / SHOP</span>

            <h2>Nuestros productos</h2>

            <p>
              Llevá el estilo de la barbería a tu casa.
            </p>

          </div>

          <div className="inicio-productos-grid">

            {productos.slice(0, 4).map((producto) => (

              <article
                className="inicio-producto-card"
                key={producto.id}
              >

                <div className="inicio-producto-imagen">

                  {producto.imagen_url ? (
                    <img
                      src={producto.imagen_url}
                      alt={producto.nombre}
                      loading="lazy"
                    />
                  ) : (
                    <Package size={50} />
                  )}

                </div>

                <div className="inicio-producto-contenido">

                  <h3>{producto.nombre}</h3>

                  <p>{producto.descripcion}</p>

                  <strong>
                    ${Number(producto.precio).toLocaleString("es-AR")}
                  </strong>

                  <span
                    className={
                      producto.stock > 0
                        ? "inicio-stock-disponible"
                        : "inicio-stock-agotado"
                    }
                  >
                    {producto.stock > 0
                      ? "Disponible"
                      : "Agotado"}
                  </span>

                  <Link
                    to="/productos"
                    className="inicio-producto-link"
                  >
                    Ver catálogo
                    <ArrowRight size={17} />
                  </Link>

                </div>

              </article>

            ))}

          </div>

          <Link
            to="/productos"
            className="inicio-ver-todos"
          >
            Ver todos los productos

            <ArrowRight size={20} />
          </Link>

        </section>

      )}


    </main>
  );
}

export default Inicio;