import { useState, useEffect } from 'react';
import { obtenerUsuarios, crearUsuario, actualizarUsuario, eliminarUsuario } from '../services/servicioUsuarios';
import { Search, Plus, Edit2, Trash2, CheckCircle, XCircle, UserPlus, Eye, EyeOff } from 'lucide-react';
import { usarAlerta } from '../context/ContextoAlerta';

const Usuarios = () => {
  const { mostrarAlerta } = usarAlerta();
  const [usuarios, setUsuarios] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);

  // Estados para Formulario
  const [mostrarForm, setMostrarForm] = useState(false);
  const [editandoUser, setEditandoUser] = useState(null);
  const [verContrasena, setVerContrasena] = useState(false);
  const [formData, setFormData] = useState({
    nombre: '',
    correo: '',
    rol: 'Operador',
    activo: true,
    contrasena: ''
  });

  const cargarUsuarios = async () => {
    setCargando(true);
    try {
      const res = await obtenerUsuarios();
      setUsuarios(res.data);
    } catch (error) {
      console.error("Error al cargar usuarios", error);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarUsuarios();
  }, []);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value
    });
  };

  const abrirCrear = () => {
    setEditandoUser(null);
    setFormData({ nombre: '', correo: '', rol: 'Operador', activo: true, contrasena: '' });
    setMostrarForm(true);
  };

  const abrirEditar = (user) => {
    setEditandoUser(user);
    setFormData({
      nombre: user.nombre,
      correo: user.correo,
      rol: user.rol,
      activo: user.activo,
      contrasena: user.contrasena || '' // Cargar contraseña si existe
    });
    setMostrarForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editandoUser) {
        await actualizarUsuario(editandoUser.id, formData);
        mostrarAlerta(`Usuario "${formData.nombre}" actualizado correctamente en la base de datos.`, "success");
      } else {
        await crearUsuario(formData);
        mostrarAlerta(`Cuenta para "${formData.nombre}" creada y registrada con éxito.`, "success");
      }
      setMostrarForm(false);
      cargarUsuarios();
    } catch (error) {
      console.error("Error al guardar usuario", error);
      mostrarAlerta(`No se pudo guardar la cuenta de usuario. Detalle: ${error.message || error}`, "error", "Error de Base de Datos");
    }
  };

  const handleEliminar = async (id) => {
    if (window.confirm("¿Está seguro de eliminar este usuario?")) {
      try {
        await eliminarUsuario(id);
        mostrarAlerta("Cuenta de usuario eliminada correctamente del sistema.", "success");
        cargarUsuarios();
      } catch (error) {
        console.error("Error al eliminar usuario", error);
        mostrarAlerta(`No se pudo eliminar el usuario. Detalle: ${error.message || error}`, "error");
      }
    }
  };

  const usuariosFiltrados = usuarios.filter(u =>
    u.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
    u.correo.toLowerCase().includes(busqueda.toLowerCase()) ||
    u.rol.toLowerCase().includes(busqueda.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Gestión de Usuarios</h1>
          <p className="text-sm text-slate-500">Administre los accesos, cuentas y roles asignados en el sistema VendeYa</p>
        </div>
        {!mostrarForm && (
          <button
            onClick={abrirCrear}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg flex items-center transition-colors font-medium shadow-sm"
          >
            <UserPlus className="w-4 h-4 mr-2" />
            Nuevo Usuario
          </button>
        )}
      </div>

      {mostrarForm ? (
        <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm max-w-lg mx-auto">
          <h2 className="text-lg font-bold text-slate-800 mb-4">
            {editandoUser ? 'Editar Usuario' : 'Crear Nuevo Usuario'}
          </h2>
          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Nombre Completo</label>
              <input
                type="text"
                name="nombre"
                required
                value={formData.nombre}
                onChange={handleInputChange}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                placeholder="Ej. Juan Pérez"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Correo Electrónico</label>
              <input
                type="email"
                name="correo"
                required
                value={formData.correo}
                onChange={handleInputChange}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                placeholder="Ej. juan.perez@empresa.com"
              />
            </div>

            {/* Campo de Contraseña */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {editandoUser ? 'Nueva Contraseña (Opcional)' : 'Contraseña de Acceso'}
              </label>
              <div className="relative">
                <input
                  type={verContrasena ? 'text' : 'password'}
                  name="contrasena"
                  required={!editandoUser}
                  value={formData.contrasena}
                  onChange={handleInputChange}
                  className="w-full p-2.5 pr-10 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder={editandoUser ? 'Dejar en blanco para no cambiar' : 'Mínimo 6 caracteres'}
                />
                <button
                  type="button"
                  onClick={() => setVerContrasena(!verContrasena)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                >
                  {verContrasena ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Rol en el Sistema</label>
              <select
                name="rol"
                value={formData.rol}
                onChange={handleInputChange}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              >
                <option value="Administrador">Administrador</option>
                <option value="Supervisor">Supervisor</option>
                <option value="Operador">Operador</option>
              </select>
            </div>

            <div className="flex items-center space-x-2 pt-2">
              <input
                type="checkbox"
                id="activo"
                name="activo"
                checked={formData.activo}
                onChange={handleInputChange}
                className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500 cursor-pointer"
              />
              <label htmlFor="activo" className="text-sm font-medium text-slate-700 cursor-pointer select-none">
                La cuenta de usuario está activa
              </label>
            </div>

            <div className="flex justify-end pt-4 border-t border-slate-100 mt-6">
              <button
                type="button"
                onClick={() => setMostrarForm(false)}
                className="px-4 py-2 text-slate-600 font-medium hover:bg-slate-100 rounded-lg mr-2"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg"
              >
                {editandoUser ? 'Guardar Cambios' : 'Crear Cuenta'}
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="p-4 border-b border-slate-100">
            <div className="relative max-w-md">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-5 w-5 text-slate-400" />
              </div>
              <input
                type="text"
                className="pl-10 w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 focus:outline-none transition-all"
                placeholder="Buscar por nombre, correo o rol..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
              />
            </div>
          </div>

          {cargando ? (
            <div className="p-12 text-center text-slate-500">Cargando usuarios...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 text-sm border-b border-slate-100">
                    <th className="p-4 font-semibold uppercase tracking-wider text-xs">Nombre</th>
                    <th className="p-4 font-semibold uppercase tracking-wider text-xs">Correo</th>
                    <th className="p-4 font-semibold uppercase tracking-wider text-xs">Rol</th>
                    <th className="p-4 font-semibold uppercase tracking-wider text-xs">Estado</th>
                    <th className="p-4 font-semibold uppercase tracking-wider text-xs">Fecha Registro</th>
                    <th className="p-4 font-semibold uppercase tracking-wider text-xs text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {usuariosFiltrados.map((user) => (
                    <tr key={user.id} className="hover:bg-slate-50 transition-colors">
                      <td className="p-4 font-semibold text-slate-800">{user.nombre}</td>
                      <td className="p-4 text-slate-600">{user.correo}</td>
                      <td className="p-4">
                        <span className={`px-2.5 py-0.5 rounded text-xs font-semibold ${user.rol === 'Administrador' ? 'bg-purple-100 text-purple-700' :
                            user.rol === 'Supervisor' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-700'
                          }`}>
                          {user.rol}
                        </span>
                      </td>
                      <td className="p-4">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center w-fit uppercase tracking-wider ${user.activo ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                          {user.activo ? (
                            <CheckCircle className="w-3.5 h-3.5 mr-1" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5 mr-1" />
                          )}
                          {user.activo ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td className="p-4 text-xs text-slate-500">
                        {new Date(user.created_at).toLocaleDateString()}
                      </td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => abrirEditar(user)}
                          className="p-1.5 text-slate-400 hover:text-blue-600 transition-colors inline-block"
                          title="Editar"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleEliminar(user.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 transition-colors inline-block ml-1"
                          title="Eliminar"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {usuariosFiltrados.length === 0 && (
                <div className="p-12 text-center text-slate-500">No se encontraron cuentas de usuario.</div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Usuarios;
