/**
 * POST /api/asistente-taller/chat · v9.6
 *
 * Solo con sesión válida. Recibe { mensaje, historial: [{ rol: 'user'|'asistente', texto }] },
 * lo reenvía al workflow de n8n (que llama a DeepSeek) y devuelve { respuesta }.
 * Límite: 20 mensajes por minuto por sesión y 150 por sesión de demo.
 */
import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { COOKIE, frenado, leerSesion, limpiar, preguntarN8n } from '@/lib/asistente-taller'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 40

const RESPALDO = 'En este momento no puedo contestar. Intenta de nuevo en un minuto, por favor.'

export async function POST(req: Request) {
  const sesion = leerSesion(cookies().get(COOKIE)?.value)
  if (!sesion) return NextResponse.json({ ok: false, error: 'sesion' }, { status: 401 })

  if (frenado('chat:' + sesion.sid, 20, 60_000)) {
    return NextResponse.json({ ok: false, error: 'Vas muy rápido. Espera unos segundos.' }, { status: 429 })
  }
  if (frenado('total:' + sesion.sid, 150, 2 * 60 * 60_000)) {
    return NextResponse.json({ ok: false, error: 'Se terminó el límite de mensajes de esta demo.' }, { status: 429 })
  }

  let cuerpo: Record<string, unknown> = {}
  try {
    cuerpo = await req.json()
  } catch {
    return NextResponse.json({ ok: false, error: 'json' }, { status: 400 })
  }
  const mensaje = limpiar(cuerpo.mensaje, 600)
  if (!mensaje) return NextResponse.json({ ok: false, error: 'vacio' }, { status: 422 })
  const historial = (Array.isArray(cuerpo.historial) ? cuerpo.historial : [])
    .slice(-12)
    .map((m) => {
      const x = (m || {}) as Record<string, unknown>
      return { rol: x.rol === 'user' ? 'user' : 'asistente', texto: limpiar(x.texto, 600) }
    })
    .filter((m) => m.texto)

  const r = await preguntarN8n({ accion: 'chat', session_id: sesion.sid, usuario: sesion.u || '', mensaje, historial })
  const respuesta = limpiar(r?.respuesta, 2000)
  if (!respuesta) return NextResponse.json({ ok: true, respuesta: RESPALDO, respaldo: true })
  return NextResponse.json({ ok: true, respuesta })
}
