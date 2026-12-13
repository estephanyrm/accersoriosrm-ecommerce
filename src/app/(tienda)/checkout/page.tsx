import type { Metadata } from 'next';
import { CheckoutForm } from '@/components/checkout/CheckoutForm';
import { integrations } from '@/server/env';

export const metadata: Metadata = {
  title: 'Finalizar compra',
  robots: { index: false, follow: false },
};

export default function CheckoutPage() {
  return (
    <main className="container flex-1 py-6 md:py-14">
      <h1 className="mb-6 text-2xl md:mb-8 md:text-4xl">Finalizar compra</h1>
      <CheckoutForm onlinePayments={integrations.wompi} />
    </main>
  );
}
