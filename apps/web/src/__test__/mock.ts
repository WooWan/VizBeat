import { createToneUrl } from '@/__test__/browserMedia';
import type { MusicListItem } from 'api/contract';
import { faker } from '@faker-js/faker';

const trackUrl = createToneUrl(60);

export function generateMockMusic(props: Partial<MusicListItem> = {}): MusicListItem {
  return {
    id: faker.string.uuid(),
    title: faker.music.songName(),
    artist: faker.person.firstName(),
    albumCover: '/images/vinyl_record.png',
    musicUrl: createToneUrl(60),
    bassUrl: trackUrl,
    guitarUrl: trackUrl,
    drumUrl: trackUrl,
    pianoUrl: trackUrl,
    vocalUrl: trackUrl,
    otherUrl: trackUrl,
    userId: faker.string.uuid(),
    createdAt: faker.date.past().toISOString(),
    isOwner: false,
    ...props
  };
}
