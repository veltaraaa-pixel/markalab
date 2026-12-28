import 'server-only';
import { env, hasGoogle } from './env';
import { db } from './supabase/server';

/**
 * Google Calendar por OAuth: el dueño conecta su cuenta una vez desde el panel.
 * Cada cita se crea en su calendario con el cliente como invitado (sendUpdates=all),
 * así Google le manda la invitación y la cita aparece también en el calendario del cliente.
 */
const SCOPES = ['openid', 'email', 'https://www.googleapis.com/auth/calendar.events'];
const redirectUri = () => `${env.siteUrl}/api/google/callback`;

export function googleAuthUrl(state: string) {
  const p = new URLSearchParams({
    client_id: env.googleClientId, redirect_uri: redirectUri(), response_type: 'code', scope: SCOPES.join(' '),
    access_type: 'offline', prompt: 'consent', include_granted_scopes: 'true', state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${p}`;
}

export async function exchangeCode(code: string) {
  const r = await fetch(env.googleTokenUrl, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ code, client_id: env.googleClientId, client_secret: env.googleClientSecret, redirect_uri: redirectUri(), grant_type: 'authorization_code' }),
  });
  const j = await r.json();
  if (!r.ok || !j.refresh_token) throw new Error(`Google no devolvió refresh_token: ${j.error_description || j.error || r.status}`);
  let email: string | null = null;
  try { email = JSON.parse(Buffer.from(String(j.id_token).split('.')[1], 'base64url').toString()).email ?? null; } catch { /* opcional */ }
  await db().from('mn_integrations').upsert({ provider: 'google', refresh_token: j.refresh_token, account_email: email, updated_at: new Date().toISOString() });
  return email;
}

let cache: { token: string; exp: number } | null = null;
async function accessToken(): Promise<{ token: string; calendarId: string } | null> {
  if (!hasGoogle()) return null;
  const { data } = await db().from('mn_integrations').select('refresh_token, calendar_id').eq('provider', 'google').maybeSingle();
  if (!data) return null;
  if (cache && cache.exp > Date.now() + 60_000) return { token: cache.token, calendarId: data.calendar_id };
  const r = await fetch(env.googleTokenUrl, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ refresh_token: data.refresh_token, client_id: env.googleClientId, client_secret: env.googleClientSecret, grant_type: 'refresh_token' }),
  });
  const j = await r.json();
  if (!r.ok) { console.error('[google] refresh falló', j); return null; }
  cache = { token: j.access_token, exp: Date.now() + j.expires_in * 1000 };
  return { token: j.access_token, calendarId: data.calendar_id };
}

export async function googleStatus() {
  if (!hasGoogle()) return { configured: false, connected: false, email: null as string | null };
  const { data } = await db().from('mn_integrations').select('account_email').eq('provider', 'google').maybeSingle();
  return { configured: true, connected: Boolean(data), email: data?.account_email ?? null };
}

export interface CalendarEventInput {
  bookingId: string; title: string; description: string; location: string; start: Date; end: Date;
  attendees: { email: string; name?: string }[];
}

/** Crea el evento; devuelve el id o null si Google no está conectado o falla (la reserva no se pierde). */
export async function createCalendarEvent(e: CalendarEventInput): Promise<string | null> {
  const auth = await accessToken(); if (!auth) return null;
  const r = await fetch(`${env.googleApiBase}/calendar/v3/calendars/${encodeURIComponent(auth.calendarId)}/events?sendUpdates=all`, {
    method: 'POST', headers: { Authorization: `Bearer ${auth.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      summary: e.title, description: e.description, location: e.location,
      start: { dateTime: e.start.toISOString(), timeZone: env.tz }, end: { dateTime: e.end.toISOString(), timeZone: env.tz },
      attendees: e.attendees.map((a) => ({ email: a.email, displayName: a.name })),
      reminders: { useDefault: false, overrides: [{ method: 'popup', minutes: 60 }, { method: 'popup', minutes: 15 }] },
      extendedProperties: { private: { bookingId: e.bookingId } },
      guestsCanModify: false, guestsCanInviteOthers: false,
    }),
  });
  const j = await r.json();
  if (!r.ok) { console.error('[google] crear evento falló', j); return null; }
  return j.id as string;
}

export async function cancelCalendarEvent(eventId: string) {
  const auth = await accessToken(); if (!auth) return;
  const r = await fetch(`${env.googleApiBase}/calendar/v3/calendars/${encodeURIComponent(auth.calendarId)}/events/${eventId}?sendUpdates=all`, {
    method: 'DELETE', headers: { Authorization: `Bearer ${auth.token}` },
  });
  if (!r.ok && r.status !== 410) console.error('[google] cancelar evento falló', r.status);
}
