import { useAuth } from '../context/ContextoAuth';
import { LogOut, User } from 'lucide-react';

const BarraNavegacion = () => {
  const { usuario, logoutAuth } = useAuth();

  return (
    <header className="h-16 bg-white shadow-sm flex items-center justify-between px-6 z-10 relative">
      <div className="flex-1"></div>
      <div className="flex items-center space-x-5">
        <div className="h-8 w-px bg-slate-200"></div>
        <div className="flex items-center space-x-3">
          <div className="flex flex-col items-end">
            <span className="text-sm font-semibold text-slate-800">{usuario?.nombre}</span>
            <span className="text-xs text-slate-500">{usuario?.rol}</span>
          </div>
          <div className="w-9 h-9 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 shadow-sm">
            <User className="w-4 h-4" />
          </div>
          <button
            onClick={logoutAuth}
            className="ml-2 p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-all"
            title="Cerrar sesión"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};

export default BarraNavegacion;
