"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { examsAPI, subjectsAPI, adminAPI } from "../../../utils/api";
import { requireRole, ROLES } from "../../../utils/auth";

// ─── Helpers ──────────────────────────────────────────────────────────────────
function Toast({ toasts, remove }) {
  return (
    <div className="fixed top-4 right-4 z-50 space-y-2 max-w-sm">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`flex items-start gap-3 px-4 py-3 rounded-lg shadow-lg text-white text-sm font-medium ${t.type === "success" ? "bg-green-600" : "bg-red-600"}`}
        >
          <span className="mt-0.5">{t.type === "success" ? "✓" : "✕"}</span>
          <span className="flex-1">{t.message}</span>
          <button
            onClick={() => remove(t.id)}
            className="opacity-70 hover:opacity-100 ml-1"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}

function Spinner() {
  return (
    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin inline-block" />
  );
}

function Modal({ title, onClose, children, wide }) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4">
      <div
        className={`bg-white rounded-xl shadow-2xl w-full ${wide ? "max-w-3xl" : "max-w-lg"} max-h-[90vh] flex flex-col`}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-800">{title}</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-xl leading-none"
          >
            ✕
          </button>
        </div>
        <div className="overflow-y-auto flex-1 px-6 py-4">{children}</div>
      </div>
    </div>
  );
}

function Field({ label, error, children, span }) {
  return (
    <div className={span ? "sm:col-span-2" : ""}>
      <label className="block text-xs font-medium text-gray-600 mb-1">
        {label}
      </label>
      {children}
      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </div>
  );
}

const inputCls =
  "w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent";
const selectCls = inputCls;

const BRANCHES = ["CSE", "ECE", "ME", "EE", "CE"];
const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];
const SECTIONS = ["A", "B", "C", "ALL"];
const EXAM_TYPES = ["MID1", "MID2", "END_SEM", "QUIZ", "PRACTICAL"];
const STATUS_OPTIONS = [
  "DRAFT",
  "SCHEDULED",
  "ONGOING",
  "COMPLETED",
  "CANCELLED",
];

const emptyForm = {
  exam_name: "",
  subject_id: "",
  branch: "",
  semester: "",
  section: "ALL",
  exam_type: "MID1",
  exam_date: "",
  start_time: "",
  end_time: "",
  room_id: "",
  total_marks: "100",
  passing_marks: "40",
  duration_minutes: "180",
  negative_marking: "0",
};

function StatusBadge({ status }) {
  const map = {
    SCHEDULED: "bg-blue-100 text-blue-700",
    ONGOING: "bg-yellow-100 text-yellow-700",
    COMPLETED: "bg-green-100 text-green-700",
    CANCELLED: "bg-red-100 text-red-700",
    DRAFT: "bg-gray-100 text-gray-600",
  };
  return (
    <span
      className={`px-2 py-0.5 rounded-full text-xs font-semibold ${map[status] || "bg-gray-100 text-gray-600"}`}
    >
      {status}
    </span>
  );
}

export default function ExamsPage() {
  const router = useRouter();

  const [exams, setExams] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toasts, setToasts] = useState([]);

  // filters
  const [filterStatus, setFilterStatus] = useState("");
  const [filterBranch, setFilterBranch] = useState("");
  const [filterSem, setFilterSem] = useState("");
  const [filterType, setFilterType] = useState("");
  const [search, setSearch] = useState("");

  // pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const PER_PAGE = 12;

  // modals
  const [showAdd, setShowAdd] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showCancel, setShowCancel] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [selected, setSelected] = useState(null);

  // form
  const [form, setFormState] = useState(emptyForm);
  const [errors, setErrors] = useState({});

  const addToast = (message, type = "success") => {
    const id = Date.now();
    setToasts((p) => [...p, { id, message, type }]);
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), 4000);
  };

  useEffect(() => {
    requireRole([ROLES.ADMIN], router);
    loadMeta();
    loadExams();
  }, [page, filterStatus, filterBranch, filterSem, filterType]);

  const loadMeta = async () => {
    try {
      const [sRes, rRes] = await Promise.allSettled([
        subjectsAPI.getAll({ limit: 300 }),
        adminAPI.getRooms(),
      ]);
      if (
        sRes.status === "fulfilled" &&
        sRes.value.data?.status === "success"
      ) {
        const data = sRes.value.data.data;
        setSubjects(Array.isArray(data) ? data : data.subjects || []);
      }
      if (
        rRes.status === "fulfilled" &&
        rRes.value.data?.status === "success"
      ) {
        setRooms(rRes.value.data.data || []);
      }
    } catch {
      /* silent */
    }
  };

  const loadExams = async () => {
    setLoading(true);
    try {
      const params = { page, limit: PER_PAGE };
      if (search) params.search = search;
      if (filterStatus) params.status = filterStatus;
      if (filterBranch) params.branch = filterBranch;
      if (filterSem) params.semester = filterSem;
      if (filterType) params.exam_type = filterType;
      const res = await examsAPI.getAll(params);
      if (res.data?.status === "success") {
        const data = res.data.data;
        setExams(Array.isArray(data) ? data : data.exams || []);
        setTotalPages(
          res.data.pagination?.total_pages ||
            Math.ceil((res.data.total || 0) / PER_PAGE) ||
            1,
        );
      }
    } catch {
      addToast("Failed to load exams", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    loadExams();
  };

  const validate = () => {
    const e = {};
    if (!form.exam_name.trim()) e.exam_name = "Exam name is required";
    if (!form.subject_id) e.subject_id = "Subject is required";
    if (!form.branch) e.branch = "Branch is required";
    if (!form.semester) e.semester = "Semester is required";
    if (!form.exam_date) e.exam_date = "Date is required";
    if (!form.start_time) e.start_time = "Start time is required";
    if (!form.end_time) e.end_time = "End time is required";
    if (!form.total_marks) e.total_marks = "Total marks required";
    else if (Number(form.total_marks) < 1) e.total_marks = "Must be > 0";
    if (!form.passing_marks) e.passing_marks = "Passing marks required";
    else if (Number(form.passing_marks) >= Number(form.total_marks))
      e.passing_marks = "Must be less than total marks";
    if (!form.duration_minutes) e.duration_minutes = "Duration required";
    return e;
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        semester: Number(form.semester),
        total_marks: Number(form.total_marks),
        passing_marks: Number(form.passing_marks),
        duration_minutes: Number(form.duration_minutes),
        negative_marking: Number(form.negative_marking || 0),
      };
      const res = await examsAPI.create(payload);
      if (res.data?.status === "success") {
        addToast("Exam scheduled successfully");
        setShowAdd(false);
        setFormState(emptyForm);
        setErrors({});
        loadExams();
      } else {
        addToast(res.data?.message || "Failed to schedule exam", "error");
      }
    } catch (err) {
      addToast(
        err.response?.data?.message || "Failed to schedule exam",
        "error",
      );
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (ex) => {
    setSelected(ex);
    setFormState({
      exam_name: ex.exam_name || "",
      subject_id: String(ex.subject_id || ""),
      branch: ex.branch || "",
      semester: String(ex.semester || ""),
      section: ex.section || "ALL",
      exam_type: ex.exam_type || "MID1",
      exam_date: ex.exam_date ? ex.exam_date.slice(0, 10) : "",
      start_time: ex.start_time || "",
      end_time: ex.end_time || "",
      room_id: String(ex.room_id || ""),
      total_marks: String(ex.total_marks || "100"),
      passing_marks: String(ex.passing_marks || "40"),
      duration_minutes: String(ex.duration_minutes || "180"),
      negative_marking: String(ex.negative_marking || "0"),
    });
    setErrors({});
    setShowEdit(true);
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        semester: Number(form.semester),
        total_marks: Number(form.total_marks),
        passing_marks: Number(form.passing_marks),
        duration_minutes: Number(form.duration_minutes),
        negative_marking: Number(form.negative_marking || 0),
      };
      const res = await examsAPI.update(
        selected.exam_id || selected.id,
        payload,
      );
      if (res.data?.status === "success") {
        addToast("Exam updated");
        setShowEdit(false);
        setFormState(emptyForm);
        setErrors({});
        loadExams();
      } else {
        addToast(res.data?.message || "Update failed", "error");
      }
    } catch (err) {
      addToast(err.response?.data?.message || "Update failed", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async () => {
    setSaving(true);
    try {
      const res = await examsAPI.update(selected.exam_id || selected.id, {
        status: "CANCELLED",
      });
      if (res.data?.status === "success") {
        addToast("Exam cancelled");
        setShowCancel(false);
        loadExams();
      } else {
        addToast(res.data?.message || "Cancel failed", "error");
      }
    } catch (err) {
      addToast(err.response?.data?.message || "Cancel failed", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setSaving(true);
    try {
      const res = await examsAPI.delete(selected.exam_id || selected.id);
      if (res.data?.status === "success") {
        addToast("Exam deleted");
        setShowDelete(false);
        loadExams();
      } else {
        addToast(res.data?.message || "Delete failed", "error");
      }
    } catch (err) {
      addToast(err.response?.data?.message || "Delete failed", "error");
    } finally {
      setSaving(false);
    }
  };

  const setField = (k, v) => {
    setFormState((p) => ({ ...p, [k]: v }));
    setErrors((p) => ({ ...p, [k]: "" }));
  };

  // ─── Exam form ────────────────────────────────────────────────────────────
  const ExamForm = useMemo(() => ({ isEdit, onSubmit }) => (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Exam Name *" error={errors.exam_name} span>
          <input
            className={inputCls}
            value={form.exam_name}
            onChange={(e) => setField("exam_name", e.target.value)}
            placeholder="e.g. Mid Semester 1 – Data Structures"
            autoFocus
          />
        </Field>
        <Field label="Subject *" error={errors.subject_id}>
          <select
            className={selectCls}
            value={form.subject_id}
            onChange={(e) => setField("subject_id", e.target.value)}
          >
            <option value="">Select Subject</option>
            {subjects.map((s) => (
              <option key={s.subject_id || s.id} value={s.subject_id || s.id}>
                {s.subject_code} — {s.subject_name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Exam Type *" error={errors.exam_type}>
          <select
            className={selectCls}
            value={form.exam_type}
            onChange={(e) => setField("exam_type", e.target.value)}
          >
            {EXAM_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Branch *" error={errors.branch}>
          <select
            className={selectCls}
            value={form.branch}
            onChange={(e) => setField("branch", e.target.value)}
          >
            <option value="">Select Branch</option>
            {BRANCHES.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Semester *" error={errors.semester}>
          <select
            className={selectCls}
            value={form.semester}
            onChange={(e) => setField("semester", e.target.value)}
          >
            <option value="">Select Semester</option>
            {SEMESTERS.map((s) => (
              <option key={s} value={s}>
                Semester {s}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Section">
          <select
            className={selectCls}
            value={form.section}
            onChange={(e) => setField("section", e.target.value)}
          >
            {SECTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Exam Date *" error={errors.exam_date}>
          <input
            className={inputCls}
            type="date"
            value={form.exam_date}
            onChange={(e) => setField("exam_date", e.target.value)}
          />
        </Field>
        <Field label="Room">
          <select
            className={selectCls}
            value={form.room_id}
            onChange={(e) => setField("room_id", e.target.value)}
          >
            <option value="">No room assigned</option>
            {rooms.map((r) => (
              <option key={r.room_id || r.id} value={r.room_id || r.id}>
                {r.room_number} — {r.block} (Cap: {r.capacity})
              </option>
            ))}
          </select>
        </Field>
        <Field label="Start Time *" error={errors.start_time}>
          <input
            className={inputCls}
            type="time"
            value={form.start_time}
            onChange={(e) => setField("start_time", e.target.value)}
          />
        </Field>
        <Field label="End Time *" error={errors.end_time}>
          <input
            className={inputCls}
            type="time"
            value={form.end_time}
            onChange={(e) => setField("end_time", e.target.value)}
          />
        </Field>
        <Field label="Duration (minutes) *" error={errors.duration_minutes}>
          <input
            className={inputCls}
            type="number"
            min="30"
            max="360"
            value={form.duration_minutes}
            onChange={(e) => setField("duration_minutes", e.target.value)}
            placeholder="180"
          />
        </Field>
        <Field label="Total Marks *" error={errors.total_marks}>
          <input
            className={inputCls}
            type="number"
            min="1"
            value={form.total_marks}
            onChange={(e) => setField("total_marks", e.target.value)}
            placeholder="100"
          />
        </Field>
        <Field label="Passing Marks *" error={errors.passing_marks}>
          <input
            className={inputCls}
            type="number"
            min="0"
            value={form.passing_marks}
            onChange={(e) => setField("passing_marks", e.target.value)}
            placeholder="40"
          />
        </Field>
        <Field label="Negative Marking (per wrong answer)">
          <input
            className={inputCls}
            type="number"
            min="0"
            step="0.25"
            value={form.negative_marking}
            onChange={(e) => setField("negative_marking", e.target.value)}
            placeholder="0"
          />
        </Field>
      </div>
      <div className="flex justify-end gap-3 pt-2 border-t border-gray-100">
        <button
          type="button"
          onClick={() => {
            isEdit ? setShowEdit(false) : setShowAdd(false);
            setErrors({});
          }}
          className="px-4 py-2 text-sm text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-60 flex items-center gap-2"
        >
          {saving && <Spinner />} {isEdit ? "Save Changes" : "Schedule Exam"}
        </button>
      </div>
    </form>
  ), [form, errors, saving, subjects, rooms]);

  return (
    <div className="min-h-screen bg-gray-50">
      <Toast
        toasts={toasts}
        remove={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
      />

      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              Exam Management
            </h1>
            <p className="text-sm text-gray-500 mt-0.5">
              Schedule, update and manage all examinations
            </p>
          </div>
          <button
            onClick={() => {
              setFormState(emptyForm);
              setErrors({});
              setShowAdd(true);
            }}
            className="flex items-center gap-1 px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            + Schedule Exam
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-4">
        {/* Filters */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
          <form
            onSubmit={handleSearch}
            className="flex flex-wrap gap-3 items-end"
          >
            <div className="flex-1 min-w-[160px]">
              <label className="block text-xs font-medium text-gray-500 mb-1">
                Search
              </label>
              <input
                className={inputCls}
                placeholder="Exam name…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="w-36">
              <label className="block text-xs font-medium text-gray-500 mb-1">
                Status
              </label>
              <select
                className={selectCls}
                value={filterStatus}
                onChange={(e) => {
                  setFilterStatus(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All Status</option>
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="w-32">
              <label className="block text-xs font-medium text-gray-500 mb-1">
                Branch
              </label>
              <select
                className={selectCls}
                value={filterBranch}
                onChange={(e) => {
                  setFilterBranch(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All</option>
                {BRANCHES.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
            <div className="w-32">
              <label className="block text-xs font-medium text-gray-500 mb-1">
                Semester
              </label>
              <select
                className={selectCls}
                value={filterSem}
                onChange={(e) => {
                  setFilterSem(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All</option>
                {SEMESTERS.map((s) => (
                  <option key={s} value={s}>
                    Sem {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="w-32">
              <label className="block text-xs font-medium text-gray-500 mb-1">
                Type
              </label>
              <select
                className={selectCls}
                value={filterType}
                onChange={(e) => {
                  setFilterType(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All Types</option>
                {EXAM_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700"
            >
              Search
            </button>
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setFilterStatus("");
                setFilterBranch("");
                setFilterSem("");
                setFilterType("");
                setPage(1);
                setTimeout(loadExams, 100);
              }}
              className="px-4 py-2 bg-gray-100 text-gray-600 text-sm rounded-lg hover:bg-gray-200"
            >
              Clear
            </button>
          </form>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-100">
            <p className="text-sm text-gray-500">
              {loading ? "Loading…" : `${exams.length} exam(s) on this page`}
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  <th className="px-4 py-3 text-left">Exam Name</th>
                  <th className="px-4 py-3 text-left">Subject</th>
                  <th className="px-4 py-3 text-left">Branch/Sem</th>
                  <th className="px-4 py-3 text-left">Date</th>
                  <th className="px-4 py-3 text-left">Time</th>
                  <th className="px-4 py-3 text-left">Room</th>
                  <th className="px-4 py-3 text-left">Marks</th>
                  <th className="px-4 py-3 text-left">Type</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-left">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {loading ? (
                  <tr>
                    <td colSpan={10} className="py-16 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                        <p className="text-gray-400 text-sm">Loading exams…</p>
                      </div>
                    </td>
                  </tr>
                ) : exams.length === 0 ? (
                  <tr>
                    <td
                      colSpan={10}
                      className="py-16 text-center text-gray-400"
                    >
                      <div className="text-4xl mb-2">📝</div>
                      <p className="text-sm">No exams found</p>
                    </td>
                  </tr>
                ) : (
                  exams.map((ex) => (
                    <tr
                      key={ex.exam_id || ex.id}
                      className="hover:bg-gray-50 transition-colors"
                    >
                      <td className="px-4 py-3 font-medium text-gray-800 max-w-[150px] truncate">
                        {ex.exam_name}
                      </td>
                      <td className="px-4 py-3 text-gray-500 max-w-[120px] truncate">
                        {ex.subject_code || ex.subject_name || "—"}
                      </td>
                      <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                        <span className="px-1.5 py-0.5 bg-blue-50 text-blue-700 rounded text-xs font-medium">
                          {ex.branch}
                        </span>
                        <span className="ml-1 text-gray-500 text-xs">
                          S{ex.semester}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-600 whitespace-nowrap text-xs">
                        {ex.exam_date
                          ? new Date(ex.exam_date).toLocaleDateString("en-IN", {
                              day: "2-digit",
                              month: "short",
                              year: "2-digit",
                            })
                          : "—"}
                      </td>
                      <td className="px-4 py-3 text-gray-500 whitespace-nowrap text-xs">
                        {ex.start_time ? ex.start_time.slice(0, 5) : "—"} –{" "}
                        {ex.end_time ? ex.end_time.slice(0, 5) : "—"}
                      </td>
                      <td className="px-4 py-3 text-gray-500 text-xs">
                        {ex.room_number || "—"}
                      </td>
                      <td className="px-4 py-3 text-gray-600 text-xs whitespace-nowrap">
                        {ex.total_marks}/{ex.passing_marks}
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 bg-purple-50 text-purple-700 rounded text-xs font-semibold">
                          {ex.exam_type}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={ex.status} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => openEdit(ex)}
                            className="p-1.5 rounded text-blue-600 hover:bg-blue-50"
                            title="Edit"
                          >
                            ✏️
                          </button>
                          {ex.status !== "CANCELLED" &&
                            ex.status !== "COMPLETED" && (
                              <button
                                onClick={() => {
                                  setSelected(ex);
                                  setShowCancel(true);
                                }}
                                className="p-1.5 rounded text-orange-600 hover:bg-orange-50"
                                title="Cancel"
                              >
                                🚫
                              </button>
                            )}
                          <button
                            onClick={() => {
                              setSelected(ex);
                              setShowDelete(true);
                            }}
                            className="p-1.5 rounded text-red-600 hover:bg-red-50"
                            title="Delete"
                          >
                            🗑️
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="px-5 py-3 border-t border-gray-100 flex items-center justify-between">
              <p className="text-xs text-gray-500">
                Page {page} of {totalPages}
              </p>
              <div className="flex gap-1">
                <button
                  disabled={page === 1}
                  onClick={() => setPage(1)}
                  className="px-2 py-1 text-xs rounded border border-gray-200 disabled:opacity-40 hover:bg-gray-50"
                >
                  «
                </button>
                <button
                  disabled={page === 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="px-3 py-1 text-xs rounded border border-gray-200 disabled:opacity-40 hover:bg-gray-50"
                >
                  ‹ Prev
                </button>
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  const pg =
                    Math.max(1, Math.min(totalPages - 4, page - 2)) + i;
                  return (
                    <button
                      key={pg}
                      onClick={() => setPage(pg)}
                      className={`px-3 py-1 text-xs rounded border ${pg === page ? "bg-blue-600 text-white border-blue-600" : "border-gray-200 hover:bg-gray-50"}`}
                    >
                      {pg}
                    </button>
                  );
                })}
                <button
                  disabled={page === totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-3 py-1 text-xs rounded border border-gray-200 disabled:opacity-40 hover:bg-gray-50"
                >
                  Next ›
                </button>
                <button
                  disabled={page === totalPages}
                  onClick={() => setPage(totalPages)}
                  className="px-2 py-1 text-xs rounded border border-gray-200 disabled:opacity-40 hover:bg-gray-50"
                >
                  »
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add Modal */}
      {showAdd && (
        <Modal
          title="Schedule New Exam"
          onClose={() => {
            setShowAdd(false);
            setErrors({});
          }}
          wide
        >
          <ExamForm isEdit={false} onSubmit={handleAdd} />
        </Modal>
      )}

      {/* Edit Modal */}
      {showEdit && (
        <Modal
          title={`Edit Exam — ${selected?.exam_name}`}
          onClose={() => {
            setShowEdit(false);
            setErrors({});
          }}
          wide
        >
          <ExamForm isEdit={true} onSubmit={handleEdit} />
        </Modal>
      )}

      {/* Cancel Modal */}
      {showCancel && (
        <Modal title="Cancel Exam" onClose={() => setShowCancel(false)}>
          <div className="text-center py-4">
            <div className="text-5xl mb-3">🚫</div>
            <p className="text-gray-700 font-medium">Cancel exam</p>
            <p className="text-blue-600 font-bold text-lg mt-1">
              {selected?.exam_name}
            </p>
            <p className="text-gray-500 text-sm mt-2">
              Students will be notified. This cannot be undone.
            </p>
            <div className="flex gap-3 justify-center mt-6">
              <button
                onClick={() => setShowCancel(false)}
                className="px-5 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm"
              >
                Back
              </button>
              <button
                onClick={handleCancel}
                disabled={saving}
                className="px-5 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 text-sm flex items-center gap-2 disabled:opacity-60"
              >
                {saving && <Spinner />} Cancel Exam
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Delete Modal */}
      {showDelete && (
        <Modal title="Delete Exam" onClose={() => setShowDelete(false)}>
          <div className="text-center py-4">
            <div className="text-5xl mb-3">⚠️</div>
            <p className="text-gray-700 font-medium">Permanently delete exam</p>
            <p className="text-blue-600 font-bold text-lg mt-1">
              {selected?.exam_name}
            </p>
            <p className="text-red-500 text-sm mt-2">
              This will delete all associated questions and results.
            </p>
            <div className="flex gap-3 justify-center mt-6">
              <button
                onClick={() => setShowDelete(false)}
                className="px-5 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={saving}
                className="px-5 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm flex items-center gap-2 disabled:opacity-60"
              >
                {saving && <Spinner />} Delete
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
