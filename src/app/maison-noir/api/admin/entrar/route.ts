import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { db } from '@/maison/lib/supabase/server';
import { COOKIE, crearSesion, opcionesCookie } from '@/maison/lib/admin-auth';
import { rateLimit } from '@/maison/lib/agent/run';
import { ip } from '@/maison/lib/http';

export const dynamic = 'force-dynamic';

const MENSAJES: Record<string, string> = {
  clave: 'Correo o contraseña incorrectos.', no_existe: 'Correo o contraseña incorrectos.',
  inactivo: 'Este acceso no tiene permiso para el panel.', vencido: 'Este acceso ya venció.',
  bloqueado: 'Demasiados intentos. Espera 15 minutos.',
};

/** v9.9 · Entrada al panel: valida contra markalab.demo_accesos (demo 'maison_noir' o 'todas'). */
export async function POST(req: NextRequest) {
  if (!rateLimit('maison-entrar:' + ip(req), 6, 10 * 60_000)) return NextResponse.json({ ok: false, error: MENSAJES.bloqueado }, { status: 429 });
  const { usuario, clave } = await req.json().catch(() => ({}));
  if (typeof usuario !== 'string' || typeof clave !== 'string' || !usuario.trim() || !clave) return NextResponse.json({ ok: false, error: 'Escribe tu usuario y contraseña.' }, { status: 400 });
  const { data, error } = await db().rpc('demo_acceso_validar', { p_usuario: usuario.slice(0, 80), p_clave: clave.slice(0, 200), p_demo: 'maison_noir', p_origen: 'maison_noir' });
  if (error) { console.error('[maison entrar]', error.message); return NextResponse.json({ ok: false, error: 'No se pudo validar el acceso. Intenta de nuevo.' }, { status: 502 }); }
  const r = (data ?? {}) as { ok?: boolean; motivo?: string; usuario?: string; nombre?: string };
  if (!r.ok) return NextResponse.json({ ok: false, error: MENSAJES[r.motivo ?? ''] ?? MENSAJES.clave }, { status: 401 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, crearSesion(r.usuario || usuario, r.nombre), opcionesCookie);
  return res;
}
