'use client';

import { useContext, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { AuthContext } from '@/context/auth-context';
import { useSubscription } from '@/hooks/useSubscription';
import { Loader2 } from 'lucide-react';

interface SubscriptionGuardProps {
  children: React.ReactNode;
  redirectTo?: string;
}

export function SubscriptionGuard({ children, redirectTo = '/precios' }: SubscriptionGuardProps) {
  const { user, loading: authLoading } = useContext(AuthContext);
  const router = useRouter();
  const subscription = useSubscription(user?.uid);

  useEffect(() => {
    if (authLoading || subscription.loading) return;

    if (!user) {
      router.replace('/login');
      return;
    }

    if (!subscription.hasActiveSubscription) {
      router.replace(redirectTo);
    }
  }, [authLoading, subscription.loading, subscription.hasActiveSubscription, user, router, redirectTo]);

  if (authLoading || subscription.loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!user || !subscription.hasActiveSubscription) {
    return null;
  }

  return <>{children}</>;
}
