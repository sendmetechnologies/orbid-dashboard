import { useState } from 'react';
import { ArrowRight, Eye, EyeOff, Lock } from 'lucide-react';
import { useApp } from '../state/store';
import { Button, Field, TextInput, cx } from '../components/ui';
import { OrbidOScreenLoader } from '../components/OrbidOLoader';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function LoginPage() {
  const { signIn, busyLabel, authMessage } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const next: { email?: string; password?: string; form?: string } = {};
    if (!EMAIL_PATTERN.test(email.trim())) next.email = 'Enter a valid work email address.';
    if (password.length < 6) next.password = 'Password must be at least 6 characters.';
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    const result = await signIn(email, password);
    setBusy(false);
    if (!result.ok) {
      setErrors({ form: result.error });
    }
  };

  return (
    <main className="login-page login-page-minimal">
      <section className="login-minimal-wrap">
        <div className="login-minimal-brand">
          <img src="/brand/open-ring-lockup-dark.svg" alt="Orbid" className="login-logo" />
        </div>

        <form className="login-card login-card-minimal" onSubmit={submit} noValidate>
          <div className="login-card-head">
            <span className="login-mark"><Lock size={17} aria-hidden="true" /></span>
            <h2>Sign in</h2>
          </div>

          <Field label="Work email" htmlFor="login-email">
            <TextInput
              id="login-email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'login-email-error' : undefined}
              placeholder="you@orbid.ng"
            />
            {errors.email && <em className="field-error" id="login-email-error">{errors.email}</em>}
          </Field>

          <Field label="Password" htmlFor="login-password">
            <div className="input-affix">
              <TextInput
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? 'login-password-error' : undefined}
                placeholder="Enter your password"
              />
              <button
                type="button"
                className="input-affix-btn"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {errors.password && <em className="field-error" id="login-password-error">{errors.password}</em>}
          </Field>

          {(errors.form || authMessage) && <p className="form-error-box" role="alert">{errors.form || authMessage}</p>}

          <Button type="submit" variant="primary" className={cx('login-submit', busy && 'is-busy')} loading={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
            {!busy && <ArrowRight size={16} aria-hidden="true" />}
          </Button>
        </form>
      </section>
      <OrbidOScreenLoader show={Boolean(busyLabel)} label={busyLabel ?? 'Signing in…'} showDelayMs={220} />
    </main>
  );
}
