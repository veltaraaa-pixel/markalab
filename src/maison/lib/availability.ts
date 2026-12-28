import { DateTime } from 'luxon';

/** Lógica pura de disponibilidad (sin base de datos) para poder probarla. */
export interface Hours { weekday: number; open_time: string | null; close_time: string | null }
export interface Busy { staff_id: string; starts_at: string; ends_at: string }
export interface Slot { time: string; startsAt: string; staffIds: string[] }

export interface SlotInput {
  date: string;              // YYYY-MM-DD en la zona del negocio
  tz: string;
  durationMin: number;
  staffIds: string[];        // candidatos
  hours: Hours[];
  closures: string[];        // YYYY-MM-DD
  busy: Busy[];
  now?: DateTime;
  stepMin?: number;          // cada cuánto se ofrece un horario
  leadMin?: number;          // anticipación mínima
}

export function computeSlots(i: SlotInput): Slot[] {
  const step = i.stepMin ?? 15, lead = i.leadMin ?? 60;
  const day = DateTime.fromISO(i.date, { zone: i.tz });
  if (!day.isValid || i.closures.includes(i.date)) return [];
  const h = i.hours.find((x) => x.weekday === day.weekday % 7);
  if (!h || !h.open_time || !h.close_time) return [];
  const [oh, om] = h.open_time.split(':').map(Number), [ch, cm] = h.close_time.split(':').map(Number);
  const open = day.set({ hour: oh, minute: om, second: 0, millisecond: 0 });
  const close = day.set({ hour: ch, minute: cm, second: 0, millisecond: 0 });
  const earliest = (i.now ?? DateTime.now()).setZone(i.tz).plus({ minutes: lead });
  const busy = i.busy.map((b) => ({ staff: b.staff_id, s: DateTime.fromISO(b.starts_at).toMillis(), e: DateTime.fromISO(b.ends_at).toMillis() }));
  const out: Slot[] = [];
  for (let t = open; t.plus({ minutes: i.durationMin }) <= close; t = t.plus({ minutes: step })) {
    if (t < earliest) continue;
    const s = t.toMillis(), e = t.plus({ minutes: i.durationMin }).toMillis();
    const free = i.staffIds.filter((id) => !busy.some((b) => b.staff === id && s < b.e && b.s < e));
    if (free.length) out.push({ time: t.toFormat('HH:mm'), startsAt: t.toUTC().toISO()!, staffIds: free });
  }
  return out;
}

/** Elige al profesional con menos citas ese día para repartir la carga. */
export function pickStaff(candidates: string[], busy: Busy[]): string {
  return [...candidates].sort((a, b) => busy.filter((x) => x.staff_id === a).length - busy.filter((x) => x.staff_id === b).length)[0];
}

export const normalizePhone = (p: string) => p.replace(/\D/g, '').slice(-10);
