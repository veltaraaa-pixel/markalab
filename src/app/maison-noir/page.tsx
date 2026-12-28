import { getCatalog } from '@/maison/lib/bookings';
import { conBase } from '@/maison/lib/base';
import { env } from '@/maison/lib/env';
import { img } from '@/maison/lib/img';
import Effects from '@/maison/components/site/Effects';
import { Split } from '@/maison/components/site/Split';
import { BeforeAfter, Carousel, Gallery } from '@/maison/components/site/Widgets';
import { BookingProvider } from '@/maison/components/site/Booking';
import Chat from '@/maison/components/site/Chat';

export const revalidate = 60;

const DAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const money = (n: number) => `$${Number(n).toLocaleString('es-MX')}`;
const Arrow = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
const G = { interior: '1773904215697-e6c21fc27ac2', chair: '1503951914875-452162b0f3f1', mirror: '1702865272115-5afdbae975af', brick: '1675599193990-33d71150902b', beard: '1494873446894-adbfecfc407a', classic: '1621645582931-d1d3e6564943', fade: '1634480257305-7f4ca3582e6a', cut: '1634484144058-fbe30f770ca1' };

export default async function Home() {
  // Si la base de datos no responde (por ejemplo durante el build), la página se muestra sin catálogo y se regenera sola en 60 s.
  const { services, staff, hours } = await getCatalog().catch((e) => { console.error('[home] catálogo', e.message); return { services: [], staff: [], hours: [] }; });
  const hoursText = [1, 2, 3, 4, 5, 6, 0].map((d) => { const h = hours.find((x) => x.weekday === d); return { d: DAYS[d], t: h?.open_time ? `${h.open_time.slice(0, 5)} – ${h.close_time!.slice(0, 5)}` : 'Cerrado' }; });
  const ld = {
    '@context': 'https://schema.org', '@type': 'BarberShop', name: env.businessName, url: env.siteUrl, telephone: env.phone, address: env.address, image: img(G.interior, 1200),
    openingHoursSpecification: hours.filter((h) => h.open_time).map((h) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][h.weekday], opens: h.open_time!.slice(0, 5), closes: h.close_time!.slice(0, 5) })),
  };

  return (
    <BookingProvider services={services.map(({ id, name, description, duration_min, price_mxn, image_id }) => ({ id, name, description, duration_min, price_mxn: Number(price_mxn), image_id }))} staff={staff.map(({ id, name, specialty, image_id }) => ({ id, name, specialty, image_id }))} tz={env.tz} whatsapp={env.whatsapp}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <div className="progress" aria-hidden="true" />
      <Effects />
      <header className="hdr"><div className="wrap">
        <a className="logo" href="#">MAISON <i>Noir</i></a>
        <nav aria-label="Principal"><a href="#casa">La casa</a><a href="#servicios">Servicios</a><a href="#barberos">Barberos</a><a href="#galeria">Galería</a><a href="#contacto">Contacto</a></nav>
        <a className="btn" href="#reservar" data-book>Reservar</a>
      </div></header>

      <main>
        <section className="hero" aria-label="Portada">
          <div data-slides aria-hidden="true">
            <div className="slide on"><img src={img(G.interior, 2000)} alt="" fetchPriority="high" /></div>
            <div className="slide"><img src={img(G.chair, 2000)} alt="" /></div>
            <div className="slide"><img src={img(G.mirror, 2000)} alt="" /></div>
          </div>
          <div className="wrap">
            <div>
              <div className="eyebrow" data-reveal>Barbería de autor</div>
              <Split as="h1" parts={['El ritual del ', { em: 'caballero' }, ' moderno.']} />
              <p data-reveal style={{ ['--d' as string]: '.5s' }}>Corte, navaja y toalla caliente en un salón donde el tiempo se detiene. Una experiencia, no una cita más.</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, ['--d' as string]: '.7s' }} data-reveal>
                <a className="btn" href="#reservar" data-book data-magnet>Reservar mi silla <Arrow /></a>
                <a className="btn ghost" href="#servicios">Ver servicios</a>
              </div>
            </div>
            <div className="rate" data-reveal="zoom" style={{ ['--d' as string]: '.9s' }}><b>[4.9]</b><div><div style={{ color: 'var(--accent)', letterSpacing: 4 }}>★★★★★</div><div style={{ fontSize: 14, color: 'var(--muted)' }}>[N] reseñas en Google</div></div></div>
          </div>
          <span className="scrollhint" aria-hidden="true" />
        </section>

        <div className="mq" aria-hidden="true"><div>{[...services, ...services].map((s, i) => <span key={i}>{s.name}</span>)}</div></div>

        <section id="casa"><div className="wrap about">
          <div className="stack">
            <div className="a zoom" data-reveal="left"><img src={img(G.beard, 1200)} alt="Barbero recortando una barba con tijera" loading="lazy" data-parallax=".06" /></div>
            <div className="b zoom" data-reveal style={{ ['--d' as string]: '.3s' }}><img src={img(G.classic, 900)} alt="Silla de barbero clásica" loading="lazy" /></div>
          </div>
          <div>
            <div className="eyebrow" data-reveal>La casa</div>
            <Split className="h2" parts={['Oficio, calma y ', { em: 'detalle' }, '.']} />
            <p style={{ color: 'var(--muted)', fontSize: 18, margin: '28px 0 0' }} data-reveal>Cada servicio empieza con una conversación y termina con el acabado perfecto. Productos de primera, herramientas esterilizadas y barberos que dominan el oficio.</p>
            <div className="stats">
              <div data-reveal><b data-count="12">0</b><span>Años de oficio [EDITAR]</span></div>
              <div data-reveal style={{ ['--d' as string]: '.15s' }}><b><span data-count="15">0</span>k</b><span>Clientes [EDITAR]</span></div>
              <div data-reveal style={{ ['--d' as string]: '.3s' }}><b data-count="4.9">0</b><span>Calificación [EDITAR]</span></div>
            </div>
          </div>
        </div></section>

        <section id="servicios" style={{ background: 'var(--surface)' }}><div className="wrap">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 24, marginBottom: 56 }}>
            <div><div className="eyebrow" data-reveal>Carta de servicios</div><Split className="h2" parts={['Elige tu ', { em: 'ritual' }, '.']} /></div>
            <p style={{ color: 'var(--muted)', maxWidth: 380, margin: 0 }} data-reveal>Pasa el cursor sobre cada servicio para verlo. Toca la flecha para reservarlo.</p>
          </div>
          {services.map((s, i) => (
            <div key={s.id} className="svc-row" data-preview={s.image_id ?? ''} data-reveal>
              <span className="n">{String(i + 1).padStart(2, '0')}</span>
              <div><h3>{s.name}</h3><p>{s.description} · {s.duration_min} min</p></div>
              <span className="pr">{money(s.price_mxn)}</span>
              <button className="bk" data-book data-svc={s.id} aria-label={`Reservar ${s.name}`}>→</button>
            </div>
          ))}
        </div></section>

        <section><div className="wrap cmp">
          <BeforeAfter before={{ src: img(G.cut, 1200), alt: 'Corte clásico' }} after={{ src: img(G.fade, 1200), alt: 'Corte con fade' }} labels={['Clásico', 'Fade']} />
          <div>
            <div className="eyebrow" data-reveal>Encuentra tu estilo</div>
            <Split className="h2" parts={['Desliza y ', { em: 'compara' }, '.']} />
            <p style={{ color: 'var(--muted)', fontSize: 18, margin: '24px 0 36px' }} data-reveal>¿Clásico o moderno? Arrastra la línea y, si no te decides, tu barbero te asesora antes de empezar.</p>
            <a className="btn" href="#reservar" data-book data-magnet data-reveal>Agendar asesoría</a>
          </div>
        </div></section>

        <section id="barberos" style={{ background: 'var(--surface)' }}><div className="wrap">
          <div className="eyebrow" data-reveal>Los maestros</div>
          <Split className="h2" parts={['Manos que ', { em: 'saben' }, '.']} />
          <div className="team">
            {staff.map((t, i) => (
              <article key={t.id} className="mem" data-reveal style={{ ['--d' as string]: `${i * 0.15}s` }}>
                <img src={img(t.image_id, 900)} alt={`${t.name}, ${t.specialty}`} loading="lazy" />
                <div className="info"><h3>{t.name}</h3><p>{t.specialty}</p><button className="link" data-book data-pro={t.id}>Reservar con {t.name.split(' ')[0]}</button></div>
              </article>
            ))}
          </div>
        </div></section>

        <section id="galeria"><div className="wrap">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 24 }}>
            <div><div className="eyebrow" data-reveal>Galería</div><Split className="h2" parts={['El trabajo ', { em: 'habla' }, '.']} /></div>
            <a className="btn ghost" href={`https://instagram.com/${env.instagram}`} target="_blank" rel="noopener" data-reveal>Síguenos en @{env.instagram}</a>
          </div>
          <Gallery photos={[['interior', 'Interior de la barbería'], ['fade', 'Corte en proceso'], ['brick', 'Barbería con muro de ladrillo'], ['cut', 'Corte terminado'], ['mirror', 'Silla y espejo'], ['chair', 'Cliente en silla de barbero']].map(([k, alt]) => ({ thumb: img(G[k as keyof typeof G], 700), full: img(G[k as keyof typeof G], 1800), alt }))} />
        </div></section>

        <section style={{ background: 'var(--surface)' }}><div className="wrap"><div className="rev">
          <div className="stars" aria-label="5 de 5 estrellas">★★★★★</div>
          <Carousel items={[1, 2, 3].map((k) => <div key={k}><blockquote>“[RESEÑA REAL DE CLIENTE {k}: copia aquí una reseña de tu perfil de Google]”</blockquote><cite>[NOMBRE] · Google</cite></div>)} />
        </div></div></section>

        <section className="cta" id="reservar"><div className="bgimg" data-parallax=".15" aria-hidden="true" /><div className="wrap">
          <div className="eyebrow" style={{ justifyContent: 'center' }} data-reveal>Reserva en menos de un minuto</div>
          <Split className="h2" style={{ fontSize: 'clamp(52px,8vw,120px)' }} parts={['Tu silla te ', { em: 'espera' }, '.']} />
          <div style={{ marginTop: 44 }} data-reveal><a className="btn" href="#reservar" data-book data-magnet>Reservar ahora</a></div>
        </div></section>
      </main>

      <footer id="contacto"><div className="wrap fgrid">
        <div><a className="logo" href="#">MAISON <i>Noir</i></a><p>Barbería de autor.<br />@{env.instagram}</p></div>
        <div><h4>Visítanos</h4>{env.address}<br /><a href={`https://maps.google.com/?q=${encodeURIComponent(env.address)}`} target="_blank" rel="noopener">Cómo llegar →</a></div>
        <div><h4>Horario</h4>{hoursText.map((h) => <div key={h.d}>{h.d} · {h.t}</div>)}<br /><h4>Contacto</h4>{env.phone}</div>
        <div className="mapc"><img src={img(G.brick, 800)} alt="" loading="lazy" /><a href={`https://maps.google.com/?q=${encodeURIComponent(env.address)}`} target="_blank" rel="noopener">Ver en Google Maps →</a></div>
      </div>
      <div className="wrap" style={{ marginTop: 56, fontSize: 13, display: 'flex', flexWrap: 'wrap', gap: 16, justifyContent: 'space-between' }}><span>© {new Date().getFullYear()} {env.businessName} · <a href={conBase("/privacidad")}>Aviso de privacidad</a></span><a href={conBase("/admin")} style={{ opacity: 0.6 }}>Acceso administrador</a></div>
      </footer>
      <div className="mbar"><a className="btn" href="#reservar" data-book>Reservar cita</a></div>
      <Chat name={env.businessName} />
    </BookingProvider>
  );
}
