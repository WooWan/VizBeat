import type { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';

export async function mergeAudios(blobs: Blob[], onProgress: (progress: number) => void) {
  const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.2/dist/umd';
  const { FFmpeg } = await import('@ffmpeg/ffmpeg');
  const ffmpeg = new FFmpeg();

  ffmpeg.on('progress', ({ progress }) => {
    onProgress(progress * 100);
  });

  await ffmpeg.load({
    coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
    wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm')
  });

  const inputFiles = await writeAudioFiles(blobs, ffmpeg);
  await mergeToSingleM4a(ffmpeg, inputFiles);
  return await ffmpeg.readFile('output.m4a');
}

async function mergeToSingleM4a(ffmpeg: FFmpeg, inputFiles: string[]) {
  const inputArgs = inputFiles.map((file) => ['-i', file]);
  const filterComplex = inputArgs.map((_, index) => `[${index}:a]`).join('') + `amix=inputs=${inputFiles.length}[aout]`;
  await ffmpeg.exec([
    ...inputArgs.flat(),
    '-filter_complex',
    filterComplex,
    '-c:a',
    'aac',
    '-ac',
    '2',
    '-ar',
    '44100',
    '-b:a',
    '128k',
    '-movflags',
    '+faststart',
    '-map',
    '[aout]',
    'output.m4a'
  ]);
}

async function writeAudioFiles(blobs: Blob[], ffmpeg: FFmpeg) {
  const inputFiles = blobs.map((_, index) => `input${index}.m4a`);
  await Promise.all(
    blobs.map((blob, index) => fetchFile(blob).then((file) => ffmpeg.writeFile(inputFiles[index], file)))
  );
  return inputFiles;
}
