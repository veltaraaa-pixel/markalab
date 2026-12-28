import { conBase } from '@/maison/lib/base';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { loadBooking, fmtWhen, calendarLinks } from '@/maison/lib/bookings';
import { env } from '@/maison/lib/env';
import { STATUS_LABEL } from '@/maison/lib/types';
import CancelButton from './CancelButton';

export const metadata: Metadata = { title: 'Tu cita', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function CitaPage({ params, searchParams }: { params: { id: string }; searchParams: { t?: string } }) {
  const [{ id }, { t }] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const b = await loadBooking(id);
  if (!b || b.manage_token !== t) notFound();
  const links = calendarLinks(b), active = b.status === 'confirmed' || b.status === 'pending';
  return (
    <main className="manage">
      <div className="card">
        <a className="logo" href={conBase("/")}>MAISON <i>Noir</i></a>
        <h1 style={{ fontSize: 40, marginTop: 28 }}>{active ? 'Tu cita' : `Cita ${STATUS_LABEL[b.status].toLowerCase()}`}</h1>
        <dl>
          <dt>Servicio</dt><dd>{b.service.name}</dd>
          <dt>Cuándo</dt><dd>{fmtWhen(b.starts_at).replace(/^./, (c) => c.toUpperCase())}</dd>
          <dt>Con</dt><dd>{b.staff.name}</dd>
          <dt>Dónde</dt><dd>{env.address}</dd>
          <dt>Estado</dt><dd>{STATUS_LABEL[b.status]}</dd>
        </dl>
        {active && <>
          <p style={{ color: 'var(--muted)' }}>Guárdala en tu calendario con recordatorio:</p>
          <div className="cal-btns" style={{ justifyContent: 'flex-start' }}>
            <a className="btn" href={links.google} target="_blank" rel="noopener">Google Calendar</a>
            <a className="btn ghost" href={links.ics}>Apple / Outlook (.ics)</a>
          </div>
          <div style={{ marginTop: 32, paddingTop: 24, borderTop: '1px solid var(--line)', display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
            <CancelButton id={b.id} token={b.manage_token} />
            {env.whatsapp && <a href={`https://wa.me/${env.whatsapp}?text=${encodeURIComponent(`Hola, quiero cambiar mi cita del ${fmtWhen(b.starts_at)}.`)}`} target="_blank" rel="noopener" style={{ color: 'var(--accent)' }}>Cambiar fecha por WhatsApp</a>}
          </div>
        </>}
        {!active && <a className="btn" href={conBase("/#reservar")} style={{ marginTop: 12 }}>Reservar otra cita</a>}
      </div>
    </main>
  );
}
