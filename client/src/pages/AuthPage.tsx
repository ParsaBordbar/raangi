import { useEffect, useId, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowUpRight,
  Eye,
  EyeSlash,
  Sparkle,
  WarningCircle,
} from '@phosphor-icons/react';
import { ApiError } from '../lib/api';
import { usePageTitle } from '../lib/hooks';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PalettePreview } from '../components/PaletteBars';

type Mode = 'signin' | 'signup';

const DEMO_EMAIL = 'demo@perisan.co';
const DEMO_PASSWORD = 'demo1234';
const USERNAME_RE = /^[a-z0-9][a-z0-9_.]{2,19}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function safeNext(raw: string | null): string | null {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) return null;
  if (raw.startsWith('/auth')) return null;
  return raw;
}

export function AuthPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, loading: authLoading, login, register } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const baseId = useId();

  const mode: Mode = searchParams.get('mode') === 'signup' ? 'signup' : 'signin';
  const next = safeNext(searchParams.get('next'));
  const isSignup = mode === 'signup';

  usePageTitle(isSignup ? 'Create your profile — Perisan Colors' : 'Sign in — Perisan Colors');

  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [general, setGeneral] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!authLoading && user) {
      navigate(next ?? `/u/${user.username}`, { replace: true });
    }
  }, [authLoading, navigate, next, user]);

  const switchMode = (nextMode: Mode) => {
    setErrors({});
    setGeneral('');
    setPassword('');
    setSearchParams(
      (prev) => {
        const params = new URLSearchParams(prev);
        if (nextMode === 'signup') params.set('mode', 'signup');
        else params.delete('mode');
        return params;
      },
      { replace: true }
    );
  };

  const finishSuccess = (usernameValue: string, message: string) => {
    toast(message, 'success');
    navigate(next ?? `/u/${usernameValue}`, { replace: true });
  };

  const validate = () => {
    const found: Record<string, string> = {};
    if (isSignup) {
      if (name.trim().length < 2) found.name = 'Tell us what to call you (2 characters or more).';
      else if (name.trim().length > 40) found.name = 'Keep your display name to 40 characters or fewer.';
      const handle = username.trim().toLowerCase();
      if (!USERNAME_RE.test(handle)) {
        found.username = 'Use 3–20 lowercase letters, numbers, dots or underscores.';
      }
    }
    if (!EMAIL_RE.test(email.trim())) found.email = 'Enter a valid email address.';
    if (isSignup && password.length < 8) found.password = 'Use at least 8 characters.';
    if (!isSignup && password.length === 0) found.password = 'Enter your password.';
    setErrors(found);
    return Object.keys(found).length === 0;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setGeneral('');
    if (!validate()) return;
    setSubmitting(true);
    try {
      if (isSignup) {
        const created = await register({
          name: name.trim(),
          username: username.trim().toLowerCase(),
          email: email.trim(),
          password,
        });
        finishSuccess(created.username, `Welcome, ${created.name}. Your profile is live.`);
      } else {
        const signedIn = await login(email.trim(), password);
        finishSuccess(signedIn.username, `Welcome back, ${signedIn.name}.`);
      }
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.field) setErrors({ [error.field]: error.message });
        else setGeneral(error.message);
      } else {
        setGeneral('Something went wrong. Please try again.');
      }
      setSubmitting(false);
    }
  };

  const handleDemo = async () => {
    if (submitting) return;
    setErrors({});
    setGeneral('');
    setEmail(DEMO_EMAIL);
    setPassword(DEMO_PASSWORD);
    setSubmitting(true);
    try {
      const signedIn = await login(DEMO_EMAIL, DEMO_PASSWORD);
      finishSuccess(signedIn.username, 'Signed in to the demo account. Look around.');
    } catch (error) {
      setGeneral(error instanceof ApiError ? error.message : 'Could not sign in to the demo account.');
      setSubmitting(false);
    }
  };

  if (authLoading || user) {
    return (
      <div className="auth-page">
        <div className="shell auth-wait" aria-busy="true" aria-label="Checking your session">
          <div className="skeleton skeleton-auth" />
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <div className="shell">
        <div className="auth-grid">
          <aside className="auth-art rise">
            <div className="auth-art-copy">
              <span className="auth-art-badge">
                <Sparkle size={15} weight="fill" aria-hidden="true" />
                Public by design
              </span>
              <h2 className="display">
                Your colors,
                <br />
                on the record.
              </h2>
              <p>
                One free profile for the shades you add and the palettes you share. Everything you post is
                visible to everyone — that's the whole point.
              </p>
            </div>
            <div className="auth-art-strip">
              <PalettePreview
                colors={['#2F5BFF', '#FF8A6E', '#F6D565', '#A9E8C5', '#F4F1DE']}
                height={176}
                radius={22}
                label="Sample palette: blue, coral, yellow, mint and cream"
              />
              <div className="auth-art-caption">
                <span>Public colors</span>
                <span>Public palettes</span>
                <span>Public profile</span>
              </div>
            </div>
          </aside>

          <div className="auth-card rise delay-1">
            <div className="auth-switch" role="tablist" aria-label="Account options">
              <button
                type="button"
                role="tab"
                aria-selected={!isSignup}
                className={`auth-switch-btn${!isSignup ? ' is-active' : ''}`}
                onClick={() => switchMode('signin')}
              >
                Sign in
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={isSignup}
                className={`auth-switch-btn${isSignup ? ' is-active' : ''}`}
                onClick={() => switchMode('signup')}
              >
                Create account
              </button>
            </div>

            <h1 className="auth-title display">
              {isSignup ? 'Make a home for your color taste.' : 'Welcome back.'}
            </h1>
            <p className="auth-sub">
              {isSignup
                ? 'Free forever. Add colors, share palettes, and point people to one public page.'
                : 'Sign in to add colors, save palettes and give a little love.'}
            </p>

            <form className="form-stack auth-form" onSubmit={handleSubmit} noValidate>
              {isSignup && (
                <>
                  <div className="field">
                    <div className="field-top">
                      <label className="field-label" htmlFor={`${baseId}-name`}>
                        Display name
                      </label>
                    </div>
                    <input
                      id={`${baseId}-name`}
                      className="field-input"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      placeholder="e.g. Maya Lindqvist"
                      autoComplete="name"
                      maxLength={40}
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={errors.name ? `${baseId}-name-error` : undefined}
                    />
                    {errors.name && (
                      <p className="field-error" id={`${baseId}-name-error`} role="alert">
                        <WarningCircle size={15} weight="fill" aria-hidden="true" />
                        {errors.name}
                      </p>
                    )}
                  </div>

                  <div className="field">
                    <div className="field-top">
                      <label className="field-label" htmlFor={`${baseId}-username`}>
                        Username
                      </label>
                    </div>
                    <div className="input-prefix">
                      <span aria-hidden="true">perisan.co/u/</span>
                      <input
                        id={`${baseId}-username`}
                        value={username}
                        onChange={(event) => setUsername(event.target.value.toLowerCase())}
                        placeholder="colorlover"
                        autoComplete="username"
                        autoCapitalize="none"
                        spellCheck={false}
                        maxLength={20}
                        aria-invalid={Boolean(errors.username)}
                        aria-describedby={
                          errors.username ? `${baseId}-username-error` : `${baseId}-username-help`
                        }
                      />
                    </div>
                    {errors.username ? (
                      <p className="field-error" id={`${baseId}-username-error`} role="alert">
                        <WarningCircle size={15} weight="fill" aria-hidden="true" />
                        {errors.username}
                      </p>
                    ) : (
                      <p className="field-helper" id={`${baseId}-username-help`}>
                        3–20 lowercase letters, numbers, dots or underscores. This becomes your public
                        profile link and cannot be changed later.
                      </p>
                    )}
                  </div>
                </>
              )}

              <div className="field">
                <div className="field-top">
                  <label className="field-label" htmlFor={`${baseId}-email`}>
                    Email
                  </label>
                </div>
                <input
                  id={`${baseId}-email`}
                  className="field-input"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  inputMode="email"
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? `${baseId}-email-error` : undefined}
                />
                {errors.email && (
                  <p className="field-error" id={`${baseId}-email-error`} role="alert">
                    <WarningCircle size={15} weight="fill" aria-hidden="true" />
                    {errors.email}
                  </p>
                )}
              </div>

              <div className="field">
                <div className="field-top">
                  <label className="field-label" htmlFor={`${baseId}-password`}>
                    Password
                  </label>
                  {isSignup && <span className="field-counter">8+ characters</span>}
                </div>
                <div className="password-wrap">
                  <input
                    id={`${baseId}-password`}
                    className="field-input"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder={isSignup ? 'At least 8 characters' : 'Your password'}
                    autoComplete={isSignup ? 'new-password' : 'current-password'}
                    aria-invalid={Boolean(errors.password)}
                    aria-describedby={errors.password ? `${baseId}-password-error` : undefined}
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                  >
                    {showPassword ? <EyeSlash size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="field-error" id={`${baseId}-password-error`} role="alert">
                    <WarningCircle size={15} weight="fill" aria-hidden="true" />
                    {errors.password}
                  </p>
                )}
              </div>

              {general && (
                <p className="form-error" role="alert">
                  <WarningCircle size={17} weight="fill" aria-hidden="true" />
                  {general}
                </p>
              )}

              <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
                {submitting
                  ? isSignup
                    ? 'Creating your profile…'
                    : 'Signing in…'
                  : isSignup
                    ? 'Create my profile'
                    : 'Sign in'}
                {!submitting && (
                  <span className="btn-chip" aria-hidden="true">
                    <ArrowUpRight size={16} weight="bold" />
                  </span>
                )}
              </button>
            </form>

            {!isSignup && (
              <div className="demo-box">
                <div>
                  <strong>Just looking around?</strong>
                  <p>Use the demo account to try adding colors and saving palettes.</p>
                </div>
                <button type="button" className="btn btn-ghost btn-sm" onClick={handleDemo} disabled={submitting}>
                  Use demo account
                </button>
              </div>
            )}

            <p className="auth-fineprint">
              {isSignup
                ? 'Your email stays private. Colors and palettes you share are public, credited to your username, and free for anyone to use.'
                : 'Everything you add is public and credited to your username. Your email stays private.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
