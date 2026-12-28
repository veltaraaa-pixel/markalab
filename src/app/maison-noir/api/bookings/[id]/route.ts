import type { NextRequest } from 'next/server';
import { cancelBooking } from '@/maison/lib/bookings';
import { json, handleError } from '@/maison/lib/http';

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const { id } = await params;
  try { await cancelBooking(id, { token: req.nextUrl.searchParams.get('t') || '' }); return json({ ok: true }); } catch (e) { return handleError(e); }
}
