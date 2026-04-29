"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { examsAPI, subjectsAPI, resultsAPI } from "../../../utils/api";
import { requireAuth, ROLES } from "../../../utils/auth";
import { useRefresh } from "../../../context/RefreshContext";

export default function FacultyDashboard() {
  const router = useRouter();
  const { refreshKey } = useRefresh();
  const [exams, setExams] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const pollRef = useRef(null);

  useEffect(() => {
    if (!requireAuth(router)) return;
    fetchData();

    // Poll every 20 seconds for updates
    pollRef.current = setInterval(fetchData, 20000);
    return () => clearInterval(pollRef.current);
  }, [router, refreshKey]);

  const fetchData = async () => {
    try {
      const [examsRes, subjectsRes] = await Promise.all([
        examsAPI.getAll(),
        subjectsAPI.getAll(),
      ]);
      setExams(examsRes.data.data || []);
      setSubjects(subjectsRes.data.data || []);
      setLastUpdated(new Date());
    } catch (err) {
      console.error("Failed to fetch data:", err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin h-10 w-10 text-blue-600" />
      </div>
    );
  }

  const myExams = exams.filter((e) => e.approval_status === "APPROVED");
  const upcomingExams = myExams.filter(
    (e) => new Date(e.exam_date) >= new Date(),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Faculty Dashboard
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Manage exams, questions, and results
          </p>
          {lastUpdated && (
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Auto-refreshes every 20s • Last updated:{" "}
              {lastUpdated.toLocaleTimeString()}
            </p>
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
          href="/faculty/exams"
          className="card p-4 hover:shadow-lg transition-shadow cursor-pointer"
        >
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Total Exams
          </p>
          <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
            {myExams.length}
          </p>
        </Link>
        <Link
          href="/faculty/exams"
          className="card p-4 hover:shadow-lg transition-shadow cursor-pointer"
        >
          <p className="text-sm text-gray-500 dark:text-gray-400">Upcoming</p>
          <p className="text-2xl font-bold text-green-600 dark:text-green-400">
            {upcomingExams.length}
          </p>
        </Link>
        <Link
          href="/faculty/questions"
          className="card p-4 hover:shadow-lg transition-shadow cursor-pointer"
        >
          <p className="text-sm text-gray-500 dark:text-gray-400">Subjects</p>
          <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">
            {subjects.length}
          </p>
        </Link>
        <Link
          href="/faculty/results"
          className="card p-4 hover:shadow-lg transition-shadow cursor-pointer"
        >
          <p className="text-sm text-gray-500 dark:text-gray-400">Results</p>
          <p className="text-2xl font-bold text-orange-600 dark:text-orange-400">
            View
          </p>
        </Link>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="card overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              Upcoming Exams
            </h2>
            <Link
              href="/faculty/exams"
              className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400"
            >
              View All
            </Link>
          </div>
          <div className="divide-y divide-gray-200 dark:divide-gray-700">
            {upcomingExams.length === 0 ? (
              <p className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">
                No upcoming exams
              </p>
            ) : (
              upcomingExams.slice(0, 5).map((exam) => (
                <div key={exam.exam_id} className="px-6 py-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {exam.exam_name}
                      </p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {exam.subject_name} - {exam.branch} Sem {exam.semester}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-700 dark:text-gray-300">
                        {exam.exam_date}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {exam.start_time} - {exam.end_time}
                      </p>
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
              Quick Actions
            </h2>
          </div>
          <div className="p-6 grid grid-cols-2 gap-4">
            <Link
              href="/faculty/questions"
              className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors text-center"
            >
              <svg
                className="w-8 h-8 mx-auto mb-2 text-blue-600 dark:text-blue-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <p className="text-sm font-medium text-gray-900 dark:text-white">
                Manage Questions
              </p>
            </Link>
            <Link
              href="/faculty/results"
              className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg hover:bg-green-100 dark:hover:bg-green-900/30 transition-colors text-center"
            >
              <svg
                className="w-8 h-8 mx-auto mb-2 text-green-600 dark:text-green-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                />
              </svg>
              <p className="text-sm font-medium text-gray-900 dark:text-white">
                View Results
              </p>
            </Link>
            <Link
              href="/faculty/attendance"
              className="bg-purple-50 dark:bg-purple-900/20 p-4 rounded-lg hover:bg-purple-100 dark:hover:bg-purple-900/30 transition-colors text-center"
            >
              <svg
                className="w-8 h-8 mx-auto mb-2 text-purple-600 dark:text-purple-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"
                />
              </svg>
              <p className="text-sm font-medium text-gray-900 dark:text-white">
                Attendance
              </p>
            </Link>
            <Link
              href="/faculty/plagiarism"
              className="bg-orange-50 dark:bg-orange-900/20 p-4 rounded-lg hover:bg-orange-100 dark:hover:bg-orange-900/30 transition-colors text-center"
            >
              <svg
                className="w-8 h-8 mx-auto mb-2 text-orange-600 dark:text-orange-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
              <p className="text-sm font-medium text-gray-900 dark:text-white">
                Plagiarism Check
              </p>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
