import type { NextRequest } from 'next/server';
import { createBooking, calendarLinks, fmtWhen, manageUrl } from '@/maison/lib/bookings';
import { rateLimit } from '@/maison/lib/agent/run';
import { json, handleError, ip } from '@/maison/lib/http';

export async function POST(req: NextRequest) {
  if (!rateLimit('book:' + ip(req), 8, 600_000)) return json({ error: 'Demasiados intentos. Espera unos minutos.' }, 429);
  try {
    const body = await req.json();
    const b = await createBooking({ ...body, source: 'web', status: 'confirmed' });
    return json({ id: b.id, when: fmtWhen(b.starts_at), service: b.service.name, staff: b.staff.name, manage: manageUrl(b), calendar: calendarLinks(b), emailSent: Boolean(b.client.email) }, 201);
  } catch (e) { return handleError(e); }
}
