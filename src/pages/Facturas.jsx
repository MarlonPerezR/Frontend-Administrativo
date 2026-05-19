import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { obtenerFacturas, actualizarEstadoFactura, actualizarFacturaCompletaBD, finalizarSesion } from '../services/servicioFacturas';
import { descontarStockFactura } from '../services/servicioInventario';
import { 
  Receipt, Search, Calendar, FileText, X, Printer, User, 
  DollarSign, Check, ClipboardList, AlertCircle, 
  Globe, RefreshCw, ArrowRight, Save, ShieldAlert, CreditCard,
  CheckCircle2, Layers, Edit2, Trash2, Plus, Minus
} from 'lucide-react';
import { usarAlerta } from '../context/ContextoAlerta';

const Facturas = () => {
  const { mostrarAlerta } = usarAlerta();
  const location = useLocation();
  
  // Pestaña activa: 'pendientes' o 'historial'
  const [tabActiva, setTabActiva] = useState('pendientes');
  const [facturas, setFacturas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [facturaSeleccionada, setFacturaSeleccionada] = useState(null);

  // Estados de carga e interacción
  const [cargandoAccion, setCargandoAccion] = useState(false);
  const [modoEdicion, setModoEdicion] = useState(false);
  const [borradorFactura, setBorradorFactura] = useState(null);
  const [estadoSeleccionado, setEstadoSeleccionado] = useState('pagada'); // pagada, cancelada

  const cargarDatos = async (autoSeleccionarId = null) => {
    setCargando(true);
    try {
      const res = await obtenerFacturas();
      const listado = res.data || [];
      setFacturas(listado);

      // Auto-seleccionar si se pasa un ID o mantener la selección si aún existe
      if (autoSeleccionarId) {
        const encontrada = listado.find(f => f.id === autoSeleccionarId || f.id.toString() === autoSeleccionarId.toString());
        if (encontrada) setFacturaSeleccionada(encontrada);
      } else if (facturaSeleccionada) {
        const encontrada = listado.find(f => f.id === facturaSeleccionada.id || f.id.toString() === facturaSeleccionada.id.toString());
        if (encontrada) {
          setFacturaSeleccionada(encontrada);
        } else {
          setFacturaSeleccionada(null);
        }
      }
    } catch (error) {
      console.error("Error al cargar facturas", error);
      mostrarAlerta("No se pudieron cargar las facturas de la base de datos.", "error", "Error de Carga");
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  // Manejar redirección externa (por ejemplo, al volver de alguna sección)
  useEffect(() => {
    if ((location.state?.facturaId || location.state?.sesionId) && facturas.length > 0) {
      const encontrada = facturas.find(
        f => (location.state.facturaId && (f.id === location.state.facturaId || f.id.toString() === location.state.facturaId.toString())) ||
             (location.state.sesionId && (f.sesion_id === location.state.sesionId || f.sesion_id?.toString() === location.state.sesionId.toString()))
      );
      if (encontrada) {
        setFacturaSeleccionada(encontrada);
        setTabActiva(encontrada.estado === 'pendiente' ? 'pendientes' : 'historial');
        window.history.replaceState({}, document.title);
      }
    }
  }, [location.state, facturas]);

  // --- INICIO LÓGICA DE EDICIÓN ---
  const iniciarEdicion = () => {
    setModoEdicion(true);
    // Clonamos profundamente la factura seleccionada
    setBorradorFactura(JSON.parse(JSON.stringify(facturaSeleccionada)));
  };

  const cancelarEdicion = () => {
    setModoEdicion(false);
    setBorradorFactura(null);
  };

  const modificarCantidad = (index, delta) => {
    if (!borradorFactura) return;
    const nuevoBorrador = { ...borradorFactura };
    const detalle = nuevoBorrador.detalles[index];
    const nuevaCant = Math.max(1, detalle.cantidad + delta);
    
    detalle.cantidad = nuevaCant;
    detalle.subtotal = nuevaCant * detalle.precio_unitario;
    
    recalcularTotales(nuevoBorrador);
  };

  const eliminarArticulo = (index) => {
    if (!borradorFactura) return;
    const nuevoBorrador = { ...borradorFactura };
    nuevoBorrador.detalles.splice(index, 1);
    
    recalcularTotales(nuevoBorrador);
  };

  const recalcularTotales = (borrador) => {
    const subtotal = borrador.detalles.reduce((acc, d) => acc + (d.subtotal || 0), 0);
    const iva_total = borrador.detalles.reduce((acc, d) => acc + ((d.subtotal || 0) * (d.iva || 0.19)), 0);
    const total = subtotal + iva_total;

    borrador.subtotal = subtotal;
    borrador.iva_total = iva_total;
    borrador.total = total;
    setBorradorFactura(borrador);
  };

  const guardarEdicion = async () => {
    if (!borradorFactura) return;
    setCargandoAccion(true);
    try {
      await actualizarFacturaCompletaBD(borradorFactura);
      mostrarAlerta("Factura actualizada exitosamente en la base de datos.", "success", "Edición Guardada");
      
      // Actualizar localmente para no hacer reload
      setFacturas(prev => prev.map(f => f.id === borradorFactura.id ? borradorFactura : f));
      setFacturaSeleccionada(borradorFactura);
      setModoEdicion(false);
      setBorradorFactura(null);
    } catch (e) {
      console.error(e);
      mostrarAlerta("Hubo un error al actualizar la factura.", "error", "Error de Edición");
    } finally {
      setCargandoAccion(false);
    }
  };
  // --- FIN LÓGICA DE EDICIÓN ---

  // Filtrar facturas según la pestaña activa y la búsqueda
  const facturasFiltradas = facturas.filter(f => {
    const cumpleTab = tabActiva === 'pendientes' 
      ? f.estado === 'pendiente' 
      : f.estado !== 'pendiente';

    const cumpleBusqueda = 
      f.numero_factura.toLowerCase().includes(busqueda.toLowerCase()) ||
      f.estado.toLowerCase().includes(busqueda.toLowerCase()) ||
      (f.sesion_id && f.sesion_id.toLowerCase().includes(busqueda.toLowerCase()));

    return cumpleTab && cumpleBusqueda;
  });

  // Cambiar de pestaña y resetear selección
  const cambiarTab = (tab) => {
    setTabActiva(tab);
    setFacturaSeleccionada(null);
  };

  // Función para imprimir factura en formato ticket comercial de alta fidelidad
  const imprimirFacturaFisica = (factura) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      mostrarAlerta("El navegador bloqueó la ventana de impresión. Habilite las ventanas emergentes.", "warning", "Ventana Bloqueada");
      return;
    }

    const detallesHtml = (factura.detalles || []).map(p => `
      <tr>
        <td style="padding: 8px 4px; border-bottom: 1px dashed #cbd5e1;">${p.nombre}</td>
        <td style="padding: 8px 4px; border-bottom: 1px dashed #cbd5e1; text-align: center; font-weight: bold;">${p.cantidad}</td>
        <td style="padding: 8px 4px; border-bottom: 1px dashed #cbd5e1; text-align: right;">$${Math.round(p.precio_unitario).toLocaleString('es-CO')}</td>
        <td style="padding: 8px 4px; border-bottom: 1px dashed #cbd5e1; text-align: right; font-weight: bold;">$${Math.round(p.subtotal).toLocaleString('es-CO')}</td>
      </tr>
    `).join('');

    printWindow.document.write(`
      <html>
        <head>
          <title>Factura ${factura.numero_factura}</title>
          <style>
            body { font-family: 'Segoe UI', system-ui, sans-serif; padding: 20px; color: #0f172a; line-height: 1.4; background: #fff; max-width: 450px; margin: auto; }
            .ticket { border: 2px solid #94a3b8; padding: 20px; border-radius: 8px; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1); }
            .header { text-align: center; border-bottom: 2px dashed #64748b; padding-bottom: 15px; margin-bottom: 15px; }
            .logo { font-size: 24px; font-weight: 900; color: #2563eb; letter-spacing: -0.05em; margin: 0; }
            .logo span { color: #f59e0b; }
            .title { font-size: 12px; font-weight: 700; text-transform: uppercase; color: #64748b; margin-top: 5px; letter-spacing: 0.05em; }
            .info-block { font-size: 11px; margin-bottom: 15px; }
            .info-row { display: flex; justify-content: space-between; margin-bottom: 4px; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 15px; font-size: 11px; }
            th { text-align: left; border-bottom: 2px solid #475569; padding: 6px 4px; font-weight: bold; color: #475569; text-transform: uppercase; font-size: 10px; }
            .totals { display: flex; flex-direction: column; align-items: flex-end; gap: 6px; font-size: 11px; border-top: 1px solid #e2e8f0; padding-top: 10px; }
            .totals div { display: flex; justify-content: space-between; width: 100%; }
            .totals .total-row { font-size: 15px; font-weight: 900; color: #1e3a8a; border-top: 2px dashed #2563eb; padding-top: 6px; margin-top: 4px; }
            .footer { text-align: center; margin-top: 25px; font-size: 9px; color: #64748b; border-top: 1px dashed #cbd5e1; padding-top: 10px; }
          </style>
        </head>
        <body>
          <div class="ticket">
            <div class="header">
              <h1 class="logo">VENDE<span>YA</span></h1>
              <div class="title">Comprobante Fiscal de Venta</div>
            </div>
            <div class="info-block">
              <div class="info-row"><span><strong>N° Factura:</strong></span> <span>${factura.numero_factura}</span></div>
              <div class="info-row"><span><strong>Fecha Emisión:</strong></span> <span>${new Date(factura.created_at).toLocaleString()}</span></div>
              <div class="info-row"><span><strong>Estado de Pago:</strong></span> <span style="text-transform: uppercase; font-weight: bold; color: #059669;">${factura.estado}</span></div>
              <div class="info-row"><span><strong>Sesión ID:</strong></span> <span style="font-family: monospace; font-size: 10px;">${factura.sesion_id || 'N/A'}</span></div>
            </div>
            <table>
              <thead>
                <tr>
                  <th>Artículo</th>
                  <th style="text-align: center; width: 40px;">Cant</th>
                  <th style="text-align: right; width: 80px;">Unit</th>
                  <th style="text-align: right; width: 90px;">Subtotal</th>
                </tr>
              </thead>
              <tbody>
                ${detallesHtml}
              </tbody>
            </table>
            <div class="totals">
              <div>
                <span>Subtotal Neto:</span>
                <span style="font-weight: 600;">$${Math.round(factura.subtotal).toLocaleString('es-CO')}</span>
              </div>
              <div>
                <span>Impuesto (IVA):</span>
                <span style="font-weight: 600;">$${Math.round(factura.iva_total).toLocaleString('es-CO')}</span>
              </div>
              <div class="total-row">
                <span>TOTAL A PAGAR:</span>
                <span>$${Math.round(factura.total).toLocaleString('es-CO')}</span>
              </div>
            </div>
            <div class="footer">
              ¡Gracias por su compra!<br>
              Documento legal generado administrativamente mediante VendeYa.<br>
              Estación Central de Autoservicio.
            </div>
          </div>
          <script>
            window.onload = function() {
              window.print();
              window.close();
            }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  // Registrar y generar factura cambiando el estado en la BD
  const procesarFacturacion = async () => {
    if (!facturaSeleccionada) return;
    setCargandoAccion(true);

    try {
      const facturaId = facturaSeleccionada.id;

      // Si es pagada, descontar stock de inventario antes de cerrar la factura
      if (estadoSeleccionado === 'pagada') {
        const detalles = facturaSeleccionada.detalles || [];
        if (detalles.length > 0) {
          await descontarStockFactura(detalles);
        }
      }

      const res = await actualizarEstadoFactura(facturaId, estadoSeleccionado);
      const facturaActualizada = res.data || { ...facturaSeleccionada, estado: estadoSeleccionado };

      mostrarAlerta(
        estadoSeleccionado === 'pagada'
          ? `Factura ${facturaActualizada.numero_factura} marcada como pagada e inventario descontado.`
          : `Factura ${facturaActualizada.numero_factura} cancelada. No se descontó inventario.`,
        "success",
        estadoSeleccionado === 'pagada' ? "Factura Pagada" : "Factura Cancelada"
      );

      // Finalizar la sesión asociada independientemente del estado de la factura
      if (facturaSeleccionada.sesion_id) {
        await finalizarSesion(facturaSeleccionada.sesion_id);
      }

      if (estadoSeleccionado === 'pagada') {
        imprimirFacturaFisica(facturaActualizada);
      }

      await cargarDatos(facturaId);
      setTabActiva('historial');
    } catch (error) {
      console.error("Error al procesar facturación", error);
      mostrarAlerta("No se pudo actualizar el estado de la factura.", "error", "Error del Sistema");
    } finally {
      setCargandoAccion(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Encabezado Principal */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight">Consola de Facturación</h1>
          <p className="text-sm text-slate-500 font-sans">Valide transacciones pendientes en base de datos, cambie su estado e imprima comprobantes.</p>
        </div>

        {/* Selector de pestañas elegante */}
        <div className="flex bg-slate-100 p-1.5 rounded-xl border border-slate-200 w-fit shadow-2xs">
          <button
            onClick={() => cambiarTab('pendientes')}
            className={`px-4 py-2.5 text-xs font-bold rounded-lg transition-all flex items-center space-x-2 relative ${
              tabActiva === 'pendientes' ? 'bg-white text-slate-800 shadow-sm border border-slate-200/50' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Facturas Pendientes</span>
            {facturas.filter(f => f.estado === 'pendiente').length > 0 && (
              <span className="ml-1.5 px-2 py-0.5 bg-rose-500 text-white text-[9px] font-black rounded-full">
                {facturas.filter(f => f.estado === 'pendiente').length}
              </span>
            )}
          </button>
          
          <button
            onClick={() => cambiarTab('historial')}
            className={`px-4 py-2.5 text-xs font-bold rounded-lg transition-all flex items-center space-x-2 ${
              tabActiva === 'historial' ? 'bg-white text-slate-800 shadow-sm border border-slate-200/50' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>Historial Emitidas</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Columna Izquierda: Listado de Facturas (2/3) */}
        <div className="lg:col-span-2 space-y-4">
          
          {/* Buscador de Facturas */}
          <div className="bg-white p-4 rounded-xl border border-slate-150 shadow-2xs flex items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-4 w-4 text-slate-400" />
              </div>
              <input
                type="text"
                className="pl-9 w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 focus:outline-none transition-all text-xs font-semibold text-slate-700 font-sans"
                placeholder="Buscar por factura, sesión o estado..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
              />
            </div>
            <button
              onClick={() => cargarDatos()}
              className="p-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-slate-650 hover:text-slate-850 active:scale-95 transition-all"
              title="Refrescar datos de la base de datos"
            >
              <RefreshCw className={`w-4 h-4 ${cargando ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {/* Listado Principal en Card */}
          <div className="bg-white rounded-xl shadow-2xs border border-slate-150 overflow-hidden">
            {cargando && facturas.length === 0 ? (
              <div className="p-16 text-center text-slate-500 flex flex-col justify-center items-center space-y-3">
                <RefreshCw className="w-8 h-8 text-blue-500 animate-spin" />
                <span className="text-xs font-semibold">Consultando facturas en la base de datos...</span>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/70 text-slate-500 text-xs border-b border-slate-150 font-mono">
                      <th className="p-4 font-bold uppercase tracking-wider text-[10px] text-slate-400">N° Factura</th>
                      <th className="p-4 font-bold uppercase tracking-wider text-[10px] text-slate-400">Sesión ID</th>
                      <th className="p-4 font-bold uppercase tracking-wider text-[10px] text-slate-400">Fecha de Carga</th>
                      <th className="p-4 font-bold uppercase tracking-wider text-[10px] text-slate-400 text-right">Importe Total</th>
                      {tabActiva === 'historial' && (
                        <th className="p-4 font-bold uppercase tracking-wider text-[10px] text-slate-400 text-center">Estado</th>
                      )}
                      <th className="p-4 font-bold uppercase tracking-wider text-[10px] text-slate-400 text-right">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs font-sans">
                    {facturasFiltradas.map((factura) => {
                      const esSeleccionada = facturaSeleccionada?.id === factura.id;
                      return (
                        <tr 
                          key={factura.id} 
                          className={`hover:bg-slate-50/70 transition-colors cursor-pointer ${esSeleccionada ? 'bg-blue-50/30 font-medium' : ''}`}
                          onClick={() => setFacturaSeleccionada(factura)}
                        >
                          <td className="p-4 font-mono font-bold text-slate-800">{factura.numero_factura}</td>
                          <td className="p-4 font-mono text-[10px] text-slate-500 max-w-[120px] truncate" title={factura.sesion_id}>
                            {factura.sesion_id ? `#${factura.sesion_id.substring(0, 8)}` : 'N/A'}
                          </td>
                          <td className="p-4 text-slate-500">{new Date(factura.created_at).toLocaleString()}</td>
                          <td className="p-4 font-extrabold text-blue-600 text-right text-[13px]">${Math.round(factura.total).toLocaleString('es-CO')}</td>
                          {tabActiva === 'historial' && (
                            <td className="p-4 text-center">
                              <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wide border ${
                                factura.estado === 'pagada' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' :
                                factura.estado === 'cancelada' ? 'bg-rose-50 text-rose-700 border-rose-100' :
                                'bg-slate-50 text-slate-600 border-slate-200'
                              }`}>
                                {factura.estado}
                              </span>
                            </td>
                          )}
                          <td className="p-4 text-right">
                            <button 
                              className="text-blue-600 hover:text-blue-700 font-bold uppercase tracking-wider text-[10px]"
                              onClick={(e) => { e.stopPropagation(); setFacturaSeleccionada(factura); }}
                            >
                              Ver detalle
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {facturasFiltradas.length === 0 && (
                  <div className="p-16 text-center text-slate-450 font-sans text-xs">
                    {tabActiva === 'pendientes' 
                      ? 'No hay facturas pendientes en la base de datos.' 
                      : 'No hay facturas finalizadas en el registro administrativo.'}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Columna Derecha: Panel de Detalle y Validación (1/3) */}
        <div className="lg:col-span-1">
          {facturaSeleccionada ? (
            <div className="bg-white rounded-xl border border-slate-150 shadow-2xs overflow-hidden sticky top-6">
              
              {/* Header del Panel */}
              <div className="p-4 bg-slate-900 text-white flex justify-between items-center">
                <div className="flex items-center space-x-2">
                  <Receipt className="w-4 h-4 text-blue-400 animate-pulse" />
                  <span className="font-bold text-xs font-mono tracking-wider">{facturaSeleccionada.numero_factura}</span>
                </div>
                <button 
                  onClick={() => setFacturaSeleccionada(null)}
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  <X className="w-4.5 h-4.5" />
                </button>
              </div>

              {/* Contenido del Panel */}
              <div className="p-5 space-y-5 font-sans">
                
                {/* Fechas e Identificación */}
                <div className="space-y-2 border-b border-slate-100 pb-3.5">
                  <div className="flex justify-between text-[11px] text-slate-500">
                    <span>Fecha de Ingreso</span>
                    <span className="font-bold text-slate-700">{new Date(facturaSeleccionada.created_at).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-500">
                    <span>Identificador Sesión</span>
                    <span className="font-mono text-[9px] text-slate-800">#{facturaSeleccionada.sesion_id || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-500">
                    <span>Estado Actual</span>
                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wide ${
                      facturaSeleccionada.estado === 'pendiente' 
                        ? 'bg-rose-50 text-rose-700 border border-rose-100' 
                        : 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                    }`}>
                      {facturaSeleccionada.estado}
                    </span>
                  </div>
                </div>

                {/* Lista de Artículos */}
                <div>
                  <div className="flex justify-between items-center mb-2.5">
                    <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Artículos de la Factura</h4>
                    {facturaSeleccionada.estado === 'pendiente' && !modoEdicion && (
                      <button 
                        onClick={iniciarEdicion}
                        className="text-[9px] font-bold text-blue-600 hover:text-blue-700 uppercase flex items-center bg-blue-50 hover:bg-blue-100 px-2 py-1 rounded transition-colors"
                      >
                        <Edit2 className="w-3 h-3 mr-1" />
                        Modificar Pedido
                      </button>
                    )}
                  </div>
                  
                  <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                    {/* Modo Lectura */}
                    {!modoEdicion && (facturaSeleccionada.detalles || []).map((det) => (
                      <div key={det.id} className="flex justify-between items-start text-xs border-b border-slate-50 pb-2">
                        <div className="max-w-[70%]">
                          <p className="font-semibold text-slate-800 leading-tight">{det.nombre}</p>
                          <p className="text-[9px] text-slate-400 mt-0.5">
                            {det.cantidad} x ${Math.round(det.precio_unitario).toLocaleString('es-CO')} (IVA: {Math.round((det.iva || 0.19) * 100)}%)
                          </p>
                        </div>
                        <span className="font-bold text-slate-800 text-right">${Math.round(det.subtotal).toLocaleString('es-CO')}</span>
                      </div>
                    ))}

                    {/* Modo Edición */}
                    {modoEdicion && (borradorFactura?.detalles || []).map((det, index) => (
                      <div key={det.id || index} className="flex flex-col gap-2 bg-slate-50 p-2 rounded-lg border border-slate-100">
                        <div className="flex justify-between items-start text-xs">
                          <p className="font-semibold text-slate-800 leading-tight">{det.nombre}</p>
                          <button 
                            onClick={() => eliminarArticulo(index)}
                            className="text-red-500 hover:text-red-600 bg-red-50 hover:bg-red-100 p-1 rounded transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        
                        <div className="flex justify-between items-center text-[10px]">
                          <div className="flex items-center space-x-2 bg-white rounded border border-slate-200">
                            <button onClick={() => modificarCantidad(index, -1)} className="px-2 py-1 text-slate-500 hover:bg-slate-100 rounded-l">
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="font-bold w-4 text-center">{det.cantidad}</span>
                            <button onClick={() => modificarCantidad(index, 1)} className="px-2 py-1 text-slate-500 hover:bg-slate-100 rounded-r">
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                          
                          <div className="text-right">
                            <span className="font-bold text-slate-800 text-xs">${Math.round(det.subtotal).toLocaleString('es-CO')}</span>
                          </div>
                        </div>
                      </div>
                    ))}

                    {((!modoEdicion && (facturaSeleccionada.detalles || []).length === 0) || 
                      (modoEdicion && (borradorFactura?.detalles || []).length === 0)) && (
                      <p className="text-[10px] text-slate-400 text-center py-2">Sin detalles de productos registrados.</p>
                    )}
                  </div>
                </div>

                {/* Resumen Financiero */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-150 space-y-2 text-right">
                  <div className="flex justify-between text-[11px] text-slate-500">
                    <span>Subtotal Neto</span>
                    <span className="font-bold text-slate-800">${Math.round(modoEdicion ? borradorFactura.subtotal : facturaSeleccionada.subtotal).toLocaleString('es-CO')}</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-500">
                    <span>Impuestos (IVA)</span>
                    <span className="font-bold text-slate-800">${Math.round(modoEdicion ? borradorFactura.iva_total : facturaSeleccionada.iva_total).toLocaleString('es-CO')}</span>
                  </div>
                  <div className="flex justify-between text-xs pt-2.5 border-t border-slate-200 text-slate-800">
                    <span className="font-bold">Total Factura</span>
                    <span className={`font-black text-base ${modoEdicion ? 'text-emerald-600 animate-pulse' : 'text-blue-650'}`}>
                      ${Math.round(modoEdicion ? borradorFactura.total : facturaSeleccionada.total).toLocaleString('es-CO')}
                    </span>
                  </div>
                </div>

                {/* Panel de Acciones */}
                {modoEdicion ? (
                  <div className="space-y-3 pt-2">
                    <button 
                      onClick={guardarEdicion}
                      disabled={cargandoAccion}
                      className="w-full py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold flex items-center justify-center space-x-2 transition-all shadow-sm active:scale-95 disabled:opacity-70"
                    >
                      {cargandoAccion ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                      <span>{cargandoAccion ? 'Guardando...' : 'Guardar Cambios de Factura'}</span>
                    </button>
                    <button 
                      onClick={cancelarEdicion}
                      disabled={cargandoAccion}
                      className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-bold flex items-center justify-center transition-all disabled:opacity-70"
                    >
                      Cancelar Edición
                    </button>
                  </div>
                ) : facturaSeleccionada.estado === 'pendiente' ? (
                  /* Formulario de Validación y Pago */
                  <div className="space-y-3 pt-2">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center">
                        <CreditCard className="w-3.5 h-3.5 mr-1" />
                        <span>Estado Final de Facturación</span>
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { key: 'pagada', label: 'Pagada' },
                          { key: 'cancelada', label: 'Cancelada' }
                        ].map((item) => (
                          <button
                            key={item.key}
                            onClick={() => setEstadoSeleccionado(item.key)}
                            className={`py-2 px-1 text-center font-bold text-[10px] rounded-lg border transition-all cursor-pointer ${
                              estadoSeleccionado === item.key
                                ? item.key === 'pagada'
                                  ? 'bg-emerald-600 border-emerald-600 text-white shadow-xs'
                                  : 'bg-rose-600 border-rose-600 text-white shadow-xs'
                                : 'bg-slate-50 hover:bg-slate-100 border-slate-250 text-slate-600'
                            }`}
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      onClick={procesarFacturacion}
                      disabled={cargandoAccion}
                      className={`w-full disabled:bg-slate-300 text-white p-3.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-2 shadow-xs active:scale-95 cursor-pointer font-sans mt-2 ${
                        estadoSeleccionado === 'pagada'
                          ? 'bg-emerald-600 hover:bg-emerald-700'
                          : 'bg-rose-600 hover:bg-rose-700'
                      }`}
                    >
                      {cargandoAccion ? (
                        <>
                          <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          <span>Procesando...</span>
                        </>
                      ) : estadoSeleccionado === 'pagada' ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Confirmar Pago e Imprimir</span>
                        </>
                      ) : (
                        <>
                          <X className="w-4 h-4" />
                          <span>Cancelar Factura</span>
                        </>
                      )}
                    </button>
                  </div>
                ) : (
                  /* Botón Reimprimir */
                  <button 
                    onClick={() => imprimirFacturaFisica(facturaSeleccionada)}
                    className="w-full bg-slate-900 hover:bg-slate-800 text-white p-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-2 shadow-xs cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Reimprimir Comprobante</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            /* Sin selección */
            <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-xl p-12 text-center text-slate-400 h-[320px] flex flex-col justify-center items-center">
              <FileText className="w-12 h-12 mb-3 text-slate-350" />
              <p className="font-semibold text-slate-650 font-sans text-xs">Sin selección</p>
              <p className="text-[10px] max-w-[200px] mx-auto mt-1 leading-relaxed text-slate-450">
                Seleccione una factura del listado de la izquierda para ver su desglose, validar los montos y emitir el ticket.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Facturas;
