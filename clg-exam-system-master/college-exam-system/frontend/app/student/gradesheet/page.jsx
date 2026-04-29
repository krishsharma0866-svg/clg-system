'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { gradesheetAPI } from '../../../utils/api';
import { requireRole, ROLES, getUserFromStorage } from '../../../utils/auth';

export default function StudentGradesheetPage() {
  const [gradesheet, setGradesheet] = useState(null);
  const [loading, setLoading] = useState(false);
  const [semester, setSemester] = useState('');
  const user = getUserFromStorage();

  useEffect(() => {
    if (!requireRole(ROLES.STUDENT, { push: () => {} })) return;
    if (user?.semester) setSemester(user.semester.toString());
  }, []);

  const loadGradesheet = async () => {
    if (!semester) return;
    setLoading(true);
    try {
      const res = await gradesheetAPI.get(user?.user_id, semester);
      if (res.data.status === 'success') {
        setGradesheet(res.data.data);
      }
    } catch (error) {
      console.error('Failed to load gradesheet:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async () => {
    if (!semester) return;
    setLoading(true);
    try {
      const res = await gradesheetAPI.generate({ semester });
      if (res.data.status === 'success') {
        setGradesheet(res.data.data);
      }
    } catch (error) {
      console.error('Failed to generate gradesheet:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Gradesheet</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">View and generate your gradesheet</p>
      </div>

      <div className="flex gap-4 items-end">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Semester</label>
          <select value={semester} onChange={(e) => setSemester(e.target.value)} className="input-field">
            <option value="">Select Semester</option>
            {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Semester {s}</option>)}
          </select>
        </div>
        <button onClick={loadGradesheet} disabled={!semester || loading} className="btn-primary disabled:opacity-50">
          {loading ? 'Loading...' : 'View Gradesheet'}
        </button>
        <button onClick={handleGenerate} disabled={!semester || loading} className="btn-secondary disabled:opacity-50">
          Generate
        </button>
      </div>

      {gradesheet && (
        <>
          <div className="card p-6">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">Gradesheet - Semester {gradesheet.semester}</h2>
                <p className="text-sm text-gray-500 dark:text-gray-400">{gradesheet.student_name} | {gradesheet.enrollment_no}</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-500 dark:text-gray-400">SGPA</p>
                <p className="text-3xl font-bold text-blue-600 dark:text-blue-400">{gradesheet.sgpa}</p>
              </div>
            </div>

            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-800">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Subject Code</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Subject Name</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Credits</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Grade</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Grade Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {gradesheet.subjects?.map(s => (
                  <tr key={s.subject_id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                    <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">{s.subject_code}</td>
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{s.subject_name}</td>
                    <td className="px-4 py-3 text-center text-gray-700 dark:text-gray-300">{s.credits}</td>
                    <td className="px-4 py-3 text-center">
                      <span className="font-bold text-gray-900 dark:text-white">{s.grade}</span>
                    </td>
                    <td className="px-4 py-3 text-center text-gray-700 dark:text-gray-300">{s.grade_points}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-gray-50 dark:bg-gray-800 font-bold">
                <tr>
                  <td colSpan="2" className="px-4 py-3 text-gray-900 dark:text-white">Total</td>
                  <td className="px-4 py-3 text-center text-gray-900 dark:text-white">{gradesheet.total_credits}</td>
                  <td className="px-4 py-3"></td>
                  <td className="px-4 py-3 text-center text-gray-900 dark:text-white">{gradesheet.total_grade_points}</td>
                </tr>
              </tfoot>
            </table>
          </div>

          {gradesheet.cgpa && (
            <div className="card p-6 text-center">
              <p className="text-lg text-gray-600 dark:text-gray-400">Cumulative GPA (CGPA)</p>
              <p className="text-4xl font-bold text-blue-600 dark:text-blue-400 mt-2">{gradesheet.cgpa}</p>
            </div>
          )}
        </>
      )}

      {!gradesheet && semester && !loading && (
        <div className="card p-12 text-center">
          <p className="text-gray-500 dark:text-gray-400">No gradesheet found for selected semester</p>
        </div>
      )}
    </div>
  );
}
