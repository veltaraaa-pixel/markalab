import type { NextRequest } from 'next/server';
import { loadBooking, bookingIcs } from '@/lib/bookings';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const b = await loadBooking(id);
  if (!b || b.manage_token !== req.nextUrl.searchParams.get('t')) return new Response('No encontrada', { status: 404 });
  return new Response(bookingIcs(b, b.status === 'cancelled' ? 'CANCEL' : 'PUBLISH'), {
    headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': 'attachment; filename="cita-maison-noir.ics"', 'Cache-Control': 'no-store' },
  });
}
