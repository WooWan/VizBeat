import { drizzle } from 'drizzle-orm/node-postgres';
import { Client } from 'pg';
import * as schema from './schema';

export async function connect(connectionString: string) {
  const client = new Client({ connectionString });
  await client.connect();
  return {
    db: drizzle({ client, schema }),
    close: () => client.end()
  };
}

export type Database = Awaited<ReturnType<typeof connect>>['db'];
