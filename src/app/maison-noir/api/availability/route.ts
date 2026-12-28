import type { NextRequest } from 'next/server';
import { getAvailability } from '@/maison/lib/bookings';
import { json, handleError } from '@/maison/lib/http';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams, service = p.get('service'), date = p.get('date'), staff = p.get('staff');
  if (!service || !date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return json({ error: 'Faltan service o date' }, 400);
  try { return json({ slots: await getAvailability(service, staff || null, date) }); } catch (e) { return handleError(e); }
}
