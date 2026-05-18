import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from '../components/Layout';
import Login from '../pages/Login';
import PanelPrincipal from '../pages/PanelPrincipal';
import Catalogo from '../pages/Catalogo';
import Inventario from '../pages/Inventario';
import Resultados from '../pages/Resultados';
import Facturas from '../pages/Facturas';
import Usuarios from '../pages/Usuarios';
import { useAuth } from '../context/ContextoAuth';

const RutasProtegidas = ({ children, rolesPermitidos }) => {
  const { usuario } = useAuth();
  
  if (!usuario) return <Navigate to="/login" />;
  if (rolesPermitidos && !rolesPermitidos.includes(usuario.rol)) return <Navigate to="/" />;
  
  return children;
};

const RutasApp = () => {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<Layout />}>
        <Route index element={<PanelPrincipal />} />
        <Route path="catalogo" element={
          <RutasProtegidas rolesPermitidos={['Administrador', 'Supervisor']}>
            <Catalogo />
          </RutasProtegidas>
        } />
        <Route path="inventario" element={
          <RutasProtegidas rolesPermitidos={['Administrador', 'Supervisor']}>
            <Inventario />
          </RutasProtegidas>
        } />
        <Route path="resultados" element={
          <RutasProtegidas rolesPermitidos={['Administrador', 'Supervisor', 'Operador']}>
            <Resultados />
          </RutasProtegidas>
        } />
        <Route path="facturas" element={
          <RutasProtegidas rolesPermitidos={['Administrador', 'Supervisor', 'Operador']}>
            <Facturas />
          </RutasProtegidas>
        } />
        <Route path="usuarios" element={
          <RutasProtegidas rolesPermitidos={['Administrador']}>
            <Usuarios />
          </RutasProtegidas>
        } />
      </Route>
    </Routes>
  );
};

export default RutasApp;
