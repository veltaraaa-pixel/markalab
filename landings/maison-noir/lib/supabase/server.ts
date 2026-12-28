import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { env } from '../env';

/** Cliente con service role: solo en el servidor, ignora RLS. Úsalo después de validar. */
export function db() {
  if (!env.supabaseUrl || !env.supabaseService) throw new Error('Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY');
  return createClient(env.supabaseUrl, env.supabaseService, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** Cliente con la sesión del usuario (cookies), para saber quién está conectado. */
export async function sessionClient() {
  const store = await cookies();
  return createServerClient(env.supabaseUrl, env.supabaseAnon, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list: { name: string; value: string; options: CookieOptions }[]) => { try { list.forEach(({ name, value, options }) => store.set(name, value, options)); } catch { /* en Server Components no se puede escribir */ } },
    },
  });
}

/** Devuelve el usuario si es administrador, o null. */
export async function getAdmin() {
  const supa = await sessionClient();
  const { data: { user } } = await supa.auth.getUser();
  if (!user) return null;
  const { data } = await db().from('admins').select('user_id').eq('user_id', user.id).maybeSingle();
  return data ? user : null;
}
