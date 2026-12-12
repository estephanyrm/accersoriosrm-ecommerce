import { Role } from '@/generated/prisma/client';
import { ACQUISITION_SOURCE } from '@/lib/labels';
import { db } from '@/server/db';
import { SOLD_STATUSES } from '@/server/finance';
import { getSession } from '@/server/session';

/** Celda CSV segura: comillas escapadas y sin fórmulas inyectadas al abrir en Excel */
const cell = (value: string | number | null | undefined) => {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') return String(value);
  const safe = /^[=+\-@]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
};
const row = (values: (string | number | null | undefined)[]) => values.map(cell).join(';');
const fmtDate = (d: Date | null | undefined) =>
  d ? new Intl.DateTimeFormat('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'America/Bogota' }).format(d) : '';

/** Lista de clientas en CSV (solo la administradora: contiene datos personales) */
export async function GET() {
  const session = await getSession();
  if (!session || (session.user as { role?: string }).role !== Role.SUPER_ADMIN) return new Response('No autorizado', { status: 401 });

  const [customers, stats] = await Promise.all([
    db.customer.findMany({ orderBy: { createdAt: 'asc' } }),
    db.order.groupBy({ by: ['customerId'], where: { status: { in: SOLD_STATUSES } }, _sum: { total: true }, _count: true, _max: { createdAt: true } }),
  ]);
  const statsBy = new Map(stats.map(s => [s.customerId, s]));

  const lines = [
    row(['Nombre', 'Correo', 'Celular', 'Documento', 'Llegó por', 'Acepta promociones', 'Compras', 'Total comprado', 'Última compra', 'Registrada']),
    ...customers.map(c => {
      const s = statsBy.get(c.id);
      return row([
        c.fullName,
        c.email,
        c.phone,
        c.documentId,
        ACQUISITION_SOURCE[c.source],
        c.acceptsMarketing ? 'Sí' : 'No',
        s?._count ?? 0,
        s?._sum.total ?? 0,
        fmtDate(s?._max.createdAt),
        fmtDate(c.createdAt),
      ]);
    }),
  ];

  return new Response('﻿' + lines.join('\r\n'), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="clientas-accesorios-rm.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
