import axios from "axios";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/backend/api";

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(
  (config) => {
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("token");
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error),
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      if (typeof window !== "undefined") {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.location.href = "/auth/login";
      }
    }
    return Promise.reject(error);
  },
);

export const authAPI = {
  login: (email, password, role) =>
    api.post("/auth.php?action=login", { email, password, role }),
  register: (data) => api.post("/auth.php?action=register", data),
  logout: () => api.post("/auth.php?action=logout"),
  me: () => api.get("/auth.php?action=me"),
};

export const studentsAPI = {
  getAll: (params) => api.get("/students.php", { params }),
  getById: (id) => api.get(`/students.php?id=${id}`),
  create: (data) => api.post("/students.php", data),
  update: (id, data) => api.put(`/students.php?id=${id}`, data),
  delete: (id) => api.delete(`/students.php?id=${id}`),
  bulkUpload: (formData) =>
    api.post("/students.php?action=bulk-upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
};

export const facultyAPI = {
  getAll: (params) => api.get("/faculty.php", { params }),
  getById: (id) => api.get(`/faculty.php?id=${id}`),
  create: (data) => api.post("/faculty.php", data),
  update: (id, data) => api.put(`/faculty.php?id=${id}`, data),
  delete: (id) => api.delete(`/faculty.php?id=${id}`),
};

export const subjectsAPI = {
  getAll: (params) => api.get("/subjects.php", { params }),
  getById: (id) => api.get(`/subjects.php?id=${id}`),
  create: (data) => api.post("/subjects.php", data),
  update: (id, data) => api.put(`/subjects.php?id=${id}`, data),
  delete: (id) => api.delete(`/subjects.php?id=${id}`),
};

export const examsAPI = {
  getAll: (params) => api.get("/exams.php", { params }),
  getUpcoming: () => api.get("/exams.php?action=upcoming"),
  getQuestions: (examId) =>
    api.get(`/exams.php?action=questions&exam_id=${examId}`),
  create: (data) => api.post("/exams.php?action=create", data),
  createByExaminer: (data) =>
    api.post("/exams.php?action=create-by-examiner", data),
  getMyExams: () => api.get("/exams.php?action=my-exams"),
  getPendingApproval: () => api.get("/exams.php?action=pending-approval"),
  approveExam: (data) => api.post("/exams.php?action=approve", data),
  rejectExam: (data) => api.post("/exams.php?action=reject", data),
  update: (id, data) => api.put(`/exams.php?id=${id}`, data),
  delete: (id) => api.delete(`/exams.php?id=${id}`),
  generatePaper: (data) => api.post("/exams.php?action=generate-paper", data),
};

export const examSessionAPI = {
  start: (examId) =>
    api.post("/exam_session.php?action=start", { exam_id: examId }),
  submit: (data) => api.post("/exam_session.php?action=submit", data),
  saveAnswer: (data) => api.post("/exam_session.php?action=save-answer", data),
  logTabSwitch: (data) =>
    api.post("/exam_session.php?action=log-tab-switch", data),
  autoSubmit: (attemptId) =>
    api.post("/exam_session.php?action=auto-submit", { attempt_id: attemptId }),
  getStatus: (attemptId) =>
    api.get(`/exam_session.php?action=status&attempt_id=${attemptId}`),
};

export const resultsAPI = {
  getAll: (params) => api.get("/results.php", { params }),
  getByStudent: (studentId) => api.get(`/results.php?student_id=${studentId}`),
  store: (data) => api.post("/results.php", data),
  publish: (examId) =>
    api.post(`/results.php?action=publish&exam_id=${examId}`),
  autoGrade: (attemptId) =>
    api.get(`/results.php?action=auto-grade&attempt_id=${attemptId}`),
  autoGradeExam: (examId) =>
    api.post("/results.php?action=auto-grade-exam", { exam_id: examId }),
};

export const attendanceAPI = {
  getAll: (params) => api.get("/attendance.php", { params }),
  mark: (data) => api.post("/attendance.php", data),
};

export const gradesheetAPI = {
  get: (studentId, semester) =>
    api.get(`/gradesheet.php?student_id=${studentId}&semester=${semester}`),
  generate: (data) => api.post("/gradesheet.php", data),
};

export const notificationsAPI = {
  getAll: (unreadOnly = false) =>
    api.get(`/notifications.php?unread_only=${unreadOnly}`),
  markAsRead: (ids) => api.put("/notifications.php", { notification_ids: ids }),
};

export const analyticsAPI = {
  getStudentAnalytics: (data) =>
    api.post("/analytics.php?action=student", data),
  getDepartmentAnalytics: (data) =>
    api.post("/analytics.php?action=department", data),
  getExamAnalytics: (examId) =>
    api.get(`/analytics.php?action=exam&exam_id=${examId}`),
};

export const plagiarismAPI = {
  upload: (formData) =>
    api.post("/plagiarism.php?action=upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  check: (data) => api.post("/plagiarism.php?action=check", data),
  getReports: (params) => api.get("/plagiarism.php", { params }),
  updateReport: (data) => api.put("/plagiarism.php", data),
};

export const adminAPI = {
  getDashboard: () => api.get("/admin.php?action=dashboard"),
  getStats: (params) => api.get("/admin.php?action=stats", { params }),
  getDepartments: () => api.get("/admin.php?action=departments"),
  createDepartment: (data) => api.post("/admin.php?action=departments", data),
  getRooms: (availableOnly = false) =>
    api.get(`/admin.php?action=rooms&available_only=${availableOnly}`),
  createRoom: (data) => api.post("/admin.php?action=rooms", data),
  updateRoom: (id, data) => api.put(`/admin.php?action=rooms&id=${id}`, data),
  getAuditLogs: (params) => api.get("/admin.php?action=audit-logs", { params }),
};

export const dbViewerAPI = {
  getTables: () => api.get("/db_viewer.php?action=tables"),
  getSchema: (table) => api.get(`/db_viewer.php?action=schema&table=${table}`),
  getTableData: (table, page = 1, limit = 20, orderBy = "", order = "ASC") =>
    api.get(
      `/db_viewer.php?action=data&table=${table}&page=${page}&limit=${limit}&order_by=${orderBy}&order=${order}`,
    ),
  getSqlDump: () => api.get("/db_viewer.php?action=sql_dump"),
  getStats: () => api.get("/db_viewer.php?action=stats"),
  search: (table, query, column = "", limit = 20) =>
    api.get(
      `/db_viewer.php?action=search&table=${table}&q=${encodeURIComponent(query)}&column=${column}&limit=${limit}`,
    ),
};

export default api;
