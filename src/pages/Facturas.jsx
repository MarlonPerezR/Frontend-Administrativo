import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { obtenerFacturas, crearFactura } from '../services/servicioFacturas';
import { obtenerSesionesIA } from '../services/servicioResultados';
import { Receipt, Search, Calendar, FileText, X, Printer, User, DollarSign, Check, ClipboardList, AlertCircle, ImageIcon } from 'lucide-react';
import { usarAlerta } from '../context/ContextoAlerta';

const Facturas = () => {
  const { mostrarAlerta } = usarAlerta();
  const location = useLocation();
  const [tabActiva, setTabActiva] = useState('emitidas'); // 'emitidas' o 'pendientes'
  const [facturas, setFacturas] = useState([]);
  const [sesionesPendientes, setSesionesPendientes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  
  const [facturaSeleccionada, setFacturaSeleccionada] = useState(null);
  const [sesionSeleccionada, setSesionSeleccionada] = useState(null);
  const [procesandoFacturaId, setProcesandoFacturaId] = useState(null);

  const cargarDatos = async () => {
    setCargando(true);
    try {
      // Cargar facturas
      const resFacturas = await obtenerFacturas();
      setFacturas(resFacturas.data);

      // Cargar sesiones IA y filtrar las que están pendientes (ya_facturada === false)
      const resSesiones = await obtenerSesionesIA();
      const pendientes = resSesiones.data.filter(s => !s.ya_facturada);
      setSesionesPendientes(pendientes);
    } catch (error) {
      console.error("Error al cargar datos de facturación", error);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  // Auto-seleccionar factura si venimos redireccionados desde Sesiones
  useEffect(() => {
    if (location.state?.facturaId && facturas.length > 0) {
      const encontrada = facturas.find(
        f => f.id === location.state.facturaId || f.id.toString() === location.state.facturaId.toString()
      );
      if (encontrada) {
        setFacturaSeleccionada(encontrada);
        setTabActiva('emitidas');
        // Limpiar el estado de ubicación para que no se quede pegado al recargar
        window.history.replaceState({}, document.title);
      }
    }
  }, [location.state, facturas]);

  // Auto-seleccionar sesión pendiente si venimos de Sesiones con una sesión con advertencia o confirmada
  useEffect(() => {
    if (location.state?.sesionId && sesionesPendientes.length > 0) {
      const encontrada = sesionesPendientes.find(
        s => s.sesion_id === location.state.sesionId || s.sesion_id.toString() === location.state.sesionId.toString()
      );
      if (encontrada) {
        setSesionSeleccionada(encontrada);
        setTabActiva('pendientes');
        window.history.replaceState({}, document.title);
      }
    }
  }, [location.state, sesionesPendientes]);

  const facturasFiltradas = facturas.filter(f => 
    f.numero_factura.toLowerCase().includes(busqueda.toLowerCase()) ||
    f.estado.toLowerCase().includes(busqueda.toLowerCase())
  );

  const sesionesFiltradas = sesionesPendientes.filter(s =>
    s.sesion_id.toLowerCase().includes(busqueda.toLowerCase()) ||
    s.productos.some(p => p.nombre_detectado.toLowerCase().includes(busqueda.toLowerCase()))
  );

  const handleGuardarEImprimir = async (sesion) => {
    setProcesandoFacturaId(sesion.sesion_id);
    try {
      // Generar un número de factura comercial único
      const año = new Date().getFullYear();
      const rand = Math.floor(1000 + Math.random() * 9000);
      const numeroFactura = `FAC-${año}-${rand}`;

      const facturaAPersistir = {
        sesion_id: sesion.sesion_id,
        numero_factura: numeroFactura,
        subtotal: sesion.factura.subtotal,
        iva_total: sesion.factura.iva_total,
        total: sesion.factura.total,
        estado: 'pagada',
        detalles: sesion.productos.map(p => ({
          producto_id: p.producto_id,
          cantidad: p.cantidad,
          precio_unitario: p.precio_unitario,
          iva: p.iva || 0.19,
          subtotal: p.subtotal
        }))
      };

      // Guardar en la base de datos
      const res = await crearFactura(facturaAPersistir);

      // Disparar ventana limpia de impresión del navegador
      const printWindow = window.open('', '_blank');
      if (!printWindow) {
        throw new Error("El bloqueador de ventanas emergentes impidió abrir la factura. Habilítalo en tu navegador.");
      }
      
      const detallesHtml = sesion.productos.map(p => `
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #eee;">${p.nombre_detectado}</td>
          <td style="padding: 8px; border-bottom: 1px solid #eee; text-align: center; font-weight: bold;">${p.cantidad}</td>
          <td style="padding: 8px; border-bottom: 1px solid #eee; text-align: right;">$${p.precio_unitario.toLocaleString()}</td>
          <td style="padding: 8px; border-bottom: 1px solid #eee; text-align: right; font-weight: bold;">$${p.subtotal.toLocaleString()}</td>
        </tr>
      `).join('');

      printWindow.document.write(`
        <html>
          <head>
            <title>Factura ${numeroFactura}</title>
            <style>
              body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; padding: 30px; color: #334155; line-height: 1.5; }
              .invoice-box { max-width: 800px; margin: auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); }
              .header { border-bottom: 2px solid #e2e8f0; padding-bottom: 20px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: center; }
              .logo { font-size: 28px; font-weight: 800; color: #2563eb; letter-spacing: -0.025em; }
              .logo span { color: #f59e0b; }
              .title { font-size: 16px; font-weight: 600; text-transform: uppercase; color: #64748b; text-align: right; }
              .info { margin-bottom: 30px; display: grid; grid-template-columns: 1fr 1fr; gap: 20px; font-size: 13px; }
              .info-block { background: #f8fafc; padding: 15px; border-radius: 6px; border: 1px solid #f1f5f9; }
              .info-block h4 { margin: 0 0 8px 0; color: #475569; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; }
              table { width: 100%; border-collapse: collapse; margin-bottom: 30px; font-size: 13px; }
              th { background-color: #f1f5f9; padding: 10px 8px; text-align: left; border-bottom: 2px solid #cbd5e1; font-weight: 700; color: #475569; text-transform: uppercase; font-size: 11px; }
              .totals { display: flex; flex-direction: column; align-items: flex-end; gap: 8px; font-size: 13px; border-top: 1px solid #e2e8f0; padding-top: 15px; }
              .totals div { display: flex; justify-content: space-between; width: 250px; }
              .totals .total-row { font-size: 18px; font-weight: 800; color: #1e3a8a; border-top: 2px solid #2563eb; padding-top: 8px; margin-top: 5px; }
              .footer { text-align: center; margin-top: 40px; font-size: 11px; color: #94a3b8; border-top: 1px solid #f1f5f9; padding-top: 15px; }
            </style>
          </head>
          <body>
            <div class="invoice-box">
              <div class="header">
                <div class="logo">VENDE<span>YA</span></div>
                <div class="title">Factura Comercial</div>
              </div>
              <div class="info">
                <div class="info-block">
                  <h4>Emisor y Sistema</h4>
                  <strong>VENDE YA Admin System</strong><br>
                  Estación: Principal Administrativa<br>
                  Conexión: Centralizada
                </div>
                <div class="info-block" style="text-align: right;">
                  <h4>Detalle de Emisión</h4>
                  <strong>Número:</strong> ${numeroFactura}<br>
                  <strong>Fecha:</strong> ${new Date().toLocaleString()}<br>
                  <strong>Estado:</strong> PAGADA
                </div>
              </div>
              <table cellpadding="0" cellspacing="0">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th style="text-align: center;">Cantidad</th>
                    <th style="text-align: right;">Precio U.</th>
                    <th style="text-align: right;">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  ${detallesHtml}
                </tbody>
              </table>
              <div class="totals">
                <div>
                  <span>Subtotal Neto:</span>
                  <span style="font-weight: 600;">$${sesion.factura.subtotal.toLocaleString()}</span>
                </div>
                <div>
                  <span>IVA Total (19%):</span>
                  <span style="font-weight: 600;">$${sesion.factura.iva_total.toLocaleString()}</span>
                </div>
                <div class="total-row">
                  <span>Total Pagado:</span>
                  <span>$${sesion.factura.total.toLocaleString()}</span>
                </div>
              </div>
              <div class="footer">
                Gracias por su compra. Documento emitido y guardado de manera automática en el módulo administrativo de VendeYa.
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

      // Limpiar selección de sesión y actualizar datos
      setSesionSeleccionada(null);
      await cargarDatos();

      // Mover a la pestaña de facturas emitidas y auto-seleccionar la nueva factura
      setTabActiva('emitidas');
      if (res && res.data) {
        // Recargar facturas completas primero para tener los detalles
        const actualizadas = await obtenerFacturas();
        setFacturas(actualizadas.data);
        const recienCreada = actualizadas.data.find(f => f.sesion_id === sesion.sesion_id);
        if (recienCreada) setFacturaSeleccionada(recienCreada);
      }
      
      mostrarAlerta(`Factura ${numeroFactura} generada, registrada e impresa con éxito.`, "success", "Factura Emitida");
    } catch (error) {
      console.error("Error al procesar la factura:", error);
      mostrarAlerta(`No se pudo procesar la factura. Detalle: ${error.message || error}`, "error", "Error al procesar");
    } finally {
      setProcesandoFacturaId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Módulo de Facturación</h1>
          <p className="text-sm text-slate-500">Gestione, emita e imprima las facturas generadas a partir del stock reconocido por IA</p>
        </div>

        {/* Selector de pestañas */}
        <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
          <button
            onClick={() => { setTabActiva('emitidas'); setSesionSeleccionada(null); }}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-all flex items-center space-x-2 ${
              tabActiva === 'emitidas' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>Facturas Emitidas</span>
          </button>
          <button
            onClick={() => { setTabActiva('pendientes'); setFacturaSeleccionada(null); }}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-all flex items-center space-x-2 ${
              tabActiva === 'pendientes' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5" />
            <span>Pendientes de Factura</span>
            {sesionesPendientes.length > 0 && (
              <span className="bg-blue-600 text-white text-[10px] px-2 py-0.5 rounded-full font-extrabold animate-pulse">
                {sesionesPendientes.length}
              </span>
            )}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Tabla / Lista de Facturas o Sesiones */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex items-center">
            <div className="relative flex-1 max-w-md">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-5 w-5 text-slate-400" />
              </div>
              <input
                type="text"
                className="pl-10 w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 focus:outline-none transition-all"
                placeholder={tabActiva === 'emitidas' ? "Buscar por número de factura o estado..." : "Buscar por ID de sesión o producto..."}
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
              />
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
            {cargando ? (
              <div className="p-12 text-center text-slate-500">Cargando información...</div>
            ) : tabActiva === 'emitidas' ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500 text-sm border-b border-slate-100">
                      <th className="p-4 font-semibold uppercase tracking-wider text-xs">N° Factura</th>
                      <th className="p-4 font-semibold uppercase tracking-wider text-xs">Fecha</th>
                      <th className="p-4 font-semibold uppercase tracking-wider text-xs">Total</th>
                      <th className="p-4 font-semibold uppercase tracking-wider text-xs">Estado</th>
                      <th className="p-4 font-semibold uppercase tracking-wider text-xs text-right">Detalle</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {facturasFiltradas.map((factura) => {
                      const esSeleccionada = facturaSeleccionada?.id === factura.id;
                      return (
                        <tr 
                          key={factura.id} 
                          className={`hover:bg-slate-50 transition-colors cursor-pointer ${esSeleccionada ? 'bg-blue-50/55' : ''}`}
                          onClick={() => setFacturaSeleccionada(factura)}
                        >
                          <td className="p-4 font-mono font-bold text-slate-800">{factura.numero_factura}</td>
                          <td className="p-4 text-xs text-slate-500">{new Date(factura.created_at).toLocaleString()}</td>
                          <td className="p-4 font-bold text-blue-600">${Math.round(factura.total).toLocaleString('es-CO')}</td>
                          <td className="p-4">
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-green-100 text-green-700">
                              {factura.estado}
                            </span>
                          </td>
                          <td className="p-4 text-right">
                            <button 
                              className="text-blue-600 hover:text-blue-700 text-xs font-semibold"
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
                  <div className="p-12 text-center text-slate-500">No se encontraron facturas emitidas.</div>
                )}
              </div>
            ) : (
              // Vista de Sesiones Pendientes
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500 text-sm border-b border-slate-100">
                      <th className="p-4 font-semibold uppercase tracking-wider text-xs">ID Sesión</th>
                      <th className="p-4 font-semibold uppercase tracking-wider text-xs">Fecha IA</th>
                      <th className="p-4 font-semibold uppercase tracking-wider text-xs">Productos Detectados</th>
                      <th className="p-4 font-semibold uppercase tracking-wider text-xs">Total Estimado</th>
                      <th className="p-4 font-semibold uppercase tracking-wider text-xs text-right">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sesionesFiltradas.map((sesion) => {
                      const esSeleccionada = sesionSeleccionada?.sesion_id === sesion.sesion_id;
                      return (
                        <tr 
                          key={sesion.sesion_id} 
                          className={`hover:bg-slate-50 transition-colors cursor-pointer ${esSeleccionada ? 'bg-blue-50/55' : ''}`}
                          onClick={() => setSesionSeleccionada(sesion)}
                        >
                          <td className="p-4 font-mono font-bold text-slate-800">
                            #{sesion.sesion_id.substring(0, 8)}...
                          </td>
                          <td className="p-4 text-xs text-slate-500">
                            {new Date(sesion.createat || sesion.created_at).toLocaleString()}
                          </td>
                          <td className="p-4 text-xs text-slate-600 font-medium">
                            {sesion.productos.length} productos
                          </td>
                          <td className="p-4 font-bold text-amber-600">
                            ${Math.round(sesion.factura.total).toLocaleString('es-CO')}
                          </td>
                          <td className="p-4 text-right">
                            <button 
                              className="text-blue-600 hover:text-blue-700 text-xs font-semibold"
                              onClick={(e) => { e.stopPropagation(); setSesionSeleccionada(sesion); }}
                            >
                              Facturar
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {sesionesFiltradas.length === 0 && (
                  <div className="p-12 text-center text-slate-500">No hay sesiones pendientes de facturación.</div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Visualizador Derecho (Factura Seleccionada u Hoja de Facturación) */}
        <div className="lg:col-span-1">
          {tabActiva === 'emitidas' ? (
            facturaSeleccionada ? (
              <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden sticky top-6">
                <div className="p-4 bg-slate-900 text-white flex justify-between items-center">
                  <div className="flex items-center space-x-2">
                    <Receipt className="w-5 h-5 text-blue-400" />
                    <span className="font-bold text-sm font-mono">{facturaSeleccionada.numero_factura}</span>
                  </div>
                  <button 
                    onClick={() => setFacturaSeleccionada(null)}
                    className="text-slate-400 hover:text-white transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-6 space-y-6">
                  {/* Metadatos */}
                  <div className="space-y-2 border-b border-slate-100 pb-4">
                    <div className="flex justify-between text-xs text-slate-500">
                      <span>Fecha Emisión</span>
                      <span>{new Date(facturaSeleccionada.created_at).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-xs text-slate-500">
                      <span>Sesión ID</span>
                      <span className="font-mono text-[10px]">#{facturaSeleccionada.sesion_id}</span>
                    </div>
                  </div>

                  {/* Detalle de productos */}
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">Detalle de Productos</h4>
                    <div className="space-y-3 max-h-60 overflow-y-auto">
                      {facturaSeleccionada.detalles?.map((det) => (
                        <div key={det.id} className="flex justify-between items-start text-sm">
                          <div>
                            <p className="font-semibold text-slate-800">{det.nombre}</p>
                            <p className="text-xs text-slate-500">
                              {det.cantidad} x ${Math.round(det.precio_unitario).toLocaleString('es-CO')} (IVA {(det.iva * 100)}%)
                            </p>
                          </div>
                          <span className="font-bold text-slate-800">${Math.round(det.subtotal).toLocaleString('es-CO')}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Totales */}
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-2 text-right">
                    <div className="flex justify-between text-xs text-slate-500">
                      <span>Subtotal Neto</span>
                      <span className="font-semibold text-slate-800">${Math.round(facturaSeleccionada.subtotal).toLocaleString('es-CO')}</span>
                    </div>
                    <div className="flex justify-between text-xs text-slate-500">
                      <span>IVA Total</span>
                      <span className="font-semibold text-slate-800">${Math.round(facturaSeleccionada.iva_total).toLocaleString('es-CO')}</span>
                    </div>
                    <div className="flex justify-between text-sm pt-2 border-t border-slate-200 text-slate-800">
                      <span className="font-bold">Total Factura</span>
                      <span className="font-extrabold text-blue-600 text-base">${Math.round(facturaSeleccionada.total).toLocaleString('es-CO')}</span>
                    </div>
                  </div>

                  {/* Reimprimir */}
                  <button 
                    onClick={() => {
                      // Disparar ventana limpia de impresión del navegador
                      const printWindow = window.open('', '_blank');
                      const detallesHtml = facturaSeleccionada.detalles.map(p => `
                        <tr>
                          <td style="padding: 8px; border-bottom: 1px solid #eee;">${p.nombre}</td>
                          <td style="padding: 8px; border-bottom: 1px solid #eee; text-align: center; font-weight: bold;">${p.cantidad}</td>
                          <td style="padding: 8px; border-bottom: 1px solid #eee; text-align: right;">$${p.precio_unitario.toLocaleString()}</td>
                          <td style="padding: 8px; border-bottom: 1px solid #eee; text-align: right; font-weight: bold;">$${p.subtotal.toLocaleString()}</td>
                        </tr>
                      `).join('');

                      printWindow.document.write(`
                        <html>
                          <head>
                            <title>Factura ${facturaSeleccionada.numero_factura}</title>
                            <style>
                              body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; padding: 30px; color: #334155; line-height: 1.5; }
                              .invoice-box { max-width: 800px; margin: auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); }
                              .header { border-bottom: 2px solid #e2e8f0; padding-bottom: 20px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: center; }
                              .logo { font-size: 28px; font-weight: 800; color: #2563eb; letter-spacing: -0.025em; }
                              .logo span { color: #f59e0b; }
                              .title { font-size: 16px; font-weight: 600; text-transform: uppercase; color: #64748b; text-align: right; }
                              .info { margin-bottom: 30px; display: grid; grid-template-columns: 1fr 1fr; gap: 20px; font-size: 13px; }
                              .info-block { background: #f8fafc; padding: 15px; border-radius: 6px; border: 1px solid #f1f5f9; }
                              .info-block h4 { margin: 0 0 8px 0; color: #475569; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; }
                              table { width: 100%; border-collapse: collapse; margin-bottom: 30px; font-size: 13px; }
                              th { background-color: #f1f5f9; padding: 10px 8px; text-align: left; border-bottom: 2px solid #cbd5e1; font-weight: 700; color: #475569; text-transform: uppercase; font-size: 11px; }
                              .totals { display: flex; flex-direction: column; align-items: flex-end; gap: 8px; font-size: 13px; border-top: 1px solid #e2e8f0; padding-top: 15px; }
                              .totals div { display: flex; justify-content: space-between; width: 250px; }
                              .totals .total-row { font-size: 18px; font-weight: 800; color: #1e3a8a; border-top: 2px solid #2563eb; padding-top: 8px; margin-top: 5px; }
                              .footer { text-align: center; margin-top: 40px; font-size: 11px; color: #94a3b8; border-top: 1px solid #f1f5f9; padding-top: 15px; }
                            </style>
                          </head>
                          <body>
                            <div class="invoice-box">
                              <div class="header">
                                <div class="logo">VENDE<span>YA</span></div>
                                <div class="title">Reimpresión Factura</div>
                              </div>
                              <div class="info">
                                <div class="info-block">
                                  <h4>Emisor y Sistema</h4>
                                  <strong>VENDE YA Admin System</strong><br>
                                  Estación: Principal Administrativa<br>
                                  Conexión: Centralizada
                                </div>
                                <div class="info-block" style="text-align: right;">
                                  <h4>Detalle de Emisión</h4>
                                  <strong>Número:</strong> ${facturaSeleccionada.numero_factura}<br>
                                  <strong>Fecha:</strong> ${new Date(facturaSeleccionada.created_at).toLocaleString()}<br>
                                  <strong>Estado:</strong> PAGADA
                                </div>
                              </div>
                              <table cellpadding="0" cellspacing="0">
                                <thead>
                                  <tr>
                                    <th>Producto</th>
                                    <th style="text-align: center;">Cantidad</th>
                                    <th style="text-align: right;">Precio U.</th>
                                    <th style="text-align: right;">Subtotal</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  ${detallesHtml}
                                </tbody>
                              </table>
                              <div class="totals">
                                <div>
                                  <span>Subtotal Neto:</span>
                                  <span style="font-weight: 600;">$${facturaSeleccionada.subtotal.toLocaleString()}</span>
                                </div>
                                <div>
                                  <span>IVA Total (19%):</span>
                                  <span style="font-weight: 600;">$${facturaSeleccionada.iva_total.toLocaleString()}</span>
                                </div>
                                <div class="total-row">
                                  <span>Total Pagado:</span>
                                  <span>$${facturaSeleccionada.total.toLocaleString()}</span>
                                </div>
                              </div>
                              <div class="footer">
                                Gracias por su compra. Documento emitido y guardado de manera automática en el módulo administrativo de VendeYa.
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
                    }}
                    className="w-full bg-slate-950 hover:bg-slate-900 text-white p-3 rounded-lg text-sm font-semibold transition-colors flex items-center justify-center space-x-2"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Imprimir Factura</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-xl p-12 text-center text-slate-400 h-[400px] flex flex-col justify-center items-center">
                <FileText className="w-12 h-12 mb-3" />
                <p className="font-medium text-slate-500 font-sans">Seleccione una factura</p>
                <p className="text-xs">Haga clic en una fila para ver el desglose completo del detalle de la factura.</p>
              </div>
            )
          ) : (
            // Panel de Facturación de Sesión Pendiente
            sesionSeleccionada ? (
              <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden sticky top-6">
                <div className="p-4 bg-blue-600 text-white flex justify-between items-center">
                  <div className="flex items-center space-x-2">
                    <ClipboardList className="w-5 h-5 text-blue-100" />
                    <span className="font-bold text-sm">Borrador de Factura</span>
                  </div>
                  <button 
                    onClick={() => setSesionSeleccionada(null)}
                    className="text-blue-200 hover:text-white transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-6 space-y-6">
                  {/* Detalles del borrador */}
                  <div className="space-y-2 border-b border-slate-100 pb-4">
                    <div className="flex justify-between text-xs text-slate-500">
                      <span>Origen</span>
                      <span className="font-medium">Sesión IA #{sesionSeleccionada.sesion_id.substring(0, 8)}</span>
                    </div>
                    <div className="flex justify-between text-xs text-slate-500">
                      <span>Fecha Reconocimiento</span>
                      <span>{new Date(sesionSeleccionada.createat || sesionSeleccionada.created_at).toLocaleString()}</span>
                    </div>
                  </div>

                  {/* Tabla pequeña de productos */}
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">Productos Reconocidos</h4>
                    <div className="space-y-3 max-h-48 overflow-y-auto">
                      {sesionSeleccionada.productos.map((prod, idx) => (
                        <div key={prod.producto_id || idx} className="flex justify-between items-start text-xs border-b border-slate-50 pb-2">
                          <div>
                            <p className="font-semibold text-slate-800">{prod.nombre_detectado}</p>
                            <p className="text-[10px] text-slate-500">
                              {prod.cantidad} x ${prod.precio_unitario.toLocaleString()}
                            </p>
                          </div>
                          <span className="font-bold text-slate-800">${prod.subtotal.toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Totales */}
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-2 text-right">
                    <div className="flex justify-between text-xs text-slate-500">
                      <span>Subtotal Neto</span>
                      <span className="font-semibold text-slate-800">${sesionSeleccionada.factura.subtotal.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-xs text-slate-500">
                      <span>IVA Estimado (19%)</span>
                      <span className="font-semibold text-slate-800">${sesionSeleccionada.factura.iva_total.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-sm pt-2 border-t border-slate-200 text-slate-800">
                      <span className="font-bold">Total a Facturar</span>
                      <span className="font-extrabold text-blue-600 text-base">${sesionSeleccionada.factura.total.toLocaleString()}</span>
                    </div>
                  </div>

                  {/* Botón emitir */}
                  <button 
                    onClick={() => handleGuardarEImprimir(sesionSeleccionada)}
                    disabled={procesandoFacturaId === sesionSeleccionada.sesion_id}
                    className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white p-3 rounded-lg text-sm font-semibold transition-colors flex items-center justify-center space-x-2"
                  >
                    {procesandoFacturaId === sesionSeleccionada.sesion_id ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        <span>Generando Factura...</span>
                      </>
                    ) : (
                      <>
                        <Printer className="w-4 h-4" />
                        <span>Generar e Imprimir Factura</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-xl p-12 text-center text-slate-400 h-[400px] flex flex-col justify-center items-center">
                <ClipboardList className="w-12 h-12 mb-3" />
                <p className="font-medium text-slate-500">Seleccione sesión a facturar</p>
                <p className="text-xs">Haga clic en una sesión pendiente en la lista de la izquierda para preparar y emitir su factura comercial.</p>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
};

export default Facturas;
