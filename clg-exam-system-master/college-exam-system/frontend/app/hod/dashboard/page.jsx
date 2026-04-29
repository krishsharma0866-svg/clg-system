"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { examsAPI, notificationsAPI } from "../../../utils/api";
import { requireAuth, ROLES } from "../../../utils/auth";
import { useRefresh } from "../../../context/RefreshContext";

export default function HODDashboard() {
  const router = useRouter();
  const { refreshKey, triggerRefresh } = useRefresh();
  const [stats, setStats] = useState({
    pendingExams: 0,
    approvedExams: 0,
    totalFaculty: 0,
    totalStudents: 0,
  });
  const [recentExams, setRecentExams] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const pollRef = useRef(null);

  useEffect(() => {
    if (!requireAuth(router)) return;
    fetchData();

    // Poll every 10 seconds for real-time updates (HOD needs fresh data frequently)
    pollRef.current = setInterval(fetchData, 10000);
    return () => clearInterval(pollRef.current);
  }, [router, refreshKey]);

  const fetchData = async () => {
    try {
      const [allExamsRes, pendingExamsRes, notifsRes] = await Promise.all([
        examsAPI.getAll(),
        examsAPI.getPendingApproval(),
        notificationsAPI.getAll(true),
      ]);

      const allExams = allExamsRes.data.data || [];
      const pendingExams = pendingExamsRes.data.data || [];
      const notifs = notifsRes.data.data?.notifications || [];

      setStats({
        pendingExams: pendingExams.length,
        approvedExams: allExams.filter((e) => e.approval_status === "APPROVED")
          .length,
        totalFaculty: 0,
        totalStudents: 0,
      });

      setRecentExams(allExams.slice(0, 5));
      setNotifications(notifs.slice(0, 5));
      setLastUpdated(new Date());
    } catch (err) {
      console.error("Failed to fetch dashboard data:", err);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const styles = {
      PENDING:
        "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
      APPROVED:
        "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
      REJECTED: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
      SCHEDULED:
        "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
      COMPLETED:
        "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400",
    };
    return (
      <span
        className={`px-2 py-1 rounded-full text-xs font-medium ${styles[status] || ""}`}
      >
        {status}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin h-10 w-10 text-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            HOD Dashboard
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Manage department exams and faculty
          </p>
          {lastUpdated && (
            <div className="flex items-center gap-2 mt-1">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
              </span>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Auto-refreshes every 10s • Last updated:{" "}
                {lastUpdated.toLocaleTimeString()}
              </p>
            </div>
          )}
        </div>
        <button
          onClick={fetchData}
          className="btn-secondary flex items-center gap-2"
          title="Refresh"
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
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
            />
          </svg>
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Link
          href="/hod/approvals"
          className="card p-4 hover:shadow-lg transition-shadow cursor-pointer"
        >
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Pending Approvals
          </p>
          <p className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">
            {stats.pendingExams}
          </p>
          {stats.pendingExams > 0 && (
            <p className="text-xs text-yellow-600 dark:text-yellow-400 mt-1 animate-pulse">
              Action required
            </p>
          )}
        </Link>
        <div className="card p-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Approved Exams
          </p>
          <p className="text-2xl font-bold text-green-600 dark:text-green-400">
            {stats.approvedExams}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Total Faculty
          </p>
          <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
            {stats.totalFaculty}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Total Students
          </p>
          <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">
            {stats.totalStudents}
          </p>
        </div>
      </div>

      {stats.pendingExams > 0 && (
        <div className="card p-4 bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <svg
                className="w-6 h-6 text-yellow-600 dark:text-yellow-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
              <div>
                <p className="font-medium text-yellow-800 dark:text-yellow-300">
                  {stats.pendingExams} exam(s) awaiting your approval
                </p>
                <p className="text-sm text-yellow-600 dark:text-yellow-400">
                  Review and approve/reject exams submitted by examiners
                </p>
              </div>
            </div>
            <Link href="/hod/approvals" className="btn-primary text-sm">
              Review Now
            </Link>
          </div>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        <div className="card overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              Recent Exams
            </h2>
            <Link
              href="/hod/analytics"
              className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400"
            >
              View All
            </Link>
          </div>
          <div className="divide-y divide-gray-200 dark:divide-gray-700">
            {recentExams.length === 0 ? (
              <p className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">
                No exams found
              </p>
            ) : (
              recentExams.map((exam) => (
                <div key={exam.exam_id} className="px-6 py-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {exam.exam_name}
                      </p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {exam.subject_name} - {exam.branch}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      {getStatusBadge(exam.approval_status)}
                      {getStatusBadge(exam.status)}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="card overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              Notifications
            </h2>
          </div>
          <div className="divide-y divide-gray-200 dark:divide-gray-700">
            {notifications.length === 0 ? (
              <p className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">
                No new notifications
              </p>
            ) : (
              notifications.map((notif) => (
                <div key={notif.id} className="px-6 py-4">
                  <p className="font-medium text-gray-900 dark:text-white">
                    {notif.title}
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {notif.message}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
