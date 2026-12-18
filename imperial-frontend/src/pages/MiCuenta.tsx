import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  UserRound,
  CalendarDays,
  ShoppingBag,
  LogOut,
  ArrowRight,
  ArrowLeft,
  Phone,
  CheckCircle2,
  Clock,
  History,
} from "lucide-react";

import {
  obtenerToken,
  cerrarSesionCliente,
  peticionCliente,
} from "../lib/clienteAuth";

import "./Cliente.css";
import "./ClienteTurnos.css";

type Cliente = {
  id: number | string;
  nombre: string;
  telefono: string;
};

type Turno = {
  id: number | string;
  servicio: string;
  fecha: string;
  hora: string;
  estado: string;
};

function fechaTurno(turno: Turno) {
  return new Date(
    `${turno.fecha.slice(0, 10)}T${turno.hora.slice(0, 5)}:00-03:00`
  ).getTime();
}

function MiCuenta() {
  const navigate = useNavigate();

  const [cliente, setCliente] = useState<Cliente | null>(null);

  const [turnos, setTurnos] = useState<Turno[]>([]);

  const [error, setError] = useState("");
  const [errorTurnos, setErrorTurnos] = useState(false);
  const [version, setVersion] = useState(0);
  const [cargando, setCargando] = useState(true);

  // CARGAR PERFIL Y RESERVAS

  useEffect(() => {
    const controller = new AbortController();

    if (!obtenerToken()) {
      navigate("/login", { replace: true });
      return;
    }

    setError("");
    setErrorTurnos(false);
    setCargando(true);

    async function cargarCuenta() {
      try {
        const [perfil, reservas] = await Promise.allSettled([
          peticionCliente("/perfil", {
            signal: controller.signal,
          }),

          peticionCliente("/turnos", {
            signal: controller.signal,
          }),
        ]);

        if (controller.signal.aborted) return;

        if (!obtenerToken()) {
          navigate("/login", { replace: true });
          return;
        }

        if (perfil.status === "rejected") {
          throw new Error("No se pudo cargar tu cuenta");
        }

        setCliente(perfil.value.cliente);

        if (reservas.status === "fulfilled") {
          setTurnos(reservas.value.turnos || []);
        } else {
          setTurnos([]);
          setErrorTurnos(true);
        }

      } catch (error) {
        if (controller.signal.aborted) return;

        if (!obtenerToken()) {
          navigate("/login", { replace: true });
          return;
        }

        setCliente(null);

        setError(
          error instanceof Error
            ? error.message
            : "No se pudo cargar tu cuenta"
        );

      } finally {
        if (!controller.signal.aborted) {
          setCargando(false);
        }
      }
    }

    cargarCuenta();

    return () => controller.abort();

  }, [navigate, version]);

  // BUSCAR PRÓXIMO TURNO CONFIRMADO

  const proximoTurno = turnos
    .filter(
      (turno) =>
        turno.estado.trim().toUpperCase() === "CONFIRMADO" &&
        fechaTurno(turno) > Date.now()
    )
    .sort(
      (a, b) => fechaTurno(a) - fechaTurno(b)
    )[0];

  const tieneTurnoActivo = Boolean(proximoTurno);

  // CERRAR SESIÓN

  function salir() {
    cerrarSesionCliente();

    navigate("/", { replace: true });
  }

  // CARGANDO

  if (cargando || !cliente) {
    return (
      <main className="cliente-page cliente-cuenta-page">

        <section className="cliente-card">

          <p>
            {error || "Cargando tu cuenta..."}
          </p>

          {error && (
            <button
              className="cliente-btn-primary"
              onClick={() => setVersion((v) => v + 1)}
            >
              Reintentar
            </button>
          )}

        </section>

      </main>
    );
  }

  // FORMATEAR NOMBRE

  const nombreCompleto = cliente.nombre
    .trim()
    .split(/\s+/)
    .map(
      (palabra) =>
        palabra.charAt(0).toUpperCase() + palabra.slice(1)
    )
    .join(" ");

  const primerNombre = nombreCompleto.split(" ")[0];

  return (
    <main className="cliente-page cliente-cuenta-page">

      <button
        className="cliente-volver"
        aria-label="Volver al inicio"
        onClick={() => navigate("/")}
      >
        <ArrowLeft size={22} />
      </button>

      <section className="cliente-card cliente-cuenta-card">

        <div className="cliente-logo">
          <UserRound size={35} />
        </div>

        <h1>¡Hola, {primerNombre}!</h1>

        <span className="cliente-marca">
          STYLE ZERØ · BARBER STUDIO
        </span>

        {/* DATOS PERSONALES */}

        <div className="cliente-perfil">

          <UserRound size={20} />

          <div>
            <small>Nombre</small>
            <strong>{nombreCompleto}</strong>
          </div>

        </div>

        <div className="cliente-perfil">

          <Phone size={20} />

          <div>
            <small>WhatsApp</small>
            <strong>{cliente.telefono}</strong>
          </div>

        </div>

        {/* PRÓXIMA RESERVA */}

        {proximoTurno && (

          <div className="cliente-proximo-turno">

            <div className="cliente-proximo-estado">

              <CheckCircle2 size={19} />

              <span>Tenés un turno confirmado</span>

            </div>

            <h3>{proximoTurno.servicio}</h3>

            <div className="cliente-proximo-datos">

              <span>
                <CalendarDays size={17} />

                {proximoTurno.fecha
                  .slice(0, 10)
                  .split("-")
                  .reverse()
                  .join("/")}
              </span>

              <span>
                <Clock size={17} />

                {proximoTurno.hora.slice(0, 5)} hs
              </span>

            </div>

          </div>

        )}

        {errorTurnos && (
          <p className="cliente-error">
            No se pudo consultar tu próxima reserva.
            Podés comprobarla en Mis turnos.
          </p>
        )}

        {/* OPCIONES DE LA CUENTA */}

        <div className="cliente-opciones">

          {/* SI TIENE RESERVA, MOSTRAR MIS TURNOS */}

          {tieneTurnoActivo || errorTurnos ? (

            <button
              className="cliente-opcion-principal"
              onClick={() => navigate("/mis-turnos")}
            >
              <CalendarDays size={23} />

              <span>Mis turnos</span>

              <ArrowRight size={19} />
            </button>

          ) : (

            <>

              <button
                className="cliente-opcion-principal"
                onClick={() => navigate("/reservar")}
              >
                <CalendarDays size={23} />

                <span>Reservar turno</span>

                <ArrowRight size={19} />
              </button>

              <button
                onClick={() => navigate("/mis-turnos")}
              >
                <History size={23} />

                <span>Mis turnos</span>

                <ArrowRight size={19} />
              </button>

            </>

          )}

          <button
            onClick={() => navigate("/productos")}
          >
            <ShoppingBag size={23} />

            <span>Ver productos</span>

            <ArrowRight size={19} />
          </button>

          <button
            className="cliente-salir"
            onClick={salir}
          >
            <LogOut size={23} />

            <span>Cerrar sesión</span>
          </button>

        </div>

      </section>

    </main>
  );
}

export default MiCuenta;