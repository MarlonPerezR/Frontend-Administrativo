import { supabase, usarReal } from './supabase';

let mockUsuarios = [
  { id: 1, nombre: 'Admin VendeYa', correo: 'admin@empresa.com', rol: 'Administrador', activo: true, contrasena: 'admin123', created_at: '2026-05-01T08:00:00Z' },
  { id: 2, nombre: 'Supervisor Norte', correo: 'supervisor@empresa.com', rol: 'Supervisor', activo: true, contrasena: 'sup123', created_at: '2026-05-02T09:00:00Z' },
  { id: 3, nombre: 'Operador Base', correo: 'operador@empresa.com', rol: 'Operador', activo: true, contrasena: 'op123', created_at: '2026-05-03T10:00:00Z' }
];

export const obtenerUsuarios = async () => {
  if (usarReal) {
    const { data, error } = await supabase
      .from('usuarios')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return { data };
  }

  return new Promise(resolve => setTimeout(() => resolve({ data: mockUsuarios }), 300));
};

export const crearUsuario = async (usuario) => {
  if (usarReal) {
    try {
      // 1. Crear el usuario en la tabla de autenticación oficial de Supabase (auth.users)
      // Esto genera el ID de autenticación obligatorio y satisface la llave foránea.
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: usuario.correo,
        password: usuario.contrasena,
        options: {
          data: {
            nombre: usuario.nombre,
            rol: usuario.rol
          }
        }
      });

      if (authError) throw authError;

      const userId = authData.user?.id;
      if (!userId) throw new Error("No se pudo obtener el ID autogenerado de autenticación.");

      // 2. Insertar los metadatos en la tabla personalizada 'public.usuarios'
      // Vinculamos el ID recién creado en auth.users para cumplir la llave foránea 'usuarios_id_fkey'
      const { data, error } = await supabase
        .from('usuarios')
        .insert({
          id: userId, // Llave foránea vinculada
          nombre: usuario.nombre,
          correo: usuario.correo,
          rol: usuario.rol,
          activo: usuario.activo !== undefined ? usuario.activo : true,
          contrasena: usuario.contrasena
        })
        .select()
        .single();
      
      if (error) {
        // En caso de que tus compañeros hayan configurado un disparador (Trigger) en PostgreSQL 
        // que inserte en public.usuarios automáticamente tras el signUp de auth,
        // la inserción dará un error de llave duplicada (código 23505).
        // Si eso pasa, lo ignoramos y retornamos éxito porque el usuario ya quedó creado en ambas tablas.
        if (error.code === '23505') {
          return { data: { id: userId, nombre: usuario.nombre, correo: usuario.correo, rol: usuario.rol } };
        }
        throw error;
      }
      return { data };
    } catch (e) {
      console.error("Error completo en la creación de usuario con Supabase Auth:", e);
      throw e;
    }
  }

  const nuevo = {
    ...usuario,
    id: Date.now(),
    activo: true,
    created_at: new Date().toISOString()
  };
  mockUsuarios.push(nuevo);
  return new Promise(resolve => setTimeout(() => resolve({ data: nuevo }), 300));
};

export const actualizarUsuario = async (id, usuario) => {
  if (usarReal) {
    const camposParaActualizar = {
      nombre: usuario.nombre,
      correo: usuario.correo,
      rol: usuario.rol,
      activo: usuario.activo
    };

    if (usuario.contrasena && usuario.contrasena.trim() !== '') {
      camposParaActualizar.contrasena = usuario.contrasena;
    }

    const { error } = await supabase
      .from('usuarios')
      .update(camposParaActualizar)
      .eq('id', id);
    
    if (error) throw error;
    return { success: true };
  }

  mockUsuarios = mockUsuarios.map(u => u.id === id ? { ...u, ...usuario } : u);
  return new Promise(resolve => setTimeout(() => resolve({ data: usuario }), 300));
};

export const eliminarUsuario = async (id) => {
  if (usarReal) {
    // 1. Eliminar el perfil en public.usuarios
    await supabase.from('usuarios').delete().eq('id', id);
    
    // Nota: Para eliminar de auth.users se suele requerir permisos de administrador en el backend,
    // pero al menos eliminamos el perfil de la tabla custom para que no se muestre en el frontend.
    return { success: true };
  }

  mockUsuarios = mockUsuarios.filter(u => u.id !== id);
  return new Promise(resolve => setTimeout(() => resolve({ data: { success: true } }), 300));
};
