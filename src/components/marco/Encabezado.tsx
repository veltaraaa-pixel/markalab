'use client'

// Encabezado del diseño nuevo para las páginas que no son el inicio (demo, aviso, soluciones IT).
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { DIAGNOSTICO_URL } from '@/lib/contacto'
import './marco.css'

export default function Encabezado() {
  const [solido, setSolido] = useState(false)
  useEffect(() => {
    const alMover = () => setSolido(window.scrollY > 24)
    alMover()
    window.addEventListener('scroll', alMover, { passive: true })
    return () => window.removeEventListener('scroll', alMover)
  }, [])

  return (
    <header className={`marco-enc${solido ? ' solido' : ''}`}>
      <div className="marco-w marco-nav">
        <Link href="/" aria-label="MarkaLab, inicio">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-markalab-claro.png" alt="MarkaLab" width={113} height={30} />
        </Link>
        <nav className="marco-mono" aria-label="Principal">
          <Link href="/#servicios">Servicios</Link>
          <Link href="/demo">Demo en vivo</Link>
          <a href="#contacto">Contacto</a>
        </nav>
        <a className="marco-mono marco-pildora" href={DIAGNOSTICO_URL} target="_blank" rel="noopener noreferrer">
          Diagnóstico
        </a>
      </div>
    </header>
  )
}
