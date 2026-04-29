<?php
/**
 * College Examination System - Database Setup Script
 * Creates SQLite database with schema and seed data
 */

$dbPath = __DIR__ . '/exam_system.db';

if (file_exists($dbPath)) {
    echo "Database already exists at: $dbPath\n";
    echo "Delete it first to recreate.\n";
    exit(1);
}

try {
    $db = new SQLite3($dbPath);
    $db->busyTimeout(5000);
    
    // Enable foreign keys
    $db->exec('PRAGMA foreign_keys = ON;');
    
    echo "Creating tables...\n";
    
    // USERS TABLE
    $db->exec("CREATE TABLE USERS (
        USER_ID INTEGER PRIMARY KEY AUTOINCREMENT,
        FULL_NAME TEXT NOT NULL,
        EMAIL TEXT NOT NULL UNIQUE,
        PHONE TEXT,
        PASSWORD_HASH TEXT NOT NULL,
        ROLE TEXT NOT NULL CHECK (ROLE IN ('STUDENT', 'FACULTY', 'EXAMINER', 'ADMIN', 'HOD')),
        IS_ACTIVE INTEGER DEFAULT 1 CHECK (IS_ACTIVE IN (0, 1)),
        CREATED_AT DATETIME DEFAULT CURRENT_TIMESTAMP,
        LAST_LOGIN DATETIME
    )");
    
    // SESSIONS TABLE
    $db->exec("CREATE TABLE SESSIONS (
        SESSION_ID INTEGER PRIMARY KEY AUTOINCREMENT,
        USER_ID INTEGER NOT NULL,
        TOKEN_HASH TEXT NOT NULL,
        IP_ADDRESS TEXT,
        DEVICE_INFO TEXT,
        EXPIRES_AT DATETIME NOT NULL,
        CREATED_AT DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (USER_ID) REFERENCES USERS(USER_ID) ON DELETE CASCADE
    )");
    
    // DEPARTMENTS TABLE
    $db->exec("CREATE TABLE DEPARTMENTS (
        DEPT_ID INTEGER PRIMARY KEY AUTOINCREMENT,
        DEPT_NAME TEXT NOT NULL,
        HOD_FACULTY_ID INTEGER,
        ESTABLISHED_YEAR INTEGER,
        CREATED_AT DATETIME DEFAULT CURRENT_TIMESTAMP
    )");
    
    // STUDENTS TABLE
    $db->exec("CREATE TABLE STUDENTS (
        STUDENT_ID INTEGER PRIMARY KEY AUTOINCREMENT,
        USER_ID INTEGER NOT NULL,
        ENROLLMENT_NO TEXT NOT NULL UNIQUE,
        DOB DATE,
        BRANCH TEXT NOT NULL,
        SEMESTER INTEGER CHECK (SEMESTER BETWEEN 1 AND 8),
        SECTION TEXT,
        BATCH_YEAR INTEGER,
        GUARDIAN_NAME TEXT,
        GUARDIAN_PHONE TEXT,
        PHOTO_URL TEXT,
        CURRENT_CGPA REAL DEFAULT 0.00,
        BACKLOG_COUNT INTEGER DEFAULT 0,
        IS_ACTIVE INTEGER DEFAULT 1 CHECK (IS_ACTIVE IN (0, 1)),
        ADMISSION_DATE DATE DEFAULT CURRENT_DATE,
        FOREIGN KEY (USER_ID) REFERENCES USERS(USER_ID) ON DELETE CASCADE
    )");
    
    // FACULTY TABLE
    $db->exec("CREATE TABLE FACULTY (
        FACULTY_ID INTEGER PRIMARY KEY AUTOINCREMENT,
        USER_ID INTEGER NOT NULL,
        DESIGNATION TEXT,
        DEPARTMENT TEXT NOT NULL,
        EXPERIENCE_YEARS INTEGER,
        QUALIFICATION TEXT,
        JOINING_DATE DATE DEFAULT CURRENT_DATE,
        IS_ACTIVE INTEGER DEFAULT 1 CHECK (IS_ACTIVE IN (0, 1)),
        FOREIGN KEY (USER_ID) REFERENCES USERS(USER_ID) ON DELETE CASCADE
    )");
    
    // SUBJECTS TABLE
    $db->exec("CREATE TABLE SUBJECTS (
        SUBJECT_ID INTEGER PRIMARY KEY AUTOINCREMENT,
        SUBJECT_CODE TEXT NOT NULL UNIQUE,
        SUBJECT_NAME TEXT NOT NULL,
        DEPT_ID INTEGER,
        SEMESTER INTEGER CHECK (SEMESTER BETWEEN 1 AND 8),
        CREDITS INTEGER DEFAULT 3,
        SUBJECT_TYPE TEXT CHECK (SUBJECT_TYPE IN ('THEORY', 'PRACTICAL', 'ELECTIVE')),
        FACULTY_ID INTEGER,
        CREATED_AT DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (DEPT_ID) REFERENCES DEPARTMENTS(DEPT_ID),
        FOREIGN KEY (FACULTY_ID) REFERENCES FACULTY(FACULTY_ID)
    )");
    
    // ROOMS TABLE
    $db->exec("CREATE TABLE ROOMS (
        ROOM_ID INTEGER PRIMARY KEY AUTOINCREMENT,
        ROOM_NUMBER TEXT NOT NULL UNIQUE,
        BLOCK TEXT,
        CAPACITY INTEGER NOT NULL,
        HAS_PROJECTOR INTEGER DEFAULT 0 CHECK (HAS_PROJECTOR IN (0, 1)),
        IS_LAB INTEGER DEFAULT 0 CHECK (IS_LAB IN (0, 1)),
        IS_AVAILABLE INTEGER DEFAULT 1 CHECK (IS_AVAILABLE IN (0, 1))
    )");
    
    // EXAMS TABLE
    $db->exec("CREATE TABLE EXAMS (
        EXAM_ID INTEGER PRIMARY KEY AUTOINCREMENT,
        EXAM_NAME TEXT NOT NULL,
        SUBJECT_ID INTEGER NOT NULL,
        BRANCH TEXT NOT NULL,
        SEMESTER INTEGER CHECK (SEMESTER BETWEEN 1 AND 8),
        SECTION TEXT,
        EXAM_TYPE TEXT CHECK (EXAM_TYPE IN ('MCQ', 'DESCRIPTIVE', 'MIXED')),
        EXAM_DATE DATE NOT NULL,
        START_TIME TEXT NOT NULL,
        END_TIME TEXT NOT NULL,
        ROOM_ID INTEGER,
        TOTAL_MARKS INTEGER DEFAULT 100,
        PASSING_MARKS INTEGER DEFAULT 40,
        DURATION_MINUTES INTEGER DEFAULT 60,
        NEGATIVE_MARKING REAL DEFAULT 0,
        STATUS TEXT DEFAULT 'SCHEDULED' CHECK (STATUS IN ('SCHEDULED', 'ONGOING', 'COMPLETED', 'CANCELLED')),
        CREATED_BY INTEGER,
        CREATED_AT DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (SUBJECT_ID) REFERENCES SUBJECTS(SUBJECT_ID),
        FOREIGN KEY (ROOM_ID) REFERENCES ROOMS(ROOM_ID),
        FOREIGN KEY (CREATED_BY) REFERENCES FACULTY(FACULTY_ID)
    )");
    
    // QUESTION_BANK TABLE
    $db->exec("CREATE TABLE QUESTION_BANK (
        QUESTION_ID INTEGER PRIMARY KEY AUTOINCREMENT,
        SUBJECT_ID INTEGER NOT NULL,
        QUESTION_TEXT TEXT NOT NULL,
        QUESTION_TYPE TEXT CHECK (QUESTION_TYPE IN ('MCQ', 'TRUE-FALSE', 'SHORT', 'LONG')),
        OPTION_A TEXT,
        OPTION_B TEXT,
        OPTION_C TEXT,
        OPTION_D TEXT,
        CORRECT_ANSWER TEXT,
        MARKS INTEGER DEFAULT 1,
        DIFFICULTY TEXT CHECK (DIFFICULTY IN ('EASY', 'MEDIUM', 'HARD')),
        TOPIC_TAG TEXT,
        CREATED_BY INTEGER,
        CREATED_AT DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (SUBJECT_ID) REFERENCES SUBJECTS(SUBJECT_ID),
        FOREIGN KEY (CREATED_BY) REFERENCES FACULTY(FACULTY_ID)
    )");
    
    // EXAM_QUESTIONS TABLE
    $db->exec("CREATE TABLE EXAM_QUESTIONS (
        EQ_ID INTEGER PRIMARY KEY AUTOINCREMENT,
        EXAM_ID INTEGER NOT NULL,
        QUESTION_ID INTEGER NOT NULL,
        QUESTION_ORDER INTEGER NOT NULL,
        MARKS_ALLOTTED INTEGER DEFAULT 1,
        FOREIGN KEY (EXAM_ID) REFERENCES EXAMS(EXAM_ID) ON DELETE CASCADE,
        FOREIGN KEY (QUESTION_ID) REFERENCES QUESTION_BANK(QUESTION_ID)
    )");
    
    // EXAM_ATTEMPTS TABLE
    $db->exec("CREATE TABLE EXAM_ATTEMPTS (
        ATTEMPT_ID INTEGER PRIMARY KEY AUTOINCREMENT,
        STUDENT_ID INTEGER NOT NULL,
        EXAM_ID INTEGER NOT NULL,
        START_TIME DATETIME DEFAULT CURRENT_TIMESTAMP,
        END_TIME DATETIME,
        IP_ADDRESS TEXT,
        TAB_SWITCH_COUNT INTEGER DEFAULT 0,
        SUBMIT_TYPE TEXT CHECK (SUBMIT_TYPE IN ('MANUAL', 'AUTO')),
        STATUS TEXT DEFAULT 'ONGOING' CHECK (STATUS IN ('ONGOING', 'SUBMITTED', 'SUSPICIOUS', 'CANCELLED')),
        FOREIGN KEY (STUDENT_ID) REFERENCES STUDENTS(STUDENT_ID),
        FOREIGN KEY (EXAM_ID) REFERENCES EXAMS(EXAM_ID)
    )");
    
    // STUDENT_ANSWERS TABLE
    $db->exec("CREATE TABLE STUDENT_ANSWERS (
        ANSWER_ID INTEGER PRIMARY KEY AUTOINCREMENT,
        ATTEMPT_ID INTEGER NOT NULL,
        QUESTION_ID INTEGER NOT NULL,
        SELECTED_OPTION TEXT,
        ANSWER_TEXT TEXT,
        TIME_SPENT_SECONDS INTEGER DEFAULT 0,
        IS_FLAGGED INTEGER DEFAULT 0 CHECK (IS_FLAGGED IN (0, 1)),
        FOREIGN KEY (ATTEMPT_ID) REFERENCES EXAM_ATTEMPTS(ATTEMPT_ID) ON DELETE CASCADE,
        FOREIGN KEY (QUESTION_ID) REFERENCES QUESTION_BANK(QUESTION_ID)
    )");
    
    // RESULTS TABLE
    $db->exec("CREATE TABLE RESULTS (
        RESULT_ID INTEGER PRIMARY KEY AUTOINCREMENT,
        STUDENT_ID INTEGER NOT NULL,
        EXAM_ID INTEGER NOT NULL,
        MARKS_OBTAINED REAL DEFAULT 0,
        TOTAL_MARKS REAL DEFAULT 100,
        PERCENTAGE REAL,
        GRADE_LETTER TEXT,
        GRADE_POINTS REAL,
        PASS_FAIL TEXT CHECK (PASS_FAIL IN ('PASS', 'FAIL')),
        STATUS TEXT DEFAULT 'DRAFT' CHECK (STATUS IN ('DRAFT', 'PUBLISHED')),
        GRADED_BY INTEGER,
        GRADED_AT DATETIME,
        REMARKS TEXT,
        FOREIGN KEY (STUDENT_ID) REFERENCES STUDENTS(STUDENT_ID),
        FOREIGN KEY (EXAM_ID) REFERENCES EXAMS(EXAM_ID),
        FOREIGN KEY (GRADED_BY) REFERENCES FACULTY(FACULTY_ID),
        UNIQUE(STUDENT_ID, EXAM_ID)
    )");
    
    // GRADE_SHEETS TABLE
    $db->exec("CREATE TABLE GRADE_SHEETS (
        SHEET_ID INTEGER PRIMARY KEY AUTOINCREMENT,
        STUDENT_ID INTEGER NOT NULL,
        SEMESTER INTEGER CHECK (SEMESTER BETWEEN 1 AND 8),
        SGPA REAL,
        CGPA REAL,
        TOTAL_CREDITS INTEGER DEFAULT 0,
        BACKLOGS INTEGER DEFAULT 0,
        GENERATED_AT DATETIME DEFAULT CURRENT_TIMESTAMP,
        APPROVED_BY INTEGER,
        FOREIGN KEY (STUDENT_ID) REFERENCES STUDENTS(STUDENT_ID),
        FOREIGN KEY (APPROVED_BY) REFERENCES FACULTY(FACULTY_ID)
    )");
    
    // ATTENDANCE TABLE
    $db->exec("CREATE TABLE ATTENDANCE (
        ATTENDANCE_ID INTEGER PRIMARY KEY AUTOINCREMENT,
        STUDENT_ID INTEGER NOT NULL,
        SUBJECT_ID INTEGER NOT NULL,
        FACULTY_ID INTEGER NOT NULL,
        ATTENDANCE_DATE DATE NOT NULL,
        STATUS TEXT CHECK (STATUS IN ('P', 'A', 'L')),
        REMARKS TEXT,
        FOREIGN KEY (STUDENT_ID) REFERENCES STUDENTS(STUDENT_ID),
        FOREIGN KEY (SUBJECT_ID) REFERENCES SUBJECTS(SUBJECT_ID),
        FOREIGN KEY (FACULTY_ID) REFERENCES FACULTY(FACULTY_ID)
    )");
    
    // EXAM_ELIGIBILITY TABLE
    $db->exec("CREATE TABLE EXAM_ELIGIBILITY (
        ELIGIBILITY_ID INTEGER PRIMARY KEY AUTOINCREMENT,
        STUDENT_ID INTEGER NOT NULL,
        EXAM_ID INTEGER NOT NULL,
        ATTENDANCE_PCT REAL,
        IS_ELIGIBLE INTEGER DEFAULT 1 CHECK (IS_ELIGIBLE IN (0, 1)),
        REASON TEXT,
        CHECKED_AT DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (STUDENT_ID) REFERENCES STUDENTS(STUDENT_ID),
        FOREIGN KEY (EXAM_ID) REFERENCES EXAMS(EXAM_ID),
        UNIQUE(STUDENT_ID, EXAM_ID)
    )");
    
    // PLAGIARISM_REPORTS TABLE
    $db->exec("CREATE TABLE PLAGIARISM_REPORTS (
        REPORT_ID INTEGER PRIMARY KEY AUTOINCREMENT,
        EXAM_ID INTEGER NOT NULL,
        STUDENT1_ID INTEGER NOT NULL,
        STUDENT2_ID INTEGER NOT NULL,
        SIMILARITY_SCORE REAL,
        FLAGGED_SECTIONS_JSON TEXT,
        STATUS TEXT DEFAULT 'PENDING' CHECK (STATUS IN ('PENDING', 'REVIEWED', 'CLEARED', 'ACTION_TAKEN')),
        REVIEWED_BY INTEGER,
        REVIEWED_AT DATETIME,
        FOREIGN KEY (EXAM_ID) REFERENCES EXAMS(EXAM_ID),
        FOREIGN KEY (STUDENT1_ID) REFERENCES STUDENTS(STUDENT_ID),
        FOREIGN KEY (STUDENT2_ID) REFERENCES STUDENTS(STUDENT_ID),
        FOREIGN KEY (REVIEWED_BY) REFERENCES FACULTY(FACULTY_ID)
    )");
    
    // EXAM_ANALYTICS TABLE
    $db->exec("CREATE TABLE EXAM_ANALYTICS (
        ANALYTICS_ID INTEGER PRIMARY KEY AUTOINCREMENT,
        EXAM_ID INTEGER NOT NULL,
        QUESTION_ID INTEGER NOT NULL,
        CORRECT_COUNT INTEGER DEFAULT 0,
        WRONG_COUNT INTEGER DEFAULT 0,
        SKIP_COUNT INTEGER DEFAULT 0,
        AVG_TIME_SECONDS REAL,
        DIFFICULTY_INDEX REAL,
        FOREIGN KEY (EXAM_ID) REFERENCES EXAMS(EXAM_ID),
        FOREIGN KEY (QUESTION_ID) REFERENCES QUESTION_BANK(QUESTION_ID)
    )");
    
    // NOTIFICATIONS TABLE
    $db->exec("CREATE TABLE NOTIFICATIONS (
        NOTIF_ID INTEGER PRIMARY KEY AUTOINCREMENT,
        USER_ID INTEGER NOT NULL,
        TITLE TEXT NOT NULL,
        MESSAGE TEXT,
        NOTIF_TYPE TEXT,
        IS_READ INTEGER DEFAULT 0 CHECK (IS_READ IN (0, 1)),
        CREATED_AT DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (USER_ID) REFERENCES USERS(USER_ID) ON DELETE CASCADE
    )");
    
    // DISCIPLINARY_FLAGS TABLE
    $db->exec("CREATE TABLE DISCIPLINARY_FLAGS (
        FLAG_ID INTEGER PRIMARY KEY AUTOINCREMENT,
        STUDENT_ID INTEGER NOT NULL,
        REASON TEXT,
        SEVERITY TEXT CHECK (SEVERITY IN ('LOW', 'MEDIUM', 'HIGH')),
        RAISED_BY INTEGER,
        RAISED_AT DATETIME DEFAULT CURRENT_TIMESTAMP,
        STATUS TEXT DEFAULT 'OPEN' CHECK (STATUS IN ('OPEN', 'RESOLVED', 'DISMISSED')),
        RESOLUTION_NOTES TEXT,
        FOREIGN KEY (STUDENT_ID) REFERENCES STUDENTS(STUDENT_ID),
        FOREIGN KEY (RAISED_BY) REFERENCES FACULTY(FACULTY_ID)
    )");
    
    // AUDIT_LOGS TABLE
    $db->exec("CREATE TABLE AUDIT_LOGS (
        LOG_ID INTEGER PRIMARY KEY AUTOINCREMENT,
        USER_ID INTEGER,
        ACTION TEXT NOT NULL,
        TABLE_NAME TEXT,
        RECORD_ID INTEGER,
        IP_ADDRESS TEXT,
        TIMESTAMP DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (USER_ID) REFERENCES USERS(USER_ID)
    )");
    
    // Indexes
    $db->exec("CREATE INDEX IDX_STUDENTS_BRANCH_SEM ON STUDENTS(BRANCH, SEMESTER)");
    $db->exec("CREATE INDEX IDX_EXAMS_EXAM_DATE ON EXAMS(EXAM_DATE)");
    $db->exec("CREATE INDEX IDX_EXAMS_STATUS ON EXAMS(STATUS)");
    $db->exec("CREATE INDEX IDX_EXAMS_BRANCH_SEM ON EXAMS(BRANCH, SEMESTER)");
    $db->exec("CREATE INDEX IDX_RESULTS_STUDENT ON RESULTS(STUDENT_ID)");
    $db->exec("CREATE INDEX IDX_RESULTS_EXAM ON RESULTS(EXAM_ID)");
    $db->exec("CREATE INDEX IDX_ATTENDANCE_STUDENT_SUBJECT ON ATTENDANCE(STUDENT_ID, SUBJECT_ID)");
    $db->exec("CREATE INDEX IDX_NOTIFICATIONS_USER ON NOTIFICATIONS(USER_ID, IS_READ)");
    $db->exec("CREATE INDEX IDX_QUESTION_SUBJECT ON QUESTION_BANK(SUBJECT_ID)");
    $db->exec("CREATE INDEX IDX_AUDIT_TIMESTAMP ON AUDIT_LOGS(TIMESTAMP)");
    $db->exec("CREATE INDEX IDX_SUBJECTS_DEPT ON SUBJECTS(DEPT_ID)");
    $db->exec("CREATE INDEX IDX_EXAM_ATTEMPTS_STUDENT ON EXAM_ATTEMPTS(STUDENT_ID)");
    $db->exec("CREATE INDEX IDX_EXAM_ATTEMPTS_EXAM ON EXAM_ATTEMPTS(EXAM_ID)");
    
    echo "Tables created successfully.\n";
    echo "Inserting seed data...\n";
    
    // Bcrypt hash of 'password123' - using a standard test hash
    $hash = '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi';
    
    // DEPARTMENTS
    $db->exec("INSERT INTO DEPARTMENTS (DEPT_ID, DEPT_NAME, ESTABLISHED_YEAR) VALUES 
        (1, 'Computer Science & Engineering', 1995),
        (2, 'Electronics & Communication', 1995),
        (3, 'Mechanical Engineering', 1990),
        (4, 'Electrical Engineering', 1990),
        (5, 'Civil Engineering', 1985)");
    
    // ROOMS
    $db->exec("INSERT INTO ROOMS (ROOM_ID, ROOM_NUMBER, BLOCK, CAPACITY, HAS_PROJECTOR, IS_LAB) VALUES 
        (1, '101', 'A-Block', 60, 1, 0),
        (2, '102', 'A-Block', 60, 1, 0),
        (3, '103', 'A-Block', 60, 0, 0),
        (4, '201', 'A-Block', 40, 1, 0),
        (5, '301', 'B-Block', 30, 1, 1),
        (6, '302', 'B-Block', 30, 1, 1),
        (7, '401', 'C-Block', 60, 1, 0),
        (8, 'LAB-1', 'C-Block', 40, 1, 1),
        (9, 'LAB-2', 'C-Block', 40, 1, 1),
        (10, 'AUDITORIUM', 'Main', 200, 1, 0)");
    
    // USERS
    $users = [
        [1, 'Rajesh Kumar', 'rajesh.admin@college.edu', '9876543210', 'ADMIN'],
        [2, 'Dr. Priya Sharma', 'priya.hod@college.edu', '9876543211', 'HOD'],
        [3, 'Prof. Amit Verma', 'amit.faculty@college.edu', '9876543212', 'FACULTY'],
        [4, 'Dr. Sneha Gupta', 'sneha.faculty@college.edu', '9876543213', 'FACULTY'],
        [5, 'Prof. Rajesh Iyer', 'rajesh.iyer@college.edu', '9876543214', 'FACULTY'],
        [6, 'Dr. Anita Desai', 'anita.faculty@college.edu', '9876543215', 'FACULTY'],
        [7, 'Prof. Vikram Singh', 'vikram.faculty@college.edu', '9876543216', 'FACULTY'],
        [8, 'Dr. Kavita Nair', 'kavita.examiner@college.edu', '9876543217', 'EXAMINER'],
        [9, 'Arjun Patel', 'arjun.student@college.edu', '9876543218', 'STUDENT'],
        [10, 'Sneha Reddy', 'sneha.student@college.edu', '9876543219', 'STUDENT'],
        [11, 'Rahul Sharma', 'rahul.student@college.edu', '9876543220', 'STUDENT'],
        [12, 'Priya Kumari', 'priya.student@college.edu', '9876543221', 'STUDENT'],
        [13, 'Aditya Singh', 'aditya.student@college.edu', '9876543222', 'STUDENT'],
        [14, 'Neha Gupta', 'neha.student@college.edu', '9876543223', 'STUDENT'],
        [15, 'Vikram Malhotra', 'vikram.student@college.edu', '9876543224', 'STUDENT'],
        [16, 'Ananya Iyer', 'ananya.student@college.edu', '9876543225', 'STUDENT'],
        [17, 'Rohan Joshi', 'rohan.student@college.edu', '9876543226', 'STUDENT'],
        [18, 'Kavya Nair', 'kavya.student@college.edu', '9876543227', 'STUDENT'],
    ];
    
    $stmt = $db->prepare("INSERT INTO USERS (USER_ID, FULL_NAME, EMAIL, PHONE, PASSWORD_HASH, ROLE, IS_ACTIVE) VALUES (:id, :name, :email, :phone, :hash, :role, 1)");
    foreach ($users as $u) {
        $stmt->bindValue(':id', $u[0], SQLITE3_INTEGER);
        $stmt->bindValue(':name', $u[1], SQLITE3_TEXT);
        $stmt->bindValue(':email', $u[2], SQLITE3_TEXT);
        $stmt->bindValue(':phone', $u[3], SQLITE3_TEXT);
        $stmt->bindValue(':hash', $hash, SQLITE3_TEXT);
        $stmt->bindValue(':role', $u[4], SQLITE3_TEXT);
        $stmt->execute();
    }
    
    // FACULTY
    $db->exec("INSERT INTO FACULTY (FACULTY_ID, USER_ID, DESIGNATION, DEPARTMENT, EXPERIENCE_YEARS, QUALIFICATION) VALUES 
        (1, 2, 'Professor & HOD', 'Computer Science & Engineering', 18, 'Ph.D IIT Delhi'),
        (2, 3, 'Associate Professor', 'Computer Science & Engineering', 12, 'Ph.D NIT Surathkal'),
        (3, 4, 'Assistant Professor', 'Computer Science & Engineering', 6, 'Ph.D IISc Bangalore'),
        (4, 5, 'Assistant Professor', 'Electronics & Communication', 8, 'Ph.D IIT Bombay'),
        (5, 6, 'Associate Professor', 'Mathematics', 15, 'Ph.D Chennai'),
        (6, 7, 'Professor', 'Physics', 20, 'Ph.D IIT Kanpur')");
    
    $db->exec("UPDATE DEPARTMENTS SET HOD_FACULTY_ID = 1 WHERE DEPT_ID = 1");
    
    // STUDENTS
    $students = [
        [1, 9, '2022-CSE-001', '2004-03-15', 'CSE', 5, 'A', 2026, 'Mohan Patel', '9988776655', 8.45],
        [2, 10, '2022-CSE-002', '2004-07-22', 'CSE', 5, 'A', 2026, 'Ravi Reddy', '9988776656', 9.12],
        [3, 11, '2022-CSE-003', '2003-11-10', 'CSE', 5, 'A', 2026, 'Suresh Sharma', '9988776657', 7.85],
        [4, 12, '2022-CSE-004', '2004-05-03', 'CSE', 5, 'A', 2026, 'Ajay Kumari', '9988776658', 8.22],
        [5, 13, '2022-CSE-005', '2004-02-28', 'CSE', 5, 'B', 2026, 'Deepak Singh', '9988776659', 6.95],
        [6, 14, '2022-CSE-006', '2004-09-17', 'CSE', 5, 'A', 2026, 'Rakesh Gupta', '9988776660', 8.78],
        [7, 15, '2022-CSE-007', '2004-01-05', 'CSE', 5, 'B', 2026, 'Sunil Malhotra', '9988776661', 7.45],
        [8, 16, '2022-CSE-008', '2004-06-20', 'CSE', 5, 'A', 2026, 'Srinivas Iyer', '9988776662', 9.05],
        [9, 17, '2022-CSE-009', '2004-04-12', 'CSE', 5, 'B', 2026, 'Anil Joshi', '9988776663', 5.80],
        [10, 18, '2022-CSE-010', '2003-08-30', 'CSE', 5, 'A', 2026, 'Gopal Nair', '9988776664', 8.92],
    ];
    
    $stmt = $db->prepare("INSERT INTO STUDENTS (STUDENT_ID, USER_ID, ENROLLMENT_NO, DOB, BRANCH, SEMESTER, SECTION, BATCH_YEAR, GUARDIAN_NAME, GUARDIAN_PHONE, CURRENT_CGPA) VALUES (:sid, :uid, :enroll, :dob, 'CSE', :sem, :sec, :batch, :guard, :phone, :cgpa)");
    foreach ($students as $s) {
        $stmt->bindValue(':sid', $s[0], SQLITE3_INTEGER);
        $stmt->bindValue(':uid', $s[1], SQLITE3_INTEGER);
        $stmt->bindValue(':enroll', $s[2], SQLITE3_TEXT);
        $stmt->bindValue(':dob', $s[3], SQLITE3_TEXT);
        $stmt->bindValue(':sem', $s[5], SQLITE3_INTEGER);
        $stmt->bindValue(':sec', $s[6], SQLITE3_TEXT);
        $stmt->bindValue(':batch', $s[7], SQLITE3_INTEGER);
        $stmt->bindValue(':guard', $s[8], SQLITE3_TEXT);
        $stmt->bindValue(':phone', $s[9], SQLITE3_TEXT);
        $stmt->bindValue(':cgpa', $s[10], SQLITE3_FLOAT);
        $stmt->execute();
    }
    
    // SUBJECTS
    $db->exec("INSERT INTO SUBJECTS (SUBJECT_ID, SUBJECT_CODE, SUBJECT_NAME, DEPT_ID, SEMESTER, CREDITS, SUBJECT_TYPE, FACULTY_ID) VALUES 
        (1, 'CS501', 'Database Management Systems', 1, 5, 4, 'THEORY', 2),
        (2, 'CS502', 'Operating Systems', 1, 5, 4, 'THEORY', 3),
        (3, 'CS503', 'Computer Networks', 1, 5, 3, 'THEORY', 2),
        (4, 'CS504', 'Software Engineering', 1, 5, 3, 'THEORY', 3),
        (5, 'CS505', 'DBMS Lab', 1, 5, 2, 'PRACTICAL', 2),
        (6, 'CS506', 'OS Lab', 1, 5, 2, 'PRACTICAL', 3),
        (7, 'MA501', 'Probability & Statistics', 1, 5, 3, 'THEORY', 5),
        (8, 'CS507', 'Computer Networks Lab', 1, 5, 2, 'PRACTICAL', 2)");
    
    // EXAMS
    $db->exec("INSERT INTO EXAMS (EXAM_ID, EXAM_NAME, SUBJECT_ID, BRANCH, SEMESTER, SECTION, EXAM_TYPE, EXAM_DATE, START_TIME, END_TIME, ROOM_ID, TOTAL_MARKS, PASSING_MARKS, DURATION_MINUTES, STATUS, CREATED_BY) VALUES 
        (1, 'DBMS Mid Term', 1, 'CSE', 5, 'A', 'MCQ', '2025-11-15', '09:00', '10:30', 1, 50, 20, 90, 'COMPLETED', 2),
        (2, 'OS Mid Term', 2, 'CSE', 5, 'A', 'MCQ', '2025-11-17', '09:00', '10:30', 2, 50, 20, 90, 'COMPLETED', 3),
        (3, 'CN Mid Term', 3, 'CSE', 5, 'A', 'MIXED', '2025-11-20', '14:00', '15:30', 3, 60, 24, 90, 'COMPLETED', 2),
        (4, 'SE Mid Term', 4, 'CSE', 5, 'A', 'DESCRIPTIVE', '2025-11-22', '09:00', '11:00', 4, 40, 16, 120, 'COMPLETED', 3),
        (5, 'DBMS Final', 1, 'CSE', 5, 'A', 'MCQ', '2025-12-10', '09:00', '11:00', 1, 100, 40, 120, 'SCHEDULED', 2),
        (6, 'OS Final', 2, 'CSE', 5, 'A', 'MCQ', '2025-12-12', '09:00', '11:00', 2, 100, 40, 120, 'SCHEDULED', 3)");
    
    // QUESTION BANK (sample questions)
    $db->exec("INSERT INTO QUESTION_BANK (QUESTION_ID, SUBJECT_ID, QUESTION_TEXT, QUESTION_TYPE, OPTION_A, OPTION_B, OPTION_C, OPTION_D, CORRECT_ANSWER, MARKS, DIFFICULTY, TOPIC_TAG, CREATED_BY) VALUES 
        (1, 1, 'What is a primary key in a database?', 'MCQ', 'A column that uniquely identifies each row', 'A column that can have null values', 'A column that is always indexed', 'A column with duplicate values', 'A', 1, 'EASY', 'Database Fundamentals', 2),
        (2, 1, 'Which normal form deals with transitive dependency?', 'MCQ', '1NF', '2NF', '3NF', 'BCNF', 'C', 1, 'MEDIUM', 'Normalization', 2),
        (3, 1, 'What does SQL stand for?', 'MCQ', 'Structured Query Language', 'Simple Query Language', 'Standard Query Language', 'System Query Language', 'A', 1, 'EASY', 'SQL Basics', 2),
        (4, 1, 'Which type of join returns all rows when there is a match in either table?', 'MCQ', 'INNER JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'FULL OUTER JOIN', 'D', 1, 'MEDIUM', 'Joins', 2),
        (5, 1, 'What is the purpose of an index in a database?', 'MCQ', 'To store data redundantly', 'To speed up data retrieval', 'To enforce referential integrity', 'To encrypt data', 'B', 1, 'EASY', 'Performance', 2),
        (6, 2, 'What is a process?', 'MCQ', 'A program in execution', 'A thread', 'A file', 'A memory location', 'A', 1, 'EASY', 'Process Management', 3),
        (7, 2, 'Which scheduling algorithm is non-preemptive?', 'MCQ', 'Round Robin', 'FCFS', 'SJF', 'Priority', 'B', 1, 'MEDIUM', 'Scheduling', 3),
        (8, 2, 'What is thrashing?', 'MCQ', 'Excessive CPU usage', 'Excessive paging causing performance degradation', 'Memory leak', 'Buffer overflow', 'B', 2, 'HARD', 'Memory Management', 3),
        (9, 3, 'Which layer of OSI model handles routing?', 'MCQ', 'Data Link', 'Network', 'Transport', 'Session', 'B', 1, 'EASY', 'OSI Model', 2),
        (10, 3, 'What is the well-known port for HTTP?', 'MCQ', '21', '25', '80', '443', 'C', 1, 'EASY', 'Ports', 2)");
    
    // EXAM_QUESTIONS
    for ($i = 1; $i <= 10; $i++) {
        $db->exec("INSERT INTO EXAM_QUESTIONS (EXAM_ID, QUESTION_ID, QUESTION_ORDER, MARKS_ALLOTTED) VALUES (1, $i, $i, 1)");
    }
    
    // EXAM_ATTEMPTS
    $db->exec("INSERT INTO EXAM_ATTEMPTS (ATTEMPT_ID, STUDENT_ID, EXAM_ID, START_TIME, END_TIME, SUBMIT_TYPE, STATUS) VALUES 
        (1, 1, 1, '2025-11-15 09:00:00', '2025-11-15 09:45:00', 'MANUAL', 'SUBMITTED'),
        (2, 2, 1, '2025-11-15 09:00:00', '2025-11-15 09:50:00', 'MANUAL', 'SUBMITTED'),
        (3, 3, 1, '2025-11-15 09:00:00', '2025-11-15 09:30:00', 'MANUAL', 'SUBMITTED'),
        (4, 4, 1, '2025-11-15 09:00:00', '2025-11-15 09:55:00', 'MANUAL', 'SUBMITTED'),
        (5, 5, 1, '2025-11-15 09:00:00', '2025-11-15 10:25:00', 'AUTO', 'SUBMITTED')");
    
    // RESULTS
    $db->exec("INSERT INTO RESULTS (RESULT_ID, STUDENT_ID, EXAM_ID, MARKS_OBTAINED, TOTAL_MARKS, PERCENTAGE, GRADE_LETTER, GRADE_POINTS, PASS_FAIL, STATUS, GRADED_BY, GRADED_AT) VALUES 
        (1, 1, 1, 42, 50, 84.00, 'A', 8.00, 'PASS', 'PUBLISHED', 2, '2025-11-16 10:00:00'),
        (2, 2, 1, 48, 50, 96.00, 'O', 10.00, 'PASS', 'PUBLISHED', 2, '2025-11-16 10:00:00'),
        (3, 3, 1, 35, 50, 70.00, 'A', 8.00, 'PASS', 'PUBLISHED', 2, '2025-11-16 10:00:00'),
        (4, 4, 1, 40, 50, 80.00, 'A', 8.00, 'PASS', 'PUBLISHED', 2, '2025-11-16 10:00:00'),
        (5, 5, 1, 18, 50, 36.00, 'F', 0.00, 'FAIL', 'PUBLISHED', 2, '2025-11-16 10:00:00'),
        (6, 1, 2, 38, 50, 76.00, 'A', 8.00, 'PASS', 'PUBLISHED', 3, '2025-11-18 10:00:00'),
        (7, 2, 2, 45, 50, 90.00, 'O', 10.00, 'PASS', 'PUBLISHED', 3, '2025-11-18 10:00:00'),
        (8, 3, 2, 28, 50, 56.00, 'B', 6.00, 'PASS', 'PUBLISHED', 3, '2025-11-18 10:00:00'),
        (9, 4, 2, 42, 50, 84.00, 'A', 8.00, 'PASS', 'PUBLISHED', 3, '2025-11-18 10:00:00'),
        (10, 6, 2, 46, 50, 92.00, 'O', 10.00, 'PASS', 'PUBLISHED', 3, '2025-11-18 10:00:00')");
    
    // GRADE_SHEETS
    $db->exec("INSERT INTO GRADE_SHEETS (SHEET_ID, STUDENT_ID, SEMESTER, SGPA, CGPA, TOTAL_CREDITS, BACKLOGS) VALUES 
        (1, 1, 5, 8.25, 8.45, 24, 0),
        (2, 2, 5, 9.50, 9.12, 24, 0),
        (3, 3, 5, 7.00, 7.85, 24, 0),
        (4, 4, 5, 8.00, 8.22, 24, 0),
        (5, 5, 5, 5.50, 6.95, 24, 1)");
    
    // EXAM_ANALYTICS
    $db->exec("INSERT INTO EXAM_ANALYTICS (EXAM_ID, QUESTION_ID, CORRECT_COUNT, WRONG_COUNT, SKIP_COUNT, AVG_TIME_SECONDS, DIFFICULTY_INDEX) VALUES 
        (1, 1, 45, 3, 2, 25.5, 0.10),
        (1, 2, 30, 15, 5, 45.2, 0.50),
        (1, 3, 48, 2, 0, 18.3, 0.05),
        (1, 4, 35, 10, 5, 38.7, 0.35),
        (1, 5, 42, 5, 3, 22.1, 0.15),
        (1, 6, 15, 30, 5, 90.5, 0.80)");
    
    // SESSIONS
    $db->exec("INSERT INTO SESSIONS (USER_ID, TOKEN_HASH, IP_ADDRESS, DEVICE_INFO, EXPIRES_AT) VALUES 
        (1, 'sample_jwt_token_hash_admin', '192.168.1.100', 'Chrome on Windows', datetime('now', '+7 days'))");
    
    // NOTIFICATIONS
    $db->exec("INSERT INTO NOTIFICATIONS (USER_ID, TITLE, MESSAGE, NOTIF_TYPE) VALUES 
        (1, 'System Ready', 'College Exam System is fully operational.', 'SYSTEM'),
        (2, 'Welcome HOD', 'Welcome Dr. Priya Sharma. Your HOD dashboard is ready.', 'SYSTEM'),
        (9, 'Welcome Student', 'Welcome Arjun Patel. Your student dashboard is ready.', 'SYSTEM'),
        (9, 'Exam Scheduled: DBMS Final', 'DBMS Final exam has been scheduled for 10-Dec-2025.', 'EXAM_SCHEDULE')");
    
    // ATTENDANCE (sample - 15 classes per student-subject)
    $attendanceId = 1;
    for ($i = 0; $i < 15; $i++) {
        $date = date('Y-m-d', strtotime("2025-08-01 +$i days"));
        $status1 = ($i % 5 != 0) ? 'P' : 'A';  // Student 1: ~80% attendance
        $status2 = 'P';  // Student 2: 100% attendance
        $status5 = ($i % 3 != 0) ? 'P' : 'A';  // Student 5: ~67% attendance (below threshold)
        
        $db->exec("INSERT INTO ATTENDANCE (ATTENDANCE_ID, STUDENT_ID, SUBJECT_ID, FACULTY_ID, ATTENDANCE_DATE, STATUS) VALUES 
            ($attendanceId, 1, 1, 2, '$date', '$status1')");
        $attendanceId++;
        
        $db->exec("INSERT INTO ATTENDANCE (ATTENDANCE_ID, STUDENT_ID, SUBJECT_ID, FACULTY_ID, ATTENDANCE_DATE, STATUS) VALUES 
            ($attendanceId, 1, 2, 3, '$date', '$status1')");
        $attendanceId++;
        
        $db->exec("INSERT INTO ATTENDANCE (ATTENDANCE_ID, STUDENT_ID, SUBJECT_ID, FACULTY_ID, ATTENDANCE_DATE, STATUS) VALUES 
            ($attendanceId, 2, 1, 2, '$date', '$status2')");
        $attendanceId++;
        
        $db->exec("INSERT INTO ATTENDANCE (ATTENDANCE_ID, STUDENT_ID, SUBJECT_ID, FACULTY_ID, ATTENDANCE_DATE, STATUS) VALUES 
            ($attendanceId, 2, 2, 3, '$date', '$status2')");
        $attendanceId++;
        
        $db->exec("INSERT INTO ATTENDANCE (ATTENDANCE_ID, STUDENT_ID, SUBJECT_ID, FACULTY_ID, ATTENDANCE_DATE, STATUS) VALUES 
            ($attendanceId, 5, 1, 2, '$date', '$status5')");
        $attendanceId++;
    }
    
    echo "Seed data inserted successfully.\n";
    
    // Verify
    $userCount = $db->querySingle("SELECT COUNT(*) FROM USERS");
    $studentCount = $db->querySingle("SELECT COUNT(*) FROM STUDENTS");
    $facultyCount = $db->querySingle("SELECT COUNT(*) FROM FACULTY");
    $examCount = $db->querySingle("SELECT COUNT(*) FROM EXAMS");
    $questionCount = $db->querySingle("SELECT COUNT(*) FROM QUESTION_BANK");
    
    echo "Database setup complete!\n";
    echo "  Users: $userCount\n";
    echo "  Students: $studentCount\n";
    echo "  Faculty: $facultyCount\n";
    echo "  Exams: $examCount\n";
    echo "  Questions: $questionCount\n";
    
    $db->close();
    
} catch (Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
    exit(1);
}
