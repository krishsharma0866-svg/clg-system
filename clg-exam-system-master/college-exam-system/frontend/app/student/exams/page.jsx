"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { examsAPI } from "../../../utils/api";
import { requireRole, ROLES } from "../../../utils/auth";
import { useRefresh } from "../../../context/RefreshContext";

export default function StudentExamsPage() {
  const { refreshKey } = useRefresh();
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const pollRef = useRef(null);

  useEffect(() => {
    if (!requireRole(ROLES.STUDENT, { push: () => {} })) return;
    loadExams();

    pollRef.current = setInterval(loadExams, 15000);
    return () => clearInterval(pollRef.current);
  }, [refreshKey]);

  const loadExams = async () => {
    try {
      const res = await examsAPI.getUpcoming();
      if (res.data.status === "success") {
        setExams(res.data.data || []);
        setLastUpdated(new Date());
      }
    } catch (error) {
      console.error("Failed to load exams:", error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateStr) =>
    new Date(dateStr).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  if (loading)
    return (
      <div className="flex justify-center p-8">
        <div className="text-gray-500 dark:text-gray-400">Loading...</div>
      </div>
    );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Upcoming Exams
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            View and take your scheduled exams
          </p>
          {lastUpdated && (
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Last updated: {lastUpdated.toLocaleTimeString()}
            </p>
          )}
        </div>
        <button
          onClick={loadExams}
          className="btn-secondary flex items-center gap-2"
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

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {exams.length === 0 ? (
          <div className="card p-12 text-center col-span-full">
            <p className="text-gray-500 dark:text-gray-400">
              No upcoming exams
            </p>
          </div>
        ) : (
          exams.map((exam) => (
            <div
              key={exam.exam_id}
              className="card p-6 hover:shadow-lg transition-shadow"
            >
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
                {exam.exam_name}
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                {exam.subject_name}
              </p>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">
                    Date:
                  </span>
                  <span className="font-medium text-gray-900 dark:text-white">
                    {formatDate(exam.exam_date)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">
                    Time:
                  </span>
                  <span className="font-medium text-gray-900 dark:text-white">
                    {exam.start_time} - {exam.end_time}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">
                    Duration:
                  </span>
                  <span className="font-medium text-gray-900 dark:text-white">
                    {exam.duration_minutes} min
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">
                    Marks:
                  </span>
                  <span className="font-medium text-gray-900 dark:text-white">
                    {exam.total_marks}
                  </span>
                </div>
                {exam.room_number && (
                  <div className="flex justify-between">
                    <span className="text-gray-500 dark:text-gray-400">
                      Room:
                    </span>
                    <span className="font-medium text-gray-900 dark:text-white">
                      {exam.room_number}
                    </span>
                  </div>
                )}
              </div>
              <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                <Link
                  href={`/student/exam/${exam.exam_id}`}
                  className="btn-primary w-full text-center block"
                >
                  {exam.countdown_seconds > 0 ? "View Details" : "Take Exam"}
                </Link>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
