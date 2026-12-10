/** Reproductor de video inmersivo a pantalla completa (HTML puro, sin Three.js). */
export class ImmersivePlayer {
  private el: HTMLElement;
  private videoEl: HTMLVideoElement;
  private muted = false;
  private currentSrc = '';
  private playing = false;

  onClose?: () => void;

  constructor() {
    this.el = document.createElement('div');
    this.el.className = 'immersive-player';
    this.el.innerHTML = `
      <video class="immersive-video" playsinline webkit-playsinline preload="auto"></video>
      <div class="immersive-controls">
        <button class="immersive-btn" data-action="sound" aria-label="Sonido">🔇</button>
        <button class="immersive-btn" data-action="replay" aria-label="Repetir">↺</button>
        <button class="immersive-btn immersive-close" data-action="close" aria-label="Cerrar">✕</button>
      </div>
    `;
    this.videoEl = this.el.querySelector('video')!;
    this.el.querySelectorAll('[data-action]').forEach(btn => {
      btn.addEventListener('click', (e) => this.handleControl((e.currentTarget as HTMLElement).dataset.action!));
    });

    // Auto-hide controls
    let hideTimer: ReturnType<typeof setTimeout>;
    const showControls = () => {
      this.el.querySelector('.immersive-controls')!.classList.remove('hidden-controls');
      clearTimeout(hideTimer);
      hideTimer = setTimeout(() => {
        this.el.querySelector('.immersive-controls')!.classList.add('hidden-controls');
      }, 3000);
    };
    this.el.addEventListener('pointerdown', showControls);
    showControls();

    document.body.appendChild(this.el);
    this.el.style.display = 'none';
  }

  private handleControl(action: string): void {
    if (action === 'close') {
      this.hide();
      this.onClose?.();
    } else if (action === 'replay') {
      this.videoEl.currentTime = 0;
      this.videoEl.play().catch(() => {});
    } else if (action === 'sound') {
      this.muted = !this.muted;
      this.videoEl.muted = this.muted;
      const btn = this.el.querySelector('[data-action="sound"]')!;
      btn.textContent = this.muted ? '🔇' : '🔊';
    }
  }

  show(videoSrc: string): void {
    if (this.playing && this.currentSrc === videoSrc) return;
    this.currentSrc = videoSrc;
    this.playing = true;
    this.el.style.display = 'flex';
    requestAnimationFrame(() => this.el.classList.add('immersive-visible'));

    if (this.videoEl.src !== new URL(videoSrc, location.href).href) {
      this.videoEl.src = videoSrc;
    }
    this.videoEl.muted = this.muted;
    this.videoEl.currentTime = 0;
    this.videoEl.play().catch(() => {
      this.videoEl.muted = true;
      this.videoEl.play().catch(() => {});
    });
  }

  hide(): void {
    this.playing = false;
    this.currentSrc = '';
    this.el.classList.remove('immersive-visible');
    this.videoEl.pause();
    setTimeout(() => { if (!this.playing) this.el.style.display = 'none'; }, 300);
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.videoEl.muted = muted;
    const btn = this.el.querySelector('[data-action="sound"]');
    if (btn) btn.textContent = muted ? '🔇' : '🔊';
  }

  isPlaying(): boolean { return this.playing; }

  dispose(): void {
    this.hide();
    this.el.parentNode?.removeChild(this.el);
  }
}
