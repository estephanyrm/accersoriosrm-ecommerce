import 'server-only';
import { randomBytes } from 'node:crypto';
import { db } from './db';

/**
 * Límite de intentos con ventana fija, guardado en la base de datos (tabla RateLimit): vale para todos
 * los servidores de Vercel a la vez y no se reinicia con ellos. Es una sola consulta atómica.
 * Si la base falla, deja pasar la petición (no se bloquea una compra por el limitador).
 */
export async function rateLimit(key: string, limit: number, windowMs: number): Promise<boolean> {
  const now = Date.now();
  try {
    const rows = await db.$queryRaw<{ count: number }[]>`
      INSERT INTO "RateLimit" ("id", "key", "count", "lastRequest")
      VALUES (${randomBytes(12).toString('hex')}, ${`app:${key}`}, 1, ${BigInt(now)})
      ON CONFLICT ("key") DO UPDATE SET
        "count" = CASE WHEN "RateLimit"."lastRequest" < ${BigInt(now - windowMs)} THEN 1 ELSE "RateLimit"."count" + 1 END,
        "lastRequest" = CASE WHEN "RateLimit"."lastRequest" < ${BigInt(now - windowMs)} THEN ${BigInt(now)} ELSE "RateLimit"."lastRequest" END
      RETURNING "count"`;
    // De vez en cuando borra ventanas viejas (más de un día) para que la tabla no crezca
    if (Math.random() < 0.01)
      void db.rateLimit.deleteMany({ where: { lastRequest: { lt: BigInt(now - 86_400_000) } } }).catch(() => {});
    return Number(rows[0]?.count ?? 1) <= limit;
  } catch (error) {
    console.error('[rate-limit]', error);
    return true;
  }
}
