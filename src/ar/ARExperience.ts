import { BenjaAnimation } from './BenjaAnimation';

export interface ARCallbacks {
  onTargetFound: () => void;
  onTargetLost: () => void;
  onError: (err: Error) => void;
}

/**
 * ARExperience — integra MindAR Image Tracking con Three.js.
 *
 * Uso:
 *   const ar = new ARExperience(container, callbacks);
 *   await ar.start();   // solicita cámara y lanza tracking
 *   ar.stop();          // libera cámara y recursos
 */
export class ARExperience {
  private mindar: MINDAR.IMAGE.MindARThree | null = null;
  private animation: BenjaAnimation | null = null;
  private running = false;

  constructor(
    private container: HTMLElement,
    private callbacks: ARCallbacks
  ) {}

  async start(): Promise<void> {
    if (this.running) return;

    /* verificar que MindAR está disponible (CDN cargado) */
    if (typeof MINDAR === 'undefined' || !MINDAR.IMAGE?.MindARThree) {
      throw new Error(
        'MindAR no está disponible. Verificá tu conexión a internet y recargá la página.'
      );
    }

    this.mindar = new MINDAR.IMAGE.MindARThree({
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

    /* iluminación */
    scene.add(new THREE.AmbientLight(0xffffff, 0.9));
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.6);
    dirLight.position.set(0.5, 1, 0.5);
    scene.add(dirLight);

    /* ancla al target 0 */
    const anchor = this.mindar.addAnchor(0);

    this.animation = new BenjaAnimation();
    anchor.group.add(this.animation.getGroup());

    anchor.onTargetFound = () => {
      this.animation?.resume();
      this.callbacks.onTargetFound();
    };

    anchor.onTargetLost = () => {
      this.animation?.pause();
      this.callbacks.onTargetLost();
    };

    /* loop de render */
    renderer.setAnimationLoop(() => {
      this.animation?.update();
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

  stop(): void {
    if (this.mindar) {
      try { this.mindar.stop(); } catch { /* ignore */ }
      this.mindar = null;
    }
    this.animation?.pause();
    this.animation?.dispose();
    this.animation = null;
    this.running = false;
  }

  isRunning(): boolean { return this.running; }
}
