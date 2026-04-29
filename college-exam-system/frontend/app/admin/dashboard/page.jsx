"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { adminAPI } from "../../../utils/api";
import { getUserFromStorage, requireRole, ROLES } from "../../../utils/auth";

// ── Toast notification ──────────────────────────────────────────────────────
function Toast({ toasts, removeToast }) {
  return (
    <div className="fixed top-4 right-4 z-50 space-y-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg text-white text-sm font-medium transition-all ${
            t.type === "success" ? "bg-green-600" : "bg-red-600"
          }`}
        >
          <span>{t.type === "success" ? "✓" : "✕"}</span>
          <span>{t.message}</span>
          <button
            onClick={() => removeToast(t.id)}
            className="ml-2 opacity-70 hover:opacity-100"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}

// ── Inline bar chart ────────────────────────────────────────────────────────
function BarChart({ data, label, color = "bg-blue-500" }) {
  if (!data || data.length === 0) {
    return (
      <p className="text-gray-400 text-sm text-center py-4">
        No data available
      </p>
    );
  }
  const max = Math.max(...data.map((d) => d.value || 0), 1);
  return (
    <div className="space-y-2">
      {data.map((item, i) => (
        <div key={i} className="flex items-center gap-2 text-sm">
          <span className="w-20 text-right text-gray-500 truncate text-xs">
            {item.label}
          </span>
          <div className="flex-1 bg-gray-100 rounded-full h-5 overflow-hidden">
            <div
              className={`${color} h-5 rounded-full transition-all duration-500`}
              style={{ width: `${((item.value || 0) / max) * 100}%` }}
            />
          </div>
          <span className="w-8 text-gray-700 font-semibold text-xs">
            {item.value}
          </span>
        </div>
      ))}
    </div>
  );
}

// ── Stat card ───────────────────────────────────────────────────────────────
function StatCard({ label, value, icon, color, href, trend }) {
  return (
    <Link href={href} className="block">
      <div
        className={`bg-white rounded-xl shadow-sm border border-gray-100 p-5 hover:shadow-md transition-shadow`}
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">
              {label}
            </p>
            <p className={`text-3xl font-bold mt-1 ${color}`}>{value ?? "—"}</p>
            {trend !== undefined && (
              <p className="text-xs text-green-600 mt-1">
                ↑ {trend}% this month
              </p>
            )}
          </div>
          <div className={`text-3xl select-none`}>{icon}</div>
        </div>
        <p className="text-xs text-blue-600 mt-3 font-medium">Manage →</p>
      </div>
    </Link>
  );
}

// ── Status badge ────────────────────────────────────────────────────────────
function StatusBadge({ status }) {
  const map = {
    SCHEDULED: "bg-blue-100 text-blue-700",
    ONGOING: "bg-yellow-100 text-yellow-700",
    COMPLETED: "bg-green-100 text-green-700",
    CANCELLED: "bg-red-100 text-red-700",
    DRAFT: "bg-gray-100 text-gray-600",
  };
  return (
    <span
      className={`px-2 py-0.5 rounded-full text-xs font-semibold ${map[status] || "bg-gray-100 text-gray-600"}`}
    >
      {status}
    </span>
  );
}

// ── Main page ───────────────────────────────────────────────────────────────
export default function AdminDashboard() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [dashData, setDashData] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [toasts, setToasts] = useState([]);
  const [activeTab, setActiveTab] = useState("overview");

  const addToast = (message, type = "success") => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => removeToast(id), 4000);
  };
  const removeToast = (id) =>
    setToasts((prev) => prev.filter((t) => t.id !== id));

  useEffect(() => {
    requireRole([ROLES.ADMIN], router);
    loadAll();
  }, []);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [dashRes, logsRes] = await Promise.allSettled([
        adminAPI.getDashboard(),
        adminAPI.getAuditLogs({ limit: 8 }),
      ]);

      if (
        dashRes.status === "fulfilled" &&
        dashRes.value.data?.status === "success"
      ) {
        setDashData(dashRes.value.data.data);
      } else {
        // Provide fallback sample data so page is still useful
        setDashData(getSampleData());
        addToast("Dashboard API unavailable — showing sample data", "error");
      }

      if (
        logsRes.status === "fulfilled" &&
        logsRes.value.data?.status === "success"
      ) {
        setAuditLogs(
          logsRes.value.data.data?.logs || logsRes.value.data.data || [],
        );
      }
    } catch (err) {
      console.error(err);
      setDashData(getSampleData());
      addToast("Failed to load dashboard data", "error");
    } finally {
      setLoading(false);
    }
  };

  const getSampleData = () => ({
    total_students: 0,
    total_faculty: 0,
    total_exams: 0,
    pending_results: 0,
    total_subjects: 0,
    total_rooms: 0,
    recent_exams: [],
    top_performers: [],
    branch_distribution: [],
    exam_type_distribution: [],
    upcoming_exams_count: 0,
    active_students: 0,
  });

  // ── Derived chart data ───────────────────────────────────────────────────
  const branchChartData = (dashData?.branch_distribution || []).map((b) => ({
    label: b.branch || b.label,
    value: Number(b.count || b.value || 0),
  }));

  const examTypeData = (dashData?.exam_type_distribution || []).map((e) => ({
    label: e.exam_type || e.label,
    value: Number(e.count || e.value || 0),
  }));

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-gray-500 text-sm">Loading dashboard…</p>
      </div>
    );
  }

  const d = dashData || getSampleData();

  return (
    <div className="min-h-screen bg-gray-50">
      <Toast toasts={toasts} removeToast={removeToast} />

      {/* ── Header ── */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              Admin Dashboard
            </h1>
            <p className="text-sm text-gray-500 mt-0.5">
              Welcome back — here's what's happening today
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={loadAll}
              className="flex items-center gap-1 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
            >
              <span>↻</span> Refresh
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* ── Stats Grid ── */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard
            label="Total Students"
            value={d.total_students}
            icon="👨‍🎓"
            color="text-blue-600"
            href="/admin/students"
            trend={d.student_growth}
          />
          <StatCard
            label="Total Faculty"
            value={d.total_faculty}
            icon="👨‍🏫"
            color="text-green-600"
            href="/admin/faculty"
            trend={d.faculty_growth}
          />
          <StatCard
            label="Total Exams"
            value={d.total_exams}
            icon="📝"
            color="text-orange-600"
            href="/admin/exams"
          />
          <StatCard
            label="Pending Results"
            value={d.pending_results}
            icon="⏳"
            color="text-red-600"
            href="/admin/results"
          />
        </div>

        {/* ── Secondary stats ── */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 text-center">
            <p className="text-2xl font-bold text-purple-600">
              {d.total_subjects ?? 0}
            </p>
            <p className="text-xs text-gray-500 mt-1">Active Subjects</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 text-center">
            <p className="text-2xl font-bold text-teal-600">
              {d.total_rooms ?? 0}
            </p>
            <p className="text-xs text-gray-500 mt-1">Total Rooms</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 text-center">
            <p className="text-2xl font-bold text-indigo-600">
              {d.upcoming_exams_count ?? 0}
            </p>
            <p className="text-xs text-gray-500 mt-1">Upcoming Exams</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 text-center">
            <p className="text-2xl font-bold text-pink-600">
              {d.active_students ?? 0}
            </p>
            <p className="text-xs text-gray-500 mt-1">Active Students</p>
          </div>
        </div>

        {/* ── Quick Actions ── */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <h2 className="text-base font-semibold text-gray-700 mb-4">
            Quick Actions
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
            {[
              {
                href: "/admin/students",
                icon: "👨‍🎓",
                label: "Students",
                bg: "bg-blue-50   hover:bg-blue-100   border-blue-200",
              },
              {
                href: "/admin/faculty",
                icon: "👨‍🏫",
                label: "Faculty",
                bg: "bg-green-50  hover:bg-green-100  border-green-200",
              },
              {
                href: "/admin/subjects",
                icon: "📚",
                label: "Subjects",
                bg: "bg-yellow-50 hover:bg-yellow-100 border-yellow-200",
              },
              {
                href: "/admin/exams",
                icon: "📝",
                label: "Exams",
                bg: "bg-purple-50 hover:bg-purple-100 border-purple-200",
              },
              {
                href: "/admin/rooms",
                icon: "🏫",
                label: "Rooms",
                bg: "bg-pink-50   hover:bg-pink-100   border-pink-200",
              },
              {
                href: "/admin/departments",
                icon: "🏛️",
                label: "Departments",
                bg: "bg-teal-50   hover:bg-teal-100   border-teal-200",
              },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`${item.bg} border rounded-lg p-3 text-center transition-colors`}
              >
                <div className="text-2xl mb-1">{item.icon}</div>
                <div className="text-xs font-medium text-gray-700">
                  {item.label}
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* ── Tabs ── */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="border-b border-gray-100 flex">
            {["overview", "charts", "audit"].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-5 py-3 text-sm font-medium capitalize transition-colors ${
                  activeTab === tab
                    ? "border-b-2 border-blue-600 text-blue-600"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                {tab === "overview"
                  ? "Recent Exams & Performers"
                  : tab === "charts"
                    ? "Analytics"
                    : "Audit Logs"}
              </button>
            ))}
          </div>

          {/* Overview Tab */}
          {activeTab === "overview" && (
            <div className="p-5 grid md:grid-cols-2 gap-6">
              {/* Recent Exams */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold text-gray-700">Recent Exams</h3>
                  <Link
                    href="/admin/exams"
                    className="text-xs text-blue-600 hover:underline"
                  >
                    View all →
                  </Link>
                </div>
                {(d.recent_exams || []).length === 0 ? (
                  <div className="text-center py-8 text-gray-400">
                    <div className="text-4xl mb-2">📋</div>
                    <p className="text-sm">No recent exams</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-xs text-gray-500 border-b border-gray-100">
                          <th className="pb-2 text-left font-medium">Exam</th>
                          <th className="pb-2 text-left font-medium">
                            Subject
                          </th>
                          <th className="pb-2 text-left font-medium">Date</th>
                          <th className="pb-2 text-left font-medium">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50">
                        {(d.recent_exams || []).slice(0, 6).map((exam, i) => (
                          <tr key={i} className="hover:bg-gray-50">
                            <td className="py-2 font-medium text-gray-800 max-w-[120px] truncate">
                              {exam.exam_name}
                            </td>
                            <td className="py-2 text-gray-500 max-w-[100px] truncate">
                              {exam.subject_name}
                            </td>
                            <td className="py-2 text-gray-500 whitespace-nowrap">
                              {exam.exam_date
                                ? new Date(exam.exam_date).toLocaleDateString(
                                    "en-IN",
                                    { day: "2-digit", month: "short" },
                                  )
                                : "—"}
                            </td>
                            <td className="py-2">
                              <StatusBadge status={exam.status} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Top Performers */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold text-gray-700">
                    Top Performers
                  </h3>
                  <Link
                    href="/admin/results"
                    className="text-xs text-blue-600 hover:underline"
                  >
                    View all →
                  </Link>
                </div>
                {(d.top_performers || []).length === 0 ? (
                  <div className="text-center py-8 text-gray-400">
                    <div className="text-4xl mb-2">🏆</div>
                    <p className="text-sm">No performance data yet</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {(d.top_performers || []).slice(0, 6).map((p, i) => (
                      <div
                        key={i}
                        className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50"
                      >
                        <div
                          className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0 ${
                            i === 0
                              ? "bg-yellow-400"
                              : i === 1
                                ? "bg-gray-400"
                                : i === 2
                                  ? "bg-orange-400"
                                  : "bg-blue-400"
                          }`}
                        >
                          {i + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-800 truncate">
                            {p.full_name || p.student_name}
                          </p>
                          <p className="text-xs text-gray-500">
                            {p.branch} · Sem {p.semester}
                          </p>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <p className="text-sm font-bold text-blue-600">
                            {p.cgpa || p.percentage || p.score}
                          </p>
                          <p className="text-xs text-gray-400">
                            {p.cgpa ? "CGPA" : "%"}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Charts Tab */}
          {activeTab === "charts" && (
            <div className="p-5 grid md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-semibold text-gray-700 mb-3">
                  Students by Branch
                </h3>
                {branchChartData.length > 0 ? (
                  <BarChart data={branchChartData} color="bg-blue-500" />
                ) : (
                  <div className="text-center py-8 text-gray-400">
                    <div className="text-4xl mb-2">📊</div>
                    <p className="text-sm">No branch data available</p>
                  </div>
                )}
              </div>
              <div>
                <h3 className="font-semibold text-gray-700 mb-3">
                  Exams by Type
                </h3>
                {examTypeData.length > 0 ? (
                  <BarChart data={examTypeData} color="bg-purple-500" />
                ) : (
                  <div className="text-center py-8 text-gray-400">
                    <div className="text-4xl mb-2">📊</div>
                    <p className="text-sm">No exam type data available</p>
                  </div>
                )}
              </div>

              {/* Semester Distribution (inline svg donut placeholder) */}
              <div className="md:col-span-2">
                <h3 className="font-semibold text-gray-700 mb-3">
                  Semester-wise Enrollment
                </h3>
                {(d.semester_distribution || []).length > 0 ? (
                  <BarChart
                    data={(d.semester_distribution || []).map((s) => ({
                      label: `Sem ${s.semester}`,
                      value: Number(s.count || 0),
                    }))}
                    color="bg-teal-500"
                  />
                ) : (
                  <div className="grid grid-cols-4 md:grid-cols-8 gap-2">
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                      <div
                        key={sem}
                        className="bg-teal-50 rounded-lg p-3 text-center border border-teal-100"
                      >
                        <p className="text-lg font-bold text-teal-600">—</p>
                        <p className="text-xs text-gray-500 mt-1">Sem {sem}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Audit Logs Tab */}
          {activeTab === "audit" && (
            <div className="p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-gray-700">Recent Activity</h3>
                <Link
                  href="/admin/settings"
                  className="text-xs text-blue-600 hover:underline"
                >
                  View full log →
                </Link>
              </div>
              {auditLogs.length === 0 ? (
                <div className="text-center py-8 text-gray-400">
                  <div className="text-4xl mb-2">🔍</div>
                  <p className="text-sm">No audit logs available</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-xs text-gray-500 border-b border-gray-100">
                        <th className="pb-2 text-left font-medium">User</th>
                        <th className="pb-2 text-left font-medium">Action</th>
                        <th className="pb-2 text-left font-medium">Entity</th>
                        <th className="pb-2 text-left font-medium">
                          IP Address
                        </th>
                        <th className="pb-2 text-left font-medium">Time</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {auditLogs.map((log, i) => (
                        <tr key={i} className="hover:bg-gray-50">
                          <td className="py-2 font-medium text-gray-800">
                            {log.user_name || log.user_id || "—"}
                          </td>
                          <td className="py-2">
                            <span
                              className={`px-2 py-0.5 rounded text-xs font-medium ${
                                log.action?.includes("DELETE")
                                  ? "bg-red-100 text-red-700"
                                  : log.action?.includes("CREATE") ||
                                      log.action?.includes("INSERT")
                                    ? "bg-green-100 text-green-700"
                                    : log.action?.includes("UPDATE")
                                      ? "bg-yellow-100 text-yellow-700"
                                      : "bg-gray-100 text-gray-600"
                              }`}
                            >
                              {log.action}
                            </span>
                          </td>
                          <td className="py-2 text-gray-500">
                            {log.entity_type || "—"}
                          </td>
                          <td className="py-2 text-gray-400 font-mono text-xs">
                            {log.ip_address || "—"}
                          </td>
                          <td className="py-2 text-gray-400 text-xs whitespace-nowrap">
                            {log.created_at
                              ? new Date(log.created_at).toLocaleString(
                                  "en-IN",
                                  {
                                    day: "2-digit",
                                    month: "short",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  },
                                )
                              : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── Footer info ── */}
        <p className="text-center text-xs text-gray-400 pb-4">
          College Exam System · Admin Panel · Data refreshes on page load
        </p>
      </div>
    </div>
  );
}
