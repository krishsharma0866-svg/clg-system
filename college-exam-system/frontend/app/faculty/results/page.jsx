"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { examsAPI, resultsAPI, studentsAPI } from "../../../utils/api";
import { getUserFromStorage, requireRole, ROLES } from "../../../utils/auth";

// ─── Grade Calculator ─────────────────────────────────────────────────────────

const calcGrade = (percentage) => {
  if (percentage >= 90)
    return {
      letter: "O",
      label: "Outstanding",
      color: "text-purple-700 bg-purple-50 border-purple-200",
    };
  if (percentage >= 80)
    return {
      letter: "A+",
      label: "Excellent",
      color: "text-blue-700 bg-blue-50 border-blue-200",
    };
  if (percentage >= 70)
    return {
      letter: "A",
      label: "Very Good",
      color: "text-green-700 bg-green-50 border-green-200",
    };
  if (percentage >= 60)
    return {
      letter: "B+",
      label: "Good",
      color: "text-teal-700 bg-teal-50 border-teal-200",
    };
  if (percentage >= 50)
    return {
      letter: "B",
      label: "Average",
      color: "text-yellow-700 bg-yellow-50 border-yellow-200",
    };
  if (percentage >= 40)
    return {
      letter: "C",
      label: "Satisfactory",
      color: "text-orange-700 bg-orange-50 border-orange-200",
    };
  return {
    letter: "F",
    label: "Fail",
    color: "text-red-700 bg-red-50 border-red-200",
  };
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

const inputCls =
  "w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-shadow";

const formatDate = (d) => {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

// ─── Modal ────────────────────────────────────────────────────────────────────

function ConfirmModal({ message, onConfirm, onCancel, loading }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 space-y-5">
        <div className="flex items-start gap-3">
          <span className="text-3xl text-amber-500 shrink-0">&#9888;</span>
          <p className="text-gray-700 text-sm leading-relaxed">{message}</p>
        </div>
        <div className="flex justify-end gap-3">
          <button
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 text-sm font-medium disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm font-semibold disabled:opacity-60 flex items-center gap-2"
          >
            {loading && (
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            )}
            {loading ? "Publishing..." : "Yes, Publish"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function FacultyResultsPage() {
  const router = useRouter();

  // Meta
  const [user, setUser] = useState(null);

  // Exams + selection
  const [exams, setExams] = useState([]);
  const [selectedExamId, setSelected] = useState("");
  const [selectedExam, setSelectedExam] = useState(null);

  // Students + result rows
  const [students, setStudents] = useState([]);
  const [rows, setRows] = useState([]); // { student_id, full_name, enrollment_no, marks_obtained, saved, saving, error }

  // UI state
  const [loadingExams, setLoadingExams] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showPublishConfirm, setShowPublishConfirm] = useState(false);
  const [publishing, setPublishing] = useState(false);

  // ── Auth ────────────────────────────────────────────────────────────────────

  useEffect(() => {
    if (!requireRole([ROLES.FACULTY, ROLES.EXAMINER], router)) return;
    const userData = getUserFromStorage();
    setUser(userData);
    loadExams();
  }, []);

  // ── Load exams ──────────────────────────────────────────────────────────────

  const loadExams = async () => {
    setLoadingExams(true);
    setError("");
    try {
      const res = await examsAPI.getAll({ action: "list" });
      if (res.data?.status === "success") {
        const allExams = res.data.data || [];
        // Show all exams (faculty needs to enter results for completed ones)
        setExams(allExams);
      }
    } catch (err) {
      setError("Failed to load exams. Please refresh.");
      console.error("Load exams error:", err);
    } finally {
      setLoadingExams(false);
    }
  };

  // ── Load students for selected exam ─────────────────────────────────────────

  const loadStudentsForExam = useCallback(
    async (examId) => {
      if (!examId) {
        setRows([]);
        setStudents([]);
        setSelectedExam(null);
        return;
      }
      setLoadingStudents(true);
      setError("");
      setRows([]);
      try {
        const exam = exams.find((e) => String(e.exam_id) === String(examId));
        setSelectedExam(exam || null);

        // Load students and existing results in parallel
        const [studentsRes, resultsRes] = await Promise.all([
          studentsAPI.getAll(),
          resultsAPI.getAll({ exam_id: examId }),
        ]);

        const allStudents =
          studentsRes.data?.status === "success"
            ? studentsRes.data.data || []
            : [];

        const existingResults =
          resultsRes.data?.status === "success"
            ? resultsRes.data.data || []
            : [];

        setStudents(allStudents);

        // Map results by student_id for quick lookup
        const resultMap = {};
        existingResults.forEach((r) => {
          resultMap[r.student_id] = r;
        });

        // Build rows — one per student
        const built = allStudents.map((s) => {
          const existing =
            resultMap[s.student_id] || resultMap[s.user_id] || null;
          return {
            student_id: s.student_id || s.user_id,
            full_name: s.full_name || s.name || "—",
            enrollment_no: s.enrollment_no || "—",
            marks_obtained: existing
              ? String(existing.marks_obtained ?? "")
              : "",
            result_id: existing ? existing.result_id : null,
            saved: !!existing,
            saving: false,
            saveError: "",
          };
        });

        setRows(built);
      } catch (err) {
        setError("Failed to load students. Please try again.");
        console.error("Load students error:", err);
      } finally {
        setLoadingStudents(false);
      }
    },
    [exams],
  );

  // Re-load when exam selection changes
  useEffect(() => {
    loadStudentsForExam(selectedExamId);
  }, [selectedExamId, loadStudentsForExam]);

  // ── Flash ───────────────────────────────────────────────────────────────────

  const flash = (msg) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(""), 4000);
  };

  // ── Update a row's marks field ───────────────────────────────────────────────

  const updateMarks = (studentId, value) => {
    setRows((prev) =>
      prev.map((r) =>
        r.student_id === studentId
          ? { ...r, marks_obtained: value, saved: false, saveError: "" }
          : r,
      ),
    );
  };

  // ── Save single result ───────────────────────────────────────────────────────

  const saveResult = async (studentId) => {
    const row = rows.find((r) => r.student_id === studentId);
    if (!row) return;

    const marks = Number(row.marks_obtained);
    if (row.marks_obtained === "" || isNaN(marks) || marks < 0) {
      setRows((prev) =>
        prev.map((r) =>
          r.student_id === studentId
            ? { ...r, saveError: "Enter valid marks (≥ 0)" }
            : r,
        ),
      );
      return;
    }

    if (selectedExam && marks > Number(selectedExam.total_marks)) {
      setRows((prev) =>
        prev.map((r) =>
          r.student_id === studentId
            ? {
                ...r,
                saveError: `Marks cannot exceed ${selectedExam.total_marks}`,
              }
            : r,
        ),
      );
      return;
    }

    // Set saving state
    setRows((prev) =>
      prev.map((r) =>
        r.student_id === studentId ? { ...r, saving: true, saveError: "" } : r,
      ),
    );

    try {
      await resultsAPI.store({
        student_id: studentId,
        exam_id: selectedExamId,
        marks_obtained: marks,
      });

      setRows((prev) =>
        prev.map((r) =>
          r.student_id === studentId
            ? { ...r, saving: false, saved: true, saveError: "" }
            : r,
        ),
      );
    } catch (err) {
      const msg = err.response?.data?.message || "Save failed. Try again.";
      setRows((prev) =>
        prev.map((r) =>
          r.student_id === studentId
            ? { ...r, saving: false, saveError: msg }
            : r,
        ),
      );
    }
  };

  // ── Save all results (bulk) ──────────────────────────────────────────────────

  const saveAllResults = async () => {
    const unsaved = rows.filter(
      (r) => r.marks_obtained !== "" && !r.saved && !r.saving,
    );
    if (unsaved.length === 0) {
      flash("No unsaved changes to save.");
      return;
    }
    // Save sequentially to avoid rate-limit issues
    for (const row of unsaved) {
      await saveResult(row.student_id);
    }
    flash(`Saved results for ${unsaved.length} student(s).`);
  };

  // ── Publish results ──────────────────────────────────────────────────────────

  const handlePublish = async () => {
    setPublishing(true);
    setError("");
    try {
      const res = await resultsAPI.publish(selectedExamId);
      if (res.data?.status === "success") {
        flash(
          "Results published successfully! Students can now view their results.",
        );
        setShowPublishConfirm(false);
        // Reload to reflect any changes
        await loadStudentsForExam(selectedExamId);
      } else {
        setError(res.data?.message || "Failed to publish results.");
        setShowPublishConfirm(false);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to publish results.");
      setShowPublishConfirm(false);
    } finally {
      setPublishing(false);
    }
  };

  // ── Derived stats ────────────────────────────────────────────────────────────

  const totalMarks = selectedExam ? Number(selectedExam.total_marks) : 0;
  const passMarks = selectedExam ? Number(selectedExam.pass_marks) : 0;
  const savedCount = rows.filter((r) => r.saved).length;
  const enteredCount = rows.filter((r) => r.marks_obtained !== "").length;
  const passCount = rows.filter((r) => {
    const pct =
      totalMarks > 0 ? (Number(r.marks_obtained) / totalMarks) * 100 : 0;
    return r.saved && pct >= (passMarks / totalMarks) * 100;
  }).length;

  const canPublish =
    savedCount > 0 && rows.every((r) => r.marks_obtained === "" || r.saved);

  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <nav className="text-sm text-gray-500 flex items-center gap-1">
        <Link href="/faculty/dashboard" className="hover:text-green-600">
          Dashboard
        </Link>
        <span>/</span>
        <span className="text-gray-800 font-medium">Results</span>
      </nav>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Results Management
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Enter, save, and publish exam results for students
          </p>
        </div>
      </div>

      {/* Alerts */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-start gap-2">
          <span className="mt-0.5 shrink-0 text-lg">&#9888;</span>
          <span className="flex-1 text-sm">{error}</span>
          <button
            onClick={() => setError("")}
            className="text-red-400 hover:text-red-600 ml-2"
          >
            &#10005;
          </button>
        </div>
      )}
      {success && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg flex items-center gap-2">
          <span className="text-lg">&#10003;</span>
          <span className="text-sm">{success}</span>
        </div>
      )}

      {/* Exam Selector Card */}
      <div className="bg-white rounded-xl shadow p-6">
        <h2 className="text-base font-semibold text-gray-700 mb-3">
          Step 1: Select Exam
        </h2>
        {loadingExams ? (
          <div className="flex items-center gap-2 text-gray-400 text-sm">
            <span className="w-4 h-4 border-2 border-green-500 border-t-transparent rounded-full animate-spin" />
            Loading exams...
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-end">
            <div className="flex-1 max-w-lg">
              <label className="block text-xs font-medium text-gray-500 mb-1">
                Choose an exam to manage results for
              </label>
              <select
                value={selectedExamId}
                onChange={(e) => setSelected(e.target.value)}
                className={inputCls}
              >
                <option value="">-- Select Exam --</option>
                {exams.map((exam) => (
                  <option key={exam.exam_id} value={exam.exam_id}>
                    {exam.exam_name}
                    {exam.subject_name ? ` — ${exam.subject_name}` : ""}
                    {exam.exam_date ? ` (${formatDate(exam.exam_date)})` : ""}
                    {exam.status ? ` [${exam.status}]` : ""}
                  </option>
                ))}
              </select>
            </div>
            {selectedExam && (
              <div className="flex flex-wrap gap-3 text-xs">
                <span className="bg-green-50 text-green-700 border border-green-200 px-3 py-1.5 rounded-lg font-medium">
                  Total Marks: {selectedExam.total_marks}
                </span>
                <span className="bg-blue-50 text-blue-700 border border-blue-200 px-3 py-1.5 rounded-lg font-medium">
                  Pass Marks: {selectedExam.pass_marks}
                </span>
                <span
                  className={`px-3 py-1.5 rounded-lg font-medium border ${
                    selectedExam.status === "COMPLETED"
                      ? "bg-green-100 text-green-700 border-green-200"
                      : selectedExam.status === "ONGOING"
                        ? "bg-yellow-100 text-yellow-700 border-yellow-200"
                        : "bg-blue-100 text-blue-700 border-blue-200"
                  }`}
                >
                  {selectedExam.status}
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Results Table */}
      {selectedExamId && (
        <div className="bg-white rounded-xl shadow overflow-hidden">
          {/* Table header bar */}
          <div className="px-6 py-4 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-gray-800">
                Step 2: Enter Marks
              </h2>
              {!loadingStudents && rows.length > 0 && (
                <p className="text-xs text-gray-500 mt-0.5">
                  {enteredCount} / {rows.length} entered &nbsp;&bull;&nbsp;
                  {savedCount} saved &nbsp;&bull;&nbsp;
                  {passCount} passing
                </p>
              )}
            </div>

            {/* Action buttons */}
            {!loadingStudents && rows.length > 0 && (
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={saveAllResults}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-semibold transition-colors flex items-center gap-1.5"
                >
                  <span>&#128190;</span> Save All
                </button>
                <button
                  onClick={() => setShowPublishConfirm(true)}
                  disabled={!canPublish}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
                  title={
                    !canPublish
                      ? "Save all results before publishing"
                      : "Publish results to students"
                  }
                >
                  <span>&#128228;</span> Publish All Results
                </button>
              </div>
            )}
          </div>

          {/* Loading students */}
          {loadingStudents ? (
            <div className="flex items-center justify-center py-20">
              <div className="text-center">
                <div className="w-10 h-10 border-4 border-green-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                <p className="text-gray-400 text-sm">Loading students...</p>
              </div>
            </div>
          ) : rows.length === 0 ? (
            <div className="text-center py-16">
              <span className="text-5xl">&#128101;</span>
              <p className="text-gray-400 mt-4">
                No students found for this exam.
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      {[
                        "#",
                        "Student Name",
                        "Enrollment No.",
                        `Marks Obtained (/ ${totalMarks || "—"})`,
                        "Percentage",
                        "Grade",
                        "Pass / Fail",
                        "Action",
                      ].map((h) => (
                        <th
                          key={h}
                          className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {rows.map((row, idx) => {
                      const marks = Number(row.marks_obtained);
                      const hasMarks =
                        row.marks_obtained !== "" && !isNaN(marks);
                      const percentage =
                        hasMarks && totalMarks > 0
                          ? Math.min(
                              100,
                              Math.round((marks / totalMarks) * 100 * 10) / 10,
                            )
                          : null;
                      const grade =
                        percentage !== null ? calcGrade(percentage) : null;
                      const passed =
                        percentage !== null && totalMarks > 0
                          ? marks >= passMarks
                          : null;

                      return (
                        <tr
                          key={row.student_id}
                          className={`hover:bg-gray-50 transition-colors ${
                            row.saved ? "bg-green-50/30" : ""
                          }`}
                        >
                          {/* # */}
                          <td className="px-4 py-3 text-gray-400 text-xs font-medium w-10">
                            {idx + 1}
                          </td>

                          {/* Name */}
                          <td className="px-4 py-3 font-semibold text-gray-800 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-full bg-green-100 text-green-700 text-xs font-bold flex items-center justify-center shrink-0">
                                {row.full_name.charAt(0).toUpperCase()}
                              </div>
                              {row.full_name}
                            </div>
                          </td>

                          {/* Enrollment */}
                          <td className="px-4 py-3 text-gray-500 font-mono text-xs whitespace-nowrap">
                            {row.enrollment_no}
                          </td>

                          {/* Marks Input */}
                          <td className="px-4 py-3 w-36">
                            <div>
                              <input
                                type="number"
                                min="0"
                                max={totalMarks || undefined}
                                step="0.5"
                                value={row.marks_obtained}
                                onChange={(e) =>
                                  updateMarks(row.student_id, e.target.value)
                                }
                                placeholder="Enter marks"
                                className={`w-28 border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-shadow ${
                                  row.saveError
                                    ? "border-red-400 bg-red-50"
                                    : row.saved
                                      ? "border-green-300 bg-green-50"
                                      : "border-gray-300"
                                }`}
                              />
                              {row.saveError && (
                                <p className="text-red-500 text-xs mt-0.5">
                                  {row.saveError}
                                </p>
                              )}
                            </div>
                          </td>

                          {/* Percentage */}
                          <td className="px-4 py-3 whitespace-nowrap">
                            {percentage !== null ? (
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-gray-800">
                                  {percentage}%
                                </span>
                                <div className="w-16 bg-gray-200 rounded-full h-1.5 hidden sm:block">
                                  <div
                                    className={`h-1.5 rounded-full ${
                                      percentage >= 50
                                        ? "bg-green-500"
                                        : "bg-red-400"
                                    }`}
                                    style={{
                                      width: `${Math.min(100, percentage)}%`,
                                    }}
                                  />
                                </div>
                              </div>
                            ) : (
                              <span className="text-gray-300 text-xs">—</span>
                            )}
                          </td>

                          {/* Grade */}
                          <td className="px-4 py-3 whitespace-nowrap">
                            {grade ? (
                              <span
                                className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border ${grade.color}`}
                                title={grade.label}
                              >
                                {grade.letter}
                              </span>
                            ) : (
                              <span className="text-gray-300 text-xs">—</span>
                            )}
                          </td>

                          {/* Pass / Fail */}
                          <td className="px-4 py-3 whitespace-nowrap">
                            {passed !== null ? (
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${
                                  passed
                                    ? "bg-green-50 text-green-700 border-green-200"
                                    : "bg-red-50 text-red-600 border-red-200"
                                }`}
                              >
                                {passed ? "✓ PASS" : "✗ FAIL"}
                              </span>
                            ) : (
                              <span className="text-gray-300 text-xs">—</span>
                            )}
                          </td>

                          {/* Save button */}
                          <td className="px-4 py-3 whitespace-nowrap">
                            <button
                              onClick={() => saveResult(row.student_id)}
                              disabled={
                                row.saving ||
                                row.marks_obtained === "" ||
                                row.saved
                              }
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                                row.saved
                                  ? "bg-green-100 text-green-600 border border-green-200 cursor-default"
                                  : row.saving
                                    ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                                    : row.marks_obtained === ""
                                      ? "bg-gray-50 text-gray-300 border border-gray-200 cursor-not-allowed"
                                      : "bg-green-600 text-white hover:bg-green-700"
                              }`}
                              title={
                                row.saved ? "Result saved" : "Save this result"
                              }
                            >
                              {row.saving ? (
                                <>
                                  <span className="w-3 h-3 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
                                  Saving
                                </>
                              ) : row.saved ? (
                                <>&#10003; Saved</>
                              ) : (
                                <>&#128190; Save</>
                              )}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Summary footer */}
              <div className="px-6 py-4 bg-gray-50 border-t border-gray-100">
                <div className="flex flex-wrap gap-6 text-sm">
                  <div className="text-center">
                    <p className="text-xs text-gray-500 font-medium">
                      Total Students
                    </p>
                    <p className="text-xl font-bold text-gray-800">
                      {rows.length}
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-gray-500 font-medium">
                      Marks Entered
                    </p>
                    <p className="text-xl font-bold text-blue-600">
                      {enteredCount}
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-gray-500 font-medium">Saved</p>
                    <p className="text-xl font-bold text-green-600">
                      {savedCount}
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-gray-500 font-medium">Passing</p>
                    <p className="text-xl font-bold text-teal-600">
                      {passCount}
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-gray-500 font-medium">Failing</p>
                    <p className="text-xl font-bold text-red-500">
                      {savedCount - passCount < 0 ? 0 : savedCount - passCount}
                    </p>
                  </div>
                  {savedCount > 0 && (
                    <div className="text-center">
                      <p className="text-xs text-gray-500 font-medium">
                        Pass Rate
                      </p>
                      <p className="text-xl font-bold text-purple-600">
                        {savedCount > 0
                          ? `${Math.round((passCount / savedCount) * 100)}%`
                          : "—"}
                      </p>
                    </div>
                  )}
                </div>

                {/* Publish hint */}
                {!canPublish && savedCount === 0 && enteredCount > 0 && (
                  <p className="mt-3 text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                    &#8505; Save results before publishing. Click{" "}
                    <strong>Save All</strong> to save all entered marks at once.
                  </p>
                )}
                {canPublish && (
                  <p className="mt-3 text-xs text-green-700 bg-green-50 border border-green-200 rounded-lg px-3 py-2">
                    &#10003; All entered results are saved. You can now{" "}
                    <strong>Publish All Results</strong> to make them visible to
                    students.
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* Grade Legend */}
      {selectedExamId && rows.length > 0 && (
        <div className="bg-white rounded-xl shadow p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">
            Grade Scale
          </h3>
          <div className="flex flex-wrap gap-2">
            {[
              {
                range: "≥ 90%",
                letter: "O",
                label: "Outstanding",
                color: "bg-purple-50 text-purple-700 border-purple-200",
              },
              {
                range: "≥ 80%",
                letter: "A+",
                label: "Excellent",
                color: "bg-blue-50 text-blue-700 border-blue-200",
              },
              {
                range: "≥ 70%",
                letter: "A",
                label: "Very Good",
                color: "bg-green-50 text-green-700 border-green-200",
              },
              {
                range: "≥ 60%",
                letter: "B+",
                label: "Good",
                color: "bg-teal-50 text-teal-700 border-teal-200",
              },
              {
                range: "≥ 50%",
                letter: "B",
                label: "Average",
                color: "bg-yellow-50 text-yellow-700 border-yellow-200",
              },
              {
                range: "≥ 40%",
                letter: "C",
                label: "Satisfactory",
                color: "bg-orange-50 text-orange-700 border-orange-200",
              },
              {
                range: "< 40%",
                letter: "F",
                label: "Fail",
                color: "bg-red-50 text-red-700 border-red-200",
              },
            ].map((g) => (
              <div
                key={g.letter}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium ${g.color}`}
              >
                <span className="font-bold text-sm">{g.letter}</span>
                <span className="text-gray-500">|</span>
                <span>{g.label}</span>
                <span className="text-gray-400 ml-1">({g.range})</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Publish Confirm Modal */}
      {showPublishConfirm && (
        <ConfirmModal
          message={`Are you sure you want to publish results for "${selectedExam?.exam_name}"? Once published, students will be able to view their results immediately. This action cannot be reversed.`}
          onConfirm={handlePublish}
          onCancel={() => setShowPublishConfirm(false)}
          loading={publishing}
        />
      )}
    </div>
  );
}
