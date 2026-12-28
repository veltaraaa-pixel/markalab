import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/maison/lib/supabase/server';
import { normalizePhone } from '@/maison/lib/availability';
import { json, requireAdmin } from '@/maison/lib/http';

const Body = z.object({ id: z.string().uuid().optional(), name: z.string().trim().min(2).max(80), phone: z.string(), email: z.string().email().optional().or(z.literal('')), notes: z.string().max(500).optional() });

export async function POST(req: NextRequest) {
  const deny = await requireAdmin(); if (deny) return deny;
  const p = Body.safeParse(await req.json()); if (!p.success) return json({ error: 'Revisa nombre y teléfono' }, 400);
  const phone = normalizePhone(p.data.phone); if (phone.length !== 10) return json({ error: 'Teléfono de 10 dígitos' }, 400);
  const row = { name: p.data.name, phone, email: p.data.email || null, notes: p.data.notes ?? '' };
  const q = p.data.id ? db().from('mn_clients').update(row).eq('id', p.data.id) : db().from('mn_clients').insert(row);
  const { error } = await q;
  return error ? json({ error: error.code === '23505' ? 'Ya existe un cliente con ese teléfono' : error.message }, 400) : json({ ok: true });
}
