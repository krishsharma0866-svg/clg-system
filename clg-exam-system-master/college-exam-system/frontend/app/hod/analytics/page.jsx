'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { examsAPI, analyticsAPI } from '../../../utils/api';
import { requireAuth, ROLES } from '../../../utils/auth';

export default function HODAnalyticsPage() {
  const router = useRouter();
  const [analytics, setAnalytics] = useState(null);
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!requireAuth(router)) return;
    fetchData();
  }, [router]);

  const fetchData = async () => {
    try {
      const [examsRes, analyticsRes] = await Promise.all([
        examsAPI.getAll(),
        analyticsAPI.getDepartmentAnalytics({}),
      ]);
      setExams(examsRes.data.data || []);
      setAnalytics(analyticsRes.data.data);
    } catch (err) {
      console.error('Failed to fetch data:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="flex items-center justify-center min-h-[400px]"><div className="animate-spin h-10 w-10 text-blue-600" /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Department Analytics</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">Overview of department performance</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card p-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">Total Exams</p>
          <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{exams.length}</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">Approved</p>
          <p className="text-2xl font-bold text-green-600 dark:text-green-400">{exams.filter(e => e.approval_status === 'APPROVED').length}</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">Pending</p>
          <p className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">{exams.filter(e => e.approval_status === 'PENDING').length}</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">Pass Rate</p>
          <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">{analytics?.pass_rate || 0}%</p>
        </div>
      </div>

      {analytics?.branch_stats && (
        <div className="card p-6">
          <h2 className="text-lg font-bold mb-4 text-gray-900 dark:text-white">Branch-wise Performance</h2>
          <div className="space-y-4">
            {analytics.branch_stats.map(b => (
              <div key={b.branch} className="flex items-center gap-4">
                <span className="w-16 text-sm font-medium text-gray-700 dark:text-gray-300">{b.branch}</span>
                <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-4">
                  <div className="bg-emerald-600 h-4 rounded-full" style={{ width: `${b.pass_rate}%` }} />
                </div>
                <span className="text-sm text-gray-600 dark:text-gray-400">{b.pass_rate}% pass</span>
                <span className="text-sm font-medium text-gray-900 dark:text-white w-16">{b.student_count} students</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">All Exams</h2>
        </div>
        <table className="w-full">
          <thead className="bg-gray-50 dark:bg-gray-800">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Exam</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Subject</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Branch/Sem</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Date</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Approval</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
            {exams.length === 0 ? (
              <tr><td colSpan="5" className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">No exams found</td></tr>
            ) : (
              exams.map(exam => (
                <tr key={exam.exam_id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                  <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">{exam.exam_name}</td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{exam.subject_name}</td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{exam.branch} / Sem {exam.semester}</td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{exam.exam_date}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      exam.approval_status === 'APPROVED' ? 'bg-green-100 text-green-800' :
                      exam.approval_status === 'PENDING' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-red-100 text-red-800'
                    }`}>{exam.approval_status}</span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
