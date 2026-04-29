'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { examsAPI } from '../../../utils/api';
import { requireRole, ROLES } from '../../../utils/auth';

/* ─── helpers ─────────────────────────────────────────────────────────── */
function parseExamDateTime(exam) {
  if (!exam.exam_date) return null;
  const dateStr = exam.exam_date.split('T')[0];
  const timeStr = exam.start_time || '00:00:00';
  return new Date(`${dateStr}T${timeStr}`);
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-IN', {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
  });
}

function formatTime(timeStr) {
  if (!timeStr) return '—';
  try {
    const [h, m] = timeStr.split(':').map(Number);
    const d = new Date();
    d.setHours(h, m, 0, 0);
    return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
  } catch {
    return timeStr;
  }
}

function getExamStatus(exam) {
  const start = parseExamDateTime(exam);
  if (!start) return 'unknown';
  const now  = new Date();
  const end  = new Date(start.getTime() + (exam.duration_minutes || 180) * 60000);
  if (now < start) return 'upcoming';
  if (now >= start && now <= end) return 'live';
  return 'past';
}

function isStartable(exam) {
  const start = parseExamDateTime(exam);
  if (!start) return false;
  const now   = new Date();
  const diff  = (start - now) / 60000; // minutes
  const end   = new Date(start.getTime() + (exam.duration_minutes || 180) * 60000);
  return now <= end && diff <= 15;
}

function formatCountdown(ms) {
  if (ms <= 0) return '00:00:00';
  const totalSec = Math.floor(ms / 1000);
  const days  = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins  = Math.floor((totalSec % 3600) / 60);
  const secs  = totalSec % 60;
  if (days > 0) return `${days}d ${String(hours).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m`;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/* ─── status badge ────────────────────────────────────────────────────── */
function StatusBadge({ status, examStatus }) {
  const map = {
    live:     { bg: 'bg-green-100',  text: 'text-green-700',  border: 'border-green-200',  label: '🟢 Live Now' },
    upcoming: { bg: 'bg-blue-100',   text: 'text-blue-700',   border: 'border-blue-200',   label: '🕐 Upcoming' },
    past:     { bg: 'bg-gray-100',   text: 'text-gray-600',   border: 'border-gray-200',   label: '✓ Completed' },
    unknown:  { bg: 'bg-yellow-100', text: 'text-yellow-700', border: 'border-yellow-200', label: '⚠ Unknown' },
  };
  const s = map[examStatus] || map.unknown;
  // also show API status
  const apiLabel = status ? ` · ${status}` : '';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${s.bg} ${s.text} ${s.border}`}>
      {s.label}{apiLabel}
    </span>
  );
}

/* ─── Countdown display ───────────────────────────────────────────────── */
function CountdownTimer({ examStart }) {
  const [remaining, setRemaining] = useState(examStart - Date.now());

  useEffect(() => {
    const id = setInterval(() => {
      const r = examStart - Date.now();
      setRemaining(r);
      if (r <= 0) clearInterval(id);
    }, 1000);
    return () => clearInterval(id);
  }, [examStart]);

  if (remaining <= 0) {
    return <span className="text-green-600 font-bold text-sm">Starting now!</span>;
  }

  const urgent = remaining < 15 * 60 * 1000; // < 15 min
  return (
    <div className={`flex items-center gap-1.5 ${urgent ? 'text-orange-600' : 'text-blue-600'}`}>
      <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
      <span className={`font-mono font-bold text-sm ${urgent ? 'animate-pulse' : ''}`}>
        {formatCountdown(remaining)}
      </span>
      {urgent && <span className="text-xs font-semibold">(Soon!)</span>}
    </div>
  );
}

/* ─── Info chip ───────────────────────────────────────────────────────── */
function Chip({ icon, label }) {
  return (
    <span className="inline-flex items-center gap-1 bg-gray-100 text-gray-600 px-2.5 py-1 rounded-lg text-xs font-medium">
      <span>{icon}</span> {label}
    </span>
  );
}

/* ─── Exam card – upcoming ─────────────────────────────────────────────── */
function UpcomingExamCard({ exam }) {
  const start      = parseExamDateTime(exam);
  const examStatus = getExamStatus(exam);
  const startable  = isStartable(exam);
  const isLive     = examStatus === 'live';

  return (
    <div className={`relative bg-white rounded-2xl border overflow-hidden shadow-sm transition-all hover:shadow-md ${
      isLive ? 'border-green-300 ring-2 ring-green-100' : 'border-gray-100'
    }`}>
      {/* Top color strip */}
      <div className={`h-1.5 w-full ${isLive ? 'bg-green-500' : 'bg-blue-600'}`} />

      <div className="p-5 space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-gray-900 text-base leading-snug truncate" title={exam.exam_name}>
              {exam.exam_name || 'Untitled Exam'}
            </h3>
            <p className="text-sm text-blue-600 font-medium mt-0.5 truncate">
              {exam.subject_name || exam.subject_code || '—'}
            </p>
          </div>
          <StatusBadge status={exam.status} examStatus={examStatus} />
        </div>

        {/* Info chips */}
        <div className="flex flex-wrap gap-2">
          <Chip icon="📅" label={formatDate(exam.exam_date)} />
          <Chip icon="⏰" label={formatTime(exam.start_time)} />
          {exam.duration_minutes && <Chip icon="⏱" label={`${exam.duration_minutes} min`} />}
          {exam.room_name && <Chip icon="🏫" label={exam.room_name} />}
          {exam.exam_type && <Chip icon="📝" label={exam.exam_type} />}
        </div>

        {/* Countdown + action */}
        <div className="flex items-center justify-between gap-3 pt-1 border-t border-gray-100">
          <div>
            {start && examStatus === 'upcoming' && (
              <div className="text-xs text-gray-500 mb-0.5">Starts in</div>
            )}
            {start && examStatus === 'upcoming' && <CountdownTimer examStart={start.getTime()} />}
            {isLive && (
              <span className="text-green-600 font-bold text-sm animate-pulse">● Exam is Live!</span>
            )}
          </div>

          {startable || isLive ? (
            <Link
              href={`/student/exam/${exam.exam_id}`}
              className="inline-flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white font-semibold text-sm px-4 py-2 rounded-xl shadow transition-all active:scale-95"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Start Exam
            </Link>
          ) : (
            <button
              disabled
              title="Available 15 minutes before exam start"
              className="inline-flex items-center gap-2 bg-gray-100 text-gray-400 font-semibold text-sm px-4 py-2 rounded-xl cursor-not-allowed border border-gray-200"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
              Not Yet
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ─── Past exam row ────────────────────────────────────────────────────── */
function PastExamRow({ exam, idx }) {
  return (
    <tr className="hover:bg-gray-50 transition-colors">
      <td className="px-5 py-4 text-sm text-gray-400 font-mono">{idx + 1}</td>
      <td className="px-5 py-4">
        <p className="text-sm font-semibold text-gray-900">{exam.exam_name || '—'}</p>
        <p className="text-xs text-blue-500 mt-0.5">{exam.subject_name || exam.subject_code || '—'}</p>
      </td>
      <td className="px-5 py-4 text-sm text-gray-600 whitespace-nowrap">{formatDate(exam.exam_date)}</td>
      <td className="px-5 py-4 text-sm text-gray-600 whitespace-nowrap">{formatTime(exam.start_time)}</td>
      <td className="px-5 py-4 text-sm text-gray-600 whitespace-nowrap">
        {exam.duration_minutes ? `${exam.duration_minutes} min` : '—'}
      </td>
      <td className="px-5 py-4 text-sm text-gray-600">{exam.room_name || '—'}</td>
      <td className="px-5 py-4">
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-gray-100 text-gray-600 border border-gray-200">
          ✓ Done
        </span>
      </td>
    </tr>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   PAGE
═══════════════════════════════════════════════════════════════════════════ */
export default function StudentExamsPage() {
  const router = useRouter();
  const [exams, setExams]         = useState([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState('');
  const [now, setNow]             = useState(Date.now());

  /* refresh "now" every minute so card statuses re-evaluate */
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!requireRole([ROLES.STUDENT], router)) return;
    loadExams();
  }, []);

  const loadExams = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await examsAPI.getUpcoming();
      if (res.data?.status === 'success') {
        setExams(res.data.data || []);
      } else {
        setError(res.data?.message || 'Failed to load exams.');
      }
    } catch (err) {
      console.error('Exams error:', err);
      setError('Could not load exams. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  /* partition exams */
  const upcoming = exams.filter(e => {
    const s = getExamStatus(e);
    return s === 'upcoming' || s === 'live';
  }).sort((a, b) => {
    const da = parseExamDateTime(a);
    const db = parseExamDateTime(b);
    return (da || 0) - (db || 0);
  });

  const past = exams.filter(e => getExamStatus(e) === 'past')
    .sort((a, b) => {
      const da = parseExamDateTime(a);
      const db = parseExamDateTime(b);
      return (db || 0) - (da || 0);
    });

  const liveCount = upcoming.filter(e => getExamStatus(e) === 'live').length;

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-64 gap-3">
        <div className="w-10 h-10 border-4 border-blue-100 border-t-blue-600 rounded-full animate-spin" />
        <p className="text-gray-400 text-sm">Loading your exams…</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">

      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">My Exams</h1>
          <p className="text-gray-500 text-sm mt-1">
            {upcoming.length} upcoming &bull; {past.length} past
            {liveCount > 0 && (
              <span className="ml-2 text-green-600 font-semibold animate-pulse">
                ● {liveCount} Live!
              </span>
            )}
          </p>
        </div>
        <button
          onClick={loadExams}
          className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 shadow-sm text-sm font-medium transition-all"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Refresh
        </button>
      </div>

      {/* ── Error ── */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm flex items-center gap-2">
          <span>⚠️</span> {error}
          <button onClick={loadExams} className="ml-auto underline text-red-600">Retry</button>
        </div>
      )}

      {/* ── Legend ── */}
      <div className="bg-blue-50 border border-blue-100 rounded-xl px-5 py-3 text-sm text-blue-700 flex flex-wrap items-center gap-3">
        <span className="font-semibold">ℹ️ Note:</span>
        <span>The <strong>"Start Exam"</strong> button activates within <strong>15 minutes</strong> of exam start time.</span>
      </div>

      {/* ════════════════════════════════════════
          UPCOMING / LIVE
      ════════════════════════════════════════ */}
      <section className="space-y-4">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-bold text-gray-900">
            Upcoming &amp; Live Exams
          </h2>
          {upcoming.length > 0 && (
            <span className="bg-blue-600 text-white text-xs font-bold px-2.5 py-0.5 rounded-full">
              {upcoming.length}
            </span>
          )}
        </div>

        {upcoming.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm py-16 flex flex-col items-center gap-3 text-center">
            <span className="text-5xl">🎉</span>
            <p className="text-gray-700 font-semibold">No upcoming exams</p>
            <p className="text-gray-400 text-sm">Enjoy your free time! Exams will appear here when scheduled.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {upcoming.map(exam => (
              <UpcomingExamCard key={exam.exam_id} exam={exam} />
            ))}
          </div>
        )}
      </section>

      {/* ════════════════════════════════════════
          PAST EXAMS
      ════════════════════════════════════════ */}
      {past.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold text-gray-900">Past Exams</h2>
            <span className="bg-gray-200 text-gray-600 text-xs font-bold px-2.5 py-0.5 rounded-full">
              {past.length}
            </span>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-100">
                <thead className="bg-gray-50/80">
                  <tr>
                    {['#','Exam','Date','Time','Duration','Room','Status'].map(h => (
                      <th key={h} className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 bg-white">
                  {past.map((exam, idx) => (
                    <PastExamRow key={exam.exam_id || idx} exam={exam} idx={idx} />
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
