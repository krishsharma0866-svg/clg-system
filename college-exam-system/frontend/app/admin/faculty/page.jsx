"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { facultyAPI, adminAPI } from "../../../utils/api";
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

const DESIGNATIONS = [
  "Professor",
  "Associate Professor",
  "Assistant Professor",
  "Lecturer",
  "Lab Instructor",
];

const emptyForm = {
  full_name: "",
  email: "",
  phone: "",
  department: "",
  dept_id: "",
  designation: "",
  qualification: "",
  experience_years: "",
  password: "",
};

export default function FacultyPage() {
  const router = useRouter();

  const [faculty, setFaculty] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toasts, setToasts] = useState([]);

  // filters
  const [search, setSearch] = useState("");
  const [filterDept, setFilterDept] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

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
    loadDepartments();
    loadFaculty();
  }, [page, filterDept, filterStatus]);

  const loadDepartments = async () => {
    try {
      const res = await adminAPI.getDepartments();
      if (res.data?.status === "success") {
        setDepartments(res.data.data || []);
      }
    } catch {
      /* silent */
    }
  };

  const loadFaculty = async () => {
    setLoading(true);
    try {
      const params = { page, limit: PER_PAGE };
      if (search) params.search = search;
      if (filterDept) params.dept_id = filterDept;
      if (filterStatus) params.status = filterStatus;
      const res = await facultyAPI.getAll(params);
      if (res.data?.status === "success") {
        const data = res.data.data;
        setFaculty(Array.isArray(data) ? data : data.faculty || []);
        setTotalPages(
          res.data.pagination?.total_pages ||
            Math.ceil((res.data.total || 0) / PER_PAGE) ||
            1,
        );
      }
    } catch {
      addToast("Failed to load faculty", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    loadFaculty();
  };

  const validate = (isEdit = false) => {
    const e = {};
    if (!form.full_name.trim()) e.full_name = "Name is required";
    if (!form.email.trim()) e.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      e.email = "Invalid email";
    if (!form.designation) e.designation = "Designation is required";
    if (!isEdit && !form.password) e.password = "Password is required";
    if (!isEdit && form.password && form.password.length < 6)
      e.password = "Min 6 characters";
    if (form.phone && !/^\d{10}$/.test(form.phone))
      e.phone = "Enter valid 10-digit phone";
    if (
      form.experience_years &&
      (isNaN(form.experience_years) || Number(form.experience_years) < 0)
    )
      e.experience_years = "Enter valid years";
    return e;
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    const errs = validate(false);
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    setSaving(true);
    try {
      const payload = { ...form };
      if (payload.experience_years)
        payload.experience_years = Number(payload.experience_years);
      const res = await facultyAPI.create(payload);
      if (res.data?.status === "success") {
        addToast("Faculty member added");
        setShowAdd(false);
        setFormState(emptyForm);
        setErrors({});
        loadFaculty();
      } else {
        addToast(res.data?.message || "Failed to add faculty", "error");
      }
    } catch (err) {
      addToast(err.response?.data?.message || "Failed to add faculty", "error");
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (f) => {
    setSelected(f);
    setFormState({
      full_name: f.full_name || "",
      email: f.email || "",
      phone: f.phone || "",
      department: f.department || f.dept_name || "",
      dept_id: String(f.dept_id || ""),
      designation: f.designation || "",
      qualification: f.qualification || "",
      experience_years: String(f.experience_years || ""),
      password: "",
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
      const payload = { ...form };
      if (!payload.password) delete payload.password;
      if (payload.experience_years)
        payload.experience_years = Number(payload.experience_years);
      const res = await facultyAPI.update(
        selected.faculty_id || selected.id,
        payload,
      );
      if (res.data?.status === "success") {
        addToast("Faculty updated");
        setShowEdit(false);
        setFormState(emptyForm);
        setErrors({});
        loadFaculty();
      } else {
        addToast(res.data?.message || "Update failed", "error");
      }
    } catch (err) {
      addToast(err.response?.data?.message || "Update failed", "error");
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (f) => {
    const newStatus = f.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    try {
      const res = await facultyAPI.update(f.faculty_id || f.id, {
        status: newStatus,
      });
      if (res.data?.status === "success") {
        addToast(
          `Faculty ${newStatus === "ACTIVE" ? "activated" : "deactivated"}`,
        );
        loadFaculty();
      } else {
        addToast("Status update failed", "error");
      }
    } catch {
      addToast("Status update failed", "error");
    }
  };

  const handleDelete = async () => {
    setSaving(true);
    try {
      const res = await facultyAPI.delete(selected.faculty_id || selected.id);
      if (res.data?.status === "success") {
        addToast("Faculty deleted");
        setShowDelete(false);
        loadFaculty();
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

  const FacultyForm = useMemo(() => ({ isEdit, onSubmit }) => (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Full Name *" error={errors.full_name}>
          <input
            className={inputCls}
            value={form.full_name}
            onChange={(e) => setField("full_name", e.target.value)}
            placeholder="Dr. Jane Smith"
            autoFocus
          />
        </Field>
        <Field label="Email *" error={errors.email}>
          <input
            className={inputCls}
            type="email"
            value={form.email}
            onChange={(e) => setField("email", e.target.value)}
            placeholder="jane@college.edu"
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
        <Field label="Department">
          <select
            className={selectCls}
            value={form.dept_id}
            onChange={(e) => {
              const dept = departments.find(
                (d) => String(d.dept_id || d.id) === e.target.value,
              );
              setField("dept_id", e.target.value);
              setField("department", dept?.dept_name || dept?.name || "");
            }}
          >
            <option value="">Select Department</option>
            {departments.map((d) => (
              <option key={d.dept_id || d.id} value={d.dept_id || d.id}>
                {d.dept_name || d.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Designation *" error={errors.designation}>
          <select
            className={selectCls}
            value={form.designation}
            onChange={(e) => setField("designation", e.target.value)}
          >
            <option value="">Select Designation</option>
            {DESIGNATIONS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Qualification">
          <input
            className={inputCls}
            value={form.qualification}
            onChange={(e) => setField("qualification", e.target.value)}
            placeholder="e.g. PhD Computer Science"
          />
        </Field>
        <Field label="Experience (years)" error={errors.experience_years}>
          <input
            className={inputCls}
            type="number"
            min="0"
            max="50"
            value={form.experience_years}
            onChange={(e) => setField("experience_years", e.target.value)}
            placeholder="Years of experience"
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
          {saving && <Spinner />} {isEdit ? "Save Changes" : "Add Faculty"}
        </button>
      </div>
    </form>
  ), [form, errors, saving, departments]);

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
              Faculty Management
            </h1>
            <p className="text-sm text-gray-500 mt-0.5">
              Manage faculty members, departments and designations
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
            + Add Faculty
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
                placeholder="Name, email…"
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
                setFilterDept("");
                setFilterStatus("");
                setPage(1);
                setTimeout(loadFaculty, 100);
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
                : `${faculty.length} faculty member(s) on this page`}
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  <th className="px-4 py-3 text-left">Name</th>
                  <th className="px-4 py-3 text-left">Email</th>
                  <th className="px-4 py-3 text-left">Department</th>
                  <th className="px-4 py-3 text-left">Designation</th>
                  <th className="px-4 py-3 text-left">Qualification</th>
                  <th className="px-4 py-3 text-left">Exp.</th>
                  <th className="px-4 py-3 text-left">Status</th>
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
                          Loading faculty…
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : faculty.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-16 text-center text-gray-400">
                      <div className="text-4xl mb-2">👨‍🏫</div>
                      <p className="text-sm">No faculty members found</p>
                    </td>
                  </tr>
                ) : (
                  faculty.map((f) => (
                    <tr
                      key={f.faculty_id || f.id}
                      className="hover:bg-gray-50 transition-colors"
                    >
                      <td className="px-4 py-3 font-medium text-gray-800">
                        {f.full_name}
                      </td>
                      <td className="px-4 py-3 text-gray-500 max-w-[160px] truncate">
                        {f.email}
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        {f.dept_name || f.department || "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 bg-purple-50 text-purple-700 rounded text-xs font-medium">
                          {f.designation || "—"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-500 max-w-[120px] truncate">
                        {f.qualification || "—"}
                      </td>
                      <td className="px-4 py-3 text-gray-600 text-center">
                        {f.experience_years != null
                          ? `${f.experience_years}y`
                          : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-semibold ${f.status === "ACTIVE" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-600"}`}
                        >
                          {f.status || "ACTIVE"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => openEdit(f)}
                            className="p-1.5 rounded text-blue-600 hover:bg-blue-50"
                            title="Edit"
                          >
                            ✏️
                          </button>
                          <button
                            onClick={() => toggleStatus(f)}
                            className={`p-1.5 rounded ${f.status === "ACTIVE" ? "text-orange-600 hover:bg-orange-50" : "text-green-600 hover:bg-green-50"}`}
                            title={
                              f.status === "ACTIVE" ? "Deactivate" : "Activate"
                            }
                          >
                            {f.status === "ACTIVE" ? "🔒" : "🔓"}
                          </button>
                          <button
                            onClick={() => {
                              setSelected(f);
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
          title="Add New Faculty"
          onClose={() => {
            setShowAdd(false);
            setErrors({});
          }}
          wide
        >
          <FacultyForm isEdit={false} onSubmit={handleAdd} />
        </Modal>
      )}

      {/* Edit Modal */}
      {showEdit && (
        <Modal
          title={`Edit Faculty — ${selected?.full_name}`}
          onClose={() => {
            setShowEdit(false);
            setErrors({});
          }}
          wide
        >
          <FacultyForm isEdit={true} onSubmit={handleEdit} />
        </Modal>
      )}

      {/* Delete Modal */}
      {showDelete && (
        <Modal title="Delete Faculty" onClose={() => setShowDelete(false)}>
          <div className="text-center py-4">
            <div className="text-5xl mb-3">⚠️</div>
            <p className="text-gray-700 font-medium">
              Are you sure you want to delete
            </p>
            <p className="text-blue-600 font-bold text-lg mt-1">
              {selected?.full_name}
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
