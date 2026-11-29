import { Hono } from 'hono';
import type { AppEnv } from '../env';

const CACHE_TTL_SECONDS = 60 * 60 * 24;
const MAX_LIMIT = 50;

export const youtubeRoute = new Hono<AppEnv>().get('/search', async (c) => {
  const query = c.req.query('query')?.trim();
  const limit = Number(c.req.query('limit') ?? 20);
  if (!query || !Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
    return c.json({ message: 'Invalid query' }, 400);
  }

  const cacheKey = new Request(new URL(`/api/youtube/search?query=${encodeURIComponent(query)}&limit=${limit}`, c.req.url));
  const cache = caches.default;
  const cached = await cache.match(cacheKey);
  if (cached) return cached;

  const upstream = new URL('/youtube-search', c.env.API_SERVER_URL);
  upstream.searchParams.set('query', query);
  upstream.searchParams.set('limit', String(limit));
  const response = await fetch(upstream);
  if (!response.ok) return c.json({ message: 'Search failed' }, response.status === 429 ? 429 : 502);

  const result = new Response(response.body, {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': `public, max-age=${CACHE_TTL_SECONDS}`
    }
  });
  c.executionCtx.waitUntil(cache.put(cacheKey, result.clone()));
  return result;
});
