/**
 * eventLoopDemo.js — JavaScript Event Loop
 *
 * THE EVENT LOOP IN BRIEF:
 *   JavaScript is single-threaded. The event loop processes tasks from two queues:
 *
 *   Call Stack        — synchronous code runs here, one frame at a time
 *   Macro-task queue  — setTimeout, setInterval, I/O callbacks
 *   Micro-task queue  — Promise.then(), queueMicrotask() (drains BEFORE next macro-task)
 *
 *   Order of execution:
 *     1. Run current call stack to completion
 *     2. Drain ALL micro-tasks (Promises)
 *     3. Pick ONE macro-task (setTimeout callback)
 *     4. Render frame (browser only)
 *     5. Repeat
 *
 * WHY THIS MATTERS FOR REACT SSE STREAMING:
 *   If we updated React state synchronously inside a tight decode loop,
 *   the call stack would never empty — the browser render pipeline would
 *   be starved and the UI would freeze until all tokens arrived.
 *
 *   scheduleNonBlockingUpdate(callback, delay=0) wraps the state update
 *   in setTimeout(..., 0), deferring it to the macro-task queue.
 *   This lets the event loop:
 *     - Yield to the browser between each token chunk
 *     - Process any pending micro-tasks (Promise chains)
 *     - Paint the updated token to the screen before the next chunk
 *
 * REAL USAGE IN THIS CODEBASE:
 *   HealthCheckAgent.jsx — SSE stream decode loop calls
 *   scheduleNonBlockingUpdate(() => setStreamingText(prev => prev + token))
 *   so each streamed word renders incrementally without blocking the UI.
 */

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
