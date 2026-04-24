'use client';

import { useEffect, useState } from 'react';

export default function ExaminerReports() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadReports();
  }, []);

  const loadReports = async () => {
    try {
      setReports([]);
    } catch (error) {
      console.error('Failed to load reports:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="flex justify-center p-8">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Reports</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold mb-2">Plagiarism Summary</h3>
          <p className="text-sm text-gray-600 mb-4">Generate comprehensive plagiarism report</p>
          <button className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 w-full">
            Generate Report
          </button>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold mb-2">Tab Switch Analysis</h3>
          <p className="text-sm text-gray-600 mb-4">Analyze tab switching patterns</p>
          <button className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 w-full">
            Generate Report
          </button>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold mb-2">Exam Integrity Report</h3>
          <p className="text-sm text-gray-600 mb-4">Overall exam integrity analysis</p>
          <button className="bg-purple-600 text-white px-4 py-2 rounded hover:bg-purple-700 w-full">
            Generate Report
          </button>
        </div>
      </div>
    </div>
  );
}
