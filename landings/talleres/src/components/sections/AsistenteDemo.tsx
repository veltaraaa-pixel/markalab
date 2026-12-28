'use client';
/**
 * AsistenteDemo.tsx · v2.6
 *
 * 07 · Pruébalo. Un chat con la cara de WhatsApp donde el visitante platica con
 * el asistente del taller. Las respuestas las genera DeepSeek a través del
 * workflow de n8n "Asistente Taller · Demo WhatsApp".
 *
 * Para entrar se pide usuario y contraseña. La página nunca ve la contraseña
 * correcta ni la URL de n8n: todo lo valida el sitio principal en
 * /api/asistente-taller (cookie firmada, HttpOnly).
 *
 * No es una etapa de la orden: va después de Entrega, con fondo propio, así que
 * no mueve la coreografía del coche.
 */
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ASISTENTE, BRAND } from '@/lib/content';

type Msg = { id: number; de: 'yo' | 'taller'; texto: string; hora: string };
type Estado = 'cargando' | 'fuera' | 'dentro';

const API = ASISTENTE.api;
const hora = () => new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hour12: false });

/** Texto seguro con el formato de WhatsApp: *negritas*, _cursivas_ y saltos de línea. */
function Formato({ texto }: { texto: string }) {
  const partes = texto.split(/(\*[^*\n]+\*|_[^_\n]+_|\n)/g);
  return (
    <>
      {partes.map((p, i) => {
        if (p === '\n') return <br key={i} />;
        if (/^\*[^*]+\*$/.test(p)) return <strong key={i}>{p.slice(1, -1)}</strong>;
        if (/^_[^_]+_$/.test(p)) return <em key={i}>{p.slice(1, -1)}</em>;
        return <span key={i}>{p}</span>;
      })}
    </>
  );
}

function Palomitas({ leido }: { leido: boolean }) {
  return (
    <svg width="16" height="11" viewBox="0 0 16 11" aria-hidden="true" className="ml-1 inline-block align-[-1px]">
      <path d="M11.1.6 4.9 7.4 2.3 5" fill="none" stroke={leido ? '#53BDEB' : '#8696A0'} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M15.1.6 8.9 7.4 8 6.5" fill="none" stroke={leido ? '#53BDEB' : '#8696A0'} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Avatar() {
  return (
    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-amber text-[#0b0b0b]">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M14.7 6.3a4 4 0 0 0-5.4 5.2L3.5 17.3a1.5 1.5 0 0 0 0 2.1l1.1 1.1a1.5 1.5 0 0 0 2.1 0l5.8-5.8a4 4 0 0 0 5.2-5.4l-2.6 2.6-2.4-.6-.6-2.4 2.6-2.6Z"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

export function AsistenteDemo() {
  const [estado, setEstado] = useState<Estado>('cargando');
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [texto, setTexto] = useState('');
  const [esperando, setEsperando] = useState(false);
  const [leidos, setLeidos] = useState(0);
  const [aviso, setAviso] = useState('');
  const hilo = useRef<HTMLDivElement>(null);
  const id = useRef(0);

  // ¿Ya había una sesión abierta en este navegador?
  useEffect(() => {
    fetch(`${API}/estado`, { cache: 'no-store', credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : { dentro: false }))
      .then((d) => setEstado(d?.dentro ? 'dentro' : 'fuera'))
      .catch(() => setEstado('fuera'));
  }, []);

  // Al entrar, el saludo es local (no gasta una llamada al modelo).
  useEffect(() => {
    if (estado === 'dentro' && msgs.length === 0) {
      setMsgs([{ id: ++id.current, de: 'taller', texto: ASISTENTE.bienvenida, hora: hora() }]);
    }
  }, [estado, msgs.length]);

  useEffect(() => {
    hilo.current?.scrollTo({ top: hilo.current.scrollHeight, behavior: 'smooth' });
  }, [msgs, esperando]);

  async function enviar(t: string) {
    const mensaje = t.trim();
    if (!mensaje || esperando) return;
    setTexto('');
    setAviso('');
    const historial = msgs.slice(-12).map((m) => ({ rol: m.de === 'yo' ? 'user' : 'asistente', texto: m.texto }));
    const nuevo: Msg = { id: ++id.current, de: 'yo', texto: mensaje, hora: hora() };
    setMsgs((m) => [...m, nuevo]);
    setEsperando(true);
    window.setTimeout(() => setLeidos(nuevo.id), 500);
    try {
      const r = await fetch(`${API}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ mensaje, historial }),
      });
      if (r.status === 401) {
        setEstado('fuera');
        setMsgs([]);
        setAviso('Tu sesión de demo terminó. Vuelve a entrar.');
        return;
      }
      const d = await r.json().catch(() => ({}));
      const respuesta = d?.respuesta || d?.error || 'No pude contestar. Intenta otra vez.';
      setMsgs((m) => [...m, { id: ++id.current, de: 'taller', texto: respuesta, hora: hora() }]);
    } catch {
      setMsgs((m) => [...m, { id: ++id.current, de: 'taller', texto: 'Sin conexión. Revisa tu internet e intenta otra vez.', hora: hora() }]);
    } finally {
      setEsperando(false);
    }
  }

  async function salir() {
    await fetch(`${API}/salir`, { method: 'POST', credentials: 'same-origin' }).catch(() => {});
    setMsgs([]);
    setEstado('fuera');
  }

  const sinPreguntas = msgs.filter((m) => m.de === 'yo').length === 0;

  return (
    <section id="asistente" className="relative z-30 bg-ink" aria-label={`${ASISTENTE.n} ${ASISTENTE.name}`}>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_80%_40%,rgba(0,168,132,0.12),transparent_70%),radial-gradient(ellipse_50%_40%_at_10%_80%,rgba(232,98,26,0.1),transparent_70%)]" />
      <div className="relative mx-auto grid min-h-[100svh] max-w-[1240px] items-center gap-10 px-5 py-24 sm:px-8 lg:grid-cols-[1fr_440px] lg:gap-16">
        {/* Texto */}
        <div>
          <p className="label mb-4 flex items-center gap-3 text-amber-hot">
            <span className="h-px w-8 bg-amber" />
            {ASISTENTE.n} · {ASISTENTE.name}
          </p>
          <h2 className="display text-[clamp(40px,5.4vw,86px)]">
            {ASISTENTE.title[0]}
            <br />
            <span className="text-[#25D366]">{ASISTENTE.title[1]}</span>
          </h2>
          <p className="mt-5 max-w-[42ch] text-[17px] leading-snug text-muted sm:text-[19px]">{ASISTENTE.sub}</p>
          <ul className="mt-7 space-y-3">
            {ASISTENTE.ideas.map((t, i) => (
              <li key={t} className="flex items-center gap-3 text-[15px] text-fg/85">
                <span className="label tnum grid h-7 w-7 place-items-center rounded-full border border-line text-amber-hot">{i + 1}</span>
                {t}
              </li>
            ))}
          </ul>
          <p className="mt-8 max-w-[46ch] border-t border-line/70 pt-5 text-[13.5px] text-muted">
            {ASISTENTE.acceso}{' '}
            <a href={BRAND.whatsapp} target="_blank" rel="noopener noreferrer" className="text-fg underline underline-offset-2 hover:text-amber-hot">
              Pide tu acceso por WhatsApp
            </a>
            .
          </p>
        </div>

        {/* Teléfono */}
        <div className="mx-auto w-full max-w-[420px]">
          <div className="relative flex h-[min(680px,82svh)] min-h-[520px] flex-col overflow-hidden rounded-[34px] border border-line bg-[#0B141A] shadow-[0_40px_120px_-30px_rgba(0,0,0,0.9),0_0_80px_-20px_rgba(0,168,132,0.25)]">
            {/* Barra de WhatsApp */}
            <div className="flex items-center gap-3 bg-[#202C33] px-3.5 py-3">
              <Avatar />
              <div className="min-w-0 flex-1 leading-tight">
                <p className="truncate text-[15px] font-semibold text-[#E9EDEF]">{ASISTENTE.taller} · Asistente</p>
                <p className="text-[12px] text-[#8696A0]">{estado === 'dentro' ? (esperando ? 'escribiendo…' : 'en línea') : 'cuenta de empresa'}</p>
              </div>
              {estado === 'dentro' ? (
                <button type="button" onClick={salir} className="label rounded-full px-2.5 py-1.5 !text-[10px] text-[#8696A0] transition-colors hover:text-[#E9EDEF] cursor-pointer">
                  Salir
                </button>
              ) : (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="#8696A0" aria-hidden="true">
                  <circle cx="12" cy="5" r="1.8" />
                  <circle cx="12" cy="12" r="1.8" />
                  <circle cx="12" cy="19" r="1.8" />
                </svg>
              )}
            </div>

            {/* Fondo con la textura del chat */}
            <div className="relative flex min-h-0 flex-1 flex-col bg-[#0B141A] bg-[radial-gradient(rgba(255,255,255,0.035)_1px,transparent_1px)] [background-size:18px_18px]">
              {estado === 'cargando' && <div className="m-auto h-6 w-6 animate-spin rounded-full border-2 border-[#00A884] border-t-transparent" />}

              {estado === 'fuera' && <Acceso alEntrar={() => setEstado('dentro')} aviso={aviso} />}

              {estado === 'dentro' && (
                <>
                  <div ref={hilo} data-lenis-prevent className="flex flex-1 flex-col gap-1.5 overflow-y-auto overscroll-contain px-3 pb-3 pt-3" aria-live="polite">
                    <span className="mx-auto mb-1 rounded-lg bg-[#182229] px-3 py-1 text-[11.5px] text-[#8696A0]">HOY</span>
                    <p className="mx-auto mb-2 max-w-[92%] rounded-lg bg-[#182229] px-3 py-2 text-center text-[11.5px] leading-snug text-[#FFD279]">
                      🔒 {ASISTENTE.aviso}
                    </p>
                    <AnimatePresence initial={false}>
                      {msgs.map((m) => (
                        <motion.div
                          key={m.id}
                          initial={{ opacity: 0, y: 12, scale: 0.97 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className={`relative max-w-[84%] px-2.5 pb-1.5 pt-1.5 text-[14px] leading-[1.38] text-[#E9EDEF] shadow-[0_1px_0.5px_rgba(0,0,0,0.25)] ${
                            m.de === 'yo' ? 'self-end rounded-lg rounded-tr-none bg-[#005C4B]' : 'self-start rounded-lg rounded-tl-none bg-[#202C33]'
                          }`}
                        >
                          <span className="whitespace-pre-wrap break-words">
                            <Formato texto={m.texto} />
                          </span>
                          <span className="float-right ml-2 mt-1.5 translate-y-0.5 text-[10.5px] text-[#8696A0]">
                            {m.hora}
                            {m.de === 'yo' && <Palomitas leido={leidos >= m.id} />}
                          </span>
                        </motion.div>
                      ))}
                      {esperando && (
                        <motion.div
                          key="escribe"
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          className="flex gap-1 self-start rounded-lg rounded-tl-none bg-[#202C33] px-3.5 py-3"
                          aria-label="El asistente está escribiendo"
                        >
                          {[0, 1, 2].map((d) => (
                            <motion.span
                              key={d}
                              className="h-1.5 w-1.5 rounded-full bg-[#8696A0]"
                              animate={{ opacity: [0.3, 1, 0.3], y: [0, -2, 0] }}
                              transition={{ duration: 0.9, repeat: Infinity, delay: d * 0.15 }}
                            />
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {sinPreguntas && (
                    <div className="flex flex-wrap gap-1.5 px-3 pb-2">
                      {ASISTENTE.rapidas.map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => enviar(r)}
                          disabled={esperando}
                          className="rounded-full border border-[#00A884]/50 bg-[#0B141A] px-3 py-1.5 text-[12.5px] text-[#25D366] transition-colors hover:bg-[#00A884]/15 disabled:opacity-50 cursor-pointer"
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Caja para escribir */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      enviar(texto);
                    }}
                    className="flex items-end gap-2 bg-[#0B141A] px-2.5 pb-3 pt-1.5"
                  >
                    <label className="sr-only" htmlFor="asistente-msg">
                      Mensaje
                    </label>
                    <textarea
                      id="asistente-msg"
                      value={texto}
                      onChange={(e) => setTexto(e.target.value.slice(0, 600))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          enviar(texto);
                        }
                      }}
                      rows={1}
                      placeholder="Mensaje"
                      className="max-h-28 min-h-[44px] flex-1 resize-none rounded-[22px] bg-[#202C33] px-4 py-[11px] text-[15px] text-[#E9EDEF] placeholder:text-[#8696A0] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={esperando || !texto.trim()}
                      aria-label="Enviar"
                      className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#00A884] text-[#0B141A] transition-transform active:scale-95 disabled:opacity-50 cursor-pointer"
                    >
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M3.4 20.4 21 12 3.4 3.6 3.4 10.1 15.5 12 3.4 13.9z" />
                      </svg>
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
          <p className="mt-3 text-center text-[12px] text-dim">Respuestas generadas con IA · taller y orden de ejemplo</p>
        </div>
      </div>
    </section>
  );
}

/** Pantalla de acceso dentro del teléfono: usuario y contraseña. */
function Acceso({ alEntrar, aviso }: { alEntrar: () => void; aviso: string }) {
  const [usuario, setUsuario] = useState('');
  const [clave, setClave] = useState('');
  const [ver, setVer] = useState(false);
  const [error, setError] = useState(aviso);
  const [enviando, setEnviando] = useState(false);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    if (!usuario.trim() || !clave) {
      setError('Escribe tu usuario y tu contraseña.');
      return;
    }
    setEnviando(true);
    setError('');
    try {
      const r = await fetch(`${API}/entrar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ usuario, clave }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d?.ok) {
        setError(d?.error || 'No se pudo entrar. Intenta de nuevo.');
        return;
      }
      setClave('');
      alEntrar();
    } catch {
      setError('Sin conexión. Revisa tu internet.');
    } finally {
      setEnviando(false);
    }
  }

  const campo =
    'w-full rounded-xl border border-[#2A3942] bg-[#111B21] px-4 py-3 text-[15px] text-[#E9EDEF] placeholder:text-[#8696A0] focus:border-[#00A884] focus:outline-none focus:ring-2 focus:ring-[#00A884]/25';

  return (
    <motion.form
      onSubmit={entrar}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      className="m-auto w-full max-w-[320px] px-6 text-center"
    >
      <span className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-full bg-[#00A884]/15">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#25D366" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <rect x="5" y="11" width="14" height="9" rx="2" />
          <path d="M8 11V8a4 4 0 0 1 8 0v3" />
        </svg>
      </span>
      <p className="text-[19px] font-semibold text-[#E9EDEF]">Demo privada</p>
      <p className="mt-1.5 text-[13px] leading-snug text-[#8696A0]">Entra con el usuario y la contraseña que te dio MarkaLab.</p>
      <div className="mt-6 space-y-3 text-left">
        <label className="block">
          <span className="sr-only">Usuario</span>
          <input className={campo} autoComplete="username" placeholder="Usuario" value={usuario} onChange={(e) => setUsuario(e.target.value)} />
        </label>
        <label className="relative block">
          <span className="sr-only">Contraseña</span>
          <input
            className={`${campo} pr-16`}
            type={ver ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="Contraseña"
            value={clave}
            onChange={(e) => setClave(e.target.value)}
          />
          <button
            type="button"
            onClick={() => setVer(!ver)}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md px-2 py-1 text-[11.5px] text-[#8696A0] hover:text-[#E9EDEF] cursor-pointer"
          >
            {ver ? 'Ocultar' : 'Ver'}
          </button>
        </label>
      </div>
      {error && <p className="mt-3 text-[13px] text-[#FF8A80]">{error}</p>}
      <button
        type="submit"
        disabled={enviando}
        className="mt-5 w-full rounded-full bg-[#00A884] py-3 text-[15px] font-semibold text-[#0B141A] transition-opacity hover:opacity-90 disabled:opacity-60 cursor-pointer"
      >
        {enviando ? 'Entrando…' : 'Entrar al chat'}
      </button>
    </motion.form>
  );
}
