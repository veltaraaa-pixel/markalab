'use client'

// v9.9 · En la demo Maison Noir (/maison-noir) no se muestran el botón de WhatsApp ni Kala:
// la barbería tiene su propio chat. En el resto del sitio todo queda igual.
import { usePathname } from 'next/navigation'

export default function OcultarEnMaison({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  if (pathname?.startsWith('/maison-noir')) return null
  return <>{children}</>
}
