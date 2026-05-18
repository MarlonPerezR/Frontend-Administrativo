import { createClient } from '@supabase/supabase-js';

// Leer variables de entorno (soporta prefijos de Vite, Next y la clave publishable suministrada por el usuario)
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || import.meta.env.NEXT_PUBLIC_SUPABASE_URL;

const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 
                        import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 
                        import.meta.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

// Validar si es una credencial real o un placeholder
const esCredencialReal = supabaseUrl && 
                         supabaseAnonKey && 
                         supabaseAnonKey !== 'your-anon-key' && 
                         supabaseAnonKey !== 'your-supabase-anon-key' && 
                         supabaseAnonKey !== 'placeholder' &&
                         !supabaseAnonKey.startsWith('your-');

export const usarReal = !!esCredencialReal;

if (usarReal) {
  console.log("🔌 Conectando directamente a tu base de datos real de Supabase:", supabaseUrl);
} else {
  console.warn("⚠️ Ejecutando en Modo Simulación local (Credenciales reales no detectadas en .env).");
}

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co', 
  supabaseAnonKey || 'placeholder'
);
