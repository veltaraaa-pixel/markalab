/**
 * Asistente de taller · demo privada (v9.6)
 *
 * La landing de talleres (/talleres) trae un chat con tema de WhatsApp. Para usarlo hay que
 * entrar con usuario y contraseña.
 *
 *   - Los usuarios viven en Supabase (markalab.demo_accesos, migración 015), con la contraseña
 *     guardada como huella bcrypt. Quien valida es el workflow de n8n; el sitio solo pregunta.
 *   - Al entrar, el sitio firma una cookie HttpOnly con HMAC: el navegador no puede fabricarla.
 *   - La URL del webhook y su token nunca llegan al navegador.
 *
 * Variables (Vercel → Settings → Environment Variables, solo servidor):
 *   N8N_ASISTENTE_TALLER_URL     webhook del workflow "Asistente Taller · Demo WhatsApp v1.1"
 *   N8N_ASISTENTE_TALLER_TOKEN   el mismo TOKEN que está en el nodo "[TALLER] Validar entrada"
 *   ASISTENTE_TALLER_SECRETO     texto largo al azar para firmar la sesión
 */
import { createHmac, randomBytes, timingSafeEqual } from 'crypto'

export const COOKIE = 'ml_asistente_taller'
export const DURACION_SEG = 2 * 60 * 60 // la sesión de demo dura 2 horas

type Sesion = { sid: string; exp: number; u?: string }

const b64 = (s: string) => Buffer.from(s).toString('base64url')
const desB64 = (s: string) => Buffer.from(s, 'base64url').toString('utf8')

function secreto() {
  const s = process.env.ASISTENTE_TALLER_SECRETO || ''
  return s.length >= 24 ? s : ''
}

/** ¿Están puestas las variables mínimas para que la demo funcione? */
export function configurada() {
  return Boolean(process.env.N8N_ASISTENTE_TALLER_URL && process.env.N8N_ASISTENTE_TALLER_TOKEN && secreto())
}

/** Llama al workflow de n8n (acción 'entrar' o 'chat'). Devuelve el JSON o null si no contestó. */
export async function preguntarN8n(cuerpo: Record<string, unknown>, ms = 35_000): Promise<Record<string, unknown> | null> {
  const url = process.env.N8N_ASISTENTE_TALLER_URL
  if (!url) return null
  const corte = new AbortController()
  const reloj = setTimeout(() => corte.abort(), ms)
  try {
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-markalab-token': process.env.N8N_ASISTENTE_TALLER_TOKEN || '' },
      body: JSON.stringify({ ...cuerpo, origen: 'landing_talleres' }),
      signal: corte.signal,
      cache: 'no-store',
    })
    const datos = await r.json().catch(() => null)
    const item = Array.isArray(datos) ? datos[0] : datos
    return item && typeof item === 'object' ? (item as Record<string, unknown>) : null
  } catch (e) {
    console.error('[asistente-taller] n8n no respondió', e)
    return null
  } finally {
    clearTimeout(reloj)
  }
}

function firmar(datos: string) {
  return createHmac('sha256', secreto()).update(datos).digest('base64url')
}

export function crearSesion(usuario = ''): string {
  const s: Sesion = { sid: randomBytes(12).toString('hex'), exp: Math.floor(Date.now() / 1000) + DURACION_SEG, u: usuario.slice(0, 60) }
  const datos = b64(JSON.stringify(s))
  return `${datos}.${firmar(datos)}`
}

export function leerSesion(valor: string | undefined): Sesion | null {
  if (!valor || !secreto()) return null
  const [datos, firma] = valor.split('.')
  if (!datos || !firma) return null
  const esperada = firmar(datos)
  if (firma.length !== esperada.length || !timingSafeEqual(Buffer.from(firma), Buffer.from(esperada))) return null
  try {
    const s = JSON.parse(desB64(datos)) as Sesion
    if (!s.sid || typeof s.exp !== 'number' || s.exp < Date.now() / 1000) return null
    return s
  } catch {
    return null
  }
}

/** Opciones de la cookie: solo el servidor la lee, viaja solo por https en producción. */
export function opcionesCookie(maxAge = DURACION_SEG) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge,
  }
}

/* Frenos por IP (en memoria, por instancia): suficientes para una demo. */
const intentos = new Map<string, number[]>()
export function frenado(clave: string, max: number, ventanaMs: number) {
  const ahora = Date.now()
  const lista = (intentos.get(clave) || []).filter((t) => ahora - t < ventanaMs)
  lista.push(ahora)
  intentos.set(clave, lista)
  if (intentos.size > 5000) intentos.clear()
  return lista.length > max
}

export const ipDe = (req: Request) => (req.headers.get('x-forwarded-for') || 'local').split(',')[0].trim()

export const limpiar = (v: unknown, max: number) =>
  String(v ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ' ')
    .trim()
    .slice(0, max)
