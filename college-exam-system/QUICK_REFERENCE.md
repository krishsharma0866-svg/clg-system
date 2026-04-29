# Quick Reference - College Examination System

## 🚀 Quick Start

### Start Backend (Choose One)
```bash
# Option 1: PHP Built-in Server
cd backend
php -S localhost:8000

# Option 2: XAMPP
# 1. Copy project to C:\xampp\htdocs\
# 2. Start Apache from XAMPP Control Panel
# 3. Access at http://localhost/college-exam-system/backend
```

### Start Frontend
```bash
cd frontend
npm run dev
```

### Start AI Service
```bash
cd ai-service
.\venv\Scripts\activate  # Windows
python app.py
```

---

## 🔐 Demo Login Credentials

| Role | Email | Password | Access Level |
|------|-------|----------|--------------|
| **Admin** | rajesh.admin@college.edu | password123 | Full system access |
| **HOD** | priya.hod@college.edu | password123 | Department management |
| **Faculty** | amit.faculty@college.edu | password123 | Exams, attendance, results |
| **Faculty** | sneha.faculty@college.edu | password123 | Exams, attendance, results |
| **Student** | arjun.student@college.edu | password123 | Take exams, view results |
| **Student** | sneha.student@college.edu | password123 | Take exams, view results |

**All users have the same password: `password123`**

---

## 📊 Available Features

### ✅ 1. Student Management
- **Add Students**: Create individual students or bulk upload via CSV
- **View Students**: Filter by branch, semester
- **Update Students**: Modify semester, section, contact info
- **Delete Students**: Soft delete (deactivate)

**API Endpoint**: `/api/students.php`

**Required Fields for New Student:**
- full_name
- email
- phone
- branch
- semester

**Optional Fields:**
- section (default: "A")
- batch_year (default: current year)
- dob
- guardian_name
- guardian_phone
- password (default: "password123")

---

### ✅ 2. Faculty Management
- **Add Faculty**: Create new faculty members
- **View Faculty**: Filter by department
- **Update Faculty**: Modify designation, experience
- **Delete Faculty**: Soft delete (deactivate)

**API Endpoint**: `/api/faculty.php`

**Required Fields for New Faculty:**
- full_name
- email
- phone
- department
- designation

**Optional Fields:**
- qualification
- experience_years (default: 0)
- password (default: "faculty123")

---

### ✅ 3. Subject Management
- **Add Subjects**: Create subjects with faculty assignment
- **View Subjects**: Filter by department, semester, faculty
- **Update Subjects**: Modify credits, faculty assignment
- **Delete Subjects**: Remove subjects

**API Endpoint**: `/api/subjects.php`

**Required Fields for New Subject:**
- subject_code (must be unique)
- subject_name
- dept_id
- semester
- credits

**Optional Fields:**
- subject_type (default: "THEORY", options: THEORY, PRACTICAL, BOTH)
- faculty_id

---

### ✅ 4. Attendance Management
- **Mark Attendance**: Mark present/absent/late for all students
- **View Attendance**: Filter by student, subject, date range
- **Auto Calculate**: 75% threshold for exam eligibility

**API Endpoint**: `/api/attendance.php`

**Mark Attendance Format:**
```json
{
  "subject_id": 1,
  "date": "2024-02-20",
  "attendance": [
    {"student_id": 1, "status": "PRESENT"},
    {"student_id": 2, "status": "ABSENT"},
    {"student_id": 3, "status": "LATE"}
  ]
}
```

**Status Options**: `PRESENT`, `ABSENT`, `LATE`, `EXCUSED`

**Note**: Only Faculty role can mark attendance

---

### ✅ 5. Exam Management
- **Create Exams**: Schedule exams with date, time, room
- **Conduct Exams**: Online exam with timer
- **Auto-Grade**: MCQ auto-grading with negative marking
- **View Exams**: Filter by status

**API Endpoint**: `/api/exams.php`

**Create Exam Required Fields:**
- subject_id
- exam_name
- exam_type (MID_SEMESTER, END_SEMESTER, QUIZ, ASSIGNMENT)
- exam_date
- start_time
- end_time
- duration_minutes
- room_id
- total_marks

**Optional Fields:**
- negative_marking (default: 0.25)
- instructions

---

### ✅ 6. Question Bank
- **Add Questions**: MCQ, True/False, Short, Long
- **Auto Generate**: Create papers based on difficulty
- **Manage Questions**: Update/delete questions

**API Endpoint**: `/api/questions.php`

**Question Types**: `MCQ`, `TRUE_FALSE`, `SHORT`, `LONG`

---

### ✅ 7. Results & Grading
- **Auto Grade**: MCQ exams graded automatically
- **Manual Grade**: Faculty can grade subjective answers
- **Publish Results**: Make results visible to students
- **Grade Sheets**: Auto-generated semester grade sheets

**API Endpoints**: 
- `/api/results.php`
- `/api/gradesheet.php`

**Grading Scale:**
- O (Outstanding): 90-100
- A+ (Excellent): 80-89
- A (Very Good): 70-79
- B+ (Good): 60-69
- B (Above Average): 50-59
- C (Average): 40-49
- F (Fail): Below 40

---

### ✅ 8. Performance Analytics
- **Student Analytics**: CGPA trends, subject performance
- **Department Analytics**: Overall statistics
- **At-Risk Prediction**: AI-powered student risk assessment
- **Plagiarism Detection**: Automatic similarity checking

**API Endpoint**: Flask AI Service at `http://localhost:5000/api`

---

## 📝 Common API Examples

### Login (Get Token)
```bash
curl -X POST http://localhost:8000/api/auth.php?action=login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@college.edu", "password": "password123"}'
```

### Add Student
```bash
curl -X POST http://localhost:8000/api/students.php \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "full_name": "John Doe",
    "email": "john@college.edu",
    "phone": "9876543299",
    "branch": "CSE",
    "semester": 5
  }'
```

### Add Subject
```bash
curl -X POST http://localhost:8000/api/subjects.php \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "subject_code": "CS601",
    "subject_name": "Machine Learning",
    "dept_id": 1,
    "semester": 6,
    "credits": 4
  }'
```

### Mark Attendance
```bash
curl -X POST http://localhost:8000/api/attendance.php \
  -H "Authorization: Bearer FACULTY_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "subject_id": 1,
    "date": "2024-02-20",
    "attendance": [
      {"student_id": 1, "status": "PRESENT"},
      {"student_id": 2, "status": "PRESENT"},
      {"student_id": 3, "status": "ABSENT"}
    ]
  }'
```

---

## 🧪 Test the APIs

Run the included test script:
```bash
php test_apis.php
```

This will test all major endpoints and show you what's working.

---

## 📁 Database

- **Type**: SQLite (file-based, no server needed)
- **Location**: `database/exam_system.db`
- **Setup**: Already configured with sample data
- **Reset**: Run `php database/setup_sqlite.php`

---

## 🔧 Role Permissions

| Feature | Admin | HOD | Faculty | Examiner | Student |
|---------|-------|-----|---------|----------|---------|
| Manage Students | ✅ | ✅ | ❌ | ❌ | ❌ |
| Manage Faculty | ✅ | ✅ | ❌ | ❌ | ❌ |
| Manage Subjects | ✅ | ✅ | ✅ | ❌ | ❌ |
| Mark Attendance | ❌ | ❌ | ✅ | ❌ | ❌ |
| Create Exams | ✅ | ✅ | ✅ | ❌ | ❌ |
| Add Questions | ❌ | ❌ | ✅ | ❌ | ❌ |
| View Results | ✅ | ✅ | ✅ | ✅ | ✅ (Own) |
| Publish Results | ✅ | ❌ | ❌ | ❌ | ❌ |
| Mark Attendance | ❌ | ❌ | ✅ | ❌ | ❌ |
| Take Exams | ❌ | ❌ | ❌ | ❌ | ✅ |
| View Attendance | ✅ | ✅ | ✅ | ❌ | ✅ (Own) |

---

## 🆘 Troubleshooting

### Cannot connect to backend
- Make sure PHP server is running: `php -S localhost:8000`
- Check if port 8000 is not in use
- Verify `database/exam_system.db` exists

### Login fails
- Check email spelling
- Default password is `password123` for all demo accounts
- Verify database has seed data

### CORS errors
- Backend CORS is configured for `http://localhost:3000`
- Update `backend/middleware/cors.php` if using different frontend URL

### Database errors
- Run `php database/setup_sqlite.php` to recreate database
- Check file permissions for `database/` folder

---

## 📚 Documentation

- **Full API Guide**: `API_USAGE_GUIDE.md`
- **Main README**: `README.md`
- **Database Schema**: `database/01_schema.sql`
- **Seed Data**: `database/06_seed_data.sql`

---

## 🎯 Next Steps

1. **Login** with demo credentials
2. **Add** more students and faculty
3. **Create** subjects for your department
4. **Mark** daily attendance
5. **Schedule** exams
6. **Add** questions to question bank
7. **Conduct** online exams
8. **Publish** results
9. **View** analytics and reports

---

**Need Help?** Check `API_USAGE_GUIDE.md` for detailed API documentation.
