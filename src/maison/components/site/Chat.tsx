'use client';
import { conBase } from '@/maison/lib/base';
import { useEffect, useRef, useState } from 'react';
import { useBooking } from './Booking';

interface Msg { role: 'user' | 'assistant'; content: string; booking?: { when: string; service: string; manage: string; google: string; ics: string } | null }

/** Convierte URLs en enlaces y respeta saltos de línea, sin inyectar HTML. */
function Rich({ text }: { text: string }) {
  const parts = text.split(/(https?:\/\/[^\s)]+|\*\*[^*]+\*\*)/g);
  return <>{parts.map((p, i) => /^https?:\/\//.test(p) ? <a key={i} href={p} target="_blank" rel="noopener">{p.includes('wa.me') ? 'WhatsApp' : p}</a> : /^\*\*/.test(p) ? <b key={i}>{p.slice(2, -2)}</b> : <span key={i}>{p}</span>)}</>;
}

export default function Chat({ name }: { name: string }) {
  const [open, setOpen] = useState(false);
  const [tip, setTip] = useState(true);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const box = useRef<HTMLDivElement>(null), inp = useRef<HTMLInputElement>(null);
  const { open: openBooking } = useBooking();

  useEffect(() => { const t = setTimeout(() => setTip(false), 7000); return () => clearTimeout(t); }, []);
  useEffect(() => { box.current?.scrollTo({ top: box.current.scrollHeight }); }, [msgs, typing]);
  useEffect(() => { if (open) setTimeout(() => inp.current?.focus(), 100); }, [open]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);

  async function send(text: string) {
    if (!text.trim() || typing) return;
    const next = [...msgs, { role: 'user' as const, content: text.trim() }];
    setMsgs(next); setInput(''); setTyping(true);
    try {
      const r = await fetch(conBase('/api/chat'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: next.map(({ role, content }) => ({ role, content })) }) });
      const j = await r.json();
      setMsgs([...next, { role: 'assistant', content: j.reply || 'No pude responder. Intenta de nuevo.', booking: j.booking }]);
    } catch { setMsgs([...next, { role: 'assistant', content: 'Sin conexión. Intenta de nuevo en un momento.' }]); }
    finally { setTyping(false); }
  }

  return (
    <>
      <div className={`fab-tip ${tip && !open ? '' : 'hide'}`}>¿Dudas? Pregúntame aquí</div>
      <button className="fab" aria-label={open ? 'Cerrar asistente' : 'Abrir asistente'} aria-expanded={open} aria-controls="chat" onClick={() => { setOpen(!open); setTip(false); }}>
        <span className="ping" aria-hidden="true" />
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>
      </button>
      <div className="cb" id="chat" hidden={!open} role="dialog" aria-label="Asistente virtual">
        <div className="cb-h"><div className="av" aria-hidden="true">{name[0]}</div><div><b>{name}</b><small>Asistente con IA · agenda tu cita aquí</small></div><button aria-label="Cerrar asistente" onClick={() => setOpen(false)}>×</button></div>
        <div className="cb-msgs" ref={box} aria-live="polite">
          <div className="cb-m bot">¡Hola! Soy el asistente de <b>{name}</b>. Te digo precios y horarios, y te aparto tu cita aquí mismo. ¿Qué se te antoja?</div>
          {msgs.map((m, i) => (
            <div key={i} className={`cb-m ${m.role === 'user' ? 'me' : 'bot'}`}>
              <Rich text={m.content} />
              {m.booking && <div className="cb-card"><b>{m.booking.service} · {m.booking.when}</b><a href={m.booking.google} target="_blank" rel="noopener">Google Calendar</a><a href={m.booking.ics}>Apple / Outlook</a><a href={m.booking.manage}>Gestionar cita</a></div>}
            </div>
          ))}
          {typing && <div className="cb-m bot" style={{ padding: 0 }}><span className="typing" aria-label="Escribiendo"><i /><i /><i /></span></div>}
        </div>
        {msgs.length === 0 && (
          <div className="cb-quick">
            {['Quiero agendar un corte', '¿Cuánto cuesta la barba?', '¿Qué horarios tienen mañana?', '¿Dónde están?'].map((q) => <button key={q} type="button" onClick={() => send(q)}>{q}</button>)}
            <button type="button" onClick={() => { setOpen(false); openBooking(); }}>Reservar con el formulario</button>
          </div>
        )}
        <form className="cb-f" onSubmit={(e) => { e.preventDefault(); send(input); }}>
          <label className="sr" htmlFor="chatIn">Escribe tu mensaje</label>
          <input id="chatIn" ref={inp} autoComplete="off" placeholder="Escribe tu pregunta…" value={input} onChange={(e) => setInput(e.target.value)} maxLength={500} />
          <button aria-label="Enviar" disabled={typing}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4z" /></svg></button>
        </form>
      </div>
    </>
  );
}
