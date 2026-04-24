# College Examination & Result Management System

A comprehensive, production-ready web application that fully digitizes and automates the entire examination lifecycle — from scheduling to grading, result publication, performance analytics, and plagiarism detection.

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 14 (React/JavaScript) |
| AI/ML Service | Python Flask |
| Backend API | PHP 8+ |
| Database | SQLite (via XAMPP) |
| Styling | TailwindCSS |

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                    Next.js Frontend (:3000)                     │
│  Student │ Faculty │ Admin │ HOD dashboards + Exam interface     │
└────────────────────────┬──────────────────────────────────────┘
                         │ REST API
┌────────────────────────▼──────────────────────────────────────┐
│               XAMPP Apache + PHP (:80)                         │
│  Authentication │ CRUD │ Business Logic │ SQLite3              │
└────────────────────────┬──────────────────────────────────────┘
                         │ SQLite3
┌────────────────────────▼──────────────────────────────────────┐
│                   SQLite Database                              │
│  Tables │ Triggers │ Views │ Stored in exam_system.db        │
└───────────────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────────────────┐
│              Python Flask AI Service (:5000)                   │
│  MCQ Auto-Grader │ Plagiarism Detector │ Analytics │ Risk     │
└────────────────────────────────────────────────────────────────┘
```

## Features

### Module 1: Authentication & Role Management
- JWT-based stateless authentication
- 5 roles: Student, Faculty, Examiner, Admin, HOD
- bcrypt password hashing
- Session tracking with audit logs

### Module 2: Profile Management
- Student/Faculty CRUD operations
- Bulk CSV upload for students
- CGPA auto-calculation via triggers

### Module 3: Exam Scheduling
- Conflict detection (same branch+semester+slot)
- Room capacity validation
- Auto-notification to students

### Module 4: Question Bank
- MCQ/True-False/Short/Long questions
- Difficulty-based auto paper generation
- Rich text support

### Module 5: Online Exam Conduction
- Fullscreen lockdown mode
- Tab-switch detection
- Auto-submit on timer expiry
- Question palette navigation

### Module 6: Auto-Grading (AI Service)
- MCQ answer comparison
- Negative marking support
- Per-question analytics

### Module 7: Plagiarism Detection (AI Service)
- PDF text extraction
- TF-IDF vectorization
- Cosine similarity matrix
- 70% threshold flagging

### Module 8: Performance Analytics (AI Service)
- CGPA trend analysis
- Subject radar charts
- At-risk prediction (Logistic Regression)
- Department-wide statistics

### Module 9: Result Publication
- Draft/Published workflow
- Auto CGPA recalculation
- Grade sheet generation

### Module 10: Attendance & Eligibility
- Bulk attendance marking
- 75% eligibility threshold
- Auto-notification for low attendance

## Project Structure

```
college-exam-system/
├── frontend/                 # Next.js Application
│   ├── app/
│   │   ├── student/         # Student pages
│   │   ├── faculty/         # Faculty pages
│   │   ├── admin/           # Admin pages
│   │   ├── hod/             # HOD pages
│   │   └── auth/            # Login/Register
│   ├── components/          # Reusable components
│   ├── utils/               # API clients, auth helpers
│   └── styles/              # Global CSS
├── backend/                  # PHP REST API
│   ├── config/              # DB config, constants
│   ├── middleware/           # JWT, CORS, role check
│   ├── api/                 # All API endpoints
│   └── uploads/             # File uploads
├── ai-service/               # Python Flask
│   ├── routes/              # API blueprints
│   ├── services/            # Business logic
│   ├── models/              # ML models
│   └── utils/               # PDF extraction, NLP
├── database/                 # SQLite Database
│   ├── exam_system.db       # SQLite database file
│   ├── 01_schema.sql        # 20 tables
│   ├── 02_sequences.sql     # Auto-increment sequences
│   ├── 03_views.sql         # 4 views
│   ├── 04_procedures.sql     # 6+ procedures
│   ├── 05_triggers.sql       # 7+ triggers
│   ├── 06_seed_data.sql      # Sample data
│   └── setup_sqlite.php      # Database setup script
└── README.md
```

## Setup Instructions

### Prerequisites

1. **XAMPP (with PHP 8+)**
   ```bash
   # Download from https://www.apachefriends.org/
   # Install XAMPP
   # Start Apache and MySQL from XAMPP Control Panel
   # Note: MySQL is optional, we use SQLite
   ```

2. **Python 3.9+**
   ```bash
   python -m venv venv
   .\venv\Scripts\activate     # Windows
   source venv/bin/activate    # Linux/Mac
   ```

3. **Node.js 18+**
   ```bash
   node -v  # Should be 18+
   ```

### Step 1: Database Setup (SQLite)

The project uses SQLite, which requires no separate database server installation.

```bash
cd database

# The database file exam_system.db is already included
# If you need to reset/recreate the database:
php setup_sqlite.php
```

### Step 2: XAMPP Backend Setup

**Option A: Using XAMPP htdocs (Recommended)**

1. Copy the project to XAMPP htdocs folder:
   ```bash
   # Windows default path:
   # C:\xampp\htdocs\
   
   # Copy college-exam-system folder to htdocs
   ```

2. Start Apache from XAMPP Control Panel

3. Access the backend at: `http://localhost/college-exam-system/backend/router.php`

**Option B: Using PHP Built-in Server**

```bash
cd backend

# Start PHP server
php -S localhost:8000
```

### Step 3: Python AI Service Setup

```bash
cd ai-service

# Create virtual environment
python -m venv venv

# Activate virtual environment
.\venv\Scripts\activate     # Windows
source venv/bin/activate    # Linux/Mac

# Install dependencies
pip install -r requirements.txt

# Train risk model (optional)
python models/train_risk_model.py

# Start Flask server
python app.py
```

### Step 4: Next.js Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

### Step 5: Access the Application

| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| PHP API (XAMPP) | http://localhost/college-exam-system/backend/router.php |
| PHP API (Built-in) | http://localhost:8000 |
| Flask AI | http://localhost:5000 |

### Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | rajesh.admin@college.edu | password123 |
| HOD | priya.hod@college.edu | password123 |
| Faculty | amit.faculty@college.edu | password123 |
| Student | arjun.student@college.edu | password123 |

## API Documentation

### PHP Backend Endpoints

| Method | Endpoint | Auth | Role | Description |
|--------|----------|------|------|-------------|
| POST | /api/auth.php?action=login | No | All | User login |
| POST | /api/auth.php?action=register | No | All | User registration |
| GET | /api/students.php | Yes | Admin | List students |
| POST | /api/students.php | Yes | Admin | Create student |
| POST | /api/students.php?action=bulk-upload | Yes | Admin | Bulk CSV upload |
| GET | /api/exams.php | Yes | All | List exams |
| POST | /api/exams.php?action=create | Yes | Faculty | Schedule exam |
| GET | /api/exams.php?action=questions | Yes | Student | Get exam questions |
| POST | /api/exam_session.php?action=submit | Yes | Student | Submit exam |
| POST | /api/results.php | Yes | Faculty | Store result |
| POST | /api/results.php?action=publish | Yes | Admin | Publish results |
| GET | /api/gradesheet.php | Yes | All | Get grade sheet |
| POST | /api/attendance.php | Yes | Faculty | Mark attendance |
| GET | /api/plagiarism.php | Yes | Examiner | Get plagiarism reports |

### Python Flask Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/grade/mcq | Grade MCQ exam |
| POST | /api/plagiarism/check | Check for plagiarism |
| POST | /api/analytics/student | Student performance analytics |
| POST | /api/analytics/department | Department analytics |

## Environment Variables

### Frontend (.env.local)
```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api
# Or for XAMPP: http://localhost/college-exam-system/backend/api
NEXT_PUBLIC_FLASK_API_URL=http://localhost:5000/api
```

### Backend
No environment variables needed. Database configuration is in `backend/config/db_connect.php`

## Database Schema

### Main Tables (20)
- USERS, SESSIONS, STUDENTS, FACULTY
- DEPARTMENTS, SUBJECTS, ROOMS
- EXAMS, QUESTION_BANK, EXAM_QUESTIONS
- EXAM_ATTEMPTS, STUDENT_ANSWERS
- RESULTS, GRADE_SHEETS
- ATTENDANCE, EXAM_ELIGIBILITY
- PLAGIARISM_REPORTS, EXAM_ANALYTICS
- NOTIFICATIONS, DISCIPLINARY_FLAGS, AUDIT_LOGS

The database uses SQLite and is stored in `database/exam_system.db`. All SQL scripts in the `database/` folder are compatible with SQLite.

### Key Procedures
- `GENERATE_EXAM_PAPER` - Auto-generate question papers
- `CALCULATE_GRADE` - Calculate grade from marks
- `CALCULATE_CGPA` - Recalculate student CGPA
- `GENERATE_GRADE_SHEET` - Generate semester grade sheet
- `CHECK_EXAM_ELIGIBILITY` - Check attendance eligibility
- `CHECK_PROMOTION_ELIGIBILITY` - Check promotion criteria

### Key Triggers
- `TRG_LOGIN_AUDIT` - Log all logins
- `TRG_CGPA_UPDATE` - Auto-update CGPA on result insert
- `TRG_NOTIFY_EXAM_SCHEDULED` - Notify students of new exams
- `TRG_AUTO_LOCK_ATTEMPT` - Flag suspicious exam attempts
- `TRG_PUBLISH_RESULT_NOTIFY` - Notify students of published results
- `TRG_PLIGIARISM_FLAG` - Auto-flag plagiarism cases
- `TRG_ATTENDANCE_ELIGIBILITY` - Update eligibility on attendance change

## Security Features

- JWT tokens with 7-day expiry
- bcrypt password hashing (cost factor 10)
- Role-based access control
- SQL injection prevention (SQLite prepared statements)
- CORS configuration for frontend origin
- Audit logging for compliance
- Exam lockdown with tab-switch detection

## Performance Optimizations

- SQLite indexes on frequently queried columns
- Connection management
- Bulk operations support
- Pagination in list endpoints

## License

MIT License
