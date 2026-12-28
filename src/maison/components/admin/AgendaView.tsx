'use client';
import { conBase } from '@/maison/lib/base';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Row } from '@/maison/lib/admin-data';
import type { BookingStatus, BusinessHour, Service, Staff } from '@/maison/lib/types';
import { STATUS_LABEL } from '@/maison/lib/types';

const TZ = process.env.NEXT_PUBLIC_TZ || 'America/Mexico_City';
const DAYN = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'], MON = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const CLS: Record<BookingStatus, string> = { confirmed: 'conf', pending: 'pend', completed: 'done', no_show: 'no', cancelled: 'canc' };
const SRC: Record<string, string> = { web: 'Sitio web', chat: 'Asistente IA', admin: 'Panel', whatsapp: 'WhatsApp', walk_in: 'Sin cita' };
const parts = (iso: string) => Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(iso)).map((p) => [p.type, p.value]));
const localDate = (iso: string) => { const p = parts(iso); return `${p.year}-${p.month}-${p.day}`; };
const minOfDay = (iso: string) => { const p = parts(iso); return +p.hour * 60 + +p.minute; };
const hm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const addDays = (d: string, n: number) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
const label = (d: string) => { const x = new Date(d + 'T12:00:00'); return `${DAYN[x.getDay()]} ${x.getDate()} ${MON[x.getMonth()]}`; };
const initials = (n: string) => n.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();

interface Props { rows: Row[]; services: Service[]; staff: Staff[]; hours: BusinessHour[]; closures: string[]; date: string; view: 'day' | 'week'; staffFilter: string; openNew: boolean; today: string; nowMin: number }

export default function AgendaView(p: Props) {
  const router = useRouter();
  const [sel, setSel] = useState<Row | null>(null);
  const [creating, setCreating] = useState(p.openNew);
  const [toast, setToast] = useState('');
  const go = (q: Record<string, string>) => { const u = new URLSearchParams({ d: p.date, v: p.view, ...(p.staffFilter ? { s: p.staffFilter } : {}), ...q }); router.push(conBase(`/admin/agenda?${u}`)); };
  const notify = (t: string) => { setToast(t); setTimeout(() => setToast(''), 2400); };
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { setSel(null); setCreating(false); } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);

  const staff = p.staff.filter((s) => !p.staffFilter || s.id === p.staffFilter);
  const dow = new Date(p.date + 'T12:00:00').getDay(), h = p.hours.find((x) => x.weekday === dow);
  const open = h?.open_time ? +h.open_time.slice(0, 2) : 9, close = h?.close_time ? Math.ceil(+h.close_time.slice(0, 2) + +h.close_time.slice(3, 5) / 60) : 20;
  const closed = !h?.open_time || p.closures.includes(p.date);
  const weekStart = useMemo(() => { const x = new Date(p.date + 'T12:00:00'); return addDays(p.date, -((x.getDay() + 6) % 7)); }, [p.date]);

  async function setStatus(r: Row, status: BookingStatus) {
    const res = await fetch(conBase(`/api/admin/bookings/${r.id}`), { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) });
    const j = await res.json();
    if (!res.ok) return notify(j.error || 'No se pudo actualizar');
    setSel(null); notify(status === 'cancelled' ? 'Cita cancelada y quitada de los calendarios' : 'Estado actualizado'); router.refresh();
  }

  const ev = (r: Row, abs: boolean) => {
    const s = minOfDay(r.starts_at), d = (new Date(r.ends_at).getTime() - new Date(r.starts_at).getTime()) / 60000;
    const style = abs ? { top: ((s - open * 60) / 60) * 64 + 2, height: (d / 60) * 64 - 4 } : undefined;
    return <button key={r.id} className={`ev ${CLS[r.status]} ${d <= 40 && abs ? 'short' : ''} ${r.source === 'web' || r.source === 'chat' ? '' : ''}`} style={style} onClick={() => setSel(r)}><b>{hm(s)} · {r.client.name}</b><span>{r.service.name}{r.source === 'chat' ? ' · IA' : r.source === 'web' ? ' · Web' : ''}</span></button>;
  };

  return (
    <>
      <div className="top"><div><h1>Agenda</h1><p>Toca una cita para ver el detalle o cambiar su estado</p></div><button className="btn" onClick={() => setCreating(true)}>+ Nueva cita</button></div>
      <div className="ag-bar">
        <button className="icon" aria-label="Anterior" onClick={() => go({ d: addDays(p.date, p.view === 'week' ? -7 : -1) })}>←</button>
        <button className="btn ghost" onClick={() => go({ d: p.today })}>Hoy</button>
        <button className="icon" aria-label="Siguiente" onClick={() => go({ d: addDays(p.date, p.view === 'week' ? 7 : 1) })}>→</button>
        <h2>{p.view === 'day' ? label(p.date) : `Semana del ${label(weekStart)}`}</h2>
        <div className="seg" role="group" aria-label="Vista"><button aria-pressed={p.view === 'day'} onClick={() => go({ v: 'day' })}>Día</button><button aria-pressed={p.view === 'week'} onClick={() => go({ v: 'week' })}>Semana</button></div>
        <label className="sr" htmlFor="fs">Profesional</label>
        <select id="fs" className="inp" style={{ minWidth: 180 }} value={p.staffFilter} onChange={(e) => go({ s: e.target.value })}><option value="">Todo el equipo</option>{p.staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
      </div>

      {p.view === 'day' ? (closed ? <div className="card" style={{ textAlign: 'center', padding: 60 }}><p className="muted">Este día el negocio está cerrado.</p></div> : (
        <div className="cal"><div className="cal-g" style={{ gridTemplateColumns: `64px repeat(${staff.length}, minmax(180px,1fr))` }}>
          <div className="cal-h" style={{ borderLeft: 0 }} />
          {staff.map((s) => <div key={s.id} className="cal-h"><span className="av">{initials(s.name)}</span><div>{s.name}<small>{s.specialty} · {p.rows.filter((r) => r.staff_id === s.id && r.status !== 'cancelled').length} citas</small></div></div>)}
          <div>{Array.from({ length: close - open }, (_, i) => <div key={i} className="hr">{hm((open + i) * 60)}</div>)}</div>
          {staff.map((s) => (
            <div key={s.id} className="col" style={{ height: (close - open) * 64 }}>
              {p.rows.filter((r) => r.staff_id === s.id).map((r) => ev(r, true))}
              {p.date === p.today && p.nowMin > open * 60 && p.nowMin < close * 60 && <span className="now" style={{ top: ((p.nowMin - open * 60) / 60) * 64 }} aria-label="Hora actual" />}
            </div>
          ))}
        </div></div>
      )) : (
        <div className="week">{Array.from({ length: 7 }, (_, k) => { const d = addDays(weekStart, k), l = p.rows.filter((r) => localDate(r.starts_at) === d && r.status !== 'cancelled' && (!p.staffFilter || r.staff_id === p.staffFilter)); return (
          <div key={d} className={`wd ${d === p.today ? 'today' : ''}`}><h3>{label(d)}<span className="muted">{l.length}</span></h3>{l.slice(0, 7).map((r) => ev(r, false))}{l.length > 7 && <button className="btn ghost sm" style={{ marginTop: 8, width: '100%' }} onClick={() => go({ d, v: 'day' })}>+{l.length - 7} más</button>}</div>); })}</div>
      )}
      <div className="legend"><span className="st conf">Confirmada</span><span className="st pend">Por confirmar</span><span className="st done">Completada</span><span className="st no">No asistió</span><span className="st canc">Cancelada</span></div>

      <div className={`ovl ${sel || creating ? 'on' : ''}`} onClick={() => { setSel(null); setCreating(false); }} />
      <aside className={`drawer ${sel ? 'on' : ''}`} aria-hidden={!sel}>
        {sel && <>
          <div className="dr-h"><h2 style={{ fontSize: 22 }}>Detalle de la cita</h2><button className="x" aria-label="Cerrar" onClick={() => setSel(null)}>×</button></div>
          <div className="dr-b">
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 20 }}><span className="av" style={{ width: 52, height: 52, fontSize: 18 }}>{initials(sel.client.name)}</span><div><b style={{ fontSize: 18 }}>{sel.client.name}</b><div className="muted">{sel.client.phone}{sel.client.email ? ` · ${sel.client.email}` : ''}</div></div></div>
            <dl className="kv"><dt>Servicio</dt><dd>{sel.service.name}</dd><dt>Fecha</dt><dd>{label(localDate(sel.starts_at))}</dd><dt>Hora</dt><dd>{hm(minOfDay(sel.starts_at))} – {hm(minOfDay(sel.ends_at))}</dd><dt>Profesional</dt><dd>{sel.staff.name}</dd><dt>Precio</dt><dd>${Number(sel.price_mxn).toLocaleString('es-MX')}</dd><dt>Origen</dt><dd>{SRC[sel.source] ?? sel.source}</dd><dt>Estado</dt><dd><span className={`st ${CLS[sel.status]}`}>{STATUS_LABEL[sel.status]}</span></dd>{sel.notes && <><dt>Notas</dt><dd>{sel.notes}</dd></>}</dl>
            <p className="muted" style={{ fontSize: 13 }}>Marcar el resultado de la cita:</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {(['completed', 'no_show', 'confirmed'] as BookingStatus[]).filter((s) => s !== sel.status).map((s) => <button key={s} className="btn ghost sm" onClick={() => setStatus(sel, s)}>{STATUS_LABEL[s]}</button>)}
            </div>
          </div>
          <div className="dr-f">
            <a className="btn" target="_blank" rel="noopener" href={`https://wa.me/52${sel.client.phone}?text=${encodeURIComponent(`Hola ${sel.client.name.split(' ')[0]}, te recordamos tu cita de ${sel.service.name} el ${label(localDate(sel.starts_at))} a las ${hm(minOfDay(sel.starts_at))}.`)}`}>Recordatorio por WhatsApp</a>
            {sel.status !== 'cancelled' && <button className="btn ghost" onClick={() => { if (confirm('¿Cancelar esta cita? Se quitará del calendario del cliente y del tuyo.')) setStatus(sel, 'cancelled'); }}>Cancelar cita</button>}
          </div>
        </>}
      </aside>
      <NewBooking open={creating} onClose={() => setCreating(false)} services={p.services} staff={p.staff} date={p.date} onDone={(w) => { setCreating(false); notify(`Cita agendada: ${w}`); router.refresh(); }} />
      <div className={`toast ${toast ? 'on' : ''}`} role="status">{toast}</div>
    </>
  );
}

function NewBooking({ open, onClose, services, staff, date, onDone }: { open: boolean; onClose: () => void; services: Service[]; staff: Staff[]; date: string; onDone: (when: string) => void }) {
  const [f, setF] = useState({ serviceId: services[0]?.id ?? '', staffId: staff[0]?.id ?? '', date, startsAt: '', name: '', phone: '', email: '', notes: '' });
  const [slots, setSlots] = useState<{ time: string; startsAt: string }[] | null>(null);
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!open || !f.serviceId || !f.date) return; let alive = true; setSlots(null);
    fetch(conBase(`/api/availability?service=${f.serviceId}&date=${f.date}&staff=${f.staffId}`)).then((r) => r.json()).then((j) => alive && setSlots(j.slots ?? [])).catch(() => alive && setSlots([]));
    return () => { alive = false; };
  }, [open, f.serviceId, f.staffId, f.date]);
  async function save() {
    setErr(''); if (!f.startsAt) return setErr('Elige un horario.');
    setBusy(true);
    const r = await fetch(conBase('/api/admin/bookings'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...f, status: 'confirmed' }) });
    const j = await r.json(); setBusy(false);
    if (!r.ok) return setErr(j.error || 'No se pudo agendar');
    setF({ ...f, startsAt: '', name: '', phone: '', email: '', notes: '' }); onDone(j.when);
  }
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value, ...(k !== 'startsAt' && ['serviceId', 'staffId', 'date'].includes(k) ? { startsAt: '' } : {}) });
  return (
    <aside className={`drawer ${open ? 'on' : ''}`} aria-hidden={!open}>
      <div className="dr-h"><h2 style={{ fontSize: 22 }}>Nueva cita</h2><button className="x" aria-label="Cerrar" onClick={onClose}>×</button></div>
      <div className="dr-b">
        <label className="fld"><span>Servicio</span><select value={f.serviceId} onChange={set('serviceId')}>{services.map((s) => <option key={s.id} value={s.id}>{s.name} · {s.duration_min} min</option>)}</select></label>
        <label className="fld"><span>Profesional</span><select value={f.staffId} onChange={set('staffId')}>{staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
        <label className="fld"><span>Fecha</span><input type="date" value={f.date} onChange={set('date')} /></label>
        <div className="fld"><span>Horario disponible</span>
          {slots === null ? <p className="muted">Buscando…</p> : !slots.length ? <p className="muted">Sin horarios libres ese día.</p> :
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{slots.map((s) => <button key={s.startsAt} type="button" className="btn sm" style={f.startsAt === s.startsAt ? undefined : { background: 'transparent', color: 'var(--text)', boxShadow: 'inset 0 0 0 1px var(--line)' }} onClick={() => setF({ ...f, startsAt: s.startsAt })}>{s.time}</button>)}</div>}
        </div>
        <label className="fld"><span>Nombre del cliente</span><input value={f.name} onChange={set('name')} /></label>
        <label className="fld"><span>WhatsApp (10 dígitos)</span><input type="tel" value={f.phone} onChange={set('phone')} /></label>
        <label className="fld"><span>Correo (para mandarle la invitación de calendario)</span><input type="email" value={f.email} onChange={set('email')} /></label>
        <label className="fld"><span>Notas</span><input value={f.notes} onChange={set('notes')} /></label>
        {err && <p className="err" role="alert">{err}</p>}
      </div>
      <div className="dr-f"><button className="btn" disabled={busy} onClick={save}>{busy ? 'Agendando…' : 'Agendar cita'}</button><button className="btn ghost" onClick={onClose}>Cancelar</button></div>
    </aside>
  );
}
