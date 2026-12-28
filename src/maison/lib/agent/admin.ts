import 'server-only';
import { DateTime } from 'luxon';
import { env } from '../env';
import { db } from '../supabase/server';
import { getAvailability, createBooking, cancelBooking, fmtWhen, getCatalog, BookingError } from '../bookings';
import { STATUS_LABEL, type BookingStatus } from '../types';
import type { Tool } from './run';

const day = (d: string) => DateTime.fromISO(d, { zone: env.tz });
const range = (from: string, to: string) => [day(from).startOf('day').toUTC().toISO()!, day(to).endOf('day').toUTC().toISO()!];

export function adminSystemPrompt() {
  const now = DateTime.now().setZone(env.tz).setLocale('es');
  return `Eres el asistente del panel de administración de ${env.businessName}. Hablas con el dueño o el encargado, en español de México, directo y claro.
Hoy es ${now.toFormat("cccc d 'de' LLLL 'de' yyyy, HH:mm")} (${env.tz}).
Usa siempre las herramientas para responder con datos reales: agenda, ingresos, clientes, horarios libres, ranking del equipo. Da cifras en pesos mexicanos.
Puedes agendar, cancelar o cambiar el estado de una cita, pero antes repite qué vas a hacer y pide confirmación explícita.
Cuando sea útil, sugiere una acción concreta (por ejemplo, escribir a clientes inactivos o llenar huecos de la agenda). Nunca inventes datos.`;
}

export const adminTools: Tool<object>[] = [
  {
    def: { name: 'agenda', description: 'Citas de un rango de fechas (incluye id, hora, cliente, servicio, profesional y estado).', input_schema: { type: 'object', properties: { from: { type: 'string', description: 'YYYY-MM-DD' }, to: { type: 'string', description: 'YYYY-MM-DD, opcional' } }, required: ['from'] } },
    run: async (i: { from: string; to?: string }) => {
      const [a, b] = range(i.from, i.to || i.from);
      const { data } = await db().from('mn_bookings').select('id, starts_at, status, price_mxn, client:mn_clients(name, phone), service:mn_services(name), staff:mn_staff(name)').gte('starts_at', a).lte('starts_at', b).order('starts_at');
      return (data ?? []).map((x: any) => ({ id: x.id, when: fmtWhen(x.starts_at), client: x.client?.name, phone: x.client?.phone, service: x.service?.name, staff: x.staff?.name, status: STATUS_LABEL[x.status as BookingStatus], price: Number(x.price_mxn) }));
    },
  },
  {
    def: { name: 'revenue', description: 'Ingresos (citas completadas), número de servicios, ticket promedio, inasistencias y cancelaciones en un rango.', input_schema: { type: 'object', properties: { from: { type: 'string' }, to: { type: 'string' } }, required: ['from', 'to'] } },
    run: async (i: { from: string; to: string }) => {
      const [a, b] = range(i.from, i.to);
      const { data } = await db().from('mn_bookings').select('status, price_mxn, service:mn_services(name), staff:mn_staff(name)').gte('starts_at', a).lte('starts_at', b);
      const done = (data ?? []).filter((x) => x.status === 'completed'), total = done.reduce((s, x) => s + Number(x.price_mxn), 0);
      const by = (k: 'service' | 'staff') => Object.entries(done.reduce<Record<string, number>>((m, x: any) => { const n = x[k]?.name ?? '—'; m[n] = (m[n] ?? 0) + Number(x.price_mxn); return m; }, {})).sort((p, q) => q[1] - p[1]);
      return { total_mxn: total, services: done.length, avg_ticket: done.length ? Math.round(total / done.length) : 0, no_show: (data ?? []).filter((x) => x.status === 'no_show').length, cancelled: (data ?? []).filter((x) => x.status === 'cancelled').length, by_service: by('service'), by_staff: by('staff') };
    },
  },
  {
    def: { name: 'free_slots', description: 'Horarios libres de una fecha para un servicio (si no se indica, el primero del catálogo).', input_schema: { type: 'object', properties: { date: { type: 'string' }, service_id: { type: 'string' } }, required: ['date'] } },
    run: async (i: { date: string; service_id?: string }) => {
      const { services, staff } = await getCatalog();
      const sid = i.service_id || services[0]?.id; if (!sid) return { error: 'Sin servicios' };
      const slots = await getAvailability(sid, null, i.date);
      return { service: services.find((s) => s.id === sid)?.name, slots: slots.map((s) => ({ time: s.time, starts_at: s.startsAt, staff: s.staffIds.map((id) => staff.find((t) => t.id === id)?.name) })) };
    },
  },
  {
    def: { name: 'clients', description: 'Clientes con visitas, gasto total y última visita. mode: top (más valiosos), inactive (sin venir hace N días), search (por nombre o teléfono).', input_schema: { type: 'object', properties: { mode: { type: 'string', enum: ['top', 'inactive', 'search'] }, days: { type: 'number' }, query: { type: 'string' } }, required: ['mode'] } },
    run: async (i: { mode: string; days?: number; query?: string }) => {
      let q = db().from('mn_clients').select('id, name, phone, email, bookings:mn_bookings(status, starts_at, price_mxn)');
      if (i.mode === 'search' && i.query) q = q.or(`name.ilike.%${i.query.replace(/[%,]/g, '')}%,phone.ilike.%${i.query.replace(/\D/g, '')}%`);
      const { data } = await q.limit(500);
      const rows = (data ?? []).map((c: any) => { const done = c.bookings.filter((b: any) => b.status === 'completed'); const last = done.map((b: any) => b.starts_at).sort().pop(); return { id: c.id, name: c.name, phone: c.phone, email: c.email, visits: done.length, spent: done.reduce((s: number, b: any) => s + Number(b.price_mxn), 0), last_visit: last ? fmtWhen(last) : null, days_since: last ? Math.round((Date.now() - Date.parse(last)) / 864e5) : null }; });
      if (i.mode === 'inactive') return rows.filter((r) => r.days_since !== null && r.days_since >= (i.days ?? 45)).sort((a, b) => b.spent - a.spent).slice(0, 25);
      return rows.sort((a, b) => b.spent - a.spent).slice(0, 25);
    },
  },
  {
    def: { name: 'create_booking', description: 'Agenda una cita (después de confirmar con el admin). Usa starts_at de free_slots.', input_schema: { type: 'object', properties: { service_id: { type: 'string' }, starts_at: { type: 'string' }, staff_id: { type: 'string' }, name: { type: 'string' }, phone: { type: 'string' }, email: { type: 'string' } }, required: ['service_id', 'starts_at', 'name', 'phone'] } },
    run: async (i) => { try { const b = await createBooking({ serviceId: i.service_id, staffId: i.staff_id || null, startsAt: i.starts_at, name: i.name, phone: i.phone, email: i.email || '', source: 'admin' }); return { ok: true, id: b.id, when: fmtWhen(b.starts_at), staff: b.staff.name }; } catch (e) { if (e instanceof BookingError) return { ok: false, error: e.message }; throw e; } },
  },
  {
    def: { name: 'update_booking', description: 'Cambia el estado de una cita: confirmed, completed, no_show o cancelled (después de confirmar con el admin).', input_schema: { type: 'object', properties: { booking_id: { type: 'string' }, status: { type: 'string', enum: ['confirmed', 'completed', 'no_show', 'cancelled'] } }, required: ['booking_id', 'status'] } },
    run: async (i: { booking_id: string; status: BookingStatus }) => {
      if (i.status === 'cancelled') { await cancelBooking(i.booking_id, { admin: true }); return { ok: true }; }
      const { error } = await db().from('mn_bookings').update({ status: i.status }).eq('id', i.booking_id);
      return error ? { ok: false, error: error.message } : { ok: true };
    },
  },
];
