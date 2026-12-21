// PETXANTE — configuración del Supabase local (fase 5).
// URL y clave anónima del stack local (`supabase start` en la carpeta del
// proyecto, puertos propios 54421-54427). La clave anónima está diseñada para
// ir en el cliente: todas las tablas tienen RLS por auth.uid() y la clave
// service_role NUNCA se usa en el navegador.
//
// Al publicar en Supabase Cloud o en un VPS se sustituyen estos dos valores
// por los del proyecto remoto (por ejemplo desde un config.js no versionado).

// Versión Android: el Supabase local del PC se publica SOLO dentro de la
// tailnet con `tailscale serve --bg --https=8443 http://127.0.0.1:54421`.
// El móvil debe llevar Tailscale conectado (misma cuenta) para llegar, esté
// en casa o con datos móviles. No es accesible desde Internet abierto.
export const SUPABASE_URL = 'https://florianmedler.tail08f6d7.ts.net:8443';

// Clave `anon` local (JWT con role=anon). Es la clave pública de desarrollo.
export const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';

// URL del Studio local (solo informativa para la interfaz de ajustes).
export const SUPABASE_STUDIO_URL = 'http://127.0.0.1:54423';
