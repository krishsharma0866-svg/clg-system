"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import Link from "next/link";
import { adminAPI } from "../../../utils/api";
import { requireRole, ROLES } from "../../../utils/auth";
import { useRefresh } from "../../../context/RefreshContext";

// ── tiny helpers ──────────────────────────────────────────────────────────────
function StatCard({ icon, label, value, sub, color, href }) {
  const inner = (
    <div
      className={`relative overflow-hidden rounded-2xl p-5 border transition-all duration-200 hover:shadow-lg group ${color}`}
    >
      <div className="absolute -right-3 -top-3 w-20 h-20 rounded-full bg-white/10" />
      <div className="absolute -right-1 -bottom-5 w-12 h-12 rounded-full bg-white/10" />
      <div className="relative">
        <div className="text-2xl mb-2">{icon}</div>
        <div className="text-3xl font-extrabold tracking-tight">
          {value ?? "—"}
        </div>
        <div className="text-sm font-medium opacity-90 mt-0.5">{label}</div>
        {sub && <div className="text-xs opacity-70 mt-1">{sub}</div>}
      </div>
    </div>
  );
  return href ? <Link href={href}>{inner}</Link> : inner;
}

function SectionTitle({ children, action }) {
  return (
    <div className="flex items-center justify-between mb-3">
      <h2 className="text-lg font-bold text-gray-900 dark:text-white">
        {children}
      </h2>
      {action}
    </div>
  );
}

function Badge({ children, color = "gray" }) {
  const map = {
    green:
      "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
    red: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
    yellow:
      "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300",
    blue: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
    purple:
      "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
    gray: "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300",
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${map[color] || map.gray}`}
    >
      {children}
    </span>
  );
}

function statusColor(status) {
  if (!status) return "gray";
  const s = status.toUpperCase();
  if (s === "SCHEDULED") return "blue";
  if (s === "ONGOING") return "green";
  if (s === "COMPLETED") return "gray";
  if (s === "CANCELLED") return "red";
  if (s === "PUBLISHED") return "green";
  if (s === "DRAFT") return "yellow";
  if (s === "PASS") return "green";
  if (s === "FAIL") return "red";
  if (s === "SUSPICIOUS") return "red";
  return "gray";
}

function roleColor(role) {
  const m = {
    ADMIN: "red",
    HOD: "purple",
    FACULTY: "blue",
    STUDENT: "green",
    EXAMINER: "yellow",
  };
  return m[role] || "gray";
}

// Mini horizontal bar chart (no external lib)
function MiniBar({ label, value, max, color = "#6366F1" }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-gray-500 dark:text-gray-400 w-24 truncate flex-shrink-0">
        {label}
      </span>
      <div className="flex-1 bg-gray-100 dark:bg-gray-800 rounded-full h-2 overflow-hidden">
        <div
          className="h-2 rounded-full transition-all duration-700"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
      <span className="text-xs font-bold text-gray-700 dark:text-gray-300 w-6 text-right">
        {value}
      </span>
    </div>
  );
}

const BRANCH_COLORS = [
  "#6366F1",
  "#10B981",
  "#F59E0B",
  "#EF4444",
  "#8B5CF6",
  "#06B6D4",
];

export default function AdminDashboard() {
  const { refreshKey } = useRefresh();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);
  const [pulse, setPulse] = useState(false);
  const pollRef = useRef(null);
  const POLL_MS = 15000;

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError("");
    try {
      const res = await adminAPI.getDashboard();
      if (res.data.status === "success") {
        setData(res.data.data);
        setLastUpdated(new Date());
        setPulse(true);
        setTimeout(() => setPulse(false), 600);
      }
    } catch (e) {
      setError(
        e.response?.data?.message ||
          "Failed to load dashboard. Is the backend running?",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!requireRole(ROLES.ADMIN, { push: () => {} })) return;
    load();
    pollRef.current = setInterval(() => load(true), POLL_MS);
    return () => clearInterval(pollRef.current);
  }, [load, refreshKey]);

  const s = data?.stats || {};
  const charts = data?.charts || {};

  // ── loading skeleton ──────────────────────────────────────────────────────
  if (loading && !data) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded-xl w-64" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <div
              key={i}
              className="h-28 bg-gray-200 dark:bg-gray-700 rounded-2xl"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-64 bg-gray-200 dark:bg-gray-700 rounded-2xl" />
          <div className="h-64 bg-gray-200 dark:bg-gray-700 rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
            ⚙️ Admin Dashboard
            {pulse && (
              <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
            )}
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1 text-sm">
            Real-time system overview — auto-refreshes every {POLL_MS / 1000}s
            {lastUpdated && (
              <span className="ml-2 text-xs text-gray-400">
                · Last updated: {lastUpdated.toLocaleTimeString()}
              </span>
            )}
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/admin/database"
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-900/20 dark:hover:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 transition-colors"
          >
            🗄️ Database
          </Link>
          <button
            onClick={() => load(false)}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 transition-colors disabled:opacity-50"
          >
            <svg
              className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
            {loading ? "Refreshing…" : "Refresh"}
          </button>
        </div>
      </div>

      {/* ── Error ── */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4 flex items-start gap-3">
          <span className="text-red-500 text-xl">⚠️</span>
          <div>
            <p className="font-semibold text-red-700 dark:text-red-400 text-sm">
              Dashboard Error
            </p>
            <p className="text-red-600 dark:text-red-500 text-xs mt-0.5">
              {error}
            </p>
            <p className="text-red-500 text-xs mt-1">
              Make sure PHP backend is running:{" "}
              <code className="bg-red-100 dark:bg-red-900/40 px-1 rounded">
                cd backend &amp;&amp; php -S localhost:8000
              </code>
            </p>
          </div>
          <button
            onClick={() => setError("")}
            className="ml-auto text-red-400 hover:text-red-600 text-lg"
          >
            ×
          </button>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════
          ROW 1 — Primary stat cards
      ══════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard
          icon="🎓"
          label="Total Students"
          value={s.students}
          sub={`${s.new_users_7d ?? 0} new this week`}
          color="bg-gradient-to-br from-blue-500 to-blue-700 text-white border-blue-600"
          href="/admin/students"
        />
        <StatCard
          icon="📚"
          label="Faculty Members"
          value={s.faculty}
          sub={`${s.examiners ?? 0} examiners · ${s.hods ?? 0} HODs`}
          color="bg-gradient-to-br from-purple-500 to-purple-700 text-white border-purple-600"
          href="/admin/faculty"
        />
        <StatCard
          icon="📝"
          label="Upcoming Exams"
          value={s.upcoming_exams}
          sub={`${s.ongoing_exams ?? 0} ongoing · ${s.completed_exams ?? 0} done`}
          color="bg-gradient-to-br from-emerald-500 to-emerald-700 text-white border-emerald-600"
          href="/admin/schedule"
        />
        <StatCard
          icon="📊"
          label="Pending Results"
          value={s.pending_results}
          sub={`${s.published_results ?? 0} published`}
          color="bg-gradient-to-br from-orange-500 to-orange-700 text-white border-orange-600"
          href="/admin/results"
        />
      </div>

      {/* ══════════════════════════════════════════════════════════════
          ROW 2 — Secondary metric cards
      ══════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        {[
          {
            icon: "📋",
            label: "Subjects",
            value: s.total_subjects,
            color:
              "bg-sky-50 dark:bg-sky-900/20 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800",
          },
          {
            icon: "🚪",
            label: "Rooms",
            value: s.available_rooms,
            color:
              "bg-teal-50 dark:bg-teal-900/20 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800",
          },
          {
            icon: "🏛️",
            label: "Departments",
            value: s.total_departments,
            color:
              "bg-violet-50 dark:bg-violet-900/20 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-800",
          },
          {
            icon: "❓",
            label: "Questions",
            value: s.total_questions,
            color:
              "bg-rose-50 dark:bg-rose-900/20 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800",
          },
          {
            icon: "🔑",
            label: "Sessions",
            value: s.active_sessions,
            color:
              "bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800",
          },
          {
            icon: "✅",
            label: "Pass Rate",
            value: `${s.pass_rate ?? 0}%`,
            color:
              "bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800",
          },
          {
            icon: "🎯",
            label: "Avg CGPA",
            value: s.avg_cgpa ?? "0.00",
            color:
              "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800",
          },
          {
            icon: "⚠️",
            label: "Suspicious",
            value: s.suspicious_attempts ?? 0,
            color:
              "bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800",
          },
        ].map((card) => (
          <div
            key={card.label}
            className={`rounded-xl p-3 text-center ${card.color}`}
          >
            <div className="text-xl mb-1">{card.icon}</div>
            <div className="text-xl font-extrabold">{card.value ?? "—"}</div>
            <div className="text-xs font-medium opacity-80">{card.label}</div>
          </div>
        ))}
      </div>

      {/* ══════════════════════════════════════════════════════════════
          ROW 3 — Charts + Live attempts
      ══════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Branch distribution */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 p-5">
          <SectionTitle>👥 Students by Branch</SectionTitle>
          {(charts.branch_distribution || []).length === 0 ? (
            <p className="text-gray-400 text-sm text-center py-6">No data</p>
          ) : (
            <div className="space-y-3">
              {(charts.branch_distribution || []).map((b, i) => (
                <MiniBar
                  key={b.branch}
                  label={b.branch}
                  value={b.count}
                  max={Math.max(
                    ...(charts.branch_distribution || []).map((x) => x.count),
                    1,
                  )}
                  color={BRANCH_COLORS[i % BRANCH_COLORS.length]}
                />
              ))}
            </div>
          )}
        </div>

        {/* Semester distribution */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 p-5">
          <SectionTitle>📅 Students by Semester</SectionTitle>
          {(charts.semester_distribution || []).length === 0 ? (
            <p className="text-gray-400 text-sm text-center py-6">No data</p>
          ) : (
            <div className="space-y-3">
              {(charts.semester_distribution || []).map((sem, i) => (
                <MiniBar
                  key={sem.semester}
                  label={`Semester ${sem.semester}`}
                  value={sem.count}
                  max={Math.max(
                    ...(charts.semester_distribution || []).map((x) => x.count),
                    1,
                  )}
                  color={BRANCH_COLORS[i % BRANCH_COLORS.length]}
                />
              ))}
            </div>
          )}
        </div>

        {/* Live exam attempts */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 p-5">
          <SectionTitle>
            🔴 Live Exam Attempts
            <span className="flex items-center gap-1 text-xs text-emerald-500 font-medium">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              Live
            </span>
          </SectionTitle>
          {(data?.live_attempts || []).length === 0 ? (
            <div className="text-center py-8">
              <div className="text-4xl mb-2">✅</div>
              <p className="text-gray-400 text-sm">No active exam sessions</p>
            </div>
          ) : (
            <div className="space-y-3">
              {(data?.live_attempts || []).map((a) => (
                <div
                  key={a.attempt_id}
                  className={`rounded-xl p-3 text-sm border ${a.status === "SUSPICIOUS" ? "bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800" : "bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800"}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-gray-800 dark:text-gray-200 truncate">
                      {a.student_name}
                    </span>
                    <Badge color={statusColor(a.status)}>{a.status}</Badge>
                  </div>
                  <p className="text-gray-500 dark:text-gray-400 text-xs mt-0.5 truncate">
                    {a.exam_name}
                  </p>
                  {a.tab_switch_count > 0 && (
                    <p className="text-red-500 text-xs mt-1">
                      ⚠ {a.tab_switch_count} tab switch(es)
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════
          ROW 4 — Recent exams table + Top students
      ══════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent exams */}
        <div className="lg:col-span-2 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
            <h2 className="font-bold text-gray-900 dark:text-white">
              📝 Recent Exams
            </h2>
            <Link
              href="/admin/schedule"
              className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
            >
              View all →
            </Link>
          </div>
          {(data?.recent_exams || []).length === 0 ? (
            <div className="p-8 text-center text-gray-400">No exams yet</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 dark:bg-gray-800">
                    {[
                      "Exam",
                      "Subject",
                      "Branch/Sem",
                      "Date",
                      "Duration",
                      "Status",
                    ].map((h) => (
                      <th
                        key={h}
                        className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide whitespace-nowrap"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                  {(data?.recent_exams || []).map((e) => (
                    <tr
                      key={e.exam_id}
                      className="hover:bg-blue-50 dark:hover:bg-blue-900/10 transition-colors"
                    >
                      <td className="px-4 py-2.5">
                        <p className="font-medium text-gray-900 dark:text-white">
                          {e.exam_name}
                        </p>
                        <p className="text-xs text-gray-400">
                          {e.total_marks} marks
                        </p>
                      </td>
                      <td className="px-4 py-2.5 text-gray-600 dark:text-gray-400 whitespace-nowrap">
                        <span className="font-mono text-xs bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 rounded">
                          {e.subject_code}
                        </span>
                        <span className="ml-1.5">{e.subject_name}</span>
                      </td>
                      <td className="px-4 py-2.5 text-gray-600 dark:text-gray-400 whitespace-nowrap">
                        {e.branch} / Sem {e.semester}
                      </td>
                      <td className="px-4 py-2.5 text-gray-600 dark:text-gray-400 whitespace-nowrap">
                        <p>{e.exam_date}</p>
                        <p className="text-xs text-gray-400">{e.start_time}</p>
                      </td>
                      <td className="px-4 py-2.5 text-gray-600 dark:text-gray-400 whitespace-nowrap">
                        {e.duration_minutes} min
                      </td>
                      <td className="px-4 py-2.5">
                        <Badge color={statusColor(e.status)}>{e.status}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Top students */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800">
            <h2 className="font-bold text-gray-900 dark:text-white">
              🏆 Top Performers
            </h2>
          </div>
          {(data?.top_students || []).length === 0 ? (
            <div className="p-8 text-center text-gray-400">
              <div className="text-4xl mb-2">🎓</div>
              <p className="text-sm">No student data yet</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-50 dark:divide-gray-800">
              {(data?.top_students || []).map((st, idx) => (
                <div
                  key={st.enrollment_no}
                  className="px-5 py-3 flex items-center gap-3"
                >
                  <div
                    className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-extrabold ${
                      idx === 0
                        ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300"
                        : idx === 1
                          ? "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300"
                          : idx === 2
                            ? "bg-orange-100 text-orange-600 dark:bg-orange-900/40 dark:text-orange-300"
                            : "bg-blue-50 text-blue-500 dark:bg-blue-900/20 dark:text-blue-400"
                    }`}
                  >
                    {idx === 0
                      ? "🥇"
                      : idx === 1
                        ? "🥈"
                        : idx === 2
                          ? "🥉"
                          : idx + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900 dark:text-white text-sm truncate">
                      {st.name}
                    </p>
                    <p className="text-xs text-gray-400 truncate">
                      {st.enrollment_no} · {st.branch} Sem {st.semester}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-sm font-extrabold text-indigo-600 dark:text-indigo-400">
                      {st.cgpa}
                    </p>
                    <p className="text-xs text-gray-400">CGPA</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════
          ROW 5 — Recent results + Recent registrations
      ══════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent results */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
            <h2 className="font-bold text-gray-900 dark:text-white">
              📊 Recent Results
            </h2>
            <Link
              href="/admin/results"
              className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
            >
              View all →
            </Link>
          </div>
          {(data?.recent_results || []).length === 0 ? (
            <div className="p-8 text-center text-gray-400">No results yet</div>
          ) : (
            <div className="divide-y divide-gray-50 dark:divide-gray-800">
              {(data?.recent_results || []).map((r) => (
                <div
                  key={r.result_id}
                  className="px-5 py-3 flex items-center gap-3"
                >
                  <div
                    className={`flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center text-sm font-extrabold ${r.pass_fail === "PASS" ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300" : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300"}`}
                  >
                    {r.grade_letter || "—"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900 dark:text-white text-sm truncate">
                      {r.student_name}
                    </p>
                    <p className="text-xs text-gray-400 truncate">
                      {r.exam_name}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0 space-y-0.5">
                    <p className="text-xs font-bold text-gray-700 dark:text-gray-300">
                      {r.marks_obtained}/{r.total_marks}
                    </p>
                    <Badge color={statusColor(r.pass_fail)}>
                      {r.pass_fail}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent registrations */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
            <h2 className="font-bold text-gray-900 dark:text-white">
              👤 Recent Registrations
            </h2>
            <span className="text-xs text-gray-400">
              {s.new_users_7d ?? 0} this week
            </span>
          </div>
          {(data?.recent_users || []).length === 0 ? (
            <div className="p-8 text-center text-gray-400">No users yet</div>
          ) : (
            <div className="divide-y divide-gray-50 dark:divide-gray-800">
              {(data?.recent_users || []).map((u) => (
                <div
                  key={u.user_id}
                  className="px-5 py-3 flex items-center gap-3"
                >
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                    {u.full_name?.charAt(0)?.toUpperCase() || "?"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900 dark:text-white text-sm truncate">
                      {u.full_name}
                    </p>
                    <p className="text-xs text-gray-400 truncate">{u.email}</p>
                  </div>
                  <div className="flex-shrink-0">
                    <Badge color={roleColor(u.role)}>{u.role}</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════
          ROW 6 — Quick actions + System info
      ══════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick actions */}
        <div className="lg:col-span-2 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 p-5">
          <SectionTitle>⚡ Quick Actions</SectionTitle>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[
              {
                href: "/admin/students",
                icon: "🎓",
                label: "Manage Students",
                color:
                  "bg-blue-50 hover:bg-blue-100 dark:bg-blue-900/20 dark:hover:bg-blue-900/40 text-blue-700 dark:text-blue-300",
              },
              {
                href: "/admin/faculty",
                icon: "📚",
                label: "Manage Faculty",
                color:
                  "bg-purple-50 hover:bg-purple-100 dark:bg-purple-900/20 dark:hover:bg-purple-900/40 text-purple-700 dark:text-purple-300",
              },
              {
                href: "/admin/schedule",
                icon: "📅",
                label: "Schedule Exam",
                color:
                  "bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-900/20 dark:hover:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300",
              },
              {
                href: "/admin/results",
                icon: "📊",
                label: "Publish Results",
                color:
                  "bg-orange-50 hover:bg-orange-100 dark:bg-orange-900/20 dark:hover:bg-orange-900/40 text-orange-700 dark:text-orange-300",
              },
              {
                href: "/admin/rooms",
                icon: "🚪",
                label: "Manage Rooms",
                color:
                  "bg-teal-50 hover:bg-teal-100 dark:bg-teal-900/20 dark:hover:bg-teal-900/40 text-teal-700 dark:text-teal-300",
              },
              {
                href: "/admin/database",
                icon: "🗄️",
                label: "Database Viewer",
                color:
                  "bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-900/20 dark:hover:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300",
              },
            ].map((a) => (
              <Link
                key={a.href}
                href={a.href}
                className={`flex flex-col items-center gap-2 p-4 rounded-xl font-medium text-sm text-center transition-colors ${a.color}`}
              >
                <span className="text-2xl">{a.icon}</span>
                {a.label}
              </Link>
            ))}
          </div>
        </div>

        {/* System info */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 p-5">
          <SectionTitle>🖥️ System Info</SectionTitle>
          <div className="space-y-2 text-sm">
            {[
              ["Database", "SQLite 3"],
              ["DB File", "exam_system.db"],
              ["DB Size", data?.system?.db_size_human || "—"],
              ["PHP Version", data?.system?.php_version || "—"],
              ["Active Sessions", s.active_sessions ?? 0],
              ["Total Users", s.total_users ?? 0],
              [
                "Server Time",
                data?.system?.server_time
                  ? new Date(data.system.server_time).toLocaleTimeString()
                  : "—",
              ],
              ["Unread Notifs", s.unread_notifications ?? 0],
            ].map(([k, v]) => (
              <div
                key={k}
                className="flex items-center justify-between py-1.5 border-b border-gray-50 dark:border-gray-800 last:border-0"
              >
                <span className="text-gray-500 dark:text-gray-400">{k}</span>
                <span className="font-semibold text-gray-800 dark:text-gray-200">
                  {String(v)}
                </span>
              </div>
            ))}
          </div>

          {/* Role distribution mini chart */}
          <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800">
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3">
              Role Distribution
            </p>
            <div className="space-y-2">
              {(charts.role_distribution || []).map((r, i) => (
                <MiniBar
                  key={r.role}
                  label={r.role}
                  value={r.count}
                  max={Math.max(
                    ...(charts.role_distribution || []).map((x) => x.count),
                    1,
                  )}
                  color={BRANCH_COLORS[i % BRANCH_COLORS.length]}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
