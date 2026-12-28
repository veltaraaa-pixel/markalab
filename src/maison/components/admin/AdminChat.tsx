'use client';
import { conBase } from '@/maison/lib/base';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

interface Msg { role: 'user' | 'assistant'; content: string }
const CHIPS = ['¿Qué citas tengo hoy?', '¿Cuánto vendimos esta semana?', '¿Quién es el profesional que más vendió este mes?', '¿Qué clientes no han vuelto en 45 días?', '¿Qué horarios libres hay mañana?', '¿Cuántas personas no llegaron este mes?'];

export default function AdminChat() {
  const [msgs, setMsgs] = useState<Msg[]>([{ role: 'assistant', content: 'Hola. Tengo acceso a tu agenda, tus clientes y tus ventas. ¿Qué quieres revisar?' }]);
  const [input, setInput] = useState(''), [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null), router = useRouter();
  useEffect(() => { box.current?.scrollTo({ top: box.current.scrollHeight, behavior: 'smooth' }); }, [msgs, busy]);
  async function ask(q: string) {
    if (!q.trim() || busy) return;
    const next = [...msgs, { role: 'user' as const, content: q.trim() }];
    setMsgs(next); setInput(''); setBusy(true);
    try {
      const r = await fetch(conBase('/api/admin/chat'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: next.slice(1) }) });
      const j = await r.json();
      setMsgs([...next, { role: 'assistant', content: j.reply || j.error || 'Sin respuesta.' }]);
      router.refresh();
    } catch { setMsgs([...next, { role: 'assistant', content: 'Sin conexión. Intenta de nuevo.' }]); } finally { setBusy(false); }
  }
  return (
    <div className="card chat">
      <div className="msgs" ref={box} aria-live="polite">
        {msgs.map((m, i) => <div key={i} className={`m ${m.role === 'user' ? 'me' : 'bot'}`}>{m.content.replace(/\*\*/g, '')}</div>)}
        {busy && <div className="m bot muted">Consultando tus datos…</div>}
      </div>
      <div className="chips">{CHIPS.map((c) => <button key={c} onClick={() => ask(c)} disabled={busy}>{c}</button>)}</div>
      <form className="send" onSubmit={(e) => { e.preventDefault(); ask(input); }}><label className="sr" htmlFor="ai">Pregunta</label><input id="ai" autoComplete="off" placeholder="Ej. agenda a Luis mañana a las 5 para corte" value={input} onChange={(e) => setInput(e.target.value)} /><button className="btn" disabled={busy}>Enviar</button></form>
    </div>
  );
}
