import '@/styles/globals.css';
import { worker } from '@/__test__/worker';

beforeAll(() => worker.start({ quiet: true }));
afterEach(() => worker.resetHandlers());
afterAll(() => worker.stop());
