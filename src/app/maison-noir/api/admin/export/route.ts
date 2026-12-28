import type { NextRequest } from 'next/server';
import { bookingsBetween, zDay, SOURCE } from '@/maison/lib/admin-data';
import { requireAdmin } from '@/maison/lib/http';
import { STATUS_LABEL } from '@/maison/lib/types';
import { env } from '@/maison/lib/env';
import { DateTime } from 'luxon';

export async function GET(req: NextRequest) {
  const deny = await requireAdmin(); if (deny) return deny;
  const f = req.nextUrl.searchParams.get('from'), t = req.nextUrl.searchParams.get('to');
  if (!f || !t) return new Response('Faltan fechas', { status: 400 });
  const rows = await bookingsBetween(zDay(f).startOf('day'), zDay(t).plus({ days: 1 }).startOf('day'));
  const lines = [['Fecha', 'Hora', 'Cliente', 'Teléfono', 'Servicio', 'Profesional', 'Estado', 'Precio', 'Origen']]
    .concat(rows.map((r) => { const d = DateTime.fromISO(r.starts_at).setZone(env.tz); return [d.toISODate()!, d.toFormat('HH:mm'), r.client.name, r.client.phone, r.service.name, r.staff.name, STATUS_LABEL[r.status], String(r.price_mxn), SOURCE[r.source] ?? r.source]; }));
  const body = '\ufeff' + lines.map((l) => l.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
  return new Response(body, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="reporte-${f}-a-${t}.csv"` } });
}
