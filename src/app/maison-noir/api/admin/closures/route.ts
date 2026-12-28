import type { NextRequest } from 'next/server';
import { db } from '@/maison/lib/supabase/server';
import { json, requireAdmin } from '@/maison/lib/http';

export async function POST(req: NextRequest) {
  const deny = await requireAdmin(); if (deny) return deny;
  const { day, note, remove } = await req.json();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day || '')) return json({ error: 'Fecha inválida' }, 400);
  const { error } = remove ? await db().from('mn_closures').delete().eq('day', day) : await db().from('mn_closures').upsert({ day, note: note || null }, { onConflict: 'day' });
  return error ? json({ error: error.message }, 400) : json({ ok: true });
}
