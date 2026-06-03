const Big = require('big.js');

// Map of all units to their base factor multiplier.
// All weight is based on grams (g)
// All volume is based on milliliters (mL)
// All count is based on items (item)
const UNIT_FACTORS = {
  'g': '1',
  'kg': '1000',
  'ml': '1',
  'ml': '1', // handles casing
  'l': '1000',
  'item': '1'
};

/**
 * Normalizes unit string for lookup.
 * @param {string} unit 
 * @returns {string} normalized unit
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
 * @param {number|string} quantity 
 * @param {string} unit 
 * @returns {string} Quantity in base unit with 10 decimal precision
 */
function convertToBaseUnit(quantity, unit) {
  const normUnit = normalizeUnit(unit);
  const factor = UNIT_FACTORS[normUnit];
  if (!factor) {
    throw new Error(`Unsupported unit conversion for unit: ${unit}`);
  }
  
  // Use Big to perform exact multiplication
  const qtyBig = new Big(quantity);
  const factorBig = new Big(factor);
  return qtyBig.times(factorBig).toFixed(10);
}

/**
 * Converts a base unit quantity to a target unit.
 * Example: 2500 g to kg -> 2.5
 * @param {number|string} baseQuantity 
 * @param {string} targetUnit 
 * @returns {string} Quantity in target unit with 10 decimal precision
 */
function convertFromBaseUnit(baseQuantity, targetUnit) {
  const normUnit = normalizeUnit(targetUnit);
  const factor = UNIT_FACTORS[normUnit];
  if (!factor) {
    throw new Error(`Unsupported unit conversion for unit: ${targetUnit}`);
  }
  
  const baseQtyBig = new Big(baseQuantity);
  const factorBig = new Big(factor);
  // Using div with Big.js to prevent division rounding errors
  return baseQtyBig.div(factorBig).toFixed(10);
}

/**
 * Calculates the total price of an item.
 * Price = baseQuantity * pricePerBaseUnit
 * @param {number|string} baseQuantity 
 * @param {number|string} pricePerBaseUnit 
 * @returns {string} Calculated price with 10 decimal precision
 */
function calculatePrice(baseQuantity, pricePerBaseUnit) {
  const qtyBig = new Big(baseQuantity);
  const priceBig = new Big(pricePerBaseUnit);
  return qtyBig.times(priceBig).toFixed(10);
}

module.exports = {
  convertToBaseUnit,
  convertFromBaseUnit,
  calculatePrice,
};
