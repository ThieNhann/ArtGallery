import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { apiErrorMessage } from '../lib/problem';
import type { AuthSession, LoginInput, RegisterInput } from '../types/auth';

type AuthFormProps =
  | { mode: 'login'; submit: (input: LoginInput) => Promise<AuthSession> }
  | { mode: 'register'; submit: (input: RegisterInput) => Promise<AuthSession> };

const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,128}$/;

export function AuthForm({ mode, submit }: AuthFormProps) {
  const navigate = useNavigate();
  const { signIn } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const isRegister = mode === 'register';
  const title = isRegister ? 'Open an account' : 'Return to your account';

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    setPending(true);
    setError(null);
    try {
      let session: AuthSession;
      if (mode === 'register') {
        session = await submit({ fullName: fullName.trim(), email: email.trim(), password });
      } else {
        session = await submit({ email: email.trim(), password });
      }
      signIn(session);
      navigate('/', { replace: true });
    } catch (caught) {
      setError(apiErrorMessage(caught, 'The account could not be opened.'));
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="auth-page" aria-labelledby="auth-title">
      <div className="auth-page__intro">
        <h1 id="auth-title">{title}</h1>
        <p>
          {isRegister
            ? 'Create a customer account for future purchases.'
            : 'Sign in with the email used for your account.'}
        </p>
      </div>

      <form className="auth-form" onSubmit={handleSubmit} noValidate={false} aria-busy={pending}>
        {isRegister && (
          <label>
            <span>Full name</span>
            <input
              name="fullName"
              type="text"
              autoComplete="name"
              required
              maxLength={200}
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
            />
          </label>
        )}

        <label>
          <span>Email</span>
          <input
            name="email"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            required
            maxLength={254}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>

        <label>
          <span>Password</span>
          <input
            name="password"
            type="password"
            autoComplete={isRegister ? 'new-password' : 'current-password'}
            required
            minLength={8}
            maxLength={128}
            pattern={isRegister ? passwordPattern.source : undefined}
            title={isRegister ? 'Use 8–128 characters with upper and lower case, a number, and a symbol.' : undefined}
            aria-describedby={isRegister ? 'auth-password-hint' : undefined}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          {isRegister && (
            <span className="auth-form__hint" id="auth-password-hint">
              Use 8–128 characters with upper and lower case, a number, and a symbol.
            </span>
          )}
        </label>

        {error && <p className="auth-form__error" role="alert">{error}</p>}

        <div className="auth-form__actions">
          <button className="auth-form__submit" type="submit" disabled={pending}>
            {pending
              ? isRegister
                ? 'Creating account…'
                : 'Signing in…'
              : isRegister
                ? 'Create account'
                : 'Sign in'}
          </button>
          <p className="auth-form__switch">
            {isRegister ? 'Already have an account?' : 'New to Art Gallery?'}{' '}
            <Link to={isRegister ? '/login' : '/register'}>
              {isRegister ? 'Sign in' : 'Create an account'}
            </Link>
          </p>
        </div>
      </form>
    </section>
  );
}
