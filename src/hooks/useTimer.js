import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * Accurate countdown timer hook using wall-clock timestamps so tab switches
 * or render jitter do not drift the remaining seconds.
 */
export function useTimer({ initialSeconds, autoStart = false, onExpire }) {
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);
  const [isRunning, setIsRunning] = useState(autoStart);
  const endTimeRef = useRef(autoStart ? Date.now() + initialSeconds * 1000 : null);
  const onExpireRef = useRef(onExpire);
  const expiredFiredRef = useRef(false);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  const start = useCallback(
    (overrideSeconds) => {
      const target = typeof overrideSeconds === 'number' ? overrideSeconds : initialSeconds;
      expiredFiredRef.current = false;
      endTimeRef.current = Date.now() + target * 1000;
      setSecondsLeft(target);
      setIsRunning(true);
    },
    [initialSeconds]
  );

  const pause = useCallback(() => {
    if (!isRunning) return;
    if (endTimeRef.current) {
      const remaining = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
      setSecondsLeft(remaining);
    }
    setIsRunning(false);
  }, [isRunning]);

  const reset = useCallback(
    (newSeconds = initialSeconds, shouldRun = false) => {
      expiredFiredRef.current = false;
      setSecondsLeft(newSeconds);
      if (shouldRun) {
        endTimeRef.current = Date.now() + newSeconds * 1000;
        setIsRunning(true);
      } else {
        endTimeRef.current = null;
        setIsRunning(false);
      }
    },
    [initialSeconds]
  );

  useEffect(() => {
    if (!isRunning) return undefined;

    const tick = () => {
      if (!endTimeRef.current) return;
      const msLeft = endTimeRef.current - Date.now();
      const nextSeconds = Math.max(0, Math.ceil(msLeft / 1000));
      setSecondsLeft(nextSeconds);

      if (msLeft <= 0 && !expiredFiredRef.current) {
        expiredFiredRef.current = true;
        setIsRunning(false);
        if (onExpireRef.current) {
          onExpireRef.current();
        }
      }
    };

    tick();
    const intervalId = window.setInterval(tick, 250);
    return () => window.clearInterval(intervalId);
  }, [isRunning]);

  return {
    secondsLeft,
    isRunning,
    start,
    pause,
    reset,
  };
}
