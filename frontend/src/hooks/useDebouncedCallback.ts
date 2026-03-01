import { useCallback, useRef } from "react";

export function useDebouncedCallback<T extends (...args: any[]) => void>(fn: T, delay = 400) {
  const timeout = useRef<number | undefined>(undefined);

  return useCallback(
    (...args: Parameters<T>) => {
      if (timeout.current) window.clearTimeout(timeout.current);
      timeout.current = window.setTimeout(() => {
        fn(...args);
      }, delay);
    },
    [fn, delay],
  );
}
