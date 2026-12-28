// v1.2 · Ruta base cuando el sitio se sirve dentro de otro dominio (por ejemplo www.markalab.com.mx/maison-noir).
// Next.js antepone basePath a <Link>, router y redirect(), pero NO a fetch() ni a <a href> normales: para esos se usa conBase().
export const BASE = (process.env.NEXT_PUBLIC_BASE_PATH || '').replace(/\/$/, '');

/** Convierte una ruta del sitio ('/api/chat', '/', '/#reservar') en la ruta real con la base. */
export function conBase(path: string) {
  if (path === '/') return BASE || '/';
  if (path.startsWith('/#')) return (BASE || '') + (BASE ? path.slice(1) : path);
  return BASE + path;
}
