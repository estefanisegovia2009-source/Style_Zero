import { useEffect, useState } from "react";
import { ArrowLeft, Clock, Check } from "lucide-react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

import {
  obtenerToken,
  peticionCliente,
  cerrarSesionCliente,
} from "../lib/clienteAuth";

const API = import.meta.env.VITE_API_URL || "/api";

type Servicio = {
  id: number;
  nombre: string;
  precio: number;
  duracion: string;
};

type ServicioAPI = {
  id: number;
  nombre: string;
  precio: number | string;
  duracion: number;
};

function Reservar() {
  const navigate = useNavigate();

  const [servicios, setServicios] = useState<Servicio[]>([]);
  const [cargandoServicios, setCargandoServicios] = useState(true);
  const [errorServicios, setErrorServicios] = useState("");

  const [paso, setPaso] = useState(1);
  const [tokenGestion, setTokenGestion] = useState("");

  const [servicio, setServicio] = useState<Servicio | null>(null);
  const [fecha, setFecha] = useState("");
  const [hora, setHora] = useState("");

  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");

  const [horarios, setHorarios] = useState<string[]>([]);
  const [cargando, setCargando] = useState(false);

  const [versionServicios, setVersionServicios] = useState(0);

  // SESIÓN DEL CLIENTE

  const [tokenSesion] = useState(() => obtenerToken());

  const [clienteRegistrado, setClienteRegistrado] = useState(false);

  const [cargandoPerfil, setCargandoPerfil] = useState(
    Boolean(tokenSesion)
  );

  const [errorPerfil, setErrorPerfil] = useState("");
  const [versionPerfil, setVersionPerfil] = useState(0);

  const [notificaciones, setNotificaciones] = useState<{
    whatsappCliente?: string;
  }>({});

  // FECHA ACTUAL EN ARGENTINA

  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Buenos_Aires",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const valorFecha = (tipo: string) =>
    partes.find((p) => p.type === tipo)?.value;

  const hoy =
    `${valorFecha("year")}-${valorFecha("month")}-${valorFecha("day")}`;

  // CARGAR DATOS DEL CLIENTE REGISTRADO

  useEffect(() => {
    const controller = new AbortController();

    if (!tokenSesion) {
      setCargandoPerfil(false);
      return;
    }

    async function cargarPerfil() {
      setCargandoPerfil(true);
      setErrorPerfil("");

      try {

        if (obtenerToken() !== tokenSesion) {
          navigate("/login", { replace: true });
          return;
        }

        const data = await peticionCliente("/perfil", {
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        if (obtenerToken() !== tokenSesion) {
          navigate("/login", { replace: true });
          return;
        }

        setNombre(data.cliente.nombre);
        setTelefono(data.cliente.telefono);
        setClienteRegistrado(true);

      } catch {
        if (controller.signal.aborted) return;

        if (!obtenerToken()) {
          toast.error("Tu sesión venció. Iniciá sesión nuevamente");
          navigate("/login", { replace: true });
          return;
        }

        setErrorPerfil(
          "No se pudieron cargar los datos de tu cuenta"
        );

      } finally {
        if (!controller.signal.aborted) {
          setCargandoPerfil(false);
        }
      }
    }

    cargarPerfil();

    return () => controller.abort();

  }, [navigate, tokenSesion, versionPerfil]);

  // CARGAR SERVICIOS DESDE SUPABASE

  useEffect(() => {
    const controller = new AbortController();

    async function cargarServicios() {
      setCargandoServicios(true);
      setErrorServicios("");

      try {
        const respuesta = await fetch(
          `${API}/servicios`,
          {
            cache: "no-store",
            signal: controller.signal,
          }
        );

        const data = await respuesta.json();

        if (!respuesta.ok) {
          throw new Error(
            data.error || "No se pudieron cargar los servicios"
          );
        }

        if (!controller.signal.aborted) {
          const nuevosServicios: Servicio[] =
            data.servicios.map((item: ServicioAPI) => ({
              id: item.id,
              nombre: item.nombre,
              precio: Number(item.precio),
              duracion: `${item.duracion} min`,
            }));

          setServicios(nuevosServicios);

          setServicio((anterior) =>
            nuevosServicios.find(
              (item) => item.id === anterior?.id
            ) || null
          );
        }

      } catch (error) {
        if (!controller.signal.aborted) {
          setServicios([]);
          setServicio(null);

          setErrorServicios(
            error instanceof Error
              ? error.message
              : "Error al consultar los servicios"
          );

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

  }, [versionServicios]);

  // VOLVER AL PASO ANTERIOR

  function volver() {
    if (cargando) return;

    if (paso === 1 || paso === 5) {
      navigate("/");
      return;
    }

    setPaso(paso - 1);
  }

  // SELECCIONAR SERVICIO

  function continuarServicio() {
    if (!servicio) {
      toast.error("Elegí un servicio");
      return;
    }

    setPaso(2);
  }

  // SELECCIONAR FECHA

  async function continuarFecha() {
    if (!fecha || fecha < hoy) {
      toast.error("Elegí una fecha válida");
      return;
    }

    setCargando(true);
    setHora("");
    setHorarios([]);

    try {
      const res = await fetch(
        `${API}/disponibilidad?fecha=${encodeURIComponent(fecha)}`,
        {
          cache: "no-store",
        }
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data.error || "No se pudo consultar la disponibilidad"
        );
      }

      setHorarios(data.horarios);
      setPaso(3);

    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Error de conexión"
      );

    } finally {
      setCargando(false);
    }
  }

  // SELECCIONAR HORARIO

  function continuarHora() {
    if (!hora) {
      toast.error("Elegí un horario");
      return;
    }

    setPaso(4);
  }

  // CONFIRMAR RESERVA

  async function confirmarTurno() {
    if (
      cargando ||
      cargandoPerfil ||
      errorPerfil ||
      !servicio
    ) {
      return;
    }

    // COMPROBAR QUE LA SESIÓN SIGA SIENDO LA MISMA

    const token = obtenerToken();

    if (token !== tokenSesion) {
      toast.error("Tu sesión cambió. Volvé a iniciar sesión");
      navigate("/login", { replace: true });
      return;
    }

    if (tokenSesion && !clienteRegistrado) {
      toast.error("No se pudo verificar tu cuenta");
      return;
    }

    // NORMALIZAR WHATSAPP

    const numero = telefono.replace(/[\s()-]/g, "");

    const whatsapp = /^\d{10}$/.test(numero)
      ? `+549${numero}`
      : numero;

    if (
      !nombre.trim() ||
      !/^\+\d{10,15}$/.test(whatsapp)
    ) {
      toast.error("Completá tu nombre y WhatsApp válido");
      return;
    }

    if (!fecha || fecha < hoy || !horarios.includes(hora)) {
      toast.error("Seleccioná una fecha y horario válidos");
      setPaso(2);
      return;
    }

    setCargando(true);

    try {

      // ENVIAR TOKEN SI EL CLIENTE TIENE CUENTA

      const headers = new Headers({
        "Content-Type": "application/json",
      });

      if (token) {
        headers.set(
          "Authorization",
          `Bearer ${token}`
        );
      }

      const res = await fetch(`${API}/turnos`, {
        method: "POST",
        cache: "no-store",
        headers,

        body: JSON.stringify({
          servicio_id: servicio.id,
          fecha,
          hora,
          nombre: nombre.trim(),
          telefono: whatsapp,
        }),
      });

      // SESIÓN VENCIDA

      if (res.status === 401) {
        if (obtenerToken() === token) {
          cerrarSesionCliente();
        }

        toast.error("Tu sesión venció. Iniciá sesión nuevamente");

        navigate("/login", { replace: true });
        return;
      }

      const data = await res.json();

      // HORARIO OCUPADO

      if (res.status === 409) {
        setHora("");
        setPaso(2);
      }

      if (!res.ok) {
        throw new Error(
          data.error || "No se pudo reservar el turno"
        );
      }

      // GUARDAR PRECIO REAL DE LA RESERVA

      if (data.turno?.precio_reservado != null) {
        setServicio({
          ...servicio,
          precio: Number(data.turno.precio_reservado),
        });
      }

      // GUARDAR NOTIFICACIONES

      setNotificaciones(data.notificaciones || {});

      // GUARDAR TOKEN PRIVADO DE LA RESERVA

      setTokenGestion(
        data.turno?.token_gestion || ""
      );

      toast.success("Turno reservado correctamente");

      setPaso(5);

    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Error de conexión"
      );

    } finally {
      setCargando(false);
    }
  }

  // COPIAR ENLACE PRIVADO

  async function copiarEnlace() {
    if (!tokenGestion) {
      toast.error("No se encontró el enlace de tu turno");
      return;
    }

    const enlace =
      `${window.location.origin}/gestionar/${tokenGestion}`;

    try {
      await navigator.clipboard.writeText(enlace);

      toast.success("Enlace de tu turno copiado");

    } catch {
      toast.error("No se pudo copiar el enlace");
    }
  }

  return (
    <main className="booking">

      <header className="booking-header">

        <button
          onClick={volver}
          className="round-button"
          disabled={cargando}
          aria-label="Volver"
        >
          <ArrowLeft size={22} />
        </button>

        <div className="booking-title">

          <span>
            {paso <= 4 ? `${paso}/4` : "✓"}
          </span>

          {paso === 1 && "Servicios"}
          {paso === 2 && "Fecha"}
          {paso === 3 && "Horario"}
          {paso === 4 && "Tus datos"}
          {paso === 5 && "Confirmado"}

        </div>

        <div />

      </header>

      <section className="booking-content">

        {/* PASO 1: SERVICIOS */}

        {paso === 1 && (
          <>

            <h2>Elegí tu servicio</h2>

            <p className="subtitle">
              Seleccioná el servicio que querés reservar.
            </p>

            {cargandoServicios && (
              <p className="subtitle">
                Cargando servicios...
              </p>
            )}

            {!cargandoServicios && errorServicios && (
              <div>

                <p className="subtitle">
                  {errorServicios}
                </p>

                <button
                  className="continue-button"
                  onClick={() =>
                    setVersionServicios((v) => v + 1)
                  }
                >
                  Reintentar
                </button>

              </div>
            )}

            {!cargandoServicios &&
              !errorServicios &&
              servicios.length === 0 && (
                <p className="subtitle">
                  No hay servicios disponibles en este momento.
                </p>
              )}

            <div className="services-list">

              {servicios.map((item) => (
                <article
                  key={item.id}
                  className={
                    servicio?.id === item.id
                      ? "service-card selected"
                      : "service-card"
                  }
                  onClick={() => setServicio(item)}
                >

                  <div>

                    <h3>{item.nombre}</h3>

                    <div className="service-info">

                      <Clock size={17} />

                      <span>{item.duracion}</span>

                      <strong>
                        ${item.precio.toLocaleString("es-AR")}
                      </strong>

                    </div>

                  </div>

                  <div className="service-select">

                    {servicio?.id === item.id ? (
                      <Check size={20} />
                    ) : (
                      "+"
                    )}

                  </div>

                </article>
              ))}

            </div>

            <button
              className="continue-button"
              onClick={continuarServicio}
              disabled={!servicio || cargandoServicios}
            >
              Continuar
            </button>

          </>
        )}

        {/* PASO 2: FECHA */}

        {paso === 2 && (
          <>

            <h2>Elegí una fecha</h2>

            <p className="subtitle">
              Seleccioná el día en el que querés venir.
            </p>

            <input
              type="date"
              className="input"
              value={fecha}
              min={hoy}
              disabled={cargando}
              aria-label="Fecha de la reserva"
              onChange={(e) => setFecha(e.target.value)}
            />

            <button
              className="continue-button"
              onClick={continuarFecha}
              disabled={cargando || !fecha}
            >
              {cargando
                ? "Buscando horarios..."
                : "Continuar"}
            </button>

          </>
        )}

        {/* PASO 3: HORARIOS */}

        {paso === 3 && (
          <>

            <h2>Elegí un horario</h2>

            <p className="subtitle">
              Seleccioná uno de los horarios disponibles.
            </p>

            {horarios.length === 0 && (
              <p className="subtitle">
                No hay horarios disponibles para este día.
                Volvé y elegí otra fecha.
              </p>
            )}

            <div className="hours-grid">

              {horarios.map((item) => (
                <button
                  key={item}
                  className={
                    hora === item
                      ? "hour selected"
                      : "hour"
                  }
                  onClick={() => setHora(item)}
                >

                  <Clock size={18} />

                  {item}

                </button>
              ))}

            </div>

            <button
              className="continue-button"
              onClick={continuarHora}
              disabled={!hora}
            >
              Continuar
            </button>

          </>
        )}

        {/* PASO 4: DATOS DEL CLIENTE */}

        {paso === 4 && (
          <>

            <h2>
              {clienteRegistrado
                ? "Confirmá tus datos"
                : "Completá tus datos"}
            </h2>

            <p className="subtitle">

              {clienteRegistrado
                ? "Usaremos los datos guardados en tu cuenta."
                : "Usaremos estos datos para confirmar tu turno."}

            </p>

            {/* CARGANDO PERFIL */}

            {cargandoPerfil && (
              <p className="subtitle">
                Cargando los datos de tu cuenta...
              </p>
            )}

            {/* ERROR AL CARGAR PERFIL */}

            {errorPerfil && (
              <div>

                <p
                  className="subtitle"
                  role="alert"
                >
                  {errorPerfil}
                </p>

                <button
                  className="continue-button"
                  onClick={() =>
                    setVersionPerfil((v) => v + 1)
                  }
                >
                  Reintentar
                </button>

              </div>
            )}

            {/* DATOS DEL CLIENTE REGISTRADO */}

            {clienteRegistrado && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  padding: "14px",
                  marginBottom: "20px",
                  borderRadius: "12px",
                  background: "#dcfce7",
                  color: "#166534",
                  fontSize: "14px",
                }}
              >
                <Check size={20} />

                Sesión iniciada correctamente
              </div>
            )}

            <div className="form">

              <label>

                Nombre y apellido

                <input
                  type="text"
                  className="input"
                  value={nombre}
                  readOnly={clienteRegistrado}
                  disabled={
                    cargando ||
                    cargandoPerfil ||
                    Boolean(errorPerfil)
                  }
                  onChange={(e) =>
                    setNombre(e.target.value)
                  }
                  placeholder="Tu nombre"
                  autoComplete="name"
                />

              </label>

              <label>

                WhatsApp

                <input
                  type="tel"
                  className="input"
                  value={telefono}
                  readOnly={clienteRegistrado}
                  disabled={
                    cargando ||
                    cargandoPerfil ||
                    Boolean(errorPerfil)
                  }
                  onChange={(e) =>
                    setTelefono(e.target.value)
                  }
                  placeholder="11 1234 5678 o +5491112345678"
                  autoComplete="tel"
                />

              </label>

            </div>

            {/* RESUMEN DE RESERVA */}

            {servicio && (

              <div className="booking-summary">

                <small>Tu reserva</small>

                <strong>{servicio.nombre}</strong>

                <span>{fecha} · {hora}</span>

                <strong>
                  ${servicio.precio.toLocaleString("es-AR")}
                </strong>

              </div>

            )}

            <button
              className="continue-button"
              onClick={confirmarTurno}
              disabled={
                cargando ||
                cargandoPerfil ||
                Boolean(errorPerfil) ||
                !nombre.trim() ||
                !telefono.trim() ||
                Boolean(tokenSesion && !clienteRegistrado)
              }
            >
              {cargando
                ? "Confirmando..."
                : "Confirmar turno"}
            </button>

          </>
        )}

        {/* PASO 5: RESERVA CONFIRMADA */}

        {paso === 5 && (

          <div className="success-box">

            <div className="success-icon">
              <Check size={34} />
            </div>

            <h2>Turno reservado</h2>

            <p>
              Tu turno en Style ZerØ fue reservado correctamente.
            </p>

            {/* AVISO AL CLIENTE REGISTRADO */}

            {clienteRegistrado && (
              <p
                style={{
                  color: "#16a34a",
                  fontWeight: 600,
                  marginTop: "12px",
                }}
              >
                Tu reserva quedó guardada en tu cuenta.
              </p>
            )}

            {/* ESTADO DE NOTIFICACIÓN */}

            <p role="status">

              {notificaciones.whatsappCliente === "enviado"
                ? "La confirmación por WhatsApp fue aceptada para envío."
                : "No se pudo enviar la confirmación por WhatsApp. Tu turno igualmente está reservado."}

            </p>

            {servicio && (

              <div className="booking-summary">

                <strong>{servicio.nombre}</strong>

                <span>{fecha}</span>

                <span>{hora} hs</span>

                <span>{nombre}</span>

                <strong>
                  ${servicio.precio.toLocaleString("es-AR")}
                </strong>

              </div>

            )}

            {/* VER RESERVAS DE LA CUENTA */}

            {clienteRegistrado && (

              <button
                className="continue-button"
                style={{ marginTop: "12px" }}
                onClick={() => navigate("/mis-turnos")}
              >
                Ver mis turnos
              </button>

            )}

            {/* GESTIONAR RESERVA */}

            {tokenGestion && (
              <>

                <button
                  className="continue-button"
                  style={{ marginTop: "12px" }}
                  onClick={() =>
                    navigate(
                      `/gestionar/${tokenGestion}?accion=modificar`
                    )
                  }
                >
                  Modificar turno
                </button>

                <button
                  className="continue-button"
                  style={{
                    background: "white",
                    color: "#dc2626",
                    border: "1px solid #dc2626",
                    marginTop: "12px",
                  }}
                  onClick={() =>
                    navigate(
                      `/gestionar/${tokenGestion}?accion=cancelar`
                    )
                  }
                >
                  Cancelar turno
                </button>

                <button
                  className="continue-button"
                  style={{
                    background: "#f3f4f6",
                    color: "#111827",
                    marginTop: "12px",
                  }}
                  onClick={copiarEnlace}
                >
                  Copiar enlace de mi turno
                </button>

                <p
                  className="subtitle"
                  style={{ marginTop: "15px" }}
                >

                  {clienteRegistrado
                    ? "También podés gestionar tu reserva desde Mis turnos. No compartas el enlace privado con otras personas."
                    : "Guardá este enlace para consultar, modificar o cancelar tu reserva cuando lo necesites. No lo compartas con otras personas."}

                </p>

              </>
            )}

            {!tokenGestion && (
              <p className="subtitle">
                Tu turno está reservado, pero el enlace de
                gestión no está disponible.
              </p>
            )}

            <button
              className="continue-button"
              style={{ marginTop: "12px" }}
              onClick={() => navigate("/")}
            >
              Volver al inicio
            </button>

          </div>

        )}

      </section>

    </main>
  );
}

export default Reservar;