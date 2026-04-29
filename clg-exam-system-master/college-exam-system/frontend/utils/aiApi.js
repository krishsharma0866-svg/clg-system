import axios from 'axios';

const FLASK_API_URL = process.env.NEXT_PUBLIC_FLASK_API_URL || 'http://localhost:5000/api';

const aiApi = axios.create({
  baseURL: FLASK_API_URL,
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const gradingAPI = {
  gradeMCQ: (data) => aiApi.post('/grade/mcq', data),
  gradeBulk: (data) => aiApi.post('/grade/bulk', data),
};

export const plagiarismAPI = {
  checkPlagiarism: (data) => aiApi.post('/plagiarism/check', data),
  checkTextPlagiarism: (data) => aiApi.post('/plagiarism/text-check', data),
};

export const analyticsAPI = {
  getStudentAnalytics: (data) => aiApi.post('/analytics/student', data),
  getDepartmentAnalytics: (data) => aiApi.post('/analytics/department', data),
};

export default aiApi;
