# Style ZerØ

Se conserva el diseño original. El formulario ahora usa la API Express y PostgreSQL, en vez de localStorage. Los horarios son los originales del frontend (10:00 a 19:45 cada 45 min), con cierre jueves y domingo según el backend original.

## Inicio local (PowerShell)
1. Si ya tenés un backend configurado, conservá su `.env`. Para uno nuevo, copiá `backend/.env.example` a `backend/.env` y completá los datos. Creá la base PostgreSQL `stylezero` y ejecutá `backend/schema.sql` en ella (si ya existe una base, revisá compatibilidad antes de ejecutar el SQL). El índice único evita reservas simultáneas duplicadas.
2. Terminal 1: `cd backend`, `npm ci`, `node server.js`.
3. Terminal 2 (desde la raíz): `cd imperial-frontend`, `npm ci`, `npm run dev`.
4. Abrí la URL de Vite (normalmente http://localhost:5173).

## WhatsApp y correo
Completá las variables TWILIO en el `.env` del backend. Para probar con Sandbox de Twilio, tanto el cliente como el barbero deben unirse al sandbox con el código join indicado en la consola. Usá números internacionales (Argentina móvil +549...). El sandbox tiene restricciones de plantillas y ventana de atención; para mensajes automáticos de producción fuera de la ventana de 24 h se necesita un remitente aprobado y una plantilla de utilidad aprobada. El código conserva el envío de texto original, que sirve dentro de la ventana habilitada. No se garantiza entrega solo porque Twilio acepte el mensaje. El correo es opcional: configurá las variables EMAIL con una contraseña de aplicación. No publiques el .env.

En producción configurá VITE_API_URL con la URL pública del backend incluyendo /api y FRONTEND_URL con el origen público del frontend. El proxy Vite solo funciona en desarrollo.
