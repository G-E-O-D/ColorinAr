import type { WebGLRenderer, Scene, PerspectiveCamera } from 'three';
import { BenjaAnimation } from '../ar/BenjaAnimation';

/**
 * SimulationMode — previsualización de la animación sin cámara.
 *
 * Muestra la ilustración (pagina-05.jpg) como fondo y superpone
 * la misma BenjaAnimation que se usa en el modo AR real.
 */
export class SimulationMode {
  private renderer: WebGLRenderer | null = null;
  private scene: Scene | null = null;
  private camera: PerspectiveCamera | null = null;
  private animation: BenjaAnimation | null = null;
  private animFrameId: number | null = null;
  private running = false;

  /* relación de aspecto de la ilustración (1200×896) */
  private readonly IMG_AR = 1200 / 896;

  constructor(private container: HTMLElement) {}

  start(): void {
    if (this.running) return;

    /* renderer */
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(0x000000, 1);
    this.container.appendChild(this.renderer.domElement);

    /* escena */
    this.scene = new THREE.Scene();

    /* cámara frontal */
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(45, w / h, 0.01, 100);
    this.camera.position.set(0, 0, 1.4);
    this.camera.lookAt(0, 0, 0);

    /* imagen de fondo */
    const loader = new THREE.TextureLoader();
    loader.load(
      '/assets/markers/pagina-05.jpg',
      (tex) => {
        if (!this.scene) return;
        const bgH = 1 / this.IMG_AR;
        const bgGeo = new THREE.PlaneGeometry(1, bgH);
        const bgMat = new THREE.MeshBasicMaterial({ map: tex });
        const bg = new THREE.Mesh(bgGeo, bgMat);
        bg.position.set(0, 0, 0);
        this.scene.add(bg);
      },
      undefined,
      () => {
        if (this.renderer) this.renderer.setClearColor(0x1a1a2e, 1);
      }
    );

    /* animación */
    this.animation = new BenjaAnimation();
    this.scene.add(this.animation.getGroup());
    this.animation.resume();

    /* iluminación */
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.9));
    const dir = new THREE.DirectionalLight(0xffffff, 0.6);
    dir.position.set(0.5, 1, 0.5);
    this.scene.add(dir);

    this.resize();
    window.addEventListener('resize', this.resize);

    this.running = true;
    this.loop();
  }

  private loop = (): void => {
    if (!this.running || !this.renderer || !this.scene || !this.camera) return;
    this.animation?.update();
    this.renderer.render(this.scene, this.camera);
    this.animFrameId = requestAnimationFrame(this.loop);
  };

  private resize = (): void => {
    if (!this.renderer || !this.camera || !this.container) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;

    /* distancia para que la imagen llene la vista */
    const fovRad = (this.camera.fov * Math.PI) / 180;
    const screenAR = w / h;

    if (screenAR > this.IMG_AR) {
      /* pantalla más ancha que la imagen → ajustar por altura */
      const imgH = 1 / this.IMG_AR;
      this.camera.position.z = (imgH / 2 / Math.tan(fovRad / 2)) * 1.05;
    } else {
      /* pantalla más alta que la imagen → ajustar por ancho */
      const halfFovH = Math.atan(Math.tan(fovRad / 2) * screenAR);
      this.camera.position.z = (0.5 / Math.tan(halfFovH)) * 1.05;
    }

    this.camera.updateProjectionMatrix();
  };

  stop(): void {
    this.running = false;
    if (this.animFrameId !== null) cancelAnimationFrame(this.animFrameId);
    window.removeEventListener('resize', this.resize);
    this.animation?.pause();
    this.animation?.dispose();
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.domElement.remove();
      this.renderer = null;
    }
    this.scene = null;
    this.camera = null;
    this.animation = null;
  }
}
