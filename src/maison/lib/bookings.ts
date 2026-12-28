import 'server-only';
import { DateTime } from 'luxon';
import { z } from 'zod';
import { db } from './supabase/server';
import { env, hasAI } from './env';
import { computeSlots, normalizePhone, pickStaff, type Slot } from './availability';
import { buildIcs, googleCalendarLink } from './ics';
import { createCalendarEvent, cancelCalendarEvent, googleStatus } from './google';
import { emailLayout, sendEmail } from './email';
import type { BookingFull, BusinessHour, Service, Staff } from './types';

export async function getCatalog() {
  const supa = db();
  const [s, t, h] = await Promise.all([
    supa.from('mn_services').select('*').eq('active', true).order('sort'),
    supa.from('mn_staff').select('*').eq('active', true).order('sort'),
    supa.from('mn_business_hours').select('*').order('weekday'),
  ]);
  return { services: (s.data ?? []) as Service[], staff: (t.data ?? []) as Staff[], hours: (h.data ?? []) as BusinessHour[] };
}

export async function getAvailability(serviceId: string, staffId: string | null, date: string): Promise<Slot[]> {
  const supa = db();
  const [{ data: service }, { data: staff }, { data: hours }, { data: closures }] = await Promise.all([
    supa.from('mn_services').select('duration_min').eq('id', serviceId).eq('active', true).maybeSingle(),
    supa.from('mn_staff').select('id').eq('active', true),
    supa.from('mn_business_hours').select('*'),
    supa.from('mn_closures').select('day').eq('day', date),
  ]);
  if (!service || !staff?.length) return [];
  const ids = staffId ? staff.filter((x) => x.id === staffId).map((x) => x.id) : staff.map((x) => x.id);
  const day = DateTime.fromISO(date, { zone: env.tz });
  const { data: busy } = await supa.from('mn_bookings').select('staff_id, starts_at, ends_at')
    .in('status', ['pending', 'confirmed']).lt('starts_at', day.endOf('day').toUTC().toISO()!).gt('ends_at', day.startOf('day').toUTC().toISO()!);
  return computeSlots({ date, tz: env.tz, durationMin: service.duration_min, staffIds: ids, hours: hours ?? [], closures: (closures ?? []).map((c) => c.day), busy: busy ?? [] });
}

export const BookingInput = z.object({
  serviceId: z.string().uuid(),
  staffId: z.string().uuid().nullable().optional(),
  startsAt: z.string().datetime(),
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().refine((p) => normalizePhone(p).length === 10, 'Teléfono de 10 dígitos'),
  email: z.string().trim().email().max(120).optional().or(z.literal('')),
  notes: z.string().max(500).optional(),
  source: z.enum(['web', 'chat', 'admin', 'whatsapp', 'walk_in']).default('web'),
  status: z.enum(['pending', 'confirmed']).default('confirmed'),
});
export type BookingInputT = z.infer<typeof BookingInput>;

export class BookingError extends Error { constructor(msg: string, public code: 'slot_taken' | 'invalid' | 'not_found') { super(msg); } }

export const fmtWhen = (iso: string) => DateTime.fromISO(iso).setZone(env.tz).setLocale('es').toFormat("cccc d 'de' LLLL 'a las' HH:mm");
export const manageUrl = (b: { id: string; manage_token: string }) => `${env.siteUrl}/cita/${b.id}?t=${b.manage_token}`;

export async function loadBooking(id: string): Promise<BookingFull | null> {
  const { data } = await db().from('mn_bookings').select('*, client:mn_clients(*), service:mn_services(*), staff:mn_staff(*)').eq('id', id).maybeSingle();
  return (data as BookingFull) ?? null;
}

export function bookingIcs(b: BookingFull, method: 'REQUEST' | 'PUBLISH' | 'CANCEL' = 'PUBLISH') {
  return buildIcs({
    uid: `${b.id}@maison-noir`, start: new Date(b.starts_at), end: new Date(b.ends_at), method, sequence: method === 'CANCEL' ? 1 : 0,
    title: `${b.service.name} · ${env.businessName}`, description: `Con ${b.staff.name}. Para cambiar o cancelar: ${manageUrl(b)}`,
    location: env.address, organizerName: env.businessName, organizerEmail: (env.emailFrom.match(/<([^>]+)>/)?.[1] ?? env.emailFrom).trim(), attendeeName: b.client.name, attendeeEmail: b.client.email || undefined,
    url: manageUrl(b), alarmsMin: [1440, 120],
  });
}

export function calendarLinks(b: BookingFull) {
  const ev = { title: `${b.service.name} · ${env.businessName}`, start: new Date(b.starts_at), end: new Date(b.ends_at), details: `Con ${b.staff.name}. Gestiona tu cita: ${manageUrl(b)}`, location: env.address };
  return { google: googleCalendarLink(ev), ics: `${env.siteUrl}/api/bookings/${b.id}/ics?t=${b.manage_token}` };
}

/** Crea la cita: valida el horario, guarda, la manda a Google Calendar y avisa por correo. */
export async function createBooking(raw: unknown): Promise<BookingFull> {
  const parsed = BookingInput.safeParse(raw);
  if (!parsed.success) throw new BookingError(parsed.error.issues.map((i) => i.message).join('; '), 'invalid');
  const i = parsed.data, supa = db();
  const { data: service } = await supa.from('mn_services').select('*').eq('id', i.serviceId).eq('active', true).maybeSingle();
  if (!service) throw new BookingError('Servicio no encontrado', 'not_found');

  const start = DateTime.fromISO(i.startsAt).setZone(env.tz);
  const slots = await getAvailability(service.id, i.staffId ?? null, start.toISODate()!);
  const slot = slots.find((s) => DateTime.fromISO(s.startsAt).toMillis() === start.toMillis());
  if (!slot && i.source !== 'admin') throw new BookingError('Ese horario ya no está disponible. Elige otro, por favor.', 'slot_taken');
  let staffId = i.staffId ?? null;
  if (!staffId) {
    if (!slot) throw new BookingError('Elige un profesional para ese horario.', 'invalid');
    const { data: dayBusy } = await supa.from('mn_bookings').select('staff_id, starts_at, ends_at').in('status', ['pending', 'confirmed'])
      .gte('starts_at', start.startOf('day').toUTC().toISO()!).lte('starts_at', start.endOf('day').toUTC().toISO()!);
    staffId = pickStaff(slot.staffIds, dayBusy ?? []);
  }

  const phone = normalizePhone(i.phone);
  const { data: client, error: cErr } = await supa.from('mn_clients')
    .upsert({ phone, name: i.name, ...(i.email ? { email: i.email } : {}) }, { onConflict: 'phone' }).select().single();
  if (cErr || !client) throw new Error(cErr?.message || 'No se pudo guardar el cliente');

  const end = start.plus({ minutes: service.duration_min });
  const { data: row, error } = await supa.from('mn_bookings').insert({
    client_id: client.id, service_id: service.id, staff_id: staffId, starts_at: start.toUTC().toISO(), ends_at: end.toUTC().toISO(),
    status: i.status, source: i.source, price_mxn: service.price_mxn, notes: i.notes ?? '',
  }).select('id').single();
  if (error) {
    if (error.code === '23P01') throw new BookingError('Alguien acaba de apartar ese horario. Elige otro, por favor.', 'slot_taken');
    throw new Error(error.message);
  }
  const b = (await loadBooking(row.id))!;
  await afterCreate(b);
  return b;
}

async function afterCreate(b: BookingFull) {
  const when = fmtWhen(b.starts_at), links = calendarLinks(b);
  const attendees = [b.client.email ? { email: b.client.email, name: b.client.name } : null, b.staff.email ? { email: b.staff.email, name: b.staff.name } : null].filter(Boolean) as { email: string; name: string }[];
  // 1) Calendario del admin (y del cliente como invitado)
  const eventId = await createCalendarEvent({
    bookingId: b.id, title: `${b.service.name} · ${b.client.name}`, location: env.address, start: new Date(b.starts_at), end: new Date(b.ends_at), attendees,
    description: `Cliente: ${b.client.name}\nTeléfono: ${b.client.phone}\nServicio: ${b.service.name} (${b.service.duration_min} min)\nProfesional: ${b.staff.name}\nOrigen: ${b.source}${b.notes ? `\nNotas: ${b.notes}` : ''}\n\nGestionar: ${manageUrl(b)}`,
  });
  if (eventId) await db().from('mn_bookings').update({ google_event_id: eventId }).eq('id', b.id);
  const googleInvited = Boolean(eventId && b.client.email);
  // 2) Correo al cliente: confirmación + .ics con recordatorios (si Google no lo invitó ya)
  if (b.client.email) await sendEmail({
    to: b.client.email, subject: `Tu cita en ${env.businessName}: ${when}`,
    html: emailLayout({
      title: `¡Listo, ${b.client.name.split(' ')[0]}!`,
      intro: googleInvited ? 'Tu cita quedó confirmada. Te enviamos también una invitación de calendario: acéptala y quedará en tu agenda con recordatorio.' : 'Tu cita quedó confirmada. Abre el archivo adjunto para guardarla en tu calendario con recordatorios 1 día y 2 horas antes.',
      rows: [['Servicio', b.service.name], ['Cuándo', when], ['Con', b.staff.name], ['Dónde', env.address]],
      buttons: [{ label: 'Agregar a Google Calendar', href: links.google }, { label: 'Cambiar o cancelar', href: manageUrl(b) }],
      foot: 'Te mandaremos un recordatorio un día antes. Cancelación sin costo hasta 2 horas antes.',
    }),
    ics: googleInvited ? undefined : { filename: 'cita-maison-noir.ics', content: bookingIcs(b, 'REQUEST'), method: 'REQUEST' },
  });
  // 3) Aviso al dueño por correo (respaldo si no tiene Google conectado)
  if (env.adminNotifyEmail) await sendEmail({
    to: env.adminNotifyEmail, subject: `Nueva cita: ${b.client.name} · ${when}`,
    html: emailLayout({ title: 'Nueva cita', intro: `Origen: ${b.source}.`, rows: [['Cliente', b.client.name], ['Teléfono', b.client.phone], ['Servicio', b.service.name], ['Cuándo', when], ['Con', b.staff.name]], buttons: [{ label: 'Abrir agenda', href: `${env.siteUrl}/admin/agenda` }] }),
    ics: eventId ? undefined : { filename: 'cita.ics', content: bookingIcs(b, 'PUBLISH'), method: 'PUBLISH' },
  });
}

export async function cancelBooking(id: string, opts: { token?: string; admin?: boolean }) {
  const b = await loadBooking(id);
  if (!b || (!opts.admin && b.manage_token !== opts.token)) throw new BookingError('Cita no encontrada', 'not_found');
  if (b.status === 'cancelled') return b;
  if (!opts.admin && new Date(b.starts_at).getTime() - Date.now() < 2 * 3600_000) throw new BookingError('Faltan menos de 2 horas: escríbenos por WhatsApp para cancelar.', 'invalid');
  await db().from('mn_bookings').update({ status: 'cancelled' }).eq('id', id);
  if (b.google_event_id) await cancelCalendarEvent(b.google_event_id);
  if (b.client.email) await sendEmail({
    to: b.client.email, subject: `Cita cancelada · ${env.businessName}`,
    html: emailLayout({ title: 'Tu cita fue cancelada', intro: 'Esperamos verte pronto.', rows: [['Servicio', b.service.name], ['Era', fmtWhen(b.starts_at)]], buttons: [{ label: 'Reservar otra fecha', href: `${env.siteUrl}/#reservar` }] }),
    ics: b.google_event_id ? undefined : { filename: 'cancelacion.ics', content: bookingIcs({ ...b, status: 'cancelled' }, 'CANCEL'), method: 'CANCEL' },
  });
  return { ...b, status: 'cancelled' as const };
}

/** Recordatorios 24 h antes (lo llama el cron cada hora). */
export async function sendDueReminders() {
  const now = DateTime.now(), from = now.plus({ hours: 23 }), to = now.plus({ hours: 25 });
  const { data } = await db().from('mn_bookings').select('id').in('status', ['pending', 'confirmed']).is('reminder_sent_at', null)
    .gte('starts_at', from.toUTC().toISO()!).lt('starts_at', to.toUTC().toISO()!);
  let sent = 0;
  for (const { id } of data ?? []) {
    const b = await loadBooking(id); if (!b) continue;
    if (b.client.email) await sendEmail({
      to: b.client.email, subject: `Recordatorio: mañana tienes cita en ${env.businessName}`,
      html: emailLayout({ title: 'Te esperamos mañana', intro: `Hola ${b.client.name.split(' ')[0]}, este es un recordatorio de tu cita.`, rows: [['Servicio', b.service.name], ['Cuándo', fmtWhen(b.starts_at)], ['Con', b.staff.name], ['Dónde', env.address]], buttons: [{ label: 'Cambiar o cancelar', href: manageUrl(b) }] }),
    });
    await db().from('mn_bookings').update({ reminder_sent_at: new Date().toISOString() }).eq('id', id);
    sent++;
  }
  return sent;
}

export const integrationStatus = async () => ({ google: await googleStatus(), email: Boolean(env.resendKey), ai: hasAI() });
