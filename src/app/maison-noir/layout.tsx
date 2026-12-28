import type { Metadata, Viewport } from 'next';
import '@/maison/maison.css';

// v9.9 · Maison Noir (demo de barbería) dentro del sitio de MarkaLab. Es una demo: no se indexa en Google.
export const metadata: Metadata = {
  title: { absolute: 'Maison Noir · Barbería de autor', template: '%s · Maison Noir' },
  description: 'Barbería de autor: corte, afeitado con navaja y cuidado de barba. Reserva en línea en menos de un minuto.',
  openGraph: { type: 'website', locale: 'es_MX', siteName: 'Maison Noir', images: ['https://images.unsplash.com/photo-1773904215697-e6c21fc27ac2?auto=format&fit=crop&w=1200&q=80'] },
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: '#0B0B0A' };

export default function MaisonLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="maison-noir">
      <link rel="preconnect" href="https://images.unsplash.com" />
      {/* eslint-disable-next-line @next/next/no-page-custom-font */}
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,400;0,6..96,600;1,6..96,400&family=Manrope:wght@400;500;600;700&display=swap" />
      {children}
    </div>
  );
}
