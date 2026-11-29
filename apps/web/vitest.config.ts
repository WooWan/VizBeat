import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  resolve: {
    tsconfigPaths: true
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
    env: {
      NEXT_PUBLIC_API_URL: 'http://localhost:3000/api',
      NEXT_PUBLIC_REDIS_URL: 'https://redis.test',
      NEXT_PUBLIC_REDIS_TOKEN: 'test-token',
      NEXT_PUBLIC_IP_ADDRESS_DEFAULT: '127.0.0.1',
      NEXT_PUBLIC_IP_ADDRESS_SALT: 'test-salt'
    }
  }
});
