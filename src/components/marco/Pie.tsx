import Link from 'next/link'
import { CORREO, DIAGNOSTICO_URL, WHATSAPP_NUMERO } from '@/lib/contacto'
import './marco.css'

// Pie del diseño nuevo (mismo contenido que el del inicio, sin la galaxia animada para que estas páginas sean ligeras).
export default function Pie() {
  return (
    <footer id="contacto" className="marco-pie">
      <div className="marco-w">
        <div className="marco-datos">
          <div><span className="marco-mono">Hablemos</span><a href={`https://wa.me/${WHATSAPP_NUMERO}`}>+52 56 1123 2604</a><a href={`mailto:${CORREO}`}>{CORREO}</a></div>
          <div><span className="marco-mono">Estudio</span><span>Jardines de la Montaña, Tlalpan</span><span>Ciudad de México</span></div>
          <div><span className="marco-mono">Empieza</span><a href={DIAGNOSTICO_URL} target="_blank" rel="noopener noreferrer">Diagnóstico gratuito →</a><Link href="/demo">Demo en vivo →</Link></div>
        </div>
        <div className="marco-marca" aria-hidden="true">MARKALAB</div>
        <div className="marco-legal marco-mono">
          <span>© 2026 MarkaLab</span>
          <Link href="/aviso-de-privacidad">Aviso de privacidad</Link>
          <a href="https://www.instagram.com/markalab_mx/" target="_blank" rel="noopener noreferrer">Instagram</a>
          <a href="https://www.facebook.com/profile.php?id=61594134230430&locale=es_LA" target="_blank" rel="noopener noreferrer">Facebook</a>
          <a href="https://www.tiktok.com/@markalab_mx" target="_blank" rel="noopener noreferrer">TikTok</a>
        </div>
      </div>
    </footer>
  )
}
