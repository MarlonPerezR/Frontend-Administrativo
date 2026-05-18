import { Outlet, Navigate } from 'react-router-dom';
import BarraLateral from './BarraLateral';
import BarraNavegacion from './BarraNavegacion';
import { useAuth } from '../context/ContextoAuth';

const Layout = () => {
  const { usuario, cargando } = useAuth();

  if (cargando) return <div className="min-h-screen flex items-center justify-center">Cargando...</div>;
  if (!usuario) return <Navigate to="/login" />;

  return (
    <div className="flex h-screen bg-slate-50">
      <BarraLateral />
      <div className="flex-1 flex flex-col overflow-hidden">
        <BarraNavegacion />
        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-slate-50 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default Layout;
