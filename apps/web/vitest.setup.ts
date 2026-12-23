import { afterAll, afterEach, beforeAll } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { installMockMedia, resetMockMedia } from './src/__test__/mockMedia';
import { server } from './src/mocks/server';

installMockMedia();

beforeAll(() => server.listen());
afterEach(() => {
  cleanup();
  resetMockMedia();
  server.resetHandlers();
});
afterAll(() => server.close());
