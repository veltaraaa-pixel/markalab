import type { NextRequest } from 'next/server';
import { cancelBooking } from '@/lib/bookings';
import { json, handleError } from '@/lib/http';

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try { await cancelBooking(id, { token: req.nextUrl.searchParams.get('t') || '' }); return json({ ok: true }); } catch (e) { return handleError(e); }
}
