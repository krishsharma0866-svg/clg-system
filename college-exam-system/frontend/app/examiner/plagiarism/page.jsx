'use client';

import { useEffect, useState } from 'react';
import { plagiarismAPI, examsAPI } from '../../../utils/api';

export default function ExaminerPlagiarism() {
  const [reports, setReports] = useState([]);
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selectedExam, setSelectedExam] = useState('');
  const [file, setFile] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [reportsRes, examsRes] = await Promise.all([
        plagiarismAPI.getReports(),
        examsAPI.getAll()
      ]);
      
      if (reportsRes.data.status === 'success') {
        setReports(reportsRes.data.data);
      }
      if (examsRes.data.status === 'success') {
        setExams(examsRes.data.data);
      }
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file || !selectedExam) {
      alert('Please select an exam and file');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('exam_id', selectedExam);

      const response = await plagiarismAPI.check(formData);
      if (response.data.status === 'success') {
        alert('Plagiarism check completed');
        loadData();
        setFile(null);
        setSelectedExam('');
      }
    } catch (error) {
      alert('Failed to check plagiarism');
    } finally {
      setUploading(false);
    }
  };

  const updateStatus = async (reportId, newStatus) => {
    try {
      const response = await plagiarismAPI.updateReport(reportId, { status: newStatus });
      if (response.data.status === 'success') {
        alert('Status updated');
        loadData();
      }
    } catch (error) {
      alert('Failed to update status');
    }
  };

  if (loading) {
    return <div className="flex justify-center p-8">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Plagiarism Detection</h1>

      {/* Upload Form */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold mb-4">Check Plagiarism</h2>
        <form onSubmit={handleUpload} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Select Exam</label>
            <select
              value={selectedExam}
              onChange={(e) => setSelectedExam(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded"
              required
            >
              <option value="">Choose exam...</option>
              {exams.map(exam => (
                <option key={exam.exam_id} value={exam.exam_id}>
                  {exam.exam_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Upload Answer Sheet (PDF)</label>
            <input
              type="file"
              accept=".pdf"
              onChange={handleFileChange}
              className="w-full px-3 py-2 border border-gray-300 rounded"
              required
            />
          </div>

          <button
            type="submit"
            disabled={uploading}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50"
          >
            {uploading ? 'Checking...' : 'Check Plagiarism'}
          </button>
        </form>
      </div>

      {/* Plagiarism Reports */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="p-4 border-b">
          <h2 className="text-xl font-semibold">Plagiarism Reports</h2>
        </div>
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Report ID</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Exam</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Similarity</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {reports.length === 0 ? (
              <tr>
                <td colSpan="5" className="px-6 py-8 text-center text-gray-500">
                  No reports found
                </td>
              </tr>
            ) : (
              reports.map((report) => (
                <tr key={report.report_id}>
                  <td className="px-6 py-4 whitespace-nowrap">#{report.report_id}</td>
                  <td className="px-6 py-4 whitespace-nowrap">{report.exam_name || 'N/A'}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`font-semibold ${
                      report.similarity_score > 50 ? 'text-red-600' : 
                      report.similarity_score > 30 ? 'text-yellow-600' : 'text-green-600'
                    }`}>
                      {report.similarity_score?.toFixed(1)}%
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 text-xs font-semibold rounded ${
                      report.status === 'FLAGGED' ? 'bg-red-100 text-red-800' :
                      report.status === 'CLEARED' ? 'bg-green-100 text-green-800' :
                      report.status === 'ACTION_TAKEN' ? 'bg-purple-100 text-purple-800' :
                      'bg-yellow-100 text-yellow-800'
                    }`}>
                      {report.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap space-x-2">
                    {report.status === 'PENDING' && (
                      <>
                        <button
                          onClick={() => updateStatus(report.report_id, 'CLEARED')}
                          className="text-green-600 hover:underline text-sm"
                        >
                          Clear
                        </button>
                        <button
                          onClick={() => updateStatus(report.report_id, 'FLAGGED')}
                          className="text-red-600 hover:underline text-sm"
                        >
                          Flag
                        </button>
                      </>
                    )}
                    {report.status === 'FLAGGED' && (
                      <button
                        onClick={() => updateStatus(report.report_id, 'ACTION_TAKEN')}
                        className="text-purple-600 hover:underline text-sm"
                      >
                        Take Action
                      </button>
                    )}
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
