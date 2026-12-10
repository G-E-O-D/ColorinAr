import * as THREE from 'three';

export class VideoOverlay {
  private readonly group: THREE.Group;
  private readonly video: HTMLVideoElement;
  private readonly texture: THREE.VideoTexture;

  constructor(
    private readonly videoSrc = '/assets/videos/pagina-05.mp4',
    private readonly videoW = 1920,
    private readonly videoH = 1080,
  ) {
    this.group = new THREE.Group();
    this.group.visible = false;

    this.video = this.buildVideoElement();
    this.texture = new THREE.VideoTexture(this.video);
    this.texture.colorSpace = THREE.SRGBColorSpace;

    const aspectRatio = this.videoH / this.videoW;
    const geo = new THREE.PlaneGeometry(1.0, aspectRatio);
    const mat = new THREE.MeshBasicMaterial({ map: this.texture, toneMapped: false });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, 0, 0.002);
    this.group.add(mesh);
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

    v.addEventListener('error', () => {
      console.warn('[VideoOverlay] Video no encontrado:', this.videoSrc);
    });

    return v;
  }

  resume(): void {
    this.group.visible = true;
    this.video.play().catch(() => {});
  }

  pause(): void {
    this.group.visible = false;
    this.video.pause();
  }

  setMuted(muted: boolean): void {
    this.video.muted = muted;
  }

  update(): void {
    if (this.video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
      this.texture.needsUpdate = true;
    }
  }

  getGroup(): THREE.Group { return this.group; }

  dispose(): void {
    this.pause();
    this.texture.dispose();
    (this.group.children[0] as THREE.Mesh).geometry.dispose();
    ((this.group.children[0] as THREE.Mesh).material as THREE.Material).dispose();
    this.video.src = '';
    this.video.load();
    this.video.parentNode?.removeChild(this.video);
  }
}
