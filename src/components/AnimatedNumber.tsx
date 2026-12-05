import React, { useEffect, useRef, useState } from 'react';

interface AnimatedNumberProps {
  value: number;
  durationMs?: number;
  format: (n: number) => string;
  className?: string;
}

/**
 * Smooth ease-out rolling numeric display so live sustainability and CAD ROI
 * figures animate fluidly as strokes are sketched.
 */
export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({
  value,
  durationMs = 340,
  format,
  className = '',
}) => {
  const [display, setDisplay] = useState(value);
  const fromRef = useRef(value);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const startVal = fromRef.current;
    if (Math.abs(value - startVal) < 1e-6) {
      setDisplay(value);
      return;
    }

    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      // Cubic ease-out for crisp, snappy settling
      const eased = 1 - Math.pow(1 - t, 3);
      const current = startVal + (value - startVal) * eased;
      setDisplay(current);
      fromRef.current = current;

      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        setDisplay(value);
        fromRef.current = value;
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [value, durationMs]);

  return <span className={`tabular-nums ${className}`}>{format(display)}</span>;
};
