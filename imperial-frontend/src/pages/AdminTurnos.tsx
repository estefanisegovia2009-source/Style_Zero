import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  RefreshCw,
  CalendarCheck,
  Wallet,
  CheckCircle,
  CalendarX,
  CalendarDays,
  PlusCircle,
  Users,
  Menu,
  X,
  Scissors,
  Package,
  Settings,
  LogOut,
} from "lucide-react";

import { supabase } from "../lib/supabase";

import AdminSidebar from "../components/AdminSidebar";
import AdminClientes from "./AdminClientes";
import AdminNuevoTurno from "./AdminNuevoTurno";
import AdminServicios from "./AdminServicios";
import AdminProductos from "./AdminProductos";
import AdminConfiguracion from "./AdminConfiguracion";

import { toast } from "sonner";

import "./AdminTurnos.css";

const API = import.meta.env.VITE_API_URL || "/api";

type Turno = {
  id: number;
  nombre: string;
  telefono: string;
  fecha: string;
  hora: string;
  servicio: string;
  precio: number;
  estado: string;
};

type Resumen = {
  confirmados: number;
  cancelados: number;
  realizados: number;
  ingresosPrevistos: number;
  ingresosRealizados: number;
};

const resumenInicial: Resumen = {
  confirmados: 0,
  cancelados: 0,
  realizados: 0,
  ingresosPrevistos: 0,
  ingresosRealizados: 0,
};

// OBTENER FECHA ACTUAL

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

function AdminTurnos() {
  const navigate = useNavigate();

  const [seccion, setSeccion] = useState("Mi agenda");
  const [menuMovilAbierto, setMenuMovilAbierto] = useState(false);

  const [fecha, setFecha] = useState(obtenerHoy());
  const [turnos, setTurnos] = useState<Turno[]>([]);
  const [resumen, setResumen] = useState(resumenInicial);

  const [cargando, setCargando] = useState(true);
  const [autorizado, setAutorizado] = useState(false);
  const [guardando, setGuardando] = useState(false);

  const [version, setVersion] = useState(0);
  const [error, setError] = useState("");

  const [turnoEditar, setTurnoEditar] =
    useState<Turno | null>(null);

  const [nuevaFecha, setNuevaFecha] = useState("");
  const [nuevaHora, setNuevaHora] = useState("");
  const [horarios, setHorarios] = useState<string[]>([]);
  const [buscando, setBuscando] = useState(false);

  // NAVEGACIÓN

  function cambiarSeccion(nuevaSeccion: string) {
    setSeccion(nuevaSeccion);
    setMenuMovilAbierto(false);

    if (
      nuevaSeccion === "Mi agenda" ||
      nuevaSeccion === "Ingresos"
    ) {
      setVersion((v) => v + 1);
    }

    window.scrollTo(0, 0);
  }

  // FORMATO DE DINERO

  function dinero(valor: number) {
    return `$${Number(valor).toLocaleString("es-AR")}`;
  }

  // PETICIONES PRIVADAS

  async function peticionPrivada(
    ruta: string,
    opciones: RequestInit = {}
  ) {
    const { data } = await supabase.auth.getSession();

    if (!data.session) {
      navigate("/admin/login", { replace: true });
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

    if (
      respuesta.status === 401 ||
      respuesta.status === 403
    ) {
      await supabase.auth.signOut();

      navigate("/admin/login", { replace: true });

      throw new Error("Acceso no autorizado");
    }

    const resultado = await respuesta.json();

    if (!respuesta.ok) {
      throw new Error(
        resultado.error || "Error en la operación"
      );
    }

    return resultado;
  }

  // CARGAR AGENDA

  useEffect(() => {
    const controller = new AbortController();

    async function cargarAgenda() {
      setCargando(true);
      setError("");

      try {
        const resultado = await peticionPrivada(
          `/admin/turnos?fecha=${encodeURIComponent(fecha)}`,
          { signal: controller.signal }
        );

        if (controller.signal.aborted) return;

        // OCULTAR TURNOS CANCELADOS

        setTurnos(
          resultado.turnos.filter(
            (turno: Turno) =>
              turno.estado.trim().toUpperCase() !== "CANCELADO"
          )
        );

        setResumen(resultado.resumen);
        setAutorizado(true);

      } catch (error) {
        if (controller.signal.aborted) return;

        setError(
          error instanceof Error
            ? error.message
            : "Error de conexión"
        );

        setTurnos([]);
        setResumen(resumenInicial);
        setAutorizado(false);

      } finally {
        if (!controller.signal.aborted) {
          setCargando(false);
        }
      }
    }

    cargarAgenda();

    return () => controller.abort();

  }, [fecha, version, navigate]);

  // ACTUALIZACIÓN AUTOMÁTICA

  useEffect(() => {
    if (
      seccion !== "Mi agenda" &&
      seccion !== "Ingresos"
    ) {
      return;
    }

    const intervalo = setInterval(() => {
      setVersion((v) => v + 1);
    }, 30000);

    return () => clearInterval(intervalo);

  }, [seccion]);

  // CERRAR SESIÓN

  async function cerrarSesion() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      toast.error("No se pudo cerrar sesión");
      return;
    }

    setMenuMovilAbierto(false);
    setAutorizado(false);
    setTurnos([]);

    navigate("/admin/login", { replace: true });
  }

  // REALIZAR O CANCELAR TURNO

  async function cambiarEstado(
    turno: Turno,
    estado: "REALIZADO" | "CANCELADO"
  ) {
    if (guardando) return;

    const mensaje =
      estado === "CANCELADO"
        ? `¿Cancelar el turno de ${turno.nombre}?`
        : `¿Registrar el corte de ${turno.nombre} como realizado?`;

    if (!window.confirm(mensaje)) return;

    setGuardando(true);

    try {
      const resultado = await peticionPrivada(
        `/admin/turnos/${turno.id}/estado`,
        {
          method: "PATCH",
          body: JSON.stringify({ estado }),
        }
      );

      // QUITAR TURNO CANCELADO INMEDIATAMENTE

      if (estado === "CANCELADO") {
        setTurnos((anteriores) =>
          anteriores.filter(
            (t) => t.id !== turno.id
          )
        );
      }

      toast.success(resultado.mensaje);

      setVersion((v) => v + 1);

    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "No se pudo actualizar"
      );

    } finally {
      setGuardando(false);
    }
  }

  // ABRIR REPROGRAMACIÓN

  function abrirReprogramacion(turno: Turno) {
    setTurnoEditar(turno);

    setNuevaFecha(
      turno.fecha < obtenerHoy()
        ? obtenerHoy()
        : turno.fecha
    );

    setNuevaHora("");
    setHorarios([]);
  }

  // BUSCAR HORARIOS DISPONIBLES

  async function buscarHorarios() {
    if (!nuevaFecha || nuevaFecha < obtenerHoy()) {
      toast.error("Elegí una fecha válida");
      return;
    }

    setBuscando(true);
    setNuevaHora("");
    setHorarios([]);

    try {
      const respuesta = await fetch(
        `${API}/disponibilidad?fecha=${encodeURIComponent(nuevaFecha)}`,
        {
          cache: "no-store",
        }
      );

      const data = await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(data.error);
      }

      setHorarios(data.horarios);

      if (data.horarios.length === 0) {
        toast.info("No hay horarios disponibles");
      }

    } catch {
      toast.error(
        "No se pudieron consultar los horarios"
      );

    } finally {
      setBuscando(false);
    }
  }

  // GUARDAR NUEVO HORARIO

  async function guardarReprogramacion() {
    if (!turnoEditar || guardando) return;

    if (
      !nuevaFecha ||
      !horarios.includes(nuevaHora)
    ) {
      toast.error("Elegí una fecha y un horario");
      return;
    }

    setGuardando(true);

    try {
      const resultado = await peticionPrivada(
        `/admin/turnos/${turnoEditar.id}/reprogramar`,
        {
          method: "PUT",

          body: JSON.stringify({
            fecha: nuevaFecha,
            hora: nuevaHora,
          }),
        }
      );

      toast.success(resultado.mensaje);

      setTurnoEditar(null);
      setFecha(nuevaFecha);
      setVersion((v) => v + 1);

    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Error al reprogramar"
      );

    } finally {
      setGuardando(false);
    }
  }

  // ESTADÍSTICAS

  const tarjetas = [
    {
      titulo: "Turnos confirmados",
      valor: resumen.confirmados,
      icono: CalendarCheck,
      color: "#16a34a",
    },
    {
      titulo: "Ingresos previstos",
      valor: dinero(resumen.ingresosPrevistos),
      icono: Wallet,
      color: "#2563eb",
    },
    {
      titulo: "Cortes realizados",
      valor: resumen.realizados,
      icono: CheckCircle,
      color: "#059669",
    },
    {
      titulo: "Turnos cancelados",
      valor: resumen.cancelados,
      icono: CalendarX,
      color: "#dc2626",
    },
  ];

  // OPCIONES DEL MENÚ MÓVIL

  const opcionesMenu = [
    {
      nombre: "Mi agenda",
      icono: CalendarDays,
    },
    {
      nombre: "Nuevo turno",
      icono: PlusCircle,
    },
    {
      nombre: "Clientes",
      icono: Users,
    },
    {
      nombre: "Servicios y precios",
      icono: Scissors,
    },
    {
      nombre: "Productos",
      icono: Package,
    },
    {
      nombre: "Ingresos",
      icono: Wallet,
    },
    {
      nombre: "Configuración",
      icono: Settings,
    },
  ];

  // COMPROBAR ACCESO ADMINISTRATIVO

  if (!autorizado) {
    return (
      <main className="admin-loading">

        <h2>
          {error || "Cargando panel administrativo..."}
        </h2>

        {error && (
          <button
            className="admin-btn"
            onClick={() => setVersion((v) => v + 1)}
          >
            Reintentar
          </button>
        )}

      </main>
    );
  }

  return (
    <div className="admin-layout">

      {/* ENCABEZADO PARA CELULARES */}

      <header className="admin-mobile-header">

        <div className="admin-mobile-brand">

          <Scissors size={28} />

          <div>
            <strong>STYLE ZERØ</strong>
            <small>Administración</small>
          </div>

        </div>

        <button
          type="button"
          className="admin-mobile-toggle"
          aria-label={
            menuMovilAbierto
              ? "Cerrar menú"
              : "Abrir menú"
          }
          aria-expanded={menuMovilAbierto}
          onClick={() =>
            setMenuMovilAbierto((v) => !v)
          }
        >
          {menuMovilAbierto ? (
            <X size={26} />
          ) : (
            <Menu size={26} />
          )}
        </button>

      </header>

      {/* MENÚ DESPLEGABLE */}

      {menuMovilAbierto && (
        <>

          <button
            type="button"
            className="admin-mobile-overlay"
            aria-label="Cerrar menú"
            onClick={() => setMenuMovilAbierto(false)}
          />

          <nav
            className="admin-mobile-dropdown"
            aria-label="Menú administrativo"
          >

            {opcionesMenu.map((opcion) => {
              const Icono = opcion.icono;

              return (
                <button
                  key={opcion.nombre}
                  type="button"
                  className={
                    seccion === opcion.nombre
                      ? "activo"
                      : ""
                  }
                  onClick={() =>
                    cambiarSeccion(opcion.nombre)
                  }
                >
                  <Icono size={21} />

                  {opcion.nombre}
                </button>
              );
            })}

            <button
              type="button"
              className="admin-mobile-logout"
              onClick={cerrarSesion}
            >
              <LogOut size={21} />

              Cerrar sesión
            </button>

          </nav>

        </>
      )}

      {/* MENÚ LATERAL PARA COMPUTADORAS */}

      <AdminSidebar
        seccion={seccion}
        cambiarSeccion={cambiarSeccion}
        cerrarSesion={cerrarSesion}
      />

      {/* CONTENIDO PRINCIPAL */}

      <main className="admin-main">

        <header className="admin-header">

          <div>
            <small>STYLE ZERØ / Administración</small>

            <h1>{seccion}</h1>
          </div>

        </header>

        {/* MI AGENDA */}

        {seccion === "Mi agenda" && (
          <>

            <p className="admin-subtitle">
              Gestioná los turnos de tu barbería.
            </p>

            <div className="admin-filtros">

              <input
                type="date"
                aria-label="Fecha de la agenda"
                value={fecha}
                disabled={guardando}
                onChange={(e) => {
                  if (e.target.value) {
                    setFecha(e.target.value);
                  }
                }}
              />

              <button
                className="admin-btn"
                disabled={cargando || guardando}
                onClick={() =>
                  setVersion((v) => v + 1)
                }
              >
                <RefreshCw size={18} />

                Actualizar
              </button>

            </div>

            {/* ESTADÍSTICAS */}

            <div className="admin-stats">

              {tarjetas.map((tarjeta) => {
                const Icono = tarjeta.icono;

                return (
                  <article
                    className="admin-stat-card"
                    key={tarjeta.titulo}
                  >

                    <Icono
                      color={tarjeta.color}
                      size={24}
                    />

                    <p>{tarjeta.titulo}</p>

                    <h2>
                      {cargando ? "..." : tarjeta.valor}
                    </h2>

                  </article>
                );
              })}

            </div>

            <h2 className="admin-section-title">
              Turnos del día
            </h2>

            {cargando && (
              <p className="admin-subtitle">
                Actualizando agenda...
              </p>
            )}

            {!cargando && turnos.length === 0 && (
              <div className="admin-empty">
                No tenés turnos activos para esta fecha.
              </div>
            )}

            {/* LISTADO DE TURNOS */}

            {!cargando && turnos.map((turno) => (
              <article
                key={turno.id}
                className={`admin-turno ${turno.estado.toLowerCase()}`}
              >

                <div className="admin-turno-header">

                  <h2>{turno.hora} hs</h2>

                  <span className="admin-estado">
                    {turno.estado}
                  </span>

                </div>

                <h3>{turno.nombre}</h3>

                <p>{turno.servicio}</p>

                <p>WhatsApp: {turno.telefono}</p>

                <strong>
                  {dinero(turno.precio)}
                </strong>

                {turno.estado === "CONFIRMADO" && (
                  <div className="admin-acciones">

                    {turno.telefono && (
                      <a
                        className="admin-btn whatsapp"
                        href={`https://wa.me/${turno.telefono.replace(/\D/g, "")}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        WhatsApp
                      </a>
                    )}

                    <button
                      className="admin-btn realizado"
                      disabled={guardando}
                      onClick={() =>
                        cambiarEstado(turno, "REALIZADO")
                      }
                    >
                      Marcar realizado
                    </button>

                    <button
                      className="admin-btn reprogramar"
                      disabled={guardando}
                      onClick={() =>
                        abrirReprogramacion(turno)
                      }
                    >
                      Reprogramar
                    </button>

                    <button
                      className="admin-btn cancelar"
                      disabled={guardando}
                      onClick={() =>
                        cambiarEstado(turno, "CANCELADO")
                      }
                    >
                      Cancelar
                    </button>

                  </div>
                )}

              </article>
            ))}

          </>
        )}

        {/* NUEVO TURNO */}

        {seccion === "Nuevo turno" && (
          <AdminNuevoTurno
            alReservar={(fechaReserva) => {
              setFecha(fechaReserva);
              setVersion((v) => v + 1);
              setSeccion("Mi agenda");
            }}
          />
        )}

        {/* CLIENTES */}

        {seccion === "Clientes" && (
          <AdminClientes />
        )}

        {/* SERVICIOS Y PRECIOS */}

        {seccion === "Servicios y precios" && (
          <AdminServicios />
        )}

        {/* PRODUCTOS */}

        {seccion === "Productos" && (
          <AdminProductos />
        )}

        {/* INGRESOS */}

        {seccion === "Ingresos" && (
          <>

            <p className="admin-subtitle">
              Resumen de ingresos por fecha.
            </p>

            <div className="admin-filtros">

              <input
                type="date"
                aria-label="Fecha de ingresos"
                value={fecha}
                onChange={(e) => {
                  if (e.target.value) {
                    setFecha(e.target.value);
                  }
                }}
              />

              <button
                className="admin-btn"
                disabled={cargando}
                onClick={() =>
                  setVersion((v) => v + 1)
                }
              >
                <RefreshCw size={18} />

                Actualizar
              </button>

            </div>

            <div className="admin-stats">

              <article className="admin-stat-card">

                <Wallet
                  size={25}
                  color="#2563eb"
                />

                <h2>
                  {cargando
                    ? "..."
                    : dinero(resumen.ingresosPrevistos)}
                </h2>

                <p>Ingresos previstos</p>

              </article>

              <article className="admin-stat-card">

                <CheckCircle
                  size={25}
                  color="#16a34a"
                />

                <h2>
                  {cargando
                    ? "..."
                    : dinero(resumen.ingresosRealizados)}
                </h2>

                <p>Importe de cortes realizados</p>

              </article>

            </div>

          </>
        )}

        {/* CONFIGURACIÓN */}

        {seccion === "Configuración" && (
          <AdminConfiguracion />
        )}

      </main>

      {/* MENÚ INFERIOR PARA CELULARES */}

      <nav
        className="admin-mobile-nav"
        aria-label="Navegación rápida"
      >

        <button
          type="button"
          className={
            seccion === "Mi agenda" ? "activo" : ""
          }
          onClick={() => cambiarSeccion("Mi agenda")}
        >
          <CalendarDays size={23} />

          <span>Agenda</span>
        </button>

        <button
          type="button"
          className={
            seccion === "Nuevo turno" ? "activo" : ""
          }
          onClick={() => cambiarSeccion("Nuevo turno")}
        >
          <PlusCircle size={23} />

          <span>Nuevo</span>
        </button>

        <button
          type="button"
          className={
            seccion === "Clientes" ? "activo" : ""
          }
          onClick={() => cambiarSeccion("Clientes")}
        >
          <Users size={23} />

          <span>Clientes</span>
        </button>

        <button
          type="button"
          className={
            seccion === "Ingresos" ? "activo" : ""
          }
          onClick={() => cambiarSeccion("Ingresos")}
        >
          <Wallet size={23} />

          <span>Ingresos</span>
        </button>

        <button
          type="button"
          className={
            menuMovilAbierto ||
            [
              "Servicios y precios",
              "Productos",
              "Configuración",
            ].includes(seccion)
              ? "activo"
              : ""
          }
          aria-expanded={menuMovilAbierto}
          onClick={() =>
            setMenuMovilAbierto((v) => !v)
          }
        >
          <Menu size={23} />

          <span>Más</span>
        </button>

      </nav>

      {/* VENTANA PARA REPROGRAMAR TURNOS */}

      {turnoEditar && (
        <div className="admin-modal-fondo">

          <section
            className="admin-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Reprogramar turno"
          >

            <h2>Reprogramar turno</h2>

            <p>{turnoEditar.nombre}</p>

            <p>{turnoEditar.servicio}</p>

            <label htmlFor="nueva-fecha">
              Nueva fecha
            </label>

            <input
              id="nueva-fecha"
              type="date"
              value={nuevaFecha}
              min={obtenerHoy()}
              disabled={guardando || buscando}
              onChange={(e) => {
                setNuevaFecha(e.target.value);
                setNuevaHora("");
                setHorarios([]);
              }}
            />

            <button
              className="admin-btn"
              disabled={buscando || guardando}
              onClick={buscarHorarios}
            >
              {buscando
                ? "Buscando..."
                : "Buscar horarios"}
            </button>

            {/* HORARIOS DISPONIBLES */}

            <div className="admin-horarios">

              {horarios.map((hora) => (
                <button
                  key={hora}
                  disabled={guardando || buscando}
                  className={
                    nuevaHora === hora
                      ? "admin-hora seleccionada"
                      : "admin-hora"
                  }
                  onClick={() => setNuevaHora(hora)}
                >
                  {hora}
                </button>
              ))}

            </div>

            <button
              className="admin-btn realizado"
              disabled={
                !nuevaHora ||
                guardando ||
                buscando
              }
              onClick={guardarReprogramacion}
            >
              {guardando
                ? "Guardando..."
                : "Guardar cambio"}
            </button>

            <button
              className="admin-btn cancelar"
              disabled={guardando || buscando}
              onClick={() => setTurnoEditar(null)}
            >
              Volver
            </button>

          </section>

        </div>
      )}

    </div>
  );
}

export default AdminTurnos;