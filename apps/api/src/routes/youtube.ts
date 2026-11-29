import { Hono } from 'hono';
import type { AppEnv } from '../env';

const CACHE_TTL_SECONDS = 60 * 60 * 24;
const MAX_LIMIT = 50;
const UPSTREAM_TIMEOUT_MS = 10_000;

export const youtubeRoute = new Hono<AppEnv>().get('/search', async (c) => {
  const query = c.req.query('query')?.trim();
  const limit = Number(c.req.query('limit') ?? 20);
  if (!query || !Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
    return c.json({ message: 'Invalid query' }, 400);
  }

  const cacheKey = new Request(
    new URL(`/api/youtube/search?query=${encodeURIComponent(query)}&limit=${limit}`, c.req.url)
  );
  const cache = caches.default;
  const cached = await cache.match(cacheKey);
  if (cached) return cached;

  const upstream = new URL('/youtube-search', c.env.API_SERVER_URL);
  upstream.searchParams.set('query', query);
  upstream.searchParams.set('limit', String(limit));

  let results: unknown;
  try {
    const response = await fetch(upstream, { signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS) });
    if (!response.ok) {
      await response.body?.cancel();
      return c.json({ message: 'Search failed' }, response.status === 429 ? 429 : 502);
    }
    results = await response.json();
  } catch (error) {
    console.error('YouTube search upstream failed', error);
    return c.json({ message: 'Search failed' }, 502);
  }
  // 정상 형식의 결과만 캐시해, upstream이 200으로 내려준 에러 페이지가 하루 동안 남지 않게 한다.
  if (!Array.isArray(results)) return c.json({ message: 'Search failed' }, 502);

  const result = c.json(results, 200, { 'Cache-Control': `public, max-age=${CACHE_TTL_SECONDS}` });
  c.executionCtx.waitUntil(cache.put(cacheKey, result.clone()));
  return result;
});
