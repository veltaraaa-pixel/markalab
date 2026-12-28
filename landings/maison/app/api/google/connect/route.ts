import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { randomBytes } from 'node:crypto';
import { getAdmin } from '@/lib/supabase/server';
import { googleAuthUrl } from '@/lib/google';
import { env, hasGoogle } from '@/lib/env';

export async function GET() {
  if (!(await getAdmin())) return NextResponse.redirect(`${env.siteUrl}/admin/login`);
  if (!hasGoogle()) return NextResponse.redirect(`${env.siteUrl}/admin/ajustes?google=sin-configurar`);
  const state = randomBytes(16).toString('hex');
  (await cookies()).set('g_state', state, { httpOnly: true, secure: true, sameSite: 'lax', maxAge: 600, path: '/' });
  return NextResponse.redirect(googleAuthUrl(state));
}
