'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import DemoFormulario, { type DatosDemo } from './DemoFormulario'
import VerificarCodigo from './VerificarCodigo'
import Espacio from './Espacio'
import './demo.css'

/* ------------------------------------------------------------------ */
/*  Demo del Cold Caller · diseño nuevo (v9.2)                         */
/*  El flujo es el mismo de siempre: datos → (código si no es del      */
/*  equipo) → /demo/gracias, donde se habla con Kala.                  */
/* ------------------------------------------------------------------ */

const PASOS = [
  { titulo: 'Nos dejas tus datos', texto: 'Cuatro campos. Con eso Kala sabe a quién le habla y de qué empresa es.' },
  { titulo: 'Kala te entrevista', texto: 'Te pregunta a qué se dedica tu negocio y qué quieres que haga el agente: vender, cobrar, agendar, dar seguimiento.' },
  { titulo: 'Se pone en ese papel', texto: 'Ahí mismo te lo demuestra. Ponle las trabas que quieras: que está caro, que no tienes tiempo, que ya tienes proveedor.' },
]

const DETRAS = [
  ['Base de prospectos', 'Se arma y se valida número por número antes de marcar.'],
  ['Agenda conectada', 'La cita cae directo en el calendario de quien la va a atender.'],
  ['Reporte semanal', 'Llamadas, decisores alcanzados, citas y las objeciones del mes.'],
]

const FRASES = [
  '“Hola, te llamo de tu negocio. ¿Tienes un minuto?”',
  '“Claro, te explico cómo funciona.”',
  '“¿Te agendo mañana a las 11?”',
]

const entra = { initial: { opacity: 0, y: 28 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: '-60px' } }

export default function DemoContenido() {
  const router = useRouter()
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  // Cuando el correo no es del equipo, hay un paso intermedio de verificación
  const [pendiente, setPendiente] = useState<{ correo: string; minutos: number } | null>(null)
  const [frase, setFrase] = useState(0)

  useEffect(() => {
    const t = setInterval(() => setFrase((f) => (f + 1) % FRASES.length), 2800)
    return () => clearInterval(t)
  }, [])

  const enviar = async (formulario: DatosDemo) => {
    setError('')
    setEnviando(true)
    try {
      const respuesta = await fetch('/api/demo-cold-caller', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formulario, pagina: '/demo' }),
      })
      const cuerpo = await respuesta.json()
      if (!respuesta.ok) {
        setError(cuerpo?.error || 'No pudimos abrir la demo. Intenta de nuevo.')
        return
      }
      if (cuerpo.acceso === 'por_token') {
        setPendiente({ correo: cuerpo.correo, minutos: cuerpo.minutos || 15 })
        return
      }
      router.push('/demo/gracias')
    } catch {
      setError('No pudimos conectar. Revisa tu internet e intenta otra vez.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="dm">
      <Espacio />

      {/* Portada */}
      <section className="w grid min-h-[100svh] items-center gap-8 pb-16 pt-28 lg:grid-cols-[1.05fr_1fr]">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }}>
          <span className="mono flex items-center gap-3">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#37D67A]" /> Demo en vivo · agente de voz
          </span>
          <h1 className="caps mt-6 text-[clamp(4rem,11vw,10rem)]">
            Escúchala
            <br />
            <span className="text-[#FF7A2E]">trabajar</span>
          </h1>
          <p className="mt-7 max-w-xl text-lg font-light leading-relaxed text-[#EDE8E0]/75">
            No es un video ni una grabación. Kala te pregunta cómo funciona tu negocio y ahí mismo se pone en ese
            papel, para que escuches cómo sonaría con tus clientes.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-5">
            <a href="#desbloquear" className="boton">Empezar la demo</a>
            <span className="mono">5 a 7 minutos · solo micrófono</span>
          </div>
        </motion.div>

        <motion.div
          className="escena"
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1, delay: 0.15, ease: [0.2, 0.8, 0.2, 1] }}
          aria-hidden="true"
        >
          <span className="halo" />
          <span className="sol" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="kala" src="/inicio/kala-telefono.webp" alt="" fetchPriority="high" />
          <div className="mini-fono">
            <span className="mono !text-[.56rem] !text-white/50">Llamada con Kala</span>
            <div className="aro">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/kala/kala-cabeza.webp" alt="" />
            </div>
            <b className="block text-base font-semibold">Kala está hablando</b>
            <em className="mt-1 block min-h-[2.6em] text-xs not-italic text-white/60">{FRASES[frase]}</em>
            <div className="ondas">{Array.from({ length: 11 }, (_, i) => <span key={i} style={{ animationDuration: `${0.7 + (i % 4) * 0.15}s` }} />)}</div>
          </div>
        </motion.div>
      </section>

      {/* Cómo funciona */}
      <section className="w pb-20">
        <motion.span {...entra} className="mono block">Cómo funciona</motion.span>
        <div className="mt-6 grid gap-2 md:grid-cols-3">
          {PASOS.map((paso, i) => (
            <motion.div key={paso.titulo} {...entra} transition={{ duration: 0.6, delay: i * 0.1 }} className="paso">
              <b>0{i + 1}</b>
              <h3 className="mt-3 text-xl font-medium">{paso.titulo}</h3>
              <p className="mt-2 text-sm font-light leading-relaxed text-[#EDE8E0]/60">{paso.texto}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Formulario */}
      <section id="desbloquear" className="w scroll-mt-24 pb-24">
        <div className="grid items-start gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <motion.div {...entra} transition={{ duration: 0.7 }} className="lg:sticky lg:top-28">
            <span className="mono">Desbloquea la demo</span>
            <h2 className="caps mt-5 text-[clamp(3rem,6vw,5.2rem)]">Déjanos tus datos<br />y hablamos</h2>
            <p className="mt-6 max-w-md font-light leading-relaxed text-[#EDE8E0]/70">
              En cuanto los recibimos se abre la demo. Si nos cuentas qué hace tu negocio, Kala arranca ya en tu
              papel.
            </p>
            <ul className="mt-8 space-y-3 text-sm text-[#EDE8E0]/70">
              {['Sin costo y sin compromiso', 'Es por el navegador: no te marcamos sin avisar', 'Tus datos solo los usa MarkaLab'].map((t) => (
                <li key={t} className="flex items-center gap-3"><span className="h-1.5 w-1.5 rounded-full bg-[#E8621A]" />{t}</li>
              ))}
            </ul>
          </motion.div>

          <motion.div {...entra} transition={{ duration: 0.7, delay: 0.1 }}>
            {pendiente ? (
              <VerificarCodigo
                correo={pendiente.correo}
                minutos={pendiente.minutos}
                alVerificar={() => router.push('/demo/gracias')}
                alVolver={() => { setPendiente(null); setError('') }}
              />
            ) : (
              <DemoFormulario alEnviar={enviar} error={error} enviando={enviando} />
            )}
          </motion.div>
        </div>
      </section>

      {/* Qué hay detrás */}
      <section className="relative border-t border-[rgba(237,232,224,.12)] py-20 md:py-28">
        <div className="w">
          <motion.div {...entra} transition={{ duration: 0.7 }} className="max-w-3xl">
            <span className="mono">Qué hay detrás</span>
            <h2 className="caps mt-5 text-[clamp(2.8rem,6vw,5rem)]">La demo dura seis minutos.<br /><span className="text-[#FF7A2E]">El sistema trabaja todo el mes.</span></h2>
            <p className="mt-6 max-w-2xl font-light leading-relaxed text-[#EDE8E0]/65">
              Instalado en tu empresa, el agente sale a llamar solo dentro del horario que definas, respeta a quien pide no
              ser contactado, reintenta a quien no contestó y entrega cada lunes el reporte de qué pasó en cada llamada.
            </p>
          </motion.div>
          <div className="mt-12 grid gap-4 sm:grid-cols-3">
            {DETRAS.map(([titulo, texto], i) => (
              <motion.div key={titulo} {...entra} transition={{ duration: 0.6, delay: i * 0.1 }} className="vidrio p-6">
                <span className="mono !text-[#FF7A2E]">0{i + 1}</span>
                <h3 className="mt-3 text-lg font-medium">{titulo}</h3>
                <p className="mt-2 text-sm font-light leading-relaxed text-[#EDE8E0]/60">{texto}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
