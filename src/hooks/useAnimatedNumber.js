import { useEffect, useRef, useState } from 'react';

/**
 * Smoothly animates a numeric value using ease-out cubic interpolation.
 */
export function useAnimatedNumber(target, duration = 480) {
  const [display, setDisplay] = useState(target);
  const currentRef = useRef(target);

  useEffect(() => {
    const startVal = currentRef.current;
    const endVal = Number.isFinite(target) ? target : 0;

    if (startVal === endVal) {
      setDisplay(endVal);
      return;
    }

    let rafId = null;
    const startTime = performance.now();

    const step = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - t, 3);
      const nextVal = Math.round(startVal + (endVal - startVal) * eased);
      currentRef.current = nextVal;
      setDisplay(nextVal);

      if (t < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        currentRef.current = endVal;
        setDisplay(endVal);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [target, duration]);

  return display;
}
