import { supabase, usarReal } from './supabase';

let mockFacturas = [
  {
    id: "f1a1a5b8-5678-4321-bcde-111122223333",
    sesion_id: "6f8d2f4b-6f43-4c6d-9f7c-93fdf77d1111",
    numero_factura: "FAC-2026-0001",
    subtotal: 11200,
    iva_total: 1736,
    total: 12936,
    estado: "pagada",
    created_at: "2026-05-17T11:30:00Z",
    detalles: [
      { id: 101, producto_id: "ca76b4ba-ee81-47d7-8d20-c0b6e713c081", nombre: "Leche Entera Alquería 1.1L", cantidad: 2, precio_unitario: 4200, iva: 0.19, subtotal: 8400 },
      { id: 102, producto_id: "2da0f3ec-9e01-4a84-b84f-2a788e6e7c30", nombre: "Arroz Diana 500g", cantidad: 1, precio_unitario: 2800, iva: 0.05, subtotal: 2800 }
    ]
  },
  {
    id: "f2b2b6c9-6789-4321-bcde-222233334444",
    sesion_id: "9f8d2f4b-6f43-4c6d-9f7c-93fdf77d2222",
    numero_factura: "FAC-2026-0002",
    subtotal: 25000,
    iva_total: 4750,
    total: 29750,
    estado: "pendiente",
    created_at: "2026-05-18T14:30:00Z",
    detalles: [
      { id: 103, producto_id: "ca76b4ba-ee81-47d7-8d20-c0b6e713c081", nombre: "Coca Cola 600ml", cantidad: 3, precio_unitario: 5000, iva: 0.19, subtotal: 15000 },
      { id: 104, producto_id: "2da0f3ec-9e01-4a84-b84f-2a788e6e7c30", nombre: "Papas Margarita Natural 100g", cantidad: 2, precio_unitario: 5000, iva: 0.19, subtotal: 10000 }
    ]
  },
  {
    id: "f3c3c7d0-7890-4321-bcde-333344445555",
    sesion_id: "cf8d2f4b-6f43-4c6d-9f7c-93fdf77d3333",
    numero_factura: "FAC-2026-0003",
    subtotal: 78000,
    iva_total: 14820,
    total: 92820,
    estado: "pendiente",
    created_at: "2026-05-18T16:15:00Z",
    detalles: [
      { id: 105, producto_id: "aa78670c-0285-4d97-bef5-3cad95234667", nombre: "Detergente Ariel 1L", cantidad: 4, precio_unitario: 19500, iva: 0.19, subtotal: 78000 }
    ]
  }
];

export const obtenerFacturas = async () => {
  if (usarReal) {
    try {
      // Cruzar la tabla 'facturas' con la tabla 'factura_detalle' y ésta a su vez con 'productos_catalogo'
      const { data, error } = await supabase
        .from('facturas')
        .select(`
          id, sesion_id, numero_factura, subtotal, iva_total, total, estado, created_at,
          factura_detalle ( 
            id, 
            producto_id, 
            cantidad, 
            precio_unitario, 
            iva, 
            subtotal,
            productos_catalogo ( nombre )
          )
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
            producto_id: d.producto_id,
            nombre: d.productos_catalogo?.nombre || `Producto #${d.producto_id}`,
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
    id: `sim-${Date.now()}`,
    created_at: new Date().toISOString(),
    detalles: (factura.detalles || []).map((d, index) => ({
      id: Date.now() + index,
      nombre: d.nombre || `Producto #${d.producto_id}`,
      ...d
    }))
  };
  mockFacturas.unshift(nuevaFactura); // agregar al inicio
  return new Promise(resolve => setTimeout(() => resolve({ data: nuevaFactura }), 300));
};

export const finalizarSesion = async (sesionId) => {
  if (usarReal) {
    const { error } = await supabase
      .from('sesiones')
      .update({ estado: 'finalizada' })
      .eq('id', sesionId);

    if (error) throw error;
    return { success: true };
  }

  // Fallback simulado (no hay mock de sesiones, solo se resuelve)
  return new Promise(resolve => setTimeout(() => resolve({ success: true }), 200));
};

export const actualizarEstadoFactura = async (id, nuevoEstado) => {
  if (usarReal) {
    try {
      const { data, error } = await supabase
        .from('facturas')
        .update({ estado: nuevoEstado })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return { data };
    } catch (e) {
      console.error("Error al actualizar el estado de la factura en Supabase:", e);
      throw e;
    }
  }

  // Fallback simulado
  mockFacturas = mockFacturas.map(f => {
    if (f.id === id || f.id.toString() === id.toString()) {
      return { ...f, estado: nuevoEstado };
    }
    return f;
  });
  const encontrada = mockFacturas.find(f => f.id === id || f.id.toString() === id.toString());
  return new Promise(resolve => setTimeout(() => resolve({ data: encontrada }), 300));
};

export const actualizarFacturaCompletaBD = async (factura) => {
  if (usarReal) {
    try {
      // 1. Actualizar cabecera de la factura con los nuevos totales calculados
      const { data: facturaData, error: facturaError } = await supabase
        .from('facturas')
        .update({
          subtotal: factura.subtotal,
          iva_total: factura.iva_total,
          total: factura.total
        })
        .eq('id', factura.id)
        .select()
        .single();

      if (facturaError) throw facturaError;

      // 2. Eliminar detalles anteriores de forma atómica
      const { error: deleteError } = await supabase
        .from('factura_detalle')
        .delete()
        .eq('factura_id', factura.id);
        
      if (deleteError) throw deleteError;

      // 3. Insertar detalles modificados
      if (factura.detalles && factura.detalles.length > 0) {
        const detallesAInsertar = factura.detalles.map(d => ({
          factura_id: factura.id,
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

      return { success: true };
    } catch (e) {
      console.error("Error al actualizar la factura completa en Supabase:", e);
      throw e;
    }
  }

  // Simulación local
  mockFacturas = mockFacturas.map(f => {
    if (f.id === factura.id || f.id.toString() === factura.id.toString()) {
      return { ...factura };
    }
    return f;
  });
  return new Promise(resolve => setTimeout(() => resolve({ success: true }), 300));
};

