import { ARExperience } from './ar/ARExperience';
import { SimulationMode } from './simulation/SimulationMode';

/* ──────────────────────────────────────────────────────────────
   Estados de la app
────────────────────────────────────────────────────────────── */
type AppState =
  | 'splash'
  | 'loading'
  | 'denied'
  | 'ar'
  | 'simulation'
  | 'error';

/* ──────────────────────────────────────────────────────────────
   Clase principal
────────────────────────────────────────────────────────────── */
class App {
  private state: AppState = 'splash';
  private ar: ARExperience | null = null;
  private sim: SimulationMode | null = null;
  private soundEnabled = true;

  /* ── Elementos del DOM ─────────────────────────────────── */
  private screens: Record<string, HTMLElement> = {};
  private scanIndicator!: HTMLElement;
  private foundBadge!: HTMLElement;
  private loadingText!: HTMLElement;
  private errorMsg!: HTMLElement;
  private btnSound!: HTMLButtonElement;

  /* ── Init ──────────────────────────────────────────────── */
  init(): void {
    this.cacheElements();
    this.bindEvents();
    this.setState('splash');
  }

  private cacheElements(): void {
    ['splash-screen','denied-screen','ar-screen','sim-screen',
     'error-screen','loading-screen'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) this.screens[id] = el;
    });
    this.scanIndicator = document.getElementById('scan-indicator')!;
    this.foundBadge    = document.getElementById('found-badge')!;
    this.loadingText   = document.getElementById('loading-text')!;
    this.errorMsg      = document.getElementById('error-message')!;
    this.btnSound      = document.getElementById('btn-sound') as HTMLButtonElement;
  }

  private bindEvents(): void {
    /* splash */
    this.on('btn-activate',   () => this.requestCameraAndStart());
    this.on('btn-simulate',   () => this.startSimulation());

    /* denied */
    this.on('btn-retry',                () => this.requestCameraAndStart());
    this.on('btn-simulate-from-denied', () => this.startSimulation());

    /* AR controles */
    this.on('btn-exit-ar', () => this.stopAR());
    this.on('btn-sound',   () => this.toggleSound());

    /* simulation */
    this.on('btn-exit-sim', () => this.stopSimulation());

    /* error */
    this.on('btn-error-back', () => this.setState('splash'));
  }

  private on(id: string, fn: () => void): void {
    document.getElementById(id)?.addEventListener('click', fn);
  }

  /* ── Gestión de estado ─────────────────────────────────── */
  private setState(newState: AppState): void {
    this.state = newState;

    /* ocultar todas las pantallas */
    Object.values(this.screens).forEach((el) => el.classList.remove('active'));

    switch (newState) {
      case 'splash':
        this.screens['splash-screen']?.classList.add('active');
        break;
      case 'loading':
        this.screens['loading-screen']?.classList.add('active');
        break;
      case 'denied':
        this.screens['denied-screen']?.classList.add('active');
        break;
      case 'ar':
        this.screens['ar-screen']?.classList.add('active');
        this.showScanning(true);
        break;
      case 'simulation':
        this.screens['sim-screen']?.classList.add('active');
        break;
      case 'error':
        this.screens['error-screen']?.classList.add('active');
        break;
    }
  }

  /* ── Cámara y AR ───────────────────────────────────────── */
  private async requestCameraAndStart(): Promise<void> {
    /* verificar que el archivo .mind existe antes de iniciar */
    const mindExists = await this.checkMindFile();
    if (!mindExists) {
      this.showError(
        'El archivo de marcador (pagina-05.mind) no se encontró.<br>' +
        'Abrí <strong>tools/compile-marker.html</strong> en un navegador ' +
        'para generarlo y copialo a <code>public/assets/markers/</code>.'
      );
      return;
    }

    this.setLoadingText('Iniciando cámara…');
    this.setState('loading');

    try {
      /* solicitar permiso de cámara explícitamente */
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      stream.getTracks().forEach((t) => t.stop()); /* liberar inmediatamente */
    } catch {
      this.setState('denied');
      return;
    }

    this.setLoadingText('Cargando experiencia AR…');

    try {
      const container = document.getElementById('mindar-container')!;
      this.ar = new ARExperience(container, {
        onTargetFound: () => {
          this.showScanning(false);
          this.showFoundBadge();
        },
        onTargetLost: () => {
          this.showScanning(true);
          this.foundBadge.classList.add('hidden');
        },
        onError: (err) => {
          this.showError(err.message);
        },
      });

      await this.ar.start();
      this.setState('ar');
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      /* cámara denegada */
      if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('denied')) {
        this.setState('denied');
      } else {
        this.showError('No se pudo iniciar la experiencia AR.<br><small>' + msg + '</small>');
      }
    }
  }

  private stopAR(): void {
    this.ar?.stop();
    this.ar = null;
    /* limpiar el contenedor */
    const c = document.getElementById('mindar-container');
    if (c) c.innerHTML = '';
    this.setState('splash');
  }

  /* ── Simulación ────────────────────────────────────────── */
  private startSimulation(): void {
    this.setState('simulation');
    const container = document.getElementById('sim-container')!;
    this.sim = new SimulationMode(container);
    this.sim.start();
  }

  private stopSimulation(): void {
    this.sim?.stop();
    this.sim = null;
    /* limpiar el canvas */
    const c = document.getElementById('sim-container');
    if (c) c.innerHTML = '';
    this.setState('splash');
  }

  /* ── Helpers de UI ─────────────────────────────────────── */
  private showScanning(active: boolean): void {
    this.scanIndicator?.classList.toggle('hidden', !active);
  }

  private showFoundBadge(): void {
    this.foundBadge.classList.remove('hidden');
    setTimeout(() => {
      if (this.state === 'ar') this.foundBadge.classList.add('hidden');
    }, 2500);
  }

  private toggleSound(): void {
    this.soundEnabled = !this.soundEnabled;
    this.btnSound.textContent = this.soundEnabled ? '🔊' : '🔇';
  }

  private setLoadingText(text: string): void {
    if (this.loadingText) this.loadingText.textContent = text;
  }

  private showError(html: string): void {
    if (this.errorMsg) this.errorMsg.innerHTML = html;
    this.setState('error');
  }

  /* Verifica si el .mind file está disponible */
  private async checkMindFile(): Promise<boolean> {
    try {
      const res = await fetch('/assets/markers/pagina-05.mind', { method: 'HEAD' });
      return res.ok;
    } catch {
      return false;
    }
  }
}

/* ── Bootstrap ─────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  const app = new App();
  app.init();
});
