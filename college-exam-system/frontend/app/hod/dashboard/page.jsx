'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { adminAPI } from '../../../utils/api';

export default function HODDashboard() {
  const [stats, setStats] = useState({
    totalFaculty: 0,
    totalStudents: 0,
    activeExams: 0,
    pendingApprovals: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const response = await adminAPI.getDashboard();
      if (response.data.status === 'success') {
        setStats({
          totalFaculty: response.data.data.total_faculty || 0,
          totalStudents: response.data.data.total_students || 0,
          activeExams: response.data.data.total_exams || 0,
          pendingApprovals: 0
        });
      }
    } catch (error) {
      console.error('Failed to load dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="flex justify-center p-8">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">HOD Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-sm text-gray-500 mb-2">Department Faculty</h3>
          <p className="text-3xl font-bold text-blue-600">{stats.totalFaculty}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-sm text-gray-500 mb-2">Department Students</h3>
          <p className="text-3xl font-bold text-green-600">{stats.totalStudents}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-sm text-gray-500 mb-2">Active Exams</h3>
          <p className="text-3xl font-bold text-orange-600">{stats.activeExams}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-sm text-gray-500 mb-2">Pending Approvals</h3>
          <p className="text-3xl font-bold text-red-600">{stats.pendingApprovals}</p>
          <Link href="/hod/approvals" className="text-sm text-blue-600 hover:underline mt-2 inline-block">
            Review →
          </Link>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link href="/hod/department" className="bg-blue-50 border border-blue-200 p-4 rounded-lg hover:bg-blue-100 text-center">
            <div className="text-2xl mb-2">🏢</div>
            <div className="font-medium">Department</div>
          </Link>
          <Link href="/hod/approvals" className="bg-green-50 border border-green-200 p-4 rounded-lg hover:bg-green-100 text-center">
            <div className="text-2xl mb-2">✓</div>
            <div className="font-medium">Approvals</div>
          </Link>
        </div>
      </div>
    </div>
  );
}
