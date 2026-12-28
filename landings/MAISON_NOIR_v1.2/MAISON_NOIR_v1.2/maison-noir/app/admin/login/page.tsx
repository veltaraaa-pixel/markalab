'use client';
import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { browserClient } from '@/lib/supabase/browser';
import '../../admin.css';

function Form() {
  const [email, setEmail] = useState(''), [pass, setPass] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const router = useRouter(), q = useSearchParams();
  const noAdmin = q.get('e') === 'noadmin';
  return (
    <form className="card" onSubmit={async (e) => {
      e.preventDefault(); setBusy(true); setErr('');
      const { error } = await browserClient().auth.signInWithPassword({ email, password: pass });
      setBusy(false);
      if (error) return setErr('Correo o contraseña incorrectos.');
      router.replace('/admin'); router.refresh();
    }}>
      <div style={{ fontFamily: 'var(--head)', fontSize: 28, marginBottom: 4 }}>MAISON <i style={{ color: 'var(--accent)' }}>Noir</i></div>
      <p className="muted" style={{ margin: '0 0 24px' }}>Panel de administración</p>
      {noAdmin && <p className="err" role="alert">Tu usuario no tiene acceso al panel. Pide que te agreguen como administrador.</p>}
      <label className="fld"><span>Correo</span><input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <label className="fld"><span>Contraseña</span><input type="password" autoComplete="current-password" required value={pass} onChange={(e) => setPass(e.target.value)} /></label>
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn" style={{ width: '100%', justifyContent: 'center', marginTop: 8 }} disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button>
    </form>
  );
}

export default function Login() {
  return <div className="adm"><div className="login"><Suspense><Form /></Suspense></div></div>;
}
