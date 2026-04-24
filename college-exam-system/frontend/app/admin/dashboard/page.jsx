'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { adminAPI } from '../../../utils/api';

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalStudents: 0,
    totalFaculty: 0,
    totalExams: 0,
    activeSubjects: 0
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
          totalStudents: response.data.data.total_students || 0,
          totalFaculty: response.data.data.total_faculty || 0,
          totalExams: response.data.data.total_exams || 0,
          activeSubjects: response.data.data.total_subjects || 0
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
      <h1 className="text-3xl font-bold">Admin Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-sm text-gray-500 mb-2">Total Students</h3>
          <p className="text-3xl font-bold text-blue-600">{stats.totalStudents}</p>
          <Link href="/admin/students" className="text-sm text-blue-600 hover:underline mt-2 inline-block">
            Manage →
          </Link>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-sm text-gray-500 mb-2">Total Faculty</h3>
          <p className="text-3xl font-bold text-green-600">{stats.totalFaculty}</p>
          <Link href="/admin/faculty" className="text-sm text-blue-600 hover:underline mt-2 inline-block">
            Manage →
          </Link>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-sm text-gray-500 mb-2">Total Exams</h3>
          <p className="text-3xl font-bold text-orange-600">{stats.totalExams}</p>
          <Link href="/admin/exams" className="text-sm text-blue-600 hover:underline mt-2 inline-block">
            Manage →
          </Link>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-sm text-gray-500 mb-2">Active Subjects</h3>
          <p className="text-3xl font-bold text-purple-600">{stats.activeSubjects}</p>
          <Link href="/admin/subjects" className="text-sm text-blue-600 hover:underline mt-2 inline-block">
            Manage →
          </Link>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <Link href="/admin/students" className="bg-blue-50 border border-blue-200 p-4 rounded-lg hover:bg-blue-100 text-center">
            <div className="text-2xl mb-2">👨‍🎓</div>
            <div className="font-medium">Students</div>
          </Link>
          <Link href="/admin/faculty" className="bg-green-50 border border-green-200 p-4 rounded-lg hover:bg-green-100 text-center">
            <div className="text-2xl mb-2">👨‍🏫</div>
            <div className="font-medium">Faculty</div>
          </Link>
          <Link href="/admin/subjects" className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg hover:bg-yellow-100 text-center">
            <div className="text-2xl mb-2">📚</div>
            <div className="font-medium">Subjects</div>
          </Link>
          <Link href="/admin/exams" className="bg-purple-50 border border-purple-200 p-4 rounded-lg hover:bg-purple-100 text-center">
            <div className="text-2xl mb-2">📝</div>
            <div className="font-medium">Exams</div>
          </Link>
          <Link href="/admin/rooms" className="bg-pink-50 border border-pink-200 p-4 rounded-lg hover:bg-pink-100 text-center">
            <div className="text-2xl mb-2">🏫</div>
            <div className="font-medium">Rooms</div>
          </Link>
        </div>
      </div>
    </div>
  );
}
