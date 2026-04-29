"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { resultsAPI, examsAPI } from "../../../utils/api";
import { requireRole, ROLES } from "../../../utils/auth";
import { useRefresh } from "../../../context/RefreshContext";

export default function AdminResultsPage() {
  const router = useRouter();
  const { triggerRefresh } = useRefresh();
  const [results, setResults] = useState([]);
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterExam, setFilterExam] = useState("");
  const pollRef = useRef(null);

  useEffect(() => {
    if (!requireRole(ROLES.ADMIN, { push: () => {} })) return;
    fetchData();

    pollRef.current = setInterval(fetchData, 20000);
    return () => clearInterval(pollRef.current);
  }, [router]);

  const fetchData = async () => {
    try {
      const [resultsRes, examsRes] = await Promise.all([
        resultsAPI.getAll(),
        examsAPI.getAll(),
      ]);
      setResults(resultsRes.data.data || []);
      setExams(examsRes.data.data || []);
    } catch (err) {
      console.error("Failed to fetch data:", err);
    } finally {
      setLoading(false);
    }
  };

  const handlePublish = async (examId) => {
    try {
      await resultsAPI.publish(examId);
      triggerRefresh();
      fetchData();
    } catch (err) {
      console.error("Failed to publish:", err);
    }
  };

  const filteredResults = filterExam
    ? results.filter((r) => r.exam_id === parseInt(filterExam))
    : results;

  if (loading)
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin h-10 w-10 text-blue-600" />
      </div>
    );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Results Management
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          View and publish exam results
        </p>
      </div>

      <div>
        <select
          value={filterExam}
          onChange={(e) => setFilterExam(e.target.value)}
          className="input-field max-w-xs"
        >
          <option value="">All Exams</option>
          {exams.map((e) => (
            <option key={e.exam_id} value={e.exam_id}>
              {e.exam_name}
            </option>
          ))}
        </select>
      </div>

      <div className="card overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 dark:bg-gray-800">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                Student
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                Exam
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                Marks
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                Grade
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                Status
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
            {filteredResults.length === 0 ? (
              <tr>
                <td
                  colSpan="6"
                  className="px-4 py-8 text-center text-gray-500 dark:text-gray-400"
                >
                  No results found
                </td>
              </tr>
            ) : (
              filteredResults.map((r) => (
                <tr
                  key={r.result_id}
                  className="hover:bg-gray-50 dark:hover:bg-gray-800/50"
                >
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-900 dark:text-white">
                      {r.student_name}
                    </p>
                    <p className="text-sm text-gray-500">{r.enrollment_no}</p>
                  </td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                    {r.exam_name}
                  </td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                    {r.marks_obtained}/{r.total_marks}
                  </td>
                  <td className="px-4 py-3 font-bold text-gray-900 dark:text-white">
                    {r.grade_letter}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${
                        r.pass_fail === "PASS"
                          ? "bg-green-100 text-green-800"
                          : "bg-red-100 text-red-800"
                      }`}
                    >
                      {r.pass_fail}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {r.status === "DRAFT" ? (
                      <button
                        onClick={() => handlePublish(r.exam_id)}
                        className="text-blue-600 hover:text-blue-700 dark:text-blue-400 text-sm"
                      >
                        Publish
                      </button>
                    ) : (
                      <span className="text-green-600 dark:text-green-400 text-sm">
                        Published
                      </span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
