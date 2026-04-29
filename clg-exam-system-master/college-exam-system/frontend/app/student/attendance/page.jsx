'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { attendanceAPI } from '../../../utils/api';
import { requireRole, ROLES } from '../../../utils/auth';

export default function StudentAttendancePage() {
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!requireRole(ROLES.STUDENT, { push: () => {} })) return;
    loadAttendance();
  }, []);

  const loadAttendance = async () => {
    try {
      const res = await attendanceAPI.getAll();
      if (res.data.status === 'success') {
        setAttendance(res.data.data || []);
      }
    } catch (error) {
      console.error('Failed to load attendance:', error);
    } finally {
      setLoading(false);
    }
  };

  const getAttendanceColor = (percentage) => {
    if (percentage >= 75) return 'text-green-600 dark:text-green-400';
    if (percentage >= 60) return 'text-yellow-600 dark:text-yellow-400';
    return 'text-red-600 dark:text-red-400';
  };

  const getAttendanceBg = (percentage) => {
    if (percentage >= 75) return 'bg-green-600';
    if (percentage >= 60) return 'bg-yellow-600';
    return 'bg-red-600';
  };

  if (loading) return <div className="flex justify-center p-8"><div className="text-gray-500 dark:text-gray-400">Loading...</div></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Attendance</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">View your attendance record</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {attendance.length === 0 ? (
          <div className="card p-12 text-center col-span-full">
            <p className="text-gray-500 dark:text-gray-400">No attendance records found</p>
          </div>
        ) : (
          attendance.map(a => (
            <div key={a.subject_id} className="card p-6">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">{a.subject_name}</h3>
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500 dark:text-gray-400">Present:</span>
                  <span className="font-medium text-green-600 dark:text-green-400">{a.present_days}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500 dark:text-gray-400">Absent:</span>
                  <span className="font-medium text-red-600 dark:text-red-400">{a.absent_days}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500 dark:text-gray-400">Total:</span>
                  <span className="font-medium text-gray-900 dark:text-white">{a.total_days}</span>
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-500 dark:text-gray-400">Percentage</span>
                    <span className={`font-bold ${getAttendanceColor(a.percentage)}`}>{a.percentage}%</span>
                  </div>
                  <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3">
                    <div className={`${getAttendanceBg(a.percentage)} h-3 rounded-full transition-all`} style={{ width: `${a.percentage}%` }} />
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
