import { LayoutDashboard, Package } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { VerifyEmailNotice } from '@/components/auth/PasswordForms';
import { SignOutButton } from '@/components/auth/SignOutButton';
import { buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCOP, formatDate } from '@/lib/format';
import { ORDER_STATUS } from '@/lib/labels';
import { cn } from '@/lib/utils';
import { db } from '@/server/db';
import { orderLabel } from '@/server/orders';
import { isStaff, requireUser } from '@/server/session';

export const metadata: Metadata = { title: 'Mi cuenta', robots: { index: false, follow: false } };

export default function AccountPage() {
  return (
    <main className="container max-w-4xl flex-1 py-12">
      <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
        <Account />
      </Suspense>
    </main>
  );
}

async function Account() {
  const { user } = await requireUser('/cuenta');
  // Los pedidos se muestran solo con el correo verificado (evita ver compras ajenas registrando un correo que no es tuyo)
  const orders = !user.emailVerified ? [] : await db.order.findMany({
    where: { customer: { OR: [{ userId: user.id }, { email: user.email.toLowerCase() }] } },
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: { _count: { select: { items: true } } },
  });

  return (
    <div className="space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="tagline mb-2 text-xs text-rm-gold">Mi cuenta</p>
          <h1 className="text-3xl md:text-4xl">Hola, {user.name.split(' ')[0]}</h1>
          <p className="mt-1 text-muted-foreground">{user.email}</p>
        </div>
        <div className="flex gap-2">
          {isStaff((user as { role?: string }).role) && (
            <Link href="/admin" className={buttonVariants({ variant: 'ink' })}>
              <LayoutDashboard /> Panel administrativo
            </Link>
          )}
          <SignOutButton />
        </div>
      </header>

      {!user.emailVerified && <VerifyEmailNotice email={user.email} />}

      <section>
        <h2 className="mb-4 text-2xl">Mis pedidos</h2>
        {orders.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl bg-rm-sand/60 p-10 text-center">
            <Package className="size-8 text-rm-gold" strokeWidth={1.3} />
            <p>Aún no tienes pedidos con esta cuenta.</p>
            <Link href="/tienda" className={buttonVariants()}>
              Ir a la tienda
            </Link>
          </div>
        ) : (
          <ul className="divide-y rounded-2xl border bg-white">
            {orders.map(o => (
              <li key={o.id}>
                <Link href={`/pedido/${o.accessToken}`} className="flex flex-wrap items-center gap-x-6 gap-y-1 p-5 hover:bg-rm-cream">
                  <span className="font-medium">{orderLabel(o.number)}</span>
                  <span className="text-sm text-muted-foreground">{formatDate(o.createdAt)}</span>
                  <span className="text-sm text-muted-foreground">
                    {o._count.items} {o._count.items === 1 ? 'producto' : 'productos'}
                  </span>
                  <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-medium', ORDER_STATUS[o.status].tone)}>
                    {ORDER_STATUS[o.status].label}
                  </span>
                  <span className="ml-auto font-medium">{formatCOP(o.total)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
