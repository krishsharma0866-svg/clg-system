'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { authAPI, facultyAPI } from '../../../utils/api';
import { getUserFromStorage, ROLES } from '../../../utils/auth';

/* ─── Status / Badge helpers ──────────────────────────────────────────────── */

const DesignationBadge = ({ designation }) => {
  const map = {
    Professor:           'bg-purple-100 text-purple-800',
    'Associate Professor': 'bg-indigo-100 text-indigo-800',
    'Assistant Professor': 'bg-blue-100   text-blue-800',
    Lecturer:            'bg-teal-100   text-teal-800',
    HOD:                 'bg-amber-100  text-amber-800',
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${map[designation] || 'bg-gray-100 text-gray-700'}`}>
      {designation || '—'}
    </span>
  );
};

/* ─── Edit Modal ──────────────────────────────────────────────────────────── */

const DESIGNATIONS = [
  'Professor',
  'Associate Professor',
  'Assistant Professor',
  'Lecturer',
  'HOD',
];

function EditDesignationModal({ faculty, onClose, onSaved }) {
  const [designation, setDesignation] = useState(faculty.designation || '');
  const [saving, setSaving]           = useState(false);
  const [error,  setError]            = useState('');

  const handleSave = async () => {
    if (!designation) { setError('Please select a designation.'); return; }
    setSaving(true);
    setError('');
    try {
      await facultyAPI.update(faculty.user_id, { designation });
      onSaved({ ...faculty, designation });
    } catch (err) {
      console.error('Update designation error:', err);
      setError(err?.response?.data?.message || 'Failed to update designation.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <div>
            <h2 className="text-lg font-semibold text-gray-800">Edit Designation</h2>
            <p className="text-sm text-gray-500 mt-0.5">{faculty.full_name}</p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-500 transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Designation <span className="text-red-500">*</span>
            </label>
            <select
              value={designation}
              onChange={(e) => setDesignation(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white"
            >
              <option value="">Select designation…</option>
              {DESIGNATIONS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          {/* Read-only info */}
          <div className="bg-gray-50 rounded-lg p-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Email</span>
              <span className="text-gray-700 font-medium">{faculty.email || '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Qualification</span>
              <span className="text-gray-700 font-medium">{faculty.qualification || '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Experience</span>
              <span className="text-gray-700 font-medium">
                {faculty.experience_years != null ? `${faculty.experience_years} yrs` : '—'}
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-100">
          <button
            onClick={onClose}
            disabled={saving}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-5 py-2 text-sm font-medium text-white bg-purple-600 rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-60 flex items-center gap-2"
          >
            {saving && (
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            )}
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Detail Modal ────────────────────────────────────────────────────────── */

function FacultyDetailModal({ faculty, onClose, onEdit }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg">
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-800">Faculty Details</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-500 transition-colors"
          >
            ✕
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Avatar + name */}
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-purple-100 flex items-center justify-center text-purple-700 text-2xl font-bold flex-shrink-0">
              {(faculty.full_name || '?')[0].toUpperCase()}
            </div>
            <div>
              <p className="text-xl font-bold text-gray-800">{faculty.full_name}</p>
              <DesignationBadge designation={faculty.designation} />
            </div>
          </div>

          {/* Info grid */}
          <div className="grid grid-cols-2 gap-3 text-sm">
            {[
              { label: 'Email',        value: faculty.email },
              { label: 'Department',   value: faculty.department },
              { label: 'Qualification',value: faculty.qualification },
              { label: 'Experience',   value: faculty.experience_years != null ? `${faculty.experience_years} years` : null },
              { label: 'Subjects',     value: faculty.subjects_taught },
              { label: 'Employee ID',  value: faculty.employee_id },
              { label: 'Phone',        value: faculty.phone },
              { label: 'Joined',       value: faculty.joining_date
                ? new Date(faculty.joining_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
                : null },
            ].map(({ label, value }) => (
              <div key={label} className="bg-gray-50 rounded-lg p-3">
                <p className="text-gray-400 text-xs mb-0.5">{label}</p>
                <p className="text-gray-800 font-medium truncate">{value || '—'}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-100">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
          >
            Close
          </button>
          <button
            onClick={() => { onClose(); onEdit(faculty); }}
            className="px-5 py-2 text-sm font-medium text-white bg-purple-600 rounded-lg hover:bg-purple-700 transition-colors"
          >
            ✏️ Edit Designation
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Main Page ───────────────────────────────────────────────────────────── */

export default function HODFacultyPage() {
  const router = useRouter();

  const [user,             setUser]             = useState(null);
  const [faculty,          setFaculty]          = useState([]);
  const [filtered,         setFiltered]         = useState([]);
  const [loading,          setLoading]          = useState(true);
  const [error,            setError]            = useState('');
  const [toast,            setToast]            = useState('');

  /* filters */
  const [searchTerm,       setSearchTerm]       = useState('');
  const [filterDesig,      setFilterDesig]      = useState('');

  /* modals */
  const [viewFaculty,      setViewFaculty]      = useState(null);
  const [editFaculty,      setEditFaculty]      = useState(null);

  /* ── fetch ── */
  const loadFaculty = useCallback(async (dept) => {
    setLoading(true);
    setError('');
    try {
      const res = await facultyAPI.getAll({ department: dept });
      const raw = res?.data?.data;
      const list = Array.isArray(raw) ? raw : [];
      setFaculty(list);
      setFiltered(list);
    } catch (err) {
      console.error('Load faculty error:', err);
      setError('Failed to load faculty. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const u = getUserFromStorage();
    if (!u || u.role !== ROLES.HOD) {
      router.push('/auth/login');
      return;
    }
    setUser(u);
    loadFaculty(u.department || '');
  }, [loadFaculty, router]);

  /* ── filter effect ── */
  useEffect(() => {
    let list = [...faculty];
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      list = list.filter(
        (f) =>
          f.full_name?.toLowerCase().includes(q) ||
          f.email?.toLowerCase().includes(q) ||
          f.qualification?.toLowerCase().includes(q) ||
          f.subjects_taught?.toLowerCase().includes(q)
      );
    }
    if (filterDesig) {
      list = list.filter((f) => f.designation === filterDesig);
    }
    setFiltered(list);
  }, [faculty, searchTerm, filterDesig]);

  /* ── toast ── */
  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  /* ── on designation saved ── */
  const handleSaved = (updated) => {
    setFaculty((prev) => prev.map((f) => (f.user_id === updated.user_id ? updated : f)));
    setEditFaculty(null);
    showToast(`Designation updated for ${updated.full_name}`);
  };

  /* ── unique designations for filter ── */
  const allDesignations = [...new Set(faculty.map((f) => f.designation).filter(Boolean))].sort();

  /* ── skeleton rows ── */
  const skeletonRows = Array.from({ length: 6 });

  return (
    <div className="space-y-6 pb-10">
      {/* Toast */}
      {toast && (
        <div className="fixed top-4 right-4 z-[100] bg-green-600 text-white px-5 py-3 rounded-xl shadow-lg text-sm font-medium flex items-center gap-2 animate-fade-in">
          ✅ {toast}
        </div>
      )}

      {/* Modals */}
      {viewFaculty && (
        <FacultyDetailModal
          faculty={viewFaculty}
          onClose={() => setViewFaculty(null)}
          onEdit={setEditFaculty}
        />
      )}
      {editFaculty && (
        <EditDesignationModal
          faculty={editFaculty}
          onClose={() => setEditFaculty(null)}
          onSaved={handleSaved}
        />
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Faculty Management</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {user?.department || 'Department'} · {filtered.length} of {faculty.length} faculty member{faculty.length !== 1 ? 's' : ''}
          </p>
        </div>
        <button
          onClick={() => loadFaculty(user?.department || '')}
          className="self-start sm:self-auto px-4 py-2 text-sm font-medium text-purple-700 bg-purple-50 border border-purple-200 rounded-lg hover:bg-purple-100 transition-colors flex items-center gap-2"
        >
          🔄 Refresh
        </button>
      </div>

      {/* Info notice */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
        <span className="text-amber-500 text-lg flex-shrink-0">ℹ️</span>
        <p className="text-sm text-amber-800">
          As HOD you can <strong>view</strong> all faculty in your department and <strong>update their designation</strong>.
          Adding or removing faculty members is managed by the Admin.
        </p>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center justify-between">
          <p className="text-red-700 text-sm">{error}</p>
          <button onClick={() => loadFaculty(user?.department || '')} className="text-red-600 text-xs underline ml-4">
            Retry
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm border p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          {/* Search */}
          <div className="relative flex-1">
            <span className="absolute inset-y-0 left-3 flex items-center text-gray-400 text-sm">🔍</span>
            <input
              type="text"
              placeholder="Search by name, email, qualification, subjects…"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
            />
          </div>

          {/* Designation filter */}
          <select
            value={filterDesig}
            onChange={(e) => setFilterDesig(e.target.value)}
            className="sm:w-56 border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white"
          >
            <option value="">All Designations</option>
            {allDesignations.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>

          {(searchTerm || filterDesig) && (
            <button
              onClick={() => { setSearchTerm(''); setFilterDesig(''); }}
              className="px-4 py-2.5 text-sm text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors whitespace-nowrap"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-purple-50 border-b border-purple-100">
              <tr>
                <th className="text-left py-3.5 px-4 text-purple-700 font-semibold">#</th>
                <th className="text-left py-3.5 px-4 text-purple-700 font-semibold">Name</th>
                <th className="text-left py-3.5 px-4 text-purple-700 font-semibold">Designation</th>
                <th className="text-left py-3.5 px-4 text-purple-700 font-semibold hidden md:table-cell">Qualification</th>
                <th className="text-left py-3.5 px-4 text-purple-700 font-semibold hidden lg:table-cell">Experience</th>
                <th className="text-left py-3.5 px-4 text-purple-700 font-semibold hidden xl:table-cell">Subjects Taught</th>
                <th className="text-center py-3.5 px-4 text-purple-700 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                skeletonRows.map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="py-3.5 px-4"><div className="h-4 bg-gray-100 rounded w-6" /></td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-gray-100 rounded-full" />
                        <div className="space-y-1.5">
                          <div className="h-3.5 bg-gray-100 rounded w-28" />
                          <div className="h-2.5 bg-gray-100 rounded w-36" />
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4"><div className="h-5 bg-gray-100 rounded w-28" /></td>
                    <td className="py-3.5 px-4 hidden md:table-cell"><div className="h-4 bg-gray-100 rounded w-20" /></td>
                    <td className="py-3.5 px-4 hidden lg:table-cell"><div className="h-4 bg-gray-100 rounded w-16" /></td>
                    <td className="py-3.5 px-4 hidden xl:table-cell"><div className="h-4 bg-gray-100 rounded w-32" /></td>
                    <td className="py-3.5 px-4"><div className="h-8 bg-gray-100 rounded w-20 mx-auto" /></td>
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-16 text-gray-400">
                    <div className="text-5xl mb-3">👩‍🏫</div>
                    <p className="font-medium text-gray-500">
                      {faculty.length === 0 ? 'No faculty found in this department.' : 'No faculty match your filters.'}
                    </p>
                    {(searchTerm || filterDesig) && (
                      <button
                        onClick={() => { setSearchTerm(''); setFilterDesig(''); }}
                        className="mt-3 text-sm text-purple-600 hover:underline"
                      >
                        Clear filters
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                filtered.map((f, idx) => (
                  <tr key={f.user_id || idx} className="hover:bg-purple-50/40 transition-colors group">
                    <td className="py-3.5 px-4 text-gray-400 text-xs">{idx + 1}</td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-purple-100 flex items-center justify-center text-purple-700 font-bold text-sm flex-shrink-0">
                          {(f.full_name || '?')[0].toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-gray-800 truncate max-w-[160px]">{f.full_name || '—'}</p>
                          <p className="text-xs text-gray-400 truncate max-w-[160px]">{f.email || '—'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <DesignationBadge designation={f.designation} />
                    </td>
                    <td className="py-3.5 px-4 text-gray-600 hidden md:table-cell">
                      {f.qualification || '—'}
                    </td>
                    <td className="py-3.5 px-4 text-gray-600 hidden lg:table-cell">
                      {f.experience_years != null ? (
                        <span className="flex items-center gap-1">
                          <span className="text-purple-500">⏱</span>
                          {f.experience_years} {f.experience_years === 1 ? 'yr' : 'yrs'}
                        </span>
                      ) : '—'}
                    </td>
                    <td className="py-3.5 px-4 text-gray-600 hidden xl:table-cell">
                      <span className="truncate max-w-[200px] block" title={f.subjects_taught}>
                        {f.subjects_taught || '—'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => setViewFaculty(f)}
                          className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                          title="View Details"
                        >
                          👁 View
                        </button>
                        <button
                          onClick={() => setEditFaculty(f)}
                          className="px-3 py-1.5 text-xs font-medium text-purple-700 bg-purple-100 rounded-lg hover:bg-purple-200 transition-colors"
                          title="Edit Designation"
                        >
                          ✏️ Edit
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer count */}
        {!loading && filtered.length > 0 && (
          <div className="px-4 py-3 border-t border-gray-100 text-xs text-gray-400 bg-gray-50">
            Showing {filtered.length} of {faculty.length} faculty member{faculty.length !== 1 ? 's' : ''}
            {filterDesig && ` · Filtered by: ${filterDesig}`}
          </div>
        )}
      </div>

      {/* Summary cards */}
      {!loading && faculty.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {DESIGNATIONS.map((d) => {
            const count = faculty.filter((f) => f.designation === d).length;
            if (count === 0) return null;
            return (
              <button
                key={d}
                onClick={() => setFilterDesig(filterDesig === d ? '' : d)}
                className={`p-4 rounded-xl border text-center transition-all ${
                  filterDesig === d
                    ? 'bg-purple-600 border-purple-600 text-white shadow-md'
                    : 'bg-white border-gray-200 text-gray-700 hover:border-purple-300 hover:bg-purple-50'
                }`}
              >
                <p className={`text-2xl font-bold ${filterDesig === d ? 'text-white' : 'text-purple-600'}`}>{count}</p>
                <p className="text-xs mt-1 font-medium leading-tight">{d}</p>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
