
import { useEffect, useState } from "react";
import {
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { ArrowLeft, Clock, Check } from "lucide-react";
import { toast } from "sonner";

const API = import.meta.env.VITE_API_URL || "/api";

type Turno = {
  id: number;
  nombre: string;
  servicio: string;
  fecha: string;
  hora: string;
  precio: number;
  estado: string;
};

function GestionarTurno() {
  const navigate = useNavigate();
  const { token } = useParams();
  const [params] = useSearchParams();

  const [turno, setTurno] = useState<Turno | null>(null);
  const [fecha, setFecha] = useState("");
  const [hora, setHora] = useState("");
  const [horarios, setHorarios] = useState<string[]>([]);
  const [cargando, setCargando] = useState(true);
  const [consultado, setConsultado] = useState(false);
  const [errorCarga, setErrorCarga] = useState("");

  const [accion, setAccion] = useState(
    params.get("accion") === "modificar"
      ? "modificar"
      : params.get("accion") === "cancelar"
      ? "cancelar"
      : ""
  );

  const hoy = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Buenos_Aires",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  // CARGAR RESERVA

  useEffect(() => {
    const controller = new AbortController();

    async function cargarTurno() {
      setCargando(true);
      setErrorCarga("");

      try {
        const res = await fetch(
          `${API}/turnos/${token}`,
          {
            signal: controller.signal,
            cache: "no-store",
          }
        );

        const data = await res.json();

        if (!res.ok) {
          throw new Error(
            data.error || "No se encontró el turno"
          );
        }

        setTurno(data);
        setFecha(data.fecha);
      } catch (error) {
        if (controller.signal.aborted) return;

        setErrorCarga(
          error instanceof Error
            ? error.message
            : "Error al consultar el turno"
        );
      } finally {
        if (!controller.signal.aborted) {
          setCargando(false);
        }
      }
    }

    cargarTurno();

    return () => controller.abort();
  }, [token]);

  // CONSULTAR HORARIOS

  async function buscarHorarios() {
    if (!fecha || fecha < hoy) {
      toast.error("Elegí una fecha válida");
      return;
    }

    setCargando(true);
    setHora("");
    setHorarios([]);
    setConsultado(false);

    try {
      const res = await fetch(
        `${API}/disponibilidad?fecha=${encodeURIComponent(fecha)}`
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data.error || "Error al consultar horarios"
        );
      }

      setHorarios(data.horarios);
      setConsultado(true);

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

  // MODIFICAR TURNO

  async function modificarTurno() {
    if (!turno || cargando) return;

    if (!fecha || !hora || !horarios.includes(hora)) {
      toast.error("Elegí una fecha y un horario");
      return;
    }

    setCargando(true);

    try {
      const res = await fetch(
        `${API}/turnos/${token}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            fecha,
            hora,
          }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 409) {
          setHora("");
          setHorarios([]);
          setConsultado(false);
        }

        throw new Error(
          data.error || "Error al modificar el turno"
        );
      }

      setTurno({
        ...turno,
        fecha,
        hora,
      });

      setAccion("");
      setHora("");
      setHorarios([]);
      setConsultado(false);

      toast.success("Turno modificado correctamente");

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

  // CANCELAR TURNO

  async function cancelarTurno() {
    if (!turno || cargando) return;

    setCargando(true);

    try {
      const res = await fetch(
        `${API}/turnos/${token}/cancelar`,
        {
          method: "PATCH",
        }
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data.error || "Error al cancelar el turno"
        );
      }

      setTurno({
        ...turno,
        estado: "CANCELADO",
      });

      setAccion("");

      toast.success("Turno cancelado correctamente");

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

  return (
    <main className="booking">
      <header className="booking-header">
        <button
          className="round-button"
          disabled={cargando}
          onClick={() => navigate("/")}
        >
          <ArrowLeft size={22} />
        </button>

        <div className="booking-title">
          Gestionar mi turno
        </div>

        <div />
      </header>

      <section className="booking-content">

        {cargando && !turno && (
          <p className="subtitle">
            Cargando tu reserva...
          </p>
        )}

        {errorCarga && (
          <>
            <h2>No encontramos tu reserva</h2>
            <p className="subtitle">{errorCarga}</p>

            <button
              className="continue-button"
              onClick={() => navigate("/")}
            >
              Volver al inicio
            </button>
          </>
        )}

        {turno && (
          <>
            <h2>
              {turno.estado === "CANCELADO"
                ? "Turno cancelado"
                : "Tu reserva"}
            </h2>

            <p className="subtitle">
              Style ZerØ | Barbería
            </p>

            <div className="booking-summary">
              <strong>{turno.servicio}</strong>
              <span>{turno.nombre}</span>
              <span>{turno.fecha}</span>
              <span>{turno.hora} hs</span>

              <strong>
                ${Number(turno.precio).toLocaleString("es-AR")}
              </strong>

              <strong
                style={{
                  color:
                    turno.estado === "CANCELADO"
                      ? "#dc2626"
                      : "#16a34a",
                }}
              >
                {turno.estado}
              </strong>
            </div>

            {/* BOTONES PRINCIPALES */}

            {turno.estado === "CONFIRMADO" &&
              accion === "" && (
                <>
                  <button
                    className="continue-button"
                    disabled={cargando}
                    onClick={() => setAccion("modificar")}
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
                    disabled={cargando}
                    onClick={() => setAccion("cancelar")}
                  >
                    Cancelar turno
                  </button>
                </>
              )}

            {/* MODIFICAR RESERVA */}

            {accion === "modificar" &&
              turno.estado === "CONFIRMADO" && (
                <>
                  <h2>Elegí una nueva fecha</h2>

                  <input
                    type="date"
                    className="input"
                    value={fecha}
                    min={hoy}
                    disabled={cargando}
                    onChange={(e) => {
                      setFecha(e.target.value);
                      setHora("");
                      setHorarios([]);
                      setConsultado(false);
                    }}
                  />

                  <button
                    className="continue-button"
                    disabled={cargando}
                    onClick={buscarHorarios}
                  >
                    {cargando
                      ? "Cargando..."
                      : "Buscar horarios"}
                  </button>

                  {consultado && horarios.length === 0 && (
                    <p className="subtitle">
                      No hay horarios disponibles.
                      Elegí otra fecha.
                    </p>
                  )}

                  {horarios.length > 0 && (
                    <>
                      <h2>Elegí un nuevo horario</h2>

                      <div className="hours-grid">
                        {horarios.map((item) => (
                          <button
                            key={item}
                            disabled={cargando}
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
                        disabled={!hora || cargando}
                        onClick={modificarTurno}
                      >
                        {cargando
                          ? "Guardando..."
                          : "Confirmar modificación"}
                      </button>
                    </>
                  )}
                </>
              )}

            {/* CONFIRMAR CANCELACIÓN */}

            {accion === "cancelar" &&
              turno.estado === "CONFIRMADO" && (
                <>
                  <h2>¿Querés cancelar tu turno?</h2>

                  <p className="subtitle">
                    Tu horario quedará disponible para
                    otros clientes.
                  </p>

                  <button
                    className="continue-button"
                    style={{ background: "#dc2626" }}
                    disabled={cargando}
                    onClick={cancelarTurno}
                  >
                    {cargando
                      ? "Cancelando..."
                      : "Sí, cancelar mi turno"}
                  </button>
                </>
              )}

            {turno.estado === "CANCELADO" && (
              <>
                <div className="success-icon">
                  <Check size={34} />
                </div>

                <p className="subtitle">
                  Tu reserva fue cancelada correctamente.
                  Podés reservar nuevamente cuando quieras.
                </p>

                <button
                  className="continue-button"
                  onClick={() => navigate("/reservar")}
                >
                  Reservar otro turno
                </button>
              </>
            )}

            {accion !== "" &&
              turno.estado === "CONFIRMADO" && (
                <button
                  className="continue-button"
                  style={{
                    background: "#f3f4f6",
                    color: "#111827",
                    marginTop: "12px",
                  }}
                  disabled={cargando}
                  onClick={() => {
                    setAccion("");
                    setFecha(turno.fecha);
                    setHora("");
                    setHorarios([]);
                    setConsultado(false);
                  }}
                >
                  Volver
                </button>
              )}

            <button
              className="continue-button"
              style={{ marginTop: "12px" }}
              disabled={cargando}
              onClick={() => navigate("/")}
            >
              Volver al inicio
            </button>
          </>
        )}
      </section>
    </main>
  );
}

export default GestionarTurno;
