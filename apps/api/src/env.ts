import type { Database } from './db/client';

export type AppEnv = {
  Bindings: {
    DB: D1Database;
    API_SERVER_URL: string;
    IP_ADDRESS_SALT?: string;
  };
  Variables: {
    db: Database;
  };
};

type VarName = 'API_SERVER_URL' | 'IP_ADDRESS_SALT';

export function missingVars(env: AppEnv['Bindings'], names: readonly VarName[]) {
  return names.filter((name) => !env[name]);
}
