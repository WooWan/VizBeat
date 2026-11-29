import type { Database } from './db/client';

export type AppEnv = {
  Bindings: {
    HYPERDRIVE: Hyperdrive;
    ASSETS: Fetcher;
    API_SERVER_URL: string;
    IP_ADDRESS_DEFAULT: string;
    IP_ADDRESS_SALT: string;
  };
  Variables: {
    db: Database;
  };
};
