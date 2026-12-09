/**
 * POST /api/asistente-taller/entrar · v9.5
 * Recibe { usuario, clave }. Si son correctos, deja la cookie firmada de la demo (2 horas).
 * Máximo 6 intentos cada 10 minutos por IP.
 */
import { NextResponse } from 'next/server'
import { COOKIE, configurada, crearSesion, credencialesValidas, frenado, ipDe, limpiar, opcionesCookie } from '@/lib/asistente-taller'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  if (!configurada()) {
    return NextResponse.json({ ok: false, error: 'La demo todavía no está configurada.' }, { status: 503 })
  }
  if (frenado('login:' + ipDe(req), 6, 10 * 60_000)) {
    return NextResponse.json({ ok: false, error: 'Demasiados intentos. Espera unos minutos.' }, { status: 429 })
  }
  let cuerpo: Record<string, unknown> = {}
  try {
    cuerpo = await req.json()
  } catch {
    return NextResponse.json({ ok: false, error: 'Petición inválida.' }, { status: 400 })
  }
  const usuario = limpiar(cuerpo.usuario, 80)
  const clave = String(cuerpo.clave ?? '').slice(0, 120)
  if (!credencialesValidas(usuario, clave)) {
    // Una pausa corta hace más lento probar contraseñas a ciegas.
    await new Promise((r) => setTimeout(r, 600))
    return NextResponse.json({ ok: false, error: 'Usuario o contraseña incorrectos.' }, { status: 401 })
  }
  const res = NextResponse.json({ ok: true })
  res.cookies.set(COOKIE, crearSesion(), opcionesCookie())
  return res
}
