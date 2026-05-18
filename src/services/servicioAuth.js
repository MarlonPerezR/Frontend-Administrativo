import { supabase, usarReal } from './supabase';

export const login = async (credenciales) => {
  if (usarReal) {
    try {
      // 1. Intentar buscar el usuario por correo y que esté activo en Supabase
      const { data, error } = await supabase
        .from('usuarios')
        .select('*')
        .eq('correo', credenciales.email)
        .eq('activo', true)
        .single();

      if (!error && data) {
        // Validar la contraseña contra el campo 'contrasena' (o 'password') de la tabla
        const contrasenaDB = data.contrasena || data.password;
        
        if (contrasenaDB && contrasenaDB !== credenciales.password) {
          throw new Error('Contraseña incorrecta.');
        }

        console.log("🔐 Sesión iniciada con usuario real de Supabase:", data.nombre);
        return {
          data: {
            token: `real-supabase-token-${data.id}`,
            usuario: {
              id: data.id,
              nombre: data.nombre,
              correo: data.correo,
              rol: data.rol,
              activo: data.activo
            }
          }
        };
      }
      
      console.warn("⚠️ Usuario no encontrado en Supabase real o tabla vacía. Evaluando credenciales locales de rescate...");
    } catch (e) {
      console.error("Fallo al autenticar contra Supabase real. Usando credenciales de rescate.", e);
      throw e;
    }
  }

  // Credenciales de rescate / Fallback local para no quedar bloqueados si la DB está vacía o desconectada
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (credenciales.email === 'admin@empresa.com' && credenciales.password === 'admin123') {
        resolve({
          data: {
            token: 'fake-jwt-token-111',
            usuario: { id: 1, nombre: 'Admin VendeYa (Rescate)', correo: credenciales.email, rol: 'Administrador', activo: true }
          }
        });
      } else if (credenciales.email === 'supervisor@empresa.com' && credenciales.password === 'sup123') {
        resolve({
          data: {
            token: 'fake-jwt-token-222',
            usuario: { id: 2, font: 'Supervisor Norte', correo: credenciales.email, rol: 'Supervisor', activo: true }
          }
        });
      } else if (credenciales.email === 'operador@empresa.com' && credenciales.password === 'op123') {
        resolve({
          data: {
            token: 'fake-jwt-token-333',
            usuario: { id: 3, nombre: 'Operador Base', correo: credenciales.email, rol: 'Operador', activo: true }
          }
        });
      } else {
        reject(new Error('Credenciales inválidas'));
      }
    }, 500);
  });
};
