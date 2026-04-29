"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  getUserFromStorage,
  isAuthenticated,
  getRoleRedirectPath,
} from "../utils/auth";

export default function RootPage() {
  const router = useRouter();
  const [status, setStatus] = useState("Checking session…");

  useEffect(() => {
    if (isAuthenticated()) {
      const user = getUserFromStorage();
      if (user?.role) {
        setStatus(`Welcome back, ${user.full_name || "User"}! Redirecting…`);
        router.replace(getRoleRedirectPath(user.role));
      } else {
        setStatus("Redirecting to login…");
        router.replace("/auth/login");
      }
    } else {
      setStatus("Redirecting to login…");
      router.replace("/auth/login");
    }
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-blue-100">
      <div className="text-center space-y-5">
        {/* Logo mark */}
        <div className="flex justify-center">
          <div className="w-20 h-20 bg-gradient-to-br from-blue-600 to-blue-800 rounded-2xl flex items-center justify-center shadow-xl">
            <span className="text-4xl">🎓</span>
          </div>
        </div>

        {/* Brand */}
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">
            College Exam System
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            Examination &amp; Result Management
          </p>
        </div>

        {/* Spinner */}
        <div className="flex justify-center">
          <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
        </div>

        {/* Status */}
        <p className="text-gray-500 text-sm">{status}</p>
      </div>
    </div>
  );
}
