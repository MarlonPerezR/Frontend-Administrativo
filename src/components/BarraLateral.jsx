import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, FileText, ClipboardList, Receipt, Users, BookOpen } from 'lucide-react';
import { useAuth } from '../context/ContextoAuth';

const BarraLateral = () => {
  const location = useLocation();
  const { usuario } = useAuth();

  const menuItems = [
    { path: '/', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/resultados', label: 'Sesiones IA', icon: FileText },
    ...(usuario?.rol === 'Administrador' || usuario?.rol === 'Supervisor' ? [
      { path: '/catalogo', label: 'Catálogo', icon: BookOpen }
    ] : []),
    { path: '/inventario', label: 'Inventario', icon: ClipboardList },
    { path: '/facturas', label: 'Facturas', icon: Receipt },
    ...(usuario?.rol === 'Administrador' ? [{ path: '/usuarios', label: 'Usuarios', icon: Users }] : [])
  ];

  return (
    <aside className="w-64 bg-slate-950 text-white flex flex-col border-r border-slate-900">
      {/* Logotipo alineado a FreshScan Material Design 3 */}
      <div className="h-16 flex items-center justify-center border-b border-slate-900 bg-slate-950">
        <span className="text-lg font-bold tracking-wider text-primary">
          VENDE<span className="text-white">YA</span>
        </span>
      </div>

      <nav className="flex-1 py-6">
        <ul className="space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const activo = location.pathname === item.path;
            return (
              <li key={item.path}>
                <Link
                  to={item.path}
                  className={`flex items-center px-6 py-3 text-sm font-medium transition-all duration-200 ${activo
                      ? 'bg-primary text-white border-l-4 border-amber-500'
                      : 'text-slate-300 hover:bg-slate-900 hover:text-white border-l-4 border-transparent'
                    }`}
                >
                  <Icon className={`w-5 h-5 mr-3 transition-colors ${activo ? 'text-amber-500' : 'text-slate-400 group-hover:text-white'}`} />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="p-4 bg-slate-900 border-t border-slate-800">
        <div className="flex items-center text-xs text-slate-400">
          <div className="w-2 h-2 rounded-full bg-green-500 mr-2 animate-pulse"></div>
          {usuario ? `${usuario.nombre} (${usuario.rol})` : 'Conexión Establecida'}
        </div>
      </div>
    </aside>
  );
};

export default BarraLateral;
