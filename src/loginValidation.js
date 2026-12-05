/**
 * Pure login-form logic shared by the React login page (src/LoginPage.jsx).
 * Kept dependency-free so it can be exercised directly by node --test.
 */

/**
 * Validate a login attempt.
 * @param {{email: string, password: string}} values
 * @returns {{valid: boolean, error: string|null, field: 'email'|'password'|'both'|null}}
 */
export function validateLogin(values) {
  const email = typeof values.email === 'string' ? values.email.trim() : '';
  const password = typeof values.password === 'string' ? values.password : '';

  if (!email && !password) {
    return { valid: false, error: 'Email and password are required.', field: 'both' };
  }
  if (!email) {
    return { valid: false, error: 'Email is required.', field: 'email' };
  }
  if (!password) {
    return { valid: false, error: 'Password is required.', field: 'password' };
  }
  return { valid: true, error: null, field: null };
}

/**
 * Decide whether a previously shown error should be cleared now that a field
 * has been updated. The error is cleared once the empty field it names is filled.
 * @param {{error: string|null, field: 'email'|'password'|'both'|null}} previous
 * @param {{email: string, password: string}} values
 */
export function nextErrorState(previous, values) {
  if (!previous.error) return previous;
  const email = typeof values.email === 'string' ? values.email.trim() : '';
  const password = typeof values.password === 'string' ? values.password : '';

  if (previous.field === 'email' && email) return { error: null, field: null };
  if (previous.field === 'password' && password) return { error: null, field: null };
  if (previous.field === 'both' && email && password) return { error: null, field: null };
  return previous;
}

/**
 * Handle a form submission. The auth endpoint (signIn) is never called when
 * validation fails.
 * @param {{email: string, password: string}} values
 * @param {{signIn?: (values: {email: string, password: string}) => void}} auth
 */
export function submitLogin(values, { signIn } = {}) {
  const result = validateLogin(values);
  if (!result.valid) {
    return { ...result, authCalled: false };
  }
  if (signIn) signIn({ email: values.email.trim(), password: values.password });
  return { ...result, authCalled: true };
}
