import { MindARThree } from 'mind-ar/dist/mindar-image-three.prod.js';
import { VideoOverlay } from './VideoOverlay';

export interface ARCallbacks {
  onTargetFound: () => void;
  onTargetLost: () => void;
  onError: (err: Error) => void;
}

export class ARExperience {
  private mindar: MindARThree | null = null;
  private overlay: VideoOverlay | null = null;
  private running = false;

  constructor(
    private container: HTMLElement,
    private callbacks: ARCallbacks
  ) {}

  async start(): Promise<void> {
    if (this.running) return;

    this.mindar = new MindARThree({
      container: this.container,
      imageTargetSrc: '/assets/markers/pagina-05.mind',
      maxTrack: 1,
      uiLoading: 'no',
      uiScanning: 'no',
      uiError: 'no',
      filterMinCF: 0.001,
      filterBeta: 1000,
      missTolerance: 5,
      warmupTolerance: 3,
    });

    const { renderer, scene, camera } = this.mindar;

    this.overlay = new VideoOverlay();
    const anchor = this.mindar.addAnchor(0);
    anchor.group.add(this.overlay.getGroup());

    anchor.onTargetFound = () => {
      this.overlay?.resume();
      this.callbacks.onTargetFound();
    };

    anchor.onTargetLost = () => {
      this.overlay?.pause();
      this.callbacks.onTargetLost();
    };

    renderer.setAnimationLoop(() => {
      this.overlay?.update();
      renderer.render(scene, camera);
    });

    try {
      await this.mindar.start();
      this.running = true;
    } catch (err) {
      this.stop();
      throw err;
    }
  }

  setMuted(muted: boolean): void {
    this.overlay?.setMuted(muted);
  }

  stop(): void {
    if (this.mindar) {
      try { this.mindar.stop(); } catch { /* ignore */ }
      this.mindar = null;
    }
    this.overlay?.dispose();
    this.overlay = null;
    this.running = false;
  }

  isRunning(): boolean { return this.running; }
}
