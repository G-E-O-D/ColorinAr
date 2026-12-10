export type PlaybackMode = 'ar' | 'immersive';
export type BookOrientation = 'portrait' | 'landscape';

export interface TargetConfig {
  videoSrc: string;
}

export interface ClientConfig {
  id: string;
  name: string;
  mindFile: string;
  targets: TargetConfig[];
  playbackMode?: PlaybackMode;
  orientation?: BookOrientation;
  /** Relación de aspecto del marcador impreso [ancho, alto] en mm */
  markerAspect?: [number, number];
}

const clients: Record<string, ClientConfig> = {
  colorin: {
    id: 'colorin',
    name: 'Colorín Cobra Vida',
    mindFile: '/assets/markers/pagina-05.mind',
    targets: [
      { videoSrc: '/assets/videos/pagina-05.mp4' },
    ],
    playbackMode: 'ar',
    orientation: 'landscape',
    markerAspect: [1181, 827],
  },
  pragmi: {
    id: 'pragmi',
    name: 'Pragmi',
    mindFile: '/assets/pragmi/markers/pragmi.mind',
    targets: [
      { videoSrc: '/assets/pragmi/videos/pagina-01.mp4' },
      { videoSrc: '/assets/pragmi/videos/pagina-03.mp4' },
    ],
    playbackMode: 'immersive',
    orientation: 'portrait',
    markerAspect: [148, 210],
  },
};

export function getClient(id: string): ClientConfig | undefined {
  return clients[id];
}

export function getDefaultClient(): ClientConfig {
  return clients['colorin'];
}
