import type { NextRequest } from 'next/server';
import { hasAI } from '@/maison/lib/env';
import { cleanHistory, runAgent } from '@/maison/lib/agent/run';
import { adminSystemPrompt, adminTools } from '@/maison/lib/agent/admin';
import { json, requireAdmin } from '@/maison/lib/http';

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const deny = await requireAdmin(); if (deny) return deny;
  if (!hasAI()) return json({ reply: 'Configura DEEPSEEK_API_KEY en Vercel para activar el asistente.' });
  const history = cleanHistory((await req.json().catch(() => ({}))).messages);
  if (!history.length) return json({ error: 'Mensaje vacío' }, 400);
  try { return json({ reply: await runAgent({ system: adminSystemPrompt(), history, tools: adminTools, ctx: {} }) }); }
  catch (e) { console.error('[admin chat]', e); return json({ reply: 'Tuve un problema al consultar los datos. Intenta de nuevo.' }); }
}
