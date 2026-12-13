'use client';

import { ErrorState } from '@/components/shared/ErrorState';

export default function StoreError(props: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorState {...props} />;
}
