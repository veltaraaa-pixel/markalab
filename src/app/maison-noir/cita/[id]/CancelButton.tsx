'use client';
import { conBase } from '@/maison/lib/base';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function CancelButton({ id, token }: { id: string; token: string }) {
  const [state, setState] = useState<'idle' | 'ask' | 'busy'>('idle'), [err, setErr] = useState(''), router = useRouter();
  async function cancel() {
    setState('busy'); setErr('');
    const r = await fetch(conBase(`/api/bookings/${id}?t=${token}`), { method: 'DELETE' });
    if (r.ok) router.refresh(); else { setErr((await r.json()).error || 'No se pudo cancelar'); setState('idle'); }
  }
  if (state === 'idle') return <><button className="btn ghost" onClick={() => setState('ask')}>Cancelar cita</button>{err && <p role="alert" style={{ color: 'var(--accent)', width: '100%' }}>{err}</p>}</>;
  return <span style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>¿Seguro?<button className="btn" disabled={state === 'busy'} onClick={cancel}>{state === 'busy' ? 'Cancelando…' : 'Sí, cancelar'}</button><button className="btn ghost" onClick={() => setState('idle')}>No</button></span>;
}
