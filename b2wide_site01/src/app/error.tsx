'use client';

import { useEffect } from 'react';
import { ErrorScene } from '@/components/ErrorScene';

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return <ErrorScene digest={error.digest} onRetry={reset} />;
}
