export interface TargetConfig {
  videoSrc: string;
  videoW?: number;
  videoH?: number;
}

export interface ClientConfig {
  id: string;
  name: string;
  mindFile: string;
  targets: TargetConfig[];
}

const clients: Record<string, ClientConfig> = {
  colorin: {
    id: 'colorin',
    name: 'Colorín Cobra Vida',
    mindFile: '/assets/markers/pagina-05.mind',
    targets: [
      { videoSrc: '/assets/videos/pagina-05.mp4', videoW: 1920, videoH: 1080 },
    ],
  },
  pragmi: {
    id: 'pragmi',
    name: 'Pragmi',
    mindFile: '/assets/pragmi/markers/pragmi.mind',
    targets: [
      { videoSrc: '/assets/pragmi/videos/pagina-01.mp4' },
      { videoSrc: '/assets/pragmi/videos/pagina-03.mp4' },
    ],
  },
};

export function getClient(id: string): ClientConfig | undefined {
  return clients[id];
}

export function getDefaultClient(): ClientConfig {
  return clients['colorin'];
}
