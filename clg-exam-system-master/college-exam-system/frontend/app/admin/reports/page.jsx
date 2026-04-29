'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { adminAPI, analyticsAPI } from '../../../utils/api';
import { requireRole, ROLES } from '../../../utils/auth';

export default function AdminReportsPage() {
  const router = useRouter();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!requireRole(ROLES.ADMIN, { push: () => {} })) return;
    fetchReports();
  }, [router]);

  const fetchReports = async () => {
    try {
      const [statsRes, deptRes] = await Promise.all([
        adminAPI.getDashboard(),
        analyticsAPI.getDepartmentAnalytics({}),
      ]);
      if (statsRes.data.status === 'success') setStats(statsRes.data.data);
    } catch (err) {
      console.error('Failed to fetch reports:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="flex items-center justify-center min-h-[400px]"><div className="animate-spin h-10 w-10 text-blue-600" /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Reports & Analytics</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">System-wide reports and statistics</p>
      </div>

      {stats && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="card p-4">
              <p className="text-sm text-gray-500 dark:text-gray-400">Total Students</p>
              <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{stats.stats?.students || 0}</p>
            </div>
            <div className="card p-4">
              <p className="text-sm text-gray-500 dark:text-gray-400">Total Faculty</p>
              <p className="text-2xl font-bold text-green-600 dark:text-green-400">{stats.stats?.faculty || 0}</p>
            </div>
            <div className="card p-4">
              <p className="text-sm text-gray-500 dark:text-gray-400">Total Exams</p>
              <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">{stats.stats?.exams || 0}</p>
            </div>
            <div className="card p-4">
              <p className="text-sm text-gray-500 dark:text-gray-400">Upcoming Exams</p>
              <p className="text-2xl font-bold text-orange-600 dark:text-orange-400">{stats.stats?.upcoming_exams || 0}</p>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="card p-6">
              <h2 className="text-lg font-bold mb-4 text-gray-900 dark:text-white">Department Statistics</h2>
              {stats.departments?.map(d => (
                <div key={d.department} className="flex justify-between py-2 border-b border-gray-200 dark:border-gray-700">
                  <span className="text-gray-700 dark:text-gray-300">{d.department}</span>
                  <span className="font-medium text-gray-900 dark:text-white">{d.student_count} students</span>
                </div>
              ))}
            </div>

            <div className="card p-6">
              <h2 className="text-lg font-bold mb-4 text-gray-900 dark:text-white">Exam Statistics</h2>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Scheduled</span>
                  <span className="font-medium text-blue-600">{stats.stats?.scheduled_exams || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Completed</span>
                  <span className="font-medium text-green-600">{stats.stats?.completed_exams || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Pending Results</span>
                  <span className="font-medium text-orange-600">{stats.stats?.pending_results || 0}</span>
                </div>
              </div>
            </div>
          </div>

          {stats.top_students && stats.top_students.length > 0 && (
            <div className="card p-6">
              <h2 className="text-lg font-bold mb-4 text-gray-900 dark:text-white">Top Performers</h2>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {stats.top_students.map((s, idx) => (
                  <div key={idx} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-sm">
                      {idx + 1}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-gray-900 dark:text-white">{s.name}</p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">{s.enrollment_no}</p>
                    </div>
                    <span className="font-bold text-blue-600 dark:text-blue-400">CGPA: {s.cgpa}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
