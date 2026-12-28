import { conBase } from '@/maison/lib/base';
export default function NotFound() {
  return <main className="manage"><div className="card"><a className="logo" href={conBase("/")}>MAISON <i>Noir</i></a><h1 style={{ fontSize: 36, margin: '28px 0 12px' }}>No encontramos esta página</h1><p style={{ color: 'var(--muted)' }}>El enlace puede estar incompleto o la cita ya no existe.</p><a className="btn" href={conBase("/")}>Volver al inicio</a></div></main>;
}
