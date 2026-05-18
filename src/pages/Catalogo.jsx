import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { obtenerInventario, crearItemInventario, actualizarItemInventario, eliminarItemInventario } from '../services/servicioInventario';
import { Search, Plus, Edit3, Trash2, CheckCircle, XCircle, Grid, ShoppingBag, DollarSign, Eye, AlertCircle, X, Check, RefreshCw } from 'lucide-react';
import { usarAlerta } from '../context/ContextoAlerta';

// Función inteligente de mapeo de Imágenes de Alta Calidad y Categorías según SKU / Nombre
// Esto permite dotar al frontend de una estética Premium y moderna sin alterar la estructura física de la base de datos
const obtenerImagenYCategoria = (nombre = '', sku = '') => {
  const normNombre = nombre.toLowerCase();
  const normSku = sku.toUpperCase();
  
  let categoria = 'General';
  // Imagen por defecto: Góndola de supermercado elegante
  let imagen = 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80&w=400'; 
  
  if (normSku.startsWith('BEB') || normNombre.includes('coca') || normNombre.includes('gaseosa') || normNombre.includes('jugo') || normNombre.includes('quatro') || normNombre.includes('bebida')) {
    categoria = 'Bebidas';
    if (normNombre.includes('coca') || normNombre.includes('cola')) {
      imagen = 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&q=80&w=400'; // Coca Cola
    } else if (normNombre.includes('quatro') || normNombre.includes('limon') || normNombre.includes('citrus')) {
      imagen = 'https://images.unsplash.com/photo-1534080391025-0979e83163e2?auto=format&fit=crop&q=80&w=400'; // Quatro / Citrus soda
    } else {
      imagen = 'https://images.unsplash.com/photo-1527960656366-ee2a999e32e6?auto=format&fit=crop&q=80&w=400'; // Zumo/Bebida general
    }
  } else if (normSku.startsWith('SNA') || normNombre.includes('papa') || normNombre.includes('snack') || normNombre.includes('platanitos') || normNombre.includes('frito') || normNombre.includes('tostado')) {
    categoria = 'Snacks';
    imagen = 'https://images.unsplash.com/photo-1566478989037-eec170784d0b?auto=format&fit=crop&q=80&w=400'; // Papas Chips
  } else if (normSku.startsWith('DUL') || normNombre.includes('galleta') || normNombre.includes('dulce') || normNombre.includes('chocolate') || normNombre.includes('caramelo') || normNombre.includes('social')) {
    categoria = 'Dulcería';
    if (normNombre.includes('galleta') || normNombre.includes('club')) {
      imagen = 'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&q=80&w=400'; // Galletas
    } else {
      imagen = 'https://images.unsplash.com/photo-1581798459219-318e76aecc7b?auto=format&fit=crop&q=80&w=400'; // Dulces varios
    }
  } else if (normSku.startsWith('LAC') || normNombre.includes('leche') || normNombre.includes('queso') || normNombre.includes('yogur') || normNombre.includes('alquería') || normNombre.includes('lacteo')) {
    categoria = 'Lácteos';
    imagen = 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&q=80&w=400'; // Leche vertiéndose
  } else if (normSku.startsWith('LIM') || normNombre.includes('detergente') || normNombre.includes('ariel') || normNombre.includes('limpiador') || normNombre.includes('aseo') || normNombre.includes('desinfectante')) {
    categoria = 'Aseo y Limpieza';
    imagen = 'https://images.unsplash.com/photo-1583947215259-38e31be8751f?auto=format&fit=crop&q=80&w=400'; // Productos de limpieza ordenados
  } else if (normSku.startsWith('TEC') || normNombre.includes('teclado') || normNombre.includes('mouse') || normNombre.includes('monitor') || normNombre.includes('laptop') || normNombre.includes('hardware') || normNombre.includes('raton')) {
    categoria = 'Tecnología';
    if (normNombre.includes('teclado')) {
      imagen = 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&q=80&w=400'; // Teclado mecánico
    } else if (normNombre.includes('mouse') || normNombre.includes('raton')) {
      imagen = 'https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&q=80&w=400'; // Mouse gamer
    } else {
      imagen = 'https://images.unsplash.com/photo-1547082299-de196ea013d6?auto=format&fit=crop&q=80&w=400'; // Escritorio moderno
    }
  } else if (normNombre.includes('arroz') || normNombre.includes('aceite') || normNombre.includes('sal') || normNombre.includes('diana') || normNombre.includes('pasta') || normNombre.includes('harina')) {
    categoria = 'Despensa';
    imagen = 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&q=80&w=400'; // Tazón de arroz crudo
  }
  
  return { categoria, imagen };
};

const Catalogo = () => {
  const navigate = useNavigate();
  const { mostrarAlerta } = usarAlerta();
  const [productos, setProductos] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  const [catSeleccionada, setCatSeleccionada] = useState('Todos');

  // Estados de Formulario / Modal
  const [mostrarForm, setMostrarForm] = useState(false);
  const [editandoProd, setEditandoProd] = useState(null);
  const [skuError, setSkuError] = useState('');
  const [formData, setFormData] = useState({
    nombre: '',
    sku: '',
    precio_unitario: '',
    iva: 0.19,
    activo: true
  });

  const cargarCatalogo = async () => {
    setCargando(true);
    try {
      const res = await obtenerInventario();
      setProductos(res.data);
    } catch (error) {
      console.error("Error al cargar catálogo de productos", error);
      mostrarAlerta("No se pudo cargar el catálogo de productos.", "error", "Error del Servidor");
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarCatalogo();
  }, []);

  // Validación de SKU en tiempo real
  useEffect(() => {
    if (!formData.sku.trim()) {
      setSkuError('');
      return;
    }
    const existe = productos.some(p => 
      p.sku.toUpperCase().trim() === formData.sku.toUpperCase().trim() && 
      p.id !== editandoProd?.id
    );
    if (existe) {
      setSkuError('⚠️ Este SKU ya está asignado a otro producto.');
    } else {
      setSkuError('');
    }
  }, [formData.sku, productos, editandoProd]);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : type === 'number' ? (value === '' ? '' : parseFloat(value)) : value
    });
  };

  const abrirCrear = () => {
    setEditandoProd(null);
    setSkuError('');
    setFormData({
      nombre: '',
      sku: '',
      precio_unitario: '',
      iva: 0.19,
      activo: true
    });
    setMostrarForm(true);
  };

  const abrirEditar = (prod) => {
    setEditandoProd(prod);
    setSkuError('');
    setFormData({
      nombre: prod.nombre,
      sku: prod.sku,
      precio_unitario: prod.precio_unitario,
      iva: prod.iva,
      activo: prod.activo
    });
    setMostrarForm(true);
  };

  const handleAutogenerarSku = () => {
    const baseNombre = formData.nombre.trim();
    let prefix = 'PRD';
    
    if (baseNombre.length >= 3) {
      prefix = baseNombre
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "") // Remover tildes
        .replace(/[^a-zA-Z]/g, "") // Remover caracteres especiales
        .substring(0, 3)
        .toUpperCase();
    }
    
    if (prefix.length < 3) {
      prefix = (prefix + 'PRD').substring(0, 3);
    }

    let skuGenerado = '';
    let existe = true;
    let intentos = 0;

    while (existe && intentos < 100) {
      intentos++;
      const aleatorio = Math.floor(1000 + Math.random() * 9000);
      skuGenerado = `${prefix}-${aleatorio}`;
      
      const yaExiste = productos.some(p => 
        p.sku.toUpperCase() === skuGenerado.toUpperCase() && 
        p.id !== editandoProd?.id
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
      mostrarAlerta("Resuelva la duplicación del SKU antes de guardar.", "warning");
      return;
    }

    const itemAPersistir = {
      nombre: formData.nombre,
      sku: formData.sku.toUpperCase(),
      precio_unitario: formData.precio_unitario === '' ? 0 : parseFloat(formData.precio_unitario),
      iva: parseFloat(formData.iva),
      activo: formData.activo,
      // Si estamos editando, preservamos el stock actual de la fila. Si es nuevo, inicia en 0.
      stock_actual: editandoProd ? editandoProd.stock_actual : 0,
      stock_minimo: editandoProd ? editandoProd.stock_minimo : 10
    };

    try {
      if (editandoProd) {
        await actualizarItemInventario(editandoProd.id, itemAPersistir);
        mostrarAlerta(`Producto "${formData.nombre}" actualizado correctamente en el catálogo Supabase.`, "success", "Catálogo Actualizado");
      } else {
        await crearItemInventario(itemAPersistir);
        mostrarAlerta(`Producto "${formData.nombre}" agregado con éxito al catálogo Supabase.`, "success", "Producto Creado");
      }
      setMostrarForm(false);
      cargarCatalogo();
    } catch (error) {
      console.error("Error al guardar en el catálogo:", error);
      mostrarAlerta(`No se pudo procesar el guardado. Detalle: ${error.message || error}`, "error", "Error de Base de Datos");
    }
  };

  const handleEliminar = async (prod) => {
    if (window.confirm(`¿Está seguro de eliminar "${prod.nombre}" del catálogo por completo?\n\n¡Atención! Esto eliminará permanentemente su histórico de inventario.`)) {
      try {
        await eliminarItemInventario(prod.id);
        mostrarAlerta("Producto y su inventario eliminados con éxito del catálogo.", "success");
        cargarCatalogo();
      } catch (error) {
        console.error("Error al eliminar del catálogo", error);
        mostrarAlerta(`Error al eliminar: ${error.message || error}`, "error");
      }
    }
  };

  // Enriquecer el arreglo de productos con imagen y categoría dinámicas
  const productosEnriquecidos = productos.map(p => {
    const { categoria, imagen } = obtenerImagenYCategoria(p.nombre, p.sku);
    return {
      ...p,
      categoria,
      imagen
    };
  });

  // Extraer las categorías únicas existentes para filtrar dinámicamente
  const categoriasUnicas = ['Todos', ...new Set(productosEnriquecidos.map(p => p.categoria))];

  // Filtrado final basado en Búsqueda y Pestaña de Categoría
  const productosFiltrados = productosEnriquecidos.filter(p => {
    const coincideBusqueda = p.nombre.toLowerCase().includes(busqueda.toLowerCase()) || 
                             p.sku.toLowerCase().includes(busqueda.toLowerCase());
    const coincideCategoria = catSeleccionada === 'Todos' || p.categoria === catSeleccionada;
    return coincideBusqueda && coincideCategoria;
  });

  return (
    <div className="space-y-6">
      {/* Cabecera */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center">
            <Grid className="w-6 h-6 mr-2 text-blue-600" />
            Catálogo Comercial de Productos
          </h1>
          <p className="text-sm text-slate-500">
            Catálogo maestro de datos conectado a Supabase para el reconocimiento visual de Gemini AI
          </p>
        </div>
        <button 
          onClick={abrirCrear}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg flex items-center transition-all font-medium shadow-sm hover:shadow shrink-0 w-fit"
        >
          <Plus className="w-4 h-4 mr-2" />
          Agregar Producto
        </button>
      </div>

      {/* Panel de Controles: Búsqueda y Categorías */}
      <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm space-y-4">
        <div className="relative max-w-md">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-slate-400" />
          </div>
          <input
            type="text"
            className="pl-10 w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 focus:outline-none transition-all text-sm"
            placeholder="Buscar en el catálogo por nombre o SKU..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>

        {/* Filtros de Categoría */}
        <div className="flex flex-wrap gap-2 pt-1 border-t border-slate-50">
          {categoriasUnicas.map(cat => (
            <button
              key={cat}
              onClick={() => setCatSeleccionada(cat)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                catSeleccionada === cat 
                  ? 'bg-blue-600 text-white shadow-sm' 
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Grid de Productos */}
      {cargando ? (
        <div className="p-12 text-center text-slate-500 bg-white rounded-xl border border-slate-100 shadow-sm flex flex-col items-center justify-center space-y-3">
          <RefreshCw className="w-8 h-8 text-blue-500 animate-spin" />
          <span>Cargando catálogo maestro...</span>
        </div>
      ) : productosFiltrados.length === 0 ? (
        <div className="p-12 text-center text-slate-400 bg-slate-50 rounded-xl border border-slate-200 border-dashed">
          <ShoppingBag className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="font-semibold text-slate-500">No se encontraron productos en el catálogo</p>
          <p className="text-xs mt-1">Pruebe ajustando los filtros de categorías o cambiando la búsqueda.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {productosFiltrados.map((prod) => {
            const esStockBajo = prod.stock_actual <= prod.stock_minimo;
            return (
              <div 
                key={prod.id} 
                className="bg-white rounded-2xl border border-slate-150 shadow-sm overflow-hidden hover:shadow-md transition-all duration-300 flex flex-col group"
              >
                {/* Contenedor de Imagen de Producto */}
                <div className="w-full aspect-video bg-slate-50 relative border-b border-slate-100 overflow-hidden flex items-center justify-center">
                  <img 
                    src={prod.imagen} 
                    alt={prod.nombre} 
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  
                  {/* Category Pill */}
                  <span className="absolute top-3 left-3 bg-slate-900/75 backdrop-blur-sm text-white text-[9px] font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                    {prod.categoria}
                  </span>

                  {/* Stock Alert Badge */}
                  {esStockBajo && prod.activo && (
                    <span className="absolute top-3 right-3 bg-red-100 text-red-700 border border-red-200 text-[9px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider animate-pulse flex items-center">
                      <AlertCircle className="w-3 h-3 mr-1" />
                      Stock Crítico
                    </span>
                  )}
                </div>

                {/* Info del Producto */}
                <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-slate-400 font-mono tracking-wider block uppercase">{prod.sku}</span>
                    <h3 className="font-bold text-slate-800 text-sm line-clamp-2 leading-tight min-h-[2.5rem]">
                      {prod.nombre}
                    </h3>
                  </div>

                  <div className="space-y-3">
                    <div className="flex justify-between items-end border-t border-slate-50 pt-3">
                      <div>
                        <p className="text-[9px] text-slate-400 uppercase font-bold tracking-wide">Precio Unitario</p>
                        <p className="text-base font-black text-blue-600 flex items-center">
                          <DollarSign className="w-4 h-4 -mr-0.5" />
                          {Math.round(prod.precio_unitario).toLocaleString('es-CO')}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[9px] text-slate-400 uppercase font-bold tracking-wide">Estado</p>
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wide inline-flex items-center ${
                          prod.activo 
                            ? 'bg-green-50 text-green-700 border border-green-200' 
                            : 'bg-red-50 text-red-700 border border-red-200'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full mr-1 ${prod.activo ? 'bg-green-500' : 'bg-red-500'}`}></span>
                          {prod.activo ? 'Activo' : 'Inactivo'}
                        </span>
                      </div>
                    </div>

                    {/* Acciones Rápidas */}
                    <div className="flex gap-2 pt-2 border-t border-slate-50">
                      <button
                        onClick={() => navigate('/inventario', { state: { buscarSku: prod.sku } })}
                        className="flex-1 bg-slate-50 hover:bg-blue-50 hover:text-blue-700 text-slate-600 border border-slate-200 hover:border-blue-200 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center space-x-1"
                        title="Ver y ajustar niveles de stock físico"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Ver Stock</span>
                      </button>
                      <button
                        onClick={() => abrirEditar(prod)}
                        className="bg-slate-50 hover:bg-slate-100 text-slate-500 border border-slate-200 p-1.5 rounded-lg transition-all"
                        title="Editar especificaciones de catálogo"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleEliminar(prod)}
                        className="bg-slate-50 hover:bg-red-50 text-slate-400 hover:text-red-600 border border-slate-200 hover:border-red-200 p-1.5 rounded-lg transition-all"
                        title="Eliminar producto"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal de Crear / Editar Producto */}
      {mostrarForm && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-100 max-w-lg w-full overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Header del Modal */}
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="font-bold text-slate-800 text-base">
                {editandoProd ? 'Editar Especificaciones de Catálogo' : 'Añadir Producto al Catálogo Maestro'}
              </h3>
              <button 
                onClick={() => setMostrarForm(false)} 
                className="text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Formulario */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1">Nombre Comercial</label>
                <input 
                  type="text" 
                  name="nombre" 
                  required 
                  value={formData.nombre}
                  onChange={handleInputChange}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm font-semibold"
                  placeholder="Ej. Papas Margarita Pollo 100g"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1">SKU (Identificador Único)</label>
                  <div className="flex gap-2">
                    <input 
                      type="text" 
                      name="sku" 
                      required 
                      value={formData.sku}
                      onChange={handleInputChange}
                      className="flex-1 p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-mono text-xs uppercase font-bold"
                      placeholder="Ej. SNA-PM-100"
                    />
                    <button
                      type="button"
                      onClick={handleAutogenerarSku}
                      className="px-3 bg-blue-50 hover:bg-blue-100 text-blue-600 border border-blue-200 rounded-lg text-[10px] font-black uppercase transition-all shrink-0"
                    >
                      Autogenerar
                    </button>
                  </div>
                  {skuError && (
                    <p className="text-[10px] text-red-500 mt-1 font-bold">{skuError}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1">Precio Unitario ($)</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 font-bold text-sm">$</span>
                    <input 
                      type="number" 
                      name="precio_unitario" 
                      step="0.01" 
                      required 
                      value={formData.precio_unitario}
                      onChange={handleInputChange}
                      className="w-full p-2.5 pl-7 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm font-bold text-slate-800"
                      placeholder="0.00"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1">Impuesto IVA</label>
                  <select 
                    name="iva" 
                    value={formData.iva}
                    onChange={handleInputChange}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm font-semibold"
                  >
                    <option value={0.19}>19% (Tarifa General)</option>
                    <option value={0.05}>5% (Tarifa Diferencial)</option>
                    <option value={0.00}>0% (Exento)</option>
                  </select>
                </div>

                <div className="flex flex-col justify-end">
                  <div className="flex items-center space-x-2 pb-2 select-none">
                    <input 
                      type="checkbox" 
                      id="activo" 
                      name="activo" 
                      checked={formData.activo}
                      onChange={handleInputChange}
                      className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500 cursor-pointer"
                    />
                    <label htmlFor="activo" className="text-xs font-bold text-slate-700 cursor-pointer">
                      Habilitado para la Venta
                    </label>
                  </div>
                </div>
              </div>

              {/* Botones de Acción */}
              <div className="flex justify-end pt-4 border-t border-slate-100 mt-6">
                <button 
                  type="button" 
                  onClick={() => setMostrarForm(false)} 
                  className="px-4 py-2 text-slate-600 font-semibold hover:bg-slate-100 rounded-lg mr-2 text-xs"
                >
                  Cancelar
                </button>
                <button 
                  type="submit" 
                  disabled={!!skuError}
                  className={`px-4 py-2 text-white font-semibold rounded-lg text-xs transition-all flex items-center space-x-1 ${
                    skuError ? 'bg-slate-300 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{editandoProd ? 'Guardar Cambios' : 'Crear Producto'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Catalogo;
