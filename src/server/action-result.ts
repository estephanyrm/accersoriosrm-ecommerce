/** Respuesta común de las acciones del panel */
export type ActionResult<T = object> = ({ ok: true } & T) | { ok: false; error: string; fieldErrors?: Record<string, string> };

export const fieldErrorsOf = (issues: { path: PropertyKey[]; message: string }[]) => {
  const out: Record<string, string> = {};
  for (const issue of issues) out[issue.path.join('.')] ??= issue.message;
  return out;
};

export const invalid = (issues: { path: PropertyKey[]; message: string }[]) =>
  ({ ok: false, error: 'Revisa los campos marcados', fieldErrors: fieldErrorsOf(issues) }) as const;

/** Error de Prisma por valor único repetido (P2002) */
export const isUniqueError = (error: unknown) => typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002';
