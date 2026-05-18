import { createContext, useState, useEffect, useContext } from 'react';

const ContextoAuth = createContext();

export const AuthProvider = ({ children }) => {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    const userGuardado = localStorage.getItem('usuario');
    if (userGuardado) {
      setUsuario(JSON.parse(userGuardado));
    }
    setCargando(false);
  }, []);

  const loginAuth = (userData, token) => {
    localStorage.setItem('usuario', JSON.stringify(userData));
    localStorage.setItem('token', token);
    setUsuario(userData);
  };

  const logoutAuth = () => {
    localStorage.removeItem('usuario');
    localStorage.removeItem('token');
    setUsuario(null);
  };

  return (
    <ContextoAuth.Provider value={{ usuario, loginAuth, logoutAuth, cargando }}>
      {children}
    </ContextoAuth.Provider>
  );
};

export const useAuth = () => useContext(ContextoAuth);
