"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { authAPI, subjectsAPI, examsAPI, resultsAPI } from "../../../utils/api";
import { getUserFromStorage } from "../../../utils/auth";

export default function FacultyDashboard() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [exams, setExams] = useState([]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState(null);

  /* ── derived stats ───────────────────────────────────────── */
  const mySubjectsCount = subjects.length;
  const scheduledExams = exams.filter((e) => e.status === "SCHEDULED").length;
  const publishedResults = results.filter((r) => r.is_published == 1).length;
  const completedExams = exams.filter((e) => e.status === "COMPLETED").length;

  /* ── load ────────────────────────────────────────────────── */
  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const userData = getUserFromStorage();
      setUser(userData);

      const meRes = await authAPI.me();
      let facultyProfile = null;
      if (meRes.data?.status === "success") {
        facultyProfile = meRes.data.data?.profile || meRes.data.data;
        setProfile(facultyProfile);
      }

      const facultyId = facultyProfile?.faculty_id || userData?.user_id;

      const [subRes, exRes, resRes] = await Promise.all([
        subjectsAPI.getAll(facultyId ? { faculty_id: facultyId } : {}),
        examsAPI.getAll(facultyId ? { faculty_id: facultyId } : {}),
        resultsAPI.getAll(facultyId ? { faculty_id: facultyId } : {}),
      ]);

      if (subRes.data?.status === "success")
        setSubjects(subRes.data.data || []);
      if (exRes.data?.status === "success") setExams(exRes.data.data || []);
      if (resRes.data?.status === "success") setResults(resRes.data.data || []);
    } catch (err) {
      console.error("Dashboard load error:", err);
      showNotification("Failed to load some dashboard data", "error");
    } finally {
      setLoading(false);
    }
  };

  const showNotification = (message, type = "success") => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const formatDate = (d) => {
    if (!d) return "—";
    return new Date(d).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const statusBadge = (status) => {
    const map = {
      SCHEDULED: "bg-yellow-100 text-yellow-800",
      ONGOING: "bg-blue-100 text-blue-800",
      COMPLETED: "bg-green-100 text-green-800",
      CANCELLED: "bg-red-100 text-red-800",
    };
    return map[status] || "bg-gray-100 text-gray-800";
  };

  /* ── recent activity (last 5 exams as activity feed) ──────── */
  const recentActivity = [...exams]
    .sort(
      (a, b) =>
        new Date(b.created_at || b.exam_date) -
        new Date(a.created_at || a.exam_date),
    )
    .slice(0, 5);

  const upcomingExams = exams
    .filter((e) => e.status === "SCHEDULED")
    .sort((a, b) => new Date(a.exam_date) - new Date(b.exam_date))
    .slice(0, 5);

  /* ── loading spinner ─────────────────────────────────────── */
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="inline-block w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4" />
          <p className="text-gray-500 font-medium">Loading your dashboard…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* ── notification toast ─────────────────────────────── */}
      {notification && (
        <div
          className={`fixed top-4 right-4 z-50 px-5 py-3 rounded-lg shadow-lg text-white text-sm font-medium transition-all
          ${notification.type === "error" ? "bg-red-500" : "bg-green-500"}`}
        >
          {notification.message}
        </div>
      )}

      {/* ── welcome banner ─────────────────────────────────── */}
      <div className="bg-gradient-to-r from-blue-700 to-blue-500 text-white rounded-xl shadow-lg p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">
              Welcome back, {profile?.full_name || user?.full_name || "Faculty"}
              !
            </h1>
            <div className="mt-2 flex flex-wrap gap-3 text-blue-100 text-sm">
              {profile?.employee_id && (
                <span className="flex items-center gap-1">
                  <span>🪪</span> {profile.employee_id}
                </span>
              )}
              {profile?.department && (
                <span className="flex items-center gap-1">
                  <span>🏢</span> {profile.department}
                </span>
              )}
              {profile?.designation && (
                <span className="flex items-center gap-1">
                  <span>🎓</span> {profile.designation}
                </span>
              )}
              {profile?.email && (
                <span className="flex items-center gap-1">
                  <span>✉️</span> {profile.email}
                </span>
              )}
            </div>
          </div>
          <div className="flex gap-3">
            <Link
              href="/faculty/exams"
              className="bg-white text-blue-700 px-4 py-2 rounded-lg font-semibold text-sm hover:bg-blue-50 transition"
            >
              + Create Exam
            </Link>
            <Link
              href="/faculty/questions"
              className="bg-blue-600 border border-white text-white px-4 py-2 rounded-lg font-semibold text-sm hover:bg-blue-800 transition"
            >
              Add Questions
            </Link>
          </div>
        </div>
      </div>

      {/* ── stats cards ────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          {
            label: "My Subjects",
            value: mySubjectsCount,
            color: "text-blue-600",
            bg: "bg-blue-50",
            link: "/faculty/subjects",
            icon: "📚",
          },
          {
            label: "Scheduled Exams",
            value: scheduledExams,
            color: "text-yellow-600",
            bg: "bg-yellow-50",
            link: "/faculty/exams",
            icon: "📅",
          },
          {
            label: "Completed Exams",
            value: completedExams,
            color: "text-green-600",
            bg: "bg-green-50",
            link: "/faculty/exams",
            icon: "✅",
          },
          {
            label: "Published Results",
            value: publishedResults,
            color: "text-purple-600",
            bg: "bg-purple-50",
            link: "/faculty/results",
            icon: "📊",
          },
        ].map((card) => (
          <div
            key={card.label}
            className={`${card.bg} rounded-xl p-5 shadow-sm border border-transparent hover:shadow-md transition`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-2xl">{card.icon}</span>
              <Link
                href={card.link}
                className="text-xs text-blue-600 hover:underline"
              >
                View →
              </Link>
            </div>
            <p className={`text-3xl font-bold ${card.color}`}>{card.value}</p>
            <p className="text-sm text-gray-500 mt-1">{card.label}</p>
          </div>
        ))}
      </div>

      {/* ── main grid ─────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* My Subjects */}
        <div className="lg:col-span-1 bg-white rounded-xl shadow p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">My Subjects</h2>
            <Link
              href="/faculty/subjects"
              className="text-xs text-blue-600 hover:underline"
            >
              View All →
            </Link>
          </div>
          {subjects.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <span className="text-4xl">📚</span>
              <p className="mt-2 text-sm">No subjects assigned yet</p>
            </div>
          ) : (
            <div className="space-y-2">
              {subjects.slice(0, 6).map((sub) => (
                <Link
                  key={sub.subject_id}
                  href={`/faculty/subjects`}
                  className="flex items-center justify-between p-3 rounded-lg hover:bg-blue-50 border border-gray-100 transition group"
                >
                  <div>
                    <p className="text-sm font-medium text-gray-800 group-hover:text-blue-700">
                      {sub.subject_name}
                    </p>
                    <p className="text-xs text-gray-400">
                      {sub.subject_code} · Sem {sub.semester}
                    </p>
                  </div>
                  <span className="text-blue-400 text-xs">→</span>
                </Link>
              ))}
              {subjects.length > 6 && (
                <p className="text-xs text-gray-400 text-center pt-1">
                  +{subjects.length - 6} more subjects
                </p>
              )}
            </div>
          )}
        </div>

        {/* Upcoming Exams */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Upcoming Exams I Created</h2>
            <Link
              href="/faculty/exams"
              className="text-xs text-blue-600 hover:underline"
            >
              Manage All →
            </Link>
          </div>
          {upcomingExams.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <span className="text-4xl">📅</span>
              <p className="mt-2 text-sm">No scheduled exams</p>
              <Link
                href="/faculty/exams"
                className="mt-3 inline-block bg-blue-600 text-white text-xs px-4 py-2 rounded-lg hover:bg-blue-700"
              >
                Create Exam
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-100">
                <thead>
                  <tr className="text-xs text-gray-500 uppercase">
                    <th className="pb-2 text-left font-medium">Exam</th>
                    <th className="pb-2 text-left font-medium">Subject</th>
                    <th className="pb-2 text-left font-medium">Date</th>
                    <th className="pb-2 text-left font-medium">Time</th>
                    <th className="pb-2 text-left font-medium">Duration</th>
                    <th className="pb-2 text-left font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {upcomingExams.map((exam) => (
                    <tr key={exam.exam_id} className="text-sm hover:bg-gray-50">
                      <td className="py-3 font-medium text-gray-800">
                        {exam.exam_name}
                      </td>
                      <td className="py-3 text-gray-500">
                        {exam.subject_name || "—"}
                      </td>
                      <td className="py-3 text-gray-500">
                        {formatDate(exam.exam_date)}
                      </td>
                      <td className="py-3 text-gray-500">
                        {exam.start_time || "—"}
                      </td>
                      <td className="py-3 text-gray-500">
                        {exam.duration_minutes
                          ? `${exam.duration_minutes} min`
                          : "—"}
                      </td>
                      <td className="py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-semibold ${statusBadge(exam.status)}`}
                        >
                          {exam.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* ── quick actions ──────────────────────────────────── */}
      <div className="bg-white rounded-xl shadow p-5">
        <h2 className="text-lg font-semibold mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            {
              href: "/faculty/exams",
              icon: "📝",
              label: "Create Exam",
              color: "blue",
            },
            {
              href: "/faculty/questions",
              icon: "❓",
              label: "Add Questions",
              color: "green",
            },
            {
              href: "/faculty/results",
              icon: "📊",
              label: "View Results",
              color: "purple",
            },
            {
              href: "/faculty/subjects",
              icon: "📚",
              label: "Manage Subjects",
              color: "yellow",
            },
          ].map((action) => (
            <Link
              key={action.href}
              href={action.href}
              className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition hover:shadow-md
                bg-${action.color}-50 border-${action.color}-200 hover:bg-${action.color}-100`}
            >
              <span className="text-3xl">{action.icon}</span>
              <span className="text-sm font-semibold text-gray-700">
                {action.label}
              </span>
            </Link>
          ))}
        </div>
      </div>

      {/* ── recent activity ────────────────────────────────── */}
      <div className="bg-white rounded-xl shadow p-5">
        <h2 className="text-lg font-semibold mb-4">Recent Activity</h2>
        {recentActivity.length === 0 ? (
          <p className="text-gray-400 text-sm">No recent activity</p>
        ) : (
          <div className="space-y-3">
            {recentActivity.map((exam, idx) => (
              <div
                key={exam.exam_id || idx}
                className="flex items-start gap-3 pb-3 border-b border-gray-50 last:border-0"
              >
                <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-sm flex-shrink-0">
                  📝
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-800 truncate">
                    {exam.exam_name}
                  </p>
                  <p className="text-xs text-gray-400">
                    {exam.subject_name ? `${exam.subject_name} · ` : ""}
                    {formatDate(exam.exam_date)}
                  </p>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-xs font-semibold flex-shrink-0 ${statusBadge(exam.status)}`}
                >
                  {exam.status}
                </span>
              </div>
            ))}
          </div>
        )}
        <Link
          href="/faculty/exams"
          className="text-blue-600 text-sm hover:underline mt-3 inline-block"
        >
          View all exams →
        </Link>
      </div>
    </div>
  );
}
