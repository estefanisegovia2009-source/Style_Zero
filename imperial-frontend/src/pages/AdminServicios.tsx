
import { useEffect, useState } from "react";
import {
  Scissors,
  Plus,
  Pencil,
  Clock,
  RefreshCw,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import { toast } from "sonner";

const API = import.meta.env.VITE_API_URL || "/api";

type Servicio = {
  id: number;
  nombre: string;
  precio: number;
  duracion: number;
  activo: boolean;
};

const formularioInicial = {
  nombre: "",
  precio: "",
  duracion: "45",
  activo: true,
};

function AdminServicios() {
  const [servicios, setServicios] = useState<Servicio[]>([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const [modal, setModal] = useState(false);
  const [editando, setEditando] = useState<number | null>(null);

  const [formulario, setFormulario] =
    useState(formularioInicial);

  async function peticion(
    ruta: string,
    opciones: RequestInit = {}
  ) {
    const { data } = await supabase.auth.getSession();

    if (!data.session) {
      throw new Error("Debes iniciar sesión");
    }

    const respuesta = await fetch(`${API}${ruta}`, {
      ...opciones,
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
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

  // CARGAR SERVICIOS

  async function cargarServicios() {
    setCargando(true);
    setError("");

    try {
      const resultado = await peticion("/admin/servicios");

      setServicios(resultado.servicios);

    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Error al consultar servicios"
      );
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargarServicios();
  }, []);

  // NUEVO SERVICIO

  function abrirNuevo() {
    setEditando(null);
    setFormulario(formularioInicial);
    setModal(true);
  }

  // EDITAR SERVICIO

  function abrirEditar(servicio: Servicio) {
    setEditando(servicio.id);

    setFormulario({
      nombre: servicio.nombre,
      precio: String(servicio.precio),
      duracion: String(servicio.duracion),
      activo: servicio.activo,
    });

    setModal(true);
  }

  // GUARDAR SERVICIO

  async function guardarServicio() {
    if (guardando) return;

    const precio = Number(formulario.precio);
    const duracion = Number(formulario.duracion);

    if (
      !formulario.nombre.trim() ||
      !Number.isFinite(precio) ||
      precio <= 0 ||
      !Number.isInteger(duracion) ||
      duracion < 5 ||
      duracion > 45
    ) {
      toast.error("Completá correctamente los datos");
      return;
    }

    setGuardando(true);

    try {
      const resultado = await peticion(
        editando !== null
          ? `/admin/servicios/${editando}`
          : "/admin/servicios",
        {
          method: editando !== null ? "PUT" : "POST",

          body: JSON.stringify({
            nombre: formulario.nombre.trim(),
            precio,
            duracion,
            activo: formulario.activo,
          }),
        }
      );

      toast.success(resultado.mensaje);

      setModal(false);

      await cargarServicios();

    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Error al guardar el servicio"
      );
    } finally {
      setGuardando(false);
    }
  }

  // ACTIVAR O DESACTIVAR

  async function cambiarActivo(servicio: Servicio) {
    if (guardando) return;

    const accion = servicio.activo
      ? "desactivar"
      : "activar";

    if (
      !window.confirm(
        `¿Querés ${accion} ${servicio.nombre}?`
      )
    ) return;

    setGuardando(true);

    try {
      await peticion(
        `/admin/servicios/${servicio.id}`,
        {
          method: "PUT",

          body: JSON.stringify({
            nombre: servicio.nombre,
            precio: Number(servicio.precio),
            duracion: Number(servicio.duracion),
            activo: !servicio.activo,
          }),
        }
      );

      toast.success(
        servicio.activo
          ? "Servicio desactivado"
          : "Servicio activado"
      );

      await cargarServicios();

    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Error al actualizar"
      );
    } finally {
      setGuardando(false);
    }
  }

  return (
    <>
      <p className="admin-subtitle">
        Administrá los servicios y precios de tu barbería.
      </p>

      <div className="admin-stats">

        <article className="admin-stat-card">
          <Scissors size={25} />
          <p>Servicios totales</p>
          <h2>{servicios.length}</h2>
        </article>

        <article className="admin-stat-card">
          <Scissors size={25} color="#16a34a" />
          <p>Servicios activos</p>
          <h2>
            {servicios.filter((s) => s.activo).length}
          </h2>
        </article>

        <article className="admin-stat-card">
          <Scissors size={25} color="#dc2626" />
          <p>Desactivados</p>
          <h2>
            {servicios.filter((s) => !s.activo).length}
          </h2>
        </article>

      </div>

      <div className="admin-filtros">

        <button
          className="admin-btn"
          disabled={guardando}
          onClick={abrirNuevo}
        >
          <Plus size={20} />
          Nuevo servicio
        </button>

        <button
          className="admin-btn reprogramar"
          disabled={cargando || guardando}
          onClick={cargarServicios}
        >
          <RefreshCw size={18} />
          Actualizar
        </button>

      </div>

      {cargando && <p>Cargando servicios...</p>}

      {error && (
        <p style={{ color: "#dc2626" }}>{error}</p>
      )}

      <div className="admin-servicios-grid">

        {!cargando && !error && servicios.map((servicio) => (
          <article
            className="admin-servicio-card"
            key={servicio.id}
          >

            <div className="admin-servicio-superior">

              <div className="admin-servicio-icono">
                <Scissors size={28} />
              </div>

              <span
                className={
                  servicio.activo
                    ? "servicio-activo"
                    : "servicio-inactivo"
                }
              >
                {servicio.activo
                  ? "ACTIVO"
                  : "DESACTIVADO"}
              </span>

            </div>

            <h2>{servicio.nombre}</h2>

            <p className="admin-servicio-duracion">
              <Clock size={17} />
              {servicio.duracion} minutos
            </p>

            <h1 className="admin-servicio-precio">
              ${Number(servicio.precio).toLocaleString("es-AR")}
            </h1>

            <div className="admin-acciones">

              <button
                className="admin-btn"
                disabled={guardando}
                onClick={() => abrirEditar(servicio)}
              >
                <Pencil size={16} />
                Editar
              </button>

              <button
                className={
                  servicio.activo
                    ? "admin-btn cancelar"
                    : "admin-btn realizado"
                }
                disabled={guardando}
                onClick={() => cambiarActivo(servicio)}
              >
                {servicio.activo
                  ? "Desactivar"
                  : "Activar"}
              </button>

            </div>

          </article>
        ))}

      </div>

      {!cargando && !error && servicios.length === 0 && (
        <div className="admin-empty">
          Todavía no hay servicios registrados.
        </div>
      )}

      {modal && (
        <div className="admin-modal-fondo">

          <section
            className="admin-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Editar servicio"
          >

            <h2>
              {editando !== null
                ? "Editar servicio"
                : "Nuevo servicio"}
            </h2>

            <label>Nombre del servicio</label>

            <input
              value={formulario.nombre}
              maxLength={100}
              disabled={guardando}
              placeholder="Ejemplo: Corte de cabello"
              onChange={(e) =>
                setFormulario({
                  ...formulario,
                  nombre: e.target.value,
                })
              }
            />

            <label>Precio en pesos</label>

            <input
              type="number"
              min="1"
              step="0.01"
              disabled={guardando}
              value={formulario.precio}
              onChange={(e) =>
                setFormulario({
                  ...formulario,
                  precio: e.target.value,
                })
              }
            />

            <label>Duración en minutos</label>

            <input
              type="number"
              min="5"
              max="45"
              step="1"
              disabled={guardando}
              value={formulario.duracion}
              onChange={(e) =>
                setFormulario({
                  ...formulario,
                  duracion: e.target.value,
                })
              }
            />

            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
              }}
            >
              <input
                type="checkbox"
                checked={formulario.activo}
                disabled={guardando}
                onChange={(e) =>
                  setFormulario({
                    ...formulario,
                    activo: e.target.checked,
                  })
                }
              />

              Disponible para reservar
            </label>

            <button
              className="admin-btn realizado"
              disabled={guardando}
              onClick={guardarServicio}
            >
              {guardando
                ? "Guardando..."
                : "Guardar servicio"}
            </button>

            <button
              className="admin-btn cancelar"
              disabled={guardando}
              onClick={() => setModal(false)}
            >
              Volver
            </button>

          </section>

        </div>
      )}
    </>
  );
}

export default AdminServicios;
