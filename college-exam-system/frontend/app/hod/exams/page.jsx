'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { authAPI, examsAPI, resultsAPI } from '../../../utils/api';
import { getUserFromStorage, ROLES } from '../../../utils/auth';

/* ─── helpers ─────────────────────────────────────────────────────────────── */

const fmt = (d) =>
  d
    ? new Date(d).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '—';

const fmtTime = (t) => {
  if (!t) return '—';
  const [h, m] = t.split(':');
  const hour = parseInt(h, 10);
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const display = hour % 12 || 12;
  return `${display}:${m} ${suffix}`;
};

/* ─── Status badge ────────────────────────────────────────────────────────── */

const StatusBadge = ({ status }) => {
  const map = {
    SCHEDULED: 'bg-blue-100 text-blue-800 border-blue-200',
    ONGOING: 'bg-green-100 text-green-800 border-green-200',
    COMPLETED: 'bg-gray-100 text-gray-700 border-gray-200',
    CANCELLED: 'bg-red-100 text-red-800 border-red-200',
    DRAFT: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    PUBLISHED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  };
  const dot = {
    SCHEDULED: 'bg-blue-500',
    ONGOING: 'bg-green-500',
    COMPLETED: 'bg-gray-400',
    CANCELLED: 'bg-red-500',
    DRAFT: 'bg-yellow-500',
    PUBLISHED: 'bg-emerald-500',
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
        map[status] || 'bg-gray-100 text-gray-700 border-gray-200'
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${dot[status] || 'bg-gray-400'}`}
      />
      {status || '—'}
    </span>
  );
};

/* ─── Detail Modal ────────────────────────────────────────────────────────── */

function ExamDetailModal({ exam, results, onClose }) {
  const examResults = results.filter((r) => r.exam_id === exam.exam_id);
  const passCount = examResults.filter((r) => r.pass_fail === 'PASS').length;
  const passRate = examResults.length
    ? Math.round((passCount / examResults.length) * 100)
    : null;
  const avgMarks =
    examResults.length
      ? Math.round(
          examResults.reduce(
            (sum, r) => sum + (parseFloat(r.marks_obtained) || 0),
            0,
          ) / examResults.length,
        )
      : null;

  const infoRows = [
    { label: 'Exam Name', value: exam.exam_name },
    { label: 'Subject', value: exam.subject_name || exam.subject_id },
    { label: 'Faculty', value: exam.faculty_name || exam.created_by_name },
    { label: 'Date', value: fmt(exam.exam_date) },
    { label: 'Start Time', value: fmtTime(exam.start_time) },
    { label: 'Duration', value: exam.duration_minutes ? `${exam.duration_minutes} min` : '—' },
    { label: 'Total Marks', value: exam.total_marks },
    { label: 'Pass Marks', value: exam.pass_marks },
    { label: 'Department', value: exam.department },
    { label: 'Status', value: <StatusBadge status={exam.status} /> },
    { label: 'Easy Qs', value: exam.easy_count ?? '—' },
    { label: 'Medium Qs', value: exam.medium_count ?? '—' },
    { label: 'Hard Qs', value: exam.hard_count ?? '—' },
    { label: 'Created At', value: fmt(exam.created_at) },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between p-6 border-b border-gray-100 flex-shrink-0">
          <div>
            <h2 className="text-xl font-bold text-gray-800">{exam.exam_name}</h2>
            <p className="text-sm text-gray-500 mt-0.5">
              {exam.subject_name || `Subject #${exam.subject_id}`}
              {exam.department && ` · ${exam.department}`}
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-500 transition-colors ml-4 flex-shrink-0"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 p-6 space-y-6">
          {/* Stats strip */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-purple-50 border border-purple-100 rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-purple-600">
                {examResults.length}
              </p>
              <p className="text-xs text-purple-700 mt-1 font-medium">Students</p>
            </div>
            <div className="bg-green-50 border border-green-100 rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-green-600">
                {passRate !== null ? `${passRate}%` : '—'}
              </p>
              <p className="text-xs text-green-700 mt-1 font-medium">Pass Rate</p>
            </div>
            <div className="bg-blue-50 border border-