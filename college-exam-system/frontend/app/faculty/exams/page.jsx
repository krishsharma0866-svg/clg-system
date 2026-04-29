"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { examsAPI, subjectsAPI, adminAPI } from "../../../utils/api";
import { getUserFromStorage } from "../../../utils/auth";

/* ── helpers ──────────────────────────────────────────────────── */
const BRANCHES = ["CSE", "ECE", "ME", "EE", "CIVIL", "IT", "MBA", "MCA"];
const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];
const SECTIONS = ["A", "B", "C", "D"];
const EXAM_TYPES = ["MID1", "MID2", "END_SEM", "QUIZ"];
const STATUSES = ["ALL", "SCHEDULED", "ONGOING", "COMPLETED", "CANCELLED"];

const defaultForm = {
  exam_name: "",
  subject_id: "",
  branch: "CSE",
  semester: 1,
  section: "A",
  exam_type: "MID1",
  exam_date: "",
  start_time: "",
  end_time: "",
  room_id: "",
  total_marks: 100,
  passing_marks: 40,
  duration_minutes: 60,
  negative_marking: 0.25,
};

const defaultPaper = { easy_count: 10, medium_count: 5, hard_count: 3 };

function statusBadgeClass(status) {
  const map = {
    SCHEDULED: "bg-yellow-100 text-yellow-800",
    ONGOING: "bg-blue-100  text-blue-800",
    COMPLETED: "bg-green-100 text-green-800",
    CANCELLED: "bg-red-100   text-red-800",
  };
  return map[status] || "bg-gray-100 text-gray-800";
}

/* ── modal wrapper ────────────────────────────────────────────── */
function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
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

export default function FacultyExams() {
  const [exams, setExams] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [notification, setNotification] = useState(null);

  /* filters */
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [filterSubject, setFilterSubject] = useState("ALL");

  /* modals */
  const [showCreate, setShowCreate] = useState(false);
  const [showGenerate, setShowGenerate] = useState(false);
  const [showCancel, setShowCancel] = useState(false);
  const [selectedExam, setSelectedExam] = useState(null);

  /* forms */
  const [formData, setFormData] = useState(defaultForm);
  const [paperForm, setPaperForm] = useState(defaultPaper);
  const [formErrors, setFormErrors] = useState({});

  /* ── load ──────────────────────────────────────────────────── */
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const user = getUserFromStorage();
      const params = user?.user_id ? { faculty_id: user.user_id } : {};

      const [exRes, subRes, roomsRes] = await Promise.all([
        examsAPI.getAll(params),
        subjectsAPI.getAll(params),
        adminAPI.getRooms(),
      ]);
      if (exRes.data?.status === "success") setExams(exRes.data.data || []);
      if (subRes.data?.status === "success")
        setSubjects(subRes.data.data || []);
      if (roomsRes.data?.status === "success")
        setRooms(roomsRes.data.data || []);
    } catch (err) {
      console.error(err);
      notify("Failed to load data", "error");
    } finally {
      setLoading(false);
    }
  };

  const notify = (message, type = "success") => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4500);
  };

  /* ── filter ──────────────────────────────────────────────── */
  const filtered = exams.filter((e) => {
    const statusOk = filterStatus === "ALL" || e.status === filterStatus;
    const subjectOk =
      filterSubject === "ALL" || String(e.subject_id) === String(filterSubject);
    return statusOk && subjectOk;
  });

  /* ── validation ──────────────────────────────────────────── */
  const validate = () => {
    const errs = {};
    if (!formData.exam_name.trim()) errs.exam_name = "Exam name is required";
    if (!formData.subject_id) errs.subject_id = "Subject is required";
    if (!formData.exam_date) errs.exam_date = "Exam date is required";
    if (!formData.start_time) errs.start_time = "Start time is required";
    if (!formData.end_time) errs.end_time = "End time is required";
    if (Number(formData.total_marks) <= 0) errs.total_marks = "Must be > 0";
    if (Number(formData.passing_marks) <= 0) errs.passing_marks = "Must be > 0";
    if (Number(formData.passing_marks) >= Number(formData.total_marks))
      errs.passing_marks = "Must be less than total marks";
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  /* ── create exam ─────────────────────────────────────────── */
  const handleCreate = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      const res = await examsAPI.create(formData);
      if (res.data?.status === "success") {
        notify("Exam created successfully!");
        setShowCreate(false);
        setFormData(defaultForm);
        setFormErrors({});
        loadData();
      } else {
        notify(res.data?.message || "Failed to create exam", "error");
      }
    } catch (err) {
      notify(err.response?.data?.message || "Server error", "error");
    } finally {
      setSubmitting(false);
    }
  };

  /* ── generate paper ──────────────────────────────────────── */
  const handleGeneratePaper = async (e) => {
    e.preventDefault();
    if (!selectedExam) return;
    setSubmitting(true);
    try {
      const res = await examsAPI.generatePaper({
        exam_id: selectedExam.exam_id,
        easy_count: Number(paperForm.easy_count),
        medium_count: Number(paperForm.medium_count),
        hard_count: Number(paperForm.hard_count),
      });
      if (res.data?.status === "success") {
        notify("Question paper generated successfully!");
        setShowGenerate(false);
        setPaperForm(defaultPaper);
        setSelectedExam(null);
      } else {
        notify(res.data?.message || "Failed to generate paper", "error");
      }
    } catch (err) {
      notify(err.response?.data?.message || "Server error", "error");
    } finally {
      setSubmitting(false);
    }
  };

  /* ── cancel exam ─────────────────────────────────────────── */
  const handleCancel = async () => {
    if (!selectedExam) return;
    setSubmitting(true);
    try {
      const res = await examsAPI.update(selectedExam.exam_id, {
        status: "CANCELLED",
      });
      if (res.data?.status === "success") {
        notify("Exam cancelled");
        setShowCancel(false);
        setSelectedExam(null);
        loadData();
      } else {
        notify(res.data?.message || "Failed to cancel exam", "error");
      }
    } catch (err) {
      notify(err.response?.data?.message || "Server error", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const fld = (name) => ({
    name,
    value: formData[name],
    onChange: (e) => {
      setFormData((p) => ({ ...p, [name]: e.target.value }));
      if (formErrors[name]) setFormErrors((p) => ({ ...p, [name]: "" }));
    },
    className: `w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500
      ${formErrors[name] ? "border-red-400" : "border-gray-300"}`,
  });

  /* ── loading ─────────────────────────────────────────────── */
  if (loading) {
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
      {/* notification */}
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
          <h1 className="text-2xl font-bold text-gray-900">My Exams</h1>
          <p className="text-gray-500 text-sm mt-0.5">
            {exams.length} total exams
          </p>
        </div>
        <button
          onClick={() => {
            setFormData(defaultForm);
            setFormErrors({});
            setShowCreate(true);
          }}
          className="bg-blue-600 text-white px-5 py-2.5 rounded-lg font-semibold hover:bg-blue-700 transition text-sm"
        >
          + Create Exam
        </button>
      </div>

      {/* filters */}
      <div className="bg-white rounded-xl shadow p-4 flex flex-wrap gap-4 items-center">
        <div>
          <label className="text-xs font-medium text-gray-500 block mb-1">
            Status
          </label>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s === "ALL" ? "All Statuses" : s}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs font-medium text-gray-500 block mb-1">
            Subject
          </label>
          <select
            value={filterSubject}
            onChange={(e) => setFilterSubject(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="ALL">All Subjects</option>
            {subjects.map((s) => (
              <option key={s.subject_id} value={s.subject_id}>
                {s.subject_name}
              </option>
            ))}
          </select>
        </div>
        <div className="ml-auto text-sm text-gray-500">
          Showing <strong>{filtered.length}</strong> exams
        </div>
      </div>

      {/* exam cards */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl shadow p-12 text-center">
          <span className="text-5xl">📝</span>
          <p className="text-gray-500 mt-4">
            No exams found matching your filters.
          </p>
          <button
            onClick={() => {
              setFormData(defaultForm);
              setFormErrors({});
              setShowCreate(true);
            }}
            className="mt-4 bg-blue-600 text-white px-5 py-2 rounded-lg text-sm hover:bg-blue-700"
          >
            Create Your First Exam
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filtered.map((exam) => (
            <div
              key={exam.exam_id}
              className="bg-white rounded-xl shadow p-5 border border-gray-100 hover:shadow-md transition"
            >
              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-gray-900 truncate">
                    {exam.exam_name}
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {exam.subject_name || "N/A"} &nbsp;·&nbsp;{" "}
                    {exam.exam_type || "—"}
                  </p>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-bold flex-shrink-0 ${statusBadgeClass(exam.status)}`}
                >
                  {exam.status}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-y-1.5 gap-x-4 text-sm text-gray-600 mb-4">
                <span>📅 {exam.exam_date || "—"}</span>
                <span>
                  ⏰ {exam.start_time || "—"} – {exam.end_time || "—"}
                </span>
                <span>⏱ {exam.duration_minutes || "—"} min</span>
                <span>📝 {exam.total_marks || "—"} marks</span>
                <span>
                  🎓 Sem {exam.semester} {exam.branch}
                </span>
                <span>👥 Sec {exam.section || "—"}</span>
                {exam.room_no && (
                  <span className="col-span-2">🏫 Room: {exam.room_no}</span>
                )}
              </div>

              <div className="flex flex-wrap gap-2 pt-3 border-t border-gray-100">
                <button
                  onClick={() => {
                    setSelectedExam(exam);
                    setShowGenerate(true);
                  }}
                  className="text-xs bg-blue-50 text-blue-700 px-3 py-1.5 rounded-lg hover:bg-blue-100 font-medium"
                >
                  📄 Generate Paper
                </button>
                <Link
                  href={`/faculty/results?exam_id=${exam.exam_id}`}
                  className="text-xs bg-green-50 text-green-700 px-3 py-1.5 rounded-lg hover:bg-green-100 font-medium"
                >
                  📊 Results
                </Link>
                <Link
                  href={`/faculty/questions?subject_id=${exam.subject_id}`}
                  className="text-xs bg-purple-50 text-purple-700 px-3 py-1.5 rounded-lg hover:bg-purple-100 font-medium"
                >
                  ❓ Questions
                </Link>
                {exam.status !== "CANCELLED" && exam.status !== "COMPLETED" && (
                  <button
                    onClick={() => {
                      setSelectedExam(exam);
                      setShowCancel(true);
                    }}
                    className="text-xs bg-red-50 text-red-700 px-3 py-1.5 rounded-lg hover:bg-red-100 font-medium ml-auto"
                  >
                    ✕ Cancel
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ═══ CREATE EXAM MODAL ══════════════════════════════════ */}
      {showCreate && (
        <Modal
          title="Create New Exam"
          onClose={() => {
            setShowCreate(false);
            setFormErrors({});
          }}
        >
          <form onSubmit={handleCreate} className="space-y-4">
            {/* row 1 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Exam Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Mid-Term 1 – DSA"
                  {...fld("exam_name")}
                />
                {formErrors.exam_name && (
                  <p className="text-red-500 text-xs mt-0.5">
                    {formErrors.exam_name}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Subject *
                </label>
                <select {...fld("subject_id")}>
                  <option value="">Select Subject</option>
                  {subjects.map((s) => (
                    <option key={s.subject_id} value={s.subject_id}>
                      {s.subject_name}
                    </option>
                  ))}
                </select>
                {formErrors.subject_id && (
                  <p className="text-red-500 text-xs mt-0.5">
                    {formErrors.subject_id}
                  </p>
                )}
              </div>
            </div>

            {/* row 2 */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Exam Type *
                </label>
                <select {...fld("exam_type")}>
                  {EXAM_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Branch *
                </label>
                <select {...fld("branch")}>
                  {BRANCHES.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Section
                </label>
                <select {...fld("section")}>
                  {SECTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* row 3 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Semester *
                </label>
                <select {...fld("semester")}>
                  {SEMESTERS.map((s) => (
                    <option key={s} value={s}>
                      Semester {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Room
                </label>
                <select {...fld("room_id")}>
                  <option value="">Select Room (optional)</option>
                  {rooms.map((r) => (
                    <option key={r.room_id} value={r.room_id}>
                      {r.room_no} ({r.capacity} seats)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* row 4 – dates & times */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Exam Date *
                </label>
                <input type="date" {...fld("exam_date")} />
                {formErrors.exam_date && (
                  <p className="text-red-500 text-xs mt-0.5">
                    {formErrors.exam_date}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Start Time *
                </label>
                <input type="time" {...fld("start_time")} />
                {formErrors.start_time && (
                  <p className="text-red-500 text-xs mt-0.5">
                    {formErrors.start_time}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  End Time *
                </label>
                <input type="time" {...fld("end_time")} />
                {formErrors.end_time && (
                  <p className="text-red-500 text-xs mt-0.5">
                    {formErrors.end_time}
                  </p>
                )}
              </div>
            </div>

            {/* row 5 – marks */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Total Marks *
                </label>
                <input type="number" min="1" {...fld("total_marks")} />
                {formErrors.total_marks && (
                  <p className="text-red-500 text-xs mt-0.5">
                    {formErrors.total_marks}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Passing Marks *
                </label>
                <input type="number" min="1" {...fld("passing_marks")} />
                {formErrors.passing_marks && (
                  <p className="text-red-500 text-xs mt-0.5">
                    {formErrors.passing_marks}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Duration (min)
                </label>
                <input type="number" min="1" {...fld("duration_minutes")} />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Negative Marking
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.25"
                  {...fld("negative_marking")}
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="px-5 py-2 rounded-lg border border-gray-300 text-sm hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-60"
              >
                {submitting ? "Creating…" : "Create Exam"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* ═══ GENERATE PAPER MODAL ═══════════════════════════════ */}
      {showGenerate && selectedExam && (
        <Modal
          title={`Generate Paper – ${selectedExam.exam_name}`}
          onClose={() => {
            setShowGenerate(false);
            setSelectedExam(null);
          }}
        >
          <form onSubmit={handleGeneratePaper} className="space-y-5">
            <p className="text-sm text-gray-500">
              Choose how many questions of each difficulty level to include in
              the auto-generated paper.
            </p>
            <div className="grid grid-cols-3 gap-4">
              {[
                { key: "easy_count", label: "Easy Questions", color: "green" },
                {
                  key: "medium_count",
                  label: "Medium Questions",
                  color: "yellow",
                },
                { key: "hard_count", label: "Hard Questions", color: "red" },
              ].map((item) => (
                <div
                  key={item.key}
                  className={`bg-${item.color}-50 p-4 rounded-xl border border-${item.color}-200`}
                >
                  <label className="block text-xs font-semibold text-gray-600 mb-2">
                    {item.label}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={paperForm[item.key]}
                    onChange={(e) =>
                      setPaperForm((p) => ({
                        ...p,
                        [item.key]: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-center font-bold text-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-400">
              Total questions:{" "}
              {Number(paperForm.easy_count) +
                Number(paperForm.medium_count) +
                Number(paperForm.hard_count)}
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowGenerate(false)}
                className="px-5 py-2 rounded-lg border border-gray-300 text-sm hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-60"
              >
                {submitting ? "Generating…" : "Generate Paper"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* ═══ CANCEL CONFIRM MODAL ═══════════════════════════════ */}
      {showCancel && selectedExam && (
        <Modal
          title="Cancel Exam"
          onClose={() => {
            setShowCancel(false);
            setSelectedExam(null);
          }}
        >
          <div className="space-y-4">
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex gap-3">
              <span className="text-2xl">⚠️</span>
              <div>
                <p className="font-semibold text-red-800">
                  Are you sure you want to cancel this exam?
                </p>
                <p className="text-sm text-red-600 mt-1">
                  <strong>{selectedExam.exam_name}</strong> scheduled on{" "}
                  {selectedExam.exam_date} will be marked as CANCELLED. This
                  action cannot be undone.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowCancel(false);
                  setSelectedExam(null);
                }}
                className="px-5 py-2 rounded-lg border border-gray-300 text-sm hover:bg-gray-50"
              >
                Keep Exam
              </button>
              <button
                onClick={handleCancel}
                disabled={submitting}
                className="px-5 py-2 rounded-lg bg-red-600 text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-60"
              >
                {submitting ? "Cancelling…" : "Yes, Cancel Exam"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
