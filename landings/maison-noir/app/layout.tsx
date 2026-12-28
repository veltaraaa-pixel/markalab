import type { Metadata, Viewport } from 'next';
import './globals.css';

const site = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
const name = process.env.NEXT_PUBLIC_BUSINESS_NAME || 'Maison Noir';

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: `${name} · Barbería de autor`, template: `%s · ${name}` },
  description: 'Barbería de autor: corte, afeitado con navaja y cuidado de barba. Reserva en línea en menos de un minuto.',
  openGraph: { type: 'website', locale: 'es_MX', siteName: name, images: ['https://images.unsplash.com/photo-1773904215697-e6c21fc27ac2?auto=format&fit=crop&w=1200&q=80'] },
  robots: { index: true, follow: true },
};
export const viewport: Viewport = { themeColor: '#0B0B0A', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="preconnect" href="https://images.unsplash.com" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,400;0,6..96,600;1,6..96,400&family=Manrope:wght@400;500;600;700&display=swap" />
      </head>
      <body>{children}</body>
    </html>
  );
}
