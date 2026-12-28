import { conBase } from '@/maison/lib/base';
import Link from 'next/link';
import { db } from '@/maison/lib/supabase/server';
import { bookingsBetween, income, money, pct, zNow, hm, initials, SOURCE } from '@/maison/lib/admin-data';
import { Bars, HBars, Kpi, Status } from '@/maison/components/admin/ui';
import { integrationStatus } from '@/maison/lib/bookings';

export default async function Resumen() {
  const now = zNow(), today = now.startOf('day');
  const rows = await bookingsBetween(today.minus({ weeks: 8 }), today.plus({ days: 1 }));
  const wk = rows.filter((r) => r.starts_at >= today.minus({ days: 6 }).toUTC().toISO()!);
  const pwk = rows.filter((r) => r.starts_at >= today.minus({ days: 13 }).toUTC().toISO()! && r.starts_at < today.minus({ days: 6 }).toUTC().toISO()!);
  const todays = rows.filter((r) => r.starts_at >= today.toUTC().toISO()! && r.status !== 'cancelled');
  const weeks = Array.from({ length: 8 }, (_, i) => { const end = today.minus({ weeks: 7 - i }).plus({ days: 1 }), start = end.minus({ days: 7 }); return { l: start.setLocale('es').toFormat('d LLL'), v: income(rows.filter((r) => r.starts_at >= start.toUTC().toISO()! && r.starts_at < end.toUTC().toISO()!)) }; });
  const last30 = rows.filter((r) => r.starts_at >= today.minus({ days: 29 }).toUTC().toISO()! && r.status === 'completed');
  const bySvc = Object.entries(last30.reduce<Record<string, number>>((m, r) => { m[r.service.name] = (m[r.service.name] ?? 0) + 1; return m; }, {})).sort((a, b) => b[1] - a[1]);
  const { count: newClients } = await db().from('mn_clients').select('id', { count: 'exact', head: true }).gte('created_at', today.minus({ days: 30 }).toUTC().toISO()!);
  const online = wk.filter((r) => r.source === 'web' || r.source === 'chat').length;
  const st = await integrationStatus();
  return (
    <>
      <div className="top"><div><h1>Hola, buen día</h1><p>{(() => { const t = now.setLocale('es').toFormat("cccc d 'de' LLLL"); return t[0].toUpperCase() + t.slice(1); })()}</p></div>
        <div style={{ display: 'flex', gap: 10 }}><Link className="btn ghost" href={conBase("/admin/agenda")}>Ver agenda</Link><Link className="btn" href={conBase("/admin/agenda?nueva=1")}>+ Nueva cita</Link></div></div>
      {!st.google.connected && <div className="demo">Conecta tu Google Calendar en <Link href={conBase("/admin/ajustes")} style={{ color: 'var(--accent)', fontWeight: 600, marginLeft: 4 }}>Ajustes</Link> para que cada cita llegue a tu calendario y al del cliente.</div>}
      <div className="grid kpis">
        <Kpi label="Ingresos de los últimos 7 días" value={money(income(wk))} trend={pct(income(wk), income(pwk))} />
        <Kpi label="Citas de los últimos 7 días" value={wk.filter((r) => r.status !== 'cancelled').length} trend={pct(wk.length, pwk.length)} />
        <Kpi label="Clientes nuevos (30 días)" value={newClients ?? 0} note="Registrados al reservar" />
        <Kpi label="Reservas en línea (7 días)" value={online} note="Sitio web y asistente IA" />
      </div>
      <div className="grid wide" style={{ marginTop: 18 }}>
        <div className="card"><h2>Ingresos por semana</h2><p className="sub">Últimas 8 semanas · citas completadas</p><Bars labels={weeks.map((w) => w.l)} values={weeks.map((w) => w.v)} fmt={money} height={300} /></div>
        <div className="card"><h2>Hoy</h2><p className="sub">{todays.length} citas programadas</p>
          <div className="list">{todays.slice(0, 8).map((r) => (
            <div className="row" key={r.id}><span className="tm">{hm(r.starts_at)}</span><div style={{ flex: 1, minWidth: 0 }}><b>{r.client.name}</b><div className="muted" style={{ fontSize: 13 }}>{r.service.name} · {r.staff.name} · {SOURCE[r.source] ?? r.source}</div></div><Status s={r.status} /></div>
          ))}{!todays.length && <p className="muted">Sin citas hoy.</p>}</div>
          {todays.length > 8 && <Link className="btn ghost sm" href={conBase("/admin/agenda")} style={{ marginTop: 10 }}>Ver las {todays.length}</Link>}
        </div>
      </div>
      <div className="grid two" style={{ marginTop: 18 }}>
        <div className="card"><h2>Servicios más vendidos</h2><p className="sub">Últimos 30 días</p>{bySvc.length ? <HBars rows={bySvc} /> : <p className="muted">Aún no hay servicios completados.</p>}</div>
        <div className="card"><h2>Próximos pasos</h2><p className="sub">Atajos</p>
          <div className="list">
            <div className="row"><span className="av">IA</span><div style={{ flex: 1 }}><b>Pregúntale al asistente</b><div className="muted" style={{ fontSize: 13 }}>“¿Qué clientes no han vuelto en 45 días?”</div></div><Link className="btn ghost sm" href={conBase("/admin/asistente")}>Abrir</Link></div>
            <div className="row"><span className="av">{initials('Reportes')}</span><div style={{ flex: 1 }}><b>Revisa el mes</b><div className="muted" style={{ fontSize: 13 }}>Ingresos por profesional y horas pico</div></div><Link className="btn ghost sm" href={conBase("/admin/reportes")}>Ver</Link></div>
          </div>
        </div>
      </div>
    </>
  );
}
