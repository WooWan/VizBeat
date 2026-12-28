import '@/styles/globals.css';
import { installMediaTracker, resetTrackedMedia } from '@/__test__/browserMedia';
import { worker } from '@/__test__/worker';

installMediaTracker();

beforeAll(() =>
  worker.start({
    quiet: true,
    onUnhandledFrame({ frame, defaults }) {
      const data = frame.data as { request?: Request } | undefined;
      if (!data?.request || new URL(data.request.url).pathname.startsWith('/api/')) {
        defaults.warn();
      }
    }
  })
);
beforeEach(() => resetTrackedMedia());
afterEach(() => worker.resetHandlers());
afterAll(() => worker.stop());
