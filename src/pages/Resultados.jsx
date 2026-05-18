import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Image as ImageIcon, Tag, User, AlertCircle, Receipt, ArrowRight, Edit, Save, RefreshCw, CheckCircle2, X } from 'lucide-react';
import { obtenerSesionesIA, eliminarSesion, actualizarProductosSesion, reprocesarProductoDeSesion } from '../services/servicioResultados';

const Resultados = () => {
  const navigate = useNavigate();
  const [sesiones, setSesiones] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [sessionAdvertencia, setSessionAdvertencia] = useState(null);
  const [reprocesarInfo, setReprocesarInfo] = useState(null);
  const [toast, setToast] = useState(null);
  const [imagenCompletaUrl, setImagenCompletaUrl] = useState(null);

  // Estados para corrección manual (Confianza Media)
  const [editandoSesionId, setEditandoSesionId] = useState(null);
  const [productosEditados, setProductosEditados] = useState([]);

  // Helper para mostrar Toasts premium auto-descartables
  const mostrarNotificacion = (mensaje, tipo = 'success') => {
    setToast({ mensaje, tipo });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  const cargarDatos = async () => {
    setCargando(true);
    try {
      const res = await obtenerSesionesIA();
      setSesiones(res.data || []);
    } catch (error) {
      console.error("Error al cargar sesiones", error);
      mostrarNotificacion("Error al obtener las sesiones de reconocimiento.", "error");
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  const actualizarCampoProducto = (idx, campo, valor) => {
    const nuevos = [...productosEditados];
    nuevos[idx][campo] = valor;

    // Recalcular el subtotal de la fila si cambia la cantidad o el precio unitario
    if (campo === 'cantidad' || campo === 'precio_unitario') {
      const cant = parseInt(nuevos[idx].cantidad) || 0;
      const precio = parseFloat(nuevos[idx].precio_unitario) || 0;
      nuevos[idx].subtotal = cant * precio;
    }
    setProductosEditados(nuevos);
  };

  const guardarEdicion = async (sesionId) => {
    try {
      setCargando(true);
      await actualizarProductosSesion(sesionId, productosEditados);
      setEditandoSesionId(null);
      setProductosEditados([]);
      mostrarNotificacion("¡Cambios guardados con éxito! Los productos han sido elevados a confianza Alta.");
      await cargarDatos();
    } catch (error) {
      console.error("Error al guardar la corrección del catálogo:", error);
      mostrarNotificacion("Error al guardar las correcciones de la sesión.", "error");
    } finally {
      setCargando(false);
    }
  };

  const solicitarReprocesar = (sesionId, producto) => {
    setReprocesarInfo({ sesionId, producto });
  };

  const confirmarReprocesar = async () => {
    if (!reprocesarInfo) return;
    const { sesionId, producto } = reprocesarInfo;
    try {
      setCargando(true);
      await reprocesarProductoDeSesion(sesionId, producto.producto_id);
      setReprocesarInfo(null);
      mostrarNotificacion(`El producto "${producto.nombre_detectado}" ha sido enviado a reprocesamiento.`);
      await cargarDatos();
    } catch (error) {
      console.error("Error al reprocesar producto:", error);
      mostrarNotificacion("Ocurrió un error al intentar reprocesar el elemento.", "error");
    } finally {
      setCargando(false);
    }
  };

  // Helper para identificar si un string es una URL (para campos que combinan ID y URL)
  const esUrl = (str) => {
    if (typeof str !== 'string') return false;
    return str.startsWith('http://') || str.startsWith('https://') || str.includes('/storage/v1/');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 relative">
      {/* Toast Notificación */}
      {toast && (
        <div className="fixed top-5 right-5 z-50 animate-in fade-in slide-in-from-top-5 duration-300">
          <div className={`px-4 py-3 rounded-xl shadow-lg flex items-center space-x-2.5 border text-sm font-semibold bg-white ${toast.tipo === 'success'
              ? 'text-emerald-800 border-emerald-200 bg-emerald-50/90 backdrop-blur'
              : 'text-red-800 border-red-200 bg-red-50/90 backdrop-blur'
            }`}>
            {toast.tipo === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
            )}
            <span>{toast.mensaje}</span>
          </div>
        </div>
      )}

      <div>
        <h1 className="text-2xl font-black text-slate-800 tracking-tight">Sesiones de Reconocimiento IA</h1>
        <p className="text-sm text-slate-500 mt-1">Historial de imágenes procesadas por Gemini y productos detectados</p>
      </div>

      {cargando && sesiones.length === 0 ? (
        <div className="bg-white p-16 text-center rounded-2xl border border-slate-100 shadow-sm text-slate-500 flex flex-col justify-center items-center space-y-4">
          <RefreshCw className="w-10 h-10 text-blue-500 animate-spin" />
          <span className="font-medium text-sm">Cargando sesiones IA y sincronizando base de datos...</span>
        </div>
      ) : sesiones.length === 0 ? (
        <div className="bg-white p-16 text-center rounded-2xl border border-slate-100 shadow-sm text-slate-500 flex flex-col justify-center items-center space-y-3">
          <AlertCircle className="w-12 h-12 text-slate-350" />
          <span className="font-bold text-base text-slate-700">Sin sesiones de reconocimiento</span>
          <p className="text-xs text-slate-400 max-w-sm">No se registran datos procesados de góndola en Supabase o en el entorno simulado.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8">
          {sesiones.map((sesion, index) => {
            // Leer el identificador de sesión y la URL de la imagen
            const valorId = sesion.sesion_id || sesion.session_id || "";
            const urlImagen = esUrl(valorId) ? valorId : (sesion.url_imagen || null);

            // Si el ID es una URL de imagen, mostramos un identificador numérico limpio
            const idSesionMostrar = esUrl(valorId)
              ? `Sesión #${index + 1}`
              : (valorId ? `#${valorId.substring(0, 8)}...` : `Sesión #${index + 1}`);

            const productos = sesion.productos || [];
            const factura = sesion.factura || {};

            // Leer el timestamp del campo 'createat' de Supabase (con fallbacks)
            const fechaVal = sesion.createat || sesion.created_at;
            const fecha = fechaVal ? new Date(fechaVal).toLocaleString() : new Date().toLocaleString();

            const usuario = sesion.nombre_usuario || "Sistema Móvil";

            return (
              <div key={index} className="bg-white rounded-2xl shadow-sm border border-slate-150 overflow-hidden flex flex-col lg:flex-row hover:shadow-md transition-shadow duration-300">

                {/* Panel de Imagen Procesada */}
                <div className="lg:w-1/3 bg-slate-50 p-6 flex flex-col justify-between border-r border-slate-100">
                  <div>
                    <span className="text-xs font-extrabold uppercase tracking-wider text-blue-600 block mb-3 font-mono">
                      {idSesionMostrar}
                    </span>
                    <div
                      onClick={() => urlImagen && setImagenCompletaUrl(urlImagen)}
                      className={`w-full aspect-video rounded-xl overflow-hidden relative group border border-slate-200 shadow-sm bg-slate-200 ${urlImagen ? 'cursor-zoom-in' : ''}`}
                    >
                      {urlImagen ? (
                        <img src={urlImagen} alt="Góndola" className="w-full h-full object-cover transition-transform duration-350 group-hover:scale-105" />
                      ) : (
                        <div className="w-full h-full flex flex-col justify-center items-center text-slate-400 bg-slate-100">
                          <ImageIcon className="w-8 h-8 mb-1" />
                          <span className="text-xs">Sin captura visual</span>
                        </div>
                      )}
                      {urlImagen && (
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white cursor-pointer">
                          <ImageIcon className="w-8 h-8 mb-1" />
                          <span className="text-xs font-bold">Ver Captura Completa</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mt-6 space-y-3 bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
                    <div className="flex items-center text-xs text-slate-500">
                      <Calendar className="w-3.5 h-3.5 mr-2 text-slate-400" />
                      <span>{fecha}</span>
                    </div>
                    <div className="flex items-center text-xs text-slate-600">
                      <User className="w-3.5 h-3.5 mr-2 text-slate-400" />
                      <span className="font-semibold">{usuario}</span>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-50">
                      <span className="text-xs font-medium text-slate-500">Estado</span>
                      <span className="px-2.5 py-0.5 bg-green-150 text-green-700 text-[10px] font-black rounded-full uppercase tracking-wide">
                        {sesion.estado}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Panel de Productos Detectados */}
                <div className="lg:w-2/3 p-6 flex flex-col justify-between">
                  <div>
                    <h3 className="text-lg font-black text-slate-800 mb-4 flex items-center">
                      <Tag className="w-5 h-5 mr-2 text-blue-500" />
                      Productos Detectados (Gemini IA)
                    </h3>
                    
                    <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto shadow-xs">
                      <table className="w-full min-w-[600px] text-sm text-left border-collapse">
                        <thead className="bg-slate-50 text-slate-650 border-b border-slate-200">
                          <tr>
                            <th className="py-3 px-4 font-bold text-xs uppercase">Producto</th>
                            <th className="py-3 px-4 font-bold text-center text-xs uppercase">Confianza</th>
                            <th className="py-3 px-4 font-bold text-center text-xs uppercase">Cantidad</th>
                            <th className="py-3 px-4 font-bold text-right text-xs uppercase">Precio Unit.</th>
                            <th className="py-3 px-4 font-bold text-right text-xs uppercase">Subtotal</th>
                            {!sesion.ya_facturada && (
                              <th className="py-3 px-4 font-bold text-center text-xs uppercase">Acción</th>
                            )}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-150">
                          {(() => {
                            const esEditandoEstaSesion = editandoSesionId === valorId;
                            const listaProductosAMapear = esEditandoEstaSesion ? productosEditados : productos;

                            return listaProductosAMapear.map((prod, idx) => {
                              if (esEditandoEstaSesion) {
                                return (
                                  <tr key={prod.producto_id || idx} className="hover:bg-slate-50 transition-colors">
                                    <td className="py-2.5 px-4">
                                      <input
                                        type="text"
                                        value={prod.nombre_detectado}
                                        onChange={(e) => actualizarCampoProducto(idx, 'nombre_detectado', e.target.value)}
                                        className="w-full px-2.5 py-1.5 bg-white border border-slate-250 rounded-lg text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all shadow-sm"
                                        placeholder="Nombre del producto"
                                      />
                                      {prod.advertencia && (
                                        <div className="text-[10px] text-amber-600 flex items-center mt-1 font-semibold">
                                          <AlertCircle className="w-3 h-3 mr-1" />
                                          {prod.advertencia}
                                        </div>
                                      )}
                                    </td>
                                    <td className="py-2.5 px-4 text-center">
                                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-100">
                                        Editando
                                      </span>
                                    </td>
                                    <td className="py-2.5 px-4 text-center">
                                      <input
                                        type="number"
                                        min="1"
                                        value={prod.cantidad}
                                        onChange={(e) => actualizarCampoProducto(idx, 'cantidad', parseInt(e.target.value) || 1)}
                                        className="w-16 px-2 py-1.5 text-center bg-white border border-slate-250 rounded-lg text-xs font-black text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all shadow-sm"
                                      />
                                    </td>
                                    <td className="py-2.5 px-4 text-right">
                                      <div className="relative inline-block w-28">
                                        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">$</span>
                                        <input
                                          type="number"
                                          min="0"
                                          value={prod.precio_unitario}
                                          onChange={(e) => actualizarCampoProducto(idx, 'precio_unitario', parseFloat(e.target.value) || 0)}
                                          className="w-full pl-6 pr-2.5 py-1.5 text-right bg-white border border-slate-250 rounded-lg text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all shadow-sm"
                                        />
                                      </div>
                                    </td>
                                    <td className="py-2.5 px-4 text-right font-extrabold text-slate-800">
                                      ${(prod.cantidad * prod.precio_unitario).toLocaleString()}
                                    </td>
                                    {!sesion.ya_facturada && (
                                      <td className="py-2.5 px-4 text-center">
                                        <span className="text-slate-400 text-xs">-</span>
                                      </td>
                                    )}
                                  </tr>
                                );
                              } else {
                                const esBaja = prod.confianza === 'baja';
                                return (
                                  <tr
                                    key={prod.producto_id || idx}
                                    className={`transition-colors ${esBaja
                                        ? 'bg-red-50/30 hover:bg-red-50/50'
                                        : 'hover:bg-slate-50'
                                      }`}
                                  >
                                    <td className="py-3 px-4">
                                      <div className="font-semibold text-slate-800">{prod.nombre_detectado}</div>
                                      {prod.advertencia && (
                                        <div className={`text-[10px] flex items-center mt-0.5 font-semibold ${esBaja ? 'text-red-650' : 'text-amber-600'
                                          }`}>
                                          <AlertCircle className="w-3.5 h-3.5 mr-1 shrink-0" />
                                          {prod.advertencia}
                                        </div>
                                      )}
                                    </td>
                                    <td className="py-3 px-4 text-center">
                                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${prod.confianza === 'alta' ? 'bg-green-50 text-green-700 border border-green-100' :
                                          prod.confianza === 'media' ? 'bg-amber-50 text-amber-700 border border-amber-100' :
                                            'bg-red-50 text-red-750 border border-red-150 animate-pulse'
                                        }`}>
                                        {prod.confianza}
                                      </span>
                                    </td>
                                    <td className="py-3 px-4 text-center">
                                      <span className="inline-block bg-slate-100 text-slate-800 px-2.5 py-0.5 rounded text-xs font-bold">
                                        {prod.cantidad}
                                      </span>
                                    </td>
                                    <td className="py-3 px-4 text-right text-slate-650">${prod.precio_unitario.toLocaleString()}</td>
                                    <td className="py-3 px-4 text-right font-extrabold text-slate-800">${prod.subtotal.toLocaleString()}</td>
                                    {!sesion.ya_facturada && (
                                      <td className="py-3 px-4 text-center">
                                        {esBaja ? (
                                          <button
                                            onClick={() => solicitarReprocesar(valorId, prod)}
                                            className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white rounded-lg text-[10px] font-bold flex items-center justify-center space-x-1 mx-auto transition-all shadow-sm hover:shadow border border-red-700 active:scale-95"
                                            title="Re-enviar este elemento para procesamiento de IA"
                                          >
                                            <RefreshCw className="w-3 h-3" />
                                            <span>Reprocesar</span>
                                          </button>
                                        ) : (
                                          <span className="text-slate-400 text-xs">-</span>
                                        )}
                                      </td>
                                    )}
                                  </tr>
                                );
                              }
                            });
                          })()}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Alertas Contextuales */}
                  {!sesion.ya_facturada && (
                    <>
                      {productos.some(p => p.confianza === 'baja') ? (
                        <div className="mt-4 p-4 bg-red-50 border border-red-100 rounded-xl text-xs text-red-700 flex items-start space-x-2">
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-500 animate-pulse" />
                          <div>
                            <span className="font-bold uppercase tracking-wide">Acción Requerida (Confianza Baja):</span> Se han detectado productos con nivel de confianza <span className="font-bold">Bajo</span> (imagen borrosa, torcida o incompleta). Por favor, reprocese los productos correspondientes utilizando el botón **Reprocesar** para reenviar únicamente dichos elementos.
                          </div>
                        </div>
                      ) : productos.some(p => p.confianza === 'media') ? (
                        <div className="mt-4 p-4 bg-amber-50 border border-amber-100 rounded-xl text-xs text-amber-700 flex items-start space-x-2">
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500 animate-pulse" />
                          <div>
                            <span className="font-bold uppercase tracking-wide">Revisión Recomendada (Confianza Media):</span> Existen productos con nivel de confianza <span className="font-bold">Media</span>. Se recomienda hacer clic en **Revisar** para corregir manualmente cualquier inconsistencia antes de facturar.
                          </div>
                        </div>
                      ) : (
                        <div className="mt-4 p-4 bg-green-50 border border-green-100 rounded-xl text-xs text-green-700 flex items-start space-x-2">
                          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-green-500" />
                          <div>
                            <span className="font-bold uppercase tracking-wide">Verificación Completa:</span> Todos los productos están validados con confianza <span className="font-bold">Alta</span>. El registro está listo para continuar.
                          </div>
                        </div>
                      )}
                    </>
                  )}

                  {/* Resumen Financiero y Acciones */}
                  {(() => {
                    const esEditandoEstaSesion = editandoSesionId === valorId;
                    const subtotalCalculado = esEditandoEstaSesion
                      ? productosEditados.reduce((acc, p) => acc + (p.cantidad * p.precio_unitario), 0)
                      : (factura.subtotal || 0);

                    const ivaCalculado = esEditandoEstaSesion
                      ? productosEditados.reduce((acc, p) => acc + (p.cantidad * p.precio_unitario * (p.iva || 0.19)), 0)
                      : (factura.iva_total || 0);

                    const totalCalculado = esEditandoEstaSesion
                      ? subtotalCalculado + ivaCalculado
                      : (factura.total || 0);

                    return factura && (
                      <div className="mt-6 space-y-4">
                        {/* Fila de Totales */}
                        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/60 grid grid-cols-3 gap-4 text-center sm:text-left shadow-xs">
                          <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">Subtotal Neto</p>
                            <p className="text-sm font-extrabold text-slate-700">${subtotalCalculado.toLocaleString()}</p>
                          </div>
                          <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">Total IVA (19%)</p>
                            <p className="text-sm font-extrabold text-slate-700">${ivaCalculado.toLocaleString()}</p>
                          </div>
                          <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-blue-500 mb-0.5">Total Estimado</p>
                            <p className="text-base font-black text-blue-600">${totalCalculado.toLocaleString()}</p>
                          </div>
                        </div>

                        {/* Barra de Acciones Spaced y Hermosa */}
                        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-150 w-full">
                          {/* Insignias de Estado a la Izquierda */}
                          <div className="flex items-center gap-2 self-start sm:self-center">
                            {sesion.ya_facturada ? (
                              <span className="px-3 py-1.5 bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-black rounded-lg flex items-center space-x-1.5 uppercase tracking-wide">
                                <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></span>
                                <span>Facturada</span>
                              </span>
                            ) : esEditandoEstaSesion ? (
                              <span className="px-3 py-1.5 bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-black rounded-lg flex items-center space-x-1.5 uppercase tracking-wide">
                                <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></span>
                                <span>Edición Habilitada</span>
                              </span>
                            ) : productos.some(p => p.confianza === 'baja') ? (
                              <span className="px-3 py-1.5 bg-red-50 text-red-700 border border-red-200 text-[10px] font-black rounded-lg flex items-center space-x-1.5 uppercase tracking-wide">
                                <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></span>
                                <span>Requiere Reprocesamiento</span>
                              </span>
                            ) : productos.some(p => p.confianza === 'media') ? (
                              <span className="px-3 py-1.5 bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-black rounded-lg flex items-center space-x-1.5 uppercase tracking-wide">
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                                <span>Revisión Necesaria</span>
                              </span>
                            ) : (
                              <span className="px-3 py-1.5 bg-green-50 text-green-700 border border-green-200 text-[10px] font-black rounded-lg flex items-center space-x-1.5 uppercase tracking-wide">
                                <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
                                <span>Detección Confiable</span>
                              </span>
                            )}
                          </div>

                          {/* Botones de Acción a la Derecha */}
                          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
                            {sesion.ya_facturada ? (
                              <button
                                onClick={() => navigate('/facturas', { state: { facturaId: sesion.factura.id } })}
                                className="w-full sm:w-auto px-4 py-2.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-xs font-bold flex items-center justify-center space-x-2 transition-all shadow-sm hover:shadow active:scale-95"
                              >
                                <Receipt className="w-4 h-4" />
                                <span>Ver Factura</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            ) : esEditandoEstaSesion ? (
                              <div className="flex items-center gap-3 w-full sm:w-auto">
                                <button
                                  onClick={() => {
                                    setEditandoSesionId(null);
                                    setProductosEditados([]);
                                  }}
                                  className="flex-1 sm:flex-none px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-lg text-xs font-bold transition-all shadow-sm active:scale-95"
                                >
                                  Cancelar
                                </button>
                                <button
                                  onClick={() => guardarEdicion(valorId)}
                                  className="flex-1 sm:flex-none px-4 py-2.5 bg-emerald-650 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center justify-center space-x-1.5 transition-all shadow-sm border border-emerald-750 active:scale-95"
                                >
                                  <Save className="w-3.5 h-3.5" />
                                  <span>Guardar y Confirmar</span>
                                </button>
                              </div>
                            ) : productos.some(p => p.confianza === 'baja') ? (
                              <button
                                disabled
                                className="w-full sm:w-auto px-4 py-2.5 bg-slate-200 text-slate-400 rounded-lg text-xs font-bold flex items-center justify-center space-x-1 cursor-not-allowed border border-slate-350"
                                title="Por favor, reprocese los productos con confianza baja antes de facturar."
                              >
                                <span>Facturación Bloqueada</span>
                                <AlertCircle className="w-3.5 h-3.5 ml-1" />
                              </button>
                            ) : productos.some(p => p.confianza === 'media') ? (
                              <div className="flex items-center gap-3 w-full sm:w-auto">
                                <button
                                  onClick={() => {
                                    setEditandoSesionId(valorId);
                                    setProductosEditados(JSON.parse(JSON.stringify(productos)));
                                  }}
                                  className="flex-1 sm:flex-none px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-lg text-xs font-bold flex items-center justify-center space-x-1.5 transition-all shadow-sm hover:shadow active:scale-95"
                                >
                                  <Edit className="w-3.5 h-3.5 text-blue-500 animate-pulse" />
                                  <span>Revisar</span>
                                </button>
                                <button
                                  onClick={() => setSessionAdvertencia(sesion)}
                                  className="flex-1 sm:flex-none px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-xs font-bold flex items-center justify-center space-x-1.5 transition-all shadow-sm border border-amber-605 active:scale-95"
                                >
                                  <span>Mandar a facturar</span>
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => navigate('/facturas', { state: { sesionId: valorId } })}
                                className="w-full sm:w-auto px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold flex items-center justify-center space-x-1.5 transition-all shadow-sm hover:shadow active:scale-95"
                              >
                                <span>Proceder a Facturar</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal de Advertencia de Confianza Media */}
      {sessionAdvertencia && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-100 max-w-md w-full overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-6 text-center">
              <div className="w-14 h-14 bg-amber-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-amber-100 animate-bounce">
                <AlertCircle className="w-8 h-8 text-amber-500" />
              </div>
              <h3 className="text-lg font-bold text-slate-800 mb-2">Advertencia de Confianza</h3>
              <p className="text-sm text-slate-500 leading-relaxed mb-6">
                El motor visual Gemini detectó algunos productos con nivel de confianza <span className="font-semibold text-amber-600 uppercase">Media</span> en esta sesión.
                <br /><br />
                Por favor, verifica la información de los productos en pantalla antes de proceder a la facturación final o elige la opción de **Revisar** para editarlos manualmente y asegurar la exactitud del cobro.
              </p>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={() => setSessionAdvertencia(null)}
                  className="flex-1 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg text-sm transition-colors border border-slate-200"
                >
                  Cancelar y Revisar
                </button>
                <button
                  onClick={() => {
                    const sId = sessionAdvertencia.sesion_id || sessionAdvertencia.session_id;
                    setSessionAdvertencia(null);
                    navigate('/facturas', { state: { sesionId: sId } });
                  }}
                  className="flex-1 px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white font-semibold rounded-lg text-sm transition-colors flex items-center justify-center space-x-1 border border-amber-600 shadow-sm"
                >
                  <span>Proceder a Facturar</span>
                  <ArrowRight className="w-4 h-4 animate-ping-once" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Reprocesamiento de Producto Individual */}
      {reprocesarInfo && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-100 max-w-md w-full overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-6 text-center">
              <div className="w-14 h-14 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-red-100">
                <RefreshCw className="w-8 h-8 text-red-500 animate-spin" style={{ animationDuration: '4s' }} />
              </div>
              <h3 className="text-lg font-bold text-slate-800 mb-2">¿Confirmar Reprocesamiento?</h3>
              <p className="text-sm text-slate-500 leading-relaxed mb-6">
                ¿Está seguro de que desea enviar a reprocesamiento el producto <span className="font-semibold text-slate-800">"{reprocesarInfo.producto.nombre_detectado}"</span>?
                <br /><br />
                Esta acción eliminará el registro actual con confianza baja de la sesión para permitir una nueva captura limpia y re-detección del elemento.
              </p>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={() => setReprocesarInfo(null)}
                  className="flex-1 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg text-sm transition-colors border border-slate-200"
                >
                  Cancelar
                </button>
                <button
                  onClick={confirmarReprocesar}
                  className="flex-1 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg text-sm transition-colors border border-red-700 shadow-sm"
                >
                  Confirmar y Reprocesar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Lightbox de Imagen Completa */}
      {imagenCompletaUrl && (
        <div
          onClick={() => setImagenCompletaUrl(null)}
          className="fixed inset-0 bg-slate-950/90 backdrop-blur-md z-50 flex items-center justify-center p-4 cursor-zoom-out animate-in fade-in duration-200"
        >
          <button
            onClick={() => setImagenCompletaUrl(null)}
            className="absolute top-5 right-5 text-white/75 hover:text-white bg-white/10 hover:bg-white/20 p-2.5 rounded-full transition-all border border-white/10 active:scale-95 cursor-pointer shadow-lg z-50 flex items-center justify-center"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={imagenCompletaUrl}
            alt="Captura Completa de Góndola"
            className="max-h-[90vh] max-w-[90vw] object-contain rounded-2xl shadow-2xl border border-white/15 animate-in zoom-in-95 duration-250 cursor-default"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
};

export default Resultados;
