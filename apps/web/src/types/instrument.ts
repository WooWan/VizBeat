import { Vector3 } from 'three';

type InstrumentType = 'vocal' | 'guitar' | 'drum' | 'piano' | 'bass';

export type InstrumentData = {
  type: InstrumentType;
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
  url: string;
  spotLightTarget: Vector3;
  spotLightPosition: Vector3;
  spotLightAngle: number;
  analyzer: {
    centerPos: [number, number, number];
    radius: number;
  };
};

export type AudioType = InstrumentType | 'other';

export type DownloadType = AudioType | 'original';

export type AudioTrack = {
  type: AudioType;
};
