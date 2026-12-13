/**
 * Central place for configuration read from environment variables.
 * Failing fast here gives a clear message instead of a confusing error later.
 */
function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

/** "a, b" -> ["a", "b"]; empty or missing -> [] */
function list(value: string | undefined): string[] {
  return (value ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export const env = {
  jwtSecret: required('JWT_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '1d',
  /** Browser origins allowed to call the API, e.g. the deployed frontend. Empty = none. */
  corsOrigins: list(process.env.CORS_ORIGIN),
} as const;
