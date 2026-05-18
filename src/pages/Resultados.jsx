import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Image as ImageIcon, Tag, User, Receipt, ArrowRight, X, RefreshCw, AlertCircle } from 'lucide-react';
import { obtenerSesionesIA } from '../services/servicioResultados';

const Resultados = () => {
  const navigate = useNavigate();
  const [sesiones, setSesiones] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [imagenCompletaUrl, setImagenCompletaUrl] = useState(null);

  const cargarDatos = async () => {
    setCargando(true);
    try {
      const res = await obtenerSesionesIA();
      setSesiones(res.data || []);
    } catch (error) {
      console.error("Error al cargar sesiones", error);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  const esUrl = (str) => {
    if (typeof str !== 'string') return false;
    return str.startsWith('http://') || str.startsWith('https://') || str.includes('/storage/v1/');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 relative">
      <div>
        <h1 className="text-2xl font-black text-slate-800 tracking-tight">Sesiones de Reconocimiento IA</h1>
        <p className="text-sm text-slate-500 mt-1">Historial crudo de imágenes procesadas y detecciones por el sistema móvil</p>
      </div>

      {cargando && sesiones.length === 0 ? (
        <div className="bg-white p-16 text-center rounded-2xl border border-slate-100 shadow-sm text-slate-500 flex flex-col justify-center items-center space-y-4">
          <RefreshCw className="w-10 h-10 text-blue-500 animate-spin" />
          <span className="font-medium text-sm">Consultando sesiones en la base de datos...</span>
        </div>
      ) : sesiones.length === 0 ? (
        <div className="bg-white p-16 text-center rounded-2xl border border-slate-100 shadow-sm text-slate-500 flex flex-col justify-center items-center space-y-3">
          <AlertCircle className="w-12 h-12 text-slate-350" />
          <span className="font-bold text-base text-slate-700">Sin sesiones de reconocimiento</span>
          <p className="text-xs text-slate-400 max-w-sm">No hay registros visuales crudos disponibles.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8">
          {sesiones.map((sesion, index) => {
            const valorId = sesion.sesion_id || sesion.session_id || "";
            const urlImagen = esUrl(valorId) ? valorId : (sesion.url_imagen || null);
            const idSesionMostrar = esUrl(valorId) ? `Sesión #${index + 1}` : (valorId ? `#${valorId.substring(0, 8)}...` : `Sesión #${index + 1}`);
            const productos = sesion.productos || [];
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
                      <span className="text-xs font-medium text-slate-500">Estado de Detección</span>
                      <span className="px-2.5 py-0.5 bg-slate-100 text-slate-600 text-[10px] font-black rounded-full uppercase tracking-wide">
                        {sesion.estado}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Panel Central de Resultados Crudos */}
                <div className="lg:w-2/3 p-6 flex flex-col h-full bg-white">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-bold text-slate-800 flex items-center">
                      <Tag className="w-4 h-4 mr-2 text-blue-500" />
                      Objetos Detectados ({productos.length})
                    </h3>
                  </div>

                  {productos.length > 0 ? (
                    <div className="space-y-3 flex-1 overflow-y-auto pr-2 max-h-[300px]">
                      {productos.map((prod, pIdx) => {
                        const esConfianzaBaja = prod.confianza === 'baja';
                        const esConfianzaMedia = prod.confianza === 'media';
                        return (
                          <div key={pIdx} className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative overflow-hidden">
                            <div className="flex-1">
                              <p className="font-bold text-slate-800 text-sm leading-tight flex items-center gap-2">
                                {prod.nombre_detectado}
                                <span className={`px-2 py-0.5 text-[9px] font-bold uppercase rounded-full tracking-wider shadow-sm ${
                                  esConfianzaBaja ? 'bg-red-100 text-red-700 border border-red-200' :
                                  esConfianzaMedia ? 'bg-amber-100 text-amber-700 border border-amber-200' :
                                  'bg-emerald-100 text-emerald-700 border border-emerald-200'
                                }`}>
                                  Confianza {prod.confianza}
                                </span>
                              </p>
                              <p className="text-xs text-slate-500 mt-1">Cantidad Detectada: {prod.cantidad}</p>
                              {prod.advertencia && (
                                <p className="text-[10px] font-semibold text-amber-600 flex items-center mt-2">
                                  <AlertCircle className="w-3 h-3 mr-1" />
                                  {prod.advertencia}
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex-1 flex items-center justify-center bg-slate-50/50 rounded-xl border border-slate-100 border-dashed p-8 text-center text-slate-500">
                      <p className="text-sm font-medium">La sesión no registró productos válidos.</p>
                    </div>
                  )}

                  <div className="mt-6 pt-5 border-t border-slate-100 flex justify-end">
                    <button
                      onClick={() => navigate('/facturas', { state: { sesionId: valorId } })}
                      className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center justify-center space-x-2 transition-all shadow-sm hover:shadow active:scale-95"
                    >
                      <Receipt className="w-4 h-4 text-blue-400" />
                      <span>Ver Factura Vinculada</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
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
            alt="Captura Completa"
            className="max-h-[90vh] max-w-[90vw] object-contain rounded-2xl shadow-2xl border border-white/15 animate-in zoom-in-95 duration-250 cursor-default"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
};

export default Resultados;
