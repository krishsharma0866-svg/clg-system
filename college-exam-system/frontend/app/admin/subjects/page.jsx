'use client';
import { useEffect, useState } from 'react';
import { subjectsAPI } from '../../../utils/api';

export default function AdminSubjects() {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    subjectsAPI.getAll().then(res => {
      if (res.data.status === 'success') setSubjects(res.data.data);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center p-8">Loading...</div>;

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Manage Subjects</h1>
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Code</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Branch</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Semester</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {subjects.length === 0 ? (
              <tr><td colSpan="4" className="px-6 py-8 text-center text-gray-500">No subjects found</td></tr>
            ) : (
              subjects.map(s => (
                <tr key={s.subject_id}>
                  <td className="px-6 py-4 whitespace-nowrap">{s.subject_code}</td>
                  <td className="px-6 py-4 whitespace-nowrap">{s.subject_name}</td>
                  <td className="px-6 py-4 whitespace-nowrap">{s.branch}</td>
                  <td className="px-6 py-4 whitespace-nowrap">{s.semester}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
