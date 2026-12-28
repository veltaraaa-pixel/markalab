'use client';
import { useEffect, useRef, useState } from 'react';

export function BeforeAfter({ before, after, labels }: { before: { src: string; alt: string }; after: { src: string; alt: string }; labels: [string, string] }) {
  const [p, setP] = useState(50);
  return (
    <div className="ba" data-reveal="zoom" style={{ ['--p' as string]: `${p}%` }}>
      <img src={before.src} alt={before.alt} loading="lazy" />
      <img className="after" src={after.src} alt={after.alt} loading="lazy" />
      <span className="bar" /><span className="tag l">{labels[0]}</span><span className="tag r">{labels[1]}</span>
      <label className="sr" htmlFor="ba-range">Comparar estilos</label>
      <input id="ba-range" type="range" min={0} max={100} value={p} onChange={(e) => setP(+e.target.value)} />
    </div>
  );
}

export function Carousel({ items }: { items: React.ReactNode[] }) {
  const [i, setI] = useState(0), n = items.length, x0 = useRef<number | null>(null);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => setI((v) => (v + 1) % n), 6500); return () => clearInterval(t);
  }, [n, i]);
  const go = (k: number) => setI(((k % n) + n) % n);
  return (
    <>
      <div className="car" onTouchStart={(e) => { x0.current = e.touches[0].clientX; }} onTouchEnd={(e) => { if (x0.current === null) return; const dx = e.changedTouches[0].clientX - x0.current; if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1)); x0.current = null; }}>
        <div className="car-track" style={{ transform: `translateX(${-i * 100}%)` }}>{items.map((it, k) => <div key={k} aria-hidden={k !== i}>{it}</div>)}</div>
      </div>
      <div className="car-nav">
        <button onClick={() => go(i - 1)} aria-label="Anterior">←</button>
        <span className="dots">{items.map((_, k) => <i key={k} className={k === i ? 'on' : ''} />)}</span>
        <button onClick={() => go(i + 1)} aria-label="Siguiente">→</button>
      </div>
    </>
  );
}

export function Gallery({ photos }: { photos: { thumb: string; full: string; alt: string }[] }) {
  const [open, setOpen] = useState<number | null>(null);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(null); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  return (
    <>
      <div className="gal">
        {photos.map((p, k) => (
          <figure key={k} data-reveal>
            <button onClick={() => setOpen(k)} style={{ all: 'unset', cursor: 'zoom-in', display: 'block' }} aria-label={`Ampliar: ${p.alt}`}><img src={p.thumb} alt={p.alt} loading="lazy" /></button>
          </figure>
        ))}
      </div>
      <div className={`lb ${open !== null ? 'open' : ''}`} role="dialog" aria-label="Imagen ampliada" aria-hidden={open === null} onClick={() => setOpen(null)}>
        {open !== null && <img src={photos[open].full} alt={photos[open].alt} onClick={(e) => e.stopPropagation()} />}
        <button aria-label="Cerrar">×</button>
      </div>
    </>
  );
}
