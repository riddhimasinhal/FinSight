/**
 * promiseVsCallback.js — Promises vs Callbacks
 *
 * CALLBACKS (error-first Node.js style):
 *   function fetchData(url, callback) {
 *     // callback(error, data) — caller must handle error at every level
 *   }
 *
 *   Problems:
 *   - Callback Hell: nested callbacks create a 'pyramid of doom'
 *   - Inversion of Control: you hand execution control to the called function
 *   - Error propagation: every callback must manually check and forward errors
 *   - No composability: chaining multiple async operations gets deeply nested
 *
 * PROMISES:
 *   Represents a value that may be available now, later, or never.
 *   States: pending -> fulfilled | rejected (state is immutable once settled)
 *
 *   Advantages over callbacks:
 *   - .then() chaining keeps code flat regardless of nesting depth
 *   - Centralised error handling: one .catch() handles the entire chain
 *   - Composability: Promise.all(), Promise.race(), Promise.allSettled()
 *   - Caller retains control of what happens after async completion
 *
 * retryPromise(fn, attempts, delay) — real utility demonstrated here:
 *   Recursively retries a Promise-returning function up to N times with
 *   a configurable delay. Impossible to implement cleanly with callbacks.
 *
 * ASYNC/AWAIT (syntactic sugar over Promises):
 *   async function load() {
 *     try { const data = await fetchData(url) }
 *     catch (err) { handle(err) }
 *   }
 *   Same Promise machinery underneath — await pauses the async function
 *   and resumes when the Promise settles, without blocking the event loop.
 *
 * USAGE IN THIS CODEBASE:
 *   All API calls in frontend/src/utils/api.js use fetch() which returns Promises.
 *   Every page component uses async/await inside useEffect for data fetching.
 */

// TOPIC: JS Fundamentals - Promises vs callbacks
// JS FUNDAMENTALS: PROMISES VS CALLBACKS DEMONSTRATION
//
// CONTRASTING COMPARISON:
// 1. Callback approach: Passing error-first callback function `(err, data) => void` as an argument.
//    - Risk: Nested callback hell, difficult error propagation, inversion of control.
// 2. Native Promise approach: Returning a Promise object representing eventual completion.
//    - Advantage: Clean chaining with `.then().catch()` or `async/await`, centralized error handling, composability.

/**
 * Legacy Callback Pattern (For contrast)
 */
export function fetchDataWithCallback(endpoint, callback) {
  setTimeout(() => {
    try {
      const data = { status: 'success', source: 'callback-api', timestamp: Date.now() };
      callback(null, data);
    } catch (err) {
      callback(err, null);
    }
  }, 100);
}

/**
 * Modern Native Promise Pattern (Recommended)
 * Utility function providing retry capability using Promises.
 */
export function retryPromise(fn, retries = 3, delayMs = 200) {
  return new Promise((resolve, reject) => {
    const attempt = (n) => {
      fn()
        .then(resolve)
        .catch((err) => {
          if (n <= 1) {
            reject(err);
          } else {
            setTimeout(() => attempt(n - 1), delayMs);
          }
        });
    };
    attempt(retries);
  });
}
