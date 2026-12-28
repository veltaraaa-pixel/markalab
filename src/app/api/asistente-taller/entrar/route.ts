/**
 * POST /api/asistente-taller/entrar · v9.6
 * Recibe { usuario, clave } y se los pregunta al workflow de n8n, que los valida contra
 * markalab.demo_accesos en Supabase. Si son correctos, deja la cookie firmada de la demo (2 horas).
 * Máximo 6 intentos cada 10 minutos por IP (la base además bloquea un usuario tras 8 fallos).
 */
import { NextResponse } from 'next/server'
import { COOKIE, configurada, crearSesion, frenado, ipDe, limpiar, opcionesCookie, preguntarN8n } from '@/lib/asistente-taller'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const MENSAJES: Record<string, string> = {
  clave: 'Usuario o contraseña incorrectos.',
  no_existe: 'Usuario o contraseña incorrectos.',
  inactivo: 'Este acceso está desactivado. Pide uno nuevo a MarkaLab.',
  vencido: 'Este acceso ya venció. Pide uno nuevo a MarkaLab.',
  bloqueado: 'Demasiados intentos con este usuario. Espera 15 minutos.',
}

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
  const usuario = limpiar(cuerpo.usuario, 60).toLowerCase()
  const clave = String(cuerpo.clave ?? '').slice(0, 120)
  if (!usuario || !clave) return NextResponse.json({ ok: false, error: 'Escribe tu usuario y tu contraseña.' }, { status: 422 })

  const r = await preguntarN8n({ accion: 'entrar', usuario, clave }, 20_000)
  if (!r) return NextResponse.json({ ok: false, error: 'No pudimos validar tu acceso. Intenta en un minuto.' }, { status: 503 })
  if (r.ok !== true) {
    await new Promise((x) => setTimeout(x, 400))
    const motivo = String(r.motivo || '')
    const error = MENSAJES[motivo] || 'No pudimos validar tu acceso. Intenta en un minuto.'
    return NextResponse.json({ ok: false, error }, { status: motivo in MENSAJES ? 401 : 503 })
  }

  const res = NextResponse.json({ ok: true, nombre: limpiar(r.nombre, 80) })
  res.cookies.set(COOKIE, crearSesion(usuario), opcionesCookie())
  return res
}
