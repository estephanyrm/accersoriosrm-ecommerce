'use client';

import { LogOut } from 'lucide-react';
import { useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { signOut } from '@/lib/auth-client';
import { cn } from '@/lib/utils';

export const SignOutButton = ({ className, variant = 'outline' }: { className?: string; variant?: 'outline' | 'ghost' }) => {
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
          // Navegación completa para no conservar páginas privadas guardadas en el router
          // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a propósito: recarga completa tras cambiar la sesión
          window.location.assign('/');
        })
      }
    >
      <LogOut /> Cerrar sesión
    </Button>
  );
};
