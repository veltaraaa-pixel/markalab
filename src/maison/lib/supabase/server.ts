import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { fetchPorN8n } from '../n8n';

/**
 * Base de datos de Maison Noir (v9.9): tablas markalab.mn_* en el Supabase de MarkaLab.
 * - Si el proyecto de Vercel tiene SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY, consulta directo.
 * - Si no (hoy), consulta a través del workflow de n8n, que ya tiene la credencial de Supabase.
 */
export function db() {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const comun = { db: { schema: 'markalab' }, auth: { persistSession: false, autoRefreshToken: false } } as const;
  if (url && key) return createClient(url, key, comun);
  return createClient('https://puente-n8n.supabase.co', 'puente', { ...comun, global: { fetch: fetchPorN8n('supabase') } });
}
