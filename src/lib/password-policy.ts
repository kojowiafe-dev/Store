export const PASSWORD_MIN_LENGTH = 8;

export interface PasswordRuleCheck {
  id: 'length' | 'lower' | 'upper' | 'digit' | 'symbol';
  label: string;
  met: boolean;
}

/**
 * Evaluates the recommended strong password rules (aligned with Supabase Auth's
 * recommended password policy: 8+ chars, lowercase, uppercase, number, symbol).
 */
export function getPasswordChecks(password: string): PasswordRuleCheck[] {
  return [
    { id: 'length', label: `${PASSWORD_MIN_LENGTH}+ characters`, met: password.length >= PASSWORD_MIN_LENGTH },
    { id: 'lower', label: 'Lowercase letter', met: /[a-z]/.test(password) },
    { id: 'upper', label: 'Uppercase letter', met: /[A-Z]/.test(password) },
    { id: 'digit', label: 'Number', met: /\d/.test(password) },
    { id: 'symbol', label: 'Symbol (!@#$...)', met: /[^A-Za-z0-9]/.test(password) },
  ];
}

export function validateStrongPassword(
  password: string
): { valid: true } | { valid: false; error: string } {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return {
      valid: false,
      error: `Password must be at least ${PASSWORD_MIN_LENGTH} characters long.`,
    };
  }
  if (!/[a-z]/.test(password)) {
    return {
      valid: false,
      error: 'Password must include at least one lowercase letter.',
    };
  }
  if (!/[A-Z]/.test(password)) {
    return {
      valid: false,
      error: 'Password must include at least one uppercase letter.',
    };
  }
  if (!/\d/.test(password)) {
    return {
      valid: false,
      error: 'Password must include at least one number.',
    };
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return {
      valid: false,
      error: 'Password must include at least one symbol (e.g. !, @, #, $).',
    };
  }
  return { valid: true };
}
