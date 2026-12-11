import { MindARThree } from 'mind-ar/dist/mindar-image-three.prod.js';
import { VideoOverlay } from './VideoOverlay';
import { CharacterOverlay } from './CharacterOverlay';
import { FlowOverlay } from './FlowOverlay';
import { ElephantOverlay } from './ElephantOverlay';
import { ClientConfig } from '../clients/index';

export interface ARCallbacks {
  onTargetFound: (targetIdx: number) => void;
  onTargetLost: (targetIdx: number) => void;
  onError: (err: Error) => void;
}

export class ARExperience {
  private mindar: MindARThree | null = null;
  private overlays: (VideoOverlay | CharacterOverlay | FlowOverlay | ElephantOverlay | null)[] = [];
  private muted = true;
  private running = false;

  constructor(
    private container: HTMLElement,
    private callbacks: ARCallbacks,
    private characterMode = false,
    private clientConfig?: ClientConfig,
  ) {

  }

  async start(): Promise<void> {
    if (this.running) return;

    const mindFile = this.clientConfig
      ? this.clientConfig.mindFile
      : './assets/markers/pagina-05.mind';



    this.mindar = new MindARThree({
      container: this.container,
      imageTargetSrc: mindFile,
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

    if (this.clientConfig) {
      this.overlays = this.clientConfig.targets.map(t => {
        const mode = t.playbackMode ?? this.clientConfig?.playbackMode;

        if (mode === 'immersive') return null;

        if (t.kind === 'flow') return new FlowOverlay();
        if (t.kind === 'elephant') return new ElephantOverlay();

        return new VideoOverlay(t.videoSrc);
      });

      this.overlays.forEach((overlay, idx) => {
        const anchor = this.mindar!.addAnchor(idx);

        if (overlay) {
          overlay.setMuted(this.muted);
          anchor.group.add(overlay.getGroup());
        }

        anchor.onTargetFound = () => {
          overlay?.resume();
          this.callbacks.onTargetFound(idx);
        };
        anchor.onTargetLost = () => {
          overlay?.pause();
          this.callbacks.onTargetLost(idx);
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
      anchor.onTargetFound = () => { single.resume(); this.callbacks.onTargetFound(0); };
      anchor.onTargetLost  = () => { single.pause();  this.callbacks.onTargetLost(0);  };
    }

    renderer.setAnimationLoop(() => {
      this.overlays.forEach(o => {
        if (o instanceof FlowOverlay) o.update(camera);
        else o?.update();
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
    this.overlays.forEach(o => o?.setMuted(muted));
  }

  replayGreeting(): void {
    this.overlays.forEach(o => {
      if (o instanceof CharacterOverlay || o instanceof FlowOverlay || o instanceof ElephantOverlay) o.replay();
    });
  }

  stop(): void {
    if (this.mindar) {
      this.mindar.renderer.setAnimationLoop(null);
      try { this.mindar.stop(); } catch { /* ignore */ }
      this.mindar = null;
    }
    this.overlays.forEach(o => o?.dispose());
    this.overlays = [];
    this.running = false;
  }

  isRunning(): boolean { return this.running; }
}
