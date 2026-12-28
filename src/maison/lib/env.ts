import { puenteListo } from './n8n';

/**
 * Configuración de Maison Noir dentro del sitio de MarkaLab (v9.9).
 * Los datos del negocio son de la demo y se editan aquí (no hay variables nuevas en Vercel).
 */
const SITIO = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.markalab.com.mx').replace(/\/$/, '');

export const env = {
  siteUrl: `${SITIO}/maison-noir`,
  businessName: 'Maison Noir',
  address: '[CALLE Y NÚMERO], [COLONIA, CIUDAD]',
  phone: '[TELÉFONO]',
  instagram: '[INSTAGRAM]',
  whatsapp: '',
  tz: 'America/Mexico_City',
  // Agente IA: DeepSeek. Directo si existe DEEPSEEK_API_KEY; si no, a través de n8n (credencial "DeepSeek account").
  aiDirectKey: process.env.DEEPSEEK_API_KEY || '',
  aiModel: process.env.DEEPSEEK_MODEL || 'deepseek-flash',
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
  resendKey: process.env.RESEND_API_KEY || '',
  emailFrom: process.env.EMAIL_FROM || 'Maison Noir <onboarding@resend.dev>',
  adminNotifyEmail: process.env.ADMIN_NOTIFY_EMAIL || '',
  googleTokenUrl: 'https://oauth2.googleapis.com/token',
  googleApiBase: 'https://www.googleapis.com',
  resendUrl: 'https://api.resend.com/emails',
  cronSecret: process.env.CRON_SECRET || '',
};

export const hasGoogle = () => Boolean(env.googleClientId && env.googleClientSecret);
export const hasEmail = () => Boolean(env.resendKey);
export const hasAI = () => Boolean(env.aiDirectKey) || puenteListo();
