import { afterAll, afterEach, beforeAll, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { installMockMedia, resetMockMedia } from './src/__test__/mockMedia';
import { server } from './src/mocks/server';

installMockMedia();

class ObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
vi.stubGlobal('IntersectionObserver', ObserverStub);
vi.stubGlobal('ResizeObserver', ObserverStub);

beforeAll(() => server.listen());
afterEach(() => {
  cleanup();
  resetMockMedia();
  server.resetHandlers();
});
afterAll(() => server.close());
