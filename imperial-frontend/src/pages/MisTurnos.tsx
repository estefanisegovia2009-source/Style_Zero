import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  CalendarDays,
  Clock,
  Scissors,
  RefreshCw,
  CalendarClock,
  CheckCircle2,
  Plus,
} from "lucide-react";

import {
  obtenerToken,
  peticionCliente,
} from "../lib/clienteAuth";

import "./Cliente.css";
import "./ClienteTurnos.css";

type Turno = {
  id: number | string;
  fecha: string;
  hora: string;
  servicio: string;
  precio: number | string;
  estado: string;
  token_gestion: string | null;
};

function fechaTurno(turno: Turno) {
  return new Date(
    `${turno.fecha.slice(0, 10)}T${turno.hora.slice(0, 5)}:00-03:00`
  ).getTime();
}

function estadoTurno(turno: Turno) {
  return turno.estado.trim().toUpperCase();
}

function formatearFecha(fecha: string) {
  return new Date(
    `${fecha.slice(0, 10)}T12:00:00-03:00`
  ).toLocaleDateString("es-AR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "America/Argentina/Buenos_Aires",
  });
}

function MisTurnos() {
  const navigate = useNavigate();

  const [turnos, setTurnos] = useState<Turno[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const [filtro, setFiltro] = useState("Todos");

  // CARGAR TURNOS

  useEffect(() => {
    const controller = new AbortController();

    if (!obtenerToken()) {
      navigate("/login", { replace: true });
      return;
    }

    setCargando(true);
    setError("");

    async function cargarTurnos() {
      try {
        const data = await peticionCliente("/turnos", {
          signal: controller.signal,
        });

        if (!controller.signal.aborted) {
          setTurnos(data.turnos || []);
        }

      } catch {
        if (controller.signal.aborted) return;

        if (!obtenerToken()) {
          navigate("/login", { replace: true });
          return;
        }

        setError("No se pudieron cargar tus turnos");

      } finally {
        if (!controller.signal.aborted) {
          setCargando(false);
        }
      }
    }

    cargarTurnos();

    return () => controller.abort();

  }, [navigate, version]);

  // FILTRAR Y ORDENAR TURNOS

  const turnosFiltrados = turnos
    .filter((turno) => {
      const estado = estadoTurno(turno);

      if (filtro === "Todos") {
        return estado !== "CANCELADO";
      }

      return estado === filtro;
    })
    .sort((a, b) => {
      const aProximo =
        estadoTurno(a) === "CONFIRMADO" &&
        fechaTurno(a) > Date.now();

      const bProximo =
        estadoTurno(b) === "CONFIRMADO" &&
        fechaTurno(b) > Date.now();

      if (aProximo !== bProximo) {
        return aProximo ? -1 : 1;
      }

      return aProximo
        ? fechaTurno(a) - fechaTurno(b)
        : fechaTurno(b) - fechaTurno(a);
    });

  const filtros = [
    ["Todos", "Todos"],
    ["CONFIRMADO", "Confirmados"],
    ["REALIZADO", "Realizados"],
    ["CANCELADO", "Cancelados"],
  ];

  return (
    <main className="cliente-page cliente-turnos-page">

      <button
        className="cliente-volver"
        aria-label="Volver a mi cuenta"
        onClick={() => navigate("/mi-cuenta")}
      >
        <ArrowLeft size={22} />
      </button>

      <section className="cliente-card cliente-turnos-card">

        <div className="cliente-logo">
          <CalendarDays size={34} />
        </div>

        <h1>Mis turnos</h1>

        <p className="cliente-subtitle">
          Consultá y gestioná tus reservas.
        </p>

        {/* FILTROS */}

        <div className="cliente-filtros">

          {filtros.map(([valor, texto]) => (
            <button
              key={valor}
              type="button"
              aria-pressed={filtro === valor}
              className={filtro === valor ? "activo" : ""}
              onClick={() => setFiltro(valor)}
            >
              {texto}
            </button>
          ))}

        </div>

        <div className="cliente-turnos-barra">

          <span>
            {cargando || error
              ? ""
              : `${turnosFiltrados.length} ${
                  turnosFiltrados.length === 1
                    ? "reserva"
                    : "reservas"
                }`}
          </span>

          <button
            className="cliente-actualizar"
            disabled={cargando}
            onClick={() => setVersion((v) => v + 1)}
          >
            <RefreshCw size={16} />
            Actualizar
          </button>

        </div>

        {/* CARGANDO */}

        {cargando && (
          <div className="cliente-turno-vacio">
            Cargando tus reservas...
          </div>
        )}

        {/* ERROR */}

        {error && (
          <div className="cliente-turno-vacio">

            <p role="alert" className="cliente-error">
              {error}
            </p>

            <button
              className="cliente-actualizar"
              onClick={() => setVersion((v) => v + 1)}
            >
              Reintentar
            </button>

          </div>
        )}

        {/* SIN TURNOS */}

        {!cargando &&
          !error &&
          turnosFiltrados.length === 0 && (

          <div className="cliente-turno-vacio">

            <CalendarDays size={38} />

            <h3>No tenés turnos en esta sección</h3>

            <p>
              Tus reservas aparecerán acá.
            </p>

          </div>

        )}

        {/* LISTADO DE TURNOS */}

        <div className="cliente-turnos-lista">

          {!cargando &&
            !error &&
            turnosFiltrados.map((turno) => (

              <article
                className="cliente-turno"
                key={turno.id}
              >

                <div className="cliente-turno-header">

                  <span
                    className={`cliente-estado ${estadoTurno(turno).toLowerCase()}`}
                  >
                    {estadoTurno(turno) === "CONFIRMADO" && (
                      <CheckCircle2 size={15} />
                    )}

                    {
                      estadoTurno(turno) === "CONFIRMADO"
                        ? "Confirmado"
                        : estadoTurno(turno) === "REALIZADO"
                        ? "Realizado"
                        : estadoTurno(turno) === "CANCELADO"
                        ? "Cancelado"
                        : turno.estado
                    }
                  </span>

                  <Scissors size={22} />

                </div>

                <h3>{turno.servicio}</h3>

                <div className="cliente-turno-dato">
                  <CalendarDays size={19} />

                  <span>
                    {formatearFecha(turno.fecha)}
                  </span>
                </div>

                <div className="cliente-turno-dato">
                  <Clock size={19} />

                  <span>
                    {turno.hora.slice(0, 5)} hs
                  </span>
                </div>

                <div className="cliente-turno-total">

                  <span>Total del servicio</span>

                  <strong className="cliente-turno-precio">
                    ${Number(turno.precio).toLocaleString("es-AR")}
                  </strong>

                </div>

                {/* MODIFICAR O CANCELAR */}

                {estadoTurno(turno) === "CONFIRMADO" &&
                  fechaTurno(turno) > Date.now() &&
                  turno.token_gestion && (

                  <div className="cliente-turno-acciones">

                    <button
                      type="button"
                      onClick={() =>
                        navigate(
                          `/gestionar/${turno.token_gestion}?accion=modificar`
                        )
                      }
                    >
                      <CalendarClock size={18} />

                      Modificar turno
                    </button>

                    <button
                      type="button"
                      className="cancelar"
                      onClick={() =>
                        navigate(
                          `/gestionar/${turno.token_gestion}?accion=cancelar`
                        )
                      }
                    >
                      Cancelar turno
                    </button>

                  </div>

                )}

              </article>

            ))}

        </div>

        <button
          className="cliente-nueva-reserva"
          onClick={() => navigate("/reservar")}
        >
          <Plus size={18} />

          Reservar nuevo turno
        </button>

      </section>

    </main>
  );
}

export default MisTurnos;