import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 10;

/**
 * A valid bcrypt hash that matches no real account. Comparing against it when an
 * email is unknown makes failed logins take the same time whether or not the
 * email exists, so response timing can't reveal which emails are registered.
 */
const DUMMY_HASH = '$2b$10$3RwlGEqjjWHQV1TClx3fq.5l3Z8XjcsYPOEF94Q6TODTenieqh4JC';

export function hashPassword(plainPassword: string): Promise<string> {
  return bcrypt.hash(plainPassword, SALT_ROUNDS);
}

export function verifyPassword(plainPassword: string, hash: string | null): Promise<boolean> {
  return bcrypt.compare(plainPassword, hash ?? DUMMY_HASH);
}
