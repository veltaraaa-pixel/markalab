import type { NextRequest } from 'next/server';
import { hasAI, env } from '@/maison/lib/env';
import { cleanHistory, rateLimit, runAgent } from '@/maison/lib/agent/run';
import { publicSystemPrompt, publicTools, type PublicCtx } from '@/maison/lib/agent/public';
import { json, ip } from '@/maison/lib/http';

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  if (!rateLimit('chat:' + ip(req), 15)) return json({ reply: 'Vas muy rápido. Espera un momento, por favor.' }, 429);
  const { messages } = await req.json().catch(() => ({ messages: [] }));
  const history = cleanHistory(messages);
  if (!history.length) return json({ error: 'Mensaje vacío' }, 400);
  if (!hasAI()) return json({ reply: `Por ahora no puedo responder aquí. Escríbenos por WhatsApp: https://wa.me/${env.whatsapp}` });
  try {
    const ctx: PublicCtx = {};
    const reply = await runAgent({ system: await publicSystemPrompt(), history, tools: publicTools, ctx });
    return json({ reply, booking: ctx.booked ?? null });
  } catch (e) {
    console.error('[chat]', e);
    return json({ reply: `Tuve un problema técnico. Puedes reservar con el botón "Reservar" o escribirnos por WhatsApp: https://wa.me/${env.whatsapp}` });
  }
}
