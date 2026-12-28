import { NextResponse } from 'next/server';
import { COOKIE, opcionesCookie } from '@/maison/lib/admin-auth';

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, '', { ...opcionesCookie, maxAge: 0 });
  return res;
}
