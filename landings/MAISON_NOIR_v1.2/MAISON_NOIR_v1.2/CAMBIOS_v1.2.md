# Maison Noir · v1.2 · Servida en www.markalab.com.mx/maison-noir

**Fecha:** 2026-12-28 · **Pedido:** que funcione entrando a la carpeta desde el sitio de MarkaLab.
**Base:** v1.1 (DeepSeek). Nada más cambia.

## Por qué no puede ser una página estática como talleres
Maison Noir tiene reservas, panel, base de datos, agente IA y cron: necesita servidor. Por eso corre
como su propia app de Vercel y el sitio de MarkaLab la muestra en `/maison-noir` (reenvío o *rewrite*).
El visitante solo ve `www.markalab.com.mx/maison-noir`.

## Cambios (18 archivos, en `SOLO_CAMBIOS_v1.2/`)
- `next.config.ts`: `basePath` tomado de `NEXT_PUBLIC_BASE_PATH` (vacío = raíz de su propio dominio, como antes).
- `lib/base.ts` (nuevo): `conBase()` antepone la ruta base a `fetch()` y a enlaces `<a>` normales
  (Next.js solo lo hace solo en `<Link>`, router y `redirect()`).
- 15 páginas y componentes: llamadas a `/api/...` y enlaces a `/`, `/#reservar`, `/privacidad`, `/admin`,
  `/api/google/connect` y exportar CSV pasan por `conBase()`.
- `.env.example` y `README.md` (sección 6).

## Variables
| Proyecto Vercel | Variable | Valor |
|---|---|---|
| Maison Noir | `NEXT_PUBLIC_BASE_PATH` | `/maison-noir` |
| Maison Noir | `NEXT_PUBLIC_SITE_URL` | `https://www.markalab.com.mx/maison-noir` |
| markalab | `MAISON_NOIR_URL` | `https://<proyecto-maison>.vercel.app` |

## Pruebas
tsc sin errores, 6/6 pruebas, build con y sin base. Sitio v9.7 + Maison v1.2 corriendo juntos:
`/`, `/talleres`, `/maison-noir`, `/maison-noir/privacidad` → 200; `/maison-noir/admin` → login;
CSS/JS bajo `/maison-noir/_next`; sin respuestas 4xx/5xx ni errores de JavaScript; chat responde.

## A vigilar
- El límite de peticiones por IP ve la IP que reenvía Vercel; si el chat dice "vas muy rápido" sin razón, avísame.
- Si Vercel no encuentra la carpeta `landings/maison-noir`, la causa es `.vercelignore` de la raíz (ignora `landings`).
