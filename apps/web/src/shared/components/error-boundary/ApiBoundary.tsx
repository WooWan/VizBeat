import { useQueryErrorResetBoundary } from '@tanstack/react-query';
import ErrorBoundary from '@/shared/components/error-boundary/ErrorBoundary';
import type { ComponentProps } from 'react';
import { Suspense } from 'react';
import { useLocation } from '@tanstack/react-router';

type ErrorBoundaryProps = ComponentProps<typeof ErrorBoundary>;

type Props = ErrorBoundaryProps & {
  children: React.ReactNode;
  pendingFallback?: React.ReactNode;
};

function ApiErrorBoundary({ children, pendingFallback, resetKeys, ...props }: Props) {
  const { reset } = useQueryErrorResetBoundary();
  const { pathname } = useLocation();

  return (
    <ErrorBoundary onReset={reset} resetKeys={[resetKeys ? resetKeys : pathname]} {...props}>
      <Suspense fallback={pendingFallback}>{children}</Suspense>
    </ErrorBoundary>
  );
}

export default ApiErrorBoundary;
