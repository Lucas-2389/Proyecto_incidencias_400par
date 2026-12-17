import { Eye, EyeOff, ShieldCheck, ArrowLeft } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useSession } from '../lib/session';
import { Field, Notice } from '../components/shared/ui';

export default function Login() {
  const { login, session, sessionNotice } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [visible,setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  if (session) return <Navigate to="/" replace />;
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('');
    try { await login(email, password); }
    catch (issue) { setError(issue.message); }
    finally { setBusy(false); }
  }
  return <div className="login-page modern-login"><aside className="login-context">
    <img className="login-art" src={`${import.meta.env.BASE_URL}community-hero-1200.webp`} alt="" />
    <div className="login-context-copy">
      <ShieldCheck aria-hidden="true"/>
      <h2>Información para decidir.<br/>Coordinación para responder.</h2>
      <p>Municipalidades, PNP, SAMU y Bomberos de Ayacucho siguen cada reporte desde que llega hasta que se cierra.</p>
      <ol className="login-route" aria-hidden="true">{['reported','verifying','assigned','en_route','attending','resolved','closed'].map(stage => <li key={stage} data-stage={stage}/>)}</ol>
    </div>
  </aside><div className="login-card">
    <Link className="text-link login-back" to="/"><ArrowLeft aria-hidden="true"/> Volver al inicio</Link>
    <div className="brand-mark"><img src={`${import.meta.env.BASE_URL}logo.png`} alt="Logo de la plataforma" /></div><span className="eyebrow">Plataforma de gestión de incidencias</span>
    <h1>Centro de operaciones</h1><p>Ingresa con tu cuenta institucional para coordinar la atención</p>
    <Notice kind="success">{sessionNotice === 'password-changed' ? 'Contraseña actualizada. Inicia sesión con tu nueva contraseña.' : ''}</Notice>
    <form onSubmit={submit} className="stack">
      <Field label="Correo institucional"><Input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
      <Field label="Contraseña"><div className="login-password"><Input aria-label="Contraseña" type={visible?'text':'password'} autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)}/><Button type="button" variant="ghost" size="icon" aria-label={visible?'Ocultar contraseña':'Mostrar contraseña'} aria-pressed={visible} onClick={()=>setVisible(!visible)}>{visible?<EyeOff/>:<Eye/>}</Button></div></Field>
      <Notice kind="error">{error}</Notice><Button size="lg" disabled={busy}>{busy ? 'Ingresando…' : 'Ingresar'}</Button>
    </form><small><ShieldCheck aria-hidden="true"/> Acceso exclusivo para personal autorizado</small><small>Piloto académico. No reemplaza las líneas 105, 106 ni 116.</small>
  </div></div>;
}
