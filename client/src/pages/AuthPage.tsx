import { useEffect, useId, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowUpRight, Eye, EyeSlash, GithubLogo, GoogleLogo, WarningCircle } from '@phosphor-icons/react';
import { API_BASE, ApiError } from '../lib/api';
import { usePageTitle } from '../lib/hooks';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

type Mode = 'signin' | 'signup';

// TEMPORARILY DISABLED: email/password sign-in and sign-up. OAuth only for now.
// Flip to true to bring the email forms back (planned for next session).
const EMAIL_AUTH_ENABLED = false;

const USERNAME_RE = /^[a-z0-9][a-z0-9_.]{2,19}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SIGNUP_STEPS = ['Profile', 'Account', 'Review'] as const;

const SIGNUP_COPY: Record<number, { title: string; sub: string }> = {
  1: {
    title: 'Start with your profile.',
    sub: 'This is what people see when you share colors and palettes.',
  },
  2: {
    title: 'Secure your account.',
    sub: 'Your email stays private and is only used to sign in.',
  },
  3: {
    title: 'Ready to go?',
    sub: 'Check your details before your profile goes live.',
  },
};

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

  // One merged card while email auth is off: sign-in and sign-up are the same
  // OAuth flow, so the mode param no longer changes the card.
  const merged = !EMAIL_AUTH_ENABLED;
  const showSwitch = !merged;

  usePageTitle(
    merged ? 'Sign in or create your account — Raangi' : isSignup ? 'Create your profile — Raangi' : 'Sign in — Raangi'
  );

  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [signupStep, setSignupStep] = useState(1);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [general, setGeneral] = useState(() => searchParams.get('oauth_error') ?? '');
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
    setSignupStep(1);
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

  const startOAuth = (provider: 'google' | 'github') => {
    setErrors({});
    setGeneral('');
    const params = new URLSearchParams();
    if (next) params.set('next', next);
    const query = params.toString();
    window.location.assign(`${API_BASE}/api/auth/${provider}${query ? `?${query}` : ''}`);
  };

  const finishSuccess = (usernameValue: string, message: string) => {
    toast(message, 'success');
    navigate(next ?? `/u/${usernameValue}`, { replace: true });
  };

  const validateSignupStep = (step: number) => {
    const found: Record<string, string> = {};
    if (step === 1) {
      if (name.trim().length < 2) found.name = 'Tell us what to call you (2 characters or more).';
      else if (name.trim().length > 40) found.name = 'Keep your display name to 40 characters or fewer.';
      const handle = username.trim().toLowerCase();
      if (!USERNAME_RE.test(handle)) {
        found.username = 'Use 3–20 lowercase letters, numbers, dots or underscores.';
      }
    }
    if (step === 2) {
      if (!EMAIL_RE.test(email.trim())) found.email = 'Enter a valid email address.';
      if (password.length < 8) found.password = 'Use at least 8 characters.';
    }
    setErrors(found);
    return Object.keys(found).length === 0;
  };

  const validate = () => {
    if (isSignup) {
      return validateSignupStep(1) && validateSignupStep(2);
    }
    const found: Record<string, string> = {};
    if (!EMAIL_RE.test(email.trim())) found.email = 'Enter a valid email address.';
    if (password.length === 0) found.password = 'Enter your password.';
    setErrors(found);
    return Object.keys(found).length === 0;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setGeneral('');
    if (isSignup && signupStep < 3) {
      if (validateSignupStep(signupStep)) {
        setSignupStep((step) => step + 1);
      }
      return;
    }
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
        if (error.field) {
          setErrors({ [error.field]: error.message });
          if (isSignup) {
            if (error.field === 'name' || error.field === 'username') setSignupStep(1);
            else setSignupStep(2);
          }
        } else {
          setGeneral(error.message);
        }
      } else {
        setGeneral('Something went wrong. Please try again.');
      }
      setSubmitting(false);
    }
  };

  const goBackStep = () => {
    if (submitting) return;
    setErrors({});
    setGeneral('');
    setSignupStep((step) => Math.max(1, step - 1));
  };

  const signupCopy = SIGNUP_COPY[signupStep];
  const showCredentials = !isSignup || signupStep === 2;
  const submitLabel = submitting
    ? isSignup
      ? 'Creating your profile…'
      : 'Signing in…'
    : isSignup
      ? signupStep === 3
        ? 'Create my profile'
        : signupStep === 2
          ? 'Review details'
          : 'Continue'
      : 'Sign in';

  if (authLoading || user) {
    return (
      <div className="auth-page">
        <div className="auth-shell auth-wait" aria-busy="true" aria-label="Checking your session">
          <div className="skeleton skeleton-auth" />
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <div className="auth-shell">
        <aside className="auth-side">
          <p className="auth-side-kicker">
            Eranshahr <span aria-hidden="true">/</span> Sasanian medallion
          </p>
          <h2 className="auth-side-title display">Colors with a homeland.</h2>
          <p className="auth-side-sub">
            Lajvard, firouzeh, zaaferani — the open library of Persian colors, named in the
            language that named them.
          </p>
          <span className="auth-side-swatches" aria-hidden="true" />
          <a
            className="auth-side-credit"
            href="https://library.eranshahr.com"
            target="_blank"
            rel="noreferrer"
          >
            Pattern via library.eranshahr.com <ArrowUpRight size={12} aria-hidden="true" />
          </a>
        </aside>

        <div className="auth-card rise">
          <div className="auth-brand">
            <span className="auth-brand-wheel" aria-hidden="true" />
            <span className="auth-brand-word">Raangi</span>
          </div>

          {showSwitch && (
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
          )}

          <h1 className="auth-title display">
            {merged ? 'Welcome to Raangi.' : isSignup ? signupCopy.title : 'Welcome back.'}
          </h1>
          <p className="auth-sub">
            {merged
              ? 'Continue with Google or GitHub — sign in or create your account in one step.'
              : isSignup
                ? signupCopy.sub
                : 'Sign in to add colors, save palettes and give a little love.'}
          </p>

          <div className="oauth-grid">
            <button
              type="button"
              className="btn btn-oauth"
              onClick={() => startOAuth('google')}
              disabled={submitting}
            >
              <GoogleLogo size={18} weight="bold" aria-hidden="true" />
              Continue with Google
            </button>
            <button
              type="button"
              className="btn btn-oauth"
              onClick={() => startOAuth('github')}
              disabled={submitting}
            >
              <GithubLogo size={18} weight="bold" aria-hidden="true" />
              Continue with GitHub
            </button>
          </div>

          {EMAIL_AUTH_ENABLED && (
            <>
              <div className="auth-divider">
                <span>or use email</span>
              </div>

          {isSignup && (
            <ol className="signup-steps" aria-label={`Sign up step ${signupStep} of ${SIGNUP_STEPS.length}`}>
              {SIGNUP_STEPS.map((label, index) => {
                const step = index + 1;
                const state = step < signupStep ? 'is-done' : step === signupStep ? 'is-active' : '';
                return (
                  <li
                    key={label}
                    className={`signup-step${state ? ` ${state}` : ''}`}
                    aria-current={step === signupStep ? 'step' : undefined}
                  >
                    <span className="signup-step-bar" aria-hidden="true" />
                    <span className="signup-step-label">{label}</span>
                  </li>
                );
              })}
            </ol>
          )}

          <form className="form-stack auth-form" onSubmit={handleSubmit} noValidate>
            {isSignup && signupStep === 1 && (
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
                    <span aria-hidden="true">raangico/u/</span>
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
                      3–20 lowercase letters, numbers, dots or underscores. This becomes your public profile
                      link and cannot be changed later.
                    </p>
                  )}
                </div>
              </>
            )}

            {showCredentials && (
              <>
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
                      {showPassword ? (
                        <EyeSlash size={19} aria-hidden="true" />
                      ) : (
                        <Eye size={19} aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="field-error" id={`${baseId}-password-error`} role="alert">
                      <WarningCircle size={15} weight="fill" aria-hidden="true" />
                      {errors.password}
                    </p>
                  )}
                </div>
              </>
            )}

            {isSignup && signupStep === 3 && (
              <dl className="signup-review">
                <div>
                  <dt>Display name</dt>
                  <dd>{name.trim()}</dd>
                </div>
                <div>
                  <dt>Username</dt>
                  <dd>@{username.trim().toLowerCase()}</dd>
                </div>
                <div>
                  <dt>Email</dt>
                  <dd>{email.trim()}</dd>
                </div>
              </dl>
            )}

            {general && (
              <p className="form-error" role="alert">
                <WarningCircle size={17} weight="fill" aria-hidden="true" />
                {general}
              </p>
            )}

            <div className="auth-actions">
              {isSignup && signupStep > 1 && (
                <button
                  type="button"
                  className="btn btn-ghost btn-lg auth-back"
                  onClick={goBackStep}
                  disabled={submitting}
                >
                  Back
                </button>
              )}
              <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
                {submitLabel}
                {!submitting && (
                  <span className="btn-chip" aria-hidden="true">
                    <ArrowUpRight size={16} weight="bold" />
                  </span>
                )}
              </button>
            </div>
          </form>
            </>
          )}

          <p className="auth-fineprint">
            {merged
              ? 'Your email stays private. Everything you add is public, credited to your username, and free for anyone to use.'
              : isSignup
                ? 'Your email stays private. Colors and palettes you share are public, credited to your username, and free for anyone to use.'
                : 'Everything you add is public and credited to your username. Your email stays private.'}
          </p>
        </div>
      </div>
    </div>
  );
}
