import { z } from 'zod';

export const MIN_PASSWORD_LENGTH = 8;

export const registerSchema = z.object({
  name: z
    .string({ error: 'Name is required' })
    .trim()
    .min(1, { error: 'Name is required' }),
  email: z
    .string({ error: 'Email is required' })
    .trim()
    .toLowerCase()
    .pipe(z.email({ error: 'Email must be a valid email address' })),
  password: z
    .string({ error: 'Password is required' })
    .min(MIN_PASSWORD_LENGTH, {
      error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters`,
    }),
});

export type RegisterInput = z.infer<typeof registerSchema>;
