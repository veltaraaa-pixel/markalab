import { conBase } from '@/maison/lib/base';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getAdmin } from '@/maison/lib/admin-auth';
import Nav from '@/maison/components/admin/Nav';
import '@/maison/admin.css';

export const metadata: Metadata = { title: 'Panel', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await getAdmin();
  if (!user) redirect(conBase('/admin/login'));
  return <div className="adm"><div className="app"><Nav email={user.email ?? ''} /><main><div className="view">{children}</div></main></div></div>;
}
