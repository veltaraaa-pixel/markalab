/**
 * Asistente de taller · demo privada (v9.5)
 *
 * La landing de talleres (/talleres) trae un chat con tema de WhatsApp. Para usarlo hay que
 * entrar con usuario y contraseña. Aquí vive todo lo del lado del servidor:
 *
 *   - Las credenciales y los secretos salen de variables de entorno (nunca del código).
 *   - Al entrar se firma una cookie HttpOnly con HMAC: el navegador no puede fabricarla.
 *   - El chat se reenvía al workflow de n8n, que es quien llama a DeepSeek. La URL del
 *     webhook y su token tampoco llegan al navegador.
 *
 * Variables (Vercel → Settings → Environment Variables, solo servidor):
 *   ASISTENTE_TALLER_USUARIO     usuario de la demo
 *   ASISTENTE_TALLER_CLAVE       contraseña de la demo
 *   ASISTENTE_TALLER_SECRETO     texto largo al azar para firmar la sesión
 *   N8N_ASISTENTE_TALLER_URL     webhook del workflow "Asistente Taller · Demo WhatsApp"
 *   N8N_ASISTENTE_TALLER_TOKEN   el mismo TOKEN que está en el nodo "Validar entrada"
 */
import { createHmac, randomBytes, timingSafeEqual } from 'crypto'

export const COOKIE = 'ml_asistente_taller'
export const DURACION_SEG = 2 * 60 * 60 // la sesión de demo dura 2 horas

type Sesion = { sid: string; exp: number }

const b64 = (s: string) => Buffer.from(s).toString('base64url')
const desB64 = (s: string) => Buffer.from(s, 'base64url').toString('utf8')

function secreto() {
  const s = process.env.ASISTENTE_TALLER_SECRETO || ''
  return s.length >= 24 ? s : ''
}

/** ¿Están puestas las variables mínimas para que la demo funcione? */
export function configurada() {
  return Boolean(process.env.ASISTENTE_TALLER_USUARIO && process.env.ASISTENTE_TALLER_CLAVE && secreto())
}

/** Compara en tiempo constante para no dar pistas por cuánto tarda. */
function igual(a: string, b: string) {
  const ha = createHmac('sha256', 'cmp').update(a).digest()
  const hb = createHmac('sha256', 'cmp').update(b).digest()
  return timingSafeEqual(ha, hb)
}

export function credencialesValidas(usuario: string, clave: string) {
  const u = process.env.ASISTENTE_TALLER_USUARIO || ''
  const c = process.env.ASISTENTE_TALLER_CLAVE || ''
  if (!u || !c) return false
  // Se evalúan las dos siempre (sin cortocircuito).
  const okU = igual(usuario.trim().toLowerCase(), u.trim().toLowerCase())
  const okC = igual(clave, c)
  return okU && okC
}

function firmar(datos: string) {
  return createHmac('sha256', secreto()).update(datos).digest('base64url')
}

export function crearSesion(): string {
  const s: Sesion = { sid: randomBytes(12).toString('hex'), exp: Math.floor(Date.now() / 1000) + DURACION_SEG }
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
