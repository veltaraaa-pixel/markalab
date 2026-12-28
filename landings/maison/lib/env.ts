export const env = {
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, ''),
  businessName: process.env.NEXT_PUBLIC_BUSINESS_NAME || 'Maison Noir',
  address: process.env.NEXT_PUBLIC_BUSINESS_ADDRESS || '[CALLE Y NÚMERO], [COLONIA, CIUDAD]',
  phone: process.env.NEXT_PUBLIC_BUSINESS_PHONE || '[TELÉFONO]',
  instagram: process.env.NEXT_PUBLIC_INSTAGRAM || '[INSTAGRAM]',
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP || '',
  tz: process.env.NEXT_PUBLIC_TZ || process.env.BUSINESS_TIMEZONE || 'America/Mexico_City',
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  supabaseAnon: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
  supabaseService: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  anthropicKey: process.env.ANTHROPIC_API_KEY || '',
  anthropicModel: process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5',
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
  resendKey: process.env.RESEND_API_KEY || '',
  emailFrom: process.env.EMAIL_FROM || 'Maison Noir <onboarding@resend.dev>',
  adminNotifyEmail: process.env.ADMIN_NOTIFY_EMAIL || '',
  // Solo para pruebas locales: permiten apuntar a servidores simulados
  googleTokenUrl: process.env.GOOGLE_TOKEN_URL || 'https://oauth2.googleapis.com/token',
  googleApiBase: process.env.GOOGLE_API_BASE || 'https://www.googleapis.com',
  resendUrl: process.env.RESEND_API_URL || 'https://api.resend.com/emails',
  cronSecret: process.env.CRON_SECRET || '',
};

export const hasGoogle = () => Boolean(env.googleClientId && env.googleClientSecret);
export const hasEmail = () => Boolean(env.resendKey);
export const hasAI = () => Boolean(env.anthropicKey);
