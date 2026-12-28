/** Genera un archivo iCalendar (.ics) con alarmas, compatible con Google, Apple y Outlook. */
export interface IcsInput {
  uid: string; start: Date; end: Date; title: string; description: string; location: string;
  organizerName: string; organizerEmail?: string; attendeeName?: string; attendeeEmail?: string;
  method?: 'REQUEST' | 'PUBLISH' | 'CANCEL'; sequence?: number; url?: string;
  alarmsMin?: number[];      // minutos antes del inicio
}

const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
/** RFC 5545: líneas de máximo 75 octetos, continuadas con un espacio. */
function fold(line: string): string {
  const bytes = new TextEncoder().encode(line);
  if (bytes.length <= 75) return line;
  const parts: string[] = []; let cur = '', len = 0;
  for (const ch of line) {
    const n = new TextEncoder().encode(ch).length;
    if (len + n > (parts.length ? 74 : 75)) { parts.push(cur); cur = ''; len = 0; }
    cur += ch; len += n;
  }
  parts.push(cur);
  return parts.join('\r\n ');
}

export function buildIcs(i: IcsInput): string {
  const method = i.method ?? 'PUBLISH';
  const L: string[] = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Maison Noir//Reservas//ES', 'CALSCALE:GREGORIAN', `METHOD:${method}`,
    'BEGIN:VEVENT', `UID:${i.uid}`, `DTSTAMP:${fmt(new Date())}`, `DTSTART:${fmt(i.start)}`, `DTEND:${fmt(i.end)}`,
    `SEQUENCE:${i.sequence ?? 0}`, `SUMMARY:${esc(i.title)}`, `DESCRIPTION:${esc(i.description)}`, `LOCATION:${esc(i.location)}`,
    `STATUS:${method === 'CANCEL' ? 'CANCELLED' : 'CONFIRMED'}`,
  ];
  if (i.url) L.push(`URL:${i.url}`);
  if (i.organizerEmail) L.push(`ORGANIZER;CN=${esc(i.organizerName)}:mailto:${i.organizerEmail}`);
  if (i.attendeeEmail) L.push(`ATTENDEE;CN=${esc(i.attendeeName || i.attendeeEmail)};ROLE=REQ-PARTICIPANT;PARTSTAT=ACCEPTED:mailto:${i.attendeeEmail}`);
  if (method !== 'CANCEL') for (const m of i.alarmsMin ?? [1440, 120]) {
    L.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc('Recordatorio: ' + i.title)}`, `TRIGGER:-PT${m}M`, 'END:VALARM');
  }
  L.push('END:VEVENT', 'END:VCALENDAR');
  return L.map(fold).join('\r\n') + '\r\n';
}

/** Enlace para agregar el evento a Google Calendar del cliente con un toque. */
export function googleCalendarLink(i: { title: string; start: Date; end: Date; details: string; location: string }) {
  const p = new URLSearchParams({ action: 'TEMPLATE', text: i.title, dates: `${fmt(i.start)}/${fmt(i.end)}`, details: i.details, location: i.location });
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}

/** Enlace para Outlook.com / Microsoft 365. */
export function outlookCalendarLink(i: { title: string; start: Date; end: Date; details: string; location: string }) {
  const p = new URLSearchParams({ path: '/calendar/action/compose', rru: 'addevent', subject: i.title, startdt: i.start.toISOString(), enddt: i.end.toISOString(), body: i.details, location: i.location });
  return `https://outlook.live.com/calendar/0/deeplink/compose?${p.toString()}`;
}
