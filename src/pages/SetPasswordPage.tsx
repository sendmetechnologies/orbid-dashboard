import { useState } from 'react';
import { ArrowRight, Eye, EyeOff, Lock } from 'lucide-react';
import { useApp } from '../state/store';
import { Button, Field, TextInput, cx } from '../components/ui';
import { OrbidOScreenLoader } from '../components/OrbidOLoader';

export function SetPasswordPage() {
  const { email, completePasswordSetup, busyLabel } = useApp();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ password?: string; confirm?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const next: { password?: string; confirm?: string; form?: string } = {};
    if (password.length < 8) next.password = 'Password must be at least 8 characters.';
    if (confirm !== password) next.confirm = 'Passwords do not match.';
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    const result = await completePasswordSetup(password);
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
            <h2>Create password</h2>
          </div>

          <p className="muted" style={{ marginBottom: 14, fontSize: 13.5, lineHeight: 1.5 }}>
            Your email <strong>{email}</strong> was invited as an admin, kindly create a password to proceed.
          </p>

          <Field label="Invited email" htmlFor="setup-email">
            <TextInput id="setup-email" type="email" value={email} readOnly disabled />
          </Field>

          <Field label="New password" htmlFor="setup-password">
            <div className="input-affix">
              <TextInput
                id="setup-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? 'setup-password-error' : undefined}
                placeholder="At least 8 characters"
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
            {errors.password && <em className="field-error" id="setup-password-error">{errors.password}</em>}
          </Field>

          <Field label="Confirm password" htmlFor="setup-confirm">
            <TextInput
              id="setup-confirm"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              aria-invalid={Boolean(errors.confirm)}
              aria-describedby={errors.confirm ? 'setup-confirm-error' : undefined}
              placeholder="Re-enter your password"
            />
            {errors.confirm && <em className="field-error" id="setup-confirm-error">{errors.confirm}</em>}
          </Field>

          {errors.form && <p className="form-error-box" role="alert">{errors.form}</p>}

          <Button type="submit" variant="primary" className={cx('login-submit', busy && 'is-busy')} loading={busy}>
            {busy ? 'Creating password…' : 'Create password'}
            {!busy && <ArrowRight size={16} aria-hidden="true" />}
          </Button>
        </form>
      </section>
      <OrbidOScreenLoader show={Boolean(busyLabel)} label={busyLabel ?? 'Creating password…'} showDelayMs={220} />
    </main>
  );
}
