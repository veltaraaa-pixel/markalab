import { db } from '@/maison/lib/supabase/server';
import ClientsView, { type ClientRow } from '@/maison/components/admin/ClientsView';

export default async function Clientes() {
  const { data } = await db().from('mn_clients').select('id, name, phone, email, notes, created_at, bookings:mn_bookings(id, status, starts_at, price_mxn, service:mn_services(name))').order('created_at', { ascending: false }).limit(2000);
  const now = Date.now();
  const rows: ClientRow[] = (data ?? []).map((c: any) => {
    const done = c.bookings.filter((b: any) => b.status === 'completed'), last = done.map((b: any) => b.starts_at).sort().pop() ?? null;
    const next = c.bookings.filter((b: any) => ['confirmed', 'pending'].includes(b.status) && Date.parse(b.starts_at) > now).map((b: any) => b.starts_at).sort()[0] ?? null;
    return { id: c.id, name: c.name, phone: c.phone, email: c.email, notes: c.notes, created_at: c.created_at, visits: done.length, spent: done.reduce((s: number, b: any) => s + Number(b.price_mxn), 0), last, next, daysSince: last ? Math.round((now - Date.parse(last)) / 864e5) : null,
      history: c.bookings.sort((a: any, b: any) => b.starts_at.localeCompare(a.starts_at)).slice(0, 10).map((b: any) => ({ id: b.id, starts_at: b.starts_at, status: b.status, service: b.service?.name ?? '' })) };
  });
  return <ClientsView rows={rows} />;
}
