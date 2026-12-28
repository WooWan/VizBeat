const SAMPLE_RATE = 8000;

export function createToneUrl(seconds: number) {
  const samples = SAMPLE_RATE * seconds;
  const view = new DataView(new ArrayBuffer(44 + samples * 2));
  const writeText = (offset: number, text: string) =>
    [...text].forEach((char, index) => view.setUint8(offset + index, char.charCodeAt(0)));

  writeText(0, 'RIFF');
  view.setUint32(4, 36 + samples * 2, true);
  writeText(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeText(36, 'data');
  view.setUint32(40, samples * 2, true);
  for (let index = 0; index < samples; index++) {
    view.setInt16(44 + index * 2, Math.sin(index / 5) * 3000, true);
  }

  return URL.createObjectURL(new Blob([view.buffer], { type: 'audio/wav' }));
}

const played = new Set<HTMLMediaElement>();
let installed = false;

// 스테이지 트랙은 DOM에 붙지 않아 play 호출로만 찾을 수 있다.
export function installMediaTracker() {
  if (installed) return;
  installed = true;
  const originalPlay = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    played.add(this);
    return originalPlay.call(this);
  };
}

export const resetTrackedMedia = () => {
  played.clear();
};

export const playingAudios = () => [...played].filter((audio) => !audio.paused && audio.currentTime > 0);

export const playingSources = () => playingAudios().map((audio) => audio.src);
