import { INSTRUMENT_URLS } from './models';
import { AudioTrack, AudioType, InstrumentData } from '@/types/instrument';
import { Vector3 } from 'three';
const RADIAN = Math.PI / 180;

export const instruments: InstrumentData[] = [
  {
    type: 'vocal',
    position: [0, -11, 30],
    rotation: [0, RADIAN * 90, 0],
    scale: [35, 35, 35],
    url: INSTRUMENT_URLS.vocal,
    spotLightTarget: new Vector3(0, 0, 300),
    spotLightPosition: new Vector3(0, 60, 30),
    spotLightAngle: 0.25,
    analyzer: { centerPos: [0, -37, 30], radius: 8 }
  },
  {
    type: 'drum',
    position: [53, -2, -12],
    rotation: [0, RADIAN * 0, 0],
    scale: [0.015, 0.015, 0.015],
    url: INSTRUMENT_URLS.drum,
    spotLightTarget: new Vector3(320, 0, -100),
    spotLightPosition: new Vector3(32, 60, 10),
    spotLightAngle: 0.32,
    analyzer: { centerPos: [32.5, -37, -16.5], radius: 18 }
  },
  {
    type: 'guitar',
    position: [60, -5, 14],
    rotation: [0, RADIAN * 0, 0],
    scale: [24, 24, 24],
    url: INSTRUMENT_URLS.guitar,
    spotLightTarget: new Vector3(750, 0, 100),
    spotLightPosition: new Vector3(75, 60, 10),
    spotLightAngle: 0.22,
    analyzer: { centerPos: [75, -37, 10], radius: 8 }
  },
  {
    type: 'bass',
    position: [-75, -11, 9.5],
    rotation: [RADIAN * 90, RADIAN * 0, RADIAN * 90],
    scale: [25, 25, 25],
    url: INSTRUMENT_URLS.bass,
    spotLightTarget: new Vector3(-750, 0, 100),
    spotLightPosition: new Vector3(-75, 60, 10),
    spotLightAngle: 0.22,
    analyzer: { centerPos: [-75, -37, 10], radius: 0 }
  },
  {
    type: 'piano',
    position: [-32.5, 0, -16],
    rotation: [0, RADIAN * 0, 0],
    scale: [15, 15, 15],
    url: INSTRUMENT_URLS.piano,
    spotLightTarget: new Vector3(-320, 0, -100),
    spotLightPosition: new Vector3(-32, 60, 10),
    spotLightAngle: 0.32,
    analyzer: { centerPos: [-32.5, -37, -16.5], radius: 18 }
  }
];

export const audioTracks: AudioTrack[] = instruments
  .map((instrument) => ({
    type: instrument.type as AudioType
  }))
  .concat([
    {
      type: 'other'
    }
  ]);
