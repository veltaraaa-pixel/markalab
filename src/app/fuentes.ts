import localFont from 'next/font/local'

// Fuentes del diseño nuevo, alojadas en el propio sitio (licencia OFL): no dependen de Google al compilar.
export const archivo = localFont({
  src: '../components/inicio/fuentes/archivo-variable.woff2',
  variable: '--f-archivo',
  weight: '100 900',
  display: 'swap',
  declarations: [{ prop: 'font-stretch', value: '62% 125%' }],
})

export const mono = localFont({
  src: '../components/inicio/fuentes/jetbrains-mono-variable.woff2',
  variable: '--f-mono',
  weight: '100 800',
  display: 'swap',
})
