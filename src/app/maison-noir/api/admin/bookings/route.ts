import type { NextRequest } from 'next/server';
import { createBooking, fmtWhen } from '@/maison/lib/bookings';
import { json, handleError, requireAdmin } from '@/maison/lib/http';

export async function POST(req: NextRequest) {
  const deny = await requireAdmin(); if (deny) return deny;
  try { const b = await createBooking({ ...(await req.json()), source: 'admin' }); return json({ id: b.id, when: fmtWhen(b.starts_at) }, 201); } catch (e) { return handleError(e); }
}
