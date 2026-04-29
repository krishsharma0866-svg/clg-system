"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { resultsAPI, examsAPI } from "../../../utils/api";
import { requireAuth, ROLES } from "../../../utils/auth";
import { useRefresh } from "../../../context/RefreshContext";

export default function FacultyResultsPage() {
  const router = useRouter();
  const { triggerRefresh } = useRefresh();
  const [results, setResults] = useState([]);
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterExam, setFilterExam] = useState("");
  const [autoGrading, setAutoGrading] = useState(false);
  const [gradingProgress, setGradingProgress] = useState(null);
  const [showGradeModal, setShowGradeModal] = useState(false);
  const [selectedResult, setSelectedResult] = useState(null);
  const [editMarks, setEditMarks] = useState("");
  const pollRef = useRef(null);

  useEffect(() => {
    if (!requireAuth(router)) return;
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

  const handleAutoGrade = async (examId) => {
    setAutoGrading(true);
    setGradingProgress({ status: "Starting auto-grading...", count: 0 });

    try {
      const response = await resultsAPI.autoGradeExam(examId);
      if (response.data.status === "success") {
        setGradingProgress({
          status: response.data.message,
          count: response.data.data.graded_count,
          errors: response.data.data.errors,
        });
        triggerRefresh();
        fetchData();
      }
    } catch (err) {
      setGradingProgress({
        status: "Error: " + (err.response?.data?.message || err.message),
        count: 0,
      });
    } finally {
      setAutoGrading(false);
    }
  };

  const handleEditResult = (result) => {
    setSelectedResult(result);
    setEditMarks(result.marks_obtained);
    setShowGradeModal(true);
  };

  const handleSaveResult = async () => {
    try {
      await resultsAPI.store({
        student_id: selectedResult.student_id,
        exam_id: selectedResult.exam_id,
        marks_obtained: parseFloat(editMarks),
        total_marks: selectedResult.total_marks,
        remarks: "Manually adjusted",
      });
      setShowGradeModal(false);
      triggerRefresh();
      fetchData();
    } catch (err) {
      console.error("Failed to update result:", err);
    }
  };

  const filteredResults = filterExam
    ? results.filter((r) => r.exam_id === parseInt(filterExam))
    : results;

  const completedExams = exams.filter(
    (e) => e.status === "COMPLETED" || e.approval_status === "APPROVED",
  );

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
          View, auto-grade, and publish exam results
        </p>
      </div>

      <div className="flex flex-wrap gap-4 items-center">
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

        <select id="autoGradeExam" className="input-field max-w-xs">
          <option value="">Select Exam to Auto-Grade</option>
          {completedExams.map((e) => (
            <option key={e.exam_id} value={e.exam_id}>
              {e.exam_name}
            </option>
          ))}
        </select>

        <button
          onClick={() => {
            const examId = document.getElementById("autoGradeExam").value;
            if (examId) handleAutoGrade(examId);
          }}
          disabled={autoGrading}
          className="btn-primary flex items-center gap-2 disabled:opacity-50"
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
              d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
            />
          </svg>
          {autoGrading ? "Grading..." : "Auto-Grade"}
        </button>
      </div>

      {gradingProgress && (
        <div
          className={`card p-4 ${gradingProgress.errors?.length ? "bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800" : "bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800"}`}
        >
          <p className="font-medium">{gradingProgress.status}</p>
          {gradingProgress.count > 0 && (
            <p className="text-sm mt-1">
              Graded {gradingProgress.count} submissions
            </p>
          )}
          {gradingProgress.errors?.length > 0 && (
            <details className="mt-2">
              <summary className="text-sm cursor-pointer text-yellow-700 dark:text-yellow-400">
                {gradingProgress.errors.length} error(s)
              </summary>
              <ul className="text-xs mt-1 space-y-1 text-yellow-600 dark:text-yellow-300">
                {gradingProgress.errors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}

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
                  <td className="px-4 py-3">
                    <span className="font-bold text-gray-900 dark:text-white">
                      {r.grade_letter}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${
                        r.status === "PUBLISHED"
                          ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
                          : "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400"
                      }`}
                    >
                      {r.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 space-x-2">
                    <button
                      onClick={() => handleEditResult(r)}
                      className="text-blue-600 hover:text-blue-700 dark:text-blue-400 text-sm"
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showGradeModal && selectedResult && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-md p-6">
            <h3 className="text-lg font-bold mb-4 text-gray-900 dark:text-white">
              Edit Result
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              {selectedResult.student_name} - {selectedResult.exam_name}
            </p>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Marks
              </label>
              <input
                type="number"
                value={editMarks}
                onChange={(e) => setEditMarks(e.target.value)}
                className="input-field"
                min="0"
                max={selectedResult.total_marks}
                step="0.01"
              />
              <p className="text-xs text-gray-500 mt-1">
                Max: {selectedResult.total_marks}
              </p>
            </div>
            <div className="flex gap-3">
              <button onClick={handleSaveResult} className="flex-1 btn-primary">
                Save
              </button>
              <button
                onClick={() => setShowGradeModal(false)}
                className="flex-1 btn-secondary"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
