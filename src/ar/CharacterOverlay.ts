import * as THREE from 'three';

/** Modelo geométrico provisional inspirado en la ilustración. No es un escaneo 3D. */
export class CharacterOverlay {
  private readonly group = new THREE.Group();
  private readonly body = new THREE.Group();
  private readonly head = new THREE.Group();
  private readonly arm = new THREE.Group();
  private readonly forearm = new THREE.Group();
  private readonly mouth: THREE.Mesh;
  private readonly eyes: THREE.Group[] = [];
  private readonly stars: THREE.Mesh[] = [];
  private active = false;
  private muted = true;
  private elapsed = 0;
  private last = 0;
  private speaking = false;
  private utterance: SpeechSynthesisUtterance | null = null;

  constructor() {
    const skin = 0xe9ac81, hair = 0x633820, green = 0x85a653, denim = 0x54768c;
    this.group.visible = false;
    // La página está en XY; el eje vertical del muñeco apunta a la normal +Z.
    this.body.rotation.x = Math.PI / 2;
    this.body.position.set(0,-.12,.012);
    this.group.add(this.body);
    this.group.add(new THREE.HemisphereLight(0xfff6dd,0x8397b5,2));
    const light = new THREE.DirectionalLight(0xffe4c0,2.8);
    light.position.set(-.3,-.7,1); this.group.add(light);
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(.16,32),new THREE.MeshBasicMaterial({color:0x171326,transparent:true,opacity:.24,depthWrite:false}));
    shadow.position.set(0,-.12,.004); shadow.scale.y=.65; this.group.add(shadow);
    for (const x of [-.09,.09]) {
      this.ell(this.body,x,.19,0,.052,.122,.055,skin);
      this.ell(this.body,x,.32,0,.077,.11,.072,denim);
      this.ell(this.body,x,.062,.038,.075,.056,.112,0xb75036);
      this.ell(this.body,x,.025,.044,.077,.022,.115,0xf6e6ce);
      this.ell(this.body,x,.062,.111,.07,.039,.044,0xf6e6ce);
      for(let i=0;i<3;i++) this.ell(this.body,x,.104-i*.008,.045+i*.023,.036,.005,.006,0xffeedd);
    }
    this.ell(this.body,0,.42,0,.164,.143,.105,denim);
    this.ell(this.body,0,.55,0,.17,.174,.105,green);
    this.ell(this.body,0,.5,.075,.131,.124,.045,denim);
    for(const x of [-.09,.09]) {
      this.ell(this.body,x,.611,.077,.027,.106,.024,denim);
      this.ell(this.body,x,.551,.109,.016,.016,.007,0xd1a05b);
    }
    this.ell(this.body,0,.498,.116,.057,.04,.009,0x688c9f);
    this.ell(this.body,0,.7,0,.055,.065,.055,skin);
    this.head.position.set(0,.83,0); this.body.add(this.head);
    this.ell(this.head,0,.055,0,.213,.222,.176,skin);
    for(const x of [-.199,.199]) {
      this.ell(this.head,x,.032,0,.046,.065,.039,skin);
      this.ell(this.head,x,.032,.024,.024,.035,.012,0xd38b70);
      this.ell(this.head,x*.69,-.002,.136,.055,.038,.025,0xe79b88);
    }
    this.ell(this.head,0,.15,-.036,.216,.18,.176,hair);
    for(let i=0;i<30;i++) {
      const a=i*2.399963, q=(i+.5)/30, y=q*.23+.035;
      const ring=Math.sqrt(Math.max(.12,1-((y-.13)/.20)**2));
      this.ell(this.head,Math.cos(a)*.19*ring,y+.055,Math.sin(a)*.151*ring-.02,.068,.067,.063,i%3===0?0x875132:hair);
    }
    for(let i=0;i<7;i++) this.ell(this.head,-.154+i*.05,.166+Math.sin(i*.82)*.025,.125,.058,.065,.057,i%2?hair:0x784527);
    for(const x of [-.078,.078]) {
      const eye=new THREE.Group(); eye.position.set(x,.071,.154); this.head.add(eye); this.eyes.push(eye);
      this.ell(eye,0,0,0,.052,.065,.028,0xfff9ed);
      this.ell(eye,0,-.004,.024,.026,.038,.01,0x84502c);
      this.ell(eye,0,-.004,.032,.015,.025,.007,0x211710);
      this.ell(eye,-.008,.01,.038,.007,.01,.003,0xffffff);
      const brow=this.ell(this.head,x,.143,.15,.049,.013,.013,hair); brow.rotation.z=x<0?.13:-.13;
    }
    this.ell(this.head,0,.02,.175,.035,.036,.035,skin);
    this.mouth=this.ell(this.head,0,-.056,.16,.059,.025,.014,0x692e28);
    this.ell(this.head,0,-.045,.172,.043,.009,.006,0xfff0d8);
    for(const side of [-1,1]) {
      const upper=side===1?this.arm:new THREE.Group();
      upper.position.set(side*.154,.625,0); this.body.add(upper);
      this.ell(upper,0,-.046,0,.058,.079,.057,green);
      this.ell(upper,0,-.115,0,.043,.086,.043,skin);
      const lower=side===1?this.forearm:new THREE.Group(); lower.position.y=-.16; upper.add(lower);
      this.ell(lower,0,-.066,0,.04,.079,.04,skin);
      this.ell(lower,0,-.148,0,.045,.058,.035,skin);
      this.ell(lower,-.032,-.128,.01,.021,.034,.022,skin);
      upper.rotation.z=side*.19;
    }
    for(let i=0;i<14;i++) {
      const s=new THREE.Mesh(new THREE.OctahedronGeometry(.013,0),new THREE.MeshBasicMaterial({color:i%2?0xffd064:0xfff1b0,transparent:true,opacity:0}));
      this.group.add(s); this.stars.push(s);
    }
    this.body.scale.setScalar(.001);
  }
  private ell(parent:THREE.Object3D,x:number,y:number,z:number,sx:number,sy:number,sz:number,color:number):THREE.Mesh {
    const m=new THREE.Mesh(new THREE.SphereGeometry(1,20,14),new THREE.MeshStandardMaterial({color,roughness:.8}));
    m.position.set(x,y,z); m.scale.set(sx,sy,sz); parent.add(m); return m;
  }
  getGroup():THREE.Group { return this.group; }
  resume():void {
    if(this.active)return;
    this.active=true; this.group.visible=true; this.last=performance.now(); this.elapsed=0; this.speak();
  }
  pause():void { this.active=false; this.group.visible=false; this.cancelVoice(); }
  setMuted(muted:boolean):void {
    this.muted=muted;
    if(muted)this.cancelVoice(); else if(this.active)this.replay();
  }
  replay():void { if(!this.active)return; this.elapsed=0; this.last=performance.now(); this.speak(); }
  private cancelVoice():void {
    if(this.utterance){this.utterance=null;window.speechSynthesis?.cancel();} this.speaking=false;
  }
  private speak():void {
    this.cancelVoice();
    if(this.muted||!('speechSynthesis' in window)||!('SpeechSynthesisUtterance' in window))return;
    const u=new SpeechSynthesisUtterance('¡Bienvenido a esta aventura!');
    const voices=window.speechSynthesis.getVoices();
    const voice=voices.find(v=>v.lang.toLowerCase()==='es-ar'&&v.localService)
      ??voices.find(v=>v.lang.toLowerCase().startsWith('es')&&v.localService)
      ??voices.find(v=>v.lang.toLowerCase()==='es-ar')
      ??voices.find(v=>v.lang.toLowerCase().startsWith('es'));
    if(voice)u.voice=voice; u.lang=voice?.lang??'es-AR'; u.pitch=1.2; u.rate=.92;
    this.utterance=u;
    u.onstart=()=>{if(this.utterance===u)this.speaking=true;};
    const end=()=>{if(this.utterance===u){this.utterance=null;this.speaking=false;}};
    u.onend=end;u.onerror=end;
    try{window.speechSynthesis.speak(u);}catch{end();}
  }
  update():void {
    if(!this.active)return;
    const now=performance.now(); this.elapsed+=Math.min(.1,(now-this.last)/1000); this.last=now;
    const t=this.elapsed, p=Math.min(1,t/.75), ease=1-(1-p)**3;
    this.body.scale.setScalar(.52*Math.max(.001,ease));
    this.body.position.z=.012+Math.sin(t*2)*.004*ease;
    const wave=Math.min(1,t/.45)*Math.max(0,Math.min(1,(3.8-t)/.6));
    this.arm.rotation.z=.19+1.95*wave;
    this.forearm.rotation.z=wave*(.37+.42*Math.sin(t*8));
    this.head.rotation.y=.10*Math.sin(t*1.8); this.head.rotation.z=.045*Math.sin(t*2.5);
    for(const eye of this.eyes)eye.scale.y=t%3.4>3.22?.12:1;
    // Aproximación de habla, no sincronización fonética.
    this.mouth.scale.y=this.speaking?.018+.034*Math.abs(Math.sin(t*13)):.021;
    for(let i=0;i<this.stars.length;i++) {
      const s=this.stars[i],a=i*Math.PI*2/this.stars.length+t*1.6,q=Math.min(1,t/1.5);
      s.position.set(Math.cos(a)*(.13+.22*q),-.12+Math.sin(a)*(.13+.22*q),.04+.35*q);
      s.rotation.y=t*3+i; (s.material as THREE.MeshBasicMaterial).opacity=Math.max(0,1-t/1.8);
    }
  }
  dispose():void {
    this.pause(); this.group.traverse(o=>{
      if(o instanceof THREE.Mesh){o.geometry.dispose();(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose());}
    });
  }
}
