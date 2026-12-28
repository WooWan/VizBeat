import { createToneUrl } from '@/__test__/browserMedia';
import type { Music } from 'api/contract';
import { faker } from '@faker-js/faker';

let sharedTrackUrl: string | undefined;
const getTrackUrl = () => (sharedTrackUrl ??= createToneUrl(60));

export function generateMockMusic(props: Partial<Music> = {}): Music {
  return {
    id: faker.string.uuid(),
    title: faker.music.songName(),
    artist: faker.person.firstName(),
    albumCover: '/images/vinyl_record.png',
    musicUrl: props.musicUrl ?? createToneUrl(60),
    bassUrl: props.bassUrl ?? getTrackUrl(),
    guitarUrl: props.guitarUrl ?? getTrackUrl(),
    drumUrl: props.drumUrl ?? getTrackUrl(),
    pianoUrl: props.pianoUrl ?? getTrackUrl(),
    vocalUrl: props.vocalUrl ?? getTrackUrl(),
    otherUrl: props.otherUrl ?? getTrackUrl(),
    userId: faker.string.uuid(),
    createdAt: faker.date.past().toISOString(),
    ...props
  };
}
