"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { examsAPI } from "../../../utils/api";
import { getUserFromStorage, ROLES } from "../../../utils/auth";

// ─── helpers ────────────────────────────────────────────────────────────────

const fmt = (d) =>
  d
    ? new Date(d).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";

const fmtTime = (t) => {
  if (!t) return "—";
  const [h, m] = t.split(":");
  const hr = parseInt(h, 10);
  const ampm = hr >= 12 ? "PM" : "AM";
  return `${hr % 12 || 12}:${m} ${ampm}`;
};

const STATUS_TABS = ["ALL", "SCHEDULED", "ONGOING", "COMPLETED", "CANCELLED"];

const STATUS_STYLE = {
  SCHEDULED: "bg-blue-100 text-blue-800 border border-blue-200",
  ONGOING: "bg-green-100 text-green-800 border border-green-200",
  COMPLETED: "bg-gray-100 text-gray-700 border border-gray-200",
  CANCELLED: "bg-red-100 text-red-800 border border-red-200",
  DRAFT: "bg-yellow-100 text-yellow-800 border border-yellow-200",
};

const StatusBadge = ({ status }) => (
  <span
    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${STATUS_STYLE[status] || "bg-gray-100 text-gray-600"}`}
  >
    {status || "—"}
  </span>
);

// ─── Modal ───────────────────────────────────────────────────────────────────

const Modal = ({ open, onClose, title, children }) => {
  const overlayRef = useRef();
  useEffect(() => {
    const handler = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  if (!open) return null;
  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
      onClick={(e) => e.target === overlayRef.current && onClose()}
    >
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-800">{title}</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-2xl leading-none transition-colors"
          >
            ×
          </button>
        </div>
        <div className="overflow-y-auto flex-1 p-6">{children}</div>
      </div>
    </div>
  );
};

// ─── Detail Row ───────────────────────────────────────────────────────────────

const DetailRow = ({ label, value, wide }) => (
  <div className={`${wide ? "col-span-2" : ""}`}>
    <dt className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-0.5">
      {label}
    </dt>
    <dd className="text-sm text-gray-800 font-medium">{value || "—"}</dd>
  </div>
);

// ─── Confirm Dialog ───────────────────────────────────────────────────────────

const ConfirmDialog = ({ open, title, message, onConfirm, onCancel, loading }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-sm">
        <div className="text-center mb-4">
          <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-3 text-2xl">
            ⚠️
          </div>
          <h3 className="text-lg font-bold text-gray-800">{title}</h3>
          <p className="text-sm text-gray-500 mt-2">{message}</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 py-2.5 rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-50 text-sm font-medium transition-colors"
            disabled={loading}
          >
            Keep Exam
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className="flex-1 py-2.5 rounded-lg bg-red-600 text-white hover:bg-red-700 text-sm font-medium transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {loading && (
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            )}
            Cancel Exam
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function SchedulePage() {
  const router = useRouter();

  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [activeTab, setActiveTab] = useState("ALL");
  const [search, setSearch] = useState("");
  const [branchFilter, setBranchFilter] = useState("");
  const [semFilter, setSemFilter] = useState("");

  const [viewExam, setViewExam] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelLoading, setCancelLoading] = useState(false);

  const [page, setPage] = useState(1);
  const PER_PAGE = 15;

  // ── load ──────────────────────────────────────────────────────────────────

  const loadExams = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await examsAPI.getAll();
      if (res.data?.status === "success") {
        const raw = res.data.data;
        setExams(Array.isArray(raw) ? raw : raw?.exams || []);
      } else {
        setError("Failed to load exam schedule.");
      }
    } catch (err) {
      console.error(err);
      setError("Unable to connect to server. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const u = getUserFromStorage();
    if (!u || u.role !== ROLES.ADMIN) {
      router.push("/auth/login");
      return;
    }
    loadExams();
  }, [loadExams, router]);

  // ── derived data ─────────────────────────────────────────────────────────

  const filtered = exams.filter((ex) => {
    const matchTab =
      activeTab === "ALL" || ex.status === activeTab;
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      ex.exam_name?.toLowerCase().includes(q) ||
      ex.subject_name?.toLowerCase().includes(q) ||
      ex.room_number?.toLowerCase().includes(q);
    const matchBranch = !branchFilter || ex.branch === branchFilter;
    const matchSem =
      !semFilter || String(ex.semester) === semFilter;
    return matchTab && matchSearch && matchBranch && matchSem;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const paginated = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  // ── counts per status ─────────────────────────────────────────────────────

  const countByStatus = (s) =>
    s === "ALL" ? exams.length : exams.filter((e) => e.status === s).length;

  // ── cancel ────────────────────────────────────────────────────────────────

  const handleCancelConfirm = async () => {
    if (!cancelTarget) return;
    setCancelLoading(true);
    try {
      await examsAPI.delete(cancelTarget.exam_id);
      setSuccess(`Exam "${cancelTarget.exam_name}" has been cancelled.`);
      setExams((prev) =>
        prev.map((e) =>
          e.exam_id === cancelTarget.exam_id
            ? { ...e, status: "CANCELLED" }
            : e,
        ),
      );
      setCancelTarget(null);
      if (viewExam?.exam_id === cancelTarget.exam_id) {
        setViewExam((v) => ({ ...v, status: "CANCELLED" }));
      }
    } catch (err) {
      console.error(err);
      setError("Failed to cancel exam. Please try again.");
    } finally {
      setCancelLoading(false);
    }
  };

  // ── flash clear ───────────────────────────────────────────────────────────

  useEffect(() => {
    if (!success) return;
    const t = setTimeout(() => setSuccess(""), 4000);
    return () => clearTimeout(t);
  }, [success]);

  useEffect(() => {
    setPage(1);
  }, [activeTab, search, branchFilter, semFilter]);

  // ─────────────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-indigo-700 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <nav className="flex items-center gap-1.5 text-indigo-200 text-sm mb-1">
                <Link href="/admin/dashboard" className="hover:text-white transition-colors">
                  🏠 Admin
                </Link>
                <span>›</span>
                <span className="text-white font-medium">Exam Schedule</span>
              </nav>
              <h1 className="text-2xl font-bold flex items-center gap-2">
                📅 Exam Schedule
              </h1>
              <p className="text-indigo-200 text-sm mt-0.5">
                View and manage all scheduled examinations
              </p>
            </div>
            <button
              onClick={loadExams}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 border border-indigo-500 px-4 py-2 rounded-lg text-sm font-medium transition-colors self-start sm:self-auto"
            >
              🔄 Refresh
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Alerts */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4 flex items-center gap-3">
            <span className="text-xl shrink-0">⚠️</span>
            <span className="text-sm flex-1">{error}</span>
            <button onClick={() => setError("")} className="text-red-400 hover:text-red-600 text-lg leading-none">×</button>
          </div>
        )}
        {success && (
          <div className="bg-green-50 border border-green-200 text-green-700 rounded-lg p-4 flex items-center gap-3">
            <span className="text-xl shrink-0">✅</span>
            <span className="text-sm flex-1">{success}</span>
            <button onClick={() => setSuccess("")} className="text-green-400 hover:text-green-600 text-lg leading-none">×</button>
          </div>
        )}

        {/* Status Tabs */}
        <div className="flex flex-wrap gap-2">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                activeTab === tab
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "bg-white text-gray-600 hover:bg-indigo-50 hover:text-indigo-700 border border-gray-200"
              }`}
            >
              {tab === "ALL" ? "📋" : tab === "SCHEDULED" ? "📅" : tab === "ONGOING" ? "🔴" : tab === "COMPLETED" ? "✅" : "🚫"}
              {tab}
              <span
                className={`text-xs px-1.5 py-0.5 rounded-full font-semibold ${
                  activeTab === tab
                    ? "bg-white/20 text-white"
                    : "bg-gray-100 text-gray-500"
                }`}
              >
                {countByStatus(tab)}
              </span>
            </button>
          ))}
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">🔍</span>
              <input
                type="text"
                placeholder="Search exam name, subject…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-300 focus:border-indigo-400 outline-none"
              />
            </div>
            <select
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              className="py-2.5 px-3 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-300 focus:border-indigo-400 outline-none text-gray-700"
            >
              <option value="">All Branches</option>
              {["CSE", "ECE", "ME", "EE", "CE"].map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
            <select
              value={semFilter}
              onChange={(e) => setSemFilter(e.target.value)}
              className="py-2.5 px-3 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-300 focus:border-indigo-400 outline-none text-gray-700"
            >
              <option value="">All Semesters</option>
              {Array.from({ length: 8 }, (_, i) => i + 1).map((s) => (
                <option key={s} value={String(s)}>Semester {s}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="font-semibold text-gray-800">
              Exam Timetable
              <span className="ml-2 text-sm font-normal text-gray-400">
                ({filtered.length} exam{filtered.length !== 1 ? "s" : ""})
              </span>
            </h2>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 text-gray-400">
              <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mb-4" />
              <p className="text-sm">Loading schedule…</p>
            </div>
          ) : paginated.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-gray-400">
              <div className="text-5xl mb-4">📅</div>
              <p className="font-medium text-gray-500">No exams found</p>
              <p className="text-sm mt-1">
                {search || branchFilter || semFilter || activeTab !== "ALL"
                  ? "Try adjusting your filters"
                  : "No exams have been scheduled yet"}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    {[
                      "Exam Name",
                      "Subject",
                      "Branch",
                      "Sem",
                      "Date",
                      "Time",
                      "Duration",
                      "Room",
                      "Status",
                      "Actions",
                    ].map((h) => (
                      <th
                        key={h}
                        className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wide whitespace-nowrap"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {paginated.map((exam) => (
                    <tr
                      key={exam.exam_id}
                      className="hover:bg-indigo-50/30 transition-colors"
                    >
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-gray-800 truncate max-w-[180px]">
                          {exam.exam_name}
                        </p>
                        <p className="text-xs text-gray-400 mt-0.5">
                          ID: {exam.exam_id}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-gray-700 whitespace-nowrap">
                        {exam.subject_name || exam.subject_code || "—"}
                      </td>
                      <td className="px-4 py-3.5">
                        {exam.branch ? (
                          <span className="bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded text-xs font-semibold">
                            {exam.branch}
                          </span>
                        ) : (
                          <span className="text-gray-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-gray-700 text-center">
                        {exam.semester || "—"}
                      </td>
                      <td className="px-4 py-3.5 text-gray-700 whitespace-nowrap">
                        {fmt(exam.exam_date)}
                      </td>
                      <td className="px-4 py-3.5 text-gray-700 whitespace-nowrap">
                        {fmtTime(exam.start_time)}
                        {exam.end_time && (
                          <span className="text-gray-400"> – {fmtTime(exam.end_time)}</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-gray-700 whitespace-nowrap">
                        {exam.duration_minutes ? `${exam.duration_minutes} min` : "—"}
                      </td>
                      <td className="px-4 py-3.5 text-gray-700 whitespace-nowrap">
                        {exam.room_number || exam.room_id || "—"}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={exam.status} />
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setViewExam(exam)}
                            className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors"
                          >
                            👁 View
                          </button>
                          {exam.status !== "CANCELLED" &&
                            exam.status !== "COMPLETED" && (
                              <button
                                onClick={() => setCancelTarget(exam)}
                                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg transition-colors"
                              >
                                🚫 Cancel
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
            <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between">
              <p className="text-sm text-gray-400">
                Showing {(page - 1) * PER_PAGE + 1}–
                {Math.min(page * PER_PAGE, filtered.length)} of {filtered.length}
              </p>
              <div className="flex items-center gap-2">
                <button
                  disabled={page === 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="px-3 py-1.5 text-sm rounded-lg border border-gray-200 disabled:opacity-40 hover:bg-gray-50 transition-colors"
                >
                  ← Prev
                </button>
                <div className="flex gap-1">
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    const pg = Math.max(1, Math.min(totalPages - 4, page - 2)) + i;
                    return (
                      <button
                        key={pg}
                        onClick={() => setPage(pg)}
                        className={`w-9 h-9 text-sm rounded-lg border transition-colors ${
                          pg === page
                            ? "bg-indigo-600 text-white border-indigo-600 font-semibold"
                            : "border-gray-200 hover:bg-gray-50 text-gray-600"
                        }`}
                      >
                        {pg}
                      </button>
                    );
                  })}
                </div>
                <button
                  disabled={page === totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-3 py-1.5 text-sm rounded-lg border border-gray-200 disabled:opacity-40 hover:bg-gray-50 transition-colors"
                >
                  Next →
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* View Details Modal */}
      <Modal
        open={!!viewExam}
        onClose={() => setViewExam(null)}
        title="Exam Details"
      >
        {viewExam && (
          <div className="space-y-6">
            {/* Status banner */}
            <div
              className={`flex items-center gap-3 p-4 rounded-xl ${
                viewExam.status === "CANCELLED"
                  ? "bg-red-50 border border-red-200"
                  : viewExam.status === "COMPLETED"
                    ? "bg-gray-50 border border-gray-200"
                    : viewExam.status === "ONGOING"
                      ? "bg-green-50 border border-green-200"
                      : "bg-blue-50 border border-blue-200"
              }`}
            >
              <div className="text-2xl">
                {viewExam.status === "CANCELLED"
                  ? "🚫"
                  : viewExam.status === "COMPLETED"
                    ? "✅"
                    : viewExam.status === "ONGOING"
                      ? "🔴"
                      : "📅"}
              </div>
              <div>
                <p className="font-semibold text-gray-800">{viewExam.exam_name}</p>
                <StatusBadge status={viewExam.status} />
              </div>
            </div>

            {/* Detail grid */}
            <dl className="grid grid-cols-2 gap-x-6 gap-y-5">
              <DetailRow label="Exam ID" value={viewExam.exam_id} />
              <DetailRow label="Status" value={<StatusBadge status={viewExam.status} />} />
              <DetailRow label="Subject" value={viewExam.subject_name || viewExam.subject_code} />
              <DetailRow label="Subject Code" value={viewExam.subject_code} />
              <DetailRow label="Branch" value={viewExam.branch} />
              <DetailRow label="Semester" value={viewExam.semester ? `Semester ${viewExam.semester}` : "—"} />
              <DetailRow label="Exam Date" value={fmt(viewExam.exam_date)} />
              <DetailRow label="Start Time" value={fmtTime(viewExam.start_time)} />
              <DetailRow label="End Time" value={fmtTime(viewExam.end_time)} />
              <DetailRow label="Duration" value={viewExam.duration_minutes ? `${viewExam.duration_minutes} minutes` : "—"} />
              <DetailRow label="Room" value={viewExam.room_number || viewExam.room_id} />
              <DetailRow label="Total Marks" value={viewExam.total_marks} />
              <DetailRow label="Passing Marks" value={viewExam.passing_marks} />
              <DetailRow label="Created By" value={viewExam.created_by_name || viewExam.faculty_name} />
              <DetailRow label="Exam Type" value={viewExam.exam_type} />
              <DetailRow label="Batch Year" value={viewExam.batch_year} />
              {viewExam.instructions && (
                <div className="col-span-2">
                  <dt className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">
                    Instructions
                  </dt>
                  <dd className="text-sm text-gray-700 bg-gray-50 rounded-lg p-3 leading-relaxed">
                    {viewExam.instructions}
                  </dd>
                </div>
              )}
            </dl>

            {/* Actions */}
            <div className="flex gap-3 pt-2 border-t border-gray-100">
              <button
                onClick={() => setViewExam(null)}
                className="flex-1 py-2.5 rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-50 text-sm font-medium transition-colors"
              >
                Close
              </button>
              {viewExam.status !== "CANCELLED" &&
                viewExam.status !== "COMPLETED" && (
                  <button
                    onClick={() => {
                      setCancelTarget(viewExam);
                      setViewExam(null);
                    }}
                    className="flex-1 py-2.5 rounded-lg bg-red-600 text-white hover:bg-red-700 text-sm font-medium transition-colors flex items-center justify-center gap-2"
                  >
                    🚫 Cancel This Exam
                  </button>
                )}
            </div>
          </div>
        )}
      </Modal>

      {/* Cancel Confirm Dialog */}
      <ConfirmDialog
        open={!!cancelTarget}
        title="Cancel Exam?"
        message={`Are you sure you want to cancel "${cancelTarget?.exam_name}"? This action cannot be undone and all enrolled students will be notified.`}
        onConfirm={handleCancelConfirm}
        onCancel={() => setCancelTarget(null)}
        loading={cancelLoading}
      />
    </div>
  );
}
