'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { analyticsAPI, examsAPI } from '../../../utils/api';
import { requireAuth, ROLES } from '../../../utils/auth';

export default function FacultyAnalyticsPage() {
  const router = useRouter();
  const [analytics, setAnalytics] = useState(null);
  const [exams, setExams] = useState([]);
  const [selectedExam, setSelectedExam] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!requireAuth(router)) return;
    fetchExams();
  }, [router]);

  useEffect(() => {
    if (selectedExam) fetchAnalytics();
  }, [selectedExam]);

  const fetchExams = async () => {
    try {
      const res = await examsAPI.getAll();
      setExams(res.data.data || []);
    } catch (err) {
      console.error('Failed to fetch exams:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAnalytics = async () => {
    try {
      const res = await analyticsAPI.getExamAnalytics(selectedExam);
      setAnalytics(res.data.data);
    } catch (err) {
      console.error('Failed to fetch analytics:', err);
    }
  };

  if (loading) return <div className="flex items-center justify-center min-h-[400px]"><div className="animate-spin h-10 w-10 text-blue-600" /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Exam Analytics</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">View performance analytics and statistics</p>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Select Exam</label>
        <select value={selectedExam} onChange={(e) => setSelectedExam(e.target.value)} className="input-field max-w-xs">
          <option value="">Select Exam</option>
          {exams.map(e => <option key={e.exam_id} value={e.exam_id}>{e.exam_name}</option>)}
        </select>
      </div>

      {analytics && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="card p-4">
              <p className="text-sm text-gray-500 dark:text-gray-400">Average Score</p>
              <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{analytics.average_score || 0}%</p>
            </div>
            <div className="card p-4">
              <p className="text-sm text-gray-500 dark:text-gray-400">Pass Rate</p>
              <p className="text-2xl font-bold text-green-600 dark:text-green-400">{analytics.pass_rate || 0}%</p>
            </div>
            <div className="card p-4">
              <p className="text-sm text-gray-500 dark:text-gray-400">Highest Score</p>
              <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">{analytics.highest_score || 0}</p>
            </div>
            <div className="card p-4">
              <p className="text-sm text-gray-500 dark:text-gray-400">Total Attempts</p>
              <p className="text-2xl font-bold text-orange-600 dark:text-orange-400">{analytics.total_attempts || 0}</p>
            </div>
          </div>

          <div className="card p-6">
            <h2 className="text-lg font-bold mb-4 text-gray-900 dark:text-white">Difficulty Analysis</h2>
            <div className="space-y-3">
              {analytics.difficulty_stats?.map(d => (
                <div key={d.difficulty} className="flex items-center gap-4">
                  <span className="w-20 text-sm font-medium text-gray-700 dark:text-gray-300">{d.difficulty}</span>
                  <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-4">
                    <div className="bg-blue-600 h-4 rounded-full" style={{ width: `${d.success_rate}%` }} />
                  </div>
                  <span className="text-sm text-gray-600 dark:text-gray-400">{d.success_rate}% success</span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {!selectedExam && (
        <div className="card p-12 text-center">
          <p className="text-gray-500 dark:text-gray-400">Select an exam to view analytics</p>
        </div>
      )}
    </div>
  );
}
