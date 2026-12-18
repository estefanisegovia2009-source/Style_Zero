const API = import.meta.env.VITE_API_URL || "/api";

const TOKEN_KEY = "stylezero_cliente_token";

export function guardarSesion(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function obtenerToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function cerrarSesionCliente() {
  localStorage.removeItem(TOKEN_KEY);
}

export async function peticionCliente(
  ruta: string,
  opciones: RequestInit = {}
) {
  const token = obtenerToken();
  const headers = new Headers(opciones.headers);

  headers.set("Content-Type", "application/json");

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const respuesta = await fetch(`${API}/clientes${ruta}`, {
    ...opciones,
    cache: "no-store",
    headers,
  });

  if (respuesta.status === 401) {
    cerrarSesionCliente();
  }

  const data = await respuesta.json();

  if (!respuesta.ok) {
    throw new Error(data.error || "Error en la operación");
  }

  return data;
}