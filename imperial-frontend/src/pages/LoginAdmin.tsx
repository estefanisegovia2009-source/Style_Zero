
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Scissors, Eye, EyeOff } from "lucide-react";
import { supabase } from "../lib/supabase";
import { toast } from "sonner";

const API = import.meta.env.VITE_API_URL || "/api";

function LoginAdmin() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [cargando, setCargando] = useState(false);

  async function iniciarSesion(e: React.FormEvent) {
    e.preventDefault();

    if (cargando) return;

    setCargando(true);

    try {
      const { data, error } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (error || !data.session) {
        throw new Error("Correo o contraseña incorrectos");
      }

      const respuesta = await fetch(`${API}/admin/perfil`, {
        headers: {
          Authorization: `Bearer ${data.session.access_token}`,
        },
      });

      if (!respuesta.ok) {
        await supabase.auth.signOut();

        throw new Error(
          "No se pudo validar tu acceso administrativo"
        );
      }

      toast.success("Bienvenido a Style ZerØ");

      navigate("/admin/turnos", { replace: true });

    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Error al iniciar sesión"
      );
    } finally {
      setCargando(false);
    }
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        background: "#f3f4f6",
        padding: "20px",
      }}
    >
      <section
        style={{
          width: "100%",
          maxWidth: "420px",
          background: "white",
          padding: "35px",
          borderRadius: "24px",
          boxShadow: "0 10px 40px #00000010",
        }}
      >
        <div style={{ textAlign: "center" }}>
          <div
            style={{
              background: "#111827",
              color: "white",
              borderRadius: "50%",
              width: "70px",
              height: "70px",
              display: "grid",
              placeItems: "center",
              margin: "0 auto 20px",
            }}
          >
            <Scissors size={32} />
          </div>

          <h1>STYLE ZERØ</h1>

          <p style={{ color: "#6b7280" }}>
            Panel de administración
          </p>
        </div>

        <form
          onSubmit={iniciarSesion}
          style={{
            display: "grid",
            gap: "18px",
            marginTop: "30px",
          }}
        >
          <label>
            Correo electrónico

            <input
              className="input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Tu correo electrónico"
              autoComplete="username"
              required
            />
          </label>

          <label>
            Contraseña

            <div style={{ position: "relative" }}>
              <input
                className="input"
                type={mostrarPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Tu contraseña"
                autoComplete="current-password"
                style={{ paddingRight: "45px" }}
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
                style={{
                  position: "absolute",
                  right: "15px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  border: "none",
                  background: "transparent",
                  cursor: "pointer",
                }}
              >
                {mostrarPassword
                  ? <EyeOff size={20} />
                  : <Eye size={20} />}
              </button>
            </div>
          </label>

          <button
            className="continue-button"
            type="submit"
            disabled={cargando}
          >
            {cargando
              ? "Ingresando..."
              : "Iniciar sesión"}
          </button>
        </form>

        <button
          onClick={() => navigate("/")}
          style={{
            display: "block",
            margin: "20px auto 0",
            background: "transparent",
            border: "none",
            color: "#6b7280",
            cursor: "pointer",
          }}
        >
          Volver al inicio
        </button>
      </section>
    </main>
  );
}

export default LoginAdmin;
