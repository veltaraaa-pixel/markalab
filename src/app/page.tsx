import type { Metadata } from 'next'
import Cinematica from '@/components/inicio/Cinematica'

// Inicio · plantilla cinemática (C v4.4). Las fuentes se cargan en layout.tsx.

export const metadata: Metadata = {
  title: 'MarkaLab | Consultora de Automatización e Inteligencia de Negocio con IA | CDMX',
  description:
    'Automatizamos procesos, atendemos a tus clientes 24/7 y convertimos tus datos en decisiones. Consultora de automatización e inteligencia de negocio con IA en CDMX. Agenda tu diagnóstico gratuito.',
}

export default function HomePage() {
  return <Cinematica fuentes="" />
}
