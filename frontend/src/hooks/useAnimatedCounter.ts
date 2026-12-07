import { useEffect, useState } from 'react';

export function useAnimatedCounter(
  target: number,
  durationMs = 750,
  disabled = false
): number {
  const [displayValue, setDisplayValue] = useState<number>(disabled ? target : 0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (disabled || prefersReduced) {
      setDisplayValue(target);
      return;
    }

    let frameId = 0;
    const startValue = displayValue;
    const delta = target - startValue;
    if (delta === 0) return;

    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(startValue + delta * eased));
      if (progress < 1) {
        frameId = window.requestAnimationFrame(step);
      }
    };

    frameId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(frameId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, durationMs, disabled]);

  return displayValue;
}
