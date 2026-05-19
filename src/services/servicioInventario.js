import { supabase, usarReal } from './supabase';

// Mock en memoria como Fallback de desarrollo
let mockInventario = [
  { id: 1, nombre: 'Coca Cola 600ml', sku: 'BEB-CC-600', precio_unitario: 1.26, iva: 0.19, activo: true, stock_actual: 45, stock_minimo: 20, updated_at: '2026-05-17T08:00:00Z' },
  { id: 2, nombre: 'Papas Margarita Natural 100g', sku: 'SNA-PM-100', precio_unitario: 1.68, iva: 0.19, activo: true, stock_actual: 12, stock_minimo: 15, updated_at: '2026-05-17T09:30:00Z' },
  { id: 3, nombre: 'Galletas Club Social 6 und', sku: 'DUL-CS-006', precio_unitario: 1.01, iva: 0.19, activo: true, stock_actual: 80, stock_minimo: 10, updated_at: '2026-05-17T07:15:00Z' },
  { id: 4, nombre: 'Detergente Ariel 1L', sku: 'LIM-AR-001', precio_unitario: 3.78, iva: 0.19, activo: false, stock_actual: 5, stock_minimo: 5, updated_at: '2026-05-17T06:00:00Z' },
];

export const obtenerInventario = async () => {
  if (usarReal) {
    try {
      const { data, error } = await supabase
        .from('productos_catalogo')
        .select(`
          id, nombre, sku, precio_unitario, iva, activo, created_at,
          inventario ( id, stock_actual, stock_minimo, updated_at )
        `);
      
      if (error) throw error;
      
      const aplanado = data.map(prod => {
        const inv = Array.isArray(prod.inventario) 
          ? (prod.inventario[0] || {}) 
          : (prod.inventario || {});
        return {
          id: prod.id,
          nombre: prod.nombre,
          sku: prod.sku,
          precio_unitario: prod.precio_unitario,
          iva: prod.iva,
          activo: prod.activo,
          stock_actual: inv.stock_actual || 0,
          stock_minimo: inv.stock_minimo || 0,
          updated_at: inv.updated_at || prod.created_at
        };
      });
      return { data: aplanado };
    } catch (e) {
      console.error("Fallo al conectar con Supabase en inventario.", e);
      throw e;
    }
  }

  return new Promise(resolve => setTimeout(() => resolve({ data: mockInventario }), 300));
};

export const crearItemInventario = async (item) => {
  if (usarReal) {
    // Restaurado: Dejar que Supabase asigne el ID automáticamente de forma nativa
    const { data: prodData, error: prodError } = await supabase
      .from('productos_catalogo')
      .insert({
        nombre: item.nombre,
        sku: item.sku,
        precio_unitario: item.precio_unitario,
        iva: item.iva,
        activo: item.activo
      })
      .select()
      .single();
    
    if (prodError) throw prodError;

    // Insertar en 'inventario'
    const { error: invError } = await supabase
      .from('inventario')
      .insert({
        producto_id: prodData.id,
        stock_actual: item.stock_actual,
        stock_minimo: item.stock_minimo
      });

    if (invError) throw invError;
    return { data: prodData };
  }

  const nuevo = {
    ...item,
    id: Date.now(),
    updated_at: new Date().toISOString()
  };
  mockInventario.push(nuevo);
  return new Promise(resolve => setTimeout(() => resolve({ data: nuevo }), 300));
};

export const actualizarItemInventario = async (id, item) => {
  if (usarReal) {
    const { error: prodError } = await supabase
      .from('productos_catalogo')
      .update({
        nombre: item.nombre,
        sku: item.sku,
        precio_unitario: item.precio_unitario,
        iva: item.iva,
        activo: item.activo
      })
      .eq('id', id);

    if (prodError) throw prodError;

    // Verificar si ya existe registro en la tabla 'inventario'
    const { data: invData, error: checkError } = await supabase
      .from('inventario')
      .select('id')
      .eq('producto_id', id);

    if (checkError) throw checkError;

    if (invData && invData.length > 0) {
      // Si existe, actualizamos
      const { error: invError } = await supabase
        .from('inventario')
        .update({
          stock_actual: item.stock_actual,
          stock_minimo: item.stock_minimo,
          updated_at: new Date().toISOString()
        })
        .eq('producto_id', id);

      if (invError) throw invError;
    } else {
      // Si no existe (registro huérfano), insertamos dinámicamente para repararlo
      const { error: invError } = await supabase
        .from('inventario')
        .insert({
          producto_id: id,
          stock_actual: item.stock_actual,
          stock_minimo: item.stock_minimo
        });

      if (invError) throw invError;
    }

    return { success: true };
  }

  mockInventario = mockInventario.map(x => 
    x.id === id 
      ? { ...x, ...item, updated_at: new Date().toISOString() } 
      : x
  );
  return new Promise(resolve => setTimeout(() => resolve({ success: true }), 300));
};

export const descontarStockFactura = async (detalles) => {
  if (usarReal) {
    for (const det of detalles) {
      const { data: invData, error: readError } = await supabase
        .from('inventario')
        .select('stock_actual')
        .eq('producto_id', det.producto_id)
        .single();

      if (readError) throw readError;

      const nuevoStock = Math.max(0, (invData?.stock_actual || 0) - det.cantidad);

      const { error: updateError } = await supabase
        .from('inventario')
        .update({ stock_actual: nuevoStock, updated_at: new Date().toISOString() })
        .eq('producto_id', det.producto_id);

      if (updateError) throw updateError;
    }
    return { success: true };
  }

  // Fallback simulado
  for (const det of detalles) {
    mockInventario = mockInventario.map(item => {
      if (item.id === det.producto_id || item.id?.toString() === det.producto_id?.toString()) {
        return { ...item, stock_actual: Math.max(0, (item.stock_actual || 0) - det.cantidad) };
      }
      return item;
    });
  }
  return new Promise(resolve => setTimeout(() => resolve({ success: true }), 200));
};

export const eliminarItemInventario = async (id) => {
  if (usarReal) {
    await supabase.from('inventario').delete().eq('producto_id', id);
    const { error } = await supabase.from('productos_catalogo').delete().eq('id', id);
    if (error) throw error;
    return { success: true };
  }

  mockInventario = mockInventario.filter(x => x.id !== id);
  return new Promise(resolve => setTimeout(() => resolve({ success: true }), 300));
};
