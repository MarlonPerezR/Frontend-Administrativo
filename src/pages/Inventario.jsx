import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { obtenerInventario, crearItemInventario, actualizarItemInventario, eliminarItemInventario } from '../services/servicioInventario';
import { Search, AlertTriangle, Edit2, Trash2, CheckCircle, XCircle, Plus, Save, X, ClipboardList } from 'lucide-react';
import { usarAlerta } from '../context/ContextoAlerta';

const Inventario = () => {
  const { mostrarAlerta } = usarAlerta();
  const location = useLocation();
  const [inventario, setInventario] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);

  // Auto-filtrar por SKU si venimos redireccionados desde el Catálogo
  useEffect(() => {
    if (location.state?.buscarSku) {
      setBusqueda(location.state.buscarSku);
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  // Estados para Formulario/Modal
  const [mostrarForm, setMostrarForm] = useState(false);
  const [editandoItem, setEditandoItem] = useState(null);
  const [skuError, setSkuError] = useState('');
  const [formData, setFormData] = useState({
    nombre: '',
    sku: '',
    precio_unitario: 0,
    iva: 0.19,
    activo: true,
    stock_actual: 0,
    stock_minimo: 0
  });

  const cargarDatos = async () => {
    setCargando(true);
    try {
      const res = await obtenerInventario();
      setInventario(res.data);
    } catch (error) {
      console.error("Error al cargar inventario", error);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  // Validación de SKU en tiempo real
  useEffect(() => {
    if (!formData.sku.trim()) {
      setSkuError('');
      return;
    }
    const existe = inventario.some(item => 
      item.sku.toUpperCase().trim() === formData.sku.toUpperCase().trim() && 
      item.id !== editandoItem?.id
    );
    if (existe) {
      setSkuError('⚠️ Este SKU ya está registrado por otro producto.');
    } else {
      setSkuError('');
    }
  }, [formData.sku, inventario, editandoItem]);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : type === 'number' ? (value === '' ? '' : parseFloat(value)) : value
    });
  };

  const abrirCrear = () => {
    setEditandoItem(null);
    setSkuError('');
    setFormData({
      nombre: '',
      sku: '',
      precio_unitario: '',
      iva: 0.19,
      activo: true,
      stock_actual: '',
      stock_minimo: ''
    });
    setMostrarForm(true);
  };

  const abrirEditar = (item) => {
    setEditandoItem(item);
    setSkuError('');
    setFormData({
      nombre: item.nombre,
      sku: item.sku,
      precio_unitario: item.precio_unitario,
      iva: item.iva,
      activo: item.activo,
      stock_actual: item.stock_actual,
      stock_minimo: item.stock_minimo
    });
    setMostrarForm(true);
  };

  // Función inteligente para autogenerar un SKU único garantizado
  const handleAutogenerarSku = () => {
    const baseNombre = formData.nombre.trim();
    let prefix = 'PRD';
    
    if (baseNombre.length >= 3) {
      prefix = baseNombre
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "") // remover tildes
        .replace(/[^a-zA-Z]/g, "") // remover especiales
        .substring(0, 3)
        .toUpperCase();
    }
    
    if (prefix.length < 3) {
      prefix = (prefix + 'PRD').substring(0, 3);
    }

    let skuGenerado = '';
    let existe = true;
    let intentos = 0;

    // Bucle para garantizar que no existe en el catálogo cargado de la DB
    while (existe && intentos < 100) {
      intentos++;
      const aleatorio = Math.floor(1000 + Math.random() * 9000);
      skuGenerado = `${prefix}-${aleatorio}`;
      
      const yaExiste = inventario.some(item => 
        item.sku.toUpperCase() === skuGenerado.toUpperCase() && 
        item.id !== editandoItem?.id
      );
      
      if (!yaExiste) {
        existe = false;
      }
    }

    setFormData(prev => ({
      ...prev,
      sku: skuGenerado
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (skuError) {
      mostrarAlerta("Por favor solucione el error del SKU antes de guardar.", "warning", "SKU Duplicado");
      return;
    }
    
    // Normalizar valores numéricos antes de enviar
    const datosEnvio = {
      ...formData,
      precio_unitario: formData.precio_unitario === '' ? 0 : parseFloat(formData.precio_unitario),
      stock_actual: formData.stock_actual === '' ? 0 : parseInt(formData.stock_actual, 10),
      stock_minimo: formData.stock_minimo === '' ? 0 : parseInt(formData.stock_minimo, 10)
    };

    try {
      if (editandoItem) {
        await actualizarItemInventario(editandoItem.id, datosEnvio);
        mostrarAlerta(`Producto "${formData.nombre}" actualizado correctamente en la base de datos.`, "success");
      } else {
        await crearItemInventario(datosEnvio);
        mostrarAlerta(`Producto "${formData.nombre}" guardado con éxito en el catálogo de inventario.`, "success");
      }
      setMostrarForm(false);
      cargarDatos();
    } catch (error) {
      console.error("Error al guardar item de inventario", error);
      mostrarAlerta(`No se pudo guardar el producto. Detalle: ${error.message || error}`, "error", "Error de Base de Datos");
    }
  };

  const handleEliminar = async (id) => {
    if (window.confirm("¿Está seguro de eliminar este producto del inventario?")) {
      try {
        await eliminarItemInventario(id);
        mostrarAlerta("El producto ha sido eliminado del inventario correctamente.", "success");
        cargarDatos();
      } catch (error) {
        console.error("Error al eliminar item", error);
        mostrarAlerta(`Error al eliminar: ${error.message || error}`, "error");
      }
    }
  };

  const inventarioFiltrado = inventario.filter(item => 
    item.nombre.toLowerCase().includes(busqueda.toLowerCase()) || 
    item.sku.toLowerCase().includes(busqueda.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Control de Inventario y Productos</h1>
          <p className="text-sm text-slate-500">Gestión unificada de productos, precios, alertas y niveles de stock mínimo</p>
        </div>
        {!mostrarForm && (
          <button 
            onClick={abrirCrear}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg flex items-center transition-colors font-medium shadow-sm"
          >
            <Plus className="w-4 h-4 mr-2" />
            Nuevo Producto
          </button>
        )}
      </div>

      {mostrarForm ? (
        <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm max-w-2xl">
          <h2 className="text-lg font-bold text-slate-800 mb-4">
            {editandoItem ? 'Editar Producto / Inventario' : 'Registrar Nuevo Producto en Inventario'}
          </h2>
          <form className="space-y-5" onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Nombre del Producto</label>
                <input 
                  type="text" 
                  name="nombre" 
                  required 
                  value={formData.nombre}
                  onChange={handleInputChange}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="Ej. Coca Cola 600ml"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">SKU (Código único)</label>
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    name="sku" 
                    required 
                    value={formData.sku}
                    onChange={handleInputChange}
                    className="flex-1 p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-mono text-sm uppercase"
                    placeholder="Ej. BEB-CC-600"
                  />
                  <button
                    type="button"
                    onClick={handleAutogenerarSku}
                    className="px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-600 border border-blue-200 rounded-lg text-xs font-bold transition-all flex items-center justify-center space-x-1 shrink-0"
                    title="Autogenerar código de producto único"
                  >
                    <span>Autogenerar</span>
                  </button>
                </div>
                {skuError && (
                  <p className="text-xs text-red-500 mt-1 font-semibold">{skuError}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Precio Unitario ($)</label>
                <input 
                  type="number" 
                  name="precio_unitario" 
                  step="0.01" 
                  required 
                  value={formData.precio_unitario}
                  onChange={handleInputChange}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="Ej. 1.25"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">IVA</label>
                <select 
                  name="iva" 
                  value={formData.iva}
                  onChange={handleInputChange}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  <option value={0.19}>19% (General)</option>
                  <option value={0.05}>5% (Diferencial)</option>
                  <option value={0.00}>0% (Exento)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Stock Actual</label>
                <input 
                  type="number" 
                  name="stock_actual" 
                  required 
                  value={formData.stock_actual}
                  onChange={handleInputChange}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="Ej. 50"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Stock Mínimo (Alerta)</label>
                <input 
                  type="number" 
                  name="stock_minimo" 
                  required 
                  value={formData.stock_minimo}
                  onChange={handleInputChange}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="Ej. 10"
                />
              </div>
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
                El producto está activo en el catálogo y sistema de ventas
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
                disabled={!!skuError}
                className={`px-4 py-2 text-white font-medium rounded-lg transition-all ${
                  skuError ? 'bg-slate-300 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'
                }`}
              >
                Guardar Producto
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
                placeholder="Buscar por nombre o SKU..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
              />
            </div>
          </div>

          {cargando ? (
            <div className="p-12 text-center text-slate-500">Cargando inventario...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 text-sm border-b border-slate-100">
                    <th className="p-4 font-semibold uppercase tracking-wider text-xs">SKU</th>
                    <th className="p-4 font-semibold uppercase tracking-wider text-xs">Producto</th>
                    <th className="p-4 font-semibold uppercase tracking-wider text-xs">Precio Unit. ($)</th>
                    <th className="p-4 font-semibold uppercase tracking-wider text-xs">IVA</th>
                    <th className="p-4 font-semibold uppercase tracking-wider text-xs">Stock Actual</th>
                    <th className="p-4 font-semibold uppercase tracking-wider text-xs">Stock Mín.</th>
                    <th className="p-4 font-semibold uppercase tracking-wider text-xs">Estado</th>
                    <th className="p-4 font-semibold uppercase tracking-wider text-xs text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {inventarioFiltrado.map((item) => {
                    const esBajoStock = item.stock_actual <= item.stock_minimo;
                    
                    return (
                      <tr key={item.id} className={`hover:bg-slate-50 transition-colors ${esBajoStock ? 'bg-red-50/25' : ''}`}>
                        <td className="p-4 font-mono text-xs text-slate-600">{item.sku}</td>
                        <td className="p-4 font-semibold text-slate-800">{item.nombre}</td>
                        <td className="p-4 font-semibold text-slate-800">${Math.round(item.precio_unitario).toLocaleString('es-CO')}</td>
                        <td className="p-4 text-slate-600">{(item.iva * 100)}%</td>
                        <td className="p-4 font-bold">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${esBajoStock ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-700'}`}>
                            {item.stock_actual} uds
                          </span>
                        </td>
                        <td className="p-4 text-slate-600 font-semibold">{item.stock_minimo} uds</td>
                        <td className="p-4">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold flex items-center w-fit uppercase tracking-wider ${item.activo ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                            {item.activo ? (
                              <CheckCircle className="w-3.5 h-3.5 mr-1" />
                            ) : (
                              <XCircle className="w-3.5 h-3.5 mr-1" />
                            )}
                            {item.activo ? 'Activo' : 'Inactivo'}
                          </span>
                        </td>
                        <td className="p-4 text-right">
                          <button 
                            onClick={() => abrirEditar(item)}
                            className="p-1.5 text-slate-400 hover:text-blue-600 transition-colors inline-block"
                            title="Editar"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => handleEliminar(item.id)}
                            className="p-1.5 text-slate-400 hover:text-red-600 transition-colors inline-block ml-1"
                            title="Eliminar"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {inventarioFiltrado.length === 0 && (
                <div className="p-12 text-center text-slate-500">
                  <ClipboardList className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                  <p className="text-slate-500 font-medium">No se encontraron productos en el inventario.</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Inventario;
