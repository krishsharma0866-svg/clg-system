-- ============================================================
-- COLLEGE EXAMINATION & RESULT MANAGEMENT SYSTEM
-- STEP 2: Oracle Sequences (19 sequences for all PKs)
-- ============================================================

-- Drop existing sequences
DROP SEQUENCE IF EXISTS USERS_SEQ;
DROP SEQUENCE IF EXISTS SESSIONS_SEQ;
DROP SEQUENCE IF EXISTS STUDENTS_SEQ;
DROP SEQUENCE IF EXISTS FACULTY_SEQ;
DROP SEQUENCE IF EXISTS DEPT_SEQ;
DROP SEQUENCE IF EXISTS SUBJECTS_SEQ;
DROP SEQUENCE IF EXISTS ROOMS_SEQ;
DROP SEQUENCE IF EXISTS EXAMS_SEQ;
DROP SEQUENCE IF EXISTS QUESTIONS_SEQ;
DROP SEQUENCE IF EXISTS EQ_SEQ;
DROP SEQUENCE IF EXISTS ATTEMPTS_SEQ;
DROP SEQUENCE IF EXISTS ANSWERS_SEQ;
DROP SEQUENCE IF EXISTS RESULTS_SEQ;
DROP SEQUENCE IF EXISTS GRADESHEETS_SEQ;
DROP SEQUENCE IF EXISTS ATTENDANCE_SEQ;
DROP SEQUENCE IF EXISTS ELIGIBILITY_SEQ;
DROP SEQUENCE IF EXISTS PLAGIARISM_SEQ;
DROP SEQUENCE IF EXISTS ANALYTICS_SEQ;
DROP SEQUENCE IF EXISTS NOTIF_SEQ;
DROP SEQUENCE IF EXISTS FLAGS_SEQ;
DROP SEQUENCE IF EXISTS AUDIT_SEQ;

-- ============================================================
-- USERS SEQUENCE
-- ============================================================
CREATE SEQUENCE USERS_SEQ
    START WITH 1
    INCREMENT BY 1
    NOMAXVALUE
    NOCYCLE
    CACHE 20;

-- ============================================================
-- SESSIONS SEQUENCE
-- ============================================================
CREATE SEQUENCE SESSIONS_SEQ
    START WITH 1
    INCREMENT BY 1
    NOMAXVALUE
    NOCYCLE
    CACHE 20;

-- ============================================================
-- STUDENTS SEQUENCE
-- ============================================================
CREATE SEQUENCE STUDENTS_SEQ
    START WITH 1
    INCREMENT BY 1
    NOMAXVALUE
    NOCYCLE
    CACHE 20;

-- ============================================================
-- FACULTY SEQUENCE
-- ============================================================
CREATE SEQUENCE FACULTY_SEQ
    START WITH 1
    INCREMENT BY 1
    NOMAXVALUE
    NOCYCLE
    CACHE 20;

-- ============================================================
-- DEPARTMENTS SEQUENCE
-- ============================================================
CREATE SEQUENCE DEPT_SEQ
    START WITH 1
    INCREMENT BY 1
    NOMAXVALUE
    NOCYCLE
    CACHE 20;

-- ============================================================
-- SUBJECTS SEQUENCE
-- ============================================================
CREATE SEQUENCE SUBJECTS_SEQ
    START WITH 1
    INCREMENT BY 1
    NOMAXVALUE
    NOCYCLE
    CACHE 20;

-- ============================================================
-- ROOMS SEQUENCE
-- ============================================================
CREATE SEQUENCE ROOMS_SEQ
    START WITH 1
    INCREMENT BY 1
    NOMAXVALUE
    NOCYCLE
    CACHE 20;

-- ============================================================
-- EXAMS SEQUENCE
-- ============================================================
CREATE SEQUENCE EXAMS_SEQ
    START WITH 1
    INCREMENT BY 1
    NOMAXVALUE
    NOCYCLE
    CACHE 20;

-- ============================================================
-- QUESTION_BANK SEQUENCE
-- ============================================================
CREATE SEQUENCE QUESTIONS_SEQ
    START WITH 1
    INCREMENT BY 1
    NOMAXVALUE
    NOCYCLE
    CACHE 20;

-- ============================================================
-- EXAM_QUESTIONS SEQUENCE
-- ============================================================
CREATE SEQUENCE EQ_SEQ
    START WITH 1
    INCREMENT BY 1
    NOMAXVALUE
    NOCYCLE
    CACHE 20;

-- ============================================================
-- EXAM_ATTEMPTS SEQUENCE
-- ============================================================
CREATE SEQUENCE ATTEMPTS_SEQ
    START WITH 1
    INCREMENT BY 1
    NOMAXVALUE
    NOCYCLE
    CACHE 20;

-- ============================================================
-- STUDENT_ANSWERS SEQUENCE
-- ============================================================
CREATE SEQUENCE ANSWERS_SEQ
    START WITH 1
    INCREMENT BY 1
    NOMAXVALUE
    NOCYCLE
    CACHE 20;

-- ============================================================
-- RESULTS SEQUENCE
-- ============================================================
CREATE SEQUENCE RESULTS_SEQ
    START WITH 1
    INCREMENT BY 1
    NOMAXVALUE
    NOCYCLE
    CACHE 20;

-- ============================================================
-- GRADE_SHEETS SEQUENCE
-- ============================================================
CREATE SEQUENCE GRADESHEETS_SEQ
    START WITH 1
    INCREMENT BY 1
    NOMAXVALUE
    NOCYCLE
    CACHE 20;

-- ============================================================
-- ATTENDANCE SEQUENCE
-- ============================================================
CREATE SEQUENCE ATTENDANCE_SEQ
    START WITH 1
    INCREMENT BY 1
    NOMAXVALUE
    NOCYCLE
    CACHE 20;

-- ============================================================
-- EXAM_ELIGIBILITY SEQUENCE
-- ============================================================
CREATE SEQUENCE ELIGIBILITY_SEQ
    START WITH 1
    INCREMENT BY 1
    NOMAXVALUE
    NOCYCLE
    CACHE 20;

-- ============================================================
-- PLAGIARISM_REPORTS SEQUENCE
-- ============================================================
CREATE SEQUENCE PLAGIARISM_SEQ
    START WITH 1
    INCREMENT BY 1
    NOMAXVALUE
    NOCYCLE
    CACHE 20;

-- ============================================================
-- EXAM_ANALYTICS SEQUENCE
-- ============================================================
CREATE SEQUENCE ANALYTICS_SEQ
    START WITH 1
    INCREMENT BY 1
    NOMAXVALUE
    NOCYCLE
    CACHE 20;

-- ============================================================
-- NOTIFICATIONS SEQUENCE
-- ============================================================
CREATE SEQUENCE NOTIF_SEQ
    START WITH 1
    INCREMENT BY 1
    NOMAXVALUE
    NOCYCLE
    CACHE 20;

-- ============================================================
-- DISCIPLINARY_FLAGS SEQUENCE
-- ============================================================
CREATE SEQUENCE FLAGS_SEQ
    START WITH 1
    INCREMENT BY 1
    NOMAXVALUE
    NOCYCLE
    CACHE 20;

-- ============================================================
-- AUDIT_LOGS SEQUENCE
-- ============================================================
CREATE SEQUENCE AUDIT_SEQ
    START WITH 1
    INCREMENT BY 1
    NOMAXVALUE
    NOCYCLE
    CACHE 20;

-- ============================================================
-- ENROLLMENT NUMBER GENERATION SEQUENCE (for students)
-- This sequence generates year-prefixed enrollment numbers
-- Example: 2026-001, 2026-002, etc.
-- ============================================================
CREATE SEQUENCE ENROLL_SEQ
    START WITH 1
    INCREMENT BY 1
    NOMAXVALUE
    NOCYCLE
    CACHE 100;

-- ============================================================
-- Function to generate enrollment number
-- Usage: SELECT '2026-' || LPAD(ENROLL_SEQ.NEXTVAL, 4, '0') FROM DUAL;
-- ============================================================
CREATE OR REPLACE FUNCTION GENERATE_ENROLLMENT_NO(p_year IN NUMBER)
RETURN VARCHAR2 IS
    v_seq_val NUMBER;
    v_enroll_no VARCHAR2(20);
BEGIN
    v_seq_val := ENROLL_SEQ.NEXTVAL;
    v_enroll_no := p_year || '-' || LPAD(v_seq_val, 4, '0');
    RETURN v_enroll_no;
END GENERATE_ENROLLMENT_NO;
/

-- ============================================================
-- Function to generate faculty ID
-- Usage: SELECT 'FAC-' || LPAD(FACULTY_SEQ.NEXTVAL, 4, '0') FROM DUAL;
-- ============================================================
CREATE OR REPLACE FUNCTION GENERATE_FACULTY_ID(p_dept_code IN VARCHAR2)
RETURN VARCHAR2 IS
    v_seq_val NUMBER;
    v_faculty_id VARCHAR2(20);
BEGIN
    v_seq_val := FACULTY_SEQ.NEXTVAL;
    v_faculty_id := p_dept_code || '-FAC-' || LPAD(v_seq_val, 4, '0');
    RETURN v_faculty_id;
END GENERATE_FACULTY_ID;
/

SELECT 'All sequences created successfully' AS STATUS FROM DUAL;
