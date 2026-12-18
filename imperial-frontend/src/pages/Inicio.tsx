import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import InstalarApp from "../components/InstalarApp";
import { obtenerToken } from "../lib/clienteAuth";

import {
  ArrowRight,
  MapPin,
  Package,
  UserRound,
} from "lucide-react";

import "./Inicio.css";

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

  const sesionIniciada = Boolean(obtenerToken());

  // CARGAR PRODUCTOS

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
    <main className="sz-home">

      {/* ENCABEZADO */}

      <header className="sz-header">

        <div className="sz-brand">

          <span className="sz-brand-main">
            Style ZerØ
          </span>

          <span className="sz-brand-sub">
            BARBER STUDIO
          </span>

        </div>

        <Link
          to={sesionIniciada ? "/mi-cuenta" : "/login"}
          className="sz-account"
        >
          <UserRound size={21} />

          <span>
            {sesionIniciada
              ? "Mi cuenta"
              : "Iniciar sesión"}
          </span>
        </Link>

      </header>

      {/* SECCIÓN PRINCIPAL */}

      <section className="sz-hero">

        <span className="sz-hero-label">
          BARBERÍA · BUENOS AIRES
        </span>

        <h1>Tu estilo comienza acá.</h1>

        <p>
          Cortes, diseño y barba.
        </p>

        {/* RESERVAR */}

        <Link
          to="/reservar"
          className="sz-reservar"
        >
          Reservar turno

          <ArrowRight size={22} />
        </Link>

        {/* ACCESOS SECUNDARIOS */}

        <div className="sz-accesos">

          <a
            className="sz-ubicacion"
            href="https://maps.app.goo.gl/dhrQK5jfZaMcPRLp8"
            target="_blank"
            rel="noopener noreferrer"
          >
            <MapPin size={18} />

            Ubicación
          </a>

          <div className="sz-install">
            <InstalarApp />
          </div>

        </div>

      </section>

      {/* PRODUCTOS */}

      {hayProductos && (

        <section className="sz-productos">

          <div className="sz-productos-header">

            <h2>Nuestros productos</h2>

            <Link
              to="/productos"
              className="sz-ver-todos"
            >
              Ver todos

              <ArrowRight size={17} />
            </Link>

          </div>

          <div className="sz-productos-grid">

            {productos.slice(0, 4).map((producto) => (

              <article
                className="sz-producto-card"
                key={producto.id}
              >

                <div className="sz-producto-imagen">

                  {producto.imagen_url ? (

                    <img
                      src={producto.imagen_url}
                      alt={producto.nombre}
                      loading="lazy"
                    />

                  ) : (

                    <Package size={42} />

                  )}

                </div>

                <div className="sz-producto-contenido">

                  <h3>{producto.nombre}</h3>

                  <strong className="sz-producto-precio">
                    ${Number(producto.precio).toLocaleString("es-AR")}
                  </strong>

                  <span
                    className={
                      producto.stock > 0
                        ? "sz-stock disponible"
                        : "sz-stock agotado"
                    }
                  >

                    {producto.stock > 0
                      ? "Disponible"
                      : "Agotado"}

                  </span>

                </div>

              </article>

            ))}

          </div>

        </section>

      )}

    </main>
  );
}

export default Inicio;