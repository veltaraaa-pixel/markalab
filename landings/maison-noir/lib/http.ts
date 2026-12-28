import 'server-only';
import { NextResponse, type NextRequest } from 'next/server';
import { getAdmin } from './supabase/server';
import { BookingError } from './bookings';

export const json = (data: unknown, status = 200) => NextResponse.json(data, { status });
export const ip = (req: NextRequest) => req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local';

export async function requireAdmin() {
  const user = await getAdmin();
  return user ? null : json({ error: 'No autorizado' }, 401);
}

export function handleError(e: unknown) {
  if (e instanceof BookingError) return json({ error: e.message, code: e.code }, e.code === 'not_found' ? 404 : e.code === 'slot_taken' ? 409 : 400);
  console.error(e);
  return json({ error: 'Ocurrió un error. Intenta de nuevo.' }, 500);
}
