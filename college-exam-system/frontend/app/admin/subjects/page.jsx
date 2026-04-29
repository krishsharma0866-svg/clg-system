"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { subjectsAPI, adminAPI, facultyAPI } from "../../../utils/api";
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
        className={`bg-white rounded-xl shadow-2xl w-full ${wide ? "max-w-2xl" : "max-w-lg"} max-h-[90vh] flex flex-col`}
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

const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];
const SUBJECT_TYPES = ["THEORY", "LAB", "ELECTIVE"];

const emptyForm = {
  subject_code: "",
  subject_name: "",
  dept_id: "",
  semester: "",
  credits: "",
  subject_type: "THEORY",
  faculty_id: "",
};

// ─── Type badge ───────────────────────────────────────────────────────────────
function TypeBadge({ type }) {
  const map = {
    THEORY: "bg-blue-100 text-blue-700",
    LAB: "bg-green-100 text-green-700",
    ELECTIVE: "bg-yellow-100 text-yellow-700",
  };
  return (
    <span
      className={`px-2 py-0.5 rounded text-xs font-semibold ${map[type] || "bg-gray-100 text-gray-600"}`}
    >
      {type}
    </span>
  );
}

export default function SubjectsPage() {
  const router = useRouter();

  const [subjects, setSubjects] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [facultyList, setFacultyList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toasts, setToasts] = useState([]);

  // filters
  const [filterDept, setFilterDept] = useState("");
  const [filterSem, setFilterSem] = useState("");
  const [filterType, setFilterType] = useState("");
  const [search, setSearch] = useState("");

  // pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const PER_PAGE = 15;

  // modals
  const [showAdd, setShowAdd] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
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
    loadSubjects();
  }, [page, filterDept, filterSem, filterType]);

  const loadMeta = async () => {
    try {
      const [dRes, fRes] = await Promise.allSettled([
        adminAPI.getDepartments(),
        facultyAPI.getAll({ limit: 200 }),
      ]);
      if (
        dRes.status === "fulfilled" &&
        dRes.value.data?.status === "success"
      ) {
        setDepartments(dRes.value.data.data || []);
      }
      if (
        fRes.status === "fulfilled" &&
        fRes.value.data?.status === "success"
      ) {
        const data = fRes.value.data.data;
        setFacultyList(Array.isArray(data) ? data : data.faculty || []);
      }
    } catch {
      /* silent */
    }
  };

  const loadSubjects = async () => {
    setLoading(true);
    try {
      const params = { page, limit: PER_PAGE };
      if (search) params.search = search;
      if (filterDept) params.dept_id = filterDept;
      if (filterSem) params.semester = filterSem;
      if (filterType) params.subject_type = filterType;
      const res = await subjectsAPI.getAll(params);
      if (res.data?.status === "success") {
        const data = res.data.data;
        setSubjects(Array.isArray(data) ? data : data.subjects || []);
        setTotalPages(
          res.data.pagination?.total_pages ||
            Math.ceil((res.data.total || 0) / PER_PAGE) ||
            1,
        );
      }
    } catch {
      addToast("Failed to load subjects", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    loadSubjects();
  };

  const validate = () => {
    const e = {};
    if (!form.subject_code.trim()) e.subject_code = "Subject code is required";
    if (!form.subject_name.trim()) e.subject_name = "Subject name is required";
    if (!form.semester) e.semester = "Semester is required";
    if (!form.credits) e.credits = "Credits is required";
    else if (
      isNaN(form.credits) ||
      Number(form.credits) < 1 ||
      Number(form.credits) > 6
    )
      e.credits = "Credits must be 1–6";
    if (!form.subject_type) e.subject_type = "Type is required";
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
        credits: Number(form.credits),
      };
      const res = await subjectsAPI.create(payload);
      if (res.data?.status === "success") {
        addToast("Subject added successfully");
        setShowAdd(false);
        setFormState(emptyForm);
        setErrors({});
        loadSubjects();
      } else {
        addToast(res.data?.message || "Failed to add subject", "error");
      }
    } catch (err) {
      addToast(err.response?.data?.message || "Failed to add subject", "error");
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (s) => {
    setSelected(s);
    setFormState({
      subject_code: s.subject_code || "",
      subject_name: s.subject_name || "",
      dept_id: String(s.dept_id || ""),
      semester: String(s.semester || ""),
      credits: String(s.credits || ""),
      subject_type: s.subject_type || "THEORY",
      faculty_id: String(s.faculty_id || ""),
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
        credits: Number(form.credits),
      };
      const res = await subjectsAPI.update(
        selected.subject_id || selected.id,
        payload,
      );
      if (res.data?.status === "success") {
        addToast("Subject updated");
        setShowEdit(false);
        setFormState(emptyForm);
        setErrors({});
        loadSubjects();
      } else {
        addToast(res.data?.message || "Update failed", "error");
      }
    } catch (err) {
      addToast(err.response?.data?.message || "Update failed", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setSaving(true);
    try {
      const res = await subjectsAPI.delete(selected.subject_id || selected.id);
      if (res.data?.status === "success") {
        addToast("Subject deleted");
        setShowDelete(false);
        loadSubjects();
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

  const SubjectForm = useMemo(() => ({ isEdit, onSubmit }) => (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Subject Code *" error={errors.subject_code}>
          <input
            className={inputCls}
            value={form.subject_code}
            onChange={(e) => setField("subject_code", e.target.value)}
            placeholder="e.g. CS301"
            autoFocus
          />
        </Field>
        <Field label="Subject Name *" error={errors.subject_name}>
          <input
            className={inputCls}
            value={form.subject_name}
            onChange={(e) => setField("subject_name", e.target.value)}
            placeholder="Data Structures & Algorithms"
          />
        </Field>
        <Field label="Department">
          <select
            className={selectCls}
            value={form.dept_id}
            onChange={(e) => setField("dept_id", e.target.value)}
          >
            <option value="">Select Department</option>
            {departments.map((d) => (
              <option key={d.dept_id || d.id} value={d.dept_id || d.id}>
                {d.dept_name || d.name}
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
        <Field label="Credits *" error={errors.credits}>
          <input
            className={inputCls}
            type="number"
            min="1"
            max="6"
            value={form.credits}
            onChange={(e) => setField("credits", e.target.value)}
            placeholder="1–6"
          />
        </Field>
        <Field label="Subject Type *" error={errors.subject_type}>
          <select
            className={selectCls}
            value={form.subject_type}
            onChange={(e) => setField("subject_type", e.target.value)}
          >
            {SUBJECT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </Field>
        <div className="sm:col-span-2">
          <Field label="Assigned Faculty">
            <select
              className={selectCls}
              value={form.faculty_id}
              onChange={(e) => setField("faculty_id", e.target.value)}
            >
              <option value="">No faculty assigned</option>
              {facultyList.map((f) => (
                <option key={f.faculty_id || f.id} value={f.faculty_id || f.id}>
                  {f.full_name} — {f.dept_name || f.department || ""}
                </option>
              ))}
            </select>
          </Field>
        </div>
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
          {saving && <Spinner />} {isEdit ? "Save Changes" : "Add Subject"}
        </button>
      </div>
    </form>
  ), [form, errors, saving, departments, facultyList]);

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
              Subject Management
            </h1>
            <p className="text-sm text-gray-500 mt-0.5">
              Manage subjects, credits and faculty assignments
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
            + Add Subject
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
            <div className="flex-1 min-w-[180px]">
              <label className="block text-xs font-medium text-gray-500 mb-1">
                Search
              </label>
              <input
                className={inputCls}
                placeholder="Code or name…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="w-44">
              <label className="block text-xs font-medium text-gray-500 mb-1">
                Department
              </label>
              <select
                className={selectCls}
                value={filterDept}
                onChange={(e) => {
                  setFilterDept(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All Departments</option>
                {departments.map((d) => (
                  <option key={d.dept_id || d.id} value={d.dept_id || d.id}>
                    {d.dept_name || d.name}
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
                {SUBJECT_TYPES.map((t) => (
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
                setFilterDept("");
                setFilterSem("");
                setFilterType("");
                setPage(1);
                setTimeout(loadSubjects, 100);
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
              {loading
                ? "Loading…"
                : `${subjects.length} subject(s) on this page`}
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  <th className="px-4 py-3 text-left">Code</th>
                  <th className="px-4 py-3 text-left">Name</th>
                  <th className="px-4 py-3 text-left">Department</th>
                  <th className="px-4 py-3 text-left">Sem</th>
                  <th className="px-4 py-3 text-left">Credits</th>
                  <th className="px-4 py-3 text-left">Type</th>
                  <th className="px-4 py-3 text-left">Faculty</th>
                  <th className="px-4 py-3 text-left">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="py-16 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                        <p className="text-gray-400 text-sm">
                          Loading subjects…
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : subjects.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-16 text-center text-gray-400">
                      <div className="text-4xl mb-2">📚</div>
                      <p className="text-sm">No subjects found</p>
                    </td>
                  </tr>
                ) : (
                  subjects.map((s) => (
                    <tr
                      key={s.subject_id || s.id}
                      className="hover:bg-gray-50 transition-colors"
                    >
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-blue-700">
                        {s.subject_code}
                      </td>
                      <td className="px-4 py-3 font-medium text-gray-800 max-w-[180px] truncate">
                        {s.subject_name}
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        {s.dept_name || s.department || "—"}
                      </td>
                      <td className="px-4 py-3 text-gray-600 text-center">
                        {s.semester}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="inline-flex items-center justify-center w-6 h-6 bg-gray-100 text-gray-700 rounded-full text-xs font-bold">
                          {s.credits}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <TypeBadge type={s.subject_type} />
                      </td>
                      <td className="px-4 py-3 text-gray-500 max-w-[130px] truncate">
                        {s.faculty_name || "—"}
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
                            onClick={() => {
                              setSelected(s);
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
          title="Add New Subject"
          onClose={() => {
            setShowAdd(false);
            setErrors({});
          }}
          wide
        >
          <SubjectForm isEdit={false} onSubmit={handleAdd} />
        </Modal>
      )}

      {/* Edit Modal */}
      {showEdit && (
        <Modal
          title={`Edit Subject — ${selected?.subject_name}`}
          onClose={() => {
            setShowEdit(false);
            setErrors({});
          }}
          wide
        >
          <SubjectForm isEdit={true} onSubmit={handleEdit} />
        </Modal>
      )}

      {/* Delete Modal */}
      {showDelete && (
        <Modal title="Delete Subject" onClose={() => setShowDelete(false)}>
          <div className="text-center py-4">
            <div className="text-5xl mb-3">⚠️</div>
            <p className="text-gray-700 font-medium">Delete subject</p>
            <p className="text-blue-600 font-bold text-lg mt-1">
              {selected?.subject_code} — {selected?.subject_name}
            </p>
            <p className="text-gray-500 text-sm mt-2">
              This will also remove subject from exam assignments.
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
