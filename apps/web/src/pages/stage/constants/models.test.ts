describe('prefetchStageModels', () => {
  beforeEach(() => {
    vi.resetModules();
    document.head.innerHTML = '';
  });

  it('모든 스테이지 모델 URL에 대해 fetch preload 링크를 head에 추가한다.', async () => {
    const { MODEL_URLS, prefetchStageModels } = await import('./models');

    prefetchStageModels();

    const links = Array.from(document.head.querySelectorAll('link[rel="preload"]'));
    expect(links).toHaveLength(MODEL_URLS.length);
    expect(links.map((link) => link.getAttribute('href'))).toEqual(MODEL_URLS);
    for (const link of links) {
      expect(link.getAttribute('as')).toBe('fetch');
      expect(link.getAttribute('crossorigin')).toBe('anonymous');
    }
  });

  it('여러 번 호출해도 preload 링크를 중복 삽입하지 않는다.', async () => {
    const { MODEL_URLS, prefetchStageModels } = await import('./models');

    prefetchStageModels();
    prefetchStageModels();

    const links = document.head.querySelectorAll('link[rel="preload"]');
    expect(links).toHaveLength(MODEL_URLS.length);
  });

  it('head에 이미 동일한 preload 링크가 있으면 중복 생성하지 않는다.', async () => {
    const { MODEL_URLS, prefetchStageModels } = await import('./models');

    const existing = document.createElement('link');
    existing.rel = 'preload';
    existing.setAttribute('as', 'fetch');
    existing.href = MODEL_URLS[0];
    existing.crossOrigin = 'anonymous';
    document.head.appendChild(existing);

    prefetchStageModels();

    const links = document.head.querySelectorAll('link[rel="preload"]');
    expect(links).toHaveLength(MODEL_URLS.length);
  });
});
