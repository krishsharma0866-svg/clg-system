"use client";

import { useEffect, useState, useRef, useMemo } from "react";
import { useRouter } from "next/navigation";
import { studentsAPI } from "../../../utils/api";
import { requireRole, ROLES } from "../../../utils/auth";

// ─── Toast ────────────────────────────────────────────────────────────────────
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

// ─── Spinner ──────────────────────────────────────────────────────────────────
function Spinner() {
  return (
    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin inline-block" />
  );
}

// ─── Modal wrapper ────────────────────────────────────────────────────────────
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

const BRANCHES = ["CSE", "ECE", "ME", "EE", "CE"];
const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];
const SECTIONS = ["A", "B", "C"];

const emptyForm = {
  full_name: "",
  email: "",
  phone: "",
  branch: "",
  semester: "",
  batch_year: "",
  section: "",
  dob: "",
  guardian_name: "",
  guardian_phone: "",
  password: "",
  enrollment_no: "",
};

// ─── Field component ──────────────────────────────────────────────────────────
function Field({ label, error, children }) {
  return (
    <div>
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

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function StudentsPage() {
  const router = useRouter();
  const fileRef = useRef(null);

  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toasts, setToasts] = useState([]);

  // filters
  const [search, setSearch] = useState("");
  const [filterBranch, setFilterBranch] = useState("");
  const [filterSem, setFilterSem] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  // pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const PER_PAGE = 15;

  // modals
  const [showAdd, setShowAdd] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);

  // form
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});

  const addToast = (message, type = "success") => {
    const id = Date.now();
    setToasts((p) => [...p, { id, message, type }]);
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), 4000);
  };

  useEffect(() => {
    requireRole([ROLES.ADMIN], router);
    loadStudents();
  }, [page, filterBranch, filterSem, filterStatus]);

  const loadStudents = async () => {
    setLoading(true);
    try {
      const params = { page, limit: PER_PAGE };
      if (search) params.search = search;
      if (filterBranch) params.branch = filterBranch;
      if (filterSem) params.semester = filterSem;
      if (filterStatus) params.status = filterStatus;
      const res = await studentsAPI.getAll(params);
      if (res.data?.status === "success") {
        const data = res.data.data;
        setStudents(Array.isArray(data) ? data : data.students || []);
        setTotalPages(
          res.data.pagination?.total_pages ||
            Math.ceil((res.data.total || 0) / PER_PAGE) ||
            1,
        );
      }
    } catch (e) {
      addToast("Failed to load students", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    loadStudents();
  };

  // ─── Validation ──────────────────────────────────────────────────────────
  const validate = (isEdit = false) => {
    const e = {};
    if (!form.full_name.trim()) e.full_name = "Name is required";
    if (!form.email.trim()) e.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      e.email = "Invalid email";
    if (!form.branch) e.branch = "Branch is required";
    if (!form.semester) e.semester = "Semester is required";
    if (!form.batch_year) e.batch_year = "Batch year is required";
    if (!isEdit && !form.password) e.password = "Password is required";
    if (!isEdit && form.password && form.password.length < 6)
      e.password = "Min 6 characters";
    if (form.phone && !/^\d{10}$/.test(form.phone))
      e.phone = "Enter valid 10-digit phone";
    return e;
  };

  // ─── Add student ──────────────────────────────────────────────────────────
  const handleAdd = async (e) => {
    e.preventDefault();
    const errs = validate(false);
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    setSaving(true);
    try {
      const res = await studentsAPI.create({
        ...form,
        semester: Number(form.semester),
      });
      if (res.data?.status === "success") {
        addToast("Student added successfully");
        setShowAdd(false);
        setForm(emptyForm);
        setErrors({});
        loadStudents();
      } else {
        addToast(res.data?.message || "Failed to add student", "error");
      }
    } catch (e) {
      addToast(e.response?.data?.message || "Failed to add student", "error");
    } finally {
      setSaving(false);
    }
  };

  // ─── Edit student ─────────────────────────────────────────────────────────
  const openEdit = (s) => {
    setSelectedStudent(s);
    setForm({
      full_name: s.full_name || "",
      email: s.email || "",
      phone: s.phone || "",
      branch: s.branch || "",
      semester: String(s.semester || ""),
      batch_year: String(s.batch_year || ""),
      section: s.section || "",
      dob: s.dob || "",
      guardian_name: s.guardian_name || "",
      guardian_phone: s.guardian_phone || "",
      password: "",
      enrollment_no: s.enrollment_no || "",
    });
    setErrors({});
    setShowEdit(true);
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    const errs = validate(true);
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    setSaving(true);
    try {
      const payload = { ...form, semester: Number(form.semester) };
      if (!payload.password) delete payload.password;
      const res = await studentsAPI.update(
        selectedStudent.student_id || selectedStudent.id,
        payload,
      );
      if (res.data?.status === "success") {
        addToast("Student updated successfully");
        setShowEdit(false);
        setForm(emptyForm);
        setErrors({});
        loadStudents();
      } else {
        addToast(res.data?.message || "Failed to update", "error");
      }
    } catch (e) {
      addToast(
        e.response?.data?.message || "Failed to update student",
        "error",
      );
    } finally {
      setSaving(false);
    }
  };

  // ─── Toggle status ────────────────────────────────────────────────────────
  const toggleStatus = async (s) => {
    const newStatus = s.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    try {
      const res = await studentsAPI.update(s.student_id || s.id, {
        status: newStatus,
      });
      if (res.data?.status === "success") {
        addToast(
          `Student ${newStatus === "ACTIVE" ? "activated" : "deactivated"}`,
        );
        loadStudents();
      } else {
        addToast("Status update failed", "error");
      }
    } catch {
      addToast("Status update failed", "error");
    }
  };

  // ─── Delete student ───────────────────────────────────────────────────────
  const handleDelete = async () => {
    setSaving(true);
    try {
      const res = await studentsAPI.delete(
        selectedStudent.student_id || selectedStudent.id,
      );
      if (res.data?.status === "success") {
        addToast("Student deleted");
        setShowDelete(false);
        loadStudents();
      } else {
        addToast(res.data?.message || "Delete failed", "error");
      }
    } catch (e) {
      addToast(e.response?.data?.message || "Delete failed", "error");
    } finally {
      setSaving(false);
    }
  };

  // ─── Bulk upload ──────────────────────────────────────────────────────────
  const handleBulkUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    try {
      const res = await studentsAPI.bulkUpload(fd);
      if (res.data?.status === "success") {
        addToast(`Bulk upload: ${res.data.data?.inserted || 0} students added`);
        loadStudents();
      } else {
        addToast(res.data?.message || "Bulk upload failed", "error");
      }
    } catch (e) {
      addToast(e.response?.data?.message || "Bulk upload failed", "error");
    }
    e.target.value = "";
  };

  const setField = (k, v) => {
    setForm((p) => ({ ...p, [k]: v }));
    setErrors((p) => ({ ...p, [k]: "" }));
  };

  // ─── Student form fields (shared add/edit) ────────────────────────────────
  const StudentForm = useMemo(() => ({ isEdit, onSubmit }) => (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Full Name *" error={errors.full_name}>
          <input
            className={inputCls}
            value={form.full_name}
            onChange={(e) => setField("full_name", e.target.value)}
            placeholder="John Doe"
            autoFocus
          />
        </Field>
        <Field label="Email *" error={errors.email}>
          <input
            className={inputCls}
            type="email"
            value={form.email}
            onChange={(e) => setField("email", e.target.value)}
            placeholder="john@college.edu"
          />
        </Field>
        <Field label="Phone" error={errors.phone}>
          <input
            className={inputCls}
            value={form.phone}
            onChange={(e) => setField("phone", e.target.value)}
            placeholder="10-digit number"
          />
        </Field>
        <Field label="Enrollment No">
          <input
            className={inputCls}
            value={form.enrollment_no}
            onChange={(e) => setField("enrollment_no", e.target.value)}
            placeholder="Auto-generated if blank"
          />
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
            <option value="">Select Section</option>
            {SECTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Batch Year *" error={errors.batch_year}>
          <input
            className={inputCls}
            type="number"
            min="2015"
            max="2035"
            value={form.batch_year}
            onChange={(e) => setField("batch_year", e.target.value)}
            placeholder="e.g. 2022"
          />
        </Field>
        <Field label="Date of Birth">
          <input
            className={inputCls}
            type="date"
            value={form.dob}
            onChange={(e) => setField("dob", e.target.value)}
          />
        </Field>
        <Field
          label={isEdit ? "Password (leave blank to keep)" : "Password *"}
          error={errors.password}
        >
          <input
            className={inputCls}
            type="password"
            value={form.password}
            onChange={(e) => setField("password", e.target.value)}
            placeholder={
              isEdit ? "Leave blank to keep current" : "Min 6 characters"
            }
          />
        </Field>
        <Field label="Guardian Name">
          <input
            className={inputCls}
            value={form.guardian_name}
            onChange={(e) => setField("guardian_name", e.target.value)}
            placeholder="Parent/Guardian name"
          />
        </Field>
        <Field label="Guardian Phone">
          <input
            className={inputCls}
            value={form.guardian_phone}
            onChange={(e) => setField("guardian_phone", e.target.value)}
            placeholder="10-digit number"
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
          {saving && <Spinner />} {isEdit ? "Save Changes" : "Add Student"}
        </button>
      </div>
    </form>
  ), [form, errors, saving]);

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
              Student Management
            </h1>
            <p className="text-sm text-gray-500 mt-0.5">
              Manage student records, enrollment and status
            </p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <input
              ref={fileRef}
              type="file"
              accept=".csv,.xlsx"
              className="hidden"
              onChange={handleBulkUpload}
            />
            <button
              onClick={() => fileRef.current?.click()}
              className="flex items-center gap-1 px-4 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              📂 Bulk Upload CSV
            </button>
            <button
              onClick={() => {
                setForm(emptyForm);
                setErrors({});
                setShowAdd(true);
              }}
              className="flex items-center gap-1 px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              + Add Student
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-4">
        {/* Filters */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
          <form
            onSubmit={handleSearch}
            className="flex flex-wrap gap-3 items-end"
          >
            <div className="flex-1 min-w-[180px]">
              <label className="block text-xs font-medium text-gray-500 mb-1">
                Search
              </label>
              <input
                className={inputCls}
                placeholder="Name, email, enrollment no…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="w-36">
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
                <option value="">All Branches</option>
                {BRANCHES.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
            <div className="w-36">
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
                <option value="">All Semesters</option>
                {SEMESTERS.map((s) => (
                  <option key={s} value={s}>
                    Sem {s}
                  </option>
                ))}
              </select>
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
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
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
                setFilterBranch("");
                setFilterSem("");
                setFilterStatus("");
                setPage(1);
                setTimeout(loadStudents, 100);
              }}
              className="px-4 py-2 bg-gray-100 text-gray-600 text-sm rounded-lg hover:bg-gray-200"
            >
              Clear
            </button>
          </form>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-100 flex items-center justify-between">
            <p className="text-sm text-gray-500">
              {loading
                ? "Loading…"
                : `${students.length} student(s) on this page`}
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  <th className="px-4 py-3 text-left">Enrollment No</th>
                  <th className="px-4 py-3 text-left">Name</th>
                  <th className="px-4 py-3 text-left">Email</th>
                  <th className="px-4 py-3 text-left">Branch</th>
                  <th className="px-4 py-3 text-left">Sem</th>
                  <th className="px-4 py-3 text-left">Section</th>
                  <th className="px-4 py-3 text-left">CGPA</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-left">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {loading ? (
                  <tr>
                    <td colSpan={9} className="py-16 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                        <p className="text-gray-400 text-sm">
                          Loading students…
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : students.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-16 text-center text-gray-400">
                      <div className="text-4xl mb-2">👨‍🎓</div>
                      <p className="text-sm">No students found</p>
                    </td>
                  </tr>
                ) : (
                  students.map((s) => (
                    <tr
                      key={s.student_id || s.id}
                      className="hover:bg-gray-50 transition-colors"
                    >
                      <td className="px-4 py-3 font-mono text-xs text-gray-600">
                        {s.enrollment_no || "—"}
                      </td>
                      <td className="px-4 py-3 font-medium text-gray-800">
                        {s.full_name}
                      </td>
                      <td className="px-4 py-3 text-gray-500 max-w-[160px] truncate">
                        {s.email}
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded text-xs font-medium">
                          {s.branch}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-600">{s.semester}</td>
                      <td className="px-4 py-3 text-gray-500">
                        {s.section || "—"}
                      </td>
                      <td className="px-4 py-3 text-gray-700 font-semibold">
                        {s.cgpa ? Number(s.cgpa).toFixed(2) : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-semibold ${s.status === "ACTIVE" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-600"}`}
                        >
                          {s.status || "ACTIVE"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => openEdit(s)}
                            className="p-1.5 rounded text-blue-600 hover:bg-blue-50"
                            title="Edit"
                          >
                            ✏️
                          </button>
                          <button
                            onClick={() => toggleStatus(s)}
                            className={`p-1.5 rounded ${s.status === "ACTIVE" ? "text-orange-600 hover:bg-orange-50" : "text-green-600 hover:bg-green-50"}`}
                            title={
                              s.status === "ACTIVE" ? "Deactivate" : "Activate"
                            }
                          >
                            {s.status === "ACTIVE" ? "🔒" : "🔓"}
                          </button>
                          <button
                            onClick={() => {
                              setSelectedStudent(s);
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
          title="Add New Student"
          onClose={() => {
            setShowAdd(false);
            setErrors({});
          }}
          wide
        >
          <StudentForm isEdit={false} onSubmit={handleAdd} />
        </Modal>
      )}

      {/* Edit Modal */}
      {showEdit && (
        <Modal
          title={`Edit Student — ${selectedStudent?.full_name}`}
          onClose={() => {
            setShowEdit(false);
            setErrors({});
          }}
          wide
        >
          <StudentForm isEdit={true} onSubmit={handleEdit} />
        </Modal>
      )}

      {/* Delete Confirm Modal */}
      {showDelete && (
        <Modal title="Delete Student" onClose={() => setShowDelete(false)}>
          <div className="text-center py-4">
            <div className="text-5xl mb-3">⚠️</div>
            <p className="text-gray-700 font-medium">
              Are you sure you want to delete
            </p>
            <p className="text-blue-600 font-bold text-lg mt-1">
              {selectedStudent?.full_name}
            </p>
            <p className="text-gray-500 text-sm mt-1">
              This action cannot be undone.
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
