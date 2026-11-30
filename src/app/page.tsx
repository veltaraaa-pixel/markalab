import type { Metadata } from 'next'
import localFont from 'next/font/local'
import Cinematica from '@/components/inicio/Cinematica'

// Inicio v9.0 · plantilla cinemática (C v4.4).
// Las secciones anteriores (Hero, ServiciosSection, FormulaSection, ResultadosSection, CtaSection)
// siguen en src/components/home por si se necesitan; ya no se usan en esta página.

// Fuentes alojadas en el propio sitio (licencia OFL): no dependen de Google al compilar.
const archivo = localFont({
  src: '../components/inicio/fuentes/archivo-variable.woff2',
  variable: '--f-archivo',
  weight: '100 900',
  display: 'swap',
  declarations: [{ prop: 'font-stretch', value: '62% 125%' }],
})
const mono = localFont({
  src: '../components/inicio/fuentes/jetbrains-mono-variable.woff2',
  variable: '--f-mono',
  weight: '100 800',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'MarkaLab | Consultora de Automatización e Inteligencia de Negocio con IA | CDMX',
  description:
    'Automatizamos procesos, atendemos a tus clientes 24/7 y convertimos tus datos en decisiones. Consultora de automatización e inteligencia de negocio con IA en CDMX. Agenda tu diagnóstico gratuito.',
}

export default function HomePage() {
  return <Cinematica fuentes={`${archivo.variable} ${mono.variable}`} />
}
