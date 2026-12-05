import type { ReactNode } from 'react';

export function Loading({ children }: { children: ReactNode }) {
  return <p role="status">{children}</p>;
}

export function RetryError({ message, onRetry, retryLabel }: { message: ReactNode; onRetry: () => void; retryLabel: string }) {
  return <div role="alert"><p>{message}</p><button type="button" onClick={onRetry}>{retryLabel}</button></div>;
}

export function ActionError({ children }: { children: ReactNode }) {
  return <p role="alert">{children}</p>;
}
