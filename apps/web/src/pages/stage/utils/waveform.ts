export function normalizeSample(sample: number) {
  return (sample - 128) / 128;
}

export function calculateRms(waveform: Uint8Array) {
  if (waveform.length === 0) return 0;

  let sumOfSquares = 0;
  for (let i = 0; i < waveform.length; i++) {
    const amplitude = normalizeSample(waveform[i]);
    sumOfSquares += amplitude * amplitude;
  }

  return Math.sqrt(sumOfSquares / waveform.length);
}
