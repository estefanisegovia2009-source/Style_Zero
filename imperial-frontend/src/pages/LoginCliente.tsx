import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";

import {
  Scissors,
  Eye,
  EyeOff,
  ArrowLeft,
  Phone,
  Lock,
  UserRound,
} from "lucide-react";

import { toast } from "sonner";

import {
  guardarSesion,
  peticionCliente,
} from "../lib/clienteAuth";

import "./Cliente.css";

function LoginCliente() {
  const navigate = useNavigate();

  const [registro, setRegistro] = useState(false);
  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");
  const [password, setPassword] = useState("");
  const [repetirPassword, setRepetirPassword] = useState("");
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [cargando, setCargando] = useState(false);

  async function continuar(e: FormEvent) {
    e.preventDefault();

    if (cargando) return;

    if (registro && password !== repetirPassword) {
      toast.error("Las contraseñas no coinciden");
      return;
    }

    if (registro && password.length < 8) {
      toast.error("La contraseña debe tener al menos 8 caracteres");
      return;
    }

    setCargando(true);

    try {
      const data = await peticionCliente(
        registro ? "/registro" : "/login",
        {
          method: "POST",
          body: JSON.stringify({
            nombre: nombre.trim(),
            telefono,
            password,
          }),
        }
      );

      guardarSesion(data.token);

      toast.success(
        registro
          ? "Cuenta creada correctamente"
          : `Bienvenido, ${data.cliente.nombre}`
      );

      navigate("/mi-cuenta", { replace: true });

    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "No se pudo completar la operación"
      );

    } finally {
      setCargando(false);
    }
  }

  return (
    <main className="cliente-page">

      <button
        className="cliente-volver"
        onClick={() => navigate("/")}
      >
        <ArrowLeft size={22} />
      </button>

      <section className="cliente-card">

        <div className="cliente-logo">
          <Scissors size={35} />
        </div>

        <h1>Style ZerØ</h1>

        <span className="cliente-marca">
          BARBER STUDIO
        </span>

        <h2>
          {registro ? "Creá tu cuenta" : "Bienvenido"}
        </h2>

        <p className="cliente-subtitle">
          {registro
            ? "Registrate para gestionar tus reservas."
            : "Iniciá sesión para continuar."}
        </p>

        <form
          className="cliente-form"
          onSubmit={continuar}
        >

          {registro && (
            <label>
              Nombre y apellido

              <div className="cliente-input">

                <UserRound size={19} />

                <input
                  type="text"
                  value={nombre}
                  onChange={(e) =>
                    setNombre(e.target.value)
                  }
                  placeholder="Tu nombre completo"
                  autoComplete="name"
                  maxLength={100}
                  required
                />

              </div>
            </label>
          )}

          <label>
            Número de WhatsApp

            <div className="cliente-input">

              <Phone size={19} />

              <input
                type="tel"
                value={telefono}
                onChange={(e) =>
                  setTelefono(e.target.value)
                }
                placeholder="11 1234 5678"
                autoComplete="tel"
                required
              />

            </div>
          </label>

          <label>
            Contraseña

            <div className="cliente-input">

              <Lock size={19} />

              <input
                type={mostrarPassword ? "text" : "password"}
                value={password}
                onChange={(e) =>
                  setPassword(e.target.value)
                }
                placeholder="Tu contraseña"
                autoComplete={
                  registro
                    ? "new-password"
                    : "current-password"
                }
                required
              />

              <button
                type="button"
                aria-label={
                  mostrarPassword
                    ? "Ocultar contraseña"
                    : "Mostrar contraseña"
                }
                onClick={() =>
                  setMostrarPassword(!mostrarPassword)
                }
              >
                {mostrarPassword
                  ? <EyeOff size={20} />
                  : <Eye size={20} />}
              </button>

            </div>
          </label>

          {registro && (
            <label>
              Repetir contraseña

              <div className="cliente-input">

                <Lock size={19} />

                <input
                  type={mostrarPassword ? "text" : "password"}
                  value={repetirPassword}
                  onChange={(e) =>
                    setRepetirPassword(e.target.value)
                  }
                  placeholder="Repetí tu contraseña"
                  autoComplete="new-password"
                  required
                />

              </div>
            </label>
          )}

          <button
            className="cliente-btn-primary"
            type="submit"
            disabled={cargando}
          >
            {cargando
              ? "Procesando..."
              : registro
                ? "Crear cuenta"
                : "Iniciar sesión"}
          </button>

        </form>

        <div className="cliente-cambiar">

          <p>
            {registro
              ? "¿Ya tenés cuenta?"
              : "¿Todavía no tenés cuenta?"}
          </p>

          <button
            className="cliente-btn-secondary"
            disabled={cargando}
            onClick={() => {
              setRegistro(!registro);
              setPassword("");
              setRepetirPassword("");
            }}
          >
            {registro
              ? "Iniciar sesión"
              : "Crear cuenta"}
          </button>

        </div>

      </section>

    </main>
  );
}

export default LoginCliente;