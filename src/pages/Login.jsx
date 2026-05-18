import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/ContextoAuth';
import { login } from '../services/servicioAuth';
import { Lock, Mail, Loader2 } from 'lucide-react';
import { usarAlerta } from '../context/ContextoAlerta';

const Login = () => {
  const { mostrarAlerta } = usarAlerta();
  const [credenciales, setCredenciales] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const { loginAuth } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setCredenciales({ ...credenciales, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setCargando(true);
    try {
      const response = await login(credenciales);
      loginAuth(response.data.usuario, response.data.token);
      mostrarAlerta(`¡Bienvenido de nuevo, ${response.data.usuario.nombre}!`, "success", "Acceso Concedido");
      navigate('/');
    } catch (err) {
      setError('Credenciales inválidas. Intente nuevamente.');
      mostrarAlerta("Credenciales incorrectas. Por favor verifica tu correo y contraseña.", "error", "Error de Acceso");
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100">
      <div className="bg-white p-8 rounded-xl shadow-lg max-w-md w-full border border-slate-100">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-slate-800 tracking-tight">VISION<span className="text-blue-600">AI</span></h1>
          <p className="text-sm text-slate-500 mt-2">Panel Administrativo</p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm mb-6 border border-red-100">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Correo Electrónico</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Mail className="h-5 w-5 text-slate-400" />
              </div>
              <input
                type="email"
                name="email"
                required
                className="pl-10 w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                placeholder="admin@empresa.com"
                value={credenciales.email}
                onChange={handleChange}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Contraseña</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Lock className="h-5 w-5 text-slate-400" />
              </div>
              <input
                type="password"
                name="password"
                required
                className="pl-10 w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                placeholder="••••••••"
                value={credenciales.password}
                onChange={handleChange}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={cargando}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 rounded-lg transition-colors flex justify-center items-center"
          >
            {cargando ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Ingresar al sistema'}
          </button>
        </form>

        <div className="mt-6 pt-6 border-t border-slate-100 text-xs text-center text-slate-400">
          <p>Cuentas de prueba:</p>
          <p>admin@empresa.com / admin123</p>
          <p>supervisor@empresa.com / sup123</p>
        </div>
      </div>
    </div>
  );
};

export default Login;
