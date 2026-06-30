'use client';

import { useState, useEffect } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';

export interface SubscriptionState {
  status: string | null;
  role: string | null;
  planPrice: number | null;
  planInterval: string | null;
  currentPeriodEnd: Date | null;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
  manualPlan: string | null;
  loading: boolean;
  hasActiveSubscription: boolean;
}

export function useSubscription(userId: string | undefined | null): SubscriptionState {
  const [state, setState] = useState<SubscriptionState>({
    status: null,
    role: null,
    planPrice: null,
    planInterval: null,
    currentPeriodEnd: null,
    stripeCustomerId: null,
    stripeSubscriptionId: null,
    manualPlan: null,
    loading: true,
    hasActiveSubscription: false,
  });

  useEffect(() => {
    if (!userId || !db) {
      setState(prev => ({ ...prev, loading: false }));
      return;
    }

    const userRef = doc(db, 'users', userId);

    const unsubscribe = onSnapshot(
      userRef,
      (docSnap) => {
        if (!docSnap.exists()) {
          setState(prev => ({ ...prev, loading: false }));
          return;
        }

        const data = docSnap.data();
        const status = data.subscriptionStatus || null;
        const role = data.role || 'free';
        const manualPlan = data.manualPlan || null;

        let currentPeriodEnd: Date | null = null;
        if (data.currentPeriodEnd) {
          try {
            currentPeriodEnd = data.currentPeriodEnd.toDate
              ? data.currentPeriodEnd.toDate()
              : new Date(data.currentPeriodEnd);
          } catch {
            currentPeriodEnd = null;
          }
        }

        const hasActiveSubscription =
          role === 'pro' || role === 'empresa' || role === 'admin';

        setState({
          status,
          role,
          planPrice: data.planPrice ?? null,
          planInterval: data.planInterval ?? null,
          currentPeriodEnd,
          stripeCustomerId: data.stripeCustomerId || null,
          stripeSubscriptionId: data.stripeSubscriptionId || null,
          manualPlan,
          loading: false,
          hasActiveSubscription,
        });
      },
      (error) => {
        console.error('Error en useSubscription:', error);
        setState(prev => ({ ...prev, loading: false }));
      }
    );

    return () => unsubscribe();
  }, [userId]);

  return state;
}
