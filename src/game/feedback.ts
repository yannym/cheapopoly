import { soundFx } from './sound';

function vibrate(pattern: number | number[]) {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore if vibration blocked
    }
  }
}

export const feedbackFx = {
  roll() {
    vibrate([15, 25, 15]);
    soundFx.roll();
  },
  step() {
    vibrate(8);
    soundFx.step();
  },
  passGo() {
    vibrate([25, 45, 35, 45, 50]);
    soundFx.passGo();
  },
  rentReceived() {
    vibrate([25, 30, 25, 30, 60]);
    soundFx.rentReceived();
  },
  rentPaid() {
    vibrate([70]);
    soundFx.rentPaid();
  },
  buy() {
    vibrate([30]);
    soundFx.buy();
  },
  card() {
    vibrate([18, 25]);
    soundFx.card();
  },
  jail() {
    vibrate([80, 40, 80]);
    soundFx.jail();
  },
  cash() {
    vibrate([20]);
    soundFx.cash();
  },
  win() {
    vibrate([40, 40, 40, 40, 100]);
    soundFx.win();
  },
};
