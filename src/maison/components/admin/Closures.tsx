'use client';
import { conBase } from '@/maison/lib/base';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function Closures({ items }: { items: { day: string; note: string | null }[] }) {
  const [day, setDay] = useState(''), [note, setNote] = useState(''), [err, setErr] = useState(''), router = useRouter();
  const call = async (body: object) => { setErr(''); const r = await fetch(conBase('/api/admin/closures'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); if (!r.ok) setErr((await r.json()).error); else { setDay(''); setNote(''); router.refresh(); } };
  return (
    <>
      <div className="list">{items.map((c) => <div key={c.day} className="row"><div style={{ flex: 1 }}><b>{new Date(c.day + 'T12:00').toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })}</b>{c.note && <div className="muted" style={{ fontSize: 13 }}>{c.note}</div>}</div><button className="btn ghost sm" onClick={() => call({ day: c.day, remove: true })}>Quitar</button></div>)}{!items.length && <p className="muted">Ninguno.</p>}</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 14 }}><label className="sr" htmlFor="cd">Fecha</label><input id="cd" className="inp" style={{ minWidth: 0 }} type="date" value={day} onChange={(e) => setDay(e.target.value)} /><label className="sr" htmlFor="cn">Motivo</label><input id="cn" className="inp" style={{ minWidth: 0, flex: 1 }} placeholder="Motivo (opcional)" value={note} onChange={(e) => setNote(e.target.value)} /><button className="btn" onClick={() => call({ day, note })}>Agregar</button></div>
      {err && <p className="err" role="alert">{err}</p>}
    </>
  );
}
