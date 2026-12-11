/** Colombia no tiene horario de verano: UTC−5 fijo */
const OFFSET_MS = 5 * 60 * 60 * 1000;

/** Inicio del día (00:00 hora Colombia) de la fecha dada, como instante UTC */
export const startOfDayCO = (date = new Date()) => {
  const local = new Date(date.getTime() - OFFSET_MS);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) + OFFSET_MS);
};

export const startOfMonthCO = (date = new Date()) => {
  const local = new Date(date.getTime() - OFFSET_MS);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), 1) + OFFSET_MS);
};

export const addDays = (date: Date, days: number) => new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
