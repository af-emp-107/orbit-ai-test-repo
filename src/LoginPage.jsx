import { useState } from 'react';
import { submitLogin, nextErrorState } from './loginValidation.js';

/**
 * Login page for the dashboard (KAN-78).
 * - Email and password inputs, Sign in button, keyboard-submittable via Enter.
 * - Shows an error when email or password is empty; the error is announced to
 *   assistive technology (role="alert" / aria-live + aria-describedby on fields).
 * - Never calls the auth endpoint when validation fails.
 */
export default function LoginPage({ auth }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState({ error: null, field: null });

  function handleEmailChange(value) {
    setEmail(value);
    setError((prev) => nextErrorState(prev, { email: value, password }));
  }

  function handlePasswordChange(value) {
    setPassword(value);
    setError((prev) => nextErrorState(prev, { email, password: value }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    setError((prev) => {
      const result = submitLogin({ email, password }, auth);
      return result.valid ? { error: null, field: null } : result;
    });
  }

  const emailInvalid = error.field === 'email' || error.field === 'both';
  const passwordInvalid = error.field === 'password' || error.field === 'both';

  return (
    <form className="login-page" onSubmit={handleSubmit} noValidate>
      <h1>Sign in</h1>
      {error.error ? (
        <p id="login-error" className="login-error" role="alert" aria-live="assertive">
          {error.error}
        </p>
      ) : null}

      <label htmlFor="login-email">Email</label>
      <input
        id="login-email"
        name="email"
        type="email"
        value={email}
        onChange={(e) => handleEmailChange(e.target.value)}
        aria-invalid={emailInvalid || undefined}
        aria-describedby={error.error ? 'login-error' : undefined}
        autoComplete="email"
      />

      <label htmlFor="login-password">Password</label>
      <input
        id="login-password"
        name="password"
        type="password"
        value={password}
        onChange={(e) => handlePasswordChange(e.target.value)}
        aria-invalid={passwordInvalid || undefined}
        aria-describedby={error.error ? 'login-error' : undefined}
        autoComplete="current-password"
      />

      <button type="submit">Sign in</button>
    </form>
  );
}
