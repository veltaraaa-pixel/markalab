/** @type {import('next').NextConfig} */
const nextConfig = {
  // Compresión automática de respuestas
  compress: true,

  // Headers de seguridad para producción
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-XSS-Protection', value: '1; mode=block' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ]
  },

  images: {
    // Formatos modernos para mejor compresión
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [],
  },

  // Elimina el header "x-powered-by: Next.js"
  poweredByHeader: false,

  // Landing de Talleres: es un proyecto aparte (markalab-talleres) exportado
  // como estático en public/talleres/. Esta regla sirve su index.html en /talleres.
  // v9.2 · el sitio quedó en una sola página de inicio: las páginas anteriores redirigen a su sección
  // (así no se rompen enlaces viejos, anuncios ni lo que Google ya tenía guardado).
  async redirects() {
    return [
      { source: '/servicios', destination: '/#servicios', permanent: true },
      { source: '/nuestra-formula', destination: '/#servicios', permanent: true },
      { source: '/contacto', destination: '/#contacto', permanent: true },
      {
        source: '/diagnostico',
        destination: 'https://wa.me/525611232604?text=Hola%20MarkaLab%2C%20quiero%20agendar%20mi%20diagn%C3%B3stico%20gratuito.',
        permanent: false,
      },
    ]
  },

  async rewrites() {
    // v9.7 · Maison Noir (landing de barbería) es otra app de Vercel (Root Directory: landings/maison-noir,
    // con NEXT_PUBLIC_BASE_PATH=/maison-noir). Aquí se sirve dentro del dominio: www.markalab.com.mx/maison-noir
    const maison = (process.env.MAISON_NOIR_URL || '').replace(/\/$/, '')
    return [
      { source: '/talleres', destination: '/talleres/index.html' },
      ...(maison
        ? [
            { source: '/maison-noir', destination: `${maison}/maison-noir` },
            { source: '/maison-noir/:path*', destination: `${maison}/maison-noir/:path*` },
          ]
        : []),
    ]
  },
}

export default nextConfig
