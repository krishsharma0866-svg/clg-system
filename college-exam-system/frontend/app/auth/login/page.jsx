"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authAPI } from "../../../utils/api";
import {
  setAuthData,
  getRoleRedirectPath,
  ROLES,
  isAuthenticated,
} from "../../../utils/auth";

/* ─── Role card config ───────────────────────────────────────────────── */
const ROLE_CARDS = [
  {
    role: ROLES.STUDENT,
    label: "Student",
    icon: "🎓",
    desc: "View exams & results",
    color: "border-blue-300   bg-blue-50   text-blue-700",
    active: "border-blue-500  bg-blue-600  text-white shadow-blue-200",
  },
  {
    role: ROLES.FACULTY,
    label: "Faculty",
    icon: "👨‍🏫",
    desc: "Manage exams & grades",
    color: "border-purple-300 bg-purple-50 text-purple-700",
    active: "border-purple-500 bg-purple-600 text-white shadow-purple-200",
  },
  {
    role: ROLES.EXAMINER,
    label: "Examiner",
    icon: "🔍",
    desc: "Review & plagiarism",
    color: "border-orange-300 bg-orange-50 text-orange-700",
    active: "border-orange-500 bg-orange-600 text-white shadow-orange-200",
  },
  {
    role: ROLES.ADMIN,
    label: "Admin",
    icon: "⚙️",
    desc: "System administration",
    color: "border-red-300    bg-red-50    text-red-700",
    active: "border-red-500   bg-red-600   text-white shadow-red-200",
  },
  {
    role: ROLES.HOD,
    label: "HOD",
    icon: "📈",
    desc: "Department oversight",
    color: "border-teal-300   bg-teal-50   text-teal-700",
    active: "border-teal-500  bg-teal-600  text-white shadow-teal-200",
  },
];

/* ─── Toast ──────────────────────────────────────────────────────────── */
function Toast({ message, type, visible }) {
  if (!visible) return null;
  const styles = {
    success: "bg-green-600",
    error: "bg-red-600",
    info: "bg-blue-600",
  };
  return (
    <div
      className={`fixed top-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 px-5 py-3 rounded-2xl shadow-xl text-white text-sm font-semibold ${styles[type] || styles.info} transition-all`}
    >
      <span>{type === "success" ? "✅" : type === "error" ? "❌" : "ℹ️"}</span>
      {message}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════
   PAGE
═══════════════════════════════════════════════════════════════════════ */
export default function LoginPage() {
  const router = useRouter();

  const [role, setRole] = useState(ROLES.STUDENT);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRemember] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");

  /* toast state */
  const [toast, setToast] = useState({
    message: "",
    type: "info",
    visible: false,
  });
  const showToast = (message, type = "info") => {
    setToast({ message, type, visible: true });
    setTimeout(() => setToast((t) => ({ ...t, visible: false })), 3000);
  };

  /* redirect if already logged in */
  useEffect(() => {
    if (isAuthenticated()) {
      const {
        getUserFromStorage,
        getRoleRedirectPath,
      } = require("../../../utils/auth");
      const u = getUserFromStorage();
      if (u?.role) router.replace(getRoleRedirectPath(u.role));
    }
    // pre-fill if remember-me was set
    const savedEmail = localStorage.getItem("remember_email");
    if (savedEmail) {
      setEmail(savedEmail);
      setRemember(true);
    }
  }, []);

  /* ── Validation ── */
  const validate = () => {
    const errs = {};
    if (!email.trim()) errs.email = "Email is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      errs.email = "Enter a valid email.";
    if (!password) errs.password = "Password is required.";
    else if (password.length < 6)
      errs.password = "Password must be at least 6 characters.";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  /* ── Submit ── */
  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError("");
    if (!validate()) return;

    setLoading(true);
    try {
      const res = await authAPI.login(email, password, role);
      if (res.data?.status === "success") {
        const { token, user } = res.data.data;

        if (rememberMe) {
          localStorage.setItem("remember_email", email);
        } else {
          localStorage.removeItem("remember_email");
        }

        setAuthData(token, user);
        showToast(`Welcome, ${user.full_name || "User"}!`, "success");
        setTimeout(() => router.push(getRoleRedirectPath(user.role)), 600);
      } else {
        setApiError(res.data?.message || "Login failed. Please try again.");
      }
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        "An error occurred. Please check your credentials.";
      setApiError(msg);
    } finally {
      setLoading(false);
    }
  };

  /* ── Demo credentials fill ── */
  const fillDemo = () => {
    setEmail("admin@college.edu");
    setPassword("password123");
    setRole(ROLES.ADMIN);
    showToast("Demo credentials filled!", "info");
  };

  /* ── Forgot password ── */
  const handleForgotPassword = (e) => {
    e.preventDefault();
    showToast("Forgot password feature coming soon!", "info");
  };

  const inputClass = (field) =>
    `w-full px-4 py-3 border rounded-xl text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 transition ${
      errors[field]
        ? "border-red-400 focus:ring-red-200"
        : "border-gray-200 focus:ring-blue-200 focus:border-blue-400"
    }`;

  return (
    <div className="min-h-screen flex bg-gradient-to-br from-blue-700 via-blue-800 to-indigo-900">
      <Toast
        message={toast.message}
        type={toast.type}
        visible={toast.visible}
      />

      {/* ── Left decorative panel (hidden on mobile) ── */}
      <div className="hidden lg:flex lg:w-1/2 flex-col items-center justify-center p-12 text-white relative overflow-hidden">
        {/* Background blobs */}
        <div className="absolute top-0 left-0 w-64 h-64 bg-white/5 rounded-full -translate-x-1/2 -translate-y-1/2" />
        <div className="absolute bottom-0 right-0 w-80 h-80 bg-white/5 rounded-full translate-x-1/2 translate-y-1/2" />

        <div className="relative z-10 text-center space-y-6 max-w-sm">
          <div className="w-24 h-24 bg-white/20 rounded-3xl flex items-center justify-center text-5xl mx-auto backdrop-blur-sm shadow-2xl">
            🎓
          </div>
          <div>
            <h1 className="text-4xl font-extrabold tracking-tight">
              College Exam System
            </h1>
            <p className="text-blue-200 mt-2 text-lg">
              Examination &amp; Result Management Portal
            </p>
          </div>

          <div className="space-y-4 text-left">
            {[
              {
                icon: "📝",
                text: "Conduct online exams with anti-cheating measures",
              },
              {
                icon: "📊",
                text: "View detailed results, grades & gradesheets",
              },
              {
                icon: "📅",
                text: "Track attendance with calendar visualization",
              },
              { icon: "🔔", text: "Real-time notifications &amp; updates" },
            ].map((item) => (
              <div
                key={item.text}
                className="flex items-center gap-3 text-blue-100"
              >
                <span className="text-xl">{item.icon}</span>
                <span
                  className="text-sm"
                  dangerouslySetInnerHTML={{ __html: item.text }}
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Right login card ── */}
      <div className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-md">
          {/* Card */}
          <div className="bg-white rounded-3xl shadow-2xl overflow-hidden">
            {/* Card top bar */}
            <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-8 py-6 text-white">
              {/* Mobile logo */}
              <div className="flex items-center gap-3 lg:hidden mb-4">
                <div className="w-9 h-9 bg-white/20 rounded-xl flex items-center justify-center text-xl">
                  🎓
                </div>
                <span className="font-extrabold text-lg">
                  College Exam System
                </span>
              </div>
              <h2 className="text-2xl font-extrabold">Welcome Back!</h2>
              <p className="text-blue-200 text-sm mt-1">
                Sign in to your account to continue
              </p>
            </div>

            <div className="px-8 py-7 space-y-6">
              {/* ── Role selector ── */}
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-3">
                  Select your role
                </p>
                <div className="grid grid-cols-5 gap-2">
                  {ROLE_CARDS.map((card) => {
                    const isSelected = role === card.role;
                    return (
                      <button
                        key={card.role}
                        type="button"
                        onClick={() => setRole(card.role)}
                        title={card.desc}
                        className={`flex flex-col items-center gap-1 p-2 rounded-xl border-2 text-center transition-all duration-150 focus:outline-none ${
                          isSelected
                            ? `${card.active} shadow-lg scale-105`
                            : `${card.color} hover:scale-105`
                        }`}
                      >
                        <span className="text-xl leading-none">
                          {card.icon}
                        </span>
                        <span className="text-[10px] font-bold leading-tight">
                          {card.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {/* Selected role description */}
                <p className="text-center text-xs text-gray-400 mt-2">
                  {ROLE_CARDS.find((c) => c.role === role)?.desc}
                </p>
              </div>

              {/* ── API error ── */}
              {apiError && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm flex items-start gap-2">
                  <span className="text-base shrink-0">⚠️</span>
                  <span>{apiError}</span>
                </div>
              )}

              {/* ── Form ── */}
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                {/* Email */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-sm">
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207"
                        />
                      </svg>
                    </span>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setErrors((er) => ({ ...er, email: "" }));
                        setApiError("");
                      }}
                      className={`${inputClass("email")} pl-10`}
                      placeholder="your.email@college.edu"
                      autoComplete="email"
                      autoFocus
                    />
                  </div>
                  {errors.email && (
                    <p className="text-xs text-red-500 mt-1">{errors.email}</p>
                  )}
                </div>

                {/* Password */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400">
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                        />
                      </svg>
                    </span>
                    <input
                      type={showPw ? "text" : "password"}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setErrors((er) => ({ ...er, password: "" }));
                        setApiError("");
                      }}
                      className={`${inputClass("password")} pl-10 pr-11`}
                      placeholder="Enter your password"
                      autoComplete="current-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw((p) => !p)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors p-0.5"
                      tabIndex={-1}
                    >
                      {showPw ? (
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"
                          />
                        </svg>
                      ) : (
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                          />
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                          />
                        </svg>
                      )}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="text-xs text-red-500 mt-1">
                      {errors.password}
                    </p>
                  )}
                </div>

                {/* Remember me + Forgot password */}
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <div
                      onClick={() => setRemember((r) => !r)}
                      className={`w-9 h-5 rounded-full transition-colors relative ${rememberMe ? "bg-blue-600" : "bg-gray-200"}`}
                    >
                      <div
                        className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${rememberMe ? "translate-x-4" : "translate-x-0.5"}`}
                      />
                    </div>
                    <span className="text-xs text-gray-600 font-medium">
                      Remember me
                    </span>
                  </label>

                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    className="text-xs text-blue-600 hover:text-blue-700 font-semibold hover:underline transition-colors"
                  >
                    Forgot Password?
                  </button>
                </div>

                {/* Submit */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-bold py-3 px-4 rounded-xl shadow-lg transition-all duration-150 disabled:opacity-60 disabled:cursor-not-allowed active:scale-[0.98] text-sm"
                >
                  {loading ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Signing in…
                    </>
                  ) : (
                    <>
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1"
                        />
                      </svg>
                      Sign In
                    </>
                  )}
                </button>
              </form>

              {/* ── Demo credentials ── */}
              <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-amber-700 uppercase tracking-wide">
                    🔑 Demo Credentials
                  </p>
                  <button
                    type="button"
                    onClick={fillDemo}
                    className="text-xs font-bold text-amber-700 hover:text-amber-800 underline"
                  >
                    Auto-fill
                  </button>
                </div>
                <div className="text-xs text-amber-600 font-mono space-y-0.5">
                  <div>
                    <span className="font-semibold text-amber-700">Email:</span>{" "}
                    admin@college.edu
                  </div>
                  <div>
                    <span className="font-semibold text-amber-700">
                      Password:
                    </span>{" "}
                    password123
                  </div>
                </div>
              </div>

              {/* ── Register link ── */}
              <p className="text-center text-xs text-gray-500">
                Don&apos;t have an account?{" "}
                <Link
                  href="/auth/register"
                  className="text-blue-600 font-semibold hover:underline"
                >
                  Register here
                </Link>
              </p>
            </div>
          </div>

          {/* Footer note */}
          <p className="text-center text-blue-200/60 text-xs mt-5">
            &copy; {new Date().getFullYear()} College Exam System. All rights
            reserved.
          </p>
        </div>
      </div>
    </div>
  );
}
