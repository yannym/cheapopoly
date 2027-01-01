import { useCallback, useEffect, useRef, useState } from 'react';

interface GyroTiltState {
  tiltX: number;
  tiltY: number;
  sheenX: number;
  sheenY: number;
  gyroSupported: boolean;
  gyroActive: boolean;
  toggleGyro: () => Promise<void>;
}

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

export function useGyroTilt(): GyroTiltState {
  const [tilt, setTilt] = useState({ tiltX: 0, tiltY: 0, sheenX: 50, sheenY: 35 });
  const [gyroActive, setGyroActive] = useState(false);
  const baselineRef = useRef<{ beta: number; gamma: number } | null>(null);

  const gyroSupported =
    typeof window !== 'undefined' && typeof window.DeviceOrientationEvent !== 'undefined';

  // Auto-enable gyro on non-iOS devices that don't require permission prompt
  useEffect(() => {
    if (!gyroSupported) return;
    const DOE = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof DOE.requestPermission !== 'function') {
      // Android / non-iOS devices allow direct listener; activates once valid orientation arrives
      const probe = (e: DeviceOrientationEvent) => {
        if (e.beta !== null && e.gamma !== null) {
          setGyroActive(true);
          window.removeEventListener('deviceorientation', probe);
        }
      };
      window.addEventListener('deviceorientation', probe);
      return () => window.removeEventListener('deviceorientation', probe);
    }
  }, [gyroSupported]);

  // DeviceOrientation listener when gyro is active
  useEffect(() => {
    if (!gyroActive) return;
    baselineRef.current = null;

    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (e.beta === null || e.gamma === null) return;
      if (!baselineRef.current) {
        baselineRef.current = { beta: e.beta, gamma: e.gamma };
      }
      const dBeta = clamp(e.beta - baselineRef.current.beta, -28, 28);
      const dGamma = clamp(e.gamma - baselineRef.current.gamma, -28, 28);
      const tiltX = clamp(-dBeta * 0.34, -9, 9);
      const tiltY = clamp(dGamma * 0.34, -9, 9);
      const sheenX = clamp(50 + dGamma * 1.4, 10, 90);
      const sheenY = clamp(40 + dBeta * 1.4, 10, 90);
      setTilt({ tiltX, tiltY, sheenX, sheenY });
    };

    window.addEventListener('deviceorientation', handleOrientation);
    return () => window.removeEventListener('deviceorientation', handleOrientation);
  }, [gyroActive]);

  // Smooth desktop mouse parallax when gyro is off
  useEffect(() => {
    if (gyroActive || typeof window === 'undefined') return;
    const handlePointer = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      setTilt({
        tiltX: clamp(-ny * 4.5, -5, 5),
        tiltY: clamp(nx * 4.5, -5, 5),
        sheenX: clamp(50 + nx * 32, 12, 88),
        sheenY: clamp(40 + ny * 28, 12, 88),
      });
    };
    window.addEventListener('pointermove', handlePointer, { passive: true });
    return () => window.removeEventListener('pointermove', handlePointer);
  }, [gyroActive]);

  const toggleGyro = useCallback(async () => {
    if (gyroActive) {
      setGyroActive(false);
      setTilt({ tiltX: 0, tiltY: 0, sheenX: 50, sheenY: 35 });
      return;
    }
    const DOE = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof DOE?.requestPermission === 'function') {
      try {
        const res = await DOE.requestPermission();
        if (res === 'granted') {
          setGyroActive(true);
        }
      } catch {
        // Permission dismissed or denied
      }
    } else if (gyroSupported) {
      setGyroActive(true);
    }
  }, [gyroActive, gyroSupported]);

  return {
    ...tilt,
    gyroSupported,
    gyroActive,
    toggleGyro,
  };
}
