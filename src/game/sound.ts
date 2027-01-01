class SoundFX {
  private ctx: AudioContext | null = null;
  public muted = false;

  private getCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(freq: number, duration: number, type: OscillatorType = 'sine', gainVal = 0.06, delay = 0) {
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
    this.tone(240, 0.06, 'triangle', 0.06, 0);
    this.tone(310, 0.06, 'triangle', 0.06, 0.06);
    this.tone(420, 0.08, 'triangle', 0.05, 0.12);
  }

  buy() {
    this.tone(523.25, 0.09, 'sine', 0.07, 0);
    this.tone(659.25, 0.14, 'sine', 0.07, 0.07);
  }

  cash() {
    this.tone(784, 0.08, 'sine', 0.05, 0);
    this.tone(1046.5, 0.12, 'sine', 0.05, 0.06);
  }

  jail() {
    this.tone(190, 0.18, 'sawtooth', 0.05, 0);
    this.tone(140, 0.25, 'sawtooth', 0.05, 0.12);
  }

  win() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      this.tone(f, 0.22, 'triangle', 0.07, idx * 0.1);
    });
  }
}

export const soundFx = new SoundFX();
