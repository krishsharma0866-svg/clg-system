# College Examination System - API Usage Guide

## Base URL
- **Backend API**: `http://localhost:8000` (PHP built-in server)
- **Backend API**: `http://localhost/college-exam-system/backend` (XAMPP)

## Authentication

All protected endpoints require a JWT token in the Authorization header:
```
Authorization: Bearer YOUR_JWT_TOKEN
```

### Login
**POST** `/api/auth.php?action=login`

**Request Body:**
```json
{
  "email": "admin@college.edu",
  "password": "password123"
}
```

**Response:**
```json
{
  "status": "success",
  "data": {
    "token": "eyJ0eXAiOiJKV1Qi...",
    "user": {
      "user_id": 1,
      "full_name": "Rajesh Kumar",
      "email": "rajesh.admin@college.edu",
      "role": "ADMIN"
    }
  },
  "message": "Login successful"
}
```

### Demo Login Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | rajesh.admin@college.edu | password123 |
| HOD | priya.hod@college.edu | password123 |
| Faculty | amit.faculty@college.edu | password123 |
| Faculty | sneha.faculty@college.edu | password123 |
| Student | arjun.student@college.edu | password123 |
| Student | sneha.student@college.edu | password123 |

---

## 1. Student Management

### 1.1 Get All Students
**GET** `/api/students.php`

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `branch` (optional): Filter by branch (e.g., "CSE")
- `semester` (optional): Filter by semester (1-8)
- `id` (optional): Get specific student

**Examples:**
```bash
# Get all students
curl -H "Authorization: Bearer YOUR_TOKEN" http://localhost:8000/api/students.php

# Get students by branch and semester
curl -H "Authorization: Bearer YOUR_TOKEN" "http://localhost:8000/api/students.php?branch=CSE&semester=5"
```

### 1.2 Create Student
**POST** `/api/students.php`

**Headers:** 
- `Authorization: Bearer <token>`
- `Content-Type: application/json`

**Request Body:**
```json
{
  "full_name": "John Doe",
  "email": "john.student@college.edu",
  "phone": "9876543299",
  "branch": "CSE",
  "semester": 5,
  "section": "A",
  "batch_year": 2022,
  "dob": "2000-05-15",
  "guardian_name": "Father Name",
  "guardian_phone": "9876543298",
  "password": "student123"
}
```

**Note:** Default password is `password123` if not provided.

**Example using curl:**
```bash
curl -X POST http://localhost:8000/api/students.php \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "full_name": "John Doe",
    "email": "john.student@college.edu",
    "phone": "9876543299",
    "branch": "CSE",
    "semester": 5,
    "section": "A",
    "batch_year": 2022,
    "password": "student123"
  }'
```

### 1.3 Update Student
**PUT** `/api/students.php?id=STUDENT_ID`

**Headers:** 
- `Authorization: Bearer <token>`
- `Content-Type: application/json`

**Request Body:**
```json
{
  "semester": 6,
  "section": "B",
  "phone": "9876543299"
}
```

### 1.4 Delete Student (Deactivate)
**DELETE** `/api/students.php?id=STUDENT_ID`

**Headers:** `Authorization: Bearer <token>`

### 1.5 Bulk Upload Students
**POST** `/api/students.php?action=bulk-upload`

**Headers:** `Authorization: Bearer <token>`

**Content-Type:** `multipart/form-data`

**Form Data:**
- `csv_file`: CSV file with columns: full_name, email, phone, branch, semester, batch_year

**CSV Format Example:**
```csv
full_name,email,phone,branch,semester,batch_year
John Doe,john@college.edu,9876543299,CSE,5,2022
Jane Smith,jane@college.edu,9876543298,CSE,5,2022
```

---

## 2. Faculty Management

### 2.1 Get All Faculty
**GET** `/api/faculty.php`

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `id` (optional): Get specific faculty
- `department` (optional): Filter by department

**Example:**
```bash
curl -H "Authorization: Bearer YOUR_TOKEN" http://localhost:8000/api/faculty.php
```

### 2.2 Create Faculty
**POST** `/api/faculty.php`

**Headers:** 
- `Authorization: Bearer <token>`
- `Content-Type: application/json`

**Request Body:**
```json
{
  "full_name": "Dr. New Faculty",
  "email": "newfaculty@college.edu",
  "phone": "9876543297",
  "department": "CSE",
  "designation": "Assistant Professor",
  "qualification": "Ph.D",
  "experience_years": 5,
  "password": "faculty123"
}
```

**Note:** Default password is `faculty123` if not provided.

### 2.3 Update Faculty
**PUT** `/api/faculty.php?id=FACULTY_ID`

**Headers:** 
- `Authorization: Bearer <token>`
- `Content-Type: application/json`

**Request Body:**
```json
{
  "designation": "Associate Professor",
  "experience_years": 8
}
```

### 2.4 Delete Faculty (Deactivate)
**DELETE** `/api/faculty.php?id=FACULTY_ID`

**Headers:** `Authorization: Bearer <token>`

---

## 3. Subject Management

### 3.1 Get All Subjects
**GET** `/api/subjects.php`

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `id` (optional): Get specific subject
- `dept_id` (optional): Filter by department ID
- `semester` (optional): Filter by semester
- `faculty_id` (optional): Filter by faculty

**Example:**
```bash
# Get all subjects
curl -H "Authorization: Bearer YOUR_TOKEN" http://localhost:8000/api/subjects.php

# Get subjects for semester 5
curl -H "Authorization: Bearer YOUR_TOKEN" "http://localhost:8000/api/subjects.php?semester=5"
```

### 3.2 Create Subject
**POST** `/api/subjects.php`

**Headers:** 
- `Authorization: Bearer <token>`
- `Content-Type: application/json`

**Request Body:**
```json
{
  "subject_code": "CS501",
  "subject_name": "Artificial Intelligence",
  "dept_id": 1,
  "semester": 5,
  "credits": 4,
  "subject_type": "THEORY",
  "faculty_id": 3
}
```

**Subject Types:** `THEORY`, `PRACTICAL`, `BOTH`

### 3.3 Update Subject
**PUT** `/api/subjects.php?id=SUBJECT_ID`

**Headers:** 
- `Authorization: Bearer <token>`
- `Content-Type: application/json`

**Request Body:**
```json
{
  "subject_name": "Advanced AI",
  "credits": 5,
  "faculty_id": 4
}
```

### 3.4 Delete Subject
**DELETE** `/api/subjects.php?id=SUBJECT_ID`

**Headers:** `Authorization: Bearer <token>`

---

## 4. Attendance Management

### 4.1 Get Attendance Records
**GET** `/api/attendance.php`

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `student_id` (optional): Filter by student
- `subject_id` (optional): Filter by subject
- `from_date` (optional): Start date (YYYY-MM-DD)
- `to_date` (optional): End date (YYYY-MM-DD)

**Example:**
```bash
# Get all attendance
curl -H "Authorization: Bearer YOUR_TOKEN" http://localhost:8000/api/attendance.php

# Get attendance for specific student and subject
curl -H "Authorization: Bearer YOUR_TOKEN" "http://localhost:8000/api/attendance.php?student_id=1&subject_id=1"

# Get attendance for date range
curl -H "Authorization: Bearer YOUR_TOKEN" "http://localhost:8000/api/attendance.php?from_date=2024-01-01&to_date=2024-12-31"
```

### 4.2 Mark Attendance
**POST** `/api/attendance.php`

**Headers:** 
- `Authorization: Bearer <token>`
- `Content-Type: application/json`

**Request Body:**
```json
{
  "subject_id": 1,
  "date": "2024-02-20",
  "remarks": "Regular class",
  "attendance": [
    {
      "student_id": 1,
      "status": "PRESENT"
    },
    {
      "student_id": 2,
      "status": "PRESENT"
    },
    {
      "student_id": 3,
      "status": "ABSENT"
    },
    {
      "student_id": 4,
      "status": "LATE"
    }
  ]
}
```

**Status Values:** `PRESENT`, `ABSENT`, `LATE`, `EXCUSED`

**Complete Example:**
```bash
curl -X POST http://localhost:8000/api/attendance.php \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "subject_id": 1,
    "date": "2024-02-20",
    "remarks": "Regular class",
    "attendance": [
      {"student_id": 1, "status": "PRESENT"},
      {"student_id": 2, "status": "PRESENT"},
      {"student_id": 3, "status": "ABSENT"},
      {"student_id": 4, "status": "PRESENT"},
      {"student_id": 5, "status": "LATE"}
    ]
  }'
```

---

## 5. Exam Management

### 5.1 Get All Exams
**GET** `/api/exams.php`

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `id` (optional): Get specific exam
- `status` (optional): Filter by status (SCHEDULED, ONGOING, COMPLETED, CANCELLED)

### 5.2 Create Exam
**POST** `/api/exams.php?action=create`

**Headers:** 
- `Authorization: Bearer <token>`
- `Content-Type: application/json`

**Request Body:**
```json
{
  "subject_id": 1,
  "exam_name": "Mid Semester Exam - AI",
  "exam_type": "MID_SEMESTER",
  "exam_date": "2024-03-15",
  "start_time": "10:00:00",
  "end_time": "12:00:00",
  "duration_minutes": 120,
  "room_id": 1,
  "total_marks": 100,
  "negative_marking": 0.25,
  "instructions": "No calculators allowed"
}
```

**Exam Types:** `MID_SEMESTER`, `END_SEMESTER`, `QUIZ`, `ASSIGNMENT`

### 5.3 Get Exam Questions
**GET** `/api/exams.php?action=questions&exam_id=EXAM_ID`

**Headers:** `Authorization: Bearer <token>`

### 5.4 Submit Exam
**POST** `/api/exam_session.php?action=submit`

**Headers:** 
- `Authorization: Bearer <token>`
- `Content-Type: application/json`

**Request Body:**
```json
{
  "exam_id": 1,
  "answers": [
    {
      "question_id": 1,
      "answer": "A"
    },
    {
      "question_id": 2,
      "answer": "True"
    },
    {
      "question_id": 3,
      "answer": "Machine learning is a subset of AI"
    }
  ]
}
```

---

## 6. Results Management

### 6.1 Get Results
**GET** `/api/results.php`

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `student_id` (optional): Filter by student
- `exam_id` (optional): Filter by exam

### 6.2 Store Result
**POST** `/api/results.php`

**Headers:** 
- `Authorization: Bearer <token>`
- `Content-Type: application/json`

**Request Body:**
```json
{
  "student_id": 1,
  "exam_id": 1,
  "marks_obtained": 85,
  "total_marks": 100,
  "grade": "A",
  "remarks": "Excellent performance"
}
```

### 6.3 Publish Results
**POST** `/api/results.php?action=publish`

**Headers:** 
- `Authorization: Bearer <token>`
- `Content-Type: application/json`

**Request Body:**
```json
{
  "exam_id": 1
}
```

---

## 7. Grade Sheet

### 7.1 Get Grade Sheet
**GET** `/api/gradesheet.php?student_id=STUDENT_ID`

**Headers:** `Authorization: Bearer <token>`

---

## Sample Workflows

### Workflow 1: Complete Setup for New Semester

```bash
# 1. Login as Admin
curl -X POST http://localhost:8000/api/auth.php?action=login \
  -H "Content-Type: application/json" \
  -d '{"email": "rajesh.admin@college.edu", "password": "password123"}'

# Save the token from response

# 2. Add new subjects
curl -X POST http://localhost:8000/api/subjects.php \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "subject_code": "CS601",
    "subject_name": "Machine Learning",
    "dept_id": 1,
    "semester": 6,
    "credits": 4,
    "faculty_id": 3
  }'

# 3. Add new students
curl -X POST http://localhost:8000/api/students.php \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "full_name": "New Student",
    "email": "newstudent@college.edu",
    "phone": "9876543299",
    "branch": "CSE",
    "semester": 6,
    "password": "student123"
  }'

# 4. Faculty marks attendance
curl -X POST http://localhost:8000/api/attendance.php \
  -H "Authorization: Bearer FACULTY_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "subject_id": 1,
    "date": "2024-02-20",
    "attendance": [
      {"student_id": 1, "status": "PRESENT"},
      {"student_id": 2, "status": "PRESENT"}
    ]
  }'

# 5. Create exam
curl -X POST http://localhost:8000/api/exams.php?action=create \
  -H "Authorization: Bearer FACULTY_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "subject_id": 1,
    "exam_name": "ML Mid Term",
    "exam_type": "MID_SEMESTER",
    "exam_date": "2024-03-15",
    "start_time": "10:00:00",
    "end_time": "12:00:00",
    "duration_minutes": 120,
    "room_id": 1,
    "total_marks": 100
  }'
```

### Workflow 2: Student Takes Exam

```bash
# 1. Student login
curl -X POST http://localhost:8000/api/auth.php?action=login \
  -H "Content-Type: application/json" \
  -d '{"email": "arjun.student@college.edu", "password": "password123"}'

# 2. Get available exams
curl -H "Authorization: Bearer STUDENT_TOKEN" http://localhost:8000/api/exams.php

# 3. Get exam questions
curl -H "Authorization: Bearer STUDENT_TOKEN" "http://localhost:8000/api/exams.php?action=questions&exam_id=1"

# 4. Submit exam
curl -X POST http://localhost:8000/api/exam_session.php?action=submit \
  -H "Authorization: Bearer STUDENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "exam_id": 1,
    "answers": [
      {"question_id": 1, "answer": "A"},
      {"question_id": 2, "answer": "B"}
    ]
  }'

# 5. Check results
curl -H "Authorization: Bearer STUDENT_TOKEN" "http://localhost:8000/api/results.php?student_id=1"
```

---

## Error Responses

All errors follow this format:
```json
{
  "status": "error",
  "data": null,
  "message": "Error description",
  "code": 400
}
```

**Common Error Codes:**
- `400`: Bad Request (validation failed)
- `401`: Unauthorized (invalid/missing token)
- `403`: Forbidden (insufficient permissions)
- `404`: Not Found
- `409`: Conflict (duplicate entry)
- `500`: Internal Server Error

---

## Testing with Postman

1. Import the API endpoints into Postman
2. Create an environment variable `base_url` = `http://localhost:8000`
3. Create a variable `token` for JWT
4. Use the login endpoint to get token
5. Set token in Authorization header: `Bearer {{token}}`

---

## Notes

- All dates should be in `YYYY-MM-DD` format
- Times should be in `HH:MM:SS` format (24-hour)
- Passwords are automatically hashed using bcrypt
- Students are auto-assigned enrollment numbers
- CGPA is automatically calculated via database triggers
- Attendance eligibility threshold is 75%
