import * as THREE from 'three';

/** Video plano con RGB (mitad izquierda) y máscara alpha (derecha). */
export class FlowOverlay {
  private group=new THREE.Group();
  private readonly stand=new THREE.Group();
  private readonly cameraQ=new THREE.Quaternion();
  private readonly parentQ=new THREE.Quaternion();
  private video=document.createElement('video');
  private texture:THREE.VideoTexture;
  private mesh:THREE.Mesh<THREE.PlaneGeometry,THREE.ShaderMaterial>;
  private active=false;
  private muted=false;
  private started=0;
  private token=0;
  constructor(){
    this.group.visible=false;
    const v=this.video;
    v.src='./assets/videos/benja-color-alpha.mp4';v.preload='auto';v.playsInline=true;
    v.setAttribute('playsinline','');v.setAttribute('webkit-playsinline','');v.loop=false;v.muted=true;
    v.style.cssText='position:fixed;width:1px;height:1px;left:-2px;top:-2px;opacity:0;pointer-events:none;';
    document.body.appendChild(v);
    this.texture=new THREE.VideoTexture(v);
    this.texture.minFilter=THREE.LinearFilter;this.texture.magFilter=THREE.LinearFilter;
    this.texture.generateMipmaps=false;
    const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,
      uniforms:{videoMap:{value:this.texture},opacity:{value:0}},
      vertexShader:'varying vec2 p; void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader:'uniform sampler2D videoMap; uniform float opacity; varying vec2 p; void main(){float x=mix(0.0005,0.4995,p.x); vec3 rgb=texture2D(videoMap,vec2(x,p.y)).rgb; float a=texture2D(videoMap,vec2(x+0.5,p.y)).r; a=smoothstep(0.025,0.975,a)*opacity; if(a<0.01)discard; gl_FragColor=vec4(rgb,a);}'
    });
    const height=.70;
    this.mesh=new THREE.Mesh(new THREE.PlaneGeometry(height*540/960,height),mat);
    this.mesh.position.y=height/2;
    const stand=this.stand;stand.position.set(.12,-.16,.018);stand.rotation.x=Math.PI/3;
    stand.add(this.mesh);this.group.add(stand);
    this.mesh.visible=false;
    v.addEventListener('error',()=>console.error('No se pudo cargar el video de Benja',v.error));
  }
  getGroup():THREE.Group{return this.group;}
  resume():void{if(this.active)return;this.active=true;this.group.visible=true;this.replay();}
  replay():void{
    if(!this.active)return;
    const v=this.video;const id=++this.token;this.started=performance.now();
    v.pause();try{v.currentTime=0;}catch{};v.muted=this.muted;
    v.play().catch(()=>{if(this.active&&id===this.token){v.muted=true;v.play().catch(e=>console.warn('Tocá el botón de saludo para reproducir',e));}});
  }
  pause():void{this.active=false;++this.token;this.group.visible=false;this.video.pause();}
  setMuted(muted:boolean):void{this.muted=muted;this.video.muted=muted;if(!muted&&this.active)this.replay();}
  update(camera?:THREE.Camera):void{
    if(camera){
      this.stand.position.set(0,-.20,.018);
      camera.getWorldQuaternion(this.cameraQ);
      this.group.getWorldQuaternion(this.parentQ);
      this.stand.quaternion.copy(
        this.parentQ.invert().multiply(this.cameraQ)
      );
      this.mesh.scale.setScalar(.85/.70);
      this.mesh.position.y=.85*(.5-.036);
    }
    if(!this.active)return;
    this.mesh.visible=this.video.readyState>=2;
    this.mesh.material.uniforms.opacity.value=Math.min(1,(performance.now()-this.started)/350);
  }
  dispose():void{this.pause();this.video.removeAttribute('src');this.video.load();this.video.remove();this.texture.dispose();this.mesh.geometry.dispose();this.mesh.material.dispose();}
}
