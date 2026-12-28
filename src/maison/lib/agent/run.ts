import 'server-only';
import Anthropic from '@anthropic-ai/sdk';
import { env } from '../env';
import { fetchPorN8n } from '../n8n';

export interface ChatMsg { role: 'user' | 'assistant'; content: string }
export interface Tool<Ctx> { def: Anthropic.Tool; run: (input: any, ctx: Ctx) => Promise<unknown> }

export function cleanHistory(raw: unknown): ChatMsg[] {
  if (!Array.isArray(raw)) return [];
  const msgs = raw.filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .slice(-20).map((m) => ({ role: m.role, content: String(m.content).slice(0, 2000) })) as ChatMsg[];
  while (msgs.length && msgs[0].role !== 'user') msgs.shift();
  return msgs;
}

/** Bucle de agente: el modelo llama herramientas hasta tener la respuesta final. */
export async function runAgent<Ctx>(o: { system: string; history: ChatMsg[]; tools: Tool<Ctx>[]; ctx: Ctx; maxSteps?: number }) {
  // DeepSeek por su API compatible con Anthropic: directo con DEEPSEEK_API_KEY o a través de n8n.
  const client = env.aiDirectKey
    ? new Anthropic({ apiKey: env.aiDirectKey, baseURL: 'https://api.deepseek.com/anthropic', timeout: 45_000, maxRetries: 1 })
    : new Anthropic({ apiKey: 'puente', baseURL: 'https://api.deepseek.com/anthropic', fetch: fetchPorN8n('deepseek'), timeout: 55_000, maxRetries: 0 });
  const messages: Anthropic.MessageParam[] = o.history.map((m) => ({ role: m.role, content: m.content }));
  const byName = new Map(o.tools.map((t) => [t.def.name, t]));
  for (let step = 0; step < (o.maxSteps ?? 8); step++) {
    // DeepSeek: modo de pensamiento apagado. Encendido se come max_tokens y la respuesta llega vacía.
    const res = await client.messages.create({
      model: env.aiModel, max_tokens: 1500, system: o.system, tools: o.tools.map((t) => t.def), messages,
      thinking: { type: 'disabled' as const }, temperature: 0.4,
    });
    if (res.stop_reason !== 'tool_use') {
      const text = res.content.filter((c): c is Anthropic.TextBlock => c.type === 'text').map((c) => c.text).join('\n').trim();
      return text || SIN_RESPUESTA;
    }
    messages.push({ role: 'assistant', content: res.content });
    const results: Anthropic.ToolResultBlockParam[] = [];
    for (const block of res.content) {
      if (block.type !== 'tool_use') continue;
      const tool = byName.get(block.name);
      try {
        const out = tool ? await tool.run(block.input, o.ctx) : { error: 'Herramienta desconocida' };
        results.push({ type: 'tool_result', tool_use_id: block.id, content: JSON.stringify(out) });
      } catch (e) {
        results.push({ type: 'tool_result', tool_use_id: block.id, content: JSON.stringify({ error: (e as Error).message }), is_error: true });
      }
    }
    messages.push({ role: 'user', content: results });
  }
  return 'Perdón, me tardé más de lo normal. ¿Me lo repites o prefieres que te contacte el equipo por WhatsApp?';
}

const SIN_RESPUESTA = 'Perdón, no alcancé a responderte. ¿Me lo repites o prefieres reservar con el botón "Reservar"?';

const hits = new Map<string, number[]>();
/** Límite simple por IP (por instancia) para evitar abuso. */
export function rateLimit(key: string, max = 20, windowMs = 60_000) {
  const now = Date.now(), list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  list.push(now); hits.set(key, list);
  return list.length <= max;
}
