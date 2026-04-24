'use client';

import { useEffect, useState } from 'react';
import { resultsAPI, gradesheetAPI, authAPI } from '../../../utils/api';
import { getUserFromStorage, requireRole, ROLES } from '../../../utils/auth';
import { useRouter } from 'next/navigation';

const GRADE_COLORS = {
  'O':  { bg: 'bg-emerald-100', text: 'text-emerald-800', border: 'border-emerald-200' },
  'A+': { bg: 'bg-green-100',   text: 'text-green-800',   border: 'border-green-200'   },
  'A':  { bg: 'bg-blue-100',    text: 'text-blue-800',    border: 'border-blue-200'    },
  'B+': { bg: 'bg-sky-100',     text: 'text-sky-800',     border: 'border-sky-200'     },
  'B':  { bg: 'bg-yellow-100',  text: 'text-yellow-800',  border: 'border-yellow-200'  },
  'C':  { bg: 'bg-amber-100',   text: 'text-amber-800',   border: 'border-amber-200'   },
  'D':  { bg: 'bg-orange-100',  text: 'text-orange-800',  border: 'border-orange-200'  },
  'F':  { bg: 'bg-red-100',     text: 'text-red-800',     border: 'border-red-200'     },
};

function getGradeStyle(grade) {
  return GRADE_COLORS[grade] || { bg: 'bg-gray-100', text: 'text-gray-700', border: 'border-gray-200' };
}

function GradeBadge({ grade }) {
  const style = getGradeStyle(grade);
  return (
    <span className={`inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${style.bg} ${style.text} ${style.border}`}>
      {grade || '—'}
    </span>
  );
}

function LoadingSpinner() {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-3">
      <div className="w-10 h-10 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
      <p className="text-gray-500 text-sm">Loading results…</p>
    </div>
  );
}

function EmptyState({ message }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
        <span className="text-3xl">📋</span>
      </div>
      <p className="text-gray-500 font-medium">{message}</p>
      <p className="text-gray-400 text-sm mt-1">Check back after results are published.</p>
    </div>
  );
}

export default function StudentResultsPage() {
  const router = useRouter();

  // tab: 'gradesheet' | 'all'
  const [activeTab, setActiveTab]         = useState('gradesheet');
  const [semester, setSemester]           = useState(1);

  const [profile, setProfile]             = useState(null);
  const [allResults, setAllResults]       = useState([]);
  const [gradesheet, setGradesheet]       = useState(null);
  const [gradesheetCache, setGradesheetCache] = useState({});

  const [loadingInit, setLoadingInit]     = useState(true);
  const [loadingSheet, setLoadingSheet]   = useState(false);
  const [error, setError]                 = useState('');

  /* ─── initial load: profile + all results ─── */
  useEffect(() => {
    if (!requireRole([ROLES.STUDENT], router)) return;
    initLoad();
  }, []);

  const initLoad = async () => {
    setLoadingInit(true);
    try {
      const [meRes, resultsRes] = await Promise.all([
        authAPI.me(),
        resultsAPI.getAll(),
      ]);

      if (meRes.data?.status === 'success') {
        setProfile(meRes.data.data?.profile || meRes.data.data || null);
      }
      if (resultsRes.data?.status === 'success') {
        setAllResults(resultsRes.data.data || []);
      }
    } catch (err) {
      console.error('Failed to load results:', err);
      setError('Failed to load results. Please try again.');
    } finally {
      setLoadingInit(false);
    }
  };

  /* ─── load gradesheet whenever semester changes (with cache) ─── */
  useEffect(() => {
    if (!profile) return;
    if (gradesheetCache[semester]) {
      setGradesheet(gradesheetCache[semester]);
      return;
    }
    fetchGradesheet(semester);
  }, [semester, profile]);

  const fetchGradesheet = async (sem) => {
    const studentId = profile?.student_id;
    if (!studentId) return;

    setLoadingSheet(true);
    setGradesheet(null);
    try {
      const res = await gradesheetAPI.get(studentId, sem);
      if (res.data?.status === 'success') {
        const data = res.data.data || null;
        setGradesheet(data);
        setGradesheetCache((prev) => ({ ...prev, [sem]: data }));
      } else {
        setGradesheet(null);
        setGradesheetCache((prev) => ({ ...prev, [sem]: null }));
      }
    } catch (err) {
      console.error('Failed to load gradesheet:', err);
      setGradesheet(null);
    } finally {
      setLoadingSheet(false);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: 'numeric', month: 'short', year: 'numeric',
    });
  };

  const cgpa = profile?.current_cgpa ?? '—';

  if (loadingInit) return <LoadingSpinner />;

  /* ─── Gradesheet subjects for selected semester ─── */
  const subjects  = gradesheet?.subjects  || [];
  const sgpa      = gradesheet?.sgpa      ?? null;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">

      {/* ── Page header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900">My Results</h1>
          <p className="text-gray-500 text-sm mt-0.5">
            Academic performance &amp; gradesheet overview
          </p>
        </div>

        {/* CGPA pill */}
        <div className="flex items-center gap-3 bg-gradient-to-br from-blue-600 to-blue-700 text-white px-6 py-3 rounded-xl shadow-md">
          <div>
            <p className="text-xs font-medium text-blue-200 uppercase tracking-wide">Overall CGPA</p>
            <p className="text-3xl font-extrabold leading-none">{cgpa}</p>
          </div>
          <span className="text-4xl">🎓</span>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm flex items-center gap-2">
          <span>⚠️</span> {error}
        </div>
      )}

      {/* ── Tab bar ── */}
      <div className="flex border-b border-gray-200 gap-1">
        {[
          { key: 'gradesheet', label: '📊 Gradesheet', },
          { key: 'all',        label: '📋 All Results', },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setActiveTab(t.key)}
            className={`px-5 py-2.5 text-sm font-semibold rounded-t-lg border-b-2 transition-colors duration-150 focus:outline-none ${
              activeTab === t.key
                ? 'border-blue-600 text-blue-700 bg-blue-50'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ════════════════════════════════════════
          TAB: GRADESHEET
      ════════════════════════════════════════ */}
      {activeTab === 'gradesheet' && (
        <div className="space-y-6">

          {/* Semester selector */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Select Semester</p>
            <div className="flex flex-wrap gap-2">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                <button
                  key={s}
                  onClick={() => setSemester(s)}
                  className={`w-10 h-10 rounded-lg text-sm font-bold transition-all duration-150 ${
                    semester === s
                      ? 'bg-blue-600 text-white shadow-md scale-105'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Gradesheet card */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            {/* Card header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50">
              <div>
                <h2 className="text-lg font-bold text-gray-800">
                  Semester {semester} — Gradesheet
                </h2>
                {profile && (
                  <p className="text-xs text-gray-500 mt-0.5">
                    {profile.enrollment_no} &bull; {profile.branch}
                  </p>
                )}
              </div>
              {sgpa !== null && (
                <div className="text-right">
                  <p className="text-xs text-gray-500 uppercase tracking-wide">SGPA</p>
                  <p className="text-2xl font-extrabold text-blue-600">{sgpa}</p>
                </div>
              )}
            </div>

            {loadingSheet ? (
              <LoadingSpinner />
            ) : subjects.length === 0 ? (
              <EmptyState message={`No gradesheet available for Semester ${semester}`} />
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-100">
                    <thead className="bg-gray-50">
                      <tr>
                        {['Subject Code', 'Subject Name', 'Credits', 'Marks', 'Grade', 'Grade Points'].map((h) => (
                          <th
                            key={h}
                            className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide"
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {subjects.map((sub, idx) => (
                        <tr
                          key={sub.subject_code || idx}
                          className="hover:bg-gray-50 transition-colors"
                        >
                          <td className="px-6 py-4 text-sm font-mono font-medium text-gray-700 whitespace-nowrap">
                            {sub.subject_code || '—'}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-900 font-medium">
                            {sub.subject_name || '—'}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-600 text-center">
                            {sub.credits ?? '—'}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-700 whitespace-nowrap">
                            {sub.marks_obtained != null && sub.total_marks != null
                              ? `${sub.marks_obtained} / ${sub.total_marks}`
                              : sub.marks_obtained ?? '—'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <GradeBadge grade={sub.grade} />
                          </td>
                          <td className="px-6 py-4 text-sm font-semibold text-gray-700">
                            {sub.grade_points ?? '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* SGPA footer */}
                {sgpa !== null && (
                  <div className="px-6 py-4 bg-gradient-to-r from-blue-50 to-blue-100 border-t border-blue-100 flex items-center justify-between">
                    <p className="text-sm font-semibold text-blue-700">
                      Semester {semester} — SGPA
                    </p>
                    <p className="text-xl font-extrabold text-blue-700">{sgpa}</p>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════
          TAB: ALL RESULTS
      ════════════════════════════════════════ */}
      {activeTab === 'all' && (
        <div className="space-y-5">

          {/* Summary row */}
          {allResults.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                {
                  label: 'Total Exams',
                  value: allResults.length,
                  color: 'text-blue-600',
                  bg: 'bg-blue-50',
                },
                {
                  label: 'Passed',
                  value: allResults.filter((r) => r.pass_fail === 'PASS').length,
                  color: 'text-green-600',
                  bg: 'bg-green-50',
                },
                {
                  label: 'Failed',
                  value: allResults.filter((r) => r.pass_fail === 'FAIL').length,
                  color: 'text-red-600',
                  bg: 'bg-red-50',
                },
                {
                  label: 'Avg. %',
                  value: (() => {
                    const valid = allResults.filter(
                      (r) => r.total_marks && r.marks_obtained != null
                    );
                    if (!valid.length) return '—';
                    const avg =
                      valid.reduce(
                        (sum, r) => sum + (r.marks_obtained / r.total_marks) * 100,
                        0
                      ) / valid.length;
                    return `${avg.toFixed(1)}%`;
                  })(),
                  color: 'text-purple-600',
                  bg: 'bg-purple-50',
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className={`${stat.bg} rounded-xl px-5 py-4 flex flex-col gap-1`}
                >
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    {stat.label}
                  </p>
                  <p className={`text-2xl font-extrabold ${stat.color}`}>{stat.value}</p>
                </div>
              ))}
            </div>
          )}

          {/* Results table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 bg-gray-50">
              <h2 className="text-lg font-bold text-gray-800">All Exam Results</h2>
            </div>

            {allResults.length === 0 ? (
              <EmptyState message="No results published yet" />
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-100">
                  <thead className="bg-gray-50">
                    <tr>
                      {[
                        'Exam Name',
                        'Subject',
                        'Date',
                        'Marks',
                        'Percentage',
                        'Grade',
                        'Status',
                      ].map((h) => (
                        <th
                          key={h}
                          className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 bg-white">
                    {allResults.map((result, idx) => {
                      const pct =
                        result.total_marks && result.marks_obtained != null
                          ? ((result.marks_obtained / result.total_marks) * 100).toFixed(1)
                          : null;
                      const passed = result.pass_fail === 'PASS';
                      const gradeStyle = getGradeStyle(result.grade_letter);

                      return (
                        <tr
                          key={result.result_id || idx}
                          className="hover:bg-gray-50 transition-colors"
                        >
                          <td className="px-6 py-4 text-sm font-semibold text-gray-900 whitespace-nowrap max-w-[200px] truncate">
                            {result.exam_name || '—'}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-600 whitespace-nowrap">
                            {result.subject_name || result.subject_code || '—'}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-600 whitespace-nowrap">
                            {formatDate(result.exam_date || result.result_date)}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-700 font-medium whitespace-nowrap">
                            {result.marks_obtained != null && result.total_marks
                              ? `${result.marks_obtained} / ${result.total_marks}`
                              : '—'}
                          </td>
                          <td className="px-6 py-4 text-sm font-medium whitespace-nowrap">
                            {pct !== null ? (
                              <span
                                className={
                                  parseFloat(pct) >= 75
                                    ? 'text-green-600'
                                    : parseFloat(pct) >= 50
                                    ? 'text-yellow-600'
                                    : 'text-red-600'