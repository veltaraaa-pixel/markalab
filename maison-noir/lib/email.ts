import 'server-only';
import { env, hasEmail } from './env';

interface Mail { to: string | string[]; subject: string; html: string; ics?: { filename: string; content: string; method: string } }

export async function sendEmail(m: Mail) {
  if (!hasEmail()) { console.info('[email] RESEND_API_KEY no configurada, se omite:', m.subject); return false; }
  const r = await fetch(env.resendUrl, {
    method: 'POST', headers: { Authorization: `Bearer ${env.resendKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.emailFrom, to: m.to, subject: m.subject, html: m.html,
      attachments: m.ics ? [{ filename: m.ics.filename, content: Buffer.from(m.ics.content).toString('base64'), content_type: `text/calendar; method=${m.ics.method}; charset=UTF-8` }] : undefined,
    }),
  });
  if (!r.ok) console.error('[email] falló', r.status, await r.text());
  return r.ok;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

/** Plantilla de correo con la identidad de Maison Noir. */
export function emailLayout(o: { title: string; intro: string; rows: [string, string][]; buttons?: { label: string; href: string }[]; foot?: string }) {
  return `<!doctype html><html lang="es"><body style="margin:0;background:#0B0B0A;font-family:Helvetica,Arial,sans-serif;color:#F3EEE4">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0B0B0A;padding:32px 12px"><tr><td align="center">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#151412;border:1px solid #2C2924">
  <tr><td style="padding:28px 32px;border-bottom:1px solid #2C2924;font-family:Georgia,serif;font-size:22px;letter-spacing:4px">MAISON <i style="color:#C9A45C">Noir</i></td></tr>
  <tr><td style="padding:32px">
    <h1 style="margin:0 0 12px;font-family:Georgia,serif;font-weight:400;font-size:28px">${esc(o.title)}</h1>
    <p style="margin:0 0 24px;color:#C9C1B2;line-height:1.6">${o.intro}</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0B0B0A;border:1px solid #2C2924">
    ${o.rows.map(([k, v]) => `<tr><td style="padding:12px 16px;color:#A79F91;font-size:14px;border-bottom:1px solid #2C2924">${esc(k)}</td><td style="padding:12px 16px;font-weight:bold;border-bottom:1px solid #2C2924">${esc(v)}</td></tr>`).join('')}
    </table>
    ${(o.buttons || []).map((b) => `<a href="${b.href}" style="display:inline-block;margin:24px 10px 0 0;padding:14px 22px;background:#C9A45C;color:#0B0B0A;text-decoration:none;font-weight:bold">${esc(b.label)}</a>`).join('')}
    ${o.foot ? `<p style="margin:28px 0 0;color:#A79F91;font-size:13px;line-height:1.6">${o.foot}</p>` : ''}
  </td></tr></table></td></tr></table></body></html>`;
}
