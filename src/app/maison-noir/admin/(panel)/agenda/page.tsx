import { bookingsBetween, zDay, zNow } from '@/maison/lib/admin-data';
import { getCatalog } from '@/maison/lib/bookings';
import { db } from '@/maison/lib/supabase/server';
import AgendaView from '@/maison/components/admin/AgendaView';

export default async function Agenda({ searchParams }: { searchParams: { d?: string; v?: string; s?: string; nueva?: string } }) {
  const q = await searchParams;
  const day = q.d && /^\d{4}-\d{2}-\d{2}$/.test(q.d) ? zDay(q.d) : zNow().startOf('day');
  const view = q.v === 'week' ? 'week' : 'day';
  const from = view === 'week' ? day.startOf('week') : day.startOf('day'), to = view === 'week' ? from.plus({ days: 7 }) : from.plus({ days: 1 });
  const [rows, cat, { data: closures }] = await Promise.all([bookingsBetween(from, to), getCatalog(), db().from('mn_closures').select('day')]);
  return <AgendaView rows={rows} services={cat.services} staff={cat.staff} hours={cat.hours} closures={(closures ?? []).map((c) => c.day)} date={day.toISODate()!} view={view} staffFilter={q.s ?? ''} openNew={q.nueva === '1'} today={zNow().toISODate()!} nowMin={zNow().hour * 60 + zNow().minute} />;
}
