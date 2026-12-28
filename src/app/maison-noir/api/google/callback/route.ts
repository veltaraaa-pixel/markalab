import { NextResponse, type NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import { getAdmin } from '@/maison/lib/admin-auth';
import { exchangeCode } from '@/maison/lib/google';
import { env } from '@/maison/lib/env';

export async function GET(req: NextRequest) {
  const back = (q: string) => NextResponse.redirect(`${env.siteUrl}/admin/ajustes?google=${q}`);
  if (!(await getAdmin())) return NextResponse.redirect(`${env.siteUrl}/admin/login`);
  const store = await cookies(), state = store.get('g_state')?.value;
  store.delete('g_state');
  const code = req.nextUrl.searchParams.get('code');
  if (!code || !state || state !== req.nextUrl.searchParams.get('state')) return back('error');
  try { await exchangeCode(code); return back('conectado'); } catch (e) { console.error(e); return back('error'); }
}
