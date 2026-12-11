const cop = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});

/** 35000 → "$ 35.000" */
export const formatCOP = (value: number) => cop.format(value);

export const formatDate = (value: Date | string, options?: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeZone: 'America/Bogota', ...options }).format(
    new Date(value),
  );

export const discountPercent = (price: number, compareAt?: number | null) =>
  compareAt && compareAt > price ? Math.round((1 - price / compareAt) * 100) : 0;
