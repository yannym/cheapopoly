class SoundFX {
  private ctx: AudioContext | null = null;
  public muted = false;

  private getCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'square',
    gainVal = 0.045,
    delay = 0
  ) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  roll() {
    this.tone(240, 0.045, 'square', 0.04, 0);
    this.tone(320, 0.045, 'square', 0.04, 0.055);
    this.tone(440, 0.06, 'triangle', 0.05, 0.11);
  }

  step() {
    this.tone(587.33, 0.03, 'square', 0.025, 0);
  }

  card() {
    this.tone(392, 0.07, 'triangle', 0.05, 0);
    this.tone(587.33, 0.11, 'triangle', 0.05, 0.06);
  }

  buy() {
    this.tone(523.25, 0.08, 'square', 0.04, 0);
    this.tone(659.25, 0.08, 'square', 0.04, 0.07);
    this.tone(783.99, 0.13, 'triangle', 0.05, 0.14);
  }

  passGo() {
    // Bright 32-bit ascending fanfare
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      this.tone(f, 0.1, 'square', 0.04, idx * 0.065);
    });
  }

  rentReceived() {
    // Crisp triple coin register chime
    this.tone(987.77, 0.06, 'square', 0.04, 0);
    this.tone(1318.51, 0.08, 'square', 0.04, 0.055);
    this.tone(1567.98, 0.14, 'triangle', 0.05, 0.11);
  }

  rentPaid() {
    this.tone(246.94, 0.1, 'sawtooth', 0.035, 0);
    this.tone(185.0, 0.16, 'sawtooth', 0.035, 0.09);
  }

  cash() {
    this.tone(784, 0.07, 'square', 0.035, 0);
    this.tone(1046.5, 0.11, 'triangle', 0.045, 0.06);
  }

  jail() {
    this.tone(196, 0.15, 'sawtooth', 0.045, 0);
    this.tone(146.83, 0.22, 'sawtooth', 0.045, 0.11);
  }

  win() {
    [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, idx) => {
      this.tone(f, 0.18, 'square', 0.045, idx * 0.09);
    });
  }
}

export const soundFx = new SoundFX();
