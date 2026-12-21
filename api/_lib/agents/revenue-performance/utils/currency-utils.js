/**
 * Supported ProfitMachines currencies.
 */
export const SUPPORTED_CURRENCIES = new Set(['USD', 'INR', 'EUR', 'GBP']);

/**
 * Validate whether a currency code is supported.
 * @param {unknown} currency
 * @returns {boolean}
 */
export function isSupportedCurrency(currency) {
  return typeof currency === 'string' && SUPPORTED_CURRENCIES.has(currency);
}

/**
 * Format a numeric value with currency code for human-readable findings.
 * @param {number} value
 * @param {string} currency
 * @returns {string}
 */
export function formatCurrencyText(value, currency) {
  return `${currency} ${Number(value).toLocaleString('en-US')}`;
}
