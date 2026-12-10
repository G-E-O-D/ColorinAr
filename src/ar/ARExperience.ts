import { MindARThree } from 'mind-ar/dist/mindar-image-three.prod.js';
import { VideoOverlay } from './VideoOverlay';
import { CharacterOverlay } from './CharacterOverlay';
import { FlowOverlay } from './FlowOverlay';
import { ClientConfig } from '../clients/index';

export interface ARCallbacks {
  onTargetFound: () => void;
  onTargetLost: () => void;
  onError: (err: Error) => void;
}

export class ARExperience {
  private mindar: MindARThree | null = null;
  private overlays: (VideoOverlay | CharacterOverlay | FlowOverlay)[] = [];
  private muted = true;
  private running = false;

  constructor(
    private container: HTMLElement,
    private callbacks: ARCallbacks,
    private characterMode = false,
    private clientConfig?: ClientConfig,
  ) {}

  async start(): Promise<void> {
    if (this.running) return;

    const mindFile = this.clientConfig
      ? this.clientConfig.mindFile
      : '/assets/markers/pagina-05.mind';

    this.mindar = new MindARThree({
      container: this.container,
      imageTargetSrc: mindFile,
      maxTrack: this.clientConfig ? this.clientConfig.targets.length : 1,
      uiLoading: 'no',
      uiScanning: 'no',
      uiError: 'no',
      filterMinCF: 0.001,
      filterBeta: 1000,
      missTolerance: 5,
      warmupTolerance: 3,
    });

    const { renderer, scene, camera } = this.mindar;

    if (this.clientConfig) {
      this.overlays = this.clientConfig.targets.map(t =>
        new VideoOverlay(t.videoSrc, t.videoW, t.videoH),
      );

      this.overlays.forEach((overlay, idx) => {
        overlay.setMuted(this.muted);
        const anchor = this.mindar!.addAnchor(idx);
        anchor.group.add(overlay.getGroup());
        anchor.onTargetFound = () => {
          overlay.resume();
          this.callbacks.onTargetFound();
        };
        anchor.onTargetLost = () => {
          overlay.pause();
          this.callbacks.onTargetLost();
        };
      });
    } else {
      const single = this.characterMode
        ? (new URLSearchParams(location.search).get('modo') === 'flow'
            ? new FlowOverlay()
            : new CharacterOverlay())
        : new VideoOverlay();
      single.setMuted(this.muted);
      this.overlays = [single];

      const anchor = this.mindar.addAnchor(0);
      anchor.group.add(single.getGroup());
      anchor.onTargetFound = () => { single.resume(); this.callbacks.onTargetFound(); };
      anchor.onTargetLost  = () => { single.pause();  this.callbacks.onTargetLost();  };
    }

    renderer.setAnimationLoop(() => {
      this.overlays.forEach(o => {
        if (o instanceof FlowOverlay) o.update(camera);
        else o.update();
      });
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
    this.muted = muted;
    this.overlays.forEach(o => o.setMuted(muted));
  }

  replayGreeting(): void {
    this.overlays.forEach(o => {
      if (o instanceof CharacterOverlay || o instanceof FlowOverlay) o.replay();
    });
  }

  stop(): void {
    if (this.mindar) {
      this.mindar.renderer.setAnimationLoop(null);
      try { this.mindar.stop(); } catch { /* ignore */ }
      this.mindar = null;
    }
    this.overlays.forEach(o => o.dispose());
    this.overlays = [];
    this.running = false;
  }

  isRunning(): boolean { return this.running; }
}
