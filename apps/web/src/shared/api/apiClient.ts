import ky from 'ky';

export const apiClient = ky.create({
  baseUrl: globalThis.location?.origin,
  prefix: '/api',
  retry: 0,
  headers: {
    Accept: 'application/json'
  }
});
