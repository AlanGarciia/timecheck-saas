import { useState, useEffect } from 'react';

export function useLiveTimer(since: string | null): number {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!since) {
      setElapsed(0);
      return;
    }
    const start = new Date(since).getTime();
    const tick = () => setElapsed(Math.floor((Date.now() - start) / 1000));
    tick(); // valor inicial inmediato
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [since]);

  return elapsed;
}

// Formatea minutos totales como "Xh Ym"
export function formatMinutes(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${h}h ${m}m`;
}

// Formatea segundos como cronómetro "HH:MM:SS"
export function formatStopwatch(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return [h, m, s].map((n) => String(n).padStart(2, '0')).join(':');
}