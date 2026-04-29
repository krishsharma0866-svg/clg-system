# College Examination System - Complete Setup Guide

This guide will walk you through setting up and running the complete College Examination System on your Windows machine using XAMPP.

---

## System Requirements

- **OS**: Windows 10/11
- **RAM**: Minimum 4GB (8GB recommended)
- **Disk Space**: 2GB free space
- **Internet**: Required for initial package downloads

---

## Step 1: Install XAMPP

### 1.1 Download XAMPP
1. Visit https://www.apachefriends.org/download.html
2. Download the Windows version (PHP 8.x)
3. Run the installer

### 1.2 Install XAMPP
1. Run the downloaded installer
2. Select components: **Apache**, **PHP**, **phpMyAdmin** (optional)
3. Install to default location: `C:\xampp`
4. Complete the installation

### 1.3 Start Apache
1. Open **XAMPP Control Panel** from Start Menu
2. Click **Start** next to **Apache**
3. Apache should turn green when running
4. Open browser and visit `http://localhost` to verify

### 1.4 Enable SQLite3 Extension
1. In XAMPP Control Panel, click **Config** next to Apache → **PHP (php.ini)**
2. Press `Ctrl+F` and search for `extension=sqlite3`
3. If there's a `;` before it, remove the `;` to uncomment it
4. Save the file (`Ctrl+S`)
5. **Stop** and **Start** Apache again in XAMPP Control Panel

---

## Step 2: Install Node.js

### 2.1 Download Node.js
1. Visit https://nodejs.org/
2. Download the **LTS** version (v18 or higher)
3. Run the installer and follow the prompts

### 2.2 Verify Installation
Open Command Prompt and run:
```bash
node -v
npm -v
```
You should see version numbers (e.g., `v18.17.0` and `9.8.1`)

---

## Step 3: Install Python

### 3.1 Download Python
1. Visit https://www.python.org/downloads/
2. Download Python 3.9 or higher
3. **IMPORTANT**: During installation, check **"Add Python to PATH"**
4. Complete the installation

### 3.2 Verify Installation
Open Command Prompt and run:
```bash
python --version
pip --version
```
You should see version numbers.

---

## Step 4: Setup the Database

### 4.1 Open XAMPP Shell
1. In XAMPP Control Panel, click **Shell** button
2. A command prompt window will open

### 4.2 Navigate to Database Folder
```bash
cd C:\Users\user\Desktop\clg_exam_system\college-exam-system\database
```

### 4.3 Run Database Setup
```bash
php setup_sqlite.php
```

You should see output like:
```
Creating tables...
Tables created successfully.
Inserting seed data...
Seed data inserted successfully.
Database setup complete!
  Users: 18
  Students: 10
  Faculty: 6
  Exams: 6
  Questions: 10
```

### 4.4 Verify Database
```bash
dir exam_system.db
```
You should see the file with size > 0 bytes (approximately 100-200KB).

---

## Step 5: Setup PHP Backend

### 5.1 Verify Backend Configuration
The backend is already configured for SQLite. No changes needed to `db_connect.php`.

### 5.2 Start PHP Backend
In the XAMPP Shell, run:
```bash
cd C:\Users\user\Desktop\clg_exam_system\college-exam-system\backend
php -S localhost:8000
```

You should see:
```
PHP 8.x.x Development Server (http://localhost:8000) started
```

**Keep this window open!** The backend server must stay running.

### 5.3 Test Backend
Open browser and visit: `http://localhost:8000/api/auth.php?action=me`
You should see a JSON response (likely an auth error since we're not logged in, which is expected).

---

## Step 6: Setup Python AI Service

### 6.1 Open New Command Prompt
Open a **new** Command Prompt window (don't close the XAMPP Shell).

### 6.2 Navigate to AI Service Folder
```bash
cd C:\Users\user\Desktop\clg_exam_system\college-exam-system\ai-service
```

### 6.3 Create Virtual Environment
```bash
python -m venv venv
```
This will create a `venv` folder (takes ~30 seconds).

### 6.4 Activate Virtual Environment
```bash
venv\Scripts\activate
```
You should see `(venv)` prefix in your prompt.

### 6.5 Install Dependencies
```bash
pip install -r requirements.txt
```
This will install Flask, scikit-learn, numpy, pandas, etc. (takes 2-5 minutes).

### 6.6 Start AI Service
```bash
python app.py
```

You should see:
```
 * Running on http://127.0.0.1:5000
 * Running on http://0.0.0.0:5000
```

**Keep this window open!** The AI service must stay running.

### 6.7 Test AI Service
Open browser and visit: `http://localhost:5000/health`
You should see:
```json
{"status": "healthy", "service": "AI/ML Service", "version": "1.0.0"}
```

---

## Step 7: Setup Next.js Frontend

### 7.1 Open New Command Prompt
Open a **new** Command Prompt window.

### 7.2 Navigate to Frontend Folder
```bash
cd C:\Users\user\Desktop\clg_exam_system\college-exam-system\frontend
```

### 7.3 Install Dependencies
```bash
npm install
```
This will install Next.js, React, TailwindCSS, etc. (takes 2-5 minutes).

### 7.4 Setup Environment Variables
Check if `.env.local` exists:
```bash
dir .env.local
```

If it doesn't exist, create it:
```bash
copy .env.example .env.local
```

Verify the content of `.env.local`:
```
NEXT_PUBLIC_API_URL=http://localhost:8000/api
NEXT_PUBLIC_FLASK_API_URL=http://localhost:5000/api
```

### 7.5 Start Frontend Server
```bash
npm run dev
```

You should see:
```
  ▲ Next.js 14.0.4
  - Local:  http://localhost:3000
  - Ready in 2.xs
```

**Keep this window open!** The frontend server must stay running.

---

## Step 8: Access the Application

### 8.1 Open Browser
Visit: **http://localhost:3000**

### 8.2 You Should See
- A beautiful landing page with:
  - "College Examination System" header
  - Role cards (Student, Faculty, HOD, Admin)
  - Login/Register buttons
  - Features section
  - Dark/Light mode toggle

### 8.3 Login with Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | rajesh.admin@college.edu | password123 |
| HOD | priya.hod@college.edu | password123 |
| Faculty | amit.faculty@college.edu | password123 |
| Student | arjun.student@college.edu | password123 |

### 8.4 Register a New Account
1. Click "Register" on the landing page
2. Select your role
3. Fill in the form
4. Click "Register"
5. You'll be redirected to login

---

## Quick Start (Using Batch File)

### Option 1: Run All Services at Once

1. Double-click `start_all.bat` in the project root folder
2. Three windows will open:
   - PHP Backend (Port 8000)
   - Python AI Service (Port 5000)
   - Next.js Frontend (Port 3000)
3. Wait for all services to start (~30 seconds)
4. Open browser: http://localhost:3000

### Option 2: Stop All Services

1. Double-click `stop_all.bat` in the project root folder
2. All running services will be terminated

---

## Troubleshooting

### Problem: "Database file not found"
**Solution**: Run `php setup_sqlite.php` in the database folder.

### Problem: "Port 8000 already in use"
**Solution**: 
1. Find and kill the process:
   ```bash
   netstat -ano | findstr :8000
   taskkill /PID <PID> /F
   ```
2. Or use a different port: `php -S localhost:8001`
3. Update `.env.local` with the new port.

### Problem: "Port 3000 already in use"
**Solution**:
1. Kill the process using port 3000
2. Or run: `npm run dev -- -p 3001`
3. Open browser: http://localhost:3001

### Problem: "Port 5000 already in use"
**Solution**:
1. Kill the process using port 5000
2. Or edit `app.py` and change `port=5000` to `port=5001`

### Problem: "Module not found" (Python)
**Solution**:
1. Ensure virtual environment is activated: `venv\Scripts\activate`
2. Reinstall: `pip install -r requirements.txt`

### Problem: "Module not found" (Node.js)
**Solution**:
1. Delete `node_modules` folder and `package-lock.json`
2. Run: `npm install`

### Problem: Frontend can't connect to API
**Solution**:
1. Ensure PHP backend is running on port 8000
2. Check `.env.local` has correct `NEXT_PUBLIC_API_URL`
3. Restart Next.js dev server after changing `.env.local`

### Problem: CORS errors in browser console
**Solution**:
1. Ensure backend is running
2. Check that `middleware/cors.php` is included in API files
3. Verify origin matches `http://localhost:3000`

---

## Service URLs Summary

| Service | URL | Purpose |
|---------|-----|---------|
| Frontend | http://localhost:3000 | User Interface |
| PHP Backend | http://localhost:8000/api | REST API |
| Flask AI | http://localhost:5000 | AI/ML Services |

---

## Project Structure

```
college-exam-system/
├── frontend/                 # Next.js (Port 3000)
│   ├── app/                  # Pages
│   ├── components/           # Reusable UI
│   ├── context/              # Theme context
│   ├── utils/                # API clients
│   └── styles/               # CSS
├── backend/                  # PHP API (Port 8000)
│   ├── config/               # Database config
│   ├── middleware/           # Auth, CORS
│   ├── api/                  # Endpoints
│   └── uploads/              # File storage
├── ai-service/               # Flask AI (Port 5000)
│   ├── routes/               # API routes
│   ├── services/             # Business logic
│   └── models/               # ML models
├── database/                 # SQLite
│   ├── exam_system.db        # Database file
│   └── setup_sqlite.php      # Setup script
├── start_all.bat             # Start all services
└── stop_all.bat              # Stop all services
```

---

## Features Overview

### Authentication & Roles
- JWT-based authentication
- 5 roles: Student, Faculty, Examiner, Admin, HOD
- bcrypt password hashing
- Role-based access control

### Student Features
- Take online exams with fullscreen lockdown
- View results and grade sheets
- Track attendance and eligibility
- Performance analytics

### Faculty Features
- Create and schedule exams
- Manage question bank
- Mark attendance
- Grade exams and publish results

### Admin Features
- Manage students, faculty, rooms
- View system-wide analytics
- Publish results
- Audit logs

### HOD Features
- Department analytics
- Faculty management
- Exam oversight

### AI Services
- Auto-grading for MCQ exams
- Plagiarism detection (TF-IDF + cosine similarity)
- Performance analytics
- At-risk student prediction

---

## Next Steps

1. **Explore the Dashboard**: Login as different roles to see different views
2. **Create an Exam**: Login as Faculty → Exams → Create Exam
3. **Add Questions**: Login as Faculty → Questions → Add to Question Bank
4. **Take an Exam**: Login as Student → Exams → Available Exams
5. **View Results**: Login as Student → Results → View Scores

---

## Support

For issues or questions:
1. Check the Troubleshooting section above
2. Review the README.md
3. Check the XAMPP logs: `C:\xampp\apache\logs\error.log`

---

**Happy Coding!**
