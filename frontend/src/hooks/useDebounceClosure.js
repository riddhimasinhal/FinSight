/**
 * useDebounceClosure — JavaScript Closures in Practice
 *
 * CLOSURE EXPLAINED:
 *   A closure is a function that retains access to variables from its
 *   enclosing (outer) scope even after that outer function has returned.
 *
 * How this hook uses closures:
 *   - useDebounceClosure() creates a timerRef via useRef()
 *   - The returned debouncedFn CLOSES OVER timerRef from the outer scope
 *   - Every call to debouncedFn can clearTimeout/setTimeout on the same
 *     enclosed timerRef reference — no global variable needed
 *   - Without a closure, each invocation would create a new timer variable
 *     and clearTimeout would never find the previous timer to cancel it
 *
 * Real usage in this codebase:
 *   Transactions.jsx — handleSearchDebounced = useDebounceClosure(filterFn, 300)
 *   Debounces the search input so the filter only runs 300ms after the user
 *   stops typing, instead of on every keystroke.
 *
 * Closure scope diagram:
 *   useDebounceClosure(fn, delay) {   <-- outer function
 *     const timerRef = useRef(null)  <-- variable in outer scope
 *     return useCallback((...args) => {   <-- inner function (closure)
 *       clearTimeout(timerRef.current)   <-- accesses outer timerRef
 *       timerRef.current = setTimeout(() => fn(...args), delay)
 *     }, [fn, delay])
 *   }
 */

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
