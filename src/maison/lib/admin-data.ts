import 'server-only';
import { DateTime } from 'luxon';
import { db } from './supabase/server';
import { env } from './env';
import type { BookingStatus } from './types';

export interface Row { id: string; starts_at: string; ends_at: string; status: BookingStatus; source: string; price_mxn: number; notes: string; staff_id: string; service_id: string; client_id: string; client: { name: string; phone: string; email: string | null }; service: { name: string; duration_min: number }; staff: { name: string } }

export const zNow = () => DateTime.now().setZone(env.tz);
export const zDay = (iso: string) => DateTime.fromISO(iso, { zone: env.tz });

export async function bookingsBetween(from: DateTime, to: DateTime): Promise<Row[]> {
  const { data, error } = await db().from('mn_bookings')
    .select('id, starts_at, ends_at, status, source, price_mxn, notes, staff_id, service_id, client_id, client:mn_clients(name, phone, email), service:mn_services(name, duration_min), staff:mn_staff(name)')
    .gte('starts_at', from.toUTC().toISO()!).lt('starts_at', to.toUTC().toISO()!).order('starts_at').limit(5000);
  if (error) throw error;
  return (data ?? []) as unknown as Row[];
}

export const income = (rows: Row[]) => rows.filter((r) => r.status === 'completed').reduce((s, r) => s + Number(r.price_mxn), 0);
export const money = (n: number) => `$${Math.round(n).toLocaleString('es-MX')}`;
export const pct = (a: number, b: number) => (b ? Math.round(((a - b) / b) * 100) : null);
export const hm = (iso: string) => DateTime.fromISO(iso).setZone(env.tz).toFormat('HH:mm');
export const initials = (n: string) => n.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
export const SOURCE: Record<string, string> = { web: 'Sitio web', chat: 'Asistente IA', admin: 'Panel', whatsapp: 'WhatsApp', walk_in: 'Sin cita' };
