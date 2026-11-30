'use client'

import { useEffect, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import type { WebCallSession } from 'retell-client-js-sdk'
import { motion } from 'framer-motion'
import {
  Mic, ArrowRight, Mail, CalendarDays, BarChart3,
  Video, Users, ShieldCheck, CircleCheck, Loader2, PartyPopper,
} from 'lucide-react'
import type { TurnoVoz } from '@/components/chat/KalaRetell'
import Calendario from './Calendario'
import Espacio from './Espacio'
import './demo.css'

// El SDK de Retell pesa: se carga aparte y solo en el navegador.
const KalaRetell = dynamic(() => import('@/components/chat/KalaRetell'), { ssr: false })
const cargarRetell = () => import('@/components/chat/KalaRetell')

/* ------------------------------------------------------------------ */
/*  Página de gracias                                                  */
/*  Dos cosas pasan aquí: la demo con Kala, y el agendado del          */
/*  diagnóstico con nuestro propio calendario.                         */
/* ------------------------------------------------------------------ */

type Props = { nombre: string; empresa: string }

const SIGUIENTE = [
  { icono: Mail, titulo: 'Te contactaremos', texto: 'Un especialista se pondrá en contacto contigo en las próximas 24 horas.' },
  { icono: CalendarDays, titulo: 'Agendaremos', texto: 'Coordinaremos una llamada para conocer más sobre tu negocio.' },
  { icono: BarChart3, titulo: 'Te mostraremos', texto: 'Una propuesta personalizada y cómo podemos ayudarte a generar más ventas.' },
]

const DETALLES = [
  { icono: Video, titulo: 'Google Meet', texto: 'La liga se envía después de agendar.' },
  { icono: Users, titulo: 'Con un especialista de MarkaLab', texto: 'Revisa tu negocio, tus objetivos y cómo podemos ayudarte.' },
  { icono: ShieldCheck, titulo: 'Sin compromiso', texto: 'Es una llamada cien por ciento gratuita y sin obligación.' },
]

const EN_LA_LLAMADA = [
  'Entender tu negocio y objetivos',
  'Identificar oportunidades de crecimiento',
  'Mostrarte una propuesta personalizada',
]

function leerCookie(nombre: string) {
  if (typeof document === 'undefined') return ''
  const m = document.cookie.match(new RegExp('(^| )' + nombre + '=([^;]+)'))
  try { return m ? decodeURIComponent(m[2]) : '' } catch { return '' }
}

export default function GraciasContenido({ nombre, empresa }: Props) {
  const [llamada, setLlamada] = useState<WebCallSession | null>(null)
  const [yaHablo, setYaHablo] = useState(false)
  const [errorLlamada, setErrorLlamada] = useState('')
  const [preparando, setPreparando] = useState(false)
  const moduloRetell = useRef<Awaited<ReturnType<typeof cargarRetell>> | null>(null)

  const [elegido, setElegido] = useState<{ fecha: string; hora: string } | null>(null)
  const [agendando, setAgendando] = useState(false)
  const [errorCita, setErrorCita] = useState('')
  const [confirmada, setConfirmada] = useState<{ fecha: string; hora: string } | null>(null)

  useEffect(() => {
    cargarRetell().then((m) => { moduloRetell.current = m }).catch(() => {})
  }, [])

  const hablar = async () => {
    setErrorLlamada('')
    setPreparando(true)
    try {
      const retell = moduloRetell.current ?? (await cargarRetell().catch(() => null))
      if (retell) moduloRetell.current = retell

      if (!retell || !retell.demoDisponible()) {
        setErrorLlamada(
          'La demo necesita micrófono y un navegador reciente. Escríbenos a marketing@markalab.com.mx y lo vemos por teléfono.'
        )
        return
      }

      const sesionVoz = retell.abrirLlamadaDemo(leerCookie('ml_demo_id') || 'demo', {
        name: nombre,
        business: empresa,
        nota: leerCookie('ml_demo_nota'),
      })
      setLlamada(sesionVoz)
    } catch {
      setErrorLlamada(
        'No pude abrir el micrófono. Permite el acceso desde el candado de la barra de direcciones e intenta de nuevo.'
      )
    } finally {
      setPreparando(false)
    }
  }

  const terminarLlamada = (turnos: TurnoVoz[], motivo?: string) => {
    setLlamada(null)
    if (motivo) {
      // Se cayó: no la damos por escuchada ni bajamos al calendario
      setErrorLlamada(motivo)
      return
    }
    setYaHablo(true)
    // Solo bajamos al calendario si de verdad conversó
    if (turnos.length > 1) {
      setTimeout(() => {
        document.getElementById('agendar')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 400)
    }
  }

  const agendar = async () => {
    if (!elegido) return
    setErrorCita('')
    setAgendando(true)
    try {
      const r = await fetch('/api/demo/agendar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...elegido, nota: leerCookie('ml_demo_nota') }),
      })
      const cuerpo = await r.json()
      if (!r.ok) { setErrorCita(cuerpo?.error || 'No pudimos agendar. Intenta de nuevo.'); return }
      setConfirmada(elegido)
    } catch {
      setErrorCita('No pudimos conectar. Revisa tu internet e intenta otra vez.')
    } finally {
      setAgendando(false)
    }
  }

  const fechaLegible = (f: string) =>
    new Date(f + 'T12:00:00').toLocaleDateString('es-MX', {
      weekday: 'long', day: 'numeric', month: 'long',
    })

  return (
    <div className="dm">
      <Espacio />

      {/* Gracias + la demo */}
      <section className="w pb-16 pt-32 md:pt-36">
        <div className="grid items-center gap-10 lg:grid-cols-[1fr_1.05fr]">
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <span className="mono flex items-center gap-3"><span className="h-2 w-2 rounded-full bg-[#37D67A]" /> Datos recibidos</span>
            <h1 className="caps mt-6 text-[clamp(3.6rem,9vw,8rem)]">
              ¡Gracias{nombre ? `, ${nombre}` : ''}!
            </h1>
            <p className="mt-6 max-w-lg text-lg font-light leading-relaxed text-[#EDE8E0]/70">
              Hemos recibido tus datos correctamente. Muy pronto uno de nuestros especialistas se pondrá en contacto
              contigo. Mientras tanto, Kala ya está lista para hablar contigo.
            </p>
          </motion.div>

          {/* Tarjeta de la demo */}
          <motion.div
            initial={{ opacity: 0, y: 28 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="vidrio relative overflow-hidden p-6 md:p-9"
          >
            {!llamada && (
              <div className="text-center">
                <div className="escena !min-h-[15rem]" aria-hidden="true">
                  <span className="halo !w-[18rem]" />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="kala !h-[14rem]" src="/inicio/kala-telefono.webp" alt="" />
                </div>
                <span className="mono mt-2 block !text-[#FF7A2E]">{yaHablo ? 'Demo terminada' : 'Demo en vivo'}</span>
                <h2 className="mt-3 text-2xl font-medium md:text-3xl">
                  {yaHablo ? '¿Qué te pareció?' : 'Habla con Kala'}
                </h2>
                <p className="mx-auto mt-4 max-w-lg font-light leading-relaxed text-[#EDE8E0]/65">
                  {yaHablo ? (
                    <>
                      Eso mismo es lo que instalamos dentro de {empresa || 'tu empresa'}, pero trabajando todos los
                      días y con tu base de prospectos. Si quieres ver cómo se vería en tu operación, aparta tu
                      diagnóstico aquí abajo.
                    </>
                  ) : (
                    <>
                      Te va a preguntar cómo funciona tu negocio y qué necesitas que haga un agente de voz: vender,
                      cobrar, agendar, dar seguimiento. Con eso se pone en ese papel y te lo demuestra en vivo.
                    </>
                  )}
                </p>
                {errorLlamada && (
                  <p className="mx-auto mt-5 max-w-md rounded-xl border border-[#E8621A]/30 bg-[#E8621A]/10 px-4 py-3 text-sm text-[#FFB27A]">
                    {errorLlamada}
                  </p>
                )}
                <button type="button" onClick={hablar} disabled={preparando} className="boton mt-7 w-full !py-4 !text-[.8rem]">
                  {preparando ? (
                    <><Loader2 size={18} className="animate-spin" /> Preparando…</>
                  ) : (
                    <><Mic size={18} /> {yaHablo ? 'Probar otra vez' : 'Hablar con Kala'} <ArrowRight size={18} /></>
                  )}
                </button>
                <p className="mt-4 text-xs leading-relaxed text-[#EDE8E0]/40">
                  Es por el navegador: vas a necesitar permitir el micrófono. La conversación se graba con fines de
                  demostración y puedes terminarla cuando quieras.
                </p>
              </div>
            )}

            {llamada && (
              <div className="relative h-[34rem] overflow-hidden rounded-2xl">
                <KalaRetell
                  llamada={llamada}
                  alTerminar={terminarLlamada}
                  titulo="Demo · Cold Caller"
                  nombreAgente="Kala"
                />
              </div>
            )}
          </motion.div>
        </div>

        {/* Qué sigue */}
        <div className="mt-20">
          <span className="mono">¿Qué sigue?</span>
          <div className="mt-6 grid gap-2 sm:grid-cols-3">
            {SIGUIENTE.map((paso, i) => (
              <div key={paso.titulo} className="paso">
                <b>0{i + 1}</b>
                <h3 className="mt-3 flex items-center gap-2 text-lg font-medium"><paso.icono size={17} className="text-[#FF7A2E]" />{paso.titulo}</h3>
                <p className="mt-2 text-sm font-light leading-relaxed text-[#EDE8E0]/60">{paso.texto}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Agendar */}
      <section id="agendar" className="w scroll-mt-24 pb-28 pt-4">
        <span className="mono">Agenda tu llamada</span>
        <h2 className="caps mt-5 text-[clamp(3rem,7vw,6rem)]">
          Hablemos sobre <span className="text-[#FF7A2E]">tu negocio</span>
        </h2>
        <p className="mt-5 max-w-xl text-lg font-light leading-relaxed text-[#EDE8E0]/65">
          Agenda una llamada con uno de nuestros especialistas y descubre cómo la inteligencia artificial y la
          automatización pueden trabajar en tu operación.
        </p>

        <div className="vidrio mt-10 grid gap-8 p-6 md:p-8 lg:grid-cols-[300px_1fr]">
          {/* Columna izquierda */}
          <div className="lg:border-r lg:border-[rgba(237,232,224,.1)] lg:pr-8">
            <div className="mb-6 flex items-start gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#E8621A]/15">
                <CalendarDays size={20} className="text-[#FF7A2E]" />
              </span>
              <div>
                <h3 className="text-lg font-medium leading-tight">Llamada de diagnóstico</h3>
                <p className="text-sm text-[#EDE8E0]/50">30 minutos</p>
              </div>
            </div>
            <div className="space-y-5">
              {DETALLES.map((d) => (
                <div key={d.titulo} className="flex gap-3">
                  <d.icono size={18} className="mt-0.5 shrink-0 text-[#EDE8E0]/35" />
                  <div>
                    <p className="text-sm font-medium">{d.titulo}</p>
                    <p className="text-xs leading-relaxed text-[#EDE8E0]/55">{d.texto}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-7 border-t border-[rgba(237,232,224,.1)] pt-6">
              <h4 className="mb-4 text-sm font-medium">Qué veremos en la llamada:</h4>
              <ul className="space-y-3">
                {EN_LA_LLAMADA.map((t) => (
                  <li key={t} className="flex items-start gap-2.5">
                    <CircleCheck size={17} className="mt-0.5 shrink-0 text-[#FF7A2E]" />
                    <span className="text-sm leading-snug text-[#EDE8E0]/70">{t}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Calendario o confirmación */}
          <div>
            {confirmada ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}
                className="flex h-full min-h-[22rem] flex-col items-center justify-center text-center"
              >
                <PartyPopper size={44} className="mb-4 text-[#FF7A2E]" />
                <h3 className="mb-2 text-xl font-medium">Cita confirmada</h3>
                <p className="mb-1 text-lg font-semibold capitalize text-[#FF7A2E]">{fechaLegible(confirmada.fecha)}</p>
                <p className="caps mb-5 text-5xl">{confirmada.hora} h</p>
                <p className="max-w-xs text-sm leading-relaxed text-[#EDE8E0]/55">
                  Te acabamos de mandar la confirmación por correo, con la liga de Google Meet. Nos vemos.
                </p>
              </motion.div>
            ) : (
              <>
                <Calendario valor={elegido} alElegir={setElegido} />
                {errorCita && (
                  <p className="mt-5 rounded-xl border border-[#E8621A]/30 bg-[#E8621A]/10 px-4 py-3 text-sm text-[#FFB27A]">{errorCita}</p>
                )}
                {elegido && (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-6">
                    <p className="mb-3 text-sm text-[#EDE8E0]/70">
                      Tu cita quedaría el{' '}
                      <strong className="capitalize text-[#EDE8E0]">{fechaLegible(elegido.fecha)}</strong> a las{' '}
                      <strong className="text-[#EDE8E0]">{elegido.hora}</strong>, hora de Ciudad de México.
                    </p>
                    <button type="button" onClick={agendar} disabled={agendando} className="boton w-full">
                      {agendando ? (
                        <><Loader2 size={18} className="animate-spin" /> Confirmando…</>
                      ) : (
                        <>Confirmar mi cita <ArrowRight size={18} /></>
                      )}
                    </button>
                  </motion.div>
                )}
              </>
            )}
          </div>
        </div>
        <p className="mt-6 text-center text-xs text-[#EDE8E0]/40">¿Prefieres escribirnos? marketing@markalab.com.mx</p>
      </section>
    </div>
  )
}
