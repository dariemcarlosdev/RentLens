import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema';

// Lazy: `next build` must not require DATABASE_URL; only requests that touch the DB do.
let client: ReturnType<typeof createClient> | undefined;

function createClient() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not set');
  return drizzle(neon(url), { schema });
}

export function getDb() {
  client ??= createClient();
  return client;
}
