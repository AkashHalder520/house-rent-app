const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });
const num = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });

// Round to paise and drop -0 so tiny float noise never shows as "-₹0".
const clean = (value: number): number => Math.round(value * 100) / 100 + 0;

export const formatINR = (value: number): string => inr.format(clean(value));
export const formatUnits = (value: number): string => num.format(clean(value));

/** "+₹800" / "-₹800" / "₹0" for adjustment rows. */
export const formatSigned = (value: number): string => {
  const v = clean(value);
  return v > 0 ? `+${inr.format(v)}` : inr.format(v);
};

/** "2026-12" → "December 2026" */
export const formatMonth = (id: string): string =>
  new Date(`${id}-01T00:00:00`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
