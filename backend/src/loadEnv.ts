import { config as loadEnv } from 'dotenv';

/**
 * Loads .env. Imported first by server.ts: imports run before the rest of a module's code,
 * so calling dotenv inside server.ts would happen after config/env.ts had already read
 * process.env.
 */
loadEnv({ quiet: true });
