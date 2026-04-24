'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getUserFromStorage, clearAuthData, getRoleRedirectPath, isAuthenticated } from '../../../utils/auth';
import { authAPI } from '../../../utils/api';

export default function UnauthorizedPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);

  useEffect(() => {
    const userData = getUserFromStorage();
    setUser(userData);
  }, []);

  const handleGoToDashboard = () => {
    if (user) {
      router.push(getRoleRedirectPath(user.role));
    } else {
      router.push('/auth/login');
    }
  };

  const handleLogout = async () => {
    try {
      await authAPI.logout();
    } catch (e) {
      console.error('Logout error:', e);
    }
    clearAuthData();
    router.push('/auth/login');
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <div className="max-w-md w-full mx-4">
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          {/* Red top bar */}
          <div className="h-2 bg-gradient-to-r from-red-500 to-red-600" />

          <div className="p-10 text-center">
            {/* Lock icon */}
            <div className="flex items-center justify-center w-24 h-24 mx-auto mb-6 bg-red-50 rounded-full border-4 border-red-100">
              <span className="text-5xl select-none">🔒</span>
            </div>

            {/* Title */}
            <h1 className="text-4xl font-extrabold text-gray-900 mb-1">
              403
            </h1>
            <h2 className="text-2xl font-bold text-red-600 mb-3">
              Access Denied
            </h2>

            {/* Description */}
            <p className="text-gray-500 mb-2 leading-relaxed">
              You don&apos;t have permission to access this page.
            </p>
            {user && (
              <p className="text-sm text-gray-400 mb-8">
                Signed in as{' '}
                <span className="font-semibold text-gray-600">{user.full_name}</span>
                {' '}({user.role})
              </p>
            )}

            {/* Divider */}
            <div className="border-t border-gray-100 mb-8" />

            {/* Action buttons */}
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button
                onClick={handleGoToDashboard}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 active:bg-blue-800 transition-colors duration-150 shadow-sm"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3 12l2-2m0 0l7-7 7 7m-9 5v6h4v-6m5 0h3a2 2 0 002-2V9a2 2 0 00-.586-1.414l-7-7a2 2 0 00-2.828 0l-7 7A2 2 0 003 9v9a2 2 0 002 2h3"
                  />
                </svg>
                Go to Dashboard
              </button>

              <button
                onClick={handleLogout}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-white text-red-600 font-semibold rounded-lg border-2 border-red-200 hover:bg-red-50 hover:border-red-300 active:bg-red-100 transition-colors duration-150"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h6a2 2 0 012 2v1"
                  />
                </svg>
                Logout
              </button>
            </div>

            {/* Help text */}
            <p className="mt-8 text-xs text-gray-400">
              If you believe this is a mistake, please contact your system administrator.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
