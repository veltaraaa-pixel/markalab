/** POST /api/asistente-taller/salir · v9.5 · Borra la sesión de la demo. */
import { NextResponse } from 'next/server'
import { COOKIE, opcionesCookie } from '@/lib/asistente-taller'

export const runtime = 'nodejs'

export async function POST() {
  const res = NextResponse.json({ ok: true })
  res.cookies.set(COOKIE, '', opcionesCookie(0))
  return res
}
