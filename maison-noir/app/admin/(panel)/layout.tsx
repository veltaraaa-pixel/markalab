import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getAdmin } from '@/lib/supabase/server';
import Nav from '@/components/admin/Nav';
import '../../admin.css';

export const metadata: Metadata = { title: 'Panel', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await getAdmin();
  if (!user) redirect('/admin/login?e=noadmin');
  return <div className="adm"><div className="app"><Nav email={user.email ?? ''} /><main><div className="view">{children}</div></main></div></div>;
}
