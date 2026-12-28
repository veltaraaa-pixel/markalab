import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DateTime } from 'luxon';
import { computeSlots, pickStaff, normalizePhone } from '../lib/availability.ts';
import { buildIcs, googleCalendarLink } from '../lib/ics.ts';

const tz = 'America/Mexico_City';
const hours = [{ weekday: 1, open_time: '10:00', close_time: '12:00' }, { weekday: 0, open_time: null, close_time: null }];
const now = DateTime.fromISO('2027-01-03T08:00', { zone: tz }); // domingo

test('ofrece horarios dentro del horario y respeta la duración', () => {
  const s = computeSlots({ date: '2027-01-04', tz, durationMin: 45, staffIds: ['a'], hours, closures: [], busy: [], now, stepMin: 15 });
  assert.equal(s[0].time, '10:00');
  assert.equal(s.at(-1)!.time, '11:15'); // 11:15 + 45 = 12:00
  assert.equal(s[0].startsAt, '2027-01-04T16:00:00.000Z');
});

test('quita los horarios que chocan con citas existentes', () => {
  const busy = [{ staff_id: 'a', starts_at: '2027-01-04T16:30:00Z', ends_at: '2027-01-04T17:00:00Z' }];
  const s = computeSlots({ date: '2027-01-04', tz, durationMin: 30, staffIds: ['a'], hours, closures: [], busy, now, stepMin: 30 });
  assert.deepEqual(s.map((x) => x.time), ['10:00', '11:00', '11:30']);
});

test('con dos profesionales, el horario sigue libre si uno está disponible', () => {
  const busy = [{ staff_id: 'a', starts_at: '2027-01-04T16:00:00Z', ends_at: '2027-01-04T18:00:00Z' }];
  const s = computeSlots({ date: '2027-01-04', tz, durationMin: 30, staffIds: ['a', 'b'], hours, closures: [], busy, now, stepMin: 60 });
  assert.deepEqual(s.map((x) => x.staffIds), [['b'], ['b']]);
  assert.equal(pickStaff(['a', 'b'], busy), 'b');
});

test('días cerrados y anticipación mínima', () => {
  assert.equal(computeSlots({ date: '2027-01-03', tz, durationMin: 30, staffIds: ['a'], hours, closures: [], busy: [], now }).length, 0);
  assert.equal(computeSlots({ date: '2027-01-04', tz, durationMin: 30, staffIds: ['a'], hours, closures: ['2027-01-04'], busy: [], now }).length, 0);
  const late = DateTime.fromISO('2027-01-04T10:20', { zone: tz });
  const s = computeSlots({ date: '2027-01-04', tz, durationMin: 30, staffIds: ['a'], hours, closures: [], busy: [], now: late, stepMin: 15, leadMin: 60 });
  assert.equal(s[0].time, '11:30');
});

test('normaliza teléfonos', () => { assert.equal(normalizePhone('+52 (55) 1234-5678'), '5512345678'); });

test('ics válido con alarmas y líneas plegadas', () => {
  const ics = buildIcs({ uid: 'x@y', start: new Date('2027-01-04T16:00:00Z'), end: new Date('2027-01-04T16:45:00Z'), title: 'Corte de autor · Maison Noir', description: 'Con Barbero 1, línea larga '.repeat(6), location: 'Calle 1, CDMX', organizerName: 'Maison Noir', attendeeEmail: 'a@b.com', alarmsMin: [1440, 120] });
  assert.match(ics, /DTSTART:20270104T160000Z/);
  assert.equal((ics.match(/BEGIN:VALARM/g) || []).length, 2);
  assert.match(ics, /TRIGGER:-PT1440M/);
  for (const line of ics.split('\r\n')) assert.ok(new TextEncoder().encode(line).length <= 75, line);
  assert.match(googleCalendarLink({ title: 'a', start: new Date('2027-01-04T16:00:00Z'), end: new Date('2027-01-04T16:45:00Z'), details: '', location: '' }), /dates=20270104T160000Z%2F20270104T164500Z/);
});
