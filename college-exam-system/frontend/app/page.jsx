'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getUserFromStorage, isAuthenticated, getRoleRedirectPath } from '../utils/auth';

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    if (isAuthenticated()) {
      const user = getUserFromStorage();
      if (user) {
        router.push(getRoleRedirectPath(user.role));
      } else {
        router.push('/auth/login');
      }
    } else {
      router.push('/auth/login');
    }
  }, []);

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 rounded-full mb-4">
          <span className="text-2xl">🎓</span>
        </div>
        <p className="text-gray-500 text-lg">Redirecting...</p>
        <div className="mt-3 flex justify-center">
          <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        </div>
      </div>
    </div>
  );
}
