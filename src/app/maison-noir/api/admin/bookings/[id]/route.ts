import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/maison/lib/supabase/server';
import { cancelBooking } from '@/maison/lib/bookings';
import { json, handleError, requireAdmin } from '@/maison/lib/http';

const Body = z.object({ status: z.enum(['pending', 'confirmed', 'completed', 'no_show', 'cancelled']).optional(), notes: z.string().max(500).optional() });

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const deny = await requireAdmin(); if (deny) return deny;
  const { id } = await params;
  const p = Body.safeParse(await req.json()); if (!p.success) return json({ error: 'Datos inválidos' }, 400);
  try {
    if (p.data.status === 'cancelled') { await cancelBooking(id, { admin: true }); return json({ ok: true }); }
    const { error } = await db().from('mn_bookings').update(p.data).eq('id', id);
    if (error) return json({ error: error.code === '23P01' ? 'Ese horario se encima con otra cita' : error.message }, 400);
    return json({ ok: true });
  } catch (e) { return handleError(e); }
}
