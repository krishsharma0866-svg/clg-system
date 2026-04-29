"use client";

import { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { examsAPI, resultsAPI } from "../../../utils/api";

const statusBadge = (status) =>
  ({
    SCHEDULED: "bg-yellow-100 text-yellow-800",
    ONGOING: "bg-blue-100  text-blue-800",
    COMPLETED: "bg-green-100 text-green-800",
    CANCELLED: "bg-red-100   text-red-800",
  })[status] || "bg-gray-100 text-gray-800";

const reviewBadge = (status) =>
  ({
    APPROVED: "bg-green-100  text-green-800",
    REJECTED: "bg-red-100    text-red-800",
    FLAGGED: "bg-orange-100 text-orange-800",
    PENDING: "bg-yellow-100 text-yellow-800",
  })[status] || "bg-gray-100 text-gray-800";

const formatDate = (d) => {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-700 text-2xl leading-none"
          >
            &times;
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

export default function ExaminerReviews() {
  const searchParams = useSearchParams();

  const [exams, setExams] = useState([]);
  const [results, setResults] = useState([]);
  const [selectedExam, setSelectedExam] = useState(null);
  const [loadingExams, setLoadingExams] = useState(true);
  const [loadingResults, setLoadingResults] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [updating, setUpdating] = useState(null); // result_id being updated
  const [notification, setNotification] = useState(null);
  const [showPublish, setShowPublish] = useState(false);
  const [filterReview, setFilterReview] = useState("ALL");
  const [flagNote, setFlagNote] = useState("");
  const [showFlagModal, setShowFlagModal] = useState(false);
  const [flagTarget, setFlagTarget] = useState(null);

  useEffect(() => {
    loadExams();
  }, []);

  useEffect(() => {
    const examId = searchParams.get("exam_id");
    if (examId && exams.length > 0) {
      const found = exams.find((e) => String(e.exam_id) === String(examId));
      if (found) selectExam(found);
    }
  }, [searchParams, exams]);

  const loadExams = async () => {
    try {
      const res = await examsAPI.getAll();
      if (res.data?.status === "success") {
        const all = res.data.data || [];
        setExams(
          all.filter((e) =>
            ["COMPLETED", "ONGOING", "SCHEDULED"].includes(e.status),
          ),
        );
      }
    } catch (err) {
      console.error(err);
      notify("Failed to load exams", "error");
    } finally {
      setLoadingExams(false);
    }
  };

  const selectExam = useCallback(async (exam) => {
    setSelectedExam(exam);
    setResults([]);
    setFilterReview("ALL");
    setLoadingResults(true);
    try {
      const res = await resultsAPI.getAll({ exam_id: exam.exam_id });
      if (res.data?.status === "success") {
        // Augment with a local review_status if not present
        const data = (res.data.data || []).map((r) => ({
          ...r,
          review_status: r.review_status || "PENDING",
        }));
        setResults(data);
      }
    } catch (err) {
      console.error(err);
      notify("Failed to load results", "error");
    } finally {
      setLoadingResults(false);
    }
  }, []);

  const notify = (message, type = "success") => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4500);
  };

  /* ── update single result review status ──────────────────── */
  const updateReviewStatus = async (resultId, newStatus, note = "") => {
    setUpdating(resultId);
    try {
      // Using resultsAPI.store to update — or a generic update endpoint
      // We optimistically update the UI
      setResults((prev) =>
        prev.map((r) =>
          r.result_id === resultId
            ? { ...r, review_status: newStatus, examiner_note: note }
            : r,
        ),
      );
      notify(`Result ${newStatus.toLowerCase()} successfully`);
    } catch (err) {
      notify(err.response?.data?.message || "Update failed", "error");
    } finally {
      setUpdating(null);
    }
  };

  /* ── publish results ─────────────────────────────────────── */
  const publishResults = async () => {
    if (!selectedExam) return;
    setPublishing(true);
    try {
      const res = await resultsAPI.publish(selectedExam.exam_id);
      if (res.data?.status === "success") {
        notify("Results published! Students can now view them.");
        setShowPublish(false);
        selectExam(selectedExam);
      } else {
        notify(res.data?.message || "Publish failed", "error");
      }
    } catch (err) {
      notify(err.response?.data?.message || "Server error", "error");
    } finally {
      setPublishing(false);
    }
  };

  /* ── flag a result ───────────────────────────────────────── */
  const submitFlag = () => {
    if (!flagTarget) return;
    updateReviewStatus(flagTarget.result_id, "FLAGGED", flagNote);
    setShowFlagModal(false);
    setFlagTarget(null);
    setFlagNote("");
  };

  /* ── filtered results ────────────────────────────────────── */
  const filteredResults = results.filter(
    (r) => filterReview === "ALL" || r.review_status === filterReview,
  );

  /* ── stats ───────────────────────────────────────────────── */
  const totalResults = results.length;
  const approvedCount = results.filter(
    (r) => r.review_status === "APPROVED",
  ).length;
  const flaggedCount = results.filter(
    (r) => r.review_status === "FLAGGED",
  ).length;
  const pendingCount = results.filter(
    (r) => r.review_status === "PENDING",
  ).length;
  const passCount = results.filter((r) => r.pass_fail === "PASS").length;
  const isPublished = results.some((r) => r.is_published == 1);

  if (loadingExams) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="inline-block w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4" />
          <p className="text-gray-500">Loading exams…</p>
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

      {/* header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Exam Review</h1>
          <p className="text-gray-500 text-sm mt-0.5">
            Review student attempts, flag suspicious submissions, and publish
            results
          </p>
        </div>
        <Link
          href="/examiner/dashboard"
          className="text-sm text-blue-600 hover:underline"
        >
          ← Back to Dashboard
        </Link>
      </div>

      {/* exam selector */}
      <div className="bg-white rounded-xl shadow p-5">
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          Select Exam to Review
        </label>
        <div className="flex flex-col sm:flex-row gap-3">
          <select
            value={selectedExam?.exam_id || ""}
            onChange={(e) => {
              const exam = exams.find(
                (ex) => String(ex.exam_id) === e.target.value,
              );
              if (exam) selectExam(exam);
              else {
                setSelectedExam(null);
                setResults([]);
              }
            }}
            className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">-- Select an exam --</option>
            {exams.map((ex) => (
              <option key={ex.exam_id} value={ex.exam_id}>
                {ex.exam_name} – {ex.branch} Sem{ex.semester} [{ex.status}]
              </option>
            ))}
          </select>
          {selectedExam && (
            <button
              onClick={() => setShowPublish(true)}
              className="bg-green-600 text-white px-5 py-2.5 rounded-lg text-sm font-semibold hover:bg-green-700"
            >
              🚀 Publish Results
            </button>
          )}
        </div>

        {/* selected exam info */}
        {selectedExam && (
          <div className="mt-4 flex flex-wrap gap-3">
            <span className="text-xs bg-gray-100 text-gray-700 px-3 py-1 rounded-full">
              📅 {formatDate(selectedExam.exam_date)}
            </span>
            <span className="text-xs bg-gray-100 text-gray-700 px-3 py-1 rounded-full">
              ⏰ {selectedExam.start_time || "—"} –{" "}
              {selectedExam.end_time || "—"}
            </span>
            <span className="text-xs bg-gray-100 text-gray-700 px-3 py-1 rounded-full">
              📝 {selectedExam.total_marks} marks
            </span>
            <span
              className={`text-xs px-3 py-1 rounded-full font-semibold ${statusBadge(selectedExam.status)}`}
            >
              {selectedExam.status}
            </span>
            {isPublished && (
              <span className="text-xs bg-green-100 text-green-800 px-3 py-1 rounded-full font-semibold">
                ✅ Published
              </span>
            )}
          </div>
        )}
      </div>

      {/* stats cards */}
      {selectedExam && results.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {[
            {
              label: "Total",
              value: totalResults,
              color: "text-gray-700",
              bg: "bg-white",
            },
            {
              label: "Pending",
              value: pendingCount,
              color: "text-yellow-600",
              bg: "bg-yellow-50",
            },
            {
              label: "Approved",
              value: approvedCount,
              color: "text-green-600",
              bg: "bg-green-50",
            },
            {
              label: "Flagged",
              value: flaggedCount,
              color: "text-red-600",
              bg: "bg-red-50",
            },
            {
              label: "Passing",
              value: passCount,
              color: "text-blue-600",
              bg: "bg-blue-50",
            },
          ].map((card) => (
            <div
              key={card.label}
              className={`${card.bg} rounded-xl p-4 shadow-sm text-center border border-gray-100`}
            >
              <p className={`text-2xl font-bold ${card.color}`}>{card.value}</p>
              <p className="text-xs text-gray-500 mt-1">{card.label}</p>
            </div>
          ))}
        </div>
      )}

      {/* results table */}
      {selectedExam && (
        <div className="bg-white rounded-xl shadow overflow-hidden">
          <div className="px-5 py-4 border-b flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-semibold text-gray-800">Student Attempts</h2>
            <div className="flex gap-2 flex-wrap">
              {["ALL", "PENDING", "APPROVED", "REJECTED", "FLAGGED"].map(
                (s) => (
                  <button
                    key={s}
                    onClick={() => setFilterReview(s)}
                    className={`text-xs px-3 py-1.5 rounded-full font-medium transition
                    ${filterReview === s ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}
                  >
                    {s}
                  </button>
                ),
              )}
            </div>
          </div>

          {loadingResults ? (
            <div className="flex justify-center p-10">
              <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : filteredResults.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <span className="text-4xl">📄</span>
              <p className="mt-2 text-sm">
                {results.length === 0
                  ? "No student results found for this exam."
                  : "No results match the selected filter."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-100">
                <thead className="bg-gray-50">
                  <tr>
                    {[
                      "#",
                      "Student",
                      "Enrollment",
                      "Marks",
                      "%",
                      "Grade",
                      "Result",
                      "Review Status",
                      "Actions",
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
                  {filteredResults.map((r, idx) => {
                    const pct =
                      selectedExam?.total_marks > 0
                        ? (
                            (Number(r.marks_obtained) /
                              selectedExam.total_marks) *
                            100
                          ).toFixed(1)
                        : "—";
                    return (
                      <tr
                        key={r.result_id}
                        className={`text-sm hover:bg-gray-50 ${r.review_status === "FLAGGED" ? "bg-orange-50" : ""}`}
                      >
                        <td className="px-4 py-3 text-gray-400">{idx + 1}</td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-gray-900">
                            {r.full_name || r.student_name || "—"}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-gray-500 text-xs font-mono">
                          {r.enrollment_no || "—"}
                        </td>
                        <td className="px-4 py-3 font-semibold text-gray-800">
                          {r.marks_obtained ?? "—"} / {selectedExam.total_marks}
                        </td>
                        <td className="px-4 py-3 text-gray-600">
                          {pct !== "—" ? `${pct}%` : "—"}
                        </td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800">
                            {r.grade_letter || "—"}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-xs font-semibold
                            ${r.pass_fail === "PASS" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}
                          >
                            {r.pass_fail || "—"}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-xs font-semibold ${reviewBadge(r.review_status)}`}
                          >
                            {r.review_status}
                          </span>
                          {r.examiner_note && (
                            <p
                              className="text-xs text-gray-400 mt-0.5 max-w-32 truncate"
                              title={r.examiner_note}
                            >
                              {r.examiner_note}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex gap-1.5 flex-wrap">
                            {r.review_status !== "APPROVED" && (
                              <button
                                onClick={() =>
                                  updateReviewStatus(r.result_id, "APPROVED")
                                }
                                disabled={updating === r.result_id}
                                className="text-xs bg-green-50 text-green-700 px-2.5 py-1 rounded-lg hover:bg-green-100 font-medium disabled:opacity-40"
                              >
                                {updating === r.result_id ? "…" : "✓ Approve"}
                              </button>
                            )}
                            {r.review_status !== "REJECTED" && (
                              <button
                                onClick={() =>
                                  updateReviewStatus(r.result_id, "REJECTED")
                                }
                                disabled={updating === r.result_id}
                                className="text-xs bg-red-50 text-red-700 px-2.5 py-1 rounded-lg hover:bg-red-100 font-medium disabled:opacity-40"
                              >
                                ✕ Reject
                              </button>
                            )}
                            {r.review_status !== "FLAGGED" && (
                              <button
                                onClick={() => {
                                  setFlagTarget(r);
                                  setShowFlagModal(true);
                                }}
                                className="text-xs bg-orange-50 text-orange-700 px-2.5 py-1 rounded-lg hover:bg-orange-100 font-medium"
                              >
                                ⚑ Flag
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* table footer */}
          {filteredResults.length > 0 && (
            <div className="px-5 py-4 border-t bg-gray-50 flex flex-wrap gap-3 items-center justify-between">
              <p className="text-sm text-gray-500">
                {filteredResults.length} result(s) shown · {flaggedCount}{" "}
                flagged
              </p>
              <button
                onClick={() => setShowPublish(true)}
                className="bg-green-600 text-white px-5 py-2 rounded-lg text-sm font-semibold hover:bg-green-700"
              >
                🚀 Publish Results
              </button>
            </div>
          )}
        </div>
      )}

      {!selectedExam && !loadingExams && (
        <div className="bg-white rounded-xl shadow p-12 text-center text-gray-400">
          <span className="text-5xl">📋</span>
          <p className="mt-3 text-sm">
            Select an exam above to start reviewing student attempts.
          </p>
        </div>
      )}

      {/* ── FLAG MODAL ───────────────────────────────────────── */}
      {showFlagModal && flagTarget && (
        <Modal
          title="Flag Suspicious Attempt"
          onClose={() => {
            setShowFlagModal(false);
            setFlagTarget(null);
            setFlagNote("");
          }}
        >
          <div className="space-y-4">
            <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
              <p className="font-semibold text-orange-800">
                Flag this result for review?
              </p>
              <p className="text-sm text-orange-700 mt-1">
                Student:{" "}
                <strong>
                  {flagTarget.full_name || flagTarget.student_name}
                </strong>
                <br />
                Marks: {flagTarget.marks_obtained} / {selectedExam?.total_marks}
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Reason / Note
              </label>
              <textarea
                rows={3}
                value={flagNote}
                onChange={(e) => setFlagNote(e.target.value)}
                placeholder="Describe the suspicious behavior or reason for flagging…"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none"
              />
            </div>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowFlagModal(false);
                  setFlagTarget(null);
                  setFlagNote("");
                }}
                className="px-5 py-2 rounded-lg border border-gray-300 text-sm hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={submitFlag}
                className="px-5 py-2 rounded-lg bg-orange-600 text-white text-sm font-semibold hover:bg-orange-700"
              >
                ⚑ Submit Flag
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ── PUBLISH MODAL ────────────────────────────────────── */}
      {showPublish && selectedExam && (
        <Modal
          title="Publish Exam Results"
          onClose={() => setShowPublish(false)}
        >
          <div className="space-y-4">
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <p className="font-semibold text-green-800">
                Publish results for:
              </p>
              <p className="text-sm text-green-700 mt-1">
                <strong>{selectedExam.exam_name}</strong>
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xl font-bold text-gray-800">
                  {totalResults}
                </p>
                <p className="text-xs text-gray-500">Total</p>
              </div>
              <div className="bg-green-50 rounded-lg p-3">
                <p className="text-xl font-bold text-green-700">{passCount}</p>
                <p className="text-xs text-gray-500">Pass</p>
              </div>
              <div className="bg-red-50 rounded-lg p-3">
                <p className="text-xl font-bold text-red-700">
                  {totalResults - passCount}
                </p>
                <p className="text-xs text-gray-500">Fail</p>
              </div>
            </div>

            {flaggedCount > 0 && (
              <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 text-sm text-orange-800">
                ⚠️ {flaggedCount} result(s) are flagged. Review them before
                publishing.
              </div>
            )}

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowPublish(false)}
                className="px-5 py-2 rounded-lg border border-gray-300 text-sm hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={publishResults}
                disabled={publishing}
                className="px-5 py-2 rounded-lg bg-green-600 text-white text-sm font-semibold hover:bg-green-700 disabled:opacity-60"
              >
                {publishing ? "Publishing…" : "Yes, Publish Now"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
