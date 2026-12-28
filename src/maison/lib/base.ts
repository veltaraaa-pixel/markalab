// v9.9 · Maison Noir vive dentro del sitio de MarkaLab en /maison-noir (como /soluciones-it).
// Todas las rutas internas de Maison (enlaces, fetch, redirect, router) pasan por conBase().
export const BASE = '/maison-noir';

/** Convierte una ruta de Maison ('/api/chat', '/', '/#reservar', '/admin') en la ruta real del sitio. */
export function conBase(path: string) {
  if (path === '/') return BASE;
  if (path.startsWith('/#')) return BASE + path.slice(1);
  return BASE + path;
}
