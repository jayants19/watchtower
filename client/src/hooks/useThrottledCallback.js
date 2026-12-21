import { useCallback, useEffect, useRef } from 'react';

export default function useThrottledCallback(callback, ms = 1000) {
  const latest = useRef(callback);
  const timer = useRef(null);

  useEffect(() => {
    latest.current = callback;
  });

  useEffect(() => () => clearTimeout(timer.current), []);

  return useCallback(() => {
    if (timer.current) return; // a run is already scheduled
    timer.current = setTimeout(() => {
      timer.current = null;
      latest.current();
    }, ms);
  }, [ms]);
}