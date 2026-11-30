'use client'

import { useEffect, useRef, useState } from 'react'
import { RetellClient } from 'retell-client-js-sdk'
import type { WebCallSession, LiveCallUtterance, SessionHooks } from 'retell-client-js-sdk'

/* ------------------------------------------------------------------ */
/*  Modo voz con Retell                                                */
/*  Retell escucha, piensa y habla en flujo continuo, como una llamada.*/
/*                                                                     */
/*  Dos usos del mismo componente:                                     */
/*  · Kala, la asistente del sitio (abrirLlamada)                      */
/*  · la demo del Cold Caller (abrirLlamadaDemo), con su propio agente */
/*    y los datos que el visitante acaba de dejar en el formulario     */
/* ------------------------------------------------------------------ */

const PUBLIC_KEY = process.env.NEXT_PUBLIC_RETELL_PUBLIC_KEY || ''
const AGENT_ID = process.env.NEXT_PUBLIC_RETELL_AGENT_ID || ''
const AGENT_DEMO_ID = process.env.NEXT_PUBLIC_RETELL_AGENT_DEMO_ID || ''

function navegadorListo() {
  if (typeof window === 'undefined') return false
  return !!navigator.mediaDevices?.getUserMedia
}

export function retellDisponible() {
  return navegadorListo() && !!PUBLIC_KEY && !!AGENT_ID
}

export function demoDisponible() {
  return navegadorListo() && !!PUBLIC_KEY && !!AGENT_DEMO_ID
}

export type TurnoVoz = { rol: 'user' | 'agent'; texto: string }

/* Los eventos de la llamada llegan a este puente; el componente se conecta a
   él cuando se monta. Así no se pierde ningún evento que llegue antes. */
type Puente = {
  estado?: (s: string) => void
  transcript?: (t: LiveCallUtterance[]) => void
  habla?: (si: boolean) => void
  audio?: (m: Float32Array) => void
  fin?: () => void
  error?: (e: Error) => void
}
const puente: Puente = {}

/* Retell puede fallar antes de que el componente alcance a montarse, y ese
   evento se perdía: por eso la llamada se cerraba sola y sin explicación.
   Ahora se guardan en cola y el componente los consume al montar. */
type Evento = { tipo: keyof Puente; dato: unknown }
let cola: Evento[] = []

function emitir(tipo: keyof Puente, dato?: unknown) {
  const fn = puente[tipo] as ((d: unknown) => void) | undefined
  if (fn) fn(dato)
  else cola.push({ tipo, dato })
}

export function vaciarCola() {
  const pendientes = cola
  cola = []
  pendientes.forEach(({ tipo, dato }) => {
    const fn = puente[tipo] as ((d: unknown) => void) | undefined
    fn?.(dato)
  })
}

let cliente: RetellClient | null = null

function hooks(): SessionHooks {
  return {
    onStatus: (s) => emitir('estado', s),
    onTranscript: (t) => emitir('transcript', t),
    onAgentStartTalking: () => emitir('habla', true),
    onAgentStopTalking: () => emitir('habla', false),
    onAudio: (m) => emitir('audio', m),
    onEnd: () => emitir('fin'),
    onError: (e) => { console.error('[Kala] Retell devolvió un error:', e); emitir('error', e) },
  }
}

function ahoraCDMX() {
  return new Date().toLocaleString('es-MX', { timeZone: 'America/Mexico_City' })
}

/* Se llama DENTRO del toque al micrófono: los navegadores solo permiten
   abrir el micrófono y reproducir audio a partir de una acción del usuario. */
export function abrirLlamada(sesion: string, token: string): WebCallSession {
  if (!cliente) cliente = new RetellClient({ key: PUBLIC_KEY })
  return cliente.createWebCall({
    agent_id: AGENT_ID,
    metadata: { session_id: sesion, token, pagina: window.location.pathname },
    retell_llm_dynamic_variables: { pagina: window.location.pathname, fecha_hora: ahoraCDMX() },
    transcript: true,
    audio: { emitRawAudioSamples: true },
    hooks: hooks(),
  })
}

/* Demo del Cold Caller. Las variables salen del formulario que la persona
   acaba de llenar: Kala la saluda por su nombre y sabe de qué empresa es.
   Lo demás (el giro, el papel que debe jugar) lo pregunta en la llamada. */
export function abrirLlamadaDemo(
  sesion: string,
  variables: Record<string, string>
): WebCallSession {
  if (!cliente) cliente = new RetellClient({ key: PUBLIC_KEY })
  const limpias: Record<string, string> = {}
  Object.entries(variables).forEach(([clave, valor]) => {
    limpias[clave] = String(valor ?? '').slice(0, 600)
  })
  return cliente.createWebCall({
    agent_id: AGENT_DEMO_ID,
    metadata: { session_id: sesion, demo: 'cold_caller', pagina: window.location.pathname },
    retell_llm_dynamic_variables: { ...limpias, fecha_hora: ahoraCDMX() },
    transcript: true,
    audio: { emitRawAudioSamples: true },
    hooks: hooks(),
  })
}

/* ------------------------------------------------------------------ */
type Estado = 'conectando' | 'escuchando' | 'hablando' | 'error'

type Props = {
  llamada: WebCallSession
  /** motivo llega con texto solo cuando la llamada se cayó por un error */
  alTerminar: (turnos: TurnoVoz[], motivo?: string) => void
  /** Encabezado de la pantalla. Por omisión, el de Kala. */
  titulo?: string
  /** Nombre que aparece en "X está hablando". */
  nombreAgente?: string
}

export default function KalaRetell({
  llamada,
  alTerminar,
  titulo = 'Llamada con Kala',
  nombreAgente = 'Kala',
}: Props) {
  const [estado, setEstado] = useState<Estado>('conectando')
  const [subtitulo, setSubtitulo] = useState('')
  const [aviso, setAviso] = useState('')
  const [silenciado, setSilenciado] = useState(false)

  const anillo = useRef<HTMLDivElement>(null)
  const turnos = useRef<TurnoVoz[]>([])
  const cerrado = useRef(false)
  const hablaPorEvento = useRef(false)
  const nivelSuave = useRef(0)

  const motivo = useRef<string>('')

  const terminar = () => {
    if (cerrado.current) return
    cerrado.current = true
    alTerminar(turnos.current, motivo.current || undefined)
  }

  useEffect(() => {
    puente.estado = (s) => {
      if (s === 'live') setEstado('escuchando')
      if (s === 'ended') terminar()
    }
    puente.transcript = (t) => {
      const habladas = t.filter((u): u is LiveCallUtterance & { role: 'agent' | 'user'; content: string } =>
        (u.role === 'agent' || u.role === 'user') && typeof (u as { content?: unknown }).content === 'string')
      turnos.current = habladas.map((u) => ({ rol: u.role, texto: u.content }))
      const ultimo = habladas[habladas.length - 1]
      if (ultimo) setSubtitulo(ultimo.content)
    }
    puente.habla = (si) => {
      hablaPorEvento.current = true
      setEstado(si ? 'hablando' : 'escuchando')
    }
    puente.audio = (muestras) => {
      let s = 0
      for (let i = 0; i < muestras.length; i++) s += muestras[i] * muestras[i]
      const rms = Math.sqrt(s / Math.max(muestras.length, 1))
      nivelSuave.current = nivelSuave.current * 0.7 + Math.min(rms * 6, 1) * 0.3
      anillo.current?.style.setProperty('--nivel', nivelSuave.current.toFixed(3))
      if (!hablaPorEvento.current) setEstado(nivelSuave.current > 0.08 ? 'hablando' : 'escuchando')
    }
    puente.fin = () => terminar()
    puente.error = (e) => {
      const m = String(e?.message || '').toLowerCase()
      setEstado('error')
      setAviso(m.includes('permission') || m.includes('notallowed')
        ? 'Necesito permiso para usar tu micrófono. Puedes darlo desde el candado de la barra de direcciones.'
        : 'No pude conectar la llamada. Intenta de nuevo en un momento.')
      setTimeout(terminar, 2600)
    }
    if (llamada.status === 'live') setEstado('escuchando')
    if (llamada.status === 'ended') terminar()

    return () => {
      Object.keys(puente).forEach((k) => { delete (puente as Record<string, unknown>)[k] })
      if (llamada.status !== 'ended') llamada.end().catch(() => {})
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const alternarSilencio = () => {
    if (silenciado) llamada.unmute(); else llamada.mute()
    setSilenciado(!silenciado)
  }

  const colgar = () => { llamada.end().catch(() => {}); terminar() }

  const TEXTO: Record<Estado, string> = {
    conectando: 'Conectando…',
    escuchando: silenciado ? 'Micrófono en silencio' : 'Te escucho…',
    hablando: `${nombreAgente} está hablando`,
    error: '',
  }

  return (
    <div
      onClick={() => { llamada.startAudioPlayback().catch(() => {}) }}
      className="kala-rt-fondo absolute inset-0 z-10 flex flex-col items-center justify-between px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] pt-8 text-white"
    >
      <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-white/45">{titulo}</p>

      <div className="flex flex-col items-center">
        {/* La Kala nueva (pose 3D al teléfono) dentro del anillo que late con su voz */}
        <div ref={anillo} className={`kala-rt-anillo kala-rt-${estado} relative h-44 w-44 rounded-full`}>
          <span className="kala-rt-halo" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/inicio/kala-telefono.webp" alt="Kala" className="kala-rt-pose" />
        </div>
        <p className="mt-6 min-h-[1.5rem] text-base font-semibold" aria-live="polite">{aviso || TEXTO[estado]}</p>
        <p className="mt-2 line-clamp-3 min-h-[3.75rem] max-w-[18rem] text-center text-sm text-white/60">{subtitulo}</p>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button" onClick={alternarSilencio} disabled={estado === 'conectando' || estado === 'error'}
          aria-label={silenciado ? 'Activar micrófono' : 'Silenciar micrófono'}
          className="grid h-11 w-11 place-items-center rounded-full bg-white/10 transition-colors hover:bg-white/20 disabled:opacity-40"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-5 w-5" aria-hidden="true">
            <rect x="9" y="2" width="6" height="12" rx="3" />
            <path d="M5 10a7 7 0 0 0 14 0M12 17v4" />
            {silenciado && <path d="M3 3l18 18" />}
          </svg>
        </button>
        <button
          type="button" onClick={colgar}
          className="flex items-center gap-2 rounded-full bg-[#E5484D] px-6 py-2.5 text-sm font-semibold transition-colors hover:bg-[#c93b40]"
        >
          Terminar
        </button>
      </div>

      <style jsx global>{`
        .kala-rt-fondo{
          background:
            radial-gradient(1px 1px at 12% 18%,#fff,transparent),radial-gradient(1px 1px at 78% 12%,#dfe6ff,transparent),
            radial-gradient(1.4px 1.4px at 88% 64%,#fff,transparent),radial-gradient(1px 1px at 22% 78%,#ffe7d2,transparent),
            radial-gradient(1px 1px at 55% 30%,#fff,transparent),radial-gradient(1.2px 1.2px at 35% 52%,#dfe6ff,transparent),
            radial-gradient(ellipse 70% 45% at 50% 42%,rgba(232,98,26,.22),transparent 70%),
            linear-gradient(#0B0C12,#121730 60%,#0B0C12);
        }
        .kala-rt-anillo{ --nivel:0; }
        .kala-rt-halo{ position:absolute; inset:-30%; border-radius:9999px; background:radial-gradient(circle,rgba(255,122,46,.35),transparent 65%); }
        .kala-rt-pose{ position:absolute; left:50%; bottom:-6%; height:128%; width:auto; max-width:none; transform:translateX(-50%);
          filter:drop-shadow(0 18px 24px rgba(0,0,0,.55)); animation:kala-rt-flota 4s ease-in-out infinite; }
        @keyframes kala-rt-flota{ 50%{ transform:translateX(-50%) translateY(-6px) } }
        .kala-rt-anillo::before{
          content:""; position:absolute; inset:-6px; border-radius:9999px;
          border:3px solid #E8621A; opacity:.9;
          transform:scale(calc(1 + var(--nivel) * .25)); transition:transform .08s linear;
        }
        .kala-rt-conectando::before{ border-style:dashed; animation:kala-rt-giro 1.6s linear infinite; }
        .kala-rt-escuchando::before{ animation:kala-rt-respira 2.4s ease-in-out infinite; }
        .kala-rt-error::before{ opacity:.35; }
        @keyframes kala-rt-giro{ to{ transform:rotate(360deg) } }
        @keyframes kala-rt-respira{ 0%,100%{ transform:scale(1) } 50%{ transform:scale(1.04) } }
        @media (prefers-reduced-motion:reduce){ .kala-rt-anillo::before,.kala-rt-pose{ animation:none !important; } }
      `}</style>
    </div>
  )
}
