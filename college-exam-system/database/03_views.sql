-- ============================================================
-- COLLEGE EXAMINATION & RESULT MANAGEMENT SYSTEM
-- STEP 3: Views (4 mandatory views)
-- ============================================================

-- ============================================================
-- VIEW 1: upcoming_exams_view
-- Joins EXAMS + SUBJECTS + ROOMS filtered by future dates
-- Used by: Students to see their upcoming exams
-- ============================================================
CREATE OR REPLACE VIEW UPCOMING_EXAMS_VIEW AS
SELECT 
    e.EXAM_ID,
    e.EXAM_NAME,
    e.EXAM_DATE,
    e.START_TIME,
    e.END_TIME,
    e.DURATION_MINUTES,
    e.EXAM_TYPE,
    e.STATUS,
    e.TOTAL_MARKS,
    e.PASSING_MARKS,
    s.SUBJECT_CODE,
    s.SUBJECT_NAME,
    r.ROOM_NUMBER,
    r.BLOCK,
    e.BRANCH,
    e.SEMESTER,
    e.SECTION
FROM EXAMS e
JOIN SUBJECTS s ON e.SUBJECT_ID = s.SUBJECT_ID
LEFT JOIN ROOMS r ON e.ROOM_ID = r.ROOM_ID
WHERE e.EXAM_DATE >= TRUNC(SYSDATE)
    AND e.STATUS IN ('SCHEDULED', 'ONGOING')
ORDER BY e.EXAM_DATE ASC, e.START_TIME ASC;

-- ============================================================
-- VIEW 2: student_performance_view
-- All marks and grades per student across all exams
-- Used by: Faculty, HOD for analytics; Students for transcripts
-- ============================================================
CREATE OR REPLACE VIEW STUDENT_PERFORMANCE_VIEW AS
SELECT 
    st.STUDENT_ID,
    st.ENROLLMENT_NO,
    st.FULL_NAME AS STUDENT_NAME,
    st.BRANCH,
    st.SEMESTER,
    s.SUBJECT_ID,
    s.SUBJECT_CODE,
    s.SUBJECT_NAME,
    s.CREDITS,
    e.EXAM_ID,
    e.EXAM_NAME,
    e.EXAM_DATE,
    r.MARKS_OBTAINED,
    r.TOTAL_MARKS,
    r.PERCENTAGE,
    r.GRADE_LETTER,
    r.GRADE_POINTS,
    r.PASS_FAIL,
    r.STATUS AS RESULT_STATUS,
    r.GRADED_AT
FROM STUDENTS st
JOIN USERS u ON st.USER_ID = u.USER_ID
JOIN RESULTS r ON st.STUDENT_ID = r.STUDENT_ID
JOIN EXAMS e ON r.EXAM_ID = e.EXAM_ID
JOIN SUBJECTS s ON e.SUBJECT_ID = s.SUBJECT_ID
ORDER BY st.ENROLLMENT_NO, s.SEMESTER, e.EXAM_DATE;

-- ============================================================
-- VIEW 3: subject_analytics_view
-- Aggregated analytics per subject per exam
-- Used by: Faculty to analyze question difficulty
-- ============================================================
CREATE OR REPLACE VIEW SUBJECT_ANALYTICS_VIEW AS
SELECT 
    e.EXAM_ID,
    e.EXAM_NAME,
    e.EXAM_DATE,
    s.SUBJECT_ID,
    s.SUBJECT_CODE,
    s.SUBJECT_NAME,
    COUNT(DISTINCT r.STUDENT_ID) AS TOTAL_STUDENTS,
    AVG(r.MARKS_OBTAINED) AS AVG_MARKS,
    MAX(r.MARKS_OBTAINED) AS MAX_MARKS,
    MIN(r.MARKS_OBTAINED) AS MIN_MARKS,
    ROUND((SUM(CASE WHEN r.PASS_FAIL = 'PASS' THEN 1 ELSE 0 END) / COUNT(*)) * 100, 2) AS PASS_PERCENTAGE,
    AVG(r.PERCENTAGE) AS AVG_PERCENTAGE,
    COUNT(DISTINCT CASE WHEN r.PERCENTAGE >= 90 THEN r.STUDENT_ID END) AS O_GRADE_COUNT,
    COUNT(DISTINCT CASE WHEN r.PERCENTAGE >= 80 AND r.PERCENTAGE < 90 THEN r.STUDENT_ID END) AS A_PLUS_COUNT,
    COUNT(DISTINCT CASE WHEN r.PERCENTAGE >= 70 AND r.PERCENTAGE < 80 THEN r.STUDENT_ID END) AS A_COUNT,
    COUNT(DISTINCT CASE WHEN r.PERCENTAGE >= 60 AND r.PERCENTAGE < 70 THEN r.STUDENT_ID END) AS B_PLUS_COUNT,
    COUNT(DISTINCT CASE WHEN r.PERCENTAGE >= 50 AND r.PERCENTAGE < 60 THEN r.STUDENT_ID END) AS B_COUNT,
    COUNT(DISTINCT CASE WHEN r.PERCENTAGE >= 40 AND r.PERCENTAGE < 50 THEN r.STUDENT_ID END) AS C_COUNT,
    COUNT(DISTINCT CASE WHEN r.PERCENTAGE < 40 THEN r.STUDENT_ID END) AS F_COUNT
FROM EXAMS e
JOIN SUBJECTS s ON e.SUBJECT_ID = s.SUBJECT_ID
JOIN RESULTS r ON e.EXAM_ID = r.EXAM_ID
WHERE r.STATUS = 'PUBLISHED'
GROUP BY e.EXAM_ID, e.EXAM_NAME, e.EXAM_DATE, s.SUBJECT_ID, s.SUBJECT_CODE, s.SUBJECT_NAME
ORDER BY s.SUBJECT_CODE, e.EXAM_DATE DESC;

-- ============================================================
-- VIEW 4: attendance_summary_view
-- Aggregated attendance per student per subject
-- Used by: Faculty, Admin to check eligibility
-- ============================================================
CREATE OR REPLACE VIEW ATTENDANCE_SUMMARY_VIEW AS
SELECT 
    st.STUDENT_ID,
    st.ENROLLMENT_NO,
    st.FULL_NAME AS STUDENT_NAME,
    st.BRANCH,
    st.SEMESTER,
    sub.SUBJECT_ID,
    sub.SUBJECT_CODE,
    sub.SUBJECT_NAME,
    COUNT(a.ATTENDANCE_ID) AS TOTAL_CLASSES,
    SUM(CASE WHEN a.STATUS = 'P' THEN 1 ELSE 0 END) AS CLASSES_ATTENDED,
    SUM(CASE WHEN a.STATUS = 'A' THEN 1 ELSE 0 END) AS CLASSES_MISSED,
    SUM(CASE WHEN a.STATUS = 'L' THEN 1 ELSE 0 END) AS CLASSES_LEAVE,
    ROUND((SUM(CASE WHEN a.STATUS = 'P' THEN 1 ELSE 0 END) / COUNT(a.ATTENDANCE_ID)) * 100, 2) AS ATTENDANCE_PERCENTAGE,
    CASE 
        WHEN (SUM(CASE WHEN a.STATUS = 'P' THEN 1 ELSE 0 END) / COUNT(a.ATTENDANCE_ID)) * 100 >= 75 
        THEN 'ELIGIBLE' 
        ELSE 'NOT_ELIGIBLE' 
    END AS ELIGIBILITY_STATUS
FROM STUDENTS st
JOIN USERS u ON st.USER_ID = u.USER_ID
JOIN ATTENDANCE a ON st.STUDENT_ID = a.STUDENT_ID
JOIN SUBJECTS sub ON a.SUBJECT_ID = sub.SUBJECT_ID
GROUP BY st.STUDENT_ID, st.ENROLLMENT_NO, st.FULL_NAME, st.BRANCH, st.SEMESTER, 
         sub.SUBJECT_ID, sub.SUBJECT_CODE, sub.SUBJECT_NAME
ORDER BY st.ENROLLMENT_NO, sub.SUBJECT_CODE;

-- ============================================================
-- VIEW 5: student_cgpa_view (bonus view for quick CGPA lookup)
-- ============================================================
CREATE OR REPLACE VIEW STUDENT_CGPA_VIEW AS
SELECT 
    st.STUDENT_ID,
    st.ENROLLMENT_NO,
    st.FULL_NAME,
    st.BRANCH,
    st.SEMESTER,
    st.CURRENT_CGPA,
    st.BACKLOG_COUNT,
    gs.SGPA,
    gs.CGPA AS CALCULATED_CGPA,
    gs.TOTAL_CREDITS,
    gs.BACKLOGS AS REPORTED_BACKLOGS
FROM STUDENTS st
LEFT JOIN GRADE_SHEETS gs ON st.STUDENT_ID = gs.STUDENT_ID;

-- ============================================================
-- VIEW 6: exam_schedule_conflicts_view
-- Detects scheduling conflicts for same branch+semester+slot
-- ============================================================
CREATE OR REPLACE VIEW EXAM_SCHEDULE_CONFLICTS_VIEW AS
SELECT 
    e1.EXAM_ID AS EXAM1_ID,
    e1.EXAM_NAME AS EXAM1_NAME,
    e1.EXAM_DATE,
    e1.START_TIME AS EXAM1_START,
    e1.END_TIME AS EXAM1_END,
    e1.BRANCH,
    e1.SEMESTER,
    e1.SECTION,
    e2.EXAM_ID AS CONFLICT_EXAM_ID,
    e2.EXAM_NAME AS CONFLICT_EXAM_NAME,
    e2.START_TIME AS CONFLICT_START,
    e2.END_TIME AS CONFLICT_END,
    r1.ROOM_NUMBER AS ROOM1,
    r2.ROOM_NUMBER AS ROOM2
FROM EXAMS e1
JOIN EXAMS e2 ON e1.EXAM_ID < e2.EXAM_ID
    AND e1.BRANCH = e2.BRANCH
    AND e1.SEMESTER = e2.SEMESTER
    AND (e1.SECTION = e2.SECTION OR e1.SECTION IS NULL OR e2.SECTION IS NULL)
    AND e1.EXAM_DATE = e2.EXAM_DATE
    AND e1.STATUS IN ('SCHEDULED', 'ONGOING')
    AND e2.STATUS IN ('SCHEDULED', 'ONGOING')
    AND (
        (e1.START_TIME BETWEEN e2.START_TIME AND e2.END_TIME)
        OR (e2.START_TIME BETWEEN e1.START_TIME AND e1.END_TIME)
    )
LEFT JOIN ROOMS r1 ON e1.ROOM_ID = r1.ROOM_ID
LEFT JOIN ROOMS r2 ON e2.ROOM_ID = r2.ROOM_ID;

-- ============================================================
-- VIEW 7: department_stats_view (for HOD dashboard)
-- ============================================================
CREATE OR REPLACE VIEW DEPARTMENT_STATS_VIEW AS
SELECT 
    d.DEPT_ID,
    d.DEPT_NAME,
    st.SEMESTER,
    COUNT(DISTINCT st.STUDENT_ID) AS TOTAL_STUDENTS,
    ROUND(AVG(st.CURRENT_CGPA), 2) AS AVG_CGPA,
    SUM(st.BACKLOG_COUNT) AS TOTAL_BACKLOGS,
    ROUND((SUM(st.BACKLOG_COUNT) / COUNT(st.STUDENT_ID)), 2) AS AVG_BACKLOGS_PER_STUDENT,
    COUNT(DISTINCT CASE WHEN st.CURRENT_CGPA >= 8.0 THEN st.STUDENT_ID END) AS DISTINCTION_STUDENTS,
    COUNT(DISTINCT CASE WHEN st.CURRENT_CGPA < 4.0 THEN st.STUDENT_ID END) AS AT_RISK_STUDENTS
FROM DEPARTMENTS d
LEFT JOIN SUBJECTS s ON d.DEPT_ID = s.DEPT_ID
LEFT JOIN EXAMS e ON s.SUBJECT_ID = e.SUBJECT_ID
LEFT JOIN RESULTS r ON e.EXAM_ID = r.EXAM_ID
LEFT JOIN STUDENTS st ON r.STUDENT_ID = st.STUDENT_ID
GROUP BY d.DEPT_ID, d.DEPT_NAME, st.SEMESTER;

-- ============================================================
-- Grants for views (adjust based on your schema)
-- ============================================================
-- GRANT SELECT ON UPCOMING_EXAMS_VIEW TO PUBLIC;
-- GRANT SELECT ON STUDENT_PERFORMANCE_VIEW TO PUBLIC;
-- GRANT SELECT ON SUBJECT_ANALYTICS_VIEW TO PUBLIC;
-- GRANT SELECT ON ATTENDANCE_SUMMARY_VIEW TO PUBLIC;

SELECT 'All views created successfully' AS STATUS FROM DUAL;
