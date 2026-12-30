import MusicIcon from '@/pages/home/icons/MusicIcon';
import PlayIcon from '@/pages/home/icons/PlayIcon';

export type ExploreCardId = (typeof exploreWorlds)[number]['id'];

export const exploreWorlds = [
  {
    id: 'instrument-2',
    imgUrl: '/images/guitar.webp',
    title: 'Electric Guitar'
  },
  {
    id: 'instrument-3',
    imgUrl: '/images/drum.webp',
    title: 'Drum'
  },
  {
    id: 'instrument-4',
    imgUrl: '/images/piano.webp',
    title: 'Piano'
  },
  {
    id: 'instrument-5',
    imgUrl: '/images/bass_guitar.webp',
    title: 'Bass Guitar'
  }
] as const;

export const startingFeatures = [
  'Upload your music that you want to split',
  'Choose the instrument you want to visualize',
  'Customize 3d your stage and your instrument'
];

export const newFeatures = [
  {
    Icon: MusicIcon,
    title: 'Music splitter',
    subtitle: 'Split instruments from music using AI algorithm'
  },
  {
    Icon: PlayIcon,
    title: 'Music Visualizer',
    subtitle: 'Visualize music with 3D animation'
  }
];
