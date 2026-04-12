'use client';

import { useEffect } from 'react';
import { initializeAuth } from '@/store/useAuthStore';

export default function AuthInitializer() {
  useEffect(() => {
    initializeAuth();
  }, []);

  return null;
}