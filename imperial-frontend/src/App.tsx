import { Routes, Route } from "react-router-dom";

import Inicio from "./pages/Inicio";
import Reservar from "./pages/Reservar";
import Productos from "./pages/Productos";
import AdminProductos from "./pages/AdminProductos";
import GestionarTurno from "./pages/GestionarTurno";
import LoginAdmin from "./pages/LoginAdmin";
import AdminTurnos from "./pages/AdminTurnos";
import LoginCliente from "./pages/LoginCliente";
import MiCuenta from "./pages/MiCuenta";
import MisTurnos from "./pages/MisTurnos";

function App() {
  return (
    <Routes>

      <Route path="/" element={<Inicio />} />

      <Route path="/reservar" element={<Reservar />} />

      <Route path="/productos" element={<Productos />} />

      <Route path="/login" element={<LoginCliente />} />

      <Route path="/mi-cuenta" element={<MiCuenta />} />

      <Route path="/mis-turnos" element={<MisTurnos />} />

      <Route path="/gestionar/:token" element={<GestionarTurno />} />

      <Route path="/admin/login" element={<LoginAdmin />} />

      <Route path="/admin/turnos" element={<AdminTurnos />} />

      <Route path="/admin/productos" element={<AdminProductos />} />

    </Routes>
  );
}

export default App;