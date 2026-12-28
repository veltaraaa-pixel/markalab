import { conBase } from '@/maison/lib/base';
import { integrationStatus, getCatalog } from '@/maison/lib/bookings';
import { db } from '@/maison/lib/supabase/server';
import { env } from '@/maison/lib/env';
import Closures from '@/maison/components/admin/Closures';

const DAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

export default async function Ajustes({ searchParams }: { searchParams: { google?: string } }) {
  const [st, cat, { data: closures }, q] = await Promise.all([integrationStatus(), getCatalog(), db().from('mn_closures').select('day, note').order('day'), searchParams]);
  const Dot = ({ on }: { on: boolean }) => <span className={on ? 'ok-dot' : 'off-dot'} aria-hidden="true" />;
  return (
    <>
      <div className="top"><div><h1>Ajustes</h1><p>Conexiones, horario y días cerrados</p></div></div>
      {q.google === 'conectado' && <div className="demo">Google Calendar quedó conectado. Las próximas citas llegarán a tu calendario y al del cliente.</div>}
      {q.google === 'error' && <div className="demo" style={{ color: 'var(--bad)' }}>No se pudo conectar Google. Revisa la URI de redirección y vuelve a intentar.</div>}
      {q.google === 'sin-configurar' && <div className="demo">Faltan GOOGLE_CLIENT_ID y GOOGLE_CLIENT_SECRET en Vercel.</div>}
      <div className="grid two">
        <div className="card"><h2>Google Calendar</h2><p className="sub">Cada cita se crea en tu calendario y el cliente recibe la invitación en el suyo</p>
          <p><Dot on={st.google.connected} />{st.google.connected ? `Conectado: ${st.google.email ?? 'cuenta de Google'}` : st.google.configured ? 'No conectado' : 'Sin configurar'}</p>
          <a className="btn" href={conBase("/api/google/connect")}>{st.google.connected ? 'Reconectar' : 'Conectar Google Calendar'}</a>
          <p className="muted" style={{ fontSize: 13, marginTop: 14 }}>Recordatorios en tu calendario: 60 y 15 minutos antes. Si el profesional tiene correo en la tabla staff, también se le invita.</p></div>
        <div className="card"><h2>Correo y recordatorios</h2><p className="sub">Confirmación con archivo de calendario y recordatorio 24 horas antes</p>
          <p><Dot on={st.email} />{st.email ? `Activo · remitente ${env.emailFrom}` : 'Sin configurar (RESEND_API_KEY)'}</p>
          <p><Dot on={Boolean(env.cronSecret)} />{env.cronSecret ? 'Cron de recordatorios activo (cada hora)' : 'Falta CRON_SECRET para el recordatorio de 24 h'}</p>
          <p><Dot on={st.ai} />{st.ai ? `Agente IA activo · ${env.aiModel}` : 'Agente IA sin configurar (DEEPSEEK_API_KEY)'}</p></div>
      </div>
      <div className="grid two" style={{ marginTop: 18 }}>
        <div className="card"><h2>Horario</h2><p className="sub">Se edita en Supabase, tabla business_hours</p>
          <dl className="kv">{[1, 2, 3, 4, 5, 6, 0].map((d) => { const h = cat.hours.find((x) => x.weekday === d); return [<dt key={`k${d}`}>{DAYS[d]}</dt>, <dd key={`v${d}`}>{h?.open_time ? `${h.open_time.slice(0, 5)} – ${h.close_time!.slice(0, 5)}` : 'Cerrado'}</dd>]; })}</dl></div>
        <div className="card"><h2>Días cerrados</h2><p className="sub">Vacaciones o días festivos: nadie podrá reservar esas fechas</p><Closures items={closures ?? []} /></div>
      </div>
    </>
  );
}
