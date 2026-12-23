const playing = new Set<HTMLMediaElement>();

export function installMockMedia() {
  Object.defineProperties(HTMLMediaElement.prototype, {
    paused: {
      configurable: true,
      get(this: HTMLMediaElement) {
        return !playing.has(this);
      }
    },
    load: { configurable: true, writable: true, value: () => {} },
    play: {
      configurable: true,
      writable: true,
      async value(this: HTMLMediaElement) {
        playing.add(this);
      }
    },
    pause: {
      configurable: true,
      writable: true,
      value(this: HTMLMediaElement) {
        playing.delete(this);
      }
    }
  });
}

export const resetMockMedia = () => playing.clear();

export const playingSources = () => [...playing].map((media) => media.src);
