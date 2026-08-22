// TOPIC: JS Fundamentals - Event loop
// JS FUNDAMENTALS: EVENT LOOP & NON-BLOCKING UI STREAMING DEMONSTRATION
//
// EVENT LOOP EXPLANATION:
// JavaScript executes on a single-threaded Event Loop. Synchronous long-running loops block the call stack,
// freezing the React UI rendering engine and user interactions.
// By wrapping streaming state updates in `setTimeout` or `requestAnimationFrame`, we defer work as macro-tasks,
// allowing the Event Loop to process pending render frames and user input events between token chunks.

export function scheduleNonBlockingUpdate(callback, delayMs = 0) {
  // Deferring callback execution to macro-task queue via Event Loop
  return setTimeout(() => {
    callback();
  }, delayMs);
}
