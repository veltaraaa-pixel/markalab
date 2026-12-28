'use client';
import { conBase } from '@/maison/lib/base';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { img } from '@/maison/lib/img';

export interface CatalogService { id: string; name: string; description: string; duration_min: number; price_mxn: number; image_id: string | null }
export interface CatalogStaff { id: string; name: string; specialty: string; image_id: string | null }
interface Slot { time: string; startsAt: string; staffIds: string[] }
interface Result { id: string; when: string; service: string; staff: string; manage: string; calendar: { google: string; ics: string }; emailSent: boolean }

const Ctx = createContext<{ open: (serviceId?: string | null, staffId?: string | null) => void }>({ open: () => {} });
export const useBooking = () => useContext(Ctx);
const money = (n: number) => `$${Number(n).toLocaleString('es-MX')}`;
const DAYN = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

function nextDays(tz: string, n = 14) {
  const out: { iso: string; dow: number; day: number }[] = [];
  const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' });
  for (let i = 0; i < n; i++) {
    const d = new Date(Date.now() + i * 864e5), iso = fmt.format(d), local = new Date(iso + 'T12:00:00');
    out.push({ iso, dow: local.getDay(), day: local.getDate() });
  }
  return out;
}

export function BookingProvider({ services, staff, tz, whatsapp, children }: { services: CatalogService[]; staff: CatalogStaff[]; tz: string; whatsapp: string; children: React.ReactNode }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [step, setStep] = useState(0);
  const [svc, setSvc] = useState<string | null>(null);
  const [pro, setPro] = useState<string | null>(null);
  const [date, setDate] = useState<string | null>(null);
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [form, setForm] = useState({ name: '', phone: '', email: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const days = useRef(nextDays(tz)).current;

  const open = useCallback((serviceId?: string | null, staffId?: string | null) => {
    setErr(''); setResult(null); setSlot(null); setSlots(null); setDate(null);
    setSvc(serviceId ?? null); setPro(staffId ?? null);
    setStep(serviceId ? (staffId ? 2 : 1) : 0);
    dlg.current?.showModal();
  }, []);

  // Cualquier elemento con data-book abre la reserva (data-svc / data-pro con ids)
  useEffect(() => {
    const h = (e: MouseEvent) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('[data-book]'); if (!b) return;
      e.preventDefault(); open(b.dataset.svc || null, b.dataset.pro || null);
    };
    document.addEventListener('click', h); return () => document.removeEventListener('click', h);
  }, [open]);

  useEffect(() => {
    if (step !== 2 || !svc || !date) return;
    let alive = true; setSlots(null); setSlot(null);
    fetch(conBase(`/api/availability?service=${svc}&date=${date}${pro ? `&staff=${pro}` : ''}`)).then((r) => r.json()).then((j) => { if (alive) setSlots(j.slots ?? []); }).catch(() => alive && setSlots([]));
    return () => { alive = false; };
  }, [step, svc, pro, date]);

  const service = services.find((s) => s.id === svc), member = staff.find((t) => t.id === pro);
  const whenLabel = slot && date ? `${DAYN[new Date(date + 'T12:00').getDay()]} ${new Date(date + 'T12:00').getDate()} · ${slot.time}` : '—';

  async function submit() {
    setErr('');
    if (form.name.trim().length < 2) return setErr('Escribe tu nombre.');
    if (form.phone.replace(/\D/g, '').length < 10) return setErr('Escribe un WhatsApp de 10 dígitos.');
    if (!/^\S+@\S+\.\S+$/.test(form.email)) return setErr('Escribe tu correo: ahí te llega la invitación a tu calendario.');
    setBusy(true);
    try {
      const r = await fetch(conBase('/api/bookings'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ serviceId: svc, staffId: pro, startsAt: slot!.startsAt, ...form }) });
      const j = await r.json();
      if (!r.ok) { setErr(j.error || 'No se pudo reservar.'); if (r.status === 409) { setStep(2); setSlots(null); setDate((d) => d); } return; }
      setResult(j); setStep(4);
    } catch { setErr('Sin conexión. Intenta de nuevo.'); } finally { setBusy(false); }
  }

  const can = [Boolean(svc), true, Boolean(slot), true][step];
  return (
    <Ctx.Provider value={{ open }}>
      {children}
      <dialog ref={dlg} className="bk" aria-labelledby="bkT" onClick={(e) => { if (e.target === dlg.current) dlg.current?.close(); }}>
        <div className="bk-h"><h2 id="bkT">{step < 4 ? 'Reserva tu cita' : 'Cita confirmada'}</h2><button className="bk-x" aria-label="Cerrar" onClick={() => dlg.current?.close()}>×</button></div>
        {step < 4 && <div className="bk-steps" aria-label={`Paso ${step + 1} de 4`}>{[0, 1, 2, 3].map((i) => <i key={i} className={i <= step ? 'on' : ''} />)}</div>}
        <div className="bk-b">
          {step === 0 && <><h3>¿Qué servicio quieres?</h3><div className="opts">{services.map((s) => (
            <button key={s.id} type="button" className="opt" aria-pressed={svc === s.id} onClick={() => { setSvc(s.id); setStep(1); }}>
              <img src={img(s.image_id, 160)} alt="" /><span><b>{s.name}</b><small>{s.duration_min} min · {money(s.price_mxn)}</small></span>
            </button>))}</div></>}
          {step === 1 && <><h3>¿Con quién?</h3><div className="opts">
            <button type="button" className="opt" aria-pressed={pro === null} onClick={() => { setPro(null); setStep(2); }}><span style={{ width: 64, height: 64, borderRadius: '50%', border: '1px dashed var(--line)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>★</span><span><b>Sin preferencia</b><small>El primero disponible</small></span></button>
            {staff.map((t) => (<button key={t.id} type="button" className="opt" aria-pressed={pro === t.id} onClick={() => { setPro(t.id); setStep(2); }}><img src={img(t.image_id, 160)} alt="" style={{ borderRadius: '50%' }} /><span><b>{t.name}</b><small>{t.specialty}</small></span></button>))}
          </div></>}
          {step === 2 && <>
            <h3>Elige el día</h3>
            <div className="pills">{days.map((d) => <button key={d.iso} type="button" className="pill" aria-pressed={date === d.iso} onClick={() => setDate(d.iso)}><small>{DAYN[d.dow]}</small>{d.day}</button>)}</div>
            <h3>Horarios disponibles</h3>
            {!date ? <p className="note">Primero elige un día.</p> : slots === null ? <div className="bk-load" aria-label="Cargando horarios">{Array.from({ length: 8 }, (_, i) => <i key={i} />)}</div>
              : slots.length === 0 ? <p className="note">No hay lugares ese día. Prueba otra fecha{pro ? ' u otro profesional' : ''}.</p>
              : <div className="pills">{slots.map((s) => <button key={s.startsAt} type="button" className="pill" aria-pressed={slot?.startsAt === s.startsAt} onClick={() => setSlot(s)}>{s.time}</button>)}</div>}
          </>}
          {step === 3 && service && <>
            <h3>Último paso</h3>
            <label className="fld"><span>Nombre</span><input autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
            <label className="fld"><span>WhatsApp</span><input type="tel" autoComplete="tel" inputMode="tel" placeholder="10 dígitos" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
            <label className="fld"><span>Correo (te mandamos la invitación a tu calendario)</span><input type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
            <dl className="bk-sum"><dt>Servicio</dt><dd>{service.name}</dd><dt>Con</dt><dd>{member?.name ?? 'Sin preferencia'}</dd><dt>Cuándo</dt><dd>{whenLabel}</dd><dt>Duración</dt><dd>{service.duration_min} min</dd><dt>Total</dt><dd>{money(service.price_mxn)}</dd></dl>
          </>}
          {step === 4 && result && (
            <div className="done">
              <div className="ck"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg></div>
              <h3 style={{ fontSize: 24, textTransform: 'none', letterSpacing: 0, color: 'var(--text)', fontFamily: 'var(--head)' }}>¡Listo, {form.name.split(' ')[0]}!</h3>
              <p style={{ color: 'var(--muted)' }}>{result.service} con {result.staff}, {result.when}.<br />{result.emailSent ? 'Te mandamos la confirmación y la invitación de calendario a tu correo. ' : ''}Un día antes te llegará un recordatorio.</p>
              <div className="cal-btns">
                <a className="btn" href={result.calendar.google} target="_blank" rel="noopener">Agregar a Google Calendar</a>
                <a className="btn ghost" href={result.calendar.ics}>Apple / Outlook (.ics)</a>
              </div>
              <p className="note" style={{ marginTop: 18 }}><a href={result.manage}>Ver, cambiar o cancelar mi cita</a>{whatsapp && <> · <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener">WhatsApp</a></>}</p>
            </div>
          )}
          {err && <p role="alert" style={{ color: 'var(--accent)', margin: '14px 0 0' }}>{err}</p>}
        </div>
        {step < 4 && (
          <div className="bk-f">
            <button className="btn ghost" style={{ visibility: step === 0 ? 'hidden' : 'visible' }} onClick={() => { setErr(''); setStep(step - 1); }}>Atrás</button>
            <button className="btn" disabled={!can || busy} style={!can || busy ? { opacity: 0.45, cursor: 'not-allowed' } : undefined} onClick={() => (step === 3 ? submit() : setStep(step + 1))}>
              {step === 3 ? (busy ? 'Apartando…' : 'Confirmar cita') : 'Continuar'}
            </button>
          </div>
        )}
      </dialog>
    </Ctx.Provider>
  );
}
