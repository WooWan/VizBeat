type Tags = { title: string; artist: string; cover: Uint8Array<ArrayBuffer> };

const encoder = new TextEncoder();
const LATIN1 = 0;
const FRONT_COVER = 3;

function createFrame(id: string, body: BlobPart[]) {
  const size = new DataView(new ArrayBuffer(4));
  size.setUint32(0, new Blob(body).size);
  return new Blob([encoder.encode(id), size, new Uint8Array(2), ...body]);
}

export function createTaggedMp3({ title, artist, cover }: Tags) {
  const frames = new Blob([
    createFrame('TIT2', [new Uint8Array([LATIN1]), title]),
    createFrame('TPE1', [new Uint8Array([LATIN1]), artist]),
    createFrame('APIC', [new Uint8Array([LATIN1]), 'image/png\0', new Uint8Array([FRONT_COVER, 0]), cover])
  ]);
  // ID3v2 태그 크기는 바이트마다 하위 7비트만 쓴다.
  const size = [21, 14, 7, 0].map((shift) => (frames.size >> shift) & 0x7f);

  return new File(['ID3', new Uint8Array([3, 0, 0, ...size]), frames], 'song.mp3', { type: 'audio/mpeg' });
}
