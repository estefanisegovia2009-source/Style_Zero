
import { useEffect, useState } from "react";
import { CalendarPlus } from "lucide-react";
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

type Props = {
  alReservar: (fecha: string) => void;
};

function obtenerHoy() {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Buenos_Aires",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const valor = (tipo: string) =>
    partes.find((p) => p.type === tipo)?.value;

  return `${valor("year")}-${valor("month")}-${valor("day")}`;
}

function AdminNuevoTurno({ alReservar }: Props) {
  const [servicios, setServicios] = useState<Servicio[]>([]);
  const [servicio, setServicio] = useState("");
  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");
  const [fecha, setFecha] = useState(obtenerHoy());
  const [hora, setHora] = useState("");
  const [horarios, setHorarios] = useState<string[]>([]);
  const [guardando, setGuardando] = useState(false);
  const [buscando, setBuscando] = useState(false);
  const [cargandoServicios, setCargandoServicios] = useState(true);

  // CARGAR SERVICIOS ACTIVOS

  useEffect(() => {
    const controller = new AbortController();

    async function cargarServicios() {
      try {
        const { data } = await supabase.auth.getSession();

        if (!data.session) {
          throw new Error("Debes iniciar sesión");
        }

        const respuesta = await fetch(
          `${API}/admin/servicios`,
          {
            cache: "no-store",
            signal: controller.signal,
            headers: {
              Authorization: `Bearer ${data.session.access_token}`,
            },
          }
        );

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
          throw new Error(resultado.error);
        }

        if (!controller.signal.aborted) {
          setServicios(
            resultado.servicios.filter(
              (item: Servicio) => item.activo === true
            )
          );
        }

      } catch {
        if (!controller.signal.aborted) {
          toast.error("No se pudieron cargar los servicios");
        }
      } finally {
        if (!controller.signal.aborted) {
          setCargandoServicios(false);
        }
      }
    }

    cargarServicios();

    return () => controller.abort();

  }, []);

  // BUSCAR HORARIOS DISPONIBLES

  async function buscarHorarios() {
    if (!fecha || fecha < obtenerHoy()) {
      toast.error("Elegí una fecha válida");
      return;
    }

    if (!servicio) {
      toast.error("Seleccioná un servicio");
      return;
    }

    setBuscando(true);
    setHora("");
    setHorarios([]);

    try {
      const respuesta = await fetch(
        `${API}/disponibilidad?fecha=${encodeURIComponent(fecha)}`,
        { cache: "no-store" }
      );

      const resultado = await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(resultado.error);
      }

      setHorarios(resultado.horarios);

      if (resultado.horarios.length === 0) {
        toast.info("No hay horarios disponibles");
      }

    } catch {
      toast.error("Error al consultar horarios");
    } finally {
      setBuscando(false);
    }
  }

  // GUARDAR TURNO MANUAL SIN EMAIL

  async function guardarTurno() {
    if (guardando || buscando || cargandoServicios) return;

    const numero = telefono.replace(/[\s()-]/g, "");

    const whatsapp = /^\d{10}$/.test(numero)
      ? `+549${numero}`
      : numero;

    if (
      !nombre.trim() ||
      !servicio ||
      !servicios.some(
        (item) => String(item.id) === servicio
      ) ||
      !fecha ||
      fecha < obtenerHoy() ||
      !horarios.includes(hora) ||
      !/^\+\d{10,15}$/.test(whatsapp)
    ) {
      toast.error("Completá todos los datos correctamente");
      return;
    }

    setGuardando(true);

    try {
      const { data } = await supabase.auth.getSession();

      if (!data.session) {
        throw new Error("Debes iniciar sesión");
      }

      const respuesta = await fetch(
        `${API}/admin/turnos`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${data.session.access_token}`,
          },

          body: JSON.stringify({
            servicio_id: Number(servicio),
            nombre: nombre.trim(),
            telefono: whatsapp,
            fecha,
            hora,
          }),
        }
      );

      const resultado = await respuesta.json();

      if (!respuesta.ok) {
        if (respuesta.status === 409) {
          setHora("");
          setHorarios([]);
        }

        throw new Error(
          resultado.error || "No se pudo reservar el turno"
        );
      }

      toast.success("Turno agendado correctamente");

      alReservar(fecha);

    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "No se pudo reservar"
      );
    } finally {
      setGuardando(false);
    }
  }

  const seleccionado = servicios.find(
    (item) => String(item.id) === servicio
  );

  return (
    <>
      <p className="admin-subtitle">
        Agendá manualmente un turno para un cliente.
      </p>

      <fieldset
        className="admin-form-card"
        disabled={guardando || buscando || cargandoServicios}
        style={{ border: "none" }}
      >

        {/* DATOS DEL CLIENTE */}

        <h2>Datos del cliente</h2>

        <label>Nombre y apellido</label>

        <input
          value={nombre}
          placeholder="Nombre del cliente"
          onChange={(e) => setNombre(e.target.value)}
        />

        <label>WhatsApp</label>

        <input
          type="tel"
          value={telefono}
          placeholder="11 1234 5678"
          onChange={(e) => setTelefono(e.target.value)}
        />

        {/* DATOS DEL TURNO */}

        <h2>Datos del turno</h2>

        <label>Servicio</label>

        <select
          value={servicio}
          onChange={(e) => {
            setServicio(e.target.value);
            setHora("");
            setHorarios([]);
          }}
        >

          <option value="">
            {cargandoServicios
              ? "Cargando servicios..."
              : "Seleccionar servicio"}
          </option>

          {servicios.map((item) => (
            <option key={item.id} value={item.id}>
              {item.nombre} - $
              {Number(item.precio).toLocaleString("es-AR")}
            </option>
          ))}

        </select>

        {!cargandoServicios && servicios.length === 0 && (
          <p className="admin-subtitle">
            No hay servicios activos disponibles.
          </p>
        )}

        <label>Fecha</label>

        <input
          type="date"
          min={obtenerHoy()}
          value={fecha}
          onChange={(e) => {
            setFecha(e.target.value);
            setHora("");
            setHorarios([]);
          }}
        />

        <button
          className="admin-btn"
          onClick={buscarHorarios}
          disabled={
            buscando ||
            guardando ||
            cargandoServicios ||
            !servicio ||
            !fecha
          }
        >
          {buscando
            ? "Buscando..."
            : "Buscar horarios"}
        </button>

        {/* HORARIOS DISPONIBLES */}

        {horarios.length > 0 && (
          <>
            <label>Horario disponible</label>

            <div className="admin-horarios">

              {horarios.map((item) => (
                <button
                  key={item}
                  className={
                    hora === item
                      ? "admin-hora seleccionada"
                      : "admin-hora"
                  }
                  onClick={() => setHora(item)}
                >
                  {item}
                </button>
              ))}

            </div>
          </>
        )}

        {/* RESUMEN DEL TURNO */}

        {seleccionado && (
          <div className="admin-resumen-reserva">

            <strong>{seleccionado.nombre}</strong>

            <p>Duración: {seleccionado.duracion} minutos</p>

            <p>{fecha} {hora}</p>

            <h2>
              ${Number(seleccionado.precio).toLocaleString("es-AR")}
            </h2>

          </div>
        )}

        {/* CONFIRMAR RESERVA */}

        <button
          className="admin-btn realizado"
          disabled={
            guardando ||
            buscando ||
            cargandoServicios ||
            !hora ||
            !servicio
          }
          onClick={guardarTurno}
        >
          <CalendarPlus size={20} />

          {guardando
            ? "Guardando..."
            : "Confirmar nuevo turno"}
        </button>

      </fieldset>
    </>
  );
}

export default AdminNuevoTurno;
