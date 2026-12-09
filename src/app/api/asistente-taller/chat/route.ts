/**
 * POST /api/asistente-taller/chat · v9.5
 *
 * Solo con sesión válida. Recibe { mensaje, historial: [{ rol: 'user'|'asistente', texto }] },
 * lo reenvía al workflow de n8n (que llama a DeepSeek) y devuelve { respuesta }.
 * Límite: 20 mensajes por minuto por sesión y 150 por sesión de demo.
 */
import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { COOKIE, frenado, leerSesion, limpiar } from '@/lib/asistente-taller'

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

  const url = process.env.N8N_ASISTENTE_TALLER_URL
  const token = process.env.N8N_ASISTENTE_TALLER_TOKEN || ''
  if (!url) {
    console.error('[asistente-taller] Falta N8N_ASISTENTE_TALLER_URL')
    return NextResponse.json({ ok: true, respuesta: RESPALDO, respaldo: true })
  }

  const corte = new AbortController()
  const reloj = setTimeout(() => corte.abort(), 35_000)
  try {
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-markalab-token': token },
      body: JSON.stringify({ session_id: sesion.sid, mensaje, historial, origen: 'landing_talleres' }),
      signal: corte.signal,
      cache: 'no-store',
    })
    const datos = await r.json().catch(() => ({}))
    const item = Array.isArray(datos) ? datos[0] : datos
    const respuesta = limpiar(item?.respuesta, 2000)
    if (!r.ok || !respuesta) return NextResponse.json({ ok: true, respuesta: RESPALDO, respaldo: true })
    return NextResponse.json({ ok: true, respuesta })
  } catch (e) {
    console.error('[asistente-taller] n8n no respondió', e)
    return NextResponse.json({ ok: true, respuesta: RESPALDO, respaldo: true })
  } finally {
    clearTimeout(reloj)
  }
}
