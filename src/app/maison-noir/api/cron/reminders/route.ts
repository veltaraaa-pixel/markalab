import type { NextRequest } from 'next/server';
import { env } from '@/maison/lib/env';
import { sendDueReminders } from '@/maison/lib/bookings';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  if (!env.cronSecret || req.headers.get('authorization') !== `Bearer ${env.cronSecret}`) return new Response('No autorizado', { status: 401 });
  return Response.json({ sent: await sendDueReminders() });
}
