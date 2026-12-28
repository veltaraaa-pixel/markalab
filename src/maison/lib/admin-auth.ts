import 'server-only';
import { createHmac, timingSafeEqual } from 'crypto';
import { cookies } from 'next/headers';

/**
 * Acceso al panel de Maison Noir (v9.9).
 * Los usuarios son los accesos de demo de MarkaLab (markalab.demo_accesos, migración 015):
 * entra quien tenga demo 'maison_noir' o 'todas'. Se valida con demo_acceso_validar y el sitio
 * firma una cookie HttpOnly con ASISTENTE_TALLER_SECRETO (variable que ya existe).
 */
export const COOKIE = 'ml_maison_admin';
export const DURACION_SEG = 12 * 60 * 60;

type Sesion = { u: string; n?: string; exp: number };
const secreto = () => { const s = process.env.ASISTENTE_TALLER_SECRETO || ''; return s.length >= 24 ? s : ''; };
const firma = (d: string) => createHmac('sha256', secreto()).update('maison:' + d).digest('base64url');

export function crearSesion(usuario: string, nombre?: string | null) {
  const d = Buffer.from(JSON.stringify({ u: usuario, n: nombre || undefined, exp: Math.floor(Date.now() / 1000) + DURACION_SEG } satisfies Sesion)).toString('base64url');
  return `${d}.${firma(d)}`;
}

export function leerSesion(valor?: string | null): Sesion | null {
  if (!valor || !secreto()) return null;
  const [d, f] = valor.split('.');
  if (!d || !f) return null;
  const a = Buffer.from(f), b = Buffer.from(firma(d));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try { const s = JSON.parse(Buffer.from(d, 'base64url').toString('utf8')) as Sesion; return s.exp > Date.now() / 1000 ? s : null; } catch { return null; }
}

export const opcionesCookie = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' as const, path: '/maison-noir', maxAge: DURACION_SEG };

/** Devuelve el administrador conectado ({ email, nombre }) o null. */
export async function getAdmin() {
  const s = leerSesion((await cookies()).get(COOKIE)?.value);
  return s ? { email: s.u, nombre: s.n ?? null } : null;
}
