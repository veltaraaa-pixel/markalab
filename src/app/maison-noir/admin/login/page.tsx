'use client';
import { conBase } from '@/maison/lib/base';
import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import '@/maison/admin.css';

function Form() {
  const [email, setEmail] = useState(''), [pass, setPass] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const router = useRouter(), q = useSearchParams();
  const noAdmin = q.get('e') === 'noadmin';
  return (
    <form className="card" onSubmit={async (e) => {
      e.preventDefault(); setBusy(true); setErr('');
      const r = await fetch(conBase('/api/admin/entrar'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ usuario: email, clave: pass }) });
      const j = await r.json().catch(() => ({}));
      setBusy(false);
      if (!r.ok || !j.ok) return setErr(j.error || 'Correo o contraseña incorrectos.');
      router.replace(conBase('/admin')); router.refresh();
    }}>
      <div style={{ fontFamily: 'var(--head)', fontSize: 28, marginBottom: 4 }}>MAISON <i style={{ color: 'var(--accent)' }}>Noir</i></div>
      <p className="muted" style={{ margin: '0 0 24px' }}>Panel de administración</p>
      {noAdmin && <p className="err" role="alert">Tu usuario no tiene acceso al panel. Pide que te agreguen como administrador.</p>}
      <label className="fld"><span>Usuario o correo</span><input type="text" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <label className="fld"><span>Contraseña</span><input type="password" autoComplete="current-password" required value={pass} onChange={(e) => setPass(e.target.value)} /></label>
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn" style={{ width: '100%', justifyContent: 'center', marginTop: 8 }} disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button>
    </form>
  );
}

export default function Login() {
  return <div className="adm"><div className="login"><Suspense><Form /></Suspense></div></div>;
}
