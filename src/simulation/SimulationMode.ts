import * as THREE from 'three';
import { VideoOverlay } from '../ar/VideoOverlay';
import { CharacterOverlay } from '../ar/CharacterOverlay';
import { FlowOverlay } from '../ar/FlowOverlay';
import { ElephantOverlay } from '../ar/ElephantOverlay';

/** Relación de aspecto del marcador: 1181 × 827 */
const MARKER_HEIGHT = 827 / 1181;

export class SimulationMode {
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private overlay: VideoOverlay | CharacterOverlay | FlowOverlay | ElephantOverlay | null = null;
  private readonly multi = (() => {
    const p = new URLSearchParams(location.search);
    return !['3d','flow','video'].includes(p.get('modo') ?? '');
  })();
  private get markerHeight(): number {
    return this.multi ? 16/9 : MARKER_HEIGHT;
  }
  private muted = true;
  private animFrameId: number | null = null;
  private running = false;

  constructor(private container: HTMLElement, private characterMode = false) {}

  start(): void {
    if (this.running) return;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(0x1a1a2e, 1);
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(45, w / h, 0.01, 100);

    // Fondo: imagen de la página completa a sus proporciones reales
    const loader = new THREE.TextureLoader();
    loader.load(this.multi ? './assets/markers/elefantes.jpg' : './assets/markers/pagina-05.jpg', (tex) => {
      if (!this.scene) return;
      tex.colorSpace = THREE.SRGBColorSpace;
      const bgGeo = new THREE.PlaneGeometry(1.0, this.markerHeight);
      const bgMat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
      const bg = new THREE.Mesh(bgGeo, bgMat);
      bg.position.set(0, 0, 0);
      this.scene.add(bg);
    });

    // Overlay de video centrado sobre la ilustración
    this.overlay = this.multi ? new ElephantOverlay() : this.characterMode ? (new URLSearchParams(location.search).get('modo') === 'flow' ? new FlowOverlay() : new CharacterOverlay()) : new VideoOverlay();
    this.overlay.setMuted(this.muted);
    this.scene.add(this.overlay.getGroup());
    this.overlay.resume();

    this.resize();
    window.addEventListener('resize', this.resize);
    this.running = true;
    this.loop();
  }

  private loop = (): void => {
    if (!this.running || !this.renderer || !this.scene || !this.camera) return;
    this.overlay?.update();
    this.renderer.render(this.scene, this.camera);
    this.animFrameId = requestAnimationFrame(this.loop);
  };

  private resize = (): void => {
    if (!this.renderer || !this.camera || !this.container) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;

    // Encuadrar el marcador completo (1.0 × MARKER_HEIGHT) en pantalla sin recortar
    const fovRad = (this.camera.fov * Math.PI) / 180;
    const screenAR = w / h;
    const markerAR = 1.0 / this.markerHeight;

    if (screenAR > markerAR) {
      // Pantalla más ancha que el marcador → encajar por altura
      this.camera.position.z = (this.markerHeight / 2 / Math.tan(fovRad / 2)) * 1.08;
    } else {
      // Pantalla más alta → encajar por ancho
      const halfFovH = Math.atan(Math.tan(fovRad / 2) * screenAR);
      this.camera.position.z = (0.5 / Math.tan(halfFovH)) * 1.08;
    }

    if (this.characterMode && !this.multi) {
      this.camera.position.z *= 1.2;
      this.camera.position.y = -this.camera.position.z * .78;
      this.camera.lookAt(0, 0, .18);
    } else {
      this.camera.lookAt(0, 0, 0);
    }
    this.camera.updateProjectionMatrix();
  };

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.overlay?.setMuted(muted);
  }

  replayGreeting(): void {
    if (this.overlay instanceof CharacterOverlay || this.overlay instanceof FlowOverlay || this.overlay instanceof ElephantOverlay) this.overlay.replay();
  }

  stop(): void {
    this.running = false;
    if (this.animFrameId !== null) cancelAnimationFrame(this.animFrameId);
    window.removeEventListener('resize', this.resize);
    this.overlay?.dispose();
    this.overlay = null;
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.domElement.remove();
      this.renderer = null;
    }
    this.scene = null;
    this.camera = null;
  }
}
