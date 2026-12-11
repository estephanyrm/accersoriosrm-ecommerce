'use client';

import { LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { signOut } from '@/lib/auth-client';
import { cn } from '@/lib/utils';

export const SignOutButton = ({ className, variant = 'outline' }: { className?: string; variant?: 'outline' | 'ghost' }) => {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button
      type="button"
      variant={variant}
      className={cn(className)}
      disabled={pending}
      onClick={() =>
        start(async () => {
          await signOut();
          router.replace('/');
          router.refresh();
        })
      }
    >
      <LogOut /> Cerrar sesión
    </Button>
  );
};
