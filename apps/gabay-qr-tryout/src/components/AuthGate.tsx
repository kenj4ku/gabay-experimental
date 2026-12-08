import React, { useRef, useState } from 'react';
import { AlertCircle, ArrowLeft, ArrowRight, Eye, EyeOff, LoaderCircle } from 'lucide-react';
import { AboutGabay } from './AboutGabay';
import { useGabay } from '../context/GabayContext';

export const AuthGate: React.FC = () => {
  const { login, registerGuest, isSaving, connectionStatus, refreshSharedState } = useGabay();
  const [mode, setMode] = useState<'login' | 'guest-register'>('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [fullName, setFullName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [purposeOfVisit, setPurposeOfVisit] = useState('');
  const [guestPassword, setGuestPassword] = useState('');
  const [showGuestPassword, setShowGuestPassword] = useState(false);
  const [regError, setRegError] = useState<string | null>(null);
  const [pending, setPending] = useState<'signin' | 'register' | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);

  const switchMode = (next: typeof mode) => {
    setMode(next); setAuthError(null); setRegError(null);
    setShowPassword(false); setShowGuestPassword(false);
    requestAnimationFrame(() => headingRef.current?.focus());
  };
  const focusError = () => requestAnimationFrame(() => errorRef.current?.focus());
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setAuthError(null); setPending('signin');
    try { const res = await login(identifier, password); if (!res.ok) { setAuthError(res.message); focusError(); } }
    finally { setPending(null); }
  };
  const handleGuestRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setRegError(null); setPending('register');
    try {
      const res = await registerGuest({ fullName, email: guestEmail, contactNumber, purposeOfVisit, password: guestPassword });
      if (!res.ok) { setRegError(res.message); focusError(); }
    } finally { setPending(null); }
  };
  const error = mode === 'login' ? authError : regError;
  const busy = isSaving || pending !== null;

  return (
    <main className="welcome-page">
      <div className="welcome-layout">
        <section className="welcome-brand" aria-labelledby="welcome-greeting">
          <div className="welcome-identity">
            <img src="/assets/gabay-logo.jpg" alt="" width="480" height="480" className="welcome-logo" />
            <div className="welcome-name"><p className="welcome-wordmark">GABAY</p><p className="welcome-campus">BU Polangui Campus</p></div>
          </div>
          <div className="welcome-intro">
            <span className="welcome-marker" aria-hidden="true" />
            <h1 id="welcome-greeting">Find your way<br className="welcome-desktop-break" /> around campus.</h1>

          </div>
          <p className="welcome-tagline">YOUR CAMPUS, CONNECTED</p>
        </section>

        <div className="welcome-entry">
          <section className="welcome-card" aria-labelledby="welcome-form-title">
            {mode === 'guest-register' && <button type="button" className="welcome-back" disabled={busy} onClick={() => switchMode('login')}><ArrowLeft size={16} aria-hidden="true" /> Back to sign in</button>}
            <div className="welcome-form-intro">
              <h2 id="welcome-form-title" tabIndex={-1} ref={headingRef}>{mode === 'login' ? 'Sign in' : 'Register as a guest'}</h2>
              <p>{mode === 'login' ? 'Use your GABAY account to continue.' : 'Create an account for your campus visit. All fields are required.'}</p>
            </div>

            <form onSubmit={mode === 'login' ? handleLoginSubmit : handleGuestRegisterSubmit} aria-labelledby="welcome-form-title" aria-busy={busy} method="post">
              {mode === 'login' ? <>
                <div className="welcome-field"><label htmlFor="gabay-login-id">Email or username</label><input id="gabay-login-id" name="username" type="text" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="next" required value={identifier} onChange={e => { setIdentifier(e.target.value); setAuthError(null); }} placeholder="Email or username" aria-invalid={authError ? true : undefined} aria-describedby={authError ? 'welcome-form-error' : undefined} /></div>
                <div className="welcome-field"><label htmlFor="gabay-login-pw">Password</label><div className="welcome-password"><input id="gabay-login-pw" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" enterKeyHint="go" required value={password} onChange={e => { setPassword(e.target.value); setAuthError(null); }} placeholder="Enter your password" aria-invalid={authError ? true : undefined} aria-describedby={authError ? 'welcome-form-error' : undefined} /><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} onClick={() => setShowPassword(v => !v)}>{showPassword ? <EyeOff size={19} /> : <Eye size={19} />}</button></div></div>
              </> : <>
                <div className="welcome-field"><label htmlFor="guest-name">Full name</label><input id="guest-name" name="name" autoComplete="name" required value={fullName} onChange={e => { setFullName(e.target.value); setRegError(null); }} /></div>
                <div className="welcome-field"><label htmlFor="guest-contact">Contact number</label><input id="guest-contact" name="tel" type="tel" autoComplete="tel" required value={contactNumber} onChange={e => { setContactNumber(e.target.value); setRegError(null); }} /></div>
                <div className="welcome-field"><label htmlFor="guest-email">Email address</label><input id="guest-email" name="email" type="email" autoComplete="email" required value={guestEmail} onChange={e => { setGuestEmail(e.target.value); setRegError(null); }} /></div>
                <div className="welcome-field"><label htmlFor="guest-purpose">Purpose of visit</label><input id="guest-purpose" name="purpose" required value={purposeOfVisit} onChange={e => { setPurposeOfVisit(e.target.value); setRegError(null); }} placeholder="e.g. Registrar inquiry or campus tour" /></div>
                <div className="welcome-field"><label htmlFor="guest-password">Create a password <span>(at least 6 characters)</span></label><div className="welcome-password"><input id="guest-password" name="password" type={showGuestPassword ? 'text' : 'password'} autoComplete="new-password" minLength={6} required value={guestPassword} onChange={e => { setGuestPassword(e.target.value); setRegError(null); }} /><button type="button" aria-label={showGuestPassword ? 'Hide password' : 'Show password'} aria-pressed={showGuestPassword} onClick={() => setShowGuestPassword(v => !v)}>{showGuestPassword ? <EyeOff size={19} /> : <Eye size={19} />}</button></div></div>
                <p className="welcome-registration-note">Your account starts as <strong>Pending Approval</strong>. An administrator must approve your visit before your guardhouse QR pass becomes active.</p>
              </>}
              {error && <div id="welcome-form-error" className="welcome-error" role="alert" tabIndex={-1} ref={errorRef}><AlertCircle size={18} aria-hidden="true" /><span>{error}</span></div>}
              <button type="submit" className="welcome-primary" disabled={busy}>{pending === 'signin' || pending === 'register' ? <><LoaderCircle size={18} className="animate-spin" aria-hidden="true" /><span role="status">{pending === 'signin' ? 'Signing in...' : 'Registering...'}</span></> : <>{mode === 'login' ? 'Sign in' : 'Submit guest registration'}<ArrowRight size={18} aria-hidden="true" /></>}</button>
            </form>

            {mode === 'login' && <>
              <button type="button" className="welcome-guest-link" disabled={busy} onClick={() => switchMode('guest-register')}>Visiting campus? <span>Register as a guest</span></button>

            </>}
            {connectionStatus !== 'connected' && <div className="welcome-connection" role="status">{connectionStatus === 'loading' ? 'Connecting to GABAY...' : <>Connection unavailable. <button type="button" onClick={() => void refreshSharedState()}>Retry connection</button></>}</div>}
          </section>
          <footer className="welcome-footer"><AboutGabay /></footer>
        </div>
      </div>
    </main>
  );
};
