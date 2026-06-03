import Big from 'big.js';

// Map of all units to their base factor multiplier.
const UNIT_FACTORS = {
  'g': '1',
  'kg': '1000',
  'ml': '1',
  'mL': '1',
  'l': '1000',
  'L': '1000',
  'item': '1'
};

/**
 * Normalizes unit string.
 */
function normalizeUnit(unit) {
  if (!unit) return '';
  const lower = unit.trim().toLowerCase();
  if (lower === 'l') return 'l';
  if (lower === 'ml') return 'ml';
  return lower;
}

/**
 * Converts a quantity of a given unit to the corresponding base unit.
 * Example: 2.5 kg -> 2500 g
 */
export function convertToBaseUnit(quantity, unit) {
  if (!quantity || isNaN(quantity)) return '0.0000000000';
  const normUnit = normalizeUnit(unit);
  const factor = UNIT_FACTORS[normUnit];
  if (!factor) {
    throw new Error(`Unsupported unit conversion for unit: ${unit}`);
  }
  
  const qtyBig = new Big(quantity);
  const factorBig = new Big(factor);
  return qtyBig.times(factorBig).toFixed(10);
}

/**
 * Converts a base unit quantity to a target unit.
 * Example: 2500 g to kg -> 2.5
 */
export function convertFromBaseUnit(baseQuantity, targetUnit) {
  if (!baseQuantity || isNaN(baseQuantity)) return '0.0000000000';
  const normUnit = normalizeUnit(targetUnit);
  const factor = UNIT_FACTORS[normUnit];
  if (!factor) {
    throw new Error(`Unsupported unit conversion for unit: ${targetUnit}`);
  }
  
  const baseQtyBig = new Big(baseQuantity);
  const factorBig = new Big(factor);
  return baseQtyBig.div(factorBig).toFixed(10);
}

/**
 * Calculates the total price of an item.
 * Price = baseQuantity * pricePerBaseUnit
 */
export function calculatePrice(baseQuantity, pricePerBaseUnit) {
  if (!baseQuantity || isNaN(baseQuantity) || !pricePerBaseUnit || isNaN(pricePerBaseUnit)) {
    return '0.0000000000';
  }
  const qtyBig = new Big(baseQuantity);
  const priceBig = new Big(pricePerBaseUnit);
  return qtyBig.times(priceBig).toFixed(10);
}

/**
 * Utility to format unit quantities for nice user display.
 * Strips trailing zeros after decimals if appropriate.
 * Example: 2.5000000000 -> 2.5, 10.0000000000 -> 10
 */
export function formatDisplayQuantity(quantity) {
  if (!quantity) return '0';
  const bigVal = new Big(quantity);
  // Convert to number string which strips trailing zeros automatically
  return bigVal.toString();
}

/**
 * Utility to format price values for user display.
 * Rounds to 2 decimal places for readable currency presentation.
 * Example: 15.5230000000 -> $15.52
 */
export function formatDisplayPrice(price) {
  if (!price) return '₹0.00';
  try {
    const bigVal = new Big(price);
    return `₹${bigVal.toFixed(2)}`;
  } catch (e) {
    return '₹0.00';
  }
}
