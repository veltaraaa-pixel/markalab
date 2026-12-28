import { conBase } from '@/maison/lib/base';
import Link from 'next/link';
import { bookingsBetween, income, money, pct, zNow, SOURCE } from '@/maison/lib/admin-data';
import { getCatalog } from '@/maison/lib/bookings';
import { env } from '@/maison/lib/env';
import { Bars, HBars, Kpi } from '@/maison/components/admin/ui';
import { DateTime } from 'luxon';

const DAYN = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

export default async function Reportes({ searchParams }: { searchParams: { p?: string } }) {
  const p = [7, 30, 90].includes(Number((await searchParams).p)) ? Number((await searchParams).p) : 30;
  const end = zNow().startOf('day').plus({ days: 1 }), from = end.minus({ days: p }), prevFrom = from.minus({ days: p });
  const [all, cat] = await Promise.all([bookingsBetween(prevFrom, end), getCatalog()]);
  const cur = all.filter((r) => r.starts_at >= from.toUTC().toISO()!), prev = all.filter((r) => r.starts_at < from.toUTC().toISO()!);
  const done = cur.filter((r) => r.status === 'completed'), pdone = prev.filter((r) => r.status === 'completed');
  const inc = income(cur), pinc = income(prev), booked = cur.filter((r) => r.status !== 'cancelled').length;
  const local = (iso: string) => DateTime.fromISO(iso).setZone(env.tz);
  const buckets = p <= 30 ? Array.from({ length: p }, (_, i) => from.plus({ days: i })).map((d) => ({ l: d.toFormat('d'), v: income(cur.filter((r) => local(r.starts_at).hasSame(d, 'day'))) }))
    : Array.from({ length: Math.ceil(p / 7) }, (_, i) => from.plus({ weeks: i })).map((d) => ({ l: d.setLocale('es').toFormat('d LLL'), v: income(cur.filter((r) => { const x = local(r.starts_at); return x >= d && x < d.plus({ weeks: 1 }); })) }));
  const openDays = Array.from({ length: p }, (_, i) => from.plus({ days: i })).filter((d) => cat.hours.find((h) => h.weekday === d.weekday % 7)?.open_time);
  const capMin = openDays.reduce((s, d) => { const h = cat.hours.find((x) => x.weekday === d.weekday % 7)!; const [a, b] = [h.open_time!, h.close_time!].map((t) => +t.slice(0, 2) * 60 + +t.slice(3, 5)); return s + (b - a); }, 0);
  const perStaff = cat.staff.map((s) => { const mine = cur.filter((r) => r.staff_id === s.id); const mins = mine.filter((r) => r.status !== 'cancelled').reduce((t, r) => t + (Date.parse(r.ends_at) - Date.parse(r.starts_at)) / 60000, 0); return { s, n: mine.filter((r) => r.status === 'completed').length, inc: income(mine), occ: capMin ? Math.round((mins / capMin) * 100) : 0, no: mine.filter((r) => r.status === 'no_show').length }; }).sort((a, b) => b.inc - a.inc);
  const perSvc = Object.entries(done.reduce<Record<string, number>>((m, r) => { m[r.service.name] = (m[r.service.name] ?? 0) + Number(r.price_mxn); return m; }, {})).sort((a, b) => b[1] - a[1]);
  const src = Object.entries(cur.reduce<Record<string, number>>((m, r) => { const k = SOURCE[r.source] ?? r.source; m[k] = (m[k] ?? 0) + 1; return m; }, {})).sort((a, b) => b[1] - a[1]);
  const heat: Record<string, number> = {}; cur.filter((r) => r.status !== 'cancelled').forEach((r) => { const x = local(r.starts_at); const k = `${x.weekday % 7}-${x.hour}`; heat[k] = (heat[k] ?? 0) + 1; });
  const hmax = Math.max(1, ...Object.values(heat));
  const opens = cat.hours.filter((h) => h.open_time), hFrom = Math.min(...opens.map((h) => +h.open_time!.slice(0, 2)), 10), hTo = Math.max(...opens.map((h) => +h.close_time!.slice(0, 2)), 19);
  const hours = Array.from({ length: hTo - hFrom }, (_, i) => hFrom + i), days = [1, 2, 3, 4, 5, 6, 0].filter((d) => cat.hours.find((h) => h.weekday === d)?.open_time);
  const tk = done.length ? inc / done.length : 0, ptk = pdone.length ? pinc / pdone.length : 0;
  return (
    <>
      <div className="top"><div><h1>Reportes</h1><p>{from.setLocale('es').toFormat('d LLL')} – {end.minus({ days: 1 }).setLocale('es').toFormat('d LLL yyyy')}</p></div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}><div className="seg" role="group" aria-label="Periodo">{[7, 30, 90].map((d) => <Link key={d} href={conBase(`/admin/reportes?p=${d}`)} aria-current={p === d ? 'true' : undefined}>{d} días</Link>)}</div>
          <a className="btn ghost" href={conBase(`/api/admin/export?from=${from.toISODate()}&to=${end.minus({ days: 1 }).toISODate()}`)}>Exportar CSV</a></div></div>
      <div className="grid kpis">
        <Kpi label="Ingresos" value={money(inc)} trend={pct(inc, pinc)} />
        <Kpi label="Servicios realizados" value={done.length} trend={pct(done.length, pdone.length)} />
        <Kpi label="Ticket promedio" value={money(tk)} trend={pct(tk, ptk)} />
        <Kpi label="No asistieron" value={`${booked ? Math.round((cur.filter((r) => r.status === 'no_show').length / booked) * 100) : 0}%`} note={`${cur.filter((r) => r.status === 'cancelled').length} cancelaciones`} />
      </div>
      <div className="card" style={{ marginTop: 18 }}><h2>Ingresos {p <= 30 ? 'por día' : 'por semana'}</h2><p className="sub">Solo citas completadas</p><Bars labels={buckets.map((b) => b.l)} values={buckets.map((b) => b.v)} fmt={money} /></div>
      <div className="grid two" style={{ marginTop: 18 }}>
        <div className="card"><h2>Por profesional</h2><p className="sub">Servicios, ingresos y ocupación de su agenda</p><div className="tbl"><table style={{ minWidth: 420 }}><thead><tr><th>Profesional</th><th>Servicios</th><th>Ingresos</th><th>Ocupación</th><th>No-show</th></tr></thead><tbody>{perStaff.map((r) => <tr key={r.s.id} style={{ cursor: 'default' }}><td><b>{r.s.name}</b><div className="muted" style={{ fontSize: 12 }}>{r.s.specialty}</div></td><td>{r.n}</td><td>{money(r.inc)}</td><td>{r.occ}%</td><td>{r.no}</td></tr>)}</tbody></table></div></div>
        <div className="card"><h2>Ingresos por servicio</h2><p className="sub">Qué deja más dinero</p>{perSvc.length ? <HBars rows={perSvc} fmt={money} /> : <p className="muted">Sin datos en este periodo.</p>}</div>
      </div>
      <div className="grid two" style={{ marginTop: 18 }}>
        <div className="card"><h2>Horas pico</h2><p className="sub">Citas por día y hora · más intenso = más ocupado</p>
          <div className="heat" style={{ gridTemplateColumns: `44px repeat(${hours.length}, minmax(0,1fr))` }}><span />{hours.map((h) => <span key={h} style={{ textAlign: 'center' }}>{h}</span>)}
            {days.flatMap((d) => [<span key={`l${d}`} style={{ alignSelf: 'center' }}>{DAYN[d]}</span>, ...hours.map((h) => { const v = heat[`${d}-${h}`] ?? 0; return <i key={`${d}-${h}`} style={{ opacity: 0.08 + (v / hmax) * 0.92 }} title={`${DAYN[d]} ${h}:00 · ${v} citas`} />; })])}</div></div>
        <div className="card"><h2>¿De dónde llegan las citas?</h2><p className="sub">Canal de reserva</p>{src.length ? <HBars rows={src} fmt={(v) => `${Math.round((v / cur.length) * 100)}%`} /> : <p className="muted">Sin datos.</p>}</div>
      </div>
    </>
  );
}
