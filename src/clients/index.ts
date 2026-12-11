import { universalCatalog } from './catalog.generated';

export type PlaybackMode = 'ar' | 'immersive';
export type BookOrientation = 'portrait' | 'landscape';

export interface TargetConfig {
  videoSrc: string;
  kind?: 'flow' | 'elephant' | 'video';
  playbackMode?: PlaybackMode;
  id?: string;
  book?: string;
  index?: number;
  width?: number;
  height?: number;
}

export interface ClientConfig {
  id: string;
  name: string;
  mindFile: string;
  targets: TargetConfig[];
  playbackMode?: PlaybackMode;
  orientation?: BookOrientation;
  markerAspect?: [number, number];
}

const universal: ClientConfig = {
  id: 'universal',
  name: 'Colorin Cobra Vida',
  mindFile: './assets/markers/universal.mind',
  targets: universalCatalog.map(t => ({ ...t })),
  playbackMode: 'ar'
};

export function getClient(id: string): ClientConfig | undefined {
  return ['universal','colorin','cuento','pragmi'].includes(id)
    ? universal : undefined;
}

export function getDefaultClient(): ClientConfig {
  return universal;
}
