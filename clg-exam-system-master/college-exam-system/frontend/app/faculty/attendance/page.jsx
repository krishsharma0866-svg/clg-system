'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { attendanceAPI, studentsAPI } from '../../../utils/api';
import { requireAuth, ROLES } from '../../../utils/auth';

export default function FacultyAttendancePage() {
  const router = useRouter();
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [branch, setBranch] = useState('CSE');
  const [semester, setSemester] = useState('5');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    if (!requireAuth(router)) return;
    fetchAttendance();
  }, [router, branch, semester, date]);

  const fetchAttendance = async () => {
    try {
      const res = await attendanceAPI.getAll({ branch, semester, date });
      setAttendance(res.data.data || []);
    } catch (err) {
      console.error('Failed to fetch attendance:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleMark = async (studentId, status) => {
    try {
      await attendanceAPI.mark({ student_id: studentId, date, status });
      fetchAttendance();
    } catch (err) {
      console.error('Failed to mark attendance:', err);
    }
  };

  if (loading) return <div className="flex items-center justify-center min-h-[400px]"><div className="animate-spin h-10 w-10 text-blue-600" /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Attendance</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">Mark and track student attendance</p>
      </div>

      <div className="flex gap-4 flex-wrap">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Branch</label>
          <input type="text" value={branch} onChange={(e) => setBranch(e.target.value)} className="input-field" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Semester</label>
          <select value={semester} onChange={(e) => setSemester(e.target.value)} className="input-field">
            {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Semester {s}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Date</label>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input-field" />
        </div>
      </div>

      <div className="card overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 dark:bg-gray-800">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Student</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Enrollment</th>
              <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
            {attendance.length === 0 ? (
              <tr><td colSpan="3" className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">No students found for selected filters</td></tr>
            ) : (
              attendance.map(a => (
                <tr key={a.student_id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                  <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">{a.student_name}</td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{a.enrollment_no}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-center gap-2">
                      <button onClick={() => handleMark(a.student_id, 'PRESENT')} className={`px-3 py-1 rounded text-sm font-medium ${a.status === 'PRESENT' ? 'bg-green-600 text-white' : 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'}`}>Present</button>
                      <button onClick={() => handleMark(a.student_id, 'ABSENT')} className={`px-3 py-1 rounded text-sm font-medium ${a.status === 'ABSENT' ? 'bg-red-600 text-white' : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'}`}>Absent</button>
                    </div>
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
