"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { authAPI, notificationsAPI } from "../utils/api";
import { clearAuthData, getUserFromStorage, ROLES } from "../utils/auth";

/* ─── Role nav configs ────────────────────────────────────────────────── */
const NAV_LINKS = {
  [ROLES.STUDENT]: [
    { label: "Dashboard", href: "/student/dashboard", icon: "🏠" },
    { label: "Exams", href: "/student/exams", icon: "📝" },
    { label: "Results", href: "/student/results", icon: "📊" },
    { label: "Attendance", href: "/student/attendance", icon: "📅" },
    { label: "Profile", href: "/student/profile", icon: "👤" },
  ],
  [ROLES.FACULTY]: [
    { label: "Dashboard", href: "/faculty/dashboard", icon: "🏠" },
    { label: "My Exams", href: "/faculty/exams", icon: "📝" },
    { label: "Results Entry", href: "/faculty/results", icon: "✏️" },
    { label: "Questions", href: "/faculty/questions", icon: "❓" },
    { label: "Subjects", href: "/faculty/subjects", icon: "📚" },
  ],
  [ROLES.EXAMINER]: [
    { label: "Dashboard", href: "/examiner/dashboard", icon: "🏠" },
    { label: "Review Exams", href: "/examiner/reviews", icon: "🔍" },
    { label: "Plagiarism Check", href: "/examiner/plagiarism", icon: "🛡️" },
  ],
  [ROLES.ADMIN]: [
    { label: "Dashboard", href: "/admin/dashboard", icon: "🏠" },
    { label: "Students", href: "/admin/students", icon: "🎓" },
    { label: "Faculty", href: "/admin/faculty", icon: "👨‍🏫" },
    { label: "Exams", href: "/admin/exams", icon: "📝" },
    { label: "Subjects", href: "/admin/subjects", icon: "📚" },
    { label: "Rooms", href: "/admin/rooms", icon: "🏫" },
  ],
  [ROLES.HOD]: [
    { label: "Dashboard", href: "/hod/dashboard", icon: "🏠" },
    { label: "Analytics", href: "/hod/analytics", icon: "📈" },
    { label: "Faculty", href: "/hod/faculty", icon: "👨‍🏫" },
    { label: "Students", href: "/hod/students", icon: "🎓" },
  ],
};

const ROLE_LABELS = {
  [ROLES.STUDENT]: "Student",
  [ROLES.FACULTY]: "Faculty",
  [ROLES.EXAMINER]: "Examiner",
  [ROLES.ADMIN]: "Admin",
  [ROLES.HOD]: "HOD",
};

const ROLE_COLORS = {
  [ROLES.STUDENT]: "bg-blue-100 text-blue-700",
  [ROLES.FACULTY]: "bg-purple-100 text-purple-700",
  [ROLES.EXAMINER]: "bg-orange-100 text-orange-700",
  [ROLES.ADMIN]: "bg-red-100 text-red-700",
  [ROLES.HOD]: "bg-teal-100 text-teal-700",
};

/* ─── Initials avatar ─────────────────────────────────────────────────── */
function Avatar({ name, size = "sm" }) {
  const initials = (name || "??")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
  const cls = size === "lg" ? "w-10 h-10 text-base" : "w-8 h-8 text-sm";
  return (
    <div
      className={`${cls} rounded-full bg-gradient-to-br from-blue-400 to-blue-600 text-white flex items-center justify-center font-extrabold select-none`}
    >
      {initials}
    </div>
  );
}

/* ─── Bell icon ───────────────────────────────────────────────────────── */
function BellIcon({ count, onClick }) {
  return (
    <button
      onClick={onClick}
      className="relative p-2 rounded-xl text-blue-100 hover:bg-blue-700/50 transition-colors focus:outline-none"
      title={count > 0 ? `${count} unread notifications` : "Notifications"}
    >
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
        />
      </svg>
      {count > 0 && (
        <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1 leading-none">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </button>
  );
}

/* ─── Notification panel ──────────────────────────────────────────────── */
function NotificationPanel({ notifications, onMarkRead, onClose }) {
  return (
    <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-2xl shadow-xl border border-gray-100 z-50 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 bg-gray-50">
        <p className="text-sm font-bold text-gray-800">Notifications</p>
        {notifications.filter((n) => !n.is_read).length > 0 && (
          <button
            onClick={() =>
              onMarkRead(
                notifications
                  .filter((n) => !n.is_read)
                  .map((n) => n.notification_id),
              )
            }
            className="text-xs text-blue-600 hover:underline font-medium"
          >
            Mark all read
          </button>
        )}
      </div>
      <div className="max-h-80 overflow-y-auto divide-y divide-gray-50">
        {notifications.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-3xl mb-2">🔔</p>
            <p className="text-gray-400 text-sm">All caught up!</p>
          </div>
        ) : (
          notifications.slice(0, 8).map((n) => (
            <div
              key={n.notification_id}
              className={`px-4 py-3 text-sm hover:bg-gray-50 cursor-pointer ${!n.is_read ? "bg-blue-50/50" : ""}`}
              onClick={() => !n.is_read && onMarkRead([n.notification_id])}
            >
              <div className="flex items-start gap-2">
                {!n.is_read && (
                  <span className="w-2 h-2 rounded-full bg-blue-500 mt-1.5 flex-shrink-0" />
                )}
                <div className={!n.is_read ? "" : "ml-4"}>
                  <p
                    className={`font-medium text-gray-800 ${!n.is_read ? "text-blue-900" : ""}`}
                  >
                    {n.title || n.message}
                  </p>
                  {n.title && n.message && (
                    <p className="text-gray-500 text-xs mt-0.5">{n.message}</p>
                  )}
                  {n.created_at && (
                    <p className="text-gray-400 text-[10px] mt-1">
                      {new Date(n.created_at).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   NAVBAR
═══════════════════════════════════════════════════════════════════════════ */
export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();

  const [user, setUser] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const avatarRef = useRef(null);
  const notifRef = useRef(null);

  /* ── Load user ── */
  useEffect(() => {
    const u = getUserFromStorage();
    setUser(u);
  }, []);

  /* ── Load notifications ── */
  useEffect(() => {
    if (!user) return;
    fetchNotifications();
    const id = setInterval(fetchNotifications, 60000); // poll every minute
    return () => clearInterval(id);
  }, [user]);

  const fetchNotifications = async () => {
    try {
      const res = await notificationsAPI.getAll(false);
      if (res.data?.status === "success") {
        const all = res.data.data?.notifications || res.data.data || [];
        setNotifications(all);
        setUnreadCount(all.filter((n) => !n.is_read).length);
      }
    } catch (err) {
      // silent fail for notifications
    }
  };

  /* ── Close dropdowns on outside click ── */
  useEffect(() => {
    const handler = (e) => {
      if (avatarRef.current && !avatarRef.current.contains(e.target))
        setAvatarOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target))
        setNotifOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  /* ── Logout ── */
  const handleLogout = async () => {
    try {
      await authAPI.logout();
    } catch {}
    clearAuthData();
    router.push("/auth/login");
  };

  /* ── Mark notifications read ── */
  const markAsRead = async (ids) => {
    try {
      await notificationsAPI.markAsRead(ids);
      setNotifications((prev) =>
        prev.map((n) =>
          ids.includes(n.notification_id) ? { ...n, is_read: true } : n,
        ),
      );
      setUnreadCount((prev) => Math.max(0, prev - ids.length));
    } catch {}
  };

  /* ── Nav links ── */
  const navLinks = user ? NAV_LINKS[user.role] || [] : [];

  const isActive = (href) =>
    pathname === href || pathname.startsWith(href + "/");

  /* Don't render on auth pages */
  const hideOnPaths = ["/auth/login", "/auth/register", "/auth/unauthorized"];
  if (!user || hideOnPaths.some((p) => pathname?.startsWith(p))) return null;

  const profileHref = user.role === ROLES.STUDENT ? "/student/profile" : "#";
  const roleLabel = ROLE_LABELS[user.role] || user.role;
  const roleColor = ROLE_COLORS[user.role] || "bg-gray-100 text-gray-700";

  return (
    <nav className="bg-gradient-to-r from-blue-700 to-blue-800 text-white shadow-lg sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* ── Brand ── */}
          <Link
            href={navLinks[0]?.href || "/"}
            className="flex items-center gap-2.5 font-extrabold text-white shrink-0 hover:opacity-90 transition-opacity"
          >
            <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center text-lg">
              🎓
            </div>
            <span className="hidden sm:block text-base tracking-tight">
              College Exam System
            </span>
            <span className="sm:hidden text-base tracking-tight">CES</span>
          </Link>

          {/* ── Desktop nav links ── */}
          <div className="hidden lg:flex items-center gap-0.5 flex-1 overflow-x-auto no-scrollbar">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-all ${
                  isActive(link.href)
                    ? "bg-white/25 text-white shadow-sm"
                    : "text-blue-100 hover:bg-white/15 hover:text-white"
                }`}
              >
                <span className="text-sm">{link.icon}</span>
                {link.label}
              </Link>
            ))}
          </div>

          {/* ── Right side ── */}
          <div className="flex items-center gap-1 shrink-0">
            {/* Notification bell */}
            <div className="relative" ref={notifRef}>
              <BellIcon
                count={unreadCount}
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setAvatarOpen(false);
                }}
              />
              {notifOpen && (
                <NotificationPanel
                  notifications={notifications}
                  onMarkRead={markAsRead}
                  onClose={() => setNotifOpen(false)}
                />
              )}
            </div>

            {/* Avatar + dropdown */}
            <div className="relative" ref={avatarRef}>
              <button
                onClick={() => {
                  setAvatarOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 px-2 py-1.5 rounded-xl hover:bg-white/15 transition-colors focus:outline-none"
              >
                <Avatar name={user.full_name} />
                <div className="hidden md:block text-left">
                  <p className="text-xs font-bold text-white leading-tight max-w-[120px] truncate">
                    {user.full_name}
                  </p>
                  <p className="text-[10px] text-blue-200 leading-tight">
                    {roleLabel}
                  </p>
                </div>
                <svg
                  className="w-3.5 h-3.5 text-blue-200 hidden md:block"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </button>

              {/* Dropdown */}
              {avatarOpen && (
                <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-2xl shadow-xl border border-gray-100 z-50 overflow-hidden">
                  {/* User info header */}
                  <div className="px-4 py-3 bg-gradient-to-br from-blue-50 to-blue-100 border-b border-blue-100">
                    <p className="text-sm font-bold text-gray-900 truncate">
                      {user.full_name}
                    </p>
                    <p className="text-xs text-gray-500 truncate">
                      {user.email}
                    </p>
                    <span
                      className={`inline-block mt-1.5 text-xs font-bold px-2 py-0.5 rounded-full ${roleColor}`}
                    >
                      {roleLabel}
                    </span>
                  </div>

                  <div className="py-1">
                    {user.role === ROLES.STUDENT && (
                      <Link
                        href="/student/profile"
                        onClick={() => setAvatarOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                      >
                        <span>👤</span>
                        My Profile
                      </Link>
                    )}
                    <button
                      onClick={() => {
                        setAvatarOpen(false);
                        handleLogout();
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
                    >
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
                          d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                        />
                      </svg>
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Hamburger (mobile) */}
            <button
              onClick={() => setMobileOpen((o) => !o)}
              className="lg:hidden p-2 rounded-xl text-blue-100 hover:bg-white/15 transition-colors focus:outline-none"
              aria-label="Toggle menu"
            >
              {mobileOpen ? (
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              ) : (
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* ── Mobile menu ── */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-blue-600/50 pb-4">
            {/* User info */}
            <div className="flex items-center gap-3 px-2 py-3 border-b border-blue-600/30 mb-2">
              <Avatar name={user.full_name} size="lg" />
              <div>
                <p className="text-sm font-bold text-white">{user.full_name}</p>
                <p className="text-xs text-blue-200">{user.email}</p>
                <span
                  className={`inline-block mt-1 text-xs font-bold px-2 py-0.5 rounded-full ${roleColor}`}
                >
                  {roleLabel}
                </span>
              </div>
            </div>

            {/* Nav links */}
            <div className="space-y-0.5">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                    isActive(link.href)
                      ? "bg-white/25 text-white"
                      : "text-blue-100 hover:bg-white/15"
                  }`}
                >
                  <span className="text-base w-5 text-center">{link.icon}</span>
                  {link.label}
                  {isActive(link.href) && (
                    <span className="ml-auto w-1.5 h-1.5 rounded-full bg-white" />
                  )}
                </Link>
              ))}
            </div>

            {/* Mobile footer actions */}
            <div className="mt-3 pt-3 border-t border-blue-600/30 space-y-0.5">
              {user.role === ROLES.STUDENT && (
                <Link
                  href="/student/profile"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-blue-100 hover:bg-white/15 transition-colors"
                >
                  <span className="text-base w-5 text-center">👤</span>
                  My Profile
                </Link>
              )}
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-red-300 hover:bg-red-500/20 transition-colors"
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                  />
                </svg>
                Sign Out
              </button>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
