-- ============================================================
-- COLLEGE EXAMINATION & RESULT MANAGEMENT SYSTEM
-- STEP 4: Stored Procedures (6 mandatory + additional helpers)
-- ============================================================

-- ============================================================
-- PROCEDURE 1: validate_user_role
-- Validates if a user has a specific role
-- IN: p_user_id, p_role
-- OUT: p_is_valid (BOOLEAN as NUMBER 0/1)
-- ============================================================
CREATE OR REPLACE PROCEDURE VALIDATE_USER_ROLE(
    p_user_id IN NUMBER,
    p_role IN VARCHAR2,
    p_is_valid OUT NUMBER
)
IS
    v_count NUMBER;
BEGIN
    SELECT COUNT(*) INTO v_count
    FROM USERS
    WHERE USER_ID = p_user_id
        AND ROLE = p_role
        AND IS_ACTIVE = 1;
    
    IF v_count > 0 THEN
        p_is_valid := 1;
    ELSE
        p_is_valid := 0;
    END IF;
    
EXCEPTION
    WHEN OTHERS THEN
        p_is_valid := 0;
        DBMS_OUTPUT.PUT_LINE('Error in VALIDATE_USER_ROLE: ' || SQLERRM);
END VALIDATE_USER_ROLE;
/

-- ============================================================
-- PROCEDURE 2: generate_exam_paper
-- Randomly selects questions from question bank for an exam
-- Based on difficulty distribution
-- ============================================================
CREATE OR REPLACE PROCEDURE GENERATE_EXAM_PAPER(
    p_subject_id IN NUMBER,
    p_exam_id IN NUMBER,
    p_easy_count IN NUMBER,
    p_medium_count IN NUMBER,
    p_hard_count IN NUMBER,
    p_result OUT VARCHAR2
)
IS
    v_easy_qty NUMBER := p_easy_count;
    v_medium_qty NUMBER := p_medium_count;
    v_hard_qty NUMBER := p_hard_count;
    v_question_id NUMBER;
    v_marks NUMBER;
    v_order NUMBER := 1;
    v_total_questions NUMBER := p_easy_count + p_medium_count + p_hard_count;
    
    CURSOR c_easy IS SELECT QUESTION_ID, MARKS 
                     FROM QUESTION_BANK 
                     WHERE SUBJECT_ID = p_subject_id 
                         AND DIFFICULTY = 'EASY'
                         AND QUESTION_TYPE = 'MCQ'
                     ORDER BY DBMS_RANDOM.VALUE;
    
    CURSOR c_medium IS SELECT QUESTION_ID, MARKS 
                       FROM QUESTION_BANK 
                       WHERE SUBJECT_ID = p_subject_id 
                           AND DIFFICULTY = 'MEDIUM'
                           AND QUESTION_TYPE = 'MCQ'
                       ORDER BY DBMS_RANDOM.VALUE;
    
    CURSOR c_hard IS SELECT QUESTION_ID, MARKS 
                     FROM QUESTION_BANK 
                     WHERE SUBJECT_ID = p_subject_id 
                         AND DIFFICULTY = 'HARD'
                         AND QUESTION_TYPE = 'MCQ'
                     ORDER BY DBMS_RANDOM.VALUE;
BEGIN
    -- Clear existing questions for this exam
    DELETE FROM EXAM_QUESTIONS WHERE EXAM_ID = p_exam_id;
    
    -- Insert Easy questions
    FOR q IN c_easy LOOP
        EXIT WHEN v_easy_qty <= 0;
        
        SELECT EQ_SEQ.NEXTVAL INTO v_question_id FROM DUAL;
        
        INSERT INTO EXAM_QUESTIONS (EQ_ID, EXAM_ID, QUESTION_ID, QUESTION_ORDER, MARKS_ALLOTTED)
        VALUES (v_question_id, p_exam_id, q.QUESTION_ID, v_order, q.MARKS);
        
        v_order := v_order + 1;
        v_easy_qty := v_easy_qty - 1;
    END LOOP;
    
    -- Insert Medium questions
    FOR q IN c_medium LOOP
        EXIT WHEN v_medium_qty <= 0;
        
        SELECT EQ_SEQ.NEXTVAL INTO v_question_id FROM DUAL;
        
        INSERT INTO EXAM_QUESTIONS (EQ_ID, EXAM_ID, QUESTION_ID, QUESTION_ORDER, MARKS_ALLOTTED)
        VALUES (v_question_id, p_exam_id, q.QUESTION_ID, v_order, q.MARKS);
        
        v_order := v_order + 1;
        v_medium_qty := v_medium_qty - 1;
    END LOOP;
    
    -- Insert Hard questions
    FOR q IN c_hard LOOP
        EXIT WHEN v_hard_qty <= 0;
        
        SELECT EQ_SEQ.NEXTVAL INTO v_question_id FROM DUAL;
        
        INSERT INTO EXAM_QUESTIONS (EQ_ID, EXAM_ID, QUESTION_ID, QUESTION_ORDER, MARKS_ALLOTTED)
        VALUES (v_question_id, p_exam_id, q.QUESTION_ID, v_order, q.MARKS);
        
        v_order := v_order + 1;
        v_hard_qty := v_hard_qty - 1;
    END LOOP;
    
    p_result := 'SUCCESS: Generated ' || (v_order - 1) || ' questions for exam ' || p_exam_id;
    
    COMMIT;
    
EXCEPTION
    WHEN OTHERS THEN
        ROLLBACK;
        p_result := 'ERROR: ' || SQLERRM;
        DBMS_OUTPUT.PUT_LINE('Error in GENERATE_EXAM_PAPER: ' || SQLERRM);
END GENERATE_EXAM_PAPER;
/

-- ============================================================
-- PROCEDURE 3: calculate_grade
-- Calculates grade letter and grade points based on marks
-- Grading Scale:
-- O: >=90, A+: >=80, A: >=70, B+: >=60, B: >=50, C: >=40, F: <40
-- ============================================================
CREATE OR REPLACE PROCEDURE CALCULATE_GRADE(
    p_marks IN NUMBER,
    p_total IN NUMBER,
    p_grade_letter OUT VARCHAR2,
    p_grade_points OUT NUMBER
)
IS
    v_percentage NUMBER;
BEGIN
    v_percentage := (p_marks / p_total) * 100;
    
    IF v_percentage >= 90 THEN
        p_grade_letter := 'O';
        p_grade_points := 10.00;
    ELSIF v_percentage >= 80 THEN
        p_grade_letter := 'A+';
        p_grade_points := 9.00;
    ELSIF v_percentage >= 70 THEN
        p_grade_letter := 'A';
        p_grade_points := 8.00;
    ELSIF v_percentage >= 60 THEN
        p_grade_letter := 'B+';
        p_grade_points := 7.00;
    ELSIF v_percentage >= 50 THEN
        p_grade_letter := 'B';
        p_grade_points := 6.00;
    ELSIF v_percentage >= 40 THEN
        p_grade_letter := 'C';
        p_grade_points := 5.00;
    ELSE
        p_grade_letter := 'F';
        p_grade_points := 0.00;
    END IF;
    
EXCEPTION
    WHEN OTHERS THEN
        p_grade_letter := 'F';
        p_grade_points := 0.00;
        DBMS_OUTPUT.PUT_LINE('Error in CALCULATE_GRADE: ' || SQLERRM);
END CALCULATE_GRADE;
/

-- ============================================================
-- PROCEDURE 4: calculate_cgpa
-- Recalculates CGPA for a student based on all published results
-- Called by trigger on RESULTS insert/update
-- ============================================================
CREATE OR REPLACE PROCEDURE CALCULATE_CGPA(
    p_student_id IN NUMBER,
    p_new_cgpa OUT NUMBER
)
IS
    v_total_points NUMBER := 0;
    v_total_credits NUMBER := 0;
    v_backlog_count NUMBER := 0;
BEGIN
    -- Calculate weighted CGPA from all published results
    SELECT SUM(r.GRADE_POINTS * s.CREDITS) INTO v_total_points
    FROM RESULTS r
    JOIN EXAMS e ON r.EXAM_ID = e.EXAM_ID
    JOIN SUBJECTS s ON e.SUBJECT_ID = s.SUBJECT_ID
    WHERE r.STUDENT_ID = p_student_id
        AND r.STATUS = 'PUBLISHED';
    
    SELECT SUM(s.CREDITS) INTO v_total_credits
    FROM RESULTS r
    JOIN EXAMS e ON r.EXAM_ID = e.EXAM_ID
    JOIN SUBJECTS s ON e.SUBJECT_ID = s.SUBJECT_ID
    WHERE r.STUDENT_ID = p_student_id
        AND r.STATUS = 'PUBLISHED';
    
    -- Count backlogs (failed subjects)
    SELECT COUNT(DISTINCT e.SUBJECT_ID) INTO v_backlog_count
    FROM RESULTS r
    JOIN EXAMS e ON r.EXAM_ID = e.EXAM_ID
    WHERE r.STUDENT_ID = p_student_id
        AND r.PASS_FAIL = 'FAIL'
        AND r.STATUS = 'PUBLISHED';
    
    -- Calculate CGPA
    IF v_total_credits > 0 THEN
        p_new_cgpa := ROUND(v_total_points / v_total_credits, 2);
    ELSE
        p_new_cgpa := 0.00;
    END IF;
    
    -- Update student record
    UPDATE STUDENTS
    SET CURRENT_CGPA = p_new_cgpa,
        BACKLOG_COUNT = v_backlog_count
    WHERE STUDENT_ID = p_student_id;
    
    COMMIT;
    
EXCEPTION
    WHEN OTHERS THEN
        ROLLBACK;
        p_new_cgpa := 0.00;
        DBMS_OUTPUT.PUT_LINE('Error in CALCULATE_CGPA: ' || SQLERRM);
END CALCULATE_CGPA;
/

-- ============================================================
-- PROCEDURE 5: generate_grade_sheet
-- Generates grade sheet for a student for a specific semester
-- Calculates SGPA, CGPA, total credits, backlogs
-- ============================================================
CREATE OR REPLACE PROCEDURE GENERATE_GRADE_SHEET(
    p_student_id IN NUMBER,
    p_semester IN NUMBER,
    p_sgpa OUT NUMBER,
    p_cgpa OUT NUMBER,
    p_credits OUT NUMBER,
    p_backlogs OUT NUMBER,
    p_result OUT VARCHAR2
)
IS
    v_total_points NUMBER := 0;
    v_semester_credits NUMBER := 0;
    v_all_credits NUMBER := 0;
    v_all_points NUMBER := 0;
    v_backlog_count NUMBER := 0;
    v_existing_sheet NUMBER;
BEGIN
    -- Check if grade sheet already exists
    SELECT COUNT(*) INTO v_existing_sheet
    FROM GRADE_SHEETS
    WHERE STUDENT_ID = p_student_id AND SEMESTER = p_semester;
    
    -- Calculate SGPA for the semester
    SELECT SUM(r.GRADE_POINTS * s.CREDITS) INTO v_total_points
    FROM RESULTS r
    JOIN EXAMS e ON r.EXAM_ID = e.EXAM_ID
    JOIN SUBJECTS s ON e.SUBJECT_ID = s.SUBJECT_ID
    WHERE r.STUDENT_ID = p_student_id
        AND s.SEMESTER = p_semester
        AND r.STATUS = 'PUBLISHED';
    
    SELECT SUM(s.CREDITS) INTO v_semester_credits
    FROM RESULTS r
    JOIN EXAMS e ON r.EXAM_ID = e.EXAM_ID
    JOIN SUBJECTS s ON e.SUBJECT_ID = s.SUBJECT_ID
    WHERE r.STUDENT_ID = p_student_id
        AND s.SEMESTER = p_semester
        AND r.STATUS = 'PUBLISHED';
    
    -- Calculate SGPA
    IF v_semester_credits > 0 THEN
        p_sgpa := ROUND(v_total_points / v_semester_credits, 2);
    ELSE
        p_sgpa := 0.00;
    END IF;
    
    -- Calculate CGPA (all semesters up to this one)
    SELECT SUM(r.GRADE_POINTS * s.CREDITS) INTO v_all_points
    FROM RESULTS r
    JOIN EXAMS e ON r.EXAM_ID = e.EXAM_ID
    JOIN SUBJECTS s ON e.SUBJECT_ID = s.SUBJECT_ID
    WHERE r.STUDENT_ID = p_student_id
        AND s.SEMESTER <= p_semester
        AND r.STATUS = 'PUBLISHED';
    
    SELECT SUM(s.CREDITS) INTO v_all_credits
    FROM RESULTS r
    JOIN EXAMS e ON r.EXAM_ID = e.EXAM_ID
    JOIN SUBJECTS s ON e.SUBJECT_ID = s.SUBJECT_ID
    WHERE r.STUDENT_ID = p_student_id
        AND s.SEMESTER <= p_semester
        AND r.STATUS = 'PUBLISHED';
    
    IF v_all_credits > 0 THEN
        p_cgpa := ROUND(v_all_points / v_all_credits, 2);
    ELSE
        p_cgpa := 0.00;
    END IF;
    
    -- Count backlogs
    SELECT COUNT(DISTINCT e.SUBJECT_ID) INTO v_backlog_count
    FROM RESULTS r
    JOIN EXAMS e ON r.EXAM_ID = e.EXAM_ID
    WHERE r.STUDENT_ID = p_student_id
        AND r.PASS_FAIL = 'FAIL'
        AND r.STATUS = 'PUBLISHED';
    
    p_credits := v_semester_credits;
    p_backlogs := v_backlog_count;
    
    -- Insert or update grade sheet
    IF v_existing_sheet > 0 THEN
        UPDATE GRADE_SHEETS
        SET SGPA = p_sgpa,
            CGPA = p_cgpa,
            TOTAL_CREDITS = p_credits,
            BACKLOGS = p_backlogs,
            GENERATED_AT = SYSDATE
        WHERE STUDENT_ID = p_student_id AND SEMESTER = p_semester;
    ELSE
        INSERT INTO GRADE_SHEETS (SHEET_ID, STUDENT_ID, SEMESTER, SGPA, CGPA, TOTAL_CREDITS, BACKLOGS, GENERATED_AT)
        VALUES (GRADESHEETS_SEQ.NEXTVAL, p_student_id, p_semester, p_sgpa, p_cgpa, p_credits, p_backlogs, SYSDATE);
    END IF;
    
    -- Update student CGPA
    UPDATE STUDENTS
    SET CURRENT_CGPA = p_cgpa,
        BACKLOG_COUNT = p_backlogs
    WHERE STUDENT_ID = p_student_id;
    
    COMMIT;
    p_result := 'SUCCESS';
    
EXCEPTION
    WHEN OTHERS THEN
        ROLLBACK;
        p_sgpa := 0.00;
        p_cgpa := 0.00;
        p_credits := 0;
        p_backlogs := 0;
        p_result := 'ERROR: ' || SQLERRM;
        DBMS_OUTPUT.PUT_LINE('Error in GENERATE_GRADE_SHEET: ' || SQLERRM);
END GENERATE_GRADE_SHEET;
/

-- ============================================================
-- PROCEDURE 6: check_exam_eligibility
-- Checks if a student is eligible for an exam based on attendance
-- ============================================================
CREATE OR REPLACE PROCEDURE CHECK_EXAM_ELIGIBILITY(
    p_student_id IN NUMBER,
    p_exam_id IN NUMBER,
    p_is_eligible OUT NUMBER,
    p_attendance_pct OUT NUMBER,
    p_reason OUT VARCHAR2
)
IS
    v_subject_id NUMBER;
    v_total_classes NUMBER := 0;
    v_attended NUMBER := 0;
    v_attendance_pct NUMBER;
BEGIN
    -- Get subject for this exam
    SELECT SUBJECT_ID INTO v_subject_id
    FROM EXAMS
    WHERE EXAM_ID = p_exam_id;
    
    -- Count total classes held
    SELECT COUNT(*) INTO v_total_classes
    FROM ATTENDANCE
    WHERE STUDENT_ID = p_student_id
        AND SUBJECT_ID = v_subject_id;
    
    -- Count classes attended
    SELECT COUNT(*) INTO v_attended
    FROM ATTENDANCE
    WHERE STUDENT_ID = p_student_id
        AND SUBJECT_ID = v_subject_id
        AND STATUS = 'P';
    
    -- Calculate attendance percentage
    IF v_total_classes > 0 THEN
        v_attendance_pct := ROUND((v_attended / v_total_classes) * 100, 2);
    ELSE
        v_attendance_pct := 0;
    END IF;
    
    p_attendance_pct := v_attendance_pct;
    
    -- Check eligibility (75% required)
    IF v_attendance_pct >= 75 THEN
        p_is_eligible := 1;
        p_reason := 'ELIGIBLE: Attendance ' || v_attendance_pct || '% meets minimum 75% requirement';
    ELSE
        p_is_eligible := 0;
        p_reason := 'NOT_ELIGIBLE: Attendance ' || v_attendance_pct || '% is below 75% requirement';
    END IF;
    
    -- Update eligibility record
    MERGE INTO EXAM_ELIGIBILITY target
    USING (SELECT p_student_id AS STUDENT_ID, p_exam_id AS EXAM_ID FROM DUAL) source
    ON (target.STUDENT_ID = source.STUDENT_ID AND target.EXAM_ID = source.EXAM_ID)
    WHEN MATCHED THEN
        UPDATE SET 
            ATTENDANCE_PCT = p_attendance_pct,
            IS_ELIGIBLE = p_is_eligible,
            REASON = p_reason,
            CHECKED_AT = SYSDATE
    WHEN NOT MATCHED THEN
        INSERT (ELIGIBILITY_ID, STUDENT_ID, EXAM_ID, ATTENDANCE_PCT, IS_ELIGIBLE, REASON, CHECKED_AT)
        VALUES (ELIGIBILITY_SEQ.NEXTVAL, p_student_id, p_exam_id, p_attendance_pct, p_is_eligible, p_reason, SYSDATE);
    
    COMMIT;
    
EXCEPTION
    WHEN OTHERS THEN
        ROLLBACK;
        p_is_eligible := 0;
        p_attendance_pct := 0;
        p_reason := 'ERROR: ' || SQLERRM;
        DBMS_OUTPUT.PUT_LINE('Error in CHECK_EXAM_ELIGIBILITY: ' || SQLERRM);
END CHECK_EXAM_ELIGIBILITY;
/

-- ============================================================
-- PROCEDURE 7: check_promotion_eligibility
-- Checks if a student is eligible for promotion to next semester
-- Requirements: CGPA >= 4.0 AND backlog_count <= 2
-- ============================================================
CREATE OR REPLACE PROCEDURE CHECK_PROMOTION_ELIGIBILITY(
    p_student_id IN NUMBER,
    p_semester IN NUMBER,
    p_eligible OUT VARCHAR2,
    p_reason OUT VARCHAR2
)
IS
    v_cgpa NUMBER;
    v_backlog_count NUMBER;
BEGIN
    -- Get student CGPA and backlog count
    SELECT CURRENT_CGPA, BACKLOG_COUNT
    INTO v_cgpa, v_backlog_count
    FROM STUDENTS
    WHERE STUDENT_ID = p_student_id;
    
    -- Check promotion criteria
    IF v_cgpa >= 4.0 AND v_backlog_count <= 2 THEN
        p_eligible := 'ELIGIBLE';
        p_reason := 'Student has CGPA ' || v_cgpa || ' and ' || v_backlog_count || ' backlogs - meets promotion criteria';
    ELSIF v_cgpa < 4.0 AND v_backlog_count > 2 THEN
        p_eligible := 'NOT_ELIGIBLE';
        p_reason := 'CGPA ' || v_cgpa || ' below 4.0 AND ' || v_backlog_count || ' backlogs exceed limit of 2';
    ELSIF v_cgpa < 4.0 THEN
        p_eligible := 'NOT_ELIGIBLE';
        p_reason := 'CGPA ' || v_cgpa || ' is below minimum required 4.0';
    ELSE
        p_eligible := 'NOT_ELIGIBLE';
        p_reason := 'Backlog count ' || v_backlog_count || ' exceeds maximum allowed 2';
    END IF;
    
EXCEPTION
    WHEN OTHERS THEN
        p_eligible := 'NOT_ELIGIBLE';
        p_reason := 'ERROR: ' || SQLERRM;
        DBMS_OUTPUT.PUT_LINE('Error in CHECK_PROMOTION_ELIGIBILITY: ' || SQLERRM);
END CHECK_PROMOTION_ELIGIBILITY;
/

-- ============================================================
-- PROCEDURE 8: schedule_exam (with conflict validation)
-- Validates exam schedule for conflicts before inserting
-- ============================================================
CREATE OR REPLACE PROCEDURE SCHEDULE_EXAM(
    p_subject_id IN NUMBER,
    p_date IN DATE,
    p_room_id IN NUMBER,
    p_start_time IN VARCHAR2,
    p_end_time IN VARCHAR2,
    p_branch IN VARCHAR2,
    p_semester IN NUMBER,
    p_result OUT VARCHAR2
)
IS
    v_conflict_count NUMBER := 0;
    v_room_capacity NUMBER := 0;
    v_enrolled_count NUMBER := 0;
BEGIN
    -- Check for schedule conflicts (same branch+semester+time slot)
    SELECT COUNT(*) INTO v_conflict_count
    FROM EXAMS
    WHERE EXAM_DATE = p_date
        AND BRANCH = p_branch
        AND SEMESTER = p_semester
        AND STATUS IN ('SCHEDULED', 'ONGOING')
        AND (
            (p_start_time BETWEEN START_TIME AND END_TIME)
            OR (p_end_time BETWEEN START_TIME AND END_TIME)
            OR (START_TIME BETWEEN p_start_time AND p_end_time)
        );
    
    IF v_conflict_count > 0 THEN
        p_result := 'CONFLICT: Exam schedule conflicts with existing exam in same time slot';
        RETURN;
    END IF;
    
    -- Check room capacity vs enrolled students
    SELECT CAPACITY INTO v_room_capacity
    FROM ROOMS
    WHERE ROOM_ID = p_room_id;
    
    SELECT COUNT(DISTINCT STUDENT_ID) INTO v_enrolled_count
    FROM STUDENTS
    WHERE BRANCH = p_branch AND SEMESTER = p_semester AND IS_ACTIVE = 1;
    
    IF v_enrolled_count > v_room_capacity THEN
        p_result := 'CAPACITY_WARNING: Room capacity ' || v_room_capacity || ' is less than enrolled students ' || v_enrolled_count;
    ELSE
        p_result := 'VALID: Room capacity adequate';
    END IF;
    
EXCEPTION
    WHEN OTHERS THEN
        p_result := 'ERROR: ' || SQLERRM;
        DBMS_OUTPUT.PUT_LINE('Error in SCHEDULE_EXAM: ' || SQLERRM);
END SCHEDULE_EXAM;
/

-- ============================================================
-- PROCEDURE 9: record_login_audit
-- Records login attempt in audit logs
-- ============================================================
CREATE OR REPLACE PROCEDURE RECORD_LOGIN_AUDIT(
    p_user_id IN NUMBER,
    p_ip_address IN VARCHAR2,
    p_device_info IN VARCHAR2,
    p_action IN VARCHAR2
)
IS
BEGIN
    INSERT INTO AUDIT_LOGS (LOG_ID, USER_ID, ACTION, TABLE_NAME, IP_ADDRESS, TIMESTAMP)
    VALUES (AUDIT_SEQ.NEXTVAL, p_user_id, p_action, 'SESSIONS', p_ip_address, SYSDATE);
    
    COMMIT;
    
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('Error in RECORD_LOGIN_AUDIT: ' || SQLERRM);
END RECORD_LOGIN_AUDIT;
/

SELECT 'All stored procedures created successfully' AS STATUS FROM DUAL;
