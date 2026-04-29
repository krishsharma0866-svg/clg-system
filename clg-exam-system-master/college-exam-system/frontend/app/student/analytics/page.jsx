'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { analyticsAPI } from '../../../utils/api';
import { requireRole, ROLES } from '../../../utils/auth';

export default function StudentAnalyticsPage() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!requireRole(ROLES.STUDENT, { push: () => {} })) return;
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    try {
      const res = await analyticsAPI.getStudentAnalytics({});
      if (res.data.status === 'success') {
        setAnalytics(res.data.data);
      }
    } catch (error) {
      console.error('Failed to load analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="flex justify-center p-8"><div className="text-gray-500 dark:text-gray-400">Loading...</div></div>;

  if (!analytics) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Performance Analytics</h1>
        <div className="card p-12 text-center">
          <p className="text-gray-500 dark:text-gray-400">No analytics data available</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Performance Analytics</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">Track your academic progress</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card p-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">CGPA</p>
          <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{analytics.cgpa || 'N/A'}</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">SGPA</p>
          <p className="text-2xl font-bold text-green-600 dark:text-green-400">{analytics.sgpa || 'N/A'}</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">Attendance</p>
          <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">{analytics.attendance_percentage || 0}%</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">Exams Taken</p>
          <p className="text-2xl font-bold text-orange-600 dark:text-orange-400">{analytics.exams_taken || 0}</p>
        </div>
      </div>

      {analytics.subject_performance && (
        <div className="card p-6">
          <h2 className="text-lg font-bold mb-4 text-gray-900 dark:text-white">Subject-wise Performance</h2>
          <div className="space-y-4">
            {analytics.subject_performance.map(sp => (
              <div key={sp.subject_id} className="flex items-center gap-4">
                <span className="w-40 text-sm font-medium text-gray-700 dark:text-gray-300 truncate">{sp.subject_name}</span>
                <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-4">
                  <div className="bg-blue-600 h-4 rounded-full transition-all" style={{ width: `${sp.percentage}%` }} />
                </div>
                <span className="text-sm font-medium text-gray-900 dark:text-white w-16 text-right">{sp.percentage}%</span>
                <span className="text-sm font-bold text-gray-900 dark:text-white w-8">{sp.grade}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {analytics.grade_trend && (
        <div className="card p-6">
          <h2 className="text-lg font-bold mb-4 text-gray-900 dark:text-white">Grade Trend</h2>
          <div className="flex items-end gap-2 h-40">
            {analytics.grade_trend.map((g, idx) => (
              <div key={idx} className="flex-1 flex flex-col items-center gap-1">
                <span className="text-xs text-gray-600 dark:text-gray-400">{g.grade}</span>
                <div className="w-full bg-blue-600 rounded-t" style={{ height: `${(g.score / 100) * 100}%` }} />
                <span className="text-xs text-gray-500 dark:text-gray-400 truncate w-full text-center">{g.exam_name?.substring(0, 8)}...</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
