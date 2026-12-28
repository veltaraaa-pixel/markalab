/** GET /api/asistente-taller/estado · v9.5 · Dice si el navegador ya tiene una sesión válida. */
import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { COOKIE, configurada, leerSesion } from '@/lib/asistente-taller'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  const s = leerSesion(cookies().get(COOKIE)?.value)
  return NextResponse.json({ ok: true, configurada: configurada(), dentro: Boolean(s) }, { headers: { 'Cache-Control': 'no-store' } })
}
