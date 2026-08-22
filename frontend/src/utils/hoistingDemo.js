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
