'use client';

import { CreditCard, Loader2 } from 'lucide-react';
import { useTransition } from 'react';
import { toast } from '@/lib/toast';
import { Button } from '@/components/ui/button';
import { retryWompiPayment } from '@/server/actions/checkout';

export const RetryPayment = ({ token, label = 'Pagar ahora' }: { token: string; label?: string }) => {
  const [pending, start] = useTransition();
  return (
    <Button
      size="xl"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const result = await retryWompiPayment(token);
          if (result.ok) window.location.assign(result.redirectUrl);
          else toast.error(result.error);
        })
      }
    >
      {pending ? <Loader2 className="animate-spin" /> : <CreditCard />} {label}
    </Button>
  );
};
