import 'server-only';
/**
 * Maison Noir · puente con n8n (v9.9)
 *
 * El sitio de MarkaLab no tiene llaves de Supabase ni de DeepSeek: las tiene n8n.
 * Por eso Maison le pide a n8n que haga la consulta (workflow "Maison Noir · Puente v1.0",
 * webhook /webhook/markalab-maison) y n8n responde tal cual lo que contestó Supabase o DeepSeek.
 *
 * Usa variables que YA existen en Vercel (no hay que crear nuevas):
 *   N8N_ASISTENTE_TALLER_URL    -> de aquí se toma el dominio de n8n
 *   N8N_ASISTENTE_TALLER_TOKEN  -> el mismo token; el workflow de Maison lo valida igual
 */
export function urlPuente() {
  const base = process.env.N8N_ASISTENTE_TALLER_URL || process.env.N8N_DEMO_WEBHOOK_URL || '';
  try { return base ? `${new URL(base).origin}/webhook/markalab-maison` : ''; } catch { return ''; }
}
export const puenteListo = () => Boolean(urlPuente() && process.env.N8N_ASISTENTE_TALLER_TOKEN);

const PASAN = ['accept', 'accept-profile', 'content-profile', 'content-type', 'prefer', 'range', 'range-unit'];

/**
 * fetch compatible que manda la petición a n8n. Se le da a supabase-js y al SDK de Anthropic
 * como `fetch`, así el resto del código no cambia.
 */
export function fetchPorN8n(accion: 'supabase' | 'deepseek') {
  return async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const req = new Request(input, init);
    const u = new URL(req.url);
    const headers: Record<string, string> = {};
    req.headers.forEach((v, k) => { if (PASAN.includes(k.toLowerCase())) headers[k.toLowerCase()] = v; });
    const body = req.method === 'GET' || req.method === 'HEAD' ? '' : await req.text();
    const r = await fetch(urlPuente(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-markalab-token': process.env.N8N_ASISTENTE_TALLER_TOKEN || '' },
      body: JSON.stringify({ accion, method: req.method, path: u.pathname + u.search, headers, body }),
      cache: 'no-store',
      signal: init?.signal ?? AbortSignal.timeout(50_000),
    });
    if (!r.ok) return new Response(JSON.stringify({ message: `Puente n8n respondió ${r.status}` }), { status: 502, headers: { 'content-type': 'application/json' } });
    const j = await r.json().catch(() => null);
    const out = (Array.isArray(j) ? j[0] : j) as { status?: number; headers?: Record<string, string>; body?: string } | null;
    if (!out || typeof out.status !== 'number') return new Response(JSON.stringify({ message: 'Respuesta inválida del puente n8n' }), { status: 502, headers: { 'content-type': 'application/json' } });
    const h = new Headers();
    Object.entries(out.headers || {}).forEach(([k, v]) => { if (v != null) h.set(k, String(v)); });
    const sinCuerpo = req.method === 'HEAD' || out.status === 204 || out.status === 304;
    return new Response(sinCuerpo ? null : (out.body ?? ''), { status: out.status, headers: h });
  };
}
