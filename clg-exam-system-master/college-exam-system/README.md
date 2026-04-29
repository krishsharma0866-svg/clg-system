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
│                    PHP REST API (:8000)                        │
│  Authentication │ CRUD │ Business Logic │ SQLite Driver        │
└────────────────────────┬──────────────────────────────────────┘
                         │ SQLite3
┌────────────────────────▼──────────────────────────────────────┐
│                 SQLite Database                                │
│  Tables │ Triggers │ Views │ Procedures                      │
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
│   │   ├── auth/            # Login/Register
│   │   └── page.jsx         # Landing page
│   ├── components/          # Reusable components
│   ├── context/             # Theme context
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
├── database/                 # SQLite
│   ├── 01_schema.sql        # 20 tables
│   ├── 02_sequences.sql     # Sequences
│   ├── 03_views.sql         # Views
│   ├── 04_procedures.sql     # Procedures
│   ├── 05_triggers.sql       # Triggers
│   ├── 06_seed_data.sql      # Sample data
│   └── exam_system.db        # SQLite database file
└── README.md
```

---

## Complete Setup Instructions (XAMPP)

### Prerequisites

1. **XAMPP** (includes Apache, PHP, SQLite support)
2. **Node.js 18+** 
3. **Python 3.9+**
4. **Git** (optional, for version control)

---

### Step 1: Install XAMPP

1. Download XAMPP from https://www.apachefriends.org/
2. Install XAMPP to `C:\xampp` (default location)
3. Open XAMPP Control Panel
4. Start **Apache** module
5. Verify PHP is working by visiting `http://localhost` in your browser

---

### Step 2: Setup SQLite Database

The project uses SQLite (lightweight, no separate database server needed).

1. Open XAMPP Control Panel
2. Click **Shell** button (opens command prompt with PHP in PATH)
3. Navigate to the database folder:
   ```bash
   cd C:\Users\user\Desktop\clg_exam_system\college-exam-system\database
   ```

4. Run the setup script to create the database:
   ```bash
   php setup_sqlite.php
   ```

   This will:
   - Create `exam_system.db` SQLite database
   - Run all SQL files (schema, sequences, views, procedures, triggers, seed data)
   - Insert demo users and sample data

5. Verify the database was created:
   ```bash
   dir exam_system.db
   ```
   You should see the `exam_system.db` file (size > 0 bytes)

---

### Step 3: Configure PHP Backend

1. Navigate to the backend folder:
   ```bash
   cd C:\Users\user\Desktop\clg_exam_system\college-exam-system\backend
   ```

2. Copy the environment file (if not already present):
   ```bash
   copy .env.example .env
   ```

3. The database connection is already configured for SQLite in `config/db_connect.php`. No changes needed.

4. Verify PHP has SQLite3 extension enabled:
   - Open `C:\xampp\php\php.ini`
   - Search for `extension=sqlite3`
   - Ensure it's **not** commented out (no `;` at the start)
   - If you made changes, restart Apache in XAMPP Control Panel

---

### Step 4: Start PHP Backend Server

In the XAMPP Shell, run:

```bash
cd C:\Users\user\Desktop\clg_exam_system\college-exam-system\backend
php -S localhost:8000
```

You should see: `PHP 8.x Development Server (http://localhost:8000) started`

**Keep this terminal open** - the backend server must stay running.

---

### Step 5: Setup Python AI Service

1. Open a **new** Command Prompt or PowerShell window
2. Navigate to the AI service folder:
   ```bash
   cd C:\Users\user\Desktop\clg_exam_system\college-exam-system\ai-service
   ```

3. Create a virtual environment:
   ```bash
   python -m venv venv
   ```

4. Activate the virtual environment:
   ```bash
   venv\Scripts\activate
   ```
   You should see `(venv)` prefix in your prompt.

5. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

6. Copy environment file:
   ```bash
   copy .env.example .env
   ```

7. Start the Flask AI service:
   ```bash
   python app.py
   ```

   You should see: `Running on http://127.0.0.1:5000`

**Keep this terminal open** - the AI service must stay running.

---

### Step 6: Setup Next.js Frontend

1. Open a **new** Command Prompt or PowerShell window
2. Navigate to the frontend folder:
   ```bash
   cd C:\Users\user\Desktop\clg_exam_system\college-exam-system\frontend
   ```

3. Install dependencies:
   ```bash
   npm install
   ```

4. Create environment file:
   ```bash
   copy .env.example .env.local
   ```
   (If `.env.example` doesn't exist, create `.env.local` manually with the content below)

5. Edit `.env.local` and add:
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:8000/api
   NEXT_PUBLIC_FLASK_API_URL=http://localhost:5000/api
   ```

6. Start the Next.js development server:
   ```bash
   npm run dev
   ```

   You should see: `Local: http://localhost:3000`

**Keep this terminal open** - the frontend server must stay running.

---

### Step 7: Access the Application

Open your browser and visit:

| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| PHP API | http://localhost:8000/api |
| Flask AI | http://localhost:5000 |

---

### Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | rajesh.admin@college.edu | password123 |
| HOD | priya.hod@college.edu | password123 |
| Faculty | amit.faculty@college.edu | password123 |
| Student | arjun.student@college.edu | password123 |

---

## Quick Start (All Services)

### Option 1: Manual Start (Recommended for Development)

Open **3 separate terminals**:

**Terminal 1 - PHP Backend:**
```bash
cd C:\Users\user\Desktop\clg_exam_system\college-exam-system\backend
php -S localhost:8000
```

**Terminal 2 - Python AI Service:**
```bash
cd C:\Users\user\Desktop\clg_exam_system\college-exam-system\ai-service
venv\Scripts\activate
python app.py
```

**Terminal 3 - Next.js Frontend:**
```bash
cd C:\Users\user\Desktop\clg_exam_system\college-exam-system\frontend
npm run dev
```

### Option 2: Using Batch File (Windows)

Create a `start_all.bat` file in the project root:

```batch
@echo off
echo Starting College Exam System...

echo Starting PHP Backend...
start "PHP Backend" cmd /k "cd /d %~dp0backend && php -S localhost:8000"

echo Starting Python AI Service...
start "Python AI" cmd /k "cd /d %~dp0ai-service && venv\Scripts\activate && python app.py"

echo Starting Next.js Frontend...
start "Next.js Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"

echo All services started! Check the new windows for status.
pause
```

Double-click `start_all.bat` to start all services at once.

---

## API Documentation

### PHP Backend Endpoints

| Method | Endpoint | Auth | Role | Description |
|--------|----------|------|------|-------------|
| POST | /api/auth.php?action=login | No | All | User login |
| POST | /api/auth.php?action=register | No | All | User registration |
| GET | /api/auth.php?action=me | Yes | All | Get current user |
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
| GET | /api/analytics.php | Yes | All | Get analytics |
| GET | /api/notifications.php | Yes | All | Get notifications |
| GET | /api/admin.php?action=dashboard | Yes | Admin | Admin dashboard stats |

### Python Flask Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/grade/mcq | Grade MCQ exam |
| POST | /api/plagiarism/check | Check for plagiarism |
| POST | /api/analytics/student | Student performance analytics |
| POST | /api/analytics/department | Department analytics |

---

## Environment Variables

### Frontend (.env.local)
```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api
NEXT_PUBLIC_FLASK_API_URL=http://localhost:5000/api
```

### Backend (.env)
```env
DB_HOST=localhost
DB_PORT=1521
DB_SERVICE=XE
DB_USER=system
DB_PASS=oracle
JWT_SECRET=your-super-secret-jwt-key-change-in-production-minimum-32-chars
JWT_EXPIRY=604800
JWT_ALGO=HS256
APP_NAME=College Examination System
APP_VERSION=1.0.0
APP_URL=http://localhost:8000
UPLOAD_PATH=./uploads
UPLOAD_MAX_SIZE=10485760
PASS_HASH_COST=10
NEGATIVE_MARKING=0.25
TAB_SWITCH_THRESHOLD=3
PLAGIARISM_THRESHOLD=70
```

---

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

### Key Triggers
- `TRG_LOGIN_AUDIT` - Log all logins
- `TRG_CGPA_UPDATE` - Auto-update CGPA on result insert
- `TRG_NOTIFY_EXAM_SCHEDULED` - Notify students of new exams
- `TRG_AUTO_LOCK_ATTEMPT` - Flag suspicious exam attempts
- `TRG_PUBLISH_RESULT_NOTIFY` - Notify students of published results
- `TRG_PLIGIARISM_FLAG` - Auto-flag plagiarism cases
- `TRG_ATTENDANCE_ELIGIBILITY` - Update eligibility on attendance change

---

## Security Features

- JWT tokens with 7-day expiry
- bcrypt password hashing (cost factor 10)
- Role-based access control
- SQL injection prevention (prepared statements)
- CORS configuration for frontend origin
- Audit logging for compliance
- Exam lockdown with tab-switch detection

---

## Troubleshooting

### PHP Backend Issues

**Error: "Database file not found"**
- Run `php setup_sqlite.php` in the database folder
- Ensure `exam_system.db` exists in `database/` folder

**Error: "SQLite3 extension not loaded"**
- Open `C:\xampp\php\php.ini`
- Find `;extension=sqlite3` and remove the `;`
- Restart Apache in XAMPP

**Error: "Port 8000 already in use"**
- Kill the process using port 8000 or use a different port:
  ```bash
  php -S localhost:8001
  ```
- Update `NEXT_PUBLIC_API_URL` in `.env.local`

### Python AI Service Issues

**Error: "Module not found"**
- Ensure virtual environment is activated: `venv\Scripts\activate`
- Reinstall dependencies: `pip install -r requirements.txt`

**Error: "Port 5000 already in use"**
- Edit `app.py` and change the port, or kill the process using port 5000

### Frontend Issues

**Error: "Cannot connect to API"**
- Ensure PHP backend is running on port 8000
- Check `NEXT_PUBLIC_API_URL` in `.env.local`
- Restart the Next.js dev server after changing `.env.local`

**Error: "Module not found"**
- Run `npm install` in the frontend folder
- Delete `node_modules` and `package-lock.json`, then run `npm install` again

---

## License

MIT License
