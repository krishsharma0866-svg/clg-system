'use client';

import { useEffect, useState } from 'react';
import { attendanceAPI } from '../../../utils/api';

export default function StudentAttendance() {
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterSubject, setFilterSubject] = useState('all');

  useEffect(() => {
    loadAttendance();
  }, []);

  const loadAttendance = async () => {
    try {
      const response = await attendanceAPI.getAll();
      if (response.data.status === 'success') {
        setAttendance(response.data.data);
      }
    } catch (error) {
      console.error('Failed to load attendance:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredAttendance = filterSubject === 'all'
    ? attendance
    : attendance.filter(a => a.subject_name === filterSubject);

  const getUniqueSubjects = () => {
    const subjects = [...new Set(attendance.map(a => a.subject_name))];
    return subjects;
  };

  const calculateSubjectAttendance = (subject) => {
    const records = attendance.filter(a => a.subject_name === subject);
    if (records.length === 0) return { percentage: 0, present: 0, total: 0 };
    const present = records.filter(r => r.status === 'P').length;
    return {
      percentage: Math.round((present / records.length) * 100),
      present,
      total: records.length
    };
  };

  const calculateOverallAttendance = () => {
    if (attendance.length === 0) return { percentage: 0, present: 0, total: 0 };
    const present = attendance.filter(a => a.status === 'P').length;
    return {
      percentage: Math.round((present / attendance.length) * 100),
      present,
      total: attendance.length
    };
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleDateString('en-IN');
  };

  if (loading) {
    return <div className="flex justify-center p-8">Loading...</div>;
  }

  const overall = calculateOverallAttendance();
  const subjects = getUniqueSubjects();

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Attendance</h1>
        <select
          value={filterSubject}
          onChange={(e) => setFilterSubject(e.target.value)}
          className="border border-gray-300 rounded px-3 py-2"
        >
          <option value="all">All Subjects</option>
          {subjects.map(subject => (
            <option key={subject} value={subject}>{subject}</option>
          ))}
        </select>
      </div>

      {/* Overall Attendance */}
      <div className={`bg-white p-6 rounded-lg shadow ${
        overall.percentage >= 75 ? 'border-l-4 border-green-500' : 'border-l-4 border-red-500'
      }`}>
        <h3 className="text-sm text-gray-500 mb-2">Overall Attendance</h3>
        <div className="flex items-center gap-4">
          <p className={`text-5xl font-bold ${
            overall.percentage >= 75 ? 'text-green-600' : 'text-red-600'
          }`}>
            {overall.percentage}%
          </p>
          <div className="text-sm text-gray-600">
            <p>{overall.present} present out of {overall.total} classes</p>
            {overall.percentage < 75 && (
              <p className="text-red-600 font-semibold mt-1">
                ⚠️ Below minimum 75% requirement
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Subject-wise Attendance */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold mb-4">Subject-wise Attendance</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {subjects.map(subject => {
            const stats = calculateSubjectAttendance(subject);
            return (
              <div key={subject} className="border rounded-lg p-4">
                <h3 className="font-medium mb-2">{subject}</h3>
                <div className={`text-3xl font-bold ${
                  stats.percentage >= 75 ? 'text-green-600' : 'text-red-600'
                }`}>
                  {stats.percentage}%
                </div>
                <div className="text-sm text-gray-600 mt-1">
                  {stats.present}/{stats.total} classes
                </div>
                <div className="mt-2 bg-gray-200 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full ${
                      stats.percentage >= 75 ? 'bg-green-600' : 'bg-red-600'
                    }`}
                    style={{ width: `${Math.min(stats.percentage, 100)}%` }}
                  ></div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Attendance Records */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="p-4 border-b">
          <h2 className="text-xl font-semibold">Attendance Records</h2>
        </div>
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Subject</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Time</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredAttendance.length === 0 ? (
              <tr>
                <td colSpan="4" className="px-6 py-8 text-center text-gray-500">
                  No attendance records found
                </td>
              </tr>
            ) : (
              filteredAttendance
                .sort((a, b) => new Date(b.attendance_date) - new Date(a.attendance_date))
                .map((record) => (
                  <tr key={record.attendance_id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {formatDate(record.attendance_date)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">{record.subject_name}</td>
                    <td className="px-6 py-4 whitespace-nowrap">{record.session || '-'}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs font-semibold rounded ${
                        record.status === 'P' ? 'bg-green-100 text-green-800' :
                        record.status === 'A' ? 'bg-red-100 text-red-800' :
                        'bg-yellow-100 text-yellow-800'
                      }`}>
                        {record.status === 'P' ? 'Present' : 
                         record.status === 'A' ? 'Absent' : 'Late'}
                      </span>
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
