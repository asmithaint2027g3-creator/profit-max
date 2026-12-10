export const SUPPORTED_CURRENCIES = [
  { code: 'USD', label: 'USD ($)', symbol: '$' },
  { code: 'INR', label: 'INR (₹)', symbol: '₹' },
  { code: 'EUR', label: 'EUR (€)', symbol: '€' },
  { code: 'GBP', label: 'GBP (£)', symbol: '£' },
] as const;

export function getCurrencySymbol(currency: string): string {
  const code = (currency || 'USD').toUpperCase();
  if (code === 'INR') return '₹';
  if (code === 'EUR') return '€';
  if (code === 'GBP') return '£';
  return '$';
}

export function getCurrencyLocale(currency: string): string {
  return (currency || 'USD').toUpperCase() === 'INR' ? 'en-IN' : 'en-US';
}

export function formatCurrencyValue(value: number, currency = 'USD', decimals = 0): string {
  const sym = getCurrencySymbol(currency);
  const loc = getCurrencyLocale(currency);
  const rounded = decimals > 0 ? Number(value.toFixed(decimals)) : Math.round(value);
  return `${sym}${rounded.toLocaleString(loc, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function formatKpiValue(
  val: number,
  fmt: 'currency' | 'pct' | 'number' | 'days',
  currency = 'USD'
): string {
  if (fmt === 'currency') return formatCurrencyValue(val, currency);
  if (fmt === 'pct') return `${val}%`;
  if (fmt === 'days') return `${val} days`;
  return val.toLocaleString(getCurrencyLocale(currency));
}
