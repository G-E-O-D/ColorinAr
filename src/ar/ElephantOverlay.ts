import * as THREE from 'three';

/** Video editorial completo, anclado al plano de la página vertical (9:16). */
export class ElephantOverlay {
  private readonly group = new THREE.Group();
  private readonly video = document.createElement('video');
  private readonly texture: THREE.VideoTexture;
  private readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private active = false;
  private muted = true;
  private token = 0;

  constructor() {
    this.group.visible = false;
    const v = this.video;
    v.src = './assets/videos/elefantes.mp4';
    v.preload = 'auto'; v.playsInline = true; v.muted = true; v.loop = false;
    v.setAttribute('playsinline',''); v.setAttribute('webkit-playsinline','');
    v.style.cssText = 'position:fixed;width:1px;height:1px;left:-2px;top:-2px;opacity:0;pointer-events:none;';
    document.body.appendChild(v);
    this.texture = new THREE.VideoTexture(v);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1,16/9), new THREE.MeshBasicMaterial({map:this.texture,toneMapped:false}));
    this.mesh.position.z = .003;
    this.mesh.visible = false;
    this.group.add(this.mesh);
    v.addEventListener('error',()=>console.error('No se pudo cargar elefantes.mp4',v.error));
  }
  getGroup(): THREE.Group { return this.group; }
  resume(): void { if(this.active)return; this.active=true;this.group.visible=true;this.replay(); }
  replay(): void {
    if(!this.active)return;
    const v=this.video, id=++this.token;
    v.pause();try{v.currentTime=0;}catch{}v.muted=this.muted;
    v.play().catch(()=>{if(this.active&&id===this.token){v.muted=true;v.play().catch(e=>console.warn('Tocá repetir para reproducir',e));}});
  }
  pause(): void { this.active=false;++this.token;this.group.visible=false;this.video.pause(); }
  setMuted(muted:boolean): void { this.muted=muted;this.video.muted=muted;if(!muted&&this.active)this.replay(); }
  update(): void { if(this.active)this.mesh.visible=this.video.readyState>=2; }
  dispose(): void { this.pause();this.video.removeAttribute('src');this.video.load();this.video.remove();this.texture.dispose();this.mesh.geometry.dispose();this.mesh.material.dispose(); }
}
