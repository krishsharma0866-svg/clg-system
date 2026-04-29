"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import {
  examsAPI,
  resultsAPI,
  attendanceAPI,
  notificationsAPI,
} from "../../../utils/api";
import { getUserFromStorage, requireRole, ROLES } from "../../../utils/auth";
import { useRefresh } from "../../../context/RefreshContext";

export default function StudentDashboard() {
  const { refreshKey } = useRefresh();
  const [upcomingExams, setUpcomingExams] = useState([]);
  const [recentResults, setRecentResults] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const pollRef = useRef(null);

  useEffect(() => {
    if (!requireRole(ROLES.STUDENT, { push: () => {} })) return;

    loadDashboardData();

    // Poll every 20 seconds for new exams/results
    pollRef.current = setInterval(loadDashboardData, 20000);
    return () => clearInterval(pollRef.current);
  }, [refreshKey]);

  const loadDashboardData = async () => {
    try {
      const [examsRes, resultsRes, notifRes] = await Promise.all([
        examsAPI.getUpcoming(),
        resultsAPI.getAll(),
        notificationsAPI.getAll(true),
      ]);

      if (examsRes.data.status === "success") {
        setUpcomingExams(examsRes.data.data.slice(0, 5));
      }
      if (resultsRes.data.status === "success") {
        setRecentResults(resultsRes.data.data.slice(0, 5));
      }
      if (notifRes.data.status === "success") {
        setNotifications(notifRes.data.data.notifications.slice(0, 5));
      }
      setLastUpdated(new Date());
    } catch (error) {
      console.error("Failed to load dashboard:", error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "";
    return new Date(dateStr).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  if (loading) {
    return (
      <div className="flex justify-center p-8">
        <div className="text-gray-500 dark:text-gray-400">Loading...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Student Dashboard
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            View your exams, results, and notifications
          </p>
          {lastUpdated && (
            <div className="flex items-center gap-2 mt-1">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
              </span>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Auto-refreshes every 20s • Last updated:{" "}
                {lastUpdated.toLocaleTimeString()}
              </p>
            </div>
          )}
        </div>
        <button
          onClick={loadDashboardData}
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

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold mb-2 text-gray-900 dark:text-white">
            Upcoming Exams
          </h3>
          <p className="text-3xl font-bold text-blue-600 dark:text-blue-400">
            {upcomingExams.length}
          </p>
        </div>
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold mb-2 text-gray-900 dark:text-white">
            Notifications
          </h3>
          <p className="text-3xl font-bold text-green-600 dark:text-green-400">
            {notifications.length}
          </p>
        </div>
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold mb-2 text-gray-900 dark:text-white">
            Recent Results
          </h3>
          <p className="text-3xl font-bold text-purple-600 dark:text-purple-400">
            {recentResults.length}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">
            Upcoming Exams
          </h2>
          {upcomingExams.length === 0 ? (
            <p className="text-gray-500 dark:text-gray-400">
              No upcoming exams
            </p>
          ) : (
            <div className="space-y-3">
              {upcomingExams.map((exam) => (
                <div
                  key={exam.exam_id}
                  className="border-b border-gray-200 dark:border-gray-700 pb-3"
                >
                  <div className="font-medium text-gray-900 dark:text-white">
                    {exam.exam_name}
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    {exam.subject_name} | {formatDate(exam.exam_date)} |{" "}
                    {exam.start_time}
                  </div>
                  <Link
                    href={`/student/exam/${exam.exam_id}`}
                    className="text-blue-600 dark:text-blue-400 text-sm hover:underline mt-1 inline-block"
                  >
                    Take Exam →
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">
            Recent Results
          </h2>
          {recentResults.length === 0 ? (
            <p className="text-gray-500 dark:text-gray-400">
              No results available
            </p>
          ) : (
            <div className="space-y-3">
              {recentResults.map((result) => (
                <div
                  key={result.result_id}
                  className="border-b border-gray-200 dark:border-gray-700 pb-3"
                >
                  <div className="font-medium text-gray-900 dark:text-white">
                    {result.exam_name}
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    {result.subject_name} | Grade: {result.grade_letter}
                  </div>
                  <div className="text-sm text-gray-700 dark:text-gray-300">
                    Marks: {result.marks_obtained}/{result.total_marks}
                    <span
                      className={`ml-2 ${result.pass_fail === "PASS" ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}`}
                    >
                      ({result.pass_fail})
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
          <Link
            href="/student/results"
            className="text-blue-600 dark:text-blue-400 text-sm hover:underline mt-2 inline-block"
          >
            View All Results →
          </Link>
        </div>
      </div>
    </div>
  );
}
