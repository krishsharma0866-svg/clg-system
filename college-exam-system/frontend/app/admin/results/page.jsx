"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { resultsAPI, examsAPI, adminAPI } from "../../../utils/api";
import { getUserFromStorage, ROLES } from "../../../utils/auth";

/* ─── tiny helpers ─────────────────────────────────────── */
const fmt = (d) =>
  d
    ? new Date(d).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";

const GradeBadge = ({ grade }) => {
  const map = {
    "O":  "bg-green-100  text-green-800",
    "A+": "bg-emerald-100 text-emerald-800",
    "A":  "bg-teal-100   text-teal-800",
    "B+": "bg-blue-100   text-blue-800",
    "B":  "bg-indigo-100 text-indigo-800",
    "C":  "bg-yellow-100 text-yellow-800",
    "D":  "bg-orange-100 text-orange-800",
    "F":  "bg-red-100    text-red-800",
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
        map[grade] || "bg-gray-100 text-gray-700"
      }`}
    >
      {grade || "—"}
    </span>
  );
};

const PassFailBadge = ({ value }) => (
  <span
    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
      value === "PASS"
        ? "bg-green-100 text-green-700"
        : "bg-red-100 text-red-700"
    }`}
  >
    {value === "PASS" ? "✓ PASS" : "✗ FAIL"}
  </span>
);

const StatusBadge = ({ status }) => (
  <span
    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
      status === "PUBLISHED"
        ? "bg-green-100 text-green-700"
        : "bg-yellow-100 text-yellow-700"
    }`}
  >
    {status === "PUBLISHED" ? "📢 Published" : "📝 Draft"}
  </span>
);

const BRANCHES = ["", "CSE", "ECE", "ME", "EE", "CE"];
const SEMESTERS = ["", "1", "2", "3", "4", "5", "6", "7", "8"];
const PAGE_SIZE = 20;

/* ─── Confirm Modal ─────────────────────────────────────── */
function ConfirmModal({ open, title, message, onConfirm, onCancel, loading }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
        <div className="text-center mb-4">
          <div className="text-5xl mb-3">📢</div>
          <h3 className="text-lg font-bold text-gray-800">{title}</h3>
          <p className="text-gray-500 text-sm mt-2">{message}</p>
        </div>
        <div className="flex gap-3 mt-6">
          <button
            onClick={onCancel}
            disabled={loading}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading && (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            )}
            Publish
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Result Detail Modal ────────────────────────────────── */
function ResultDetailModal({ result, onClose }) {
  if (!result) return null;
  const rows = [
    ["Student Name",   result.full_name || result.student_name || "—"],
    ["Enrollment No",  result.enrollment_no || "—"],
    ["Branch",         result.branch || "—"],
    ["Semester",       result.semester || "—"],
    ["Exam Name",      result.exam_name || "—"],
    ["Subject",        result.subject_name || "—"],
    ["Exam Date",      fmt(result.exam_date)],
    ["Marks Obtained", `${result.marks_obtained ?? "—"} / ${result.total_marks ?? "—"}`],
    ["Percentage",     result.percentage ? `${result.percentage}%` : "—"],
    ["Grade",          result.grade_letter || "—"],
    ["Pass / Fail",    result.pass_fail || "—"],
    ["Status",         result.result_status || result.status || "—"],
    ["Published At",   fmt(result.published_at)],
  ];
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between rounded-t-2xl">
          <h2 className="text-lg font-bold text-gray-800">Result Details</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-2xl leading-none"
          >
            ✕
          </button>
        </div>
        <div className="p-6">
          <dl className="divide-y divide-gray-100">
            {rows.map(([label, value]) => (
              <div key={label} className="py-2.5 flex justify-between gap-4">
                <dt className="text-sm text-gray-500 font-medium shrink-0">{label}</dt>
                <dd className="text-sm text-gray-800 text-right font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   Main Page
═══════════════════════════════════════════════════════════ */
export default function ResultsPage() {
  const router = useRouter();

  /* Data */
  const [results,  setResults]  = useState([]);
  const [exams,    setExams]    = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState("");
  const [toast,    setToast]    = useState(null);

  /* Filters */
  const [searchExam,  setSearchExam]  = useState("");
  const [filterBranch, setFilterBranch] = useState("");
  const [filterSem,   setFilterSem]   = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  /* Pagination */
  const [page, setPage] = useState(1);

  /* Modals */
  const [detailResult,  setDetailResult]  = useState(null);
  const [publishTarget, setPublishTarget] = useState(null); // { examId, examName }
  const [publishing,    setPublishing]    = useState(false);

  /* Summary stats (computed) */
  const [summary, setSummary] = useState({
    total: 0, published: 0, draft: 0, passRate: 0,
  });

  const toastTimer = useRef(null);
  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3500);
  };

  /* ── Load ─────────────────────────────────────────────── */
  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (filterBranch) params.branch   = filterBranch;
      if (filterSem)    params.semester = filterSem;
      if (filterStatus) params.status   = filterStatus;

      const [resRes, examsRes] = await Promise.allSettled([
        resultsAPI.getAll(params),
        examsAPI.getAll({ limit: 200 }),
      ]);

      if (
        resRes.status === "fulfilled" &&
        resRes.value.data?.status === "success"
      ) {
        const raw = Array.isArray(resRes.value.data.data)
          ? resRes.value.data.data
          : resRes.value.data.data?.results || [];
        setResults(raw);
        computeSummary(raw);
      }

      if (
        examsRes.status === "fulfilled" &&
        examsRes.value.data?.status === "success"
      ) {
        const raw = Array.isArray(examsRes.value.data.data)
          ? examsRes.value.data.data
          : examsRes.value.data.data?.exams || [];
        setExams(raw);
      }
    } catch (err) {
      console.error(err);
      setError("Failed to load results. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [filterBranch, filterSem, filterStatus]);

  useEffect(() => {
    const u = getUserFromStorage();
    if (!u || u.role !== ROLES.ADMIN) {
      router.push("/auth/login");
      return;
    }
    loadData();
  }, [loadData, router]);

  const computeSummary = (data) => {
    const total     = data.length;
    const published = data.filter(
      (r) => (r.result_status || r.status) === "PUBLISHED"
    ).length;
    const draft     = total - published;
    const passed    = data.filter((r) => r.pass_fail === "PASS").length;
    const passRate  = total > 0 ? Math.round((passed / total) * 100) : 0;
    setSummary({ total, published, draft, passRate });
  };

  /* ── Client-side search filter ────────────────────────── */
  const filtered = results.filter((r) => {
    if (searchExam) {
      const q = searchExam.toLowerCase();
      return (
        (r.exam_name || "").toLowerCase().includes(q) ||
        (r.subject_name || "").toLowerCase().includes(q) ||
        (r.full_name || r.student_name || "").toLowerCase().includes(q) ||
        (r.enrollment_no || "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated  = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [searchExam, filterBranch, filterSem, filterStatus]);

  /* ── Group by exam for unique publish buttons ─────────── */
  const examGroups = exams.reduce((acc, exam) => {
    acc[exam.exam_id] = exam;
    return acc;
  }, {});

  /* unique exams that appear in results (for status check) */
  const examIdsInResults = [...new Set(results.map((r) => r.exam_id).filter(Boolean))];

  /* ── Publish ──────────────────────────────────────────── */
  const handlePublish = async () => {
    if (!publishTarget) return;
    setPublishing(true);
    try {
      const res = await resultsAPI.publish(publishTarget.examId);
      if (res.data?.status === "success" || res.status === 200) {
        showToast(
          `Results for "${publishTarget.examName}" published successfully!`
        );
        setPublishTarget(null);
        loadData();
      } else {
        showToast(res.data?.message || "Publish failed.", "error");
      }
    } catch (err) {
      showToast(
        err.response?.data?.message || "Failed to publish results.",
        "error"
      );
    } finally {
      setPublishing(false);
    }
  };

  /* ── Render ───────────────────────────────────────────── */
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-indigo-700 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
          <nav className="flex items-center gap-2 text-indigo-200 text-sm mb-2">
            <Link href="/admin/dashboard" className="hover:text-white">🏠 Admin</Link>
            <span>›</span>
            <span className="text-white font-medium">Results Management</span>
          </nav>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold">Results Management</h1>
              <p className="text-indigo-200 text-sm mt-0.5">
                Review exam results and publish to students
              </p>
            </div>
            <button
              onClick={loadData}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 border border-indigo-500 px-4 py-2 rounded-lg text-sm font-medium transition-colors self-start sm:self-auto"
            >
              🔄 Refresh
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Toast */}
        {toast && (
          <div
            className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg text-white text-sm font-medium transition-all ${
              toast.type === "error" ? "bg-red-500" : "bg-green-500"
            }`}
          >
            <span>{toast.type === "error" ? "❌" : "✅"}</span>
            {toast.msg}
            <button onClick={() => setToast(null)} className="ml-2 opacity-70 hover:opacity-100">✕</button>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3 text-red-700">
            <span className="text-xl">⚠️</span>
            <span className="text-sm flex-1">{error}</span>
            <button onClick={() => setError("")} className="text-red-400 hover:text-red-600">✕</button>
          </div>
        )}

        {/* Summary Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            {
              label: "Total Results",
              value: summary.total,
              icon: "📊",
              color: "indigo",
            },
            {
              label: "Published",
              value: summary.published,
              icon: "📢",
              color: "green",
            },
            {
              label: "Draft",
              value: summary.draft,
              icon: "📝",
              color: "yellow",
            },
            {
              label: "Pass Rate",
              value: `${summary.passRate}%`,
              icon: "🎯",
              color: "purple",
            },
          ].map(({ label, value, icon, color }) => {
            const num = {
              indigo: "text-indigo-600",
              green:  "text-green-600",
              yellow: "text-yellow-600",
              purple: "text-purple-600",
            };
            const bg = {
              indigo: "bg-indigo-50 border-indigo-100",
              green:  "bg-green-50  border-green-100",
              yellow: "bg-yellow-50 border-yellow-100",
              purple: "bg-purple-50 border-purple-100",
            };
            return (
              <div
                key={label}
                className={`bg-white rounded-xl shadow-sm border p-5 ${bg[color]}`}
              >
                <div className="text-2xl mb-1">{icon}</div>
                <div className={`text-3xl font-bold ${num[color]}`}>{value}</div>
                <div className="text-xs text-gray-500 mt-1">{label}</div>
              </div>
            );
          })}
        </div>

        {/* Publish by Exam Section */}
        {examIdsInResults.length > 0 && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-base font-semibold text-gray-700 mb-4">
              📢 Publish Results by Exam
            </h2>
            <div className="flex flex-wrap gap-3">
              {examIdsInResults.map((examId) => {
                const exam     = examGroups[examId];
                const examName = exam?.exam_name || `Exam #${examId}`;
                const examResults = results.filter((r) => r.exam_id === examId);
                const allPublished = examResults.every(
                  (r) => (r.result_status || r.status) === "PUBLISHED"
                );
                return (
                  <div
                    key={examId}
                    className="flex items-center gap-3 border border-gray-200 rounded-lg px-4 py-2 bg-gray-50"
                  >
                    <div>
                      <p className="text-sm font-medium text-gray-800 max-w-[180px] truncate">
                        {examName}
                      </p>
                      <p className="text-xs text-gray-400">
                        {examResults.length} results
                      </p>
                    </div>
                    {allPublished ? (
                      <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full font-medium whitespace-nowrap">
                        ✓ Published
                      </span>
                    ) : (
                      <button
                        onClick={() =>
                          setPublishTarget({ examId, examName })
                        }
                        className="text-xs bg-indigo-600 text-white px-3 py-1.5 rounded-lg hover:bg-indigo-700 font-medium transition-colors whitespace-nowrap"
                      >
                        Publish →
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Search */}
            <div className="relative lg:col-span-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                🔍
              </span>
              <input
                type="text"
                placeholder="Search exam, subject, student…"
                value={searchExam}
                onChange={(e) => setSearchExam(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>

            {/* Branch */}
            <select
              value={filterBranch}
              onChange={(e) => setFilterBranch(e.target.value)}
              className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
            >
              <option value="">All Branches</option>
              {BRANCHES.filter(Boolean).map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>

            {/* Semester */}
            <select
              value={filterSem}
              onChange={(e) => setFilterSem(e.target.value)}
              className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
            >
              <option value="">All Semesters</option>
              {SEMESTERS.filter(Boolean).map((s) => (
                <option key={s} value={s}>Semester {s}</option>
              ))}
            </select>

            {/* Status */}
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
            >
              <option value="">All Statuses</option>
              <option value="DRAFT">Draft</option>
              <option value="PUBLISHED">Published</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="font-semibold text-gray-700">
              Results{" "}
              <span className="text-gray-400 font-normal text-sm">
                ({filtered.length})
              </span>
            </h2>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="text-center">
                <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                <p className="text-gray-400 text-sm">Loading results…</p>
              </div>
            </div>
          ) : paginated.length === 0 ? (
            <div className="text-center py-20 text-gray-400">
              <div className="text-5xl mb-4">📊</div>
              <p className="font-medium text-gray-500">No results found</p>
              <p className="text-sm mt-1">Try adjusting your filters</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    {[
                      "#",
                      "Student",
                      "Exam / Subject",
                      "Branch",
                      "Sem",
                      "Marks",
                      "Grade",
                      "Pass/Fail",
                      "Status",
                      "Actions",
                    ].map((h) => (
                      <th
                        key={h}
                        className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {paginated.map((r, idx) => (
                    <tr
                      key={r.result_id || idx}
                      className="hover:bg-indigo-50/30 transition-colors"
                    >
                      <td className="px-4 py-3 text-gray-400 text-xs">
                        {(page - 1) * PAGE_SIZE + idx + 1}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-800 truncate max-w-[140px]">
                          {r.full_name || r.student_name || "—"}
                        </p>
                        <p className="text-xs text-gray-400">
                          {r.enrollment_no || ""}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-800 truncate max-w-[160px]">
                          {r.exam_name || "—"}
                        </p>
                        <p className="text-xs text-gray-400">
                          {r.subject_name || ""}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                        {r.branch || "—"}
                      </td>
                      <td className="px-4 py-3 text-gray-600 text-center">
                        {r.semester || "—"}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="font-semibold text-gray-800">
                          {r.marks_obtained ?? "—"}
                        </span>
                        <span className="text-gray-400 text-xs">
                          /{r.total_marks ?? "—"}
                        </span>
                        {r.percentage != null && (
                          <span className="text-xs text-gray-400 ml-1">
                            ({r.percentage}%)
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <GradeBadge grade={r.grade_letter} />
                      </td>
                      <td className="px-4 py-3">
                        <PassFailBadge value={r.pass_fail} />
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={r.result_status || r.status} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setDetailResult(r)}
                            className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-1.5 rounded-lg transition-colors font-medium"
                          >
                            View
                          </button>
                          {(r.result_status || r.status) !== "PUBLISHED" &&
                            r.exam_id && (
                              <button
                                onClick={() =>
                                  setPublishTarget({
                                    examId:   r.exam_id,
                                    examName: r.exam_name || `Exam #${r.exam_id}`,
                                  })
                                }
                                className="text-xs bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-lg transition-colors font-medium"
                              >
                                Publish
                              </button>
                            )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {!loading && totalPages > 1 && (
            <div className="px-6 py-4 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-sm text-gray-500">
                Showing{" "}
                <span className="font-medium">
                  {(page - 1) * PAGE_SIZE + 1}–
                  {Math.min(page * PAGE_SIZE, filtered.length)}
                </span>{" "}
                of <span className="font-medium">{filtered.length}</span> results
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  ← Prev
                </button>
                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let p;
                    if (totalPages <= 5) p = i + 1;
                    else if (page <= 3) p = i + 1;
                    else if (page >= totalPages - 2) p = totalPages - 4 + i;
                    else p = page - 2 + i;
                    return (
                      <button
                        key={p}
                        onClick={() => setPage(p)}
                        className={`w-8 h-8 text-sm rounded-lg font-medium transition-colors ${
                          p === page
                            ? "bg-indigo-600 text-white"
                            : "border border-gray-300 hover:bg-gray-50 text-gray-700"
                        }`}
                      >
                        {p}
                      </button>
                    );
                  })}
                </div>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Next →
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      <ResultDetailModal
        result={detailResult}
        onClose={() => setDetailResult(null)}
      />

      <ConfirmModal
        open={!!publishTarget}
        title="Publish Exam Results"
        message={`Are you sure you want to publish all results for "${publishTarget?.examName}"? Students will be able to view their scores immediately.`}
        loading={publishing}
        onConfirm={handlePublish}
        onCancel={() => setPublishTarget(null)}
      />
    </div>
  );
}
