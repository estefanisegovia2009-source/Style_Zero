import { useEffect, useState } from "react";

interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{
    outcome: "accepted" | "dismissed";
  }>;
}

export default function InstalarApp() {
  const [prompt, setPrompt] =
    useState<InstallPromptEvent | null>(null);

  const [instalada, setInstalada] = useState(false);

  useEffect(() => {
    const modoApp = window.matchMedia(
      "(display-mode: standalone)"
    ).matches;

    setInstalada(modoApp);

    const manejarPrompt = (event: Event) => {
      event.preventDefault();
      setPrompt(event as InstallPromptEvent);
    };

    const manejarInstalacion = () => {
      setInstalada(true);
      setPrompt(null);
    };

    window.addEventListener(
      "beforeinstallprompt",
      manejarPrompt
    );

    window.addEventListener(
      "appinstalled",
      manejarInstalacion
    );

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        manejarPrompt
      );

      window.removeEventListener(
        "appinstalled",
        manejarInstalacion
      );
    };
  }, []);

  const instalar = async () => {
    if (prompt) {
      await prompt.prompt();

      const resultado = await prompt.userChoice;

      if (resultado.outcome === "accepted") {
        setInstalada(true);
      }

      setPrompt(null);
    } else {
      alert(
        "Para instalar Style ZerØ, abrí el menú de tu navegador y seleccioná Añadir a pantalla de inicio o Instalar aplicación. En iPhone, usá Safari y presioná Compartir."
      );
    }
  };

  if (instalada) return null;

  return (
    <div style={{ textAlign: "center", marginTop: "20px" }}>
      <button
        onClick={instalar}
        style={{
          background: "transparent",
          color: "#ffffff",
          border: "1px solid #64748b",
          borderRadius: "50px",
          padding: "14px 32px",
          fontSize: "16px",
          cursor: "pointer",
          width: "100%",
          maxWidth: "400px",
        }}
      >
        ↓ Instalar aplicación
      </button>

      <p
        style={{
          color: "#94a3b8",
          fontSize: "13px",
          marginTop: "12px",
        }}
      >
        Tené Style ZerØ siempre a mano en tu celular.
      </p>
    </div>
  );
}