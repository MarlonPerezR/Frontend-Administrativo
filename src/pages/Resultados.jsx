import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Image as ImageIcon, Tag, User, AlertCircle, Receipt, ArrowRight } from 'lucide-react';
import { obtenerSesionesIA } from '../services/servicioResultados';

const Resultados = () => {
  const navigate = useNavigate();
  const [sesiones, setSesiones] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [sessionAdvertencia, setSessionAdvertencia] = useState(null);

  const cargarDatos = async () => {
    setCargando(true);
    try {
      const res = await obtenerSesionesIA();
      setSesiones(res.data);
    } catch (error) {
      console.error("Error al cargar sesiones", error);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  // Helper para identificar si un string es una URL (para campos que combinan ID y URL)
  const esUrl = (str) => {
    if (typeof str !== 'string') return false;
    return str.startsWith('http://') || str.startsWith('https://') || str.includes('/storage/v1/');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Sesiones de Reconocimiento IA</h1>
        <p className="text-sm text-slate-500">Historial de imágenes procesadas por Gemini y productos detectados</p>
      </div>

      {cargando ? (
        <div className="bg-white p-12 text-center rounded-xl border border-slate-100 shadow-sm text-slate-500">
          Cargando sesiones IA...
        </div>
      ) : sesiones.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-xl border border-slate-100 shadow-sm text-slate-500">
          No se registran sesiones de reconocimiento de IA.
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
              <div key={index} className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden flex flex-col lg:flex-row hover:shadow-md transition-shadow duration-300">
                
                {/* Panel de Imagen Procesada */}
                <div className="lg:w-1/3 bg-slate-50 p-6 flex flex-col justify-between border-r border-slate-100">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-blue-600 block mb-3 font-mono">
                      {idSesionMostrar}
                    </span>
                    <div className="w-full aspect-video rounded-xl overflow-hidden relative group border border-slate-200 shadow-sm bg-slate-200">
                      {urlImagen ? (
                        <img src={urlImagen} alt="Góndola" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex flex-col justify-center items-center text-slate-400 bg-slate-100">
                          <ImageIcon className="w-8 h-8 mb-1" />
                          <span className="text-xs">Sin captura visual</span>
                        </div>
                      )}
                      {urlImagen && (
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white">
                          <ImageIcon className="w-8 h-8 mb-1" />
                          <span className="text-xs">Ver Captura Completa</span>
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
                      <span className="px-2.5 py-0.5 bg-green-100 text-green-700 text-[10px] font-bold rounded-full uppercase tracking-wide">
                        {sesion.estado}
                      </span>
                    </div>
                  </div>
                </div>
                
                {/* Panel de Productos Detectados (sesion_productos) */}
                <div className="lg:w-2/3 p-6 flex flex-col justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center">
                      <Tag className="w-5 h-5 mr-2 text-blue-500" />
                      Productos Detectados (Gemini)
                    </h3>
                    
                    <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
                      <table className="w-full text-sm text-left">
                        <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                          <tr>
                            <th className="py-2.5 px-4 font-semibold text-xs uppercase">Producto</th>
                            <th className="py-2.5 px-4 font-semibold text-center text-xs uppercase">Confianza</th>
                            <th className="py-2.5 px-4 font-semibold text-center text-xs uppercase">Cantidad</th>
                            <th className="py-2.5 px-4 font-semibold text-right text-xs uppercase">Precio Unit.</th>
                            <th className="py-2.5 px-4 font-semibold text-right text-xs uppercase">Subtotal</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {productos.map((prod, idx) => (
                            <tr key={prod.producto_id || idx} className="hover:bg-slate-50 transition-colors">
                              <td className="py-3 px-4">
                                <div className="font-medium text-slate-800">{prod.nombre_detectado}</div>
                                {prod.advertencia && (
                                  <div className="text-[10px] text-amber-600 flex items-center mt-0.5 font-medium">
                                    <AlertCircle className="w-3.5 h-3.5 mr-1" />
                                    {prod.advertencia}
                                  </div>
                                )}
                              </td>
                              <td className="py-3 px-4 text-center">
                                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                  prod.confianza === 'alta' ? 'bg-green-50 text-green-700 border border-green-100' :
                                  prod.confianza === 'media' ? 'bg-amber-50 text-amber-700 border border-amber-100' :
                                  'bg-red-50 text-red-700 border border-red-100'
                                }`}>
                                  {prod.confianza}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-center">
                                <span className="inline-block bg-slate-100 text-slate-800 px-2 py-0.5 rounded text-xs font-bold">
                                  {prod.cantidad}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-right text-slate-600">${prod.precio_unitario.toLocaleString()}</td>
                              <td className="py-3 px-4 text-right font-semibold text-slate-800">${prod.subtotal.toLocaleString()}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Advertencias de Confianza arriba del Resumen Financiero */}
                  {!sesion.ya_facturada && (
                    <>
                      {productos.some(p => p.confianza === 'baja') ? (
                        <div className="mt-4 p-3 bg-red-50 border border-red-100 rounded-xl text-xs text-red-700 flex items-start space-x-2">
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                          <div>
                            <span className="font-bold uppercase tracking-wide">Detección Fallida:</span> No se pudo realizar el cálculo confiable de esta sesión porque Gemini detectó productos con confianza <span className="font-bold">Baja</span> (posiblemente un producto torcido, cortado o no reconocido totalmente). Por favor, corrija la posición de los productos en la góndola/nevera y vuelva a generar la información.
                          </div>
                        </div>
                      ) : productos.some(p => p.confianza === 'media') ? (
                        <div className="mt-4 p-3 bg-amber-50 border border-amber-100 rounded-xl text-xs text-amber-700 flex items-start space-x-2">
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 animate-pulse" />
                          <div>
                            <span className="font-bold uppercase tracking-wide">Verificación Sugerida:</span> Hay productos detectados con nivel de confianza <span className="font-bold">Media</span>. Se recomienda revisar detenidamente los detalles del catálogo antes de proceder a la facturación para evitar discrepancias.
                          </div>
                        </div>
                      ) : (
                        <div className="mt-4 p-3 bg-green-50 border border-green-100 rounded-xl text-xs text-green-700 flex items-start space-x-2">
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                          <div>
                            <span className="font-bold uppercase tracking-wide">Detección Exitosa:</span> Todo está verificado con confianza <span className="font-bold">Alta</span>. La información de Gemini coincide 100% con los patrones del catálogo. Puedes facturar con total seguridad.
                          </div>
                        </div>
                      )}
                    </>
                  )}

                  {/* Resumen Calculado por el Backend y Acciones de Redirección */}
                  {factura && (
                    <div className="mt-6 bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
                      <div className="grid grid-cols-3 gap-4 flex-1 w-full text-right sm:text-left">
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Subtotal Neto</p>
                          <p className="text-sm font-bold text-slate-700">${factura.subtotal?.toLocaleString()}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Total IVA</p>
                          <p className="text-sm font-bold text-slate-700">${factura.iva_total?.toLocaleString()}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-blue-500">Total Estimado</p>
                          <p className="text-base font-extrabold text-blue-600">${factura.total?.toLocaleString()}</p>
                        </div>
                      </div>

                      <div className="shrink-0 w-full sm:w-auto">
                        {sesion.ya_facturada ? (
                          <button
                            onClick={() => navigate('/facturas', { state: { facturaId: sesion.factura.id } })}
                            className="w-full sm:w-auto px-4 py-2.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-xs font-bold flex items-center justify-center space-x-2 transition-all shadow-sm hover:shadow"
                          >
                            <Receipt className="w-4 h-4" />
                            <span>Ver Factura</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <div className="flex items-center justify-end space-x-2">
                            {/* Mostrar badge según confianza general */}
                            {productos.some(p => p.confianza === 'baja') ? (
                              <>
                                <span className="px-3 py-1.5 bg-red-50 text-red-700 border border-red-200 text-[10px] font-bold rounded-lg flex items-center space-x-1.5 uppercase tracking-wide">
                                  <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></span>
                                  <span>Confianza Baja</span>
                                </span>
                                <button
                                  disabled
                                  className="px-4 py-2.5 bg-slate-200 text-slate-400 rounded-lg text-xs font-bold flex items-center justify-center space-x-1 cursor-not-allowed border border-slate-300"
                                  title="La facturación está bloqueada debido a errores críticos de detección de imagen."
                                >
                                  <span>Bloqueado</span>
                                  <AlertCircle className="w-3.5 h-3.5" />
                                </button>
                              </>
                            ) : productos.some(p => p.confianza === 'media') ? (
                              <>
                                <span className="px-3 py-1.5 bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold rounded-lg flex items-center space-x-1.5 uppercase tracking-wide">
                                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                                  <span>Confianza Media</span>
                                </span>
                                <button
                                  onClick={() => setSessionAdvertencia(sesion)}
                                  className="px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-xs font-bold flex items-center justify-center space-x-1 transition-all shadow-sm border border-amber-600"
                                >
                                  <span>Ir a Facturar</span>
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                              </>
                            ) : (
                              <>
                                <span className="px-3 py-1.5 bg-green-50 text-green-700 border border-green-200 text-[10px] font-bold rounded-lg flex items-center space-x-1.5 uppercase tracking-wide">
                                  <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
                                  <span>Confianza Alta</span>
                                </span>
                                <button
                                  onClick={() => navigate('/facturas', { state: { sesionId: valorId } })}
                                  className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold flex items-center justify-center space-x-1 transition-all shadow-sm"
                                >
                                  <span>Ir a Facturar</span>
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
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
              <div className="w-14 h-14 bg-amber-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-amber-100">
                <AlertCircle className="w-8 h-8 text-amber-500" />
              </div>
              <h3 className="text-lg font-bold text-slate-800 mb-2">Advertencia de Confianza</h3>
              <p className="text-sm text-slate-500 leading-relaxed mb-6">
                El motor visual Gemini detectó algunos productos con nivel de confianza <span className="font-semibold text-amber-600 uppercase">Media</span> en esta sesión (por ejemplo, empaques parcialmente tapados u oscuros).
                <br /><br />
                Por favor, verifica la información de los productos en pantalla antes de proceder a la facturación final.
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
                  className="flex-1 px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white font-semibold rounded-lg text-sm transition-colors flex items-center justify-center space-x-1 border border-amber-600"
                >
                  <span>Proceder a Facturar</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Resultados;
