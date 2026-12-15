import { Routes, Route } from "react-router-dom";

import Inicio from "./pages/Inicio";
import Reservar from "./pages/Reservar";
import Productos from "./pages/Productos";
import AdminProductos from "./pages/AdminProductos";
import GestionarTurno from "./pages/GestionarTurno";
import LoginAdmin from "./pages/LoginAdmin";
import AdminTurnos from "./pages/AdminTurnos";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Inicio />} />

      <Route path="/reservar" element={<Reservar />} />

      <Route path="/productos" element={<Productos />} />

      <Route path="/admin/productos" element={<AdminProductos />} />

      <Route path="/gestionar/:token" element={<GestionarTurno />} />

      <Route path="/admin/login" element={<LoginAdmin />} />

      <Route path="/admin/turnos" element={<AdminTurnos />} />
    </Routes>
  );
}

export default App;