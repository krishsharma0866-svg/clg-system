<?php
/**
 * Migration: Fix EXAMS table foreign key constraint
 * Change CREATED_BY FK from FACULTY(FACULTY_ID) to USERS(USER_ID)
 */

require_once __DIR__ . '/../backend/config/db_connect.php';

echo "Fixing EXAMS table foreign key constraint...\n";

try {
    // SQLite doesn't support ALTER TABLE for FK changes, so we need to recreate the table
    executeQuery('PRAGMA foreign_keys = OFF');
    
    // Create new table with correct FK
    executeQuery('CREATE TABLE EXAMS_NEW (
        EXAM_ID INTEGER PRIMARY KEY AUTOINCREMENT,
        EXAM_NAME TEXT NOT NULL,
        SUBJECT_ID INTEGER NOT NULL,
        BRANCH TEXT NOT NULL,
        SEMESTER INTEGER,
        SECTION TEXT,
        EXAM_TYPE TEXT,
        EXAM_DATE DATE NOT NULL,
        START_TIME TEXT NOT NULL,
        END_TIME TEXT NOT NULL,
        ROOM_ID INTEGER,
        TOTAL_MARKS INTEGER DEFAULT 100,
        PASSING_MARKS INTEGER DEFAULT 40,
        DURATION_MINUTES INTEGER DEFAULT 60,
        NEGATIVE_MARKING REAL DEFAULT 0,
        STATUS TEXT DEFAULT "SCHEDULED",
        CREATED_BY INTEGER,
        CREATED_AT DATETIME,
        APPROVAL_STATUS TEXT,
        APPROVED_BY INTEGER,
        APPROVED_AT DATETIME,
        HOD_REMARKS TEXT,
        EXAMINER_ID INTEGER,
        FOREIGN KEY (SUBJECT_ID) REFERENCES SUBJECTS(SUBJECT_ID),
        FOREIGN KEY (ROOM_ID) REFERENCES ROOMS(ROOM_ID),
        FOREIGN KEY (CREATED_BY) REFERENCES USERS(USER_ID)
    )');
    
    // Copy data from old table
    executeQuery('INSERT INTO EXAMS_NEW SELECT * FROM EXAMS');
    
    // Drop old table
    executeQuery('DROP TABLE EXAMS');
    
    // Rename new table
    executeQuery('ALTER TABLE EXAMS_NEW RENAME TO EXAMS');
    
    executeQuery('PRAGMA foreign_keys = ON');
    
    echo "✓ EXAMS table foreign key constraint fixed!\n";
    echo "  CREATED_BY now references USERS(USER_ID) instead of FACULTY(FACULTY_ID)\n";
    
} catch (Exception $e) {
    echo "✗ Error: " . $e->getMessage() . "\n";
}
