import { conBase } from '@/maison/lib/base';
import type { Metadata } from 'next';
import { env } from '@/maison/lib/env';

export const metadata: Metadata = { title: 'Aviso de privacidad' };

export default function Privacidad() {
  return (
    <main className="manage"><div className="card" style={{ width: 'min(760px,100%)' }}>
      <a className="logo" href={conBase("/")}>MAISON <i>Noir</i></a>
      <h1 style={{ fontSize: 36, margin: '28px 0 16px' }}>Aviso de privacidad</h1>
      <p style={{ color: 'var(--muted)' }}>[PLANTILLA: revísala con un abogado y ajústala a la LFPDPPP antes de publicar.]</p>
      <p>{env.businessName}, con domicilio en {env.address}, usa tu nombre, teléfono y correo únicamente para agendar y recordarte tus citas, enviarte la invitación a tu calendario y atender tus solicitudes. No vendemos ni compartimos tus datos con terceros, salvo los proveedores necesarios para operar el servicio (alojamiento, base de datos, calendario, correo y asistente virtual).</p>
      <p>Puedes pedir el acceso, la corrección o la eliminación de tus datos escribiéndonos al {env.phone}.</p>
    </div></main>
  );
}
