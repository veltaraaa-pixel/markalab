'use client';
import { useEffect } from 'react';
import { img } from '@/maison/lib/img';

/** Animaciones de la página: encabezado, progreso, aparición al hacer scroll, contadores, parallax, slideshow, botones magnéticos y vista previa. */
export default function Effects() {
  useEffect(() => {
    const $$ = (s: string) => Array.from(document.querySelectorAll<HTMLElement>(s));
    const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.documentElement.classList.add('js');
    const hdr = document.querySelector('.hdr'), prog = document.querySelector<HTMLElement>('.progress');
    const onScroll = () => {
      const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
      hdr?.classList.toggle('scrolled', y > 40);
      if (prog) prog.style.width = (h > 0 ? (y / h) * 100 : 0) + '%';
      if (!RM) $$('[data-parallax]').forEach((el) => { el.style.transform = `translate3d(0,${(el.getBoundingClientRect().top - innerHeight / 2) * -(+(el.dataset.parallax || 0.1))}px,0)`; });
    };
    addEventListener('scroll', onScroll, { passive: true }); onScroll();

    const count = (el: HTMLElement) => {
      const raw = el.dataset.count!, num = raw.replace(/[^\d.]/g, ''), end = parseFloat(num) || 0, dec = (num.split('.')[1] || '').length, t0 = performance.now();
      const out = (v: number) => { el.textContent = v.toFixed(dec); };
      if (RM) return out(end);
      const step = (t: number) => { const k = Math.min(1, (t - t0) / 1600); out(end * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    };
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; const el = e.target as HTMLElement; el.classList.add('in'); if (el.dataset.count) count(el); io.unobserve(el); }), { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
    $$('[data-reveal],[data-count]').forEach((el) => io.observe(el));

    const timers: number[] = [];
    $$('[data-slides]').forEach((box) => {
      const sl = Array.from(box.querySelectorAll('.slide')); let i = 0;
      if (sl.length > 1 && !RM) timers.push(window.setInterval(() => { sl[i].classList.remove('on'); i = (i + 1) % sl.length; sl[i].classList.add('on'); }, 5500));
    });

    const cleanups: (() => void)[] = [];
    if (!RM && matchMedia('(hover:hover)').matches) {
      $$('[data-magnet]').forEach((el) => {
        const mv = (e: MouseEvent) => { const r = el.getBoundingClientRect(); el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.25}px,${(e.clientY - r.top - r.height / 2) * 0.35}px)`; };
        const lv = () => { el.style.transform = ''; };
        el.addEventListener('mousemove', mv); el.addEventListener('mouseleave', lv);
        cleanups.push(() => { el.removeEventListener('mousemove', mv); el.removeEventListener('mouseleave', lv); });
      });
      const pv = document.createElement('img'); pv.className = 'pv'; pv.alt = ''; document.body.appendChild(pv);
      $$('[data-preview]').forEach((row) => {
        const en = () => { pv.src = img(row.dataset.preview!, 560); pv.classList.add('on'); };
        const mv = (e: MouseEvent) => { pv.style.left = e.clientX + 'px'; pv.style.top = e.clientY + 'px'; };
        const lv = () => pv.classList.remove('on');
        row.addEventListener('mouseenter', en); row.addEventListener('mousemove', mv); row.addEventListener('mouseleave', lv);
        cleanups.push(() => { row.removeEventListener('mouseenter', en); row.removeEventListener('mousemove', mv); row.removeEventListener('mouseleave', lv); });
      });
      cleanups.push(() => pv.remove());
    }
    return () => { removeEventListener('scroll', onScroll); io.disconnect(); timers.forEach(clearInterval); cleanups.forEach((f) => f()); };
  }, []);
  return null;
}
