'use client'

// El inicio (/) trae su propio encabezado y pie. En el resto del sitio se muestran los de siempre.
// v9.9 · Maison Noir (/maison-noir) es una demo con su propia marca: tampoco lleva encabezado ni pie de MarkaLab.
import { usePathname } from 'next/navigation'

export default function OcultarEnInicio({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  if (pathname === '/' || pathname?.startsWith('/maison-noir')) return null
  return <>{children}</>
}
