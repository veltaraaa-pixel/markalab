'use client';
import { conBase } from '@/maison/lib/base';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { BookingStatus } from '@/maison/lib/types';
import { STATUS_LABEL } from '@/maison/lib/types';

export interface ClientRow { id: string; name: string; phone: string; email: string | null; notes: string; created_at: string; visits: number; spent: number; last: string | null; next: string | null; daysSince: number | null; history: { id: string; starts_at: string; status: BookingStatus; service: string }[] }
const TZ = process.env.NEXT_PUBLIC_TZ || 'America/Mexico_City';
const d = (iso: string) => new Date(iso).toLocaleString('es-MX', { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const money = (n: number) => `$${Math.round(n).toLocaleString('es-MX')}`;
const CLS: Record<BookingStatus, string> = { confirmed: 'conf', pending: 'pend', completed: 'done', no_show: 'no', cancelled: 'canc' };
const initials = (n: string) => n.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();

export default function ClientsView({ rows }: { rows: ClientRow[] }) {
  const [q, setQ] = useState(''), [f, setF] = useState<'all' | 'vip' | 'new' | 'away'>('all');
  const [sel, setSel] = useState<ClientRow | null>(null), [edit, setEdit] = useState<Partial<ClientRow> | null>(null), [err, setErr] = useState('');
  const router = useRouter();
  const list = useMemo(() => rows.filter((c) => (c.name + c.phone + (c.email ?? '')).toLowerCase().includes(q.toLowerCase()))
    .filter((c) => f === 'all' || (f === 'vip' && c.visits >= 6) || (f === 'new' && Date.now() - Date.parse(c.created_at) < 30 * 864e5) || (f === 'away' && (c.daysSince ?? 0) > 45))
    .sort((a, b) => b.spent - a.spent), [rows, q, f]);

  function csv() {
    const lines = [['Nombre', 'Teléfono', 'Correo', 'Visitas', 'Total gastado', 'Última visita']].concat(list.map((c) => [c.name, c.phone, c.email ?? '', String(c.visits), String(c.spent), c.last ? c.last.slice(0, 10) : '']));
    const blob = new Blob(['\ufeff' + lines.map((l) => l.map((v) => `"${v.replace(/"/g, '""')}"`).join(',')).join('\n')], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'clientes.csv'; a.click();
  }
  async function save() {
    setErr('');
    const r = await fetch(conBase('/api/admin/clients'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(edit) });
    const j = await r.json(); if (!r.ok) return setErr(j.error);
    setEdit(null); setSel(null); router.refresh();
  }
  return (
    <>
      <div className="top"><div><h1>Clientes</h1><p>{rows.length} registrados · se crean solos cuando alguien reserva</p></div><div style={{ display: 'flex', gap: 10 }}><button className="btn ghost" onClick={csv}>Exportar CSV</button><button className="btn" onClick={() => setEdit({ name: '', phone: '', email: '', notes: '' })}>+ Nuevo cliente</button></div></div>
      <div className="tools"><label className="sr" htmlFor="cq">Buscar</label><input id="cq" className="inp" placeholder="Buscar por nombre, teléfono o correo" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="seg" role="group" aria-label="Filtro">{([['all', 'Todos'], ['vip', 'Frecuentes'], ['new', 'Nuevos'], ['away', 'Por reactivar']] as const).map(([k, l]) => <button key={k} aria-pressed={f === k} onClick={() => setF(k)}>{l}</button>)}</div></div>
      <div className="card" style={{ padding: '6px 10px' }}><div className="tbl"><table><thead><tr><th>Cliente</th><th>Teléfono</th><th>Visitas</th><th>Total gastado</th><th>Última visita</th><th>Próxima cita</th></tr></thead><tbody>
        {list.map((c) => <tr key={c.id} tabIndex={0} onClick={() => setSel(c)} onKeyDown={(e) => e.key === 'Enter' && setSel(c)}>
          <td><div style={{ display: 'flex', gap: 10, alignItems: 'center' }}><span className="av">{initials(c.name)}</span><b>{c.name}</b>{c.visits >= 6 && <span className="st conf">Frecuente</span>}</div></td>
          <td>{c.phone}</td><td>{c.visits}</td><td>{money(c.spent)}</td><td style={{ color: (c.daysSince ?? 0) > 45 ? 'var(--bad)' : undefined }}>{c.daysSince !== null ? `hace ${c.daysSince} d` : '—'}</td><td>{c.next ? d(c.next) : '—'}</td></tr>)}
        {!list.length && <tr><td colSpan={6} className="muted">Sin resultados.</td></tr>}
      </tbody></table></div></div>

      <div className={`ovl ${sel || edit ? 'on' : ''}`} onClick={() => { setSel(null); setEdit(null); }} />
      <aside className={`drawer ${sel && !edit ? 'on' : ''}`} aria-hidden={!sel}>
        {sel && <>
          <div className="dr-h"><h2 style={{ fontSize: 22 }}>{sel.name}</h2><button className="x" aria-label="Cerrar" onClick={() => setSel(null)}>×</button></div>
          <div className="dr-b">
            <div className="grid" style={{ gridTemplateColumns: 'repeat(3,1fr)', gap: 10, marginBottom: 20 }}>{[['Visitas', String(sel.visits)], ['Gastado', money(sel.spent)], ['Ticket', money(sel.visits ? sel.spent / sel.visits : 0)]].map(([l, v]) => <div key={l} className="card" style={{ padding: 14 }}><div className="muted" style={{ fontSize: 12 }}>{l}</div><b style={{ fontFamily: 'var(--head)', fontSize: 22 }}>{v}</b></div>)}</div>
            <dl className="kv"><dt>Teléfono</dt><dd>{sel.phone}</dd><dt>Correo</dt><dd>{sel.email || '—'}</dd><dt>Cliente desde</dt><dd>{new Date(sel.created_at).toLocaleDateString('es-MX')}</dd>{sel.notes && <><dt>Notas</dt><dd>{sel.notes}</dd></>}</dl>
            <h3 style={{ fontSize: 16, marginBottom: 8, fontFamily: 'var(--body)' }}>Historial</h3>
            <div className="list">{sel.history.map((h) => <div key={h.id} className="row"><div style={{ flex: 1 }}><b>{h.service}</b><div className="muted" style={{ fontSize: 13 }}>{d(h.starts_at)}</div></div><span className={`st ${CLS[h.status]}`}>{STATUS_LABEL[h.status]}</span></div>)}{!sel.history.length && <p className="muted">Sin citas.</p>}</div>
          </div>
          <div className="dr-f"><a className="btn" target="_blank" rel="noopener" href={`https://wa.me/52${sel.phone}`}>WhatsApp</a><button className="btn ghost" onClick={() => setEdit(sel)}>Editar</button><a className="btn ghost" href={conBase("/admin/agenda?nueva=1")}>Agendar</a></div>
        </>}
      </aside>
      <aside className={`drawer ${edit ? 'on' : ''}`} aria-hidden={!edit}>
        {edit && <>
          <div className="dr-h"><h2 style={{ fontSize: 22 }}>{edit.id ? 'Editar cliente' : 'Nuevo cliente'}</h2><button className="x" aria-label="Cerrar" onClick={() => setEdit(null)}>×</button></div>
          <div className="dr-b">
            {(['name', 'phone', 'email', 'notes'] as const).map((k) => <label key={k} className="fld"><span>{{ name: 'Nombre', phone: 'WhatsApp (10 dígitos)', email: 'Correo', notes: 'Notas (preferencias, alergias a productos…)' }[k]}</span><input value={(edit[k] as string) ?? ''} onChange={(e) => setEdit({ ...edit, [k]: e.target.value })} /></label>)}
            {err && <p className="err" role="alert">{err}</p>}
          </div>
          <div className="dr-f"><button className="btn" onClick={save}>Guardar</button><button className="btn ghost" onClick={() => setEdit(null)}>Cancelar</button></div>
        </>}
      </aside>
    </>
  );
}
