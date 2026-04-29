-- ============================================================
-- COLLEGE EXAMINATION & RESULT MANAGEMENT SYSTEM
-- STEP 5: Triggers (7 mandatory triggers)
-- ============================================================

-- ============================================================
-- TRIGGER 1: trg_login_audit
-- AFTER INSERT on SESSIONS - logs login to AUDIT_LOGS
-- Captures: user_id, ip_address, timestamp, device_info
-- ============================================================
CREATE OR REPLACE TRIGGER TRG_LOGIN_AUDIT
AFTER INSERT ON SESSIONS
FOR EACH ROW
DECLARE
    v_action VARCHAR2(100);
BEGIN
    v_action := 'LOGIN - Session created';
    
    INSERT INTO AUDIT_LOGS (LOG_ID, USER_ID, ACTION, TABLE_NAME, IP_ADDRESS, TIMESTAMP)
    VALUES (
        AUDIT_SEQ.NEXTVAL,
        :NEW.USER_ID,
        v_action,
        'SESSIONS',
        :NEW.IP_ADDRESS,
        SYSDATE
    );
    
    -- Update last login in users table
    UPDATE USERS
    SET LAST_LOGIN = SYSDATE
    WHERE USER_ID = :NEW.USER_ID;
    
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('Error in TRG_LOGIN_AUDIT: ' || SQLERRM);
END TRG_LOGIN_AUDIT;
/

-- ============================================================
-- TRIGGER 2: trg_cgpa_update
-- AFTER INSERT OR UPDATE on RESULTS - recalculates CGPA
-- Calls calculate_cgpa procedure
-- ============================================================
CREATE OR REPLACE TRIGGER TRG_CGPA_UPDATE
AFTER INSERT OR UPDATE OF MARKS_OBTAINED, STATUS ON RESULTS
FOR EACH ROW
DECLARE
    v_new_cgpa NUMBER;
BEGIN
    -- Only recalculate if result is published
    IF :NEW.STATUS = 'PUBLISHED' THEN
        CALCULATE_CGPA(:NEW.STUDENT_ID, v_new_cgpa);
    END IF;
    
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('Error in TRG_CGPA_UPDATE: ' || SQLERRM);
END TRG_CGPA_UPDATE;
/

-- ============================================================
-- TRIGGER 3: trg_notify_exam_scheduled
-- AFTER INSERT on EXAMS - notifies all enrolled students
-- Notifies students of that branch+semester about new exam
-- ============================================================
CREATE OR REPLACE TRIGGER TRG_NOTIFY_EXAM_SCHEDULED
AFTER INSERT ON EXAMS
FOR EACH ROW
DECLARE
    v_subject_name VARCHAR2(100);
BEGIN
    -- Get subject name
    SELECT SUBJECT_NAME INTO v_subject_name
    FROM SUBJECTS
    WHERE SUBJECT_ID = :NEW.SUBJECT_ID;
    
    -- Insert notification for all students of that branch+semester
    INSERT INTO NOTIFICATIONS (NOTIF_ID, USER_ID, TITLE, MESSAGE, NOTIF_TYPE, CREATED_AT)
    SELECT 
        NOTIF_SEQ.NEXTVAL,
        s.USER_ID,
        'New Exam Scheduled: ' || :NEW.EXAM_NAME,
        'Exam for ' || v_subject_name || ' has been scheduled on ' || 
        TO_CHAR(:NEW.EXAM_DATE, 'DD-MON-YYYY') || ' at ' || :NEW.START_TIME ||
        '. Room: ' || :NEW.ROOM_ID || '. Duration: ' || :NEW.DURATION_MINUTES || ' minutes.',
        'EXAM_SCHEDULE',
        SYSDATE
    FROM STUDENTS s
    WHERE s.BRANCH = :NEW.BRANCH
        AND s.SEMESTER = :NEW.SEMESTER
        AND s.IS_ACTIVE = 1;
    
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('Error in TRG_NOTIFY_EXAM_SCHEDULED: ' || SQLERRM);
END TRG_NOTIFY_EXAM_SCHEDULED;
/

-- ============================================================
-- TRIGGER 4: trg_auto_lock_attempt
-- AFTER UPDATE on EXAM_ATTEMPTS - flags suspicious attempts
-- If tab_switch_count > 3, sets status = SUSPICIOUS
-- Also inserts disciplinary flag
-- ============================================================
CREATE OR REPLACE TRIGGER TRG_AUTO_LOCK_ATTEMPT
AFTER UPDATE OF TAB_SWITCH_COUNT ON EXAM_ATTEMPTS
FOR EACH ROW
DECLARE
    v_exam_name VARCHAR2(100);
    v_student_name VARCHAR2(100);
BEGIN
    -- Check if tab switch count exceeds threshold
    IF :NEW.TAB_SWITCH_COUNT > 3 AND :OLD.STATUS = 'ONGOING' THEN
        -- Update attempt status to SUSPICIOUS
        UPDATE EXAM_ATTEMPTS
        SET STATUS = 'SUSPICIOUS'
        WHERE ATTEMPT_ID = :NEW.ATTEMPT_ID;
        
        -- Get exam and student info for notification
        SELECT e.EXAM_NAME INTO v_exam_name
        FROM EXAMS e
        WHERE e.EXAM_ID = :NEW.EXAM_ID;
        
        SELECT s.FULL_NAME INTO v_student_name
        FROM STUDENTS s
        WHERE s.STUDENT_ID = :NEW.STUDENT_ID;
        
        -- Insert disciplinary flag
        INSERT INTO DISCIPLINARY_FLAGS (
            FLAG_ID, STUDENT_ID, REASON, SEVERITY, RAISED_BY, RAISED_AT, STATUS
        )
        VALUES (
            FLAGS_SEQ.NEXTVAL,
            :NEW.STUDENT_ID,
            'Tab switch count (' || :NEW.TAB_SWITCH_COUNT || ') exceeded limit during exam: ' || v_exam_name,
            'HIGH',
            (SELECT FACULTY_ID FROM FACULTY WHERE USER_ID = :NEW.STUDENT_ID),
            SYSDATE,
            'OPEN'
        );
        
        -- Notify the student
        INSERT INTO NOTIFICATIONS (NOTIF_ID, USER_ID, TITLE, MESSAGE, NOTIF_TYPE, CREATED_AT)
        VALUES (
            NOTIF_SEQ.NEXTVAL,
            (SELECT USER_ID FROM STUDENTS WHERE STUDENT_ID = :NEW.STUDENT_ID),
            'Exam Flagged: ' || v_exam_name,
            'Your exam attempt has been flagged due to multiple tab switches. Please contact the examination office.',
            'DISCIPLINARY',
            SYSDATE
        );
    END IF;
    
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('Error in TRG_AUTO_LOCK_ATTEMPT: ' || SQLERRM);
END TRG_AUTO_LOCK_ATTEMPT;
/

-- ============================================================
-- TRIGGER 5: trg_publish_result_notify
-- AFTER UPDATE on RESULTS (status = PUBLISHED)
-- Notifies student with their marks and grade
-- ============================================================
CREATE OR REPLACE TRIGGER TRG_PUBLISH_RESULT_NOTIFY
AFTER UPDATE OF STATUS ON RESULTS
FOR EACH ROW
DECLARE
    v_student_name VARCHAR2(100);
    v_exam_name VARCHAR2(100);
    v_subject_name VARCHAR2(100);
BEGIN
    -- Only notify when status changes to PUBLISHED
    IF :NEW.STATUS = 'PUBLISHED' AND :OLD.STATUS = 'DRAFT' THEN
        -- Get student name
        SELECT s.FULL_NAME INTO v_student_name
        FROM STUDENTS s
        WHERE s.STUDENT_ID = :NEW.STUDENT_ID;
        
        -- Get exam and subject info
        SELECT e.EXAM_NAME, sub.SUBJECT_NAME
        INTO v_exam_name, v_subject_name
        FROM EXAMS e
        JOIN SUBJECTS sub ON e.SUBJECT_ID = sub.SUBJECT_ID
        WHERE e.EXAM_ID = :NEW.EXAM_ID;
        
        -- Insert notification for student
        INSERT INTO NOTIFICATIONS (NOTIF_ID, USER_ID, TITLE, MESSAGE, NOTIF_TYPE, CREATED_AT)
        VALUES (
            NOTIF_SEQ.NEXTVAL,
            (SELECT USER_ID FROM STUDENTS WHERE STUDENT_ID = :NEW.STUDENT_ID),
            'Result Published: ' || v_subject_name,
            'Your result for ' || v_exam_name || ' has been published. ' ||
            'Marks: ' || :NEW.MARKS_OBTAINED || '/' || :NEW.TOTAL_MARKS ||
            ' | Grade: ' || :NEW.GRADE_LETTER || ' | ' || :NEW.PASS_FAIL,
            'RESULT_PUBLISHED',
            SYSDATE
        );
    END IF;
    
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('Error in TRG_PUBLISH_RESULT_NOTIFY: ' || SQLERRM);
END TRG_PUBLISH_RESULT_NOTIFY;
/

-- ============================================================
-- TRIGGER 6: trg_plagiarism_flag
-- AFTER INSERT on PLAGIARISM_REPORTS (similarity > 70%)
-- Auto-inserts disciplinary flag and notifies examiner
-- ============================================================
CREATE OR REPLACE TRIGGER TRG_PLAGIARISM_FLAG
AFTER INSERT ON PLAGIARISM_REPORTS
FOR EACH ROW
DECLARE
    v_exam_name VARCHAR2(100);
    v_examiner_user_id NUMBER;
BEGIN
    -- Only flag if similarity exceeds threshold
    IF :NEW.SIMILARITY_SCORE > 70 THEN
        -- Get exam name
        SELECT EXAM_NAME INTO v_exam_name
        FROM EXAMS
        WHERE EXAM_ID = :NEW.EXAM_ID;
        
        -- Insert disciplinary flags for both students
        INSERT INTO DISCIPLINARY_FLAGS (
            FLAG_ID, STUDENT_ID, REASON, SEVERITY, RAISED_BY, RAISED_AT, STATUS
        )
        VALUES (
            FLAGS_SEQ.NEXTVAL,
            :NEW.STUDENT1_ID,
            'Plagiarism detected in ' || v_exam_name || '. Similarity: ' || :NEW.SIMILARITY_SCORE || '%',
            'HIGH',
            :NEW.REVIEWED_BY,
            SYSDATE,
            'OPEN'
        );
        
        INSERT INTO DISCIPLINARY_FLAGS (
            FLAG_ID, STUDENT_ID, REASON, SEVERITY, RAISED_BY, RAISED_AT, STATUS
        )
        VALUES (
            FLAGS_SEQ.NEXTVAL,
            :NEW.STUDENT2_ID,
            'Plagiarism detected in ' || v_exam_name || '. Similarity: ' || :NEW.SIMILARITY_SCORE || '%',
            'HIGH',
            :NEW.REVIEWED_BY,
            SYSDATE,
            'OPEN'
        );
        
        -- Notify examiner (user with role EXAMINER)
        SELECT USER_ID INTO v_examiner_user_id
        FROM USERS
        WHERE ROLE = 'EXAMINER'
        AND IS_ACTIVE = 1
        AND ROWNUM = 1;
        
        INSERT INTO NOTIFICATIONS (NOTIF_ID, USER_ID, TITLE, MESSAGE, NOTIF_TYPE, CREATED_AT)
        VALUES (
            NOTIF_SEQ.NEXTVAL,
            v_examiner_user_id,
            'Plagiarism Case: ' || v_exam_name,
            'High similarity (' || :NEW.SIMILARITY_SCORE || '%) detected between students. ' ||
            'Report ID: ' || :NEW.REPORT_ID || ' requires review.',
            'PLAGIARISM_ALERT',
            SYSDATE
        );
    END IF;
    
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('Error in TRG_PLAGIARISM_FLAG: ' || SQLERRM);
END TRG_PLAGIARISM_FLAG;
/

-- ============================================================
-- TRIGGER 7: trg_attendance_eligibility
-- AFTER INSERT OR UPDATE on ATTENDANCE
-- Recalculates eligibility for that student+subject
-- ============================================================
CREATE OR REPLACE TRIGGER TRG_ATTENDANCE_ELIGIBILITY
AFTER INSERT OR UPDATE ON ATTENDANCE
FOR EACH ROW
DECLARE
    v_eligible NUMBER;
    v_attendance_pct NUMBER;
    v_reason VARCHAR2(255);
    v_subject_name VARCHAR2(100);
    v_total_classes NUMBER := 0;
    v_attended NUMBER := 0;
BEGIN
    -- Count total classes for this student+subject
    SELECT COUNT(*) INTO v_total_classes
    FROM ATTENDANCE
    WHERE STUDENT_ID = :NEW.STUDENT_ID
        AND SUBJECT_ID = :NEW.SUBJECT_ID;
    
    -- Count classes attended
    SELECT COUNT(*) INTO v_attended
    FROM ATTENDANCE
    WHERE STUDENT_ID = :NEW.STUDENT_ID
        AND SUBJECT_ID = :NEW.SUBJECT_ID
        AND STATUS = 'P';
    
    -- Calculate percentage
    IF v_total_classes > 0 THEN
        v_attendance_pct := ROUND((v_attended / v_total_classes) * 100, 2);
    ELSE
        v_attendance_pct := 0;
    END IF;
    
    -- Determine eligibility
    IF v_attendance_pct >= 75 THEN
        v_eligible := 1;
    ELSE
        v_eligible := 0;
    END IF;
    
    -- Get subject name
    SELECT SUBJECT_NAME INTO v_subject_name
    FROM SUBJECTS
    WHERE SUBJECT_ID = :NEW.SUBJECT_ID;
    
    -- Update any pending eligibility records for this student+subject exams
    UPDATE EXAM_ELIGIBILITY ee
    SET ATTENDANCE_PCT = v_attendance_pct,
        IS_ELIGIBLE = v_eligible,
        REASON = CASE 
            WHEN v_eligible = 1 THEN 'ELIGIBLE: Attendance ' || v_attendance_pct || '% meets 75% requirement'
            ELSE 'NOT_ELIGIBLE: Attendance ' || v_attendance_pct || '% below 75% for ' || v_subject_name
        END,
        CHECKED_AT = SYSDATE
    WHERE ee.STUDENT_ID = :NEW.STUDENT_ID
        AND ee.EXAM_ID IN (
            SELECT EXAM_ID FROM EXAMS 
            WHERE SUBJECT_ID = :NEW.SUBJECT_ID 
            AND STATUS IN ('SCHEDULED', 'ONGOING')
        );
    
    -- Notify student if they become ineligible
    IF v_eligible = 0 THEN
        INSERT INTO NOTIFICATIONS (NOTIF_ID, USER_ID, TITLE, MESSAGE, NOTIF_TYPE, CREATED_AT)
        VALUES (
            NOTIF_SEQ.NEXTVAL,
            (SELECT USER_ID FROM STUDENTS WHERE STUDENT_ID = :NEW.STUDENT_ID),
            'Low Attendance Alert: ' || v_subject_name,
            'Your attendance in ' || v_subject_name || ' has dropped to ' || v_attendance_pct || 
            '%. You need 75% minimum to be eligible for exams.',
            'ATTENDANCE_ALERT',
            SYSDATE
        );
    END IF;
    
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('Error in TRG_ATTENDANCE_ELIGIBILITY: ' || SQLERRM);
END TRG_ATTENDANCE_ELIGIBILITY;
/

-- ============================================================
-- BONUS TRIGGER: trg_user_created_notify
-- AFTER INSERT on USERS - sends welcome notification
-- ============================================================
CREATE OR REPLACE TRIGGER TRG_USER_CREATED_NOTIFY
AFTER INSERT ON USERS
FOR EACH ROW
BEGIN
    INSERT INTO NOTIFICATIONS (NOTIF_ID, USER_ID, TITLE, MESSAGE, NOTIF_TYPE, CREATED_AT)
    VALUES (
        NOTIF_SEQ.NEXTVAL,
        :NEW.USER_ID,
        'Welcome to College Exam System',
        'Your account has been created successfully. Please complete your profile and contact admin for role verification.',
        'SYSTEM',
        SYSDATE
    );
    
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('Error in TRG_USER_CREATED_NOTIFY: ' || SQLERRM);
END TRG_USER_CREATED_NOTIFY;
/

-- ============================================================
-- BONUS TRIGGER: trg_result_insert_auto_grade
-- AFTER INSERT on RESULTS - auto-fills grade if not set
-- ============================================================
CREATE OR REPLACE TRIGGER TRG_RESULT_INSERT_AUTO_GRADE
BEFORE INSERT ON RESULTS
FOR EACH ROW
DECLARE
    v_grade_letter VARCHAR2(2);
    v_grade_points NUMBER(3,2);
BEGIN
    -- Auto-calculate grade if not provided
    IF :NEW.GRADE_LETTER IS NULL OR :NEW.GRADE_POINTS IS NULL THEN
        CALCULATE_GRADE(:NEW.MARKS_OBTAINED, :NEW.TOTAL_MARKS, v_grade_letter, v_grade_points);
        
        :NEW.GRADE_LETTER := v_grade_letter;
        :NEW.GRADE_POINTS := v_grade_points;
    END IF;
    
    -- Auto-set pass/fail
    IF :NEW.PERCENTAGE >= 40 THEN
        :NEW.PASS_FAIL := 'PASS';
    ELSE
        :NEW.PASS_FAIL := 'FAIL';
    END IF;
    
    -- Set graded timestamp
    :NEW.GRADED_AT := SYSDATE;
    
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('Error in TRG_RESULT_INSERT_AUTO_GRADE: ' || SQLERRM);
END TRG_RESULT_INSERT_AUTO_GRADE;
/

SELECT 'All triggers created successfully' AS STATUS FROM DUAL;
