'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/useAuthStore';

export default function HomePage() {
  const router        = useRouter();
  const user          = useAuthStore((s) => s.user);
  const business      = useAuthStore((s) => s.business);
  const loading       = useAuthStore((s) => s.loading);
  const businessLoaded = useAuthStore((s) => s.businessLoaded);

  useEffect(() => {
    if (loading || !businessLoaded) return;
    if (!user) {
      router.replace('/login');
    } else if (!business) {
      router.replace('/onboarding');
    } else {
      router.replace('/dashboard');
    }
  }, [loading, businessLoaded, user, business, router]);

  return null;
}
