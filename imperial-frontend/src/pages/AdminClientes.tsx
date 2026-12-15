
import { useEffect, useState } from "react";
import { Search, Users, MessageCircle } from "lucide-react";
import { supabase } from "../lib/supabase";

const API = import.meta.env.VITE_API_URL || "/api";

type Cliente = {
  nombre: string;
  telefono: string;
  total_turnos: number;
  cortes_realizados: number;
  cancelaciones: number;
  ultima_visita: string | null;
};

function AdminClientes() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  // CARGAR CLIENTES

  useEffect(() => {
    const controller = new AbortController();

    async function cargarClientes() {
      try {
        const { data } = await supabase.auth.getSession();

        if (!data.session) {
          throw new Error("Debes iniciar sesión");
        }

        const respuesta = await fetch(
          `${API}/admin/clientes`,
          {
            signal: controller.signal,
            cache: "no-store",

            headers: {
              Authorization: `Bearer ${data.session.access_token}`,
            },
          }
        );

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
          throw new Error(
            resultado.error || "Error al consultar clientes"
          );
        }

        if (!controller.signal.aborted) {
          setClientes(resultado.clientes);
        }

      } catch (error) {
        if (!controller.signal.aborted) {
          setError(
            error instanceof Error
              ? error.message
              : "Error al consultar clientes"
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setCargando(false);
        }
      }
    }

    cargarClientes();

    return () => controller.abort();

  }, []);

  // BUSCAR POR NOMBRE O TELÉFONO

  const filtrados = clientes.filter((cliente) => {
    const texto = busqueda.toLowerCase().trim();

    const nombre = (cliente.nombre || "").toLowerCase();

    const telefono = (cliente.telefono || "")
      .replace(/\D/g, "");

    const numeroBuscado = texto.replace(/\D/g, "");

    return (
      nombre.includes(texto) ||
      (
        numeroBuscado.length > 0 &&
        telefono.includes(numeroBuscado)
      )
    );
  });

  return (
    <>
      <p className="admin-subtitle">
        Consultá los clientes de tu barbería.
      </p>

      {/* ESTADÍSTICAS */}

      <div className="admin-stats">

        <article className="admin-stat-card">

          <Users size={25} />

          <p>Clientes registrados</p>

          <h2>
            {cargando ? "..." : clientes.length}
          </h2>

        </article>

      </div>

      {/* BUSCADOR */}

      <div className="admin-buscador">

        <Search size={20} />

        <input
          type="text"
          placeholder="Buscar por nombre o teléfono"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />

      </div>

      {/* ESTADO DE CARGA */}

      {cargando && (
        <p>Cargando clientes...</p>
      )}

      {error && (
        <p style={{ color: "#dc2626" }}>
          {error}
        </p>
      )}

      {!cargando && !error && filtrados.length === 0 && (
        <div className="admin-empty">
          No se encontraron clientes.
        </div>
      )}

      {/* LISTADO DE CLIENTES */}

      <div className="admin-clientes-grid">

        {!cargando && !error && filtrados.map((cliente) => (
          <article
            className="admin-cliente-card"
            key={cliente.telefono}
          >

            <div className="admin-cliente-avatar">
              {(cliente.nombre || "?")
                .charAt(0)
                .toUpperCase()}
            </div>

            <h3>
              {cliente.nombre || "Sin nombre"}
            </h3>

            <p>
              WhatsApp: {cliente.telefono}
            </p>

            {/* HISTORIAL */}

            <div className="admin-cliente-detalle">

              <p>
                Turnos:
                <strong> {cliente.total_turnos}</strong>
              </p>

              <p>
                Cortes realizados:
                <strong> {cliente.cortes_realizados}</strong>
              </p>

              <p>
                Cancelaciones:
                <strong> {cliente.cancelaciones}</strong>
              </p>

              <p>
                Última visita:
                <strong>
                  {" "}
                  {cliente.ultima_visita || "Sin visitas"}
                </strong>
              </p>

            </div>

            {/* CONTACTAR POR WHATSAPP */}

            {cliente.telefono && (
              <a
                className="admin-btn whatsapp"
                href={`https://wa.me/${cliente.telefono.replace(/\D/g, "")}`}
                target="_blank"
                rel="noopener noreferrer"
              >

                <MessageCircle size={18} />

                Contactar

              </a>
            )}

          </article>
        ))}

      </div>
    </>
  );
}

export default AdminClientes;
