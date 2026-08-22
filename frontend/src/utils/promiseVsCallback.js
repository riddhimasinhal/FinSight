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
