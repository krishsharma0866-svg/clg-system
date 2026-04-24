'use client';
import { useEffect, useState } from 'react';
import { facultyAPI } from '../../../utils/api';

export default function AdminFaculty() {
  const [faculty, setFaculty] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    facultyAPI.getAll().then(res => {
      if (res.data.status === 'success') setFaculty(res.data.data);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center p-8">Loading...</div>;

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Manage Faculty</h1>
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Department</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Designation</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {faculty.length === 0 ? (
              <tr><td colSpan="4" className="px-6 py-8 text-center text-gray-500">No faculty found</td></tr>
            ) : (
              faculty.map(f => (
                <tr key={f.faculty_id}>
                  <td className="px-6 py-4 whitespace-nowrap">{f.full_name}</td>
                  <td className="px-6 py-4 whitespace-nowrap">{f.email}</td>
                  <td className="px-6 py-4 whitespace-nowrap">{f.department || '-'}</td>
                  <td className="px-6 py-4 whitespace-nowrap">{f.designation || '-'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
