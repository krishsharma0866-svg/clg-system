<?php
/**
 * Grade Sheet API - Generate grade sheets
 */
require_once __DIR__ . '/../config/db_connect.php';
require_once __DIR__ . '/../config/constants.php';
require_once __DIR__ . '/../middleware/cors.php';
require_once __DIR__ . '/../middleware/jwt_verify.php';
require_once __DIR__ . '/../middleware/role_check.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    handleGetGradeSheet();
} elseif ($method === 'POST') {
    handleGenerateGradeSheet();
} else {
    errorResponse('Method not allowed');
}

function handleGetGradeSheet() {
    $user = requireAnyRole();

    $student_id = $_GET['student_id'] ?? null;
    $semester = $_GET['semester'] ?? null;

    if ($user['role'] === ROLE_STUDENT) {
        $student_id = $user['role_id'];
    }

    if (!$student_id) {
        errorResponse('Student ID required', 400);
    }

    try {
        $sql = "SELECT gs.SHEET_ID, gs.STUDENT_ID, s.ENROLLMENT_NO, u1.FULL_NAME,
                       gs.SEMESTER, gs.SGPA, gs.CGPA, gs.TOTAL_CREDITS, gs.BACKLOGS,
                       gs.GENERATED_AT, gs.APPROVED_BY, u2.FULL_NAME as APPROVED_BY_NAME
                FROM GRADE_SHEETS gs
                JOIN STUDENTS s ON gs.STUDENT_ID = s.STUDENT_ID
                LEFT JOIN USERS u1 ON s.USER_ID = u1.USER_ID
                LEFT JOIN FACULTY f ON gs.APPROVED_BY = f.FACULTY_ID
                LEFT JOIN USERS u2 ON f.USER_ID = u2.USER_ID
                WHERE gs.STUDENT_ID = :student_id";

        $params = [':student_id' => $student_id];

        if ($semester) {
            $sql .= " AND gs.SEMESTER = :semester";
            $params[':semester'] = (int)$semester;
        }

        $sql .= " ORDER BY gs.SEMESTER";

        $stmt = executeQuery($sql, $params);
        $sheets = fetchAll($stmt);

        $subjects_sql = "SELECT r.STUDENT_ID, sub.SUBJECT_CODE, sub.SUBJECT_NAME,
                                r.MARKS_OBTAINED, r.TOTAL_MARKS, r.GRADE_LETTER, r.GRADE_POINTS,
                                sub.CREDITS, sub.SEMESTER
                         FROM RESULTS r
                         JOIN EXAMS e ON r.EXAM_ID = e.EXAM_ID
                         JOIN SUBJECTS sub ON e.SUBJECT_ID = sub.SUBJECT_ID
                         WHERE r.STUDENT_ID = :student_id AND r.STATUS = 'PUBLISHED'
                         ORDER BY sub.SEMESTER, sub.SUBJECT_CODE";

        $subjects_stmt = executeQuery($subjects_sql, [':student_id' => $student_id]);
        $subjects = fetchAll($subjects_stmt);

        $subjects_by_sem = [];
        foreach ($subjects as $sub) {
            $sem = (int)$sub['SEMESTER'];
            if (!isset($subjects_by_sem[$sem])) {
                $subjects_by_sem[$sem] = [];
            }
            $subjects_by_sem[$sem][] = [
                'subject_code' => $sub['SUBJECT_CODE'],
                'subject_name' => $sub['SUBJECT_NAME'],
                'marks' => (float)$sub['MARKS_OBTAINED'],
                'total' => (int)$sub['TOTAL_MARKS'],
                'grade' => $sub['GRADE_LETTER'],
                'grade_points' => (float)$sub['GRADE_POINTS'],
                'credits' => (int)$sub['CREDITS']
            ];
        }

        $formatted = array_map(function($gs) use ($subjects_by_sem) {
            return [
                'sheet_id' => (int)$gs['SHEET_ID'],
                'student_id' => (int)$gs['STUDENT_ID'],
                'enrollment_no' => $gs['ENROLLMENT_NO'],
                'student_name' => $gs['FULL_NAME'],
                'semester' => (int)$gs['SEMESTER'],
                'sgpa' => (float)$gs['SGPA'],
                'cgpa' => (float)$gs['CGPA'],
                'total_credits' => (int)$gs['TOTAL_CREDITS'],
                'backlogs' => (int)$gs['BACKLOGS'],
                'generated_at' => $gs['GENERATED_AT'],
                'approved_by' => $gs['APPROVED_BY_NAME'],
                'subjects' => $subjects_by_sem[(int)$gs['SEMESTER']] ?? []
            ];
        }, $sheets);

        successResponse($formatted);

    } catch (Exception $e) {
        errorResponse('Failed to fetch grade sheet: ' . $e->getMessage(), 500);
    }
}

function handleGenerateGradeSheet() {
    requireFaculty();

    $input = json_decode(file_get_contents('php://input'), true);

    $errors = validateRequired($input, ['student_id', 'semester']);
    if (!empty($errors)) {
        errorResponse('Validation failed: ' . implode(', ', $errors), 400);
    }

    try {
        $student_id = $input['student_id'];
        $semester = $input['semester'];

        // Calculate SGPA for the semester
        $sgpa_sql = "SELECT AVG(r.GRADE_POINTS) as SGPA,
                            SUM(sub.CREDITS) as TOTAL_CREDITS,
                            COUNT(CASE WHEN r.PASS_FAIL = 'FAIL' THEN 1 END) as BACKLOGS
                     FROM RESULTS r
                     JOIN EXAMS e ON r.EXAM_ID = e.EXAM_ID
                     JOIN SUBJECTS sub ON e.SUBJECT_ID = sub.SUBJECT_ID
                     WHERE r.STUDENT_ID = :student_id AND sub.SEMESTER = :semester AND r.STATUS = 'PUBLISHED'";

        $sgpa_stmt = executeQuery($sgpa_sql, [
            ':student_id' => $student_id,
            ':semester' => (int)$semester
        ]);
        $sgpa_result = fetchOne($sgpa_stmt);

        $sgpa = (float)($sgpa_result['SGPA'] ?? 0);
        $credits = (int)($sgpa_result['TOTAL_CREDITS'] ?? 0);
        $backlogs = (int)($sgpa_result['BACKLOGS'] ?? 0);

        // Calculate CGPA (cumulative up to this semester)
        $cgpa_sql = "SELECT AVG(r.GRADE_POINTS) as CGPA
                     FROM RESULTS r
                     JOIN EXAMS e ON r.EXAM_ID = e.EXAM_ID
                     JOIN SUBJECTS sub ON e.SUBJECT_ID = sub.SUBJECT_ID
                     WHERE r.STUDENT_ID = :student_id AND sub.SEMESTER <= :semester AND r.STATUS = 'PUBLISHED'";

        $cgpa_stmt = executeQuery($cgpa_sql, [
            ':student_id' => $student_id,
            ':semester' => (int)$semester
        ]);
        $cgpa_result = fetchOne($cgpa_stmt);
        $cgpa = (float)($cgpa_result['CGPA'] ?? 0);

        // Check if grade sheet already exists
        $check_sql = "SELECT SHEET_ID FROM GRADE_SHEETS WHERE STUDENT_ID = :student_id AND SEMESTER = :semester";
        $check_stmt = executeQuery($check_sql, [':student_id' => $student_id, ':semester' => (int)$semester]);
        $existing = fetchOne($check_stmt);

        if ($existing) {
            $update_sql = "UPDATE GRADE_SHEETS SET SGPA = :sgpa, CGPA = :cgpa, TOTAL_CREDITS = :credits,
                           BACKLOGS = :backlogs, GENERATED_AT = datetime('now')
                           WHERE STUDENT_ID = :student_id AND SEMESTER = :semester";
            executeQuery($update_sql, [
                ':sgpa' => $sgpa,
                ':cgpa' => $cgpa,
                ':credits' => $credits,
                ':backlogs' => $backlogs,
                ':student_id' => $student_id,
                ':semester' => (int)$semester
            ]);
            $message = 'Grade sheet updated successfully';
        } else {
            $insert_sql = "INSERT INTO GRADE_SHEETS (STUDENT_ID, SEMESTER, SGPA, CGPA, TOTAL_CREDITS, BACKLOGS, GENERATED_AT)
                           VALUES (:student_id, :semester, :sgpa, :cgpa, :credits, :backlogs, datetime('now'))";
            executeQuery($insert_sql, [
                ':student_id' => $student_id,
                ':semester' => (int)$semester,
                ':sgpa' => $sgpa,
                ':cgpa' => $cgpa,
                ':credits' => $credits,
                ':backlogs' => $backlogs
            ]);
            $message = 'Grade sheet generated successfully';
        }

        successResponse([
            'student_id' => $student_id,
            'semester' => $semester,
            'sgpa' => $sgpa,
            'cgpa' => $cgpa,
            'total_credits' => $credits,
            'backlogs' => $backlogs,
            'message' => $message
        ]);

    } catch (Exception $e) {
        errorResponse('Failed to generate grade sheet: ' . $e->getMessage(), 500);
    }
}
