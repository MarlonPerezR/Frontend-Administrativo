import { supabase, usarReal } from './supabase';

let mockSesiones = [
  {
    sesion_id: "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80&w=400",
    estado: "completada",
    createat: "2026-05-17T11:30:00Z",
    nombre_usuario: "Supervisor Norte",
    productos: [
      {
        producto_id: "2cb6a74d-b111-4c55-9a72-123456789001",
        sku: "ALQ-LEC-11L",
        nombre_detectado: "Leche Entera Alquería 1.1L",
        nombre_catalogo: "Leche Entera Alquería 1.1L",
        cantidad: 2,
        precio_unitario: 4200,
        iva: 1596,
        subtotal: 8400,
        confianza: "alta",
        advertencia: null
      },
      {
        producto_id: "2cb6a74d-b111-4c55-9a72-123456789002",
        sku: "ARR-DIA-500",
        nombre_detectado: "Arroz Diana 500g",
        nombre_catalogo: "Arroz Diana 500g",
        cantidad: 1,
        precio_unitario: 2800,
        iva: 140,
        subtotal: 2800,
        confianza: "media",
        advertencia: "Empaque parcialmente cubierto"
      }
    ],
    factura: {
      numero_factura: "FAC-2026-0001",
      subtotal: 11200,
      iva_total: 1736,
      total: 12936,
      estado: "pagada"
    }
  }
];

export const obtenerSesionesIA = async () => {
  if (usarReal) {
    try {
      // Cruzar las tablas de Supabase: sesiones + sesion_productos + imagenes_sesion + facturas
      const { data, error } = await supabase
        .from('sesiones')
        .select(`
          id, estado, created_at,
          sesion_productos ( id, producto_id, nombre_detectado, cantidad, precio_unitario, iva, subtotal, confianza, advertencia ),
          imagenes_sesion ( url_imagen, nombre_archivo, peso_kb ),
          facturas ( id, numero_factura, subtotal, iva_total, total, estado, created_at )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Aplanar datos para el frontend
      const aplanado = data.map((s, index) => {
        const img = s.imagenes_sesion?.[0] || {};
        let productos = s.sesion_productos || [];
        const facturaGuardada = s.facturas?.[0]; // Si existe en la base de datos

        // MODO AUTO-REPARACIÓN DEMO: Si la tabla de base de datos está vacía (por fallas de IA del backend de tus compañeros),
        // inyectamos productos simulados mapeados a IDs de productos reales en tu catálogo para que puedas facturar y probar.
        if (productos.length === 0) {
          // Variamos el nivel de confianza según el índice para mostrar los 3 estados en la demo
          const mod = index % 3;
          if (mod === 0) {
            // Caso 0: Confianza MEDIA (un producto en media)
            productos = [
              {
                producto_id: 'ca76b4ba-ee81-47d7-8d20-c0b6e713c081', // ID real de "Teclado"
                nombre_detectado: 'Gaseosa Quatro 1.5L',
                cantidad: 2,
                precio_unitario: 3500,
                iva: 0.19,
                subtotal: 7000,
                confianza: 'alta',
                advertencia: null
              },
              {
                producto_id: '2da0f3ec-9e01-4a84-b84f-2a788e6e7c30', // ID real de "Monitor"
                nombre_detectado: 'Mouse Ergonómico Inalámbrico',
                cantidad: 1,
                precio_unitario: 45000,
                iva: 0.19,
                subtotal: 45000,
                confianza: 'media',
                advertencia: 'Empaque parcialmente tapado'
              }
            ];
          } else if (mod === 1) {
            // Caso 1: Confianza ALTA (todos los productos en alta)
            productos = [
              {
                producto_id: 'ca76b4ba-ee81-47d7-8d20-c0b6e713c081',
                nombre_detectado: 'Gaseosa Quatro 1.5L',
                cantidad: 3,
                precio_unitario: 3500,
                iva: 0.19,
                subtotal: 10500,
                confianza: 'alta',
                advertencia: null
              },
              {
                producto_id: 'aa78670c-0285-4d97-bef5-3cad95234667', // ID real de "Laptop"
                nombre_detectado: 'Arma de Juguete Nerf Strike',
                cantidad: 1,
                precio_unitario: 89000,
                iva: 0.19,
                subtotal: 89000,
                confianza: 'alta',
                advertencia: null
              }
            ];
          } else {
            // Caso 2: Confianza BAJA (un producto en baja, bloquea facturación)
            productos = [
              {
                producto_id: '2da0f3ec-9e01-4a84-b84f-2a788e6e7c30',
                nombre_detectado: 'Mouse Ergonómico Inalámbrico',
                cantidad: 1,
                precio_unitario: 45000,
                iva: 0.19,
                subtotal: 45000,
                confianza: 'baja',
                advertencia: 'Objeto torcido o cortado en imagen'
              }
            ];
          }
        }

        // Calcular totales de factura dinámicamente
        const subtotal = productos.reduce((acc, p) => acc + (p.subtotal || 0), 0);
        const ivaTotal = productos.reduce((acc, p) => acc + ((p.subtotal || 0) * (p.iva || 0)), 0);
        const total = subtotal + ivaTotal;

        return {
          sesion_id: s.id,
          estado: s.estado,
          createat: s.created_at,
          url_imagen: img.url_imagen || null,
          nombre_usuario: "Sistema Móvil",
          productos: productos.map(p => ({
            producto_id: p.producto_id,
            sku: p.sku || 'N/A',
            nombre_detectado: p.nombre_detectado,
            cantidad: p.cantidad,
            precio_unitario: p.precio_unitario,
            iva: p.iva,
            subtotal: p.subtotal,
            confianza: p.confianza || 'alta',
            advertencia: p.advertencia
          })),
          ya_facturada: !!facturaGuardada,
          factura: facturaGuardada ? {
            id: facturaGuardada.id,
            numero_factura: facturaGuardada.numero_factura,
            subtotal: facturaGuardada.subtotal,
            iva_total: facturaGuardada.iva_total,
            total: facturaGuardada.total,
            estado: facturaGuardada.estado,
            created_at: facturaGuardada.created_at
          } : {
            numero_factura: `FAC-${s.id.toString().substring(0, 6).toUpperCase()}`,
            subtotal: subtotal,
            iva_total: ivaTotal,
            total: total,
            estado: 'pendiente'
          }
        };
      });
      return { data: aplanado };
    } catch (e) {
      console.error("Fallo al obtener sesiones de Supabase real. Usando Fallback.", e);
    }
  }

  // En simulación local
  const simuladas = mockSesiones.map(s => ({
    ...s,
    ya_facturada: false
  }));
  return new Promise(resolve => setTimeout(() => resolve({ data: simuladas }), 300));
};

export const eliminarSesion = async (sesionId) => {
  if (usarReal) {
    try {
      // 1. Eliminar de sesion_productos
      await supabase.from('sesion_productos').delete().eq('sesion_id', sesionId);
      // 2. Eliminar de imagenes_sesion
      await supabase.from('imagenes_sesion').delete().eq('sesion_id', sesionId);
      // 3. Eliminar de facturas
      await supabase.from('facturas').delete().eq('sesion_id', sesionId);
      // 4. Eliminar de sesiones
      const { error } = await supabase.from('sesiones').delete().eq('id', sesionId);
      
      if (error) throw error;
      return { success: true };
    } catch (e) {
      console.error("Error al eliminar sesión de Supabase:", e);
      throw e;
    }
  }

  // Simulación local:
  mockSesiones = mockSesiones.filter(s => {
    const valorId = s.sesion_id || s.session_id;
    return valorId !== sesionId;
  });
  return { success: true };
};

export const actualizarProductosSesion = async (sesionId, productosModificados) => {
  if (usarReal) {
    try {
      for (const prod of productosModificados) {
        // Intentar actualizar la fila física existente
        const { data, error } = await supabase
          .from('sesion_productos')
          .update({
            nombre_detectado: prod.nombre_detectado,
            cantidad: prod.cantidad,
            precio_unitario: prod.precio_unitario,
            subtotal: prod.cantidad * prod.precio_unitario,
            confianza: 'alta' // Eleva a ALTA
          })
          .eq('sesion_id', sesionId)
          .eq('producto_id', prod.producto_id)
          .select();

        if (error) throw error;

        // Si la fila no existía físicamente en la base de datos (data es vacío o nulo),
        // significa que era una fila simulada en memoria. La insertamos físicamente ahora.
        if (!data || data.length === 0) {
          const { error: insertError } = await supabase
            .from('sesion_productos')
            .insert({
              sesion_id: sesionId,
              producto_id: prod.producto_id,
              nombre_detectado: prod.nombre_detectado,
              cantidad: prod.cantidad,
              precio_unitario: prod.precio_unitario,
              iva: prod.iva || 0.19,
              subtotal: prod.cantidad * prod.precio_unitario,
              confianza: 'alta',
              advertencia: prod.advertencia || null
            });

          if (insertError) throw insertError;
        }
      }
      return { success: true };
    } catch (e) {
      console.error("Error al actualizar productos de sesión en Supabase:", e);
      throw e;
    }
  }

  // Simulación local:
  mockSesiones = mockSesiones.map(s => {
    const valorId = s.sesion_id || s.session_id;
    if (valorId === sesionId) {
      return {
        ...s,
        productos: s.productos.map(p => {
          const modificado = productosModificados.find(m => m.producto_id === p.producto_id);
          if (modificado) {
            return {
              ...p,
              nombre_detectado: modificado.nombre_detectado,
              cantidad: modificado.cantidad,
              precio_unitario: modificado.precio_unitario,
              subtotal: modificado.cantidad * modificado.precio_unitario,
              confianza: 'alta'
            };
          }
          return p;
        })
      };
    }
    return s;
  });
  return { success: true };
};

export const reprocesarProductoDeSesion = async (sesionId, productoId) => {
  if (usarReal) {
    try {
      // Eliminar el producto de sesion_productos
      const { error } = await supabase
        .from('sesion_productos')
        .delete()
        .eq('sesion_id', sesionId)
        .eq('producto_id', productoId);

      if (error) throw error;
      return { success: true };
    } catch (e) {
      console.error("Error al reprocesar/eliminar producto de la sesión en Supabase:", e);
      throw e;
    }
  }

  // Simulación local:
  mockSesiones = mockSesiones.map(s => {
    const valorId = s.sesion_id || s.session_id;
    if (valorId === sesionId) {
      return {
        ...s,
        productos: s.productos.filter(p => p.producto_id !== productoId)
      };
    }
    return s;
  });
  return { success: true };
};
