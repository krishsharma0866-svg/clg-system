"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { examsAPI, resultsAPI, adminAPI, authAPI } from "../../../utils/api";
import { getUserFromStorage } from "../../../utils/auth";

const statusBadge = (status) =>
  ({
    SCHEDULED: "bg-yellow-100 text-yellow-800",
    ONGOING: "bg-blue-100  text-blue-800",
    COMPLETED: "bg-green-100 text-green-800",
    CANCELLED: "bg-red-100   text-red-800",
  })[status] || "bg-gray-100 text-gray-800";

const formatDate = (d) => {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

export default function ExaminerDashboard() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [exams, setExams] = useState([]);
  const [results, setResults] = useState([]);
  const [dashStats, setDashStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState(null);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const userData = getUserFromStorage();
      setUser(userData);

      const [meRes, exRes, resRes, adminRes] = await Promise.all([
        authAPI.me(),
        examsAPI.getAll(),
        resultsAPI.getAll(),
        adminAPI.getDashboard(),
      ]);

      if (meRes.data?.status === "success") {
        setProfile(meRes.data.data?.profile || meRes.data.data);
      }
      if (exRes.data?.status === "success") setExams(exRes.data.data || []);
      if (resRes.data?.status === "success") setResults(resRes.data.data || []);
      if (adminRes.data?.status === "success") setDashStats(adminRes.data.data);
    } catch (err) {
      console.error(err);
      notify("Failed to load some dashboard data", "error");
    } finally {
      setLoading(false);
    }
  };

  const notify = (message, type = "success") => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  /* ── derived stats ───────────────────────────────────────── */
  const completedExams = exams.filter((e) => e.status === "COMPLETED");
  const scheduledExams = exams.filter((e) => e.status === "SCHEDULED");
  const ongoingExams = exams.filter((e) => e.status === "ONGOING");
  const pendingResults = completedExams.filter(
    (e) =>
      !results.some(
        (r) => String(r.exam_id) === String(e.exam_id) && r.is_published == 1,
      ),
  );
  const publishedToday = results.filter((r) => {
    if (!r.published_at && !r.updated_at) return false;
    const d = new Date(r.published_at || r.updated_at);
    const today = new Date();
    return d.toDateString() === today.toDateString() && r.is_published == 1;
  });

  // Build a per-exam result summary
  const examResultMap = {};
  results.forEach((r) => {
    if (!examResultMap[r.exam_id])
      examResultMap[r.exam_id] = {
        total: 0,
        pass: 0,
        fail: 0,
        published: false,
      };
    examResultMap[r.exam_id].total++;
    if (r.pass_fail === "PASS") examResultMap[r.exam_id].pass++;
    else examResultMap[r.exam_id].fail++;
    if (r.is_published == 1) examResultMap[r.exam_id].published = true;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="inline-block w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4" />
          <p className="text-gray-500 font-medium">
            Loading examiner dashboard…
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {notification && (
        <div
          className={`fixed top-4 right-4 z-50 px-5 py-3 rounded-lg shadow-lg text-white text-sm font-medium
          ${notification.type === "error" ? "bg-red-500" : "bg-green-500"}`}
        >
          {notification.message}
        </div>
      )}

      {/* ── welcome banner ─────────────────────────────────── */}
      <div className="bg-gradient-to-r from-indigo-700 to-indigo-500 text-white rounded-xl shadow-lg p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">
              Welcome, {profile?.full_name || user?.full_name || "Examiner"}!
            </h1>
            <p className="text-indigo-200 mt-1 text-sm">
              Examiner Control Panel
            </p>
            <div className="mt-2 flex flex-wrap gap-3 text-indigo-100 text-sm">
              {profile?.employee_id && <span>🪪 {profile.employee_id}</span>}
              {profile?.department && <span>🏢 {profile.department}</span>}
              {(profile?.email || user?.email) && (
                <span>✉️ {profile?.email || user?.email}</span>
              )}
            </div>
          </div>
          <div className="flex gap-3 flex-wrap">
            <Link
              href="/examiner/reviews"
              className="bg-white text-indigo-700 px-4 py-2 rounded-lg font-semibold text-sm hover:bg-indigo-50 transition"
            >
              Review Exams
            </Link>
            <Link
              href="/examiner/results"
              className="bg-indigo-600 border border-white text-white px-4 py-2 rounded-lg font-semibold text-sm hover:bg-indigo-800 transition"
            >
              Publish Results
            </Link>
          </div>
        </div>
      </div>

      {/* ── stats cards ────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          {
            label: "Exams to Review",
            value: pendingResults.length,
            color: "text-orange-600",
            bg: "bg-orange-50",
            icon: "📋",
          },
          {
            label: "Pending Results",
            value: pendingResults.length,
            color: "text-red-600",
            bg: "bg-red-50",
            icon: "⏳",
          },
          {
            label: "Published Today",
            value: publishedToday.length,
            color: "text-green-600",
            bg: "bg-green-50",
            icon: "✅",
          },
          {
            label: "Total Exams",
            value: exams.length,
            color: "text-blue-600",
            bg: "bg-blue-50",
            icon: "📝",
          },
        ].map((card) => (
          <div
            key={card.label}
            className={`${card.bg} rounded-xl p-5 shadow-sm hover:shadow-md transition`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-2xl">{card.icon}</span>
            </div>
            <p className={`text-3xl font-bold ${card.color}`}>{card.value}</p>
            <p className="text-sm text-gray-500 mt-1">{card.label}</p>
          </div>
        ))}
      </div>

      {/* ── main content grid ──────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Exam Review Queue */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Exam Review Queue</h2>
            <Link
              href="/examiner/reviews"
              className="text-xs text-blue-600 hover:underline"
            >
              View All →
            </Link>
          </div>
          {completedExams.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <span className="text-4xl">✅</span>
              <p className="mt-2 text-sm">
                No completed exams awaiting review.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-100">
                <thead>
                  <tr className="text-xs text-gray-500 uppercase">
                    <th className="pb-2 text-left font-medium">Exam</th>
                    <th className="pb-2 text-left font-medium">Date</th>
                    <th className="pb-2 text-left font-medium">Attempts</th>
                    <th className="pb-2 text-left font-medium">Pass</th>
                    <th className="pb-2 text-left font-medium">Published</th>
                    <th className="pb-2 text-left font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {completedExams.slice(0, 8).map((exam) => {
                    const summary = examResultMap[exam.exam_id] || {
                      total: 0,
                      pass: 0,
                      fail: 0,
                      published: false,
                    };
                    return (
                      <tr
                        key={exam.exam_id}
                        className="text-sm hover:bg-gray-50"
                      >
                        <td className="py-3">
                          <p className="font-medium text-gray-900">
                            {exam.exam_name}
                          </p>
                          <p className="text-xs text-gray-400">
                            {exam.subject_name}
                          </p>
                        </td>
                        <td className="py-3 text-gray-500 text-xs">
                          {formatDate(exam.exam_date)}
                        </td>
                        <td className="py-3 text-gray-700 font-medium">
                          {summary.total}
                        </td>
                        <td className="py-3">
                          <span className="text-green-600 font-medium">
                            {summary.pass}
                          </span>
                          <span className="text-gray-400 mx-1">/</span>
                          <span className="text-red-500">{summary.fail}</span>
                        </td>
                        <td className="py-3">
                          {summary.published ? (
                            <span className="px-2 py-0.5 bg-green-100 text-green-800 rounded-full text-xs font-semibold">
                              Yes
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 bg-yellow-100 text-yellow-800 rounded-full text-xs font-semibold">
                              No
                            </span>
                          )}
                        </td>
                        <td className="py-3">
                          <Link
                            href={`/examiner/reviews?exam_id=${exam.exam_id}`}
                            className="text-xs bg-blue-50 text-blue-700 px-3 py-1.5 rounded-lg hover:bg-blue-100 font-medium"
                          >
                            Review
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Upcoming Supervised Exams */}
        <div className="bg-white rounded-xl shadow p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Upcoming Exams</h2>
            <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
              {scheduledExams.length}
            </span>
          </div>
          {scheduledExams.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <span className="text-3xl">📅</span>
              <p className="mt-2 text-sm">No upcoming exams</p>
            </div>
          ) : (
            <div className="space-y-3">
              {scheduledExams.slice(0, 6).map((exam) => (
                <div
                  key={exam.exam_id}
                  className="p-3 rounded-lg border border-gray-100 hover:bg-gray-50 transition"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {exam.exam_name}
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {formatDate(exam.exam_date)} · {exam.start_time || "—"}
                      </p>
                      <p className="text-xs text-gray-400">
                        {exam.branch} Sem{exam.semester}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-semibold ml-2 flex-shrink-0 ${statusBadge(exam.status)}`}
                    >
                      {exam.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── results overview table ─────────────────────────── */}
      <div className="bg-white rounded-xl shadow p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Results Overview by Exam</h2>
          <Link
            href="/examiner/results"
            className="text-xs text-blue-600 hover:underline"
          >
            Manage Results →
          </Link>
        </div>
        {Object.keys(examResultMap).length === 0 ? (
          <p className="text-gray-400 text-sm py-4">
            No results data available yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-100">
              <thead className="bg-gray-50">
                <tr>
                  {[
                    "Exam",
                    "Total Students",
                    "Passed",
                    "Failed",
                    "Pass Rate",
                    "Published",
                    "Action",
                  ].map((h) => (
                    <th
                      key={h}
                      className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {Object.entries(examResultMap).map(([examId, summary]) => {
                  const exam = exams.find(
                    (e) => String(e.exam_id) === String(examId),
                  );
                  if (!exam) return null;
                  const passRate =
                    summary.total > 0
                      ? Math.round((summary.pass / summary.total) * 100)
                      : 0;
                  return (
                    <tr key={examId} className="hover:bg-gray-50 text-sm">
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-900">
                          {exam.exam_name}
                        </p>
                        <p className="text-xs text-gray-400">
                          {exam.subject_name}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-gray-700">
                        {summary.total}
                      </td>
                      <td className="px-4 py-3 text-green-600 font-medium">
                        {summary.pass}
                      </td>
                      <td className="px-4 py-3 text-red-500 font-medium">
                        {summary.fail}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-16 bg-gray-200 rounded-full h-1.5">
                            <div
                              className={`h-1.5 rounded-full ${passRate >= 50 ? "bg-green-500" : "bg-red-400"}`}
                              style={{ width: `${passRate}%` }}
                            />
                          </div>
                          <span className="text-xs font-medium text-gray-700">
                            {passRate}%
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {summary.published ? (
                          <span className="px-2 py-0.5 bg-green-100 text-green-800 rounded-full text-xs font-semibold">
                            Published
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 bg-yellow-100 text-yellow-800 rounded-full text-xs font-semibold">
                            Pending
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          href={`/examiner/reviews?exam_id=${examId}`}
                          className="text-xs text-blue-600 hover:underline"
                        >
                          Review →
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── quick actions ──────────────────────────────────── */}
      <div className="bg-white rounded-xl shadow p-5">
        <h2 className="text-lg font-semibold mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {[
            {
              href: "/examiner/reviews",
              icon: "📋",
              label: "Review Exams",
              bg: "bg-blue-50   border-blue-200   hover:bg-blue-100",
            },
            {
              href: "/examiner/plagiarism",
              icon: "🔍",
              label: "Check Plagiarism",
              bg: "bg-red-50    border-red-200    hover:bg-red-100",
            },
            {
              href: "/examiner/results",
              icon: "🚀",
              label: "Publish Results",
              bg: "bg-green-50  border-green-200  hover:bg-green-100",
            },
            {
              href: "/examiner/flags",
              icon: "⚠️",
              label: "Manage Flags",
              bg: "bg-yellow-50 border-yellow-200 hover:bg-yellow-100",
            },
            {
              href: "/examiner/questions",
              icon: "❓",
              label: "Question Bank",
              bg: "bg-purple-50 border-purple-200 hover:bg-purple-100",
            },
            {
              href: "/examiner/reports",
              icon: "📊",
              label: "Generate Reports",
              bg: "bg-indigo-50 border-indigo-200 hover:bg-indigo-100",
            },
          ].map((action) => (
            <Link
              key={action.href}
              href={action.href}
              className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition hover:shadow-md ${action.bg}`}
            >
              <span className="text-3xl">{action.icon}</span>
              <span className="text-sm font-semibold text-gray-700">
                {action.label}
              </span>
            </Link>
          ))}
        </div>
      </div>

      {/* ── ongoing exams ──────────────────────────────────── */}
      {ongoingExams.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-3 h-3 bg-blue-600 rounded-full animate-pulse" />
            <h2 className="text-lg font-semibold text-blue-800">
              Live Exams ({ongoingExams.length})
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {ongoingExams.map((exam) => (
              <div
                key={exam.exam_id}
                className="bg-white rounded-lg p-4 border border-blue-200 flex items-center justify-between"
              >
                <div>
                  <p className="font-medium text-gray-900 text-sm">
                    {exam.exam_name}
                  </p>
                  <p className="text-xs text-gray-500">
                    {exam.subject_name} · {exam.branch} Sem{exam.semester}
                  </p>
                </div>
                <span className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded-full text-xs font-bold animate-pulse">
                  LIVE
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── plagiarism flags section ────────────────────────── */}
      <div className="bg-white rounded-xl shadow p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Plagiarism Detection</h2>
          <Link
            href="/examiner/plagiarism"
            className="text-xs text-blue-600 hover:underline"
          >
            Manage →
          </Link>
        </div>
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 bg-red-50 rounded-xl p-4 border border-red-100">
            <p className="text-xs font-semibold text-red-700 mb-1">
              FLAGGED CASES
            </p>
            <p className="text-3xl font-bold text-red-600">0</p>
            <p className="text-xs text-red-500 mt-1">Awaiting review</p>
          </div>
          <div className="flex-1 bg-yellow-50 rounded-xl p-4 border border-yellow-100">
            <p className="text-xs font-semibold text-yellow-700 mb-1">
              PENDING REVIEW
            </p>
            <p className="text-3xl font-bold text-yellow-600">0</p>
            <p className="text-xs text-yellow-500 mt-1">In queue</p>
          </div>
          <div className="flex-1 bg-green-50 rounded-xl p-4 border border-green-100">
            <p className="text-xs font-semibold text-green-700 mb-1">CLEARED</p>
            <p className="text-3xl font-bold text-green-600">0</p>
            <p className="text-xs text-green-500 mt-1">No issues found</p>
          </div>
          <div className="flex items-center justify-center flex-1">
            <Link
              href="/examiner/plagiarism"
              className="bg-red-600 text-white px-5 py-3 rounded-xl text-sm font-semibold hover:bg-red-700 transition text-center"
            >
              🔍 Run Plagiarism Check
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
