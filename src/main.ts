import '@fontsource/nunito/400.css';
import '@fontsource/nunito/600.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import '@fontsource/nunito/900.css';
import { ARExperience } from './ar/ARExperience';
import { ImmersivePlayer } from './ar/ImmersivePlayer';
import { SimulationMode } from './simulation/SimulationMode';
import { getDefaultClient, ClientConfig } from './clients/index';

type AppState = 'splash' | 'loading' | 'denied' | 'ar' | 'simulation' | 'error';

class App {
  private state: AppState = 'splash';
  private ar: ARExperience | null = null;
  private immersivePlayer: ImmersivePlayer | null = null;
  private sim: SimulationMode | null = null;
  private readonly params = new URLSearchParams(location.search);
  private readonly characterMode = ['3d','flow','cuento'].includes(
    this.params.get('modo') ?? 'cuento'
  );
  private readonly clientConfig: ClientConfig | undefined = (() => {
    const mode = this.params.get('modo') ?? '';
    return ['3d','flow','video'].includes(mode)
      ? undefined : getDefaultClient();
  })();
  private soundEnabled = this.characterMode;

  private screens: Record<string, HTMLElement> = {};
  private scanIndicator!: HTMLElement;
  private scanCorners!: HTMLElement;
  private foundBadge!: HTMLElement;
  private loadingText!: HTMLElement;
  private errorMsg!: HTMLElement;
  private soundBtns: HTMLButtonElement[] = [];

  init(): void {
    this.cacheElements();
    this.bindEvents();
    this.applyScanFrame();
    document.querySelectorAll<HTMLElement>('.only-3d').forEach(el => { el.hidden = !this.characterMode; });
    const modeLink = document.getElementById('btn-mode') as HTMLAnchorElement | null;
    if (modeLink && this.characterMode) { modeLink.href = './?modo=video'; modeLink.textContent = 'Volver a la experiencia de video'; }
    this.updateSoundButton();
    this.setState('splash');
  }

  private cacheElements(): void {
    ['splash-screen','denied-screen','ar-screen','sim-screen',
     'error-screen','loading-screen'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) this.screens[id] = el;
    });
    this.scanIndicator = document.getElementById('scan-indicator')!;
    this.scanCorners   = document.getElementById('scan-corners')!;
    this.foundBadge    = document.getElementById('found-badge')!;
    this.loadingText   = document.getElementById('loading-text')!;
    this.errorMsg      = document.getElementById('error-message')!;
    this.soundBtns     = [...document.querySelectorAll<HTMLButtonElement>('.btn-sound')];
  }

  /** Adapts the scan frame aspect ratio to the book's printed marker. */
  private applyScanFrame(): void {
    const aspect = this.clientConfig?.markerAspect;
    if (aspect && this.scanCorners) {
      const [w, h] = aspect;
      this.scanCorners.style.setProperty('--scan-w', String(w));
      this.scanCorners.style.setProperty('--scan-h', String(h));
    }
  }

  private bindEvents(): void {
    this.on('btn-activate',   () => this.requestCameraAndStart());
    this.on('btn-simulate',   () => this.startSimulation());
    this.on('btn-retry',                () => this.requestCameraAndStart());
    this.on('btn-simulate-from-denied', () => this.startSimulation());
    this.on('btn-exit-ar',  () => this.stopAR());
    this.on('btn-exit-sim', () => this.stopSimulation());
    this.on('btn-error-back', () => this.setState('splash'));
    this.on('btn-greet-ar', () => this.replayGreeting());
    this.on('btn-greet-sim', () => this.replayGreeting());
    this.soundBtns.forEach((btn) => btn.addEventListener('click', () => this.toggleSound()));
  }

  private on(id: string, fn: () => void): void {
    document.getElementById(id)?.addEventListener('click', fn);
  }

  private checkWebGL(): boolean {
    try {
      const canvas = document.createElement('canvas');
      return !!(canvas.getContext('webgl2') || canvas.getContext('webgl'));
    } catch { return false; }
  }

  private setState(newState: AppState): void {
    this.state = newState;
    Object.values(this.screens).forEach((el) => el.classList.remove('active'));
    switch (newState) {
      case 'splash':     this.screens['splash-screen']?.classList.add('active');  break;
      case 'loading':    this.screens['loading-screen']?.classList.add('active'); break;
      case 'denied':     this.screens['denied-screen']?.classList.add('active');  break;
      case 'ar':
        this.screens['ar-screen']?.classList.add('active');
        this.showScanning(true);
        break;
      case 'simulation': this.screens['sim-screen']?.classList.add('active');     break;
      case 'error':      this.screens['error-screen']?.classList.add('active');   break;
    }
  }

  private async requestCameraAndStart(): Promise<void> {
    if (!this.checkWebGL()) {
      this.showError(
        'WebGL no está disponible en este navegador.<br>' +
        'La experiencia AR requiere WebGL activo.<br><br>' +
        '<strong>En Chrome (PC):</strong> activá la aceleración por hardware en<br>' +
        '<code>chrome://settings/system</code> y reiniciá Chrome.<br><br>' +
        'En el celular este problema no ocurre normalmente.<br>' +
        'Podés usar <em>Ver demo sin cámara</em> para previsualizar en este equipo.'
      );
      return;
    }

    const mindExists = await this.checkMindFile();
    if (!mindExists) {
      const mindFile = this.clientConfig ? this.clientConfig.mindFile : './assets/markers/pagina-05.mind';
      this.showError(
        `El archivo de marcador <code>${mindFile}</code> no se encontró.<br>` +
        'Abrí <strong>/tools/compile-marker.html</strong> para generarlo ' +
        'y copialo a la carpeta correspondiente.'
      );
      return;
    }

    this.setLoadingText('Iniciando cámara…');
    this.setState('loading');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      stream.getTracks().forEach((t) => t.stop());
    } catch {
      this.setState('denied');
      return;
    }

    this.setLoadingText('Cargando experiencia AR…');

    try {
      const hasImmersive = this.clientConfig?.targets.some(t =>
        (t.playbackMode ?? this.clientConfig?.playbackMode) === 'immersive'
      );

      if (hasImmersive) {
        this.immersivePlayer = new ImmersivePlayer();
        this.immersivePlayer.setMuted(!this.soundEnabled);
        this.immersivePlayer.onClose = () => {
          this.showScanning(true);
          this.foundBadge.classList.add('hidden');
        };
      }

      const container = document.getElementById('mindar-container')!;
      this.ar = new ARExperience(container, {
        onTargetFound: (idx) => {
          const target = this.clientConfig?.targets[idx];
          const mode = target?.playbackMode ?? this.clientConfig?.playbackMode;

          if (mode === 'immersive' && target) {
            this.showScanning(false);
            this.foundBadge.classList.add('hidden');
            this.immersivePlayer?.show(target.videoSrc);
          } else {
            if (this.immersivePlayer?.isPlaying()) {
              this.immersivePlayer.hide();
            }
            this.showScanning(false);
            this.showFoundBadge();
          }
        },
        onTargetLost: (idx) => {
          const target = this.clientConfig?.targets[idx];
          const mode = target?.playbackMode ?? this.clientConfig?.playbackMode;

          if (mode !== 'immersive' && !this.immersivePlayer?.isPlaying()) {
            this.showScanning(true);
            this.foundBadge.classList.add('hidden');
          }
        },
        onError: (err) => this.showError(err.message),
      }, this.characterMode, this.clientConfig);

      this.ar.setMuted(!this.soundEnabled);
      this.setState('ar');
      await this.ar.start();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('denied')) {
        this.setState('denied');
      } else {
        this.showError('No se pudo iniciar la experiencia AR.<br><small>' + msg + '</small>');
      }
    }
  }

  private stopAR(): void {
    this.immersivePlayer?.dispose();
    this.immersivePlayer = null;
    this.ar?.stop();
    this.ar = null;
    const c = document.getElementById('mindar-container');
    if (c) c.innerHTML = '';
    this.setState('splash');
  }

  private startSimulation(): void {
    if (!this.checkWebGL()) {
      this.showError(
        'WebGL no está disponible en este navegador.<br>' +
        'El modo simulación requiere WebGL activo.<br><br>' +
        '<strong>En Chrome (PC):</strong> activá la aceleración por hardware en<br>' +
        '<code>chrome://settings/system</code> y reiniciá Chrome.'
      );
      return;
    }
    this.setState('simulation');
    const container = document.getElementById('sim-container')!;
    this.sim = new SimulationMode(container, this.characterMode);
    this.sim.setMuted(!this.soundEnabled);
    this.sim.start();
  }

  private stopSimulation(): void {
    this.sim?.stop();
    this.sim = null;
    const c = document.getElementById('sim-container');
    if (c) c.innerHTML = '';
    this.setState('splash');
  }

  private showScanning(active: boolean): void {
    this.scanIndicator?.classList.toggle('hidden', !active);
  }

  private showFoundBadge(): void {
    this.foundBadge.classList.remove('hidden');
    setTimeout(() => {
      if (this.state === 'ar') this.foundBadge.classList.add('hidden');
    }, 2500);
  }

  private replayGreeting(): void {
    if (!this.soundEnabled) { this.toggleSound(); return; }
    this.ar?.replayGreeting();
    this.sim?.replayGreeting();
  }

  private toggleSound(): void {
    this.soundEnabled = !this.soundEnabled;
    this.updateSoundButton();
    this.ar?.setMuted(!this.soundEnabled);
    this.immersivePlayer?.setMuted(!this.soundEnabled);
    this.sim?.setMuted(!this.soundEnabled);
  }

  private updateSoundButton(): void {
    const icon  = this.soundEnabled ? '🔊' : '🔇';
    const title = this.soundEnabled ? 'Silenciar' : 'Activar sonido';
    this.soundBtns.forEach((btn) => { btn.textContent = icon; btn.title = title; });
  }

  private setLoadingText(text: string): void {
    if (this.loadingText) this.loadingText.textContent = text;
  }

  private showError(html: string): void {
    if (this.errorMsg) this.errorMsg.innerHTML = html;
    this.setState('error');
  }

  private async checkMindFile(): Promise<boolean> {
    const mindFile = this.clientConfig
      ? this.clientConfig.mindFile
      : './assets/markers/pagina-05.mind';
    try {
      const res = await fetch(mindFile, { method: 'HEAD' });
      return res.ok && !res.headers.get('content-type')?.includes('text/html');
    } catch { return false; }
  }
}

document.addEventListener('DOMContentLoaded', () => { new App().init(); });
