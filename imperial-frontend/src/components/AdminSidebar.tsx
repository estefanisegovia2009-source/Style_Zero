import {
  Scissors,
  CalendarDays,
  CalendarPlus,
  Users,
  ShoppingBag,
  BarChart3,
  Settings,
  LogOut,
} from "lucide-react";

type Props = {
  seccion: string;
  cambiarSeccion: (seccion: string) => void;
  cerrarSesion: () => void;
};

const opciones = [
  { nombre: "Mi agenda", icono: CalendarDays },
  { nombre: "Nuevo turno", icono: CalendarPlus },
  { nombre: "Clientes", icono: Users },
  { nombre: "Servicios y precios", icono: Scissors },
  { nombre: "Productos", icono: ShoppingBag },
  { nombre: "Ingresos", icono: BarChart3 },
  { nombre: "Configuración", icono: Settings },
];

function AdminSidebar({
  seccion,
  cambiarSeccion,
  cerrarSesion,
}: Props) {
  return (
    <aside className="admin-sidebar">
      <div className="admin-logo">
        <Scissors size={30} />

        <div>
          <h2>STYLE ZERØ</h2>
          <small>Administración</small>
        </div>
      </div>

      <nav className="admin-menu">
        {opciones.map((opcion) => {
          const Icono = opcion.icono;

          return (
            <button
              key={opcion.nombre}
              className={
                seccion === opcion.nombre
                  ? "admin-menu-item activo"
                  : "admin-menu-item"
              }
              onClick={() =>
                cambiarSeccion(opcion.nombre)
              }
            >
              <Icono size={20} />
              {opcion.nombre}
            </button>
          );
        })}
      </nav>

      <button
        className="admin-logout"
        onClick={cerrarSesion}
      >
        <LogOut size={20} />
        Cerrar sesión
      </button>
    </aside>
  );
}

export default AdminSidebar;