/**
 * BenjaAnimation — Animación AR para la página 5
 * "¡Tirón en el agua!" de Benja y la magia de la laguna.
 *
 * Coordenadas de imagen (1181×827 px, AR=0.70):
 *   ancho = 1.0 u,  alto = 0.70 u
 *   x ∈ [-0.50, 0.50],  y ∈ [-0.35, 0.35]
 *
 * El texto editorial ocupa y ∈ [0.12, 0.35] (superior).
 * La escena (Benja + caña + agua) ocupa y ∈ [-0.35, 0.12].
 * El agua está en y ∈ [-0.35, -0.08].
 */
import type {
  Group, Mesh, Points, Line,
  BufferGeometry, Material,
  ShaderMaterial, MeshBasicMaterial, MeshPhongMaterial,
  PointsMaterial, LineBasicMaterial,
} from 'three';

export class BenjaAnimation {
  private group: Group;

  /* tiempo acumulado y control de pausa */
  private animTime = 0;
  private lastMs = 0;
  private active = false;

  /* objetos de la escena */
  private waterUniforms: { uTime: { value: number } } = { uTime: { value: 0 } };
  private waterMesh: Mesh | null = null;
  private shimmerMesh: Mesh | null = null;

  private bubbleGeo: BufferGeometry | null = null;
  private bubblePos: Float32Array = new Float32Array(0);
  private bubbleSpeeds: Float32Array = new Float32Array(0);
  private bubblePhases: Float32Array = new Float32Array(0);
  private readonly BUBBLE_COUNT = 30;

  private sparklePoints: Points | null = null;
  private sparkleGeo: BufferGeometry | null = null;

  private corkMesh: Mesh | null = null;
  private readonly CORK_START_Y = -0.095;
  private readonly CORK_START_X = 0.09;

  private fishMesh: Mesh | null = null;

  private lineMesh: Line | null = null;

  constructor() {
    this.group = new THREE.Group();
    this.group.visible = false;
    this.createWater();
    this.createBubbles();
    this.createSparkles();
    this.createCork();
    this.createFish();
    this.createLine();
    this.createLight();
  }

  /* ─── Creación de objetos ────────────────────────────────── */

  private createWater(): void {
    const vert = /* glsl */`
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 pos = position;
        pos.z += sin(pos.x * 16.0 + uTime * 2.1) * 0.006;
        pos.z += sin(pos.x *  7.0 - uTime * 1.6 + pos.y * 9.0) * 0.004;
        pos.z += sin(pos.y * 13.0 + uTime * 2.8) * 0.003;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `;
    const frag = /* glsl */`
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float wave = sin(vUv.x * 26.0 + uTime * 4.0) * 0.5 + 0.5;
        float depth = vUv.y;
        vec3 deep    = vec3(0.012, 0.549, 0.773);
        vec3 light   = vec3(0.000, 0.737, 0.831);
        vec3 foam    = vec3(0.780, 0.950, 1.000);
        vec3 color   = mix(deep, light, depth * 0.75);
            color    = mix(color, foam, wave * 0.14);
        float alpha  = mix(0.68, 0.38, depth);
              alpha *= 0.9 + sin(uTime * 1.6 + vUv.x * 4.0) * 0.1;
        gl_FragColor = vec4(color, alpha);
      }
    `;

    const geo = new THREE.PlaneGeometry(1.0, 0.30, 32, 16);
    const mat = new THREE.ShaderMaterial({
      uniforms: this.waterUniforms,
      vertexShader: vert, fragmentShader: frag,
      transparent: true, side: THREE.DoubleSide, depthWrite: false,
    });
    this.waterMesh = new THREE.Mesh(geo, mat);
    this.waterMesh.position.set(0, -0.215, 0.001);
    this.group.add(this.waterMesh);

    /* capa de destellos en la superficie */
    const sv = /* glsl */`
      uniform float uTime; varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 pos = position;
        pos.z += sin(pos.x * 22.0 - uTime * 3.5) * 0.002;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `;
    const sf = /* glsl */`
      uniform float uTime; varying vec2 vUv;
      void main() {
        float g = pow(sin(vUv.x * 32.0 + uTime * 6.0) * 0.5 + 0.5, 4.0);
        gl_FragColor = vec4(0.9, 0.98, 1.0, g * 0.28);
      }
    `;
    const sgeo = new THREE.PlaneGeometry(1.0, 0.09, 32, 4);
    const smat = new THREE.ShaderMaterial({
      uniforms: { uTime: this.waterUniforms.uTime },
      vertexShader: sv, fragmentShader: sf,
      transparent: true, depthWrite: false,
    });
    this.shimmerMesh = new THREE.Mesh(sgeo, smat);
    this.shimmerMesh.position.set(0, -0.085, 0.0015);
    this.group.add(this.shimmerMesh);
  }

  private createBubbles(): void {
    const N = this.BUBBLE_COUNT;
    this.bubblePos = new Float32Array(N * 3);
    this.bubbleSpeeds = new Float32Array(N);
    this.bubblePhases = new Float32Array(N);

    for (let i = 0; i < N; i++) {
      this.bubblePos[i * 3    ] = (Math.random() - 0.5) * 0.65;
      this.bubblePos[i * 3 + 1] = -0.33 + Math.random() * 0.22;
      this.bubblePos[i * 3 + 2] = 0.004;
      this.bubbleSpeeds[i] = 0.0008 + Math.random() * 0.0018;
      this.bubblePhases[i]  = Math.random() * Math.PI * 2;
    }

    this.bubbleGeo = new THREE.BufferGeometry();
    this.bubbleGeo.setAttribute('position', new THREE.BufferAttribute(this.bubblePos, 3));

    const mat = new THREE.PointsMaterial({
      color: 0xaaddff, size: 0.013,
      transparent: true, opacity: 0.72,
      depthWrite: false, sizeAttenuation: true,
    });
    this.group.add(new THREE.Points(this.bubbleGeo, mat));
  }

  private createSparkles(): void {
    const N = 22;
    const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      /* zona de acción: alrededor de Benja sosteniendo la caña */
      pos[i * 3    ] = (Math.random() - 0.5) * 0.55;
      pos[i * 3 + 1] = -0.08 + Math.random() * 0.22;
      pos[i * 3 + 2] = 0.005;
    }
    this.sparkleGeo = new THREE.BufferGeometry();
    this.sparkleGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));

    const mat = new THREE.PointsMaterial({
      color: 0xffd700, size: 0.019,
      transparent: true, opacity: 0.85,
      depthWrite: false, sizeAttenuation: true,
    });
    this.sparklePoints = new THREE.Points(this.sparkleGeo, mat);
    this.group.add(this.sparklePoints);
  }

  private createCork(): void {
    const geo = new THREE.SphereGeometry(0.024, 10, 10);

    /* mitad superior roja, inferior blanca */
    const positions = geo.attributes['position'].array as Float32Array;
    const colors = new Float32Array(positions.length);
    for (let i = 0; i < positions.length; i += 3) {
      const y = positions[i + 1];
      if (y > 0) { colors[i]=0.85; colors[i+1]=0.10; colors[i+2]=0.10; }
      else        { colors[i]=1.00; colors[i+1]=1.00; colors[i+2]=1.00; }
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 90 });
    this.corkMesh = new THREE.Mesh(geo, mat);
    this.corkMesh.position.set(this.CORK_START_X, this.CORK_START_Y, 0.003);
    this.group.add(this.corkMesh);
  }

  private createFish(): void {
    /* EllipseCurve → ShapeGeometry (EllipseGeometry fue removido en r145+) */
    const curve = new THREE.EllipseCurve(0, 0, 0.072, 0.026, 0, Math.PI * 2, false, 0);
    const pts = curve.getPoints(12);
    const shape = new THREE.Shape(pts);
    const geo = new THREE.ShapeGeometry(shape);

    const mat = new THREE.MeshBasicMaterial({
      color: 0x005577, transparent: true, opacity: 0.28, side: THREE.DoubleSide,
    });
    this.fishMesh = new THREE.Mesh(geo, mat);
    this.fishMesh.position.set(-0.1, -0.27, 0.0005);
    this.group.add(this.fishMesh);

    /* ojo */
    const eye = new THREE.Mesh(
      new THREE.CircleGeometry(0.007, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 })
    );
    eye.position.set(0.052, 0.004, 0.0001);
    this.fishMesh.add(eye);
  }

  private createLine(): void {
    /* línea de pesca curvada hacia abajo (CatmullRom) */
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3( 0.18, 0.08, 0.002),
      new THREE.Vector3( 0.14, 0.00, 0.002),
      new THREE.Vector3( 0.09,-0.06, 0.002),
      new THREE.Vector3( this.CORK_START_X, this.CORK_START_Y, 0.002),
    ]);
    const points = curve.getPoints(20);
    const geo = new THREE.BufferGeometry().setFromPoints(points);
    const mat = new THREE.LineBasicMaterial({
      color: 0xffffff, transparent: true, opacity: 0.55,
    });
    this.lineMesh = new THREE.Line(geo, mat);
    this.group.add(this.lineMesh);
  }

  private createLight(): void {
    const light = new THREE.PointLight(0x00bcd4, 0.55, 0.9);
    light.position.set(0, -0.2, 0.12);
    this.group.add(light);
  }

  /* ─── Actualización por frame ────────────────────────────── */

  update(): void {
    if (!this.active) return;

    const now = performance.now();
    const dt = Math.min((now - this.lastMs) / 1000, 0.1);
    this.lastMs = now;
    this.animTime += dt;

    const t = this.animTime;
    const loop = t % 5.5;

    /* agua */
    this.waterUniforms.uTime.value = t;

    /* burbujas */
    if (this.bubbleGeo) {
      for (let i = 0; i < this.BUBBLE_COUNT; i++) {
        this.bubblePos[i * 3    ] += Math.sin(t * 2.2 + this.bubblePhases[i]) * 0.00025;
        this.bubblePos[i * 3 + 1] += this.bubbleSpeeds[i];
        if (this.bubblePos[i * 3 + 1] > -0.07) {
          this.bubblePos[i * 3    ] = (Math.random() - 0.5) * 0.65;
          this.bubblePos[i * 3 + 1] = -0.34;
        }
      }
      this.bubbleGeo.attributes['position'].needsUpdate = true;
    }

    /* destellos dorados */
    if (this.sparklePoints) {
      const m = this.sparklePoints.material as PointsMaterial;
      m.opacity = 0.55 + Math.sin(t * 3.2) * 0.3;
      this.sparklePoints.rotation.z = t * 0.06;
    }

    /* corcho: reposa → jalón → se hunde → reaparece */
    if (this.corkMesh) {
      if (loop < 1.4) {
        this.corkMesh.position.y = this.CORK_START_Y + Math.sin(loop * 2.8) * 0.007;
        this.corkMesh.rotation.z = Math.sin(loop * 3.5) * 0.08;
      } else if (loop < 2.6) {
        const p = (loop - 1.4) / 1.2;
        const ease = p * p * (3 - 2 * p);
        this.corkMesh.position.y = this.CORK_START_Y - ease * 0.09;
        this.corkMesh.rotation.z = ease * 0.5;
      } else if (loop < 4.5) {
        this.corkMesh.position.y = this.CORK_START_Y - 0.09 + Math.sin(loop * 4.0) * 0.012;
        this.corkMesh.rotation.z += 0.015;
      } else {
        const p = (loop - 4.5) / 1.0;
        this.corkMesh.position.y = (this.CORK_START_Y - 0.09) + p * 0.09;
        this.corkMesh.rotation.z *= 0.92;
      }
    }

    /* pez */
    if (this.fishMesh) {
      const nx = Math.sin(t * 0.72) * 0.26 - 0.04;
      this.fishMesh.position.x = nx;
      this.fishMesh.scale.x = nx >= 0 ? 1 : -1;
      (this.fishMesh.material as MeshBasicMaterial).opacity =
        0.18 + Math.abs(Math.sin(t * 0.55)) * 0.14;
    }

    /* línea: ajusta el extremo inferior al corcho */
    if (this.lineMesh && this.corkMesh) {
      const pts = (this.lineMesh.geometry as BufferGeometry)
        .attributes['position'].array as Float32Array;
      const last = pts.length - 3;
      pts[last    ] = this.corkMesh.position.x;
      pts[last + 1] = this.corkMesh.position.y;
      this.lineMesh.geometry.attributes['position'].needsUpdate = true;
    }
  }

  /* ─── Control ────────────────────────────────────────────── */

  resume(): void {
    this.active = true;
    this.lastMs = performance.now();
    this.group.visible = true;
  }

  pause(): void {
    this.active = false;
    this.group.visible = false;
  }

  getGroup(): Group { return this.group; }

  dispose(): void {
    this.group.traverse((child) => {
      const obj = child as Mesh | Points | Line;
      if ('geometry' in obj && obj.geometry) obj.geometry.dispose();
      if ('material' in obj && obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        (mats as Material[]).forEach((m) => m.dispose());
      }
    });
  }
}
