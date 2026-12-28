'use client';
import { conBase } from '@/maison/lib/base';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

const I = (d: string) => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" dangerouslySetInnerHTML={{ __html: d }} />;
const LINKS = [
  ['/admin', 'Resumen', '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>'],
  ['/admin/agenda', 'Agenda', '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>'],
  ['/admin/clientes', 'Clientes', '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>'],
  ['/admin/reportes', 'Reportes', '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>'],
  ['/admin/asistente', 'Asistente IA', '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>'],
  ['/admin/ajustes', 'Ajustes', '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>'],
] as const;

export default function Nav({ email }: { email: string }) {
  const path = usePathname(), router = useRouter();
  return (
    <aside className="side" aria-label="Menú">
      <div className="logo">MAISON <i style={{ color: 'var(--accent)' }}>Noir</i><small>Panel de administración</small></div>
      {LINKS.map(([href, label, icon]) => <Link key={href} href={conBase(href)} className="navlink" aria-current={(href === '/admin' ? path === conBase(href) : path.startsWith(conBase(href))) ? 'page' : undefined}>{I(icon)}<span>{label}</span></Link>)}
      <div className="foot">{email}<br /><a href={conBase("/")} target="_blank">Ver sitio público →</a><br />
        <button style={{ all: 'unset', cursor: 'pointer', color: 'var(--accent)', fontWeight: 600, marginTop: 6 }} onClick={async () => { await fetch(conBase('/api/admin/salir'), { method: 'POST' }); router.replace(conBase('/admin/login')); router.refresh(); }}>Cerrar sesión</button>
      </div>
    </aside>
  );
}
