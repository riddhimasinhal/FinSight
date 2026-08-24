/**
 * hoistingDemo.js — JavaScript Hoisting
 *
 * WHAT IS HOISTING?
 *   During the compilation phase, JavaScript moves (hoists) declarations
 *   to the top of their scope before any code executes.
 *   Only the DECLARATION is hoisted — not the initialisation.
 *
 * TWO BEHAVIOURS DEMONSTRATED HERE:
 *
 * 1. Function Declaration — FULLY hoisted
 *      function calculateTaxDeclaration(income) { ... }
 *      The entire function body is hoisted. You can call it BEFORE its
 *      definition line in the source and it will work correctly.
 *      Example: calculateTaxDeclaration(50000) called at line 1 — works.
 *
 * 2. Arrow Function (const) — NOT hoisted (Temporal Dead Zone)
 *      const arrowCalculateDiscount = (price, pct) => ...
 *      \const\ variables are hoisted but remain UNINITIALISED until the
 *      declaration line is reached (Temporal Dead Zone — TDZ).
 *      Calling arrowCalculateDiscount before its declaration throws:
 *        ReferenceError: Cannot access 'arrowCalculateDiscount' before initialization
 *
 * SAME APPLIES TO \let\:
 *   let and const both have TDZ. var is hoisted AND initialised to undefined
 *   (so calling a var-assigned function before declaration returns undefined()
 *   rather than throwing — a subtler bug).
 *
 * PRACTICAL RULE:
 *   Prefer function declarations for utilities you want available throughout
 *   a file. Use const arrow functions when you want the TDZ to enforce
 *   top-to-bottom readability discipline.
 */

// TOPIC: JS Fundamentals - Hoisting
// JS FUNDAMENTALS: HOISTING BEHAVIOR DEMONSTRATION
//
// HOISTING EXPLANATION:
// 1. Function Declarations (`function calculateTax() {}`) are fully hoisted to the top of their scope
//    during the execution context creation phase. They can be safely invoked BEFORE their actual line definition.
// 2. `const` or `let` Variable / Arrow Function Expressions (`const calculateDiscount = () => {}`) are hoisted
//    in the Temporal Dead Zone (TDZ). Invoking them before their initialization line throws a ReferenceError.

// This function declaration can be safely called here due to Hoisting:
export function executeHoistingDemo() {
  const taxResult = calculateTaxDeclaration(100); // Works due to function hoisting!
  
  // Calling arrowCalculatedDiscount(100) before definition would throw ReferenceError: Cannot access before initialization
  const discountResult = arrowCalculateDiscount(100);

  return { taxResult, discountResult };
}

// Function Declaration (Hoisted completely)
function calculateTaxDeclaration(amount) {
  return amount * 0.08;
}

// Function Expression with const (Temporal Dead Zone - Not hoisted for usage above)
const arrowCalculateDiscount = (amount) => {
  return amount * 0.10;
};
