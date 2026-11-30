'use client'

// El inicio (/) trae su propio encabezado y pie. En el resto del sitio se muestran los de siempre.
import { usePathname } from 'next/navigation'

export default function OcultarEnInicio({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  if (pathname === '/') return null
  return <>{children}</>
}
