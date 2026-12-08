/**
 * Declaraciones globales para las bibliotecas cargadas via CDN:
 *   mind-ar@1.2.5 — mindar-image-three.prod.js
 *   Three.js r140+ (empaquetado dentro de MindAR)
 *
 * Los tipos de Three.js se toman de @types/three (devDependency).
 * En tiempo de ejecución provienen de window.THREE del CDN.
 *
 * Patrón de uso:
 *   - `new THREE.Scene()` etc.  →  usa el global (CDN) en runtime
 *   - `import type { Scene } from 'three'`  →  anotaciones de tipo
 */

import type * as _THREE from 'three';

declare global {

  /* ── Three.js global (inyectado por el bundle de MindAR) ── */
  const THREE: typeof _THREE;

  /* ── MindAR Image Tracking ──────────────────────────────── */
  namespace MINDAR {
    namespace IMAGE {

      interface MindARThreeOptions {
        container: HTMLElement;
        imageTargetSrc: string;
        maxTrack?: number;
        uiLoading?: string;
        uiScanning?: string;
        uiError?: string;
        /** One euro filter — min cutoff frequency (default 0.001) */
        filterMinCF?: number;
        /** One euro filter — beta (default 1000) */
        filterBeta?: number;
        /** Frames without detection before targetLost fires (default 5) */
        missTolerance?: number;
        /** Warm-up frames before targetFound fires (default 5) */
        warmupTolerance?: number;
      }

      interface AnchorEntity {
        group: _THREE.Group;
        onTargetFound: (() => void) | null;
        onTargetLost: (() => void) | null;
      }

      class MindARThree {
        constructor(options: MindARThreeOptions);
        renderer: _THREE.WebGLRenderer;
        scene: _THREE.Scene;
        camera: _THREE.PerspectiveCamera;
        start(): Promise<void>;
        stop(): void;
        addAnchor(targetIndex: number): AnchorEntity;
      }

      /* Compilador (mindar-image.prod.js — usado en compile-marker.html) */
      class Compiler {
        compileImageTargets(
          images: HTMLImageElement[],
          onProgress?: (progress: number) => void
        ): Promise<void>;
        exportData(): Promise<ArrayBuffer>;
      }
    }
  }
}

export {};
