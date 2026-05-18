import { supabase, usarReal } from './supabase';

let mockFacturas = [
  {
    id: 1,
    sesion_id: "6f8d2f4b-6f43-4c6d-9f7c-93fdf77d1111",
    numero_factura: "FAC-2026-0001",
    subtotal: 11200,
    iva_total: 1736,
    total: 12936,
    estado: "pagada",
    created_at: "2026-05-17T11:30:00Z",
    detalles: [
      { id: 101, nombre: "Leche Entera Alquería 1.1L", cantidad: 2, precio_unitario: 4200, iva: 0.19, subtotal: 8400 },
      { id: 102, nombre: "Arroz Diana 500g", cantidad: 1, precio_unitario: 2800, iva: 0.05, subtotal: 2800 }
    ]
  }
];

export const obtenerFacturas = async () => {
  if (usarReal) {
    try {
      // Cruzar la tabla 'facturas' con la tabla 'factura_detalle' por relación en Supabase
      const { data, error } = await supabase
        .from('facturas')
        .select(`
          id, sesion_id, numero_factura, subtotal, iva_total, total, estado, created_at,
          factura_detalle ( id, producto_id, cantidad, precio_unitario, iva, subtotal )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Aplanar los detalles para que la interfaz los renderice perfectamente
      const aplanado = data.map(f => {
        const detalles = f.factura_detalle || [];
        return {
          id: f.id,
          sesion_id: f.sesion_id,
          numero_factura: f.numero_factura,
          subtotal: f.subtotal,
          iva_total: f.iva_total,
          total: f.total,
          estado: f.estado,
          created_at: f.created_at,
          detalles: detalles.map(d => ({
            id: d.id,
            nombre: `Producto #${d.producto_id}`, // En Supabase se puede cruzar con productos si es necesario
            cantidad: d.cantidad,
            precio_unitario: d.precio_unitario,
            iva: d.iva,
            subtotal: d.subtotal
          }))
        };
      });
      return { data: aplanado };
    } catch (e) {
      console.error("Fallo al obtener facturas de Supabase. Usando Fallback.", e);
    }
  }

  return new Promise(resolve => setTimeout(() => resolve({ data: mockFacturas }), 300));
};

export const crearFactura = async (factura) => {
  if (usarReal) {
    try {
      // 1. Insertar la cabecera de la factura en 'facturas'
      const { data: facturaData, error: facturaError } = await supabase
        .from('facturas')
        .insert({
          sesion_id: factura.sesion_id,
          numero_factura: factura.numero_factura,
          subtotal: factura.subtotal,
          iva_total: factura.iva_total,
          total: factura.total,
          estado: factura.estado || 'pagada'
        })
        .select()
        .single();

      if (facturaError) throw facturaError;

      // 2. Si hay detalles, insertarlos en 'factura_detalle'
      if (factura.detalles && Array.isArray(factura.detalles) && factura.detalles.length > 0) {
        const detallesAInsertar = factura.detalles.map(d => ({
          factura_id: facturaData.id,
          producto_id: d.producto_id,
          cantidad: d.cantidad,
          precio_unitario: d.precio_unitario,
          iva: d.iva || 0,
          subtotal: d.subtotal
        }));

        const { error: detallesError } = await supabase
          .from('factura_detalle')
          .insert(detallesAInsertar);

        if (detallesError) throw detallesError;
      }

      return { data: facturaData };
    } catch (e) {
      console.error("Error al guardar factura en Supabase:", e);
      throw e;
    }
  }

  // Fallback simulado
  const nuevaFactura = {
    ...factura,
    id: Date.now(),
    created_at: new Date().toISOString(),
    detalles: (factura.detalles || []).map((d, index) => ({
      id: Date.now() + index,
      nombre: `Producto #${d.producto_id}`,
      ...d
    }))
  };
  mockFacturas.unshift(nuevaFactura); // agregar al inicio
  return new Promise(resolve => setTimeout(() => resolve({ data: nuevaFactura }), 300));
};
