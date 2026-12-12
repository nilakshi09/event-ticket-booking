import { z } from 'zod';

export const MIN_PASSWORD_LENGTH = 8;

/**
 * Emails are trimmed and lowercased before validation, so "  Nilakshi@Example.COM "
 * and "nilakshi@example.com" always refer to the same account.
 */
const emailField = z
  .string({ error: 'Email is required' })
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: 'Email must be a valid email address' }));

export const registerSchema = z.object({
  name: z
    .string({ error: 'Name is required' })
    .trim()
    .min(1, { error: 'Name is required' }),
  email: emailField,
  password: z
    .string({ error: 'Password is required' })
    .min(MIN_PASSWORD_LENGTH, {
      error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters`,
    }),
});

export const loginSchema = z.object({
  email: emailField,
  // No length rule here: that belongs to sign-up. Login only needs a password to check.
  password: z.string({ error: 'Password is required' }).min(1, { error: 'Password is required' }),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
