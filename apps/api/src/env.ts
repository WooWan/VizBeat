import type { Database } from './db/client';

export type AppEnv = {
  Bindings: {
    HYPERDRIVE: Hyperdrive;
    API_SERVER_URL: string;
    IP_ADDRESS_DEFAULT: string;
    IP_ADDRESS_SALT: string;
  };
  Variables: {
    db: Database;
  };
};

const REQUIRED_VARS = ['API_SERVER_URL', 'IP_ADDRESS_DEFAULT', 'IP_ADDRESS_SALT'] as const;

export function missingVars(env: AppEnv['Bindings']) {
  return REQUIRED_VARS.filter((key) => !env[key]);
}
