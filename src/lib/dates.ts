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

const YMD = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Fecha de hoy en Colombia como "AAAA-MM-DD" */
export const todayCO = (date = new Date()) => new Date(date.getTime() - OFFSET_MS).toISOString().slice(0, 10);

/** Valida un "AAAA-MM-DD" */
export const isYMD = (value: unknown): value is string => typeof value === 'string' && YMD.test(value) && !Number.isNaN(Date.parse(value));

/** "AAAA-MM-DD" → instante en que empieza ese día en Colombia */
export const dayStartCO = (ymd: string) => new Date(Date.parse(`${ymd}T00:00:00Z`) + OFFSET_MS);

/** "AAAA-MM-DD" → fecha para columnas @db.Date (medianoche UTC) */
export const ymdToDbDate = (ymd: string) => new Date(`${ymd}T00:00:00Z`);

/** Fecha @db.Date → "AAAA-MM-DD" */
export const dbDateToYMD = (date: Date) => date.toISOString().slice(0, 10);

/** Suma días a un "AAAA-MM-DD" */
export const addDaysYMD = (ymd: string, days: number) => new Date(Date.parse(`${ymd}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

/** Primer día del mes de un "AAAA-MM-DD" */
export const monthStartYMD = (ymd: string) => `${ymd.slice(0, 7)}-01`;
