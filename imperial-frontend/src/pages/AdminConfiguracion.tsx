import { useEffect, useState } from "react";

import {
  CalendarDays,
  CalendarX,
  Clock,
  Save,
  Trash2,
  Plus,
  Check,
} from "lucide-react";

import { supabase } from "../lib/supabase";
import { toast } from "sonner";

import "./AdminConfiguracion.css";

const API = import.meta.env.VITE_API_URL || "/api";

const DIAS = [
  { id: 1, nombre: "Lunes" },
  { id: 2, nombre: "Martes" },
  { id: 3, nombre: "Miércoles" },
  { id: 4, nombre: "Jueves" },
  { id: 5, nombre: "Viernes" },
  { id: 6, nombre: "Sábado" },
];

const HORARIOS = [
  "10:00",
  "10:45",
  "11:30",
  "12:15",
  "13:00",
  "13:45",
  "14:30",
  "15:15",
  "16:00",
  "16:45",
  "17:30",
  "18:15",
  "19:30",
];

type Configuracion = {
  dias: number[];
  horarios: string[];
  fechas_bloqueadas: string[];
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

// PETICIONES AL BACKEND

async function peticion(opciones: RequestInit = {}) {
  const { data } = await supabase.auth.getSession();

  if (!data.session) {
    throw new Error("Debés iniciar sesión");
  }

  const respuesta = await fetch(
    `${API}/admin/configuracion`,
    {
      ...opciones,
      cache: "no-store",

      headers: {
        "Content-Type": "application/json",
        Authorization:
          `Bearer ${data.session.access_token}`,
      },
    }
  );

  const resultado = await respuesta.json();

  if (!respuesta.ok) {
    throw new Error(
      resultado.error || "Error de conexión"
    );
  }

  return resultado;
}

function AdminConfiguracion() {
  const [config, setConfig] =
    useState<Configuracion | null>(null);

  const [fecha, setFecha] = useState("");
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);

  // CARGAR CONFIGURACIÓN

  useEffect(() => {
    const controller = new AbortController();

    async function cargar() {
      setCargando(true);
      setError("");

      try {
        const resultado = await peticion({
          signal: controller.signal,
        });

        if (!controller.signal.aborted) {
          setConfig(resultado.configuracion);
        }

      } catch (error) {
        if (controller.signal.aborted) return;

        setError(
          error instanceof Error
            ? error.message
            : "Error al cargar la configuración"
        );

      } finally {
        if (!controller.signal.aborted) {
          setCargando(false);
        }
      }
    }

    cargar();

    return () => controller.abort();

  }, [version]);

  // ACTIVAR O DESACTIVAR DÍA

  function cambiarDia(dia: number) {
    setConfig((anterior) => {
      if (!anterior) return anterior;

      return {
        ...anterior,

        dias: anterior.dias.includes(dia)
          ? anterior.dias.filter((d) => d !== dia)
          : [...anterior.dias, dia],
      };
    });
  }

  // ACTIVAR O DESACTIVAR HORARIO

  function cambiarHorario(hora: string) {
    setConfig((anterior) => {
      if (!anterior) return anterior;

      return {
        ...anterior,

        horarios: anterior.horarios.includes(hora)
          ? anterior.horarios.filter((h) => h !== hora)
          : [...anterior.horarios, hora],
      };
    });
  }

  // BLOQUEAR FECHA

  function bloquearFecha() {
    if (!config || !fecha || fecha < obtenerHoy()) {
      toast.error("Seleccioná una fecha válida");
      return;
    }

    if (config.fechas_bloqueadas.includes(fecha)) {
      toast.error("Esa fecha ya está bloqueada");
      return;
    }

    setConfig({
      ...config,

      fechas_bloqueadas: [
        ...config.fechas_bloqueadas,
        fecha,
      ].sort(),
    });

    setFecha("");
  }

  // DESBLOQUEAR FECHA

  function eliminarFecha(fechaEliminar: string) {
    setConfig((anterior) => {
      if (!anterior) return anterior;

      return {
        ...anterior,

        fechas_bloqueadas:
          anterior.fechas_bloqueadas.filter(
            (f) => f !== fechaEliminar
          ),
      };
    });
  }

  // GUARDAR CONFIGURACIÓN

  async function guardar() {
    if (!config || guardando) return;

    if (
      (
        config.dias.length === 0 ||
        config.horarios.length === 0
      ) &&
      !window.confirm(
        "No habrá horarios disponibles para nuevas reservas. ¿Continuar?"
      )
    ) {
      return;
    }

    setGuardando(true);

    try {
      const resultado = await peticion({
        method: "PUT",
        body: JSON.stringify(config),
      });

      setConfig(resultado.configuracion);

      toast.success(resultado.mensaje);

    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "No se pudieron guardar los cambios"
      );

    } finally {
      setGuardando(false);
    }
  }

  // CARGANDO

  if (cargando) {
    return (
      <div className="admin-empty">
        Cargando configuración...
      </div>
    );
  }

  // ERROR

  if (error || !config) {
    return (
      <div className="admin-empty">

        <p>{error || "Configuración no disponible"}</p>

        <button
          className="admin-btn"
          onClick={() => setVersion((v) => v + 1)}
        >
          Reintentar
        </button>

      </div>
    );
  }

  return (
    <div className="configuracion-page">

      <fieldset
        className="configuracion-form"
        disabled={guardando}
      >

        {/* DÍAS DE ATENCIÓN */}

        <section className="config-card">

          <div className="config-titulo">

            <CalendarDays size={24} />

            <h2>Días de atención</h2>

          </div>

          <p>
            Seleccioná los días que trabaja la barbería.
          </p>

          <div className="config-dias">

            {DIAS.map((dia) => (
              <button
                type="button"
                key={dia.id}
                aria-pressed={config.dias.includes(dia.id)}
                className={
                  config.dias.includes(dia.id)
                    ? "config-opcion activa"
                    : "config-opcion"
                }
                onClick={() => cambiarDia(dia.id)}
              >
                {config.dias.includes(dia.id) && (
                  <Check size={15} />
                )}

                {dia.nombre}
              </button>
            ))}

            <button
              type="button"
              className="config-opcion"
              disabled
            >
              Domingo
            </button>

          </div>

          <div className="config-info">
            {config.dias.length} días de atención por semana.
          </div>

        </section>

        {/* HORARIOS */}

        <section className="config-card">

          <div className="config-titulo">

            <Clock size={24} />

            <h2>Horarios disponibles</h2>

          </div>

          <p>
            Presioná un horario para activarlo o desactivarlo.
          </p>

          <div className="config-horarios">

            {HORARIOS.map((hora) => (
              <button
                key={hora}
                type="button"
                aria-pressed={config.horarios.includes(hora)}
                className={
                  config.horarios.includes(hora)
                    ? "config-opcion activa"
                    : "config-opcion"
                }
                onClick={() => cambiarHorario(hora)}
              >
                {hora}
              </button>
            ))}

          </div>

          <div className="config-info">
            {config.horarios.length} horarios habilitados por día.
          </div>

        </section>

        {/* BLOQUEAR FECHAS */}

        <section className="config-card">

          <div className="config-titulo">

            <CalendarX size={24} />

            <h2>Bloquear fechas</h2>

          </div>

          <p>
            Vacaciones, feriados o días particulares
            en los que no vas a trabajar.
          </p>

          <div className="config-fecha">

            <input
              type="date"
              aria-label="Fecha a bloquear"
              min={obtenerHoy()}
              value={fecha}
              onChange={(e) => setFecha(e.target.value)}
            />

            <button
              type="button"
              className="config-agregar"
              onClick={bloquearFecha}
            >
              <Plus size={19} />

              Bloquear fecha
            </button>

          </div>

          {config.fechas_bloqueadas.length === 0 && (

            <div className="config-vacio">

              <CalendarDays size={30} />

              <span>No hay fechas bloqueadas.</span>

            </div>

          )}

          <div className="config-lista">

            {config.fechas_bloqueadas.map((f) => (

              <div
                className="config-fecha-item"
                key={f}
              >

                <CalendarX size={20} />

                <span>
                  {f.split("-").reverse().join("/")}
                </span>

                <button
                  type="button"
                  aria-label={`Desbloquear ${f}`}
                  onClick={() => eliminarFecha(f)}
                >
                  <Trash2 size={19} />
                </button>

              </div>

            ))}

          </div>

          <div className="config-aviso">
            Las reservas existentes no se cancelan
            automáticamente al bloquear una fecha.
          </div>

        </section>

        {/* GUARDAR */}

        <button
          type="button"
          className="config-guardar"
          onClick={guardar}
          disabled={guardando}
        >
          <Save size={20} />

          {guardando
            ? "Guardando..."
            : "Guardar configuración"}
        </button>

      </fieldset>

    </div>
  );
}

export default AdminConfiguracion;