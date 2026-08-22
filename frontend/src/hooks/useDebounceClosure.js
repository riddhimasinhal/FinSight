// TOPIC: JS Fundamentals - Closures
// JS FUNDAMENTALS: CLOSURE CUSTOM HOOK DEMONSTRATION
//
// CLOSURE EXPLANATION:
// A closure is the combination of a function bundled together with references to its surrounding state (lexical environment).
// In this hook, `debouncedFn` maintains a closure over the private `timerRef` variable even after `useDebounceClosure` returns.
// Every subsequent call accesses and mutates the SAME enclosed `timerRef` without polluting global scope.

import { useRef, useCallback } from 'react';

export function useDebounceClosure(callback, delayMs = 300) {
  // Enclosed persistent reference in closure scope
  const timerRef = useRef(null);

  const debouncedFn = useCallback((...args) => {
    // Closure accesses timerRef from outer lexical environment
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(() => {
      callback(...args);
    }, delayMs);
  }, [callback, delayMs]);

  return debouncedFn;
}
