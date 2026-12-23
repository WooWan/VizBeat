import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { playwright } from '@vitest/browser-playwright';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

const BROWSER_TESTS = 'src/**/*.browser.test.tsx';

// public/에 두면 운영 빌드에 포함되므로 테스트 서버에서만 제공한다.
function serveMswWorker(): Plugin {
  return {
    name: 'serve-msw-worker',
    configureServer(server) {
      server.middlewares.use('/mockServiceWorker.js', async (_req, res) => {
        const worker = await readFile(fileURLToPath(import.meta.resolve('msw/mockServiceWorker.js')));
        res.setHeader('Content-Type', 'text/javascript');
        res.end(worker);
      });
    }
  };
}

export default defineConfig({
  plugins: [react()],
  resolve: {
    tsconfigPaths: true
  },
  test: {
    globals: true,
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          environment: 'jsdom',
          include: ['src/**/*.test.{ts,tsx}'],
          exclude: [BROWSER_TESTS],
          setupFiles: ['./vitest.setup.ts']
        }
      },
      {
        extends: true,
        plugins: [tailwindcss(), serveMswWorker()],
        test: {
          name: 'browser',
          include: [BROWSER_TESTS],
          testTimeout: 30_000,
          expect: { poll: { timeout: 10_000 } },
          browser: {
            enabled: true,
            headless: true,
            screenshotFailures: false,
            viewport: { width: 1440, height: 900 },
            provider: playwright({
              launchOptions: { args: ['--mute-audio', '--enable-unsafe-swiftshader'] }
            }),
            instances: [{ browser: 'chromium' }]
          }
        }
      }
    ]
  }
});
