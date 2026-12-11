import * as THREE from 'three';

export class VideoOverlay {
  private readonly group: THREE.Group;
  private readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly video: HTMLVideoElement;
  private readonly texture: THREE.VideoTexture;
  private dimensionsReady = false;

  constructor(private readonly videoSrc = './assets/videos/pagina-05.mp4') {
    this.group = new THREE.Group();
    this.group.visible = false;

    this.video = this.buildVideoElement();
    this.texture = new THREE.VideoTexture(this.video);
    this.texture.colorSpace = THREE.SRGBColorSpace;

    // Plano 1×1 inicial; se escala al detectar dimensiones reales
    const geo = new THREE.PlaneGeometry(1.0, 1.0);
    const mat = new THREE.MeshBasicMaterial({ map: this.texture, toneMapped: false });
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.position.set(0, 0, 0.002);
    this.mesh.visible = false;
    this.group.add(this.mesh);
  }

  private buildVideoElement(): HTMLVideoElement {
    const v = document.createElement('video');
    v.src = this.videoSrc;
    v.loop = true;
    v.muted = true;
    v.playsInline = true;
    v.setAttribute('playsinline', '');
    v.setAttribute('webkit-playsinline', '');
    v.preload = 'auto';
    v.style.cssText = 'position:fixed;width:1px;height:1px;top:-2px;left:-2px;opacity:0;pointer-events:none;';
    document.body.appendChild(v);

    v.addEventListener('loadedmetadata', () => this.applyDimensions());
    v.addEventListener('error', () => console.warn('[VideoOverlay] No se pudo cargar:', this.videoSrc));

    return v;
  }

  private applyDimensions(): void {
    const { videoWidth: w, videoHeight: h } = this.video;
    if (!w || !h) return;
    this.mesh.scale.set(1, h / w, 1);
    this.dimensionsReady = true;
  }

  resume(): void {
    this.group.visible = true;
    if (this.dimensionsReady) this.mesh.visible = true;
    this.video.play().catch(() => {});
  }

  pause(): void {
    this.group.visible = false;
    this.mesh.visible = false;
    this.video.pause();
  }

  setMuted(muted: boolean): void { this.video.muted = muted; }

  update(): void {
    if (!this.dimensionsReady && this.video.readyState >= HTMLMediaElement.HAVE_METADATA) {
      this.applyDimensions();
    }
    if (this.dimensionsReady && this.group.visible) {
      this.mesh.visible = this.video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA;
    }
  }

  getGroup(): THREE.Group { return this.group; }

  dispose(): void {
    this.pause();
    this.texture.dispose();
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.video.src = '';
    this.video.load();
    this.video.parentNode?.removeChild(this.video);
  }
}
