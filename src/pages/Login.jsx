import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ApiError } from '../lib/api';

const REMEMBER_KEY = 'uservault_remember_email';
const DEMO_EMAIL = 'user@example.com';
const DEMO_PASSWORD = 'demo1234';

const schema = z.object({
  email: z.string().min(1, 'Email is required.').email('Enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
});

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { toast } = useToast();

  const rememberedEmail =
    typeof localStorage !== 'undefined' ? localStorage.getItem(REMEMBER_KEY) : null;

  const [showPw, setShowPw] = useState(false);
  const [remember, setRemember] = useState(Boolean(rememberedEmail));
  const [authError, setAuthError] = useState('');

  const {
    register,
    handleSubmit,
    setValue,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: rememberedEmail || '', password: '' },
  });

  async function onSubmit({ email, password }) {
    setAuthError('');
    try {
      await login(email, password);
      if (remember) localStorage.setItem(REMEMBER_KEY, email.trim());
      else localStorage.removeItem(REMEMBER_KEY);
      toast('Welcome back');
      navigate('/', { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setAuthError('Incorrect email or password. Try the demo credentials below.');
      } else {
        setAuthError(
          err instanceof ApiError ? err.message : 'Something went wrong. Please try again.'
        );
      }
    }
  }

  function fillDemo() {
    setValue('email', DEMO_EMAIL);
    setValue('password', DEMO_PASSWORD);
    clearErrors();
    setAuthError('');
  }

  return (
    <div className="uv-login" data-screen="login">
      {/* Brand panel */}
      <div className="uv-brand">
        <div className="uv-brand-logo">
          <div className="uv-brand-mark">U</div>
          <div className="uv-brand-name">UserVault</div>
        </div>
        <div>
          <div className="uv-brand-eyebrow">Team console · Demo</div>
          <div className="uv-brand-headline">Your team, in good order.</div>
          <div className="uv-brand-sub">
            Sign in to manage members, roles and access — create, edit and remove users from one
            place.
          </div>
        </div>
        <div className="uv-brand-foot">© 2026 UserVault — demo build, no real data</div>
      </div>

      {/* Form column */}
      <div className="uv-login-form-col">
        <div className="uv-login-card">
          <div className="uv-login-title">Sign in</div>
          <div className="uv-login-subtitle">
            Welcome back. Enter your credentials to continue.
          </div>

          {authError && <div className="uv-auth-error">{authError}</div>}

          <form className="uv-form" onSubmit={handleSubmit(onSubmit)} noValidate>
            <div>
              <label className="uv-label" htmlFor="login-email">
                Email
              </label>
              <input
                id="login-email"
                type="text"
                placeholder="you@company.com"
                className={`uv-input${errors.email ? ' uv-input--error' : ''}`}
                {...register('email', { onChange: () => setAuthError('') })}
              />
              {errors.email && <div className="uv-field-error">{errors.email.message}</div>}
            </div>

            <div>
              <label className="uv-label" htmlFor="login-pw">
                Password
              </label>
              <div className="uv-pw-wrap">
                <input
                  id="login-pw"
                  type={showPw ? 'text' : 'password'}
                  placeholder="At least 8 characters"
                  className={`uv-input uv-input--pw${errors.password ? ' uv-input--error' : ''}`}
                  {...register('password', { onChange: () => setAuthError('') })}
                />
                <button
                  type="button"
                  className="uv-pw-toggle"
                  onClick={() => setShowPw((v) => !v)}
                >
                  {showPw ? 'Hide' : 'Show'}
                </button>
              </div>
              {errors.password && <div className="uv-field-error">{errors.password.message}</div>}
            </div>

            <div className="uv-login-row">
              <label className="uv-remember">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                />
                Remember me
              </label>
              <button
                type="button"
                className="uv-link-btn"
                onClick={() => toast('This is a demo — use the demo credentials')}
              >
                Forgot password?
              </button>
            </div>

            <button type="submit" className="uv-btn-primary" disabled={isSubmitting}>
              {isSubmitting ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <div className="uv-demo">
            <div className="uv-demo-text">
              demo: {DEMO_EMAIL}
              <br />
              pass: {DEMO_PASSWORD}
            </div>
            <button type="button" className="uv-demo-btn" onClick={fillDemo}>
              Autofill
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
