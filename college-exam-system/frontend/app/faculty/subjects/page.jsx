'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { subjectsAPI, adminAPI } from '../../../utils/api';
import { requireRole, ROLES } from '../../../utils/auth';

// ─── Constants ────────────────────────────────────────────────────────────────

const SUBJECT_TYPES = ['THEORY', 'LAB', 'TUTORIAL', 'PROJECT'];
const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];
const CREDITS_OPTIONS = [1, 2, 3, 4, 5, 6];

const EMPTY_FORM = {
  subject_code: '',
  subject_name: '',
  department_id: '',
  semester: '',
  credits: 3,
  subject_type: 'THEORY',
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

const inputCls =
  'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-shadow';

const TYPE_BADGE = {
  THEORY:   'bg-blue-100 text-blue-700 border border-blue-200',
  LAB:      'bg-purple-100 text-purple-700 border border-purple-200',
  TUTORIAL: 'bg-yellow-100 text-yellow-700 border border-yellow-200',
  PROJECT:  'bg-orange-100 text-orange-700 border border-orange-200',
};

// ─── Sub-components ───────────────────────────────────────────────────────────

function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b sticky top-0 bg-white z-10 rounded-t-xl">
          <h2 className="text-lg font-bold text-gray-800">{title}</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-700 text-2xl leading-none focus:outline-none"
          >
            &times;
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

function Field({ label, required, children }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {children}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function FacultySubjectsPage() {
  const router = useRouter();

  const [subjects,     setSubjects]     = useState([]);
  const [departments,  setDepartments]  = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [error,        setError]        = useState('');
  const [success,      setSuccess]      = useState('');

  // Modal state
  const [showModal,    setShowModal]    = useState(false);
  const [editId,       setEditId]       = useState(null);
  const [form,         setForm]         = useState(EMPTY_FORM);
  const [saving,       setSaving]       = useState(false);
  const [formError,    setFormError]    = useState('');

  // Delete state
  const [deleteTarget, setDeleteTarget] = useState(null); // { id, name }
  const [deleting,     setDeleting]     = useState(false);

  // Filters
  const [search,          setSearch]          = useState('');
  const [filterDept,      setFilterDept]      = useState('');
  const [filterSemester,  setFilterSemester]  = useState('');
  const [filterType,      setFilterType]      = useState('');

  // ── Auth ──────────────────────────────────────────────────────────────────

  useEffect(() => {
    if (!requireRole([ROLES.FACULTY, ROLES.EXAMINER], router)) return;
    loadData();
  }, []);

  // ── Data loading ──────────────────────────────────────────────────────────

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [subjectsRes, deptsRes] = await Promise.all([
        subjectsAPI.getAll(),
        adminAPI.getDepartments(),
      ]);

      if (subjectsRes.data?.status === 'success') {
        setSubjects(subjectsRes.data.data || []);
      }

      if (deptsRes.data?.status === 'success') {
        // API may return { departments: [...] } or directly [...]
        const raw = deptsRes.data.data;
        setDepartments(
          Array.isArray(raw)
            ? raw
            : raw?.departments || []
        );
      }
    } catch (err) {
      setError('Failed to load data. Please try again.');
      console.error('Load subjects error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const flash = (msg) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(''), 3500);
  };

  // ── Helpers ───────────────────────────────────────────────────────────────

  const deptName = (id) =>
    departments.find((d) => String(d.department_id) === String(id))?.department_name || '—';

  // ── CRUD ──────────────────────────────────────────────────────────────────

  const openCreate = () => {
    setEditId(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setShowModal(true);
  };

  const openEdit = (subject) => {
    setEditId(subject.subject_id);
    setForm({
      subject_code:  subject.subject_code  || '',
      subject_name:  subject.subject_name  || '',
      department_id: subject.department_id || '',
      semester:      subject.semester      || '',
      credits:       subject.credits       || 3,
      subject_type:  subject.subject_type  || 'THEORY',
    });
    setFormError('');
    setShowModal(true);
  };

  const validateForm = () => {
    if (!form.subject_code.trim()) return 'Subject code is required.';
    if (!form.subject_name.trim()) return 'Subject name is required.';
    if (!form.department_id)       return 'Please select a department.';
    if (!form.semester)            return 'Please select a semester.';
    if (!form.credits || Number(form.credits) < 1) return 'Credits must be at least 1.';
    return null;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const validationError = validateForm();
    if (validationError) {
      setFormError(validationError);
      return;
    }

    setSaving(true);
    setFormError('');
    try {
      const payload = {
        ...form,
        semester: Number(form.semester),
        credits:  Number(form.credits),
      };

      if (editId) {
        await subjectsAPI.update(editId, payload);
        flash('Subject updated successfully!');
      } else {
        await subjectsAPI.create(payload);
        flash('Subject created successfully!');
      }
      setShowModal(false);
      loadData();
    } catch (err) {
      setFormError(
        err.response?.data?.message || 'Failed to save subject. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError('');
    try {
      await subjectsAPI.delete(deleteTarget.id);
      flash(`"${deleteTarget.name}" deleted successfully!`);
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to delete subject. It may be linked to existing exams.'
      );
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  // ── Filtered list ─────────────────────────────────────────────────────────

  const displayed = subjects.filter((s) => {
    const matchSearch =
      !search ||
      s.subject_name?.toLowerCase().includes(search.toLowerCase()) ||
      s.subject_code?.toLowerCase().includes(search.toLowerCase());
    const matchDept     = !filterDept     || String(s.department_id) === String(filterDept);
    const matchSemester = !filterSemester || String(s.semester)      === String(filterSemester);
    const matchType     = !filterType     || s.subject_type          === filterType;
    return matchSearch && matchDept && matchSemester && matchType;
  });

  const hasFilters = search || filterDept || filterSemester || filterType;
  const clearFilters = () => {
    setSearch('');
    setFilterDept('');
    setFilterSemester('');
    setFilterType('');
  };

  // ── Render ────────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-green-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-500 font-medium">Loading subjects...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <nav className="text-sm text-gray-500 flex items-center gap-1">
        <Link href="/faculty/dashboard" className="hover:text-green-600">
          Dashboard
        </Link>
        <span>/</span>
        <span className="text-gray-800 font-medium">Subjects</span>
      </nav>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Subject Management</h1>
          <p className="text-sm text-gray-500 mt-1">
            {subjects.length} subject{subjects.length !== 1 ? 's' : ''} configured
          </p>
        </div>
        <button
          onClick={openCreate}
          className="bg-green-600 text-white px-5 py-2.5 rounded-lg hover:bg-green-700 font-semibold text-sm shadow transition-colors flex items-center gap-2 self-start sm:self-auto"
        >
          <span className="text-lg leading-none">+</span> Add Subject
        </button>
      </div>

      {/* Alerts */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-start gap-2">
          <span className="mt-0.5 shrink-0 text-lg">&#9888;</span>
          <span className="flex-1 text-sm">{error}</span>
          <button
            onClick={() => setError('')}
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

      {/* Stats strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {['THEORY', 'LAB', 'TUTORIAL', 'PROJECT'].map((type) => {
          const count = subjects.filter((s) => s.subject_type === type).length;
          return (
            <div
              key={type}
              onClick={() => setFilterType(filterType === type ? '' : type)}
              className={`bg-white rounded-xl shadow p-4 cursor-pointer border-2 transition-all hover:shadow-md ${
                filterType === type ? 'border-green-400' : 'border-transparent'
              }`}
            >
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">{type}</p>
              <p className="text-2xl font-bold text-gray-800 mt-1">{count}</p>
              <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-xs font-medium border ${TYPE_BADGE[type]}`}>
                {type}
              </span>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow p-4">
        <div className="flex flex-wrap gap-3 items-end">
          {/* Search */}
          <div className="flex-1 min-w-[180px] max-w-xs">
            <label className="block text-xs font-medium text-gray-500 mb-1">Search</label>
            <input
              type="text"
              placeholder="Code or name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={inputCls}
            />
          </div>

          {/* Department */}
          <div className="flex-1 min-w-[170px] max-w-xs">
            <label className="block text-xs font-medium text-gray-500 mb-1">Department</label>
            <select
              value={filterDept}
              onChange={(e) => setFilterDept(e.target.value)}
              className={inputCls}
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d.department_id} value={d.department_id}>
                  {d.department_name}
                </option>
              ))}
            </select>
          </div>

          {/* Semester */}
          <div className="min-w-[130px]">
            <label className="block text-xs font-medium text-gray-500 mb-1">Semester</label>
            <select
              value={filterSemester}
              onChange={(e) => setFilterSemester(e.target.value)}
              className={inputCls}
            >
              <option value="">All Semesters</option>
              {SEMESTERS.map((s) => (
                <option key={s} value={s}>Semester {s}</option>
              ))}
            </select>
          </div>

          {/* Type */}
          <div className="min-w-[140px]">
            <label className="block text-xs font-medium text-gray-500 mb-1">Type</label>
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className={inputCls}
            >
              <option value="">All Types</option>
              {SUBJECT_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          {hasFilters && (
            <button
              onClick={clearFilters}
              className="text-sm text-red-500 hover:text-red-700 underline self-end pb-2"
            >
              Clear All
            </button>
          )}

          <span className="ml-auto self-end pb-2 text-sm text-gray-400 hidden sm:inline">
            {displayed.length} result{displayed.length !== 1 ? 's' : ''}
          </span>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow overflow-hidden">
        {displayed.length === 0 ? (
          <div className="text-center py-16">
            <span className="text-6xl">&#128218;</span>
            <p className="text-gray-400 mt-4 text-lg">
              {subjects.length === 0 ? 'No subjects added yet.' : 'No subjects match your filters.'}
            </p>
            {subjects.length === 0 && (
              <button
                onClick={openCreate}
                className="mt-4 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 text-sm font-semibold"
              >
                Add Your First Subject
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  {[
                    'Subject Code',
                    'Subject Name',
                    'Department',
                    'Semester',
                    'Credits',
                    'Type',
                    'Actions',
                  ].map((h) => (
                    <th
                      key={h}
                      className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead