import { supabase, usarReal } from './supabase';

let mockSesiones = [
  {
    sesion_id: "77a83d6e-8728-4ea6-a30b-5b530d562b5a",
    estado: "completada",
    createat: "2026-05-18T14:30:00Z",
    url_imagen: "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80&w=400",
    nombre_usuario: "Sistema Móvil",
    productos: [
      {
        nombre_detectado: "Coca Cola 600ml",
        cantidad: 3,
        confianza: "alta"
      },
      {
        nombre_detectado: "Papas Margarita Natural 100g",
        cantidad: 2,
        confianza: "alta"
      }
    ]
  }
];

export const obtenerSesionesIA = async () => {
  if (usarReal) {
    try {
      // Consultar puramente las sesiones, sus productos e imágenes sin facturas ni auto-inyecciones
      const { data, error } = await supabase
        .from('sesiones')
        .select(`
          id, estado, created_at,
          sesion_productos ( id, producto_id, nombre_detectado, cantidad, confianza, advertencia ),
          imagenes_sesion ( url_imagen, nombre_archivo, peso_kb )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Aplanar datos crudos para visualización pura en el frontend
      const aplanado = data.map(s => {
        const img = s.imagenes_sesion?.[0] || {};
        const productos = s.sesion_productos || [];

        return {
          sesion_id: s.id,
          estado: s.estado,
          createat: s.created_at,
          url_imagen: img.url_imagen || null,
          nombre_usuario: "Sistema Móvil",
          productos: productos.map(p => ({
            nombre_detectado: p.nombre_detectado,
            cantidad: p.cantidad,
            confianza: p.confianza || 'alta',
            advertencia: p.advertencia
          }))
        };
      });
      return { data: aplanado };
    } catch (e) {
      console.error("Fallo al obtener sesiones de Supabase real. Usando Fallback.", e);
    }
  }

  // En simulación local
  return new Promise(resolve => setTimeout(() => resolve({ data: mockSesiones }), 300));
};
