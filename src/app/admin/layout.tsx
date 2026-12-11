import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { AdminNav } from '@/components/admin/AdminNav';
import { SignOutButton } from '@/components/auth/SignOutButton';
import { Skeleton } from '@/components/ui/skeleton';
import { ROLE } from '@/lib/labels';
import { requireStaff } from '@/server/session';

export const metadata: Metadata = {
  title: { default: 'Panel', template: '%s · Panel Accesorios RM' },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<'/admin'>) {
  return (
    <div className="min-h-screen bg-rm-cream lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="bg-rm-ink text-white lg:sticky lg:top-0 lg:h-screen">
        <div className="flex h-full flex-col gap-6 p-4 lg:p-5">
          <Link href="/admin" className="font-swash text-3xl text-white">
            Accesorios <span className="text-rm-gold">RM</span>
          </Link>
          <Suspense fallback={<Skeleton className="h-40 bg-white/10" />}>
            <StaffNav />
          </Suspense>
          <div className="mt-auto hidden space-y-2 lg:block">
            <Link href="/" className="block text-xs text-white/50 hover:text-white">
              Ver tienda ↗
            </Link>
          </div>
        </div>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

async function StaffNav() {
  const { user } = await requireStaff();
  return (
    <>
      <AdminNav role={user.role} />
      <div className="order-first rounded-lg bg-white/5 p-3 text-sm lg:order-none">
        <p className="truncate font-medium">{user.name}</p>
        <p className="text-xs text-white/50">{ROLE[user.role]}</p>
        <SignOutButton variant="ghost" className="mt-2 h-8 w-full justify-start px-2 text-white/70 hover:bg-white/10 hover:text-white" />
      </div>
    </>
  );
}
