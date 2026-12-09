import { useEffect, useRef } from 'react';

export function formatDurationClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs > 0) {
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}

export function formatDurationReadable(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) return `${hrs}h ${mins}m ${secs}s`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}

export function suggestDurationMinutes(questionCount: number): number {
  // Authentic GATE pace is ~2.75 minutes per question (65 Qs = 180 min)
  return Math.max(5, Math.ceil(questionCount * 2.5));
}

interface UseExamTimerOptions {
  active: boolean;
  isPaused: boolean;
  remainingSeconds: number;
  onTick: (nextSeconds: number) => void;
  onTimeUp: () => void;
}

export function useExamTimer({
  active,
  isPaused,
  remainingSeconds,
  onTick,
  onTimeUp,
}: UseExamTimerOptions): void {
  const remainingRef = useRef(remainingSeconds);
  const onTickRef = useRef(onTick);
  const onTimeUpRef = useRef(onTimeUp);
  const expiredFiredRef = useRef(false);

  remainingRef.current = remainingSeconds;
  onTickRef.current = onTick;
  onTimeUpRef.current = onTimeUp;

  useEffect(() => {
    if (remainingSeconds > 0) {
      expiredFiredRef.current = false;
    }
  }, [remainingSeconds]);

  useEffect(() => {
    if (!active || isPaused) return;
    if (remainingRef.current <= 0) {
      if (!expiredFiredRef.current) {
        expiredFiredRef.current = true;
        onTimeUpRef.current();
      }
      return;
    }

    let lastStamp = Date.now();
    const id = window.setInterval(() => {
      const now = Date.now();
      const elapsedSec = Math.floor((now - lastStamp) / 1000);
      if (elapsedSec < 1) return;
      lastStamp += elapsedSec * 1000;
      const next = Math.max(0, remainingRef.current - elapsedSec);
      remainingRef.current = next;
      onTickRef.current(next);
      if (next === 0 && !expiredFiredRef.current) {
        expiredFiredRef.current = true;
        onTimeUpRef.current();
      }
    }, 250);

    return () => window.clearInterval(id);
  }, [active, isPaused]);
}
