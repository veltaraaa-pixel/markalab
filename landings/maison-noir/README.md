# Maison Noir · Sitio, reservas, panel y agente IA

Demo lista para producción de una barbería de autor: sitio público con reservas en línea, agente IA que contesta y agenda, panel de administración y sincronización con calendarios.

**Stack:** Next.js 15 (App Router) · Supabase (Postgres + Auth) · Vercel (hosting + cron) · Google Calendar API · Resend (correo) · DeepSeek (`deepseek-flash`, API compatible con Anthropic) para el agente.

---

## Qué pasa cuando alguien agenda

1. **Elige** servicio, profesional y horario en el sitio, o se lo pide al agente IA en el chat. Solo se ofrecen horarios libres de verdad, y la base de datos impide que dos citas del mismo profesional se encimen, aunque lleguen al mismo segundo.
2. **Calendario del admin:** la cita se crea en el Google Calendar del dueño con recordatorios a 60 y 15 minutos, más los datos del cliente y un enlace para gestionarla.
3. **Calendario del cliente:** el cliente va como invitado al evento, así que Google le manda la invitación y la cita aparece en su calendario (Gmail la agrega sola). Si Google no está conectado, el correo de confirmación lleva un archivo `.ics` con recordatorios 1 día y 2 horas antes.
4. **Confirmación:** la pantalla final y el correo traen los botones "Agregar a Google Calendar" y "Apple / Outlook (.ics)", y el enlace para ver o cancelar la cita.
5. **Recordatorio:** un día antes se manda un correo de recordatorio. Lo hace un cron de Vercel cada hora y no se repite.
6. **Cancelación:** si el cliente cancela desde su enlace (hasta 2 horas antes) o el admin la cancela en el panel, el evento se quita de ambos calendarios y se avisa por correo.

Las citas que se agendan desde el panel o desde el asistente del admin pasan por el mismo proceso.

## Lo que incluye

| Parte | Rutas |
|---|---|
| Sitio público (plantilla Maison Noir) | `/` |
| Reserva paso a paso | modal en `/`, API `POST /api/bookings` |
| Agente IA para clientes (precios, horarios, agenda citas) | chat en `/`, API `POST /api/chat` |
| Gestión de la cita por el cliente | `/cita/[id]?t=token` |
| Login del panel | `/admin/login` |
| Resumen, agenda (día/semana), clientes, reportes | `/admin`, `/admin/agenda`, `/admin/clientes`, `/admin/reportes` |
| Asistente IA del admin (consulta datos, agenda, cancela) | `/admin/asistente` |
| Conexión de Google, días cerrados, estado de integraciones | `/admin/ajustes` |

---

## Instalación (unos 30 minutos)

### 1. Supabase
1. Crea un proyecto **nuevo y exclusivo** para esta barbería en supabase.com. No uses el proyecto de MarkaLab (`dbvxnhcmqduqsfeqgdzp`): el esquema crea tablas genéricas en `public` (`clients`, `bookings`, `staff`…) y usa Supabase Auth para los administradores; compartirlo mezclaría usuarios y podría chocar con tablas existentes.
2. En **SQL Editor**, corre en orden:
   - `supabase/schema.sql`: tablas, reglas de seguridad (RLS) y la restricción que evita citas encimadas.
   - `supabase/seed.sql`: servicios, profesionales y horario. Edita nombres, precios y horario antes de correrlo, o cámbialos después en el Table Editor.
   - *(Opcional, para presentar)* `supabase/demo-data.sql`: unos 60 días de citas de ejemplo para que el panel tenga historial. Al final del archivo dice cómo borrarlas.
3. **Authentication → Users → Add user**: crea el usuario del dueño (correo y contraseña). Luego, en el SQL Editor:
   ```sql
   insert into admins (user_id) select id from auth.users where email = 'dueño@correo.com';
   ```
4. **Authentication → URL Configuration**: pon tu dominio en *Site URL*.
5. Copia de **Project Settings → API** la URL, la `anon key` y la `service_role key`.

### 2. Google Calendar (para que la cita llegue a los dos calendarios)
1. En console.cloud.google.com crea un proyecto y activa **Google Calendar API**.
2. **OAuth consent screen**: tipo *External*, agrega el permiso `.../auth/calendar.events` y publica la app (*In production*). En modo *Testing*, Google vence el permiso cada 7 días. Como solo la va a usar el dueño, puede seguir aunque Google muestre la advertencia de app no verificada.
3. **Credentials → Create credentials → OAuth client ID → Web application**. En *Authorized redirect URIs* agrega:
   `https://TU-DOMINIO/api/google/callback`
4. Copia el *Client ID* y el *Client secret*.
5. Ya desplegado, entra a `/admin/ajustes` y presiona **Conectar Google Calendar** con la cuenta del dueño.
6. *(Opcional)* Si un profesional tiene correo en la tabla `staff`, también se le invita a sus citas.

### 3. Resend (correos de confirmación y recordatorio)
1. Crea una cuenta en resend.com y verifica tu dominio.
2. Crea una API key y define `EMAIL_FROM`, por ejemplo `Maison Noir <citas@tu-dominio.com>`.

### 4. Agente IA
Usa la API key de DeepSeek (platform.deepseek.com) en `DEEPSEEK_API_KEY`. El modelo se elige con `DEEPSEEK_MODEL` (por defecto `deepseek-flash`). El código usa el SDK de Anthropic apuntado a `https://api.deepseek.com/anthropic` y apaga el modo de pensamiento para que la respuesta no llegue vacía. Si en lugar de DeepSeek se pone `ANTHROPIC_API_KEY`, se usa Claude.

### 5. Vercel
1. Sube el proyecto a GitHub e impórtalo en Vercel.
2. En **Settings → Environment Variables** agrega todas las de `.env.example`. `CRON_SECRET` puede ser cualquier cadena larga y aleatoria: Vercel la manda sola al cron.
3. Despliega. El cron de recordatorios (`vercel.json`) corre cada hora; esa frecuencia requiere un plan de pago de Vercel.


### 6. Servirlo dentro de www.markalab.com.mx/maison-noir (v1.2)
1. En el proyecto de Vercel de Maison Noir: `NEXT_PUBLIC_BASE_PATH=/maison-noir` y `NEXT_PUBLIC_SITE_URL=https://www.markalab.com.mx/maison-noir`. Redeploy.
2. En el proyecto de Vercel **markalab**: `MAISON_NOIR_URL=https://<proyecto-maison>.vercel.app` (sin `/` final). Redeploy. El `next.config.mjs` del sitio (v9.7) reenvía `/maison-noir/*` a esta app.
3. En Google Cloud, la URI de redirección es `https://www.markalab.com.mx/maison-noir/api/google/callback`.

### Desarrollo local
```bash
npm install
cp .env.example .env.local   # llena tus llaves
npm run dev                   # http://localhost:3000
npm test                      # pruebas de disponibilidad y archivos de calendario
```

---

## Si falta alguna integración

Ninguna integración opcional detiene una reserva; si falla, la cita se guarda de todos modos.

| Sin… | Qué pasa |
|---|---|
| Google conectado | El cliente recibe la invitación `.ics` por correo y el dueño recibe otra en `ADMIN_NOTIFY_EMAIL`. |
| Resend | No se mandan correos. El cliente aún tiene los botones de calendario en la pantalla de confirmación. |
| Llave de DeepSeek | El chat responde con el enlace de WhatsApp y el formulario de reserva sigue funcionando. |
| `CRON_SECRET` | No se manda el recordatorio de 24 horas. |

## Seguridad
- La llave `service_role` y el token de Google solo viven en el servidor. La tabla `integrations` no tiene políticas públicas.
- RLS: el público solo puede leer servicios, equipo y horario. Clientes y citas solo los ven los administradores (tabla `admins`).
- Cada reserva se valida en el servidor (zod y disponibilidad real). La restricción `no_overlap` de Postgres es la última defensa contra citas dobles.
- La cita se gestiona con un enlace con token aleatorio, sin cuentas para el cliente.
- Hay un límite de peticiones por IP en reservas y chat.
- El agente del cliente solo puede consultar el catálogo y la disponibilidad, y crear citas. El del admin requiere sesión de administrador y pide confirmación antes de modificar algo.

## Personalizar
- **Textos y fotos del sitio:** `app/page.tsx`. Las fotos de demostración vienen de Unsplash (licencia libre); cámbialas por fotos reales del negocio.
- **Colores y tipografía:** primeras líneas de `app/globals.css` y `app/layout.tsx`.
- **Datos del negocio:** variables `NEXT_PUBLIC_*` en Vercel.
- **Servicios, precios, equipo y horario:** tablas `services`, `staff` y `business_hours` en Supabase.
- **Lo que dice el agente:** `lib/agent/public.ts` (clientes) y `lib/agent/admin.ts` (admin).
- **Aviso de privacidad:** `app/privacidad/page.tsx` es una plantilla; revísala con un abogado (LFPDPPP).
- Las cifras del bloque "La casa" y la calificación de la portada son de ejemplo y están marcadas con `[EDITAR]` o `[4.9]`.

## Estructura
```
app/                 páginas y API (Next.js App Router)
  api/bookings       crear, cancelar y descargar .ics
  api/chat           agente IA del sitio
  api/admin/*        acciones del panel (requieren sesión de admin)
  api/google/*       conexión OAuth con Google Calendar
  api/cron/reminders recordatorio de 24 h
  admin/             panel
components/site      modal de reserva, chat, animaciones
components/admin     agenda, clientes, asistente
lib/                 reservas, disponibilidad, calendario, correo, agente
supabase/            schema.sql, seed.sql, demo-data.sql
tests/               pruebas
```
