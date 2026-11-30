'use client'

// Inicio cinemático (v9.0): Kala en el espacio y los cuatro pilares en dos tiempos.
// El marcado se pinta en el servidor (bueno para SEO) y las animaciones arrancan en el navegador.
import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { MARCADO } from './marcado'
import { iniciarCinematica } from './animaciones'
import './cinematica.css'

export default function Cinematica({ fuentes }: { fuentes: string }) {
  const raiz = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = raiz.current
    if (!el) return
    const limpiar = iniciarCinematica(el, gsap, ScrollTrigger, Lenis)
    return () => {
      limpiar()
      el.innerHTML = MARCADO // deja el marcado como estaba (evita duplicar el diagrama si se vuelve a montar)
    }
  }, [])

  return <div ref={raiz} className={`cine ${fuentes}`} dangerouslySetInnerHTML={{ __html: MARCADO }} />
}
