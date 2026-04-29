<?php
/**
 * Results API - Store, review, publish exam results
 */
require_once __DIR__ . '/../config/db_connect.php';
require_once __DIR__ . '/../config/constants.php';
require_once __DIR__ . '/../middleware/cors.php';
require_once __DIR__ . '/../middleware/jwt_verify.php';
require_once __DIR__ . '/../middleware/role_check.php';
require_once __DIR__ . '/../services/AutoGrader.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $action = $_GET['action'] ?? 'list';
    if ($action === 'auto-grade') {
        handleAutoGrade();
    } else {
        handleGetResults();
    }
} elseif ($method === 'POST') {
    $action = $_GET['action'] ?? 'store';
    if ($action === 'publish') {
        handlePublishResults();
    } elseif ($action === 'auto-grade-exam') {
        handleAutoGradeExam();
    } else {
        handleStoreResult();
    }
} else {
    errorResponse('Method not allowed');
}

function handleGetResults() {
    $user = requireAnyRole();

    $student_id = $_GET['student_id'] ?? null;
    $exam_id = $_GET['exam_id'] ?? null;
    $semester = $_GET['semester'] ?? null;

    if ($user['role'] === ROLE_STUDENT) {
        $student_id = $user['role_id'];
    }

    $sql = "SELECT r.RESULT_ID, r.STUDENT_ID, s.ENROLLMENT_NO, s.FULL_NAME as STUDENT_NAME,
                   r.EXAM_ID, e.EXAM_NAME, sub.SUBJECT_NAME, e.EXAM_DATE,
                   r.MARKS_OBTAINED, r.TOTAL_MARKS, r.PERCENTAGE, r.GRADE_LETTER,
                   r.GRADE_POINTS, r.PASS_FAIL, r.STATUS, r.GRADED_AT, r.REMARKS
            FROM RESULTS r
            JOIN STUDENTS s ON r.STUDENT_ID = s.STUDENT_ID
            JOIN USERS u ON s.USER_ID = u.USER_ID
            JOIN EXAMS e ON r.EXAM_ID = e.EXAM_ID
            JOIN SUBJECTS sub ON e.SUBJECT_ID = sub.SUBJECT_ID
            WHERE 1=1";

    $params = [];

    if ($student_id) {
        $sql .= " AND r.STUDENT_ID = :student_id";
        $params[':student_id'] = $student_id;
    }

    if ($exam_id) {
        $sql .= " AND r.EXAM_ID = :exam_id";
        $params[':exam_id'] = $exam_id;
    }

    if ($semester) {
        $sql .= " AND sub.SEMESTER = :semester";
        $params[':semester'] = (int)$semester;
    }

    $sql .= " ORDER BY e.EXAM_DATE DESC";

    try {
        $stmt = executeQuery($sql, $params);
        $results = fetchAll($stmt);

        $formatted = array_map(function($r) {
            return [
                'result_id' => (int)$r['RESULT_ID'],
                'student_id' => (int)$r['STUDENT_ID'],
                'enrollment_no' => $r['ENROLLMENT_NO'],
                'student_name' => $r['STUDENT_NAME'],
                'exam_id' => (int)$r['EXAM_ID'],
                'exam_name' => $r['EXAM_NAME'],
                'subject_name' => $r['SUBJECT_NAME'],
                'exam_date' => $r['EXAM_DATE'],
                'marks_obtained' => (float)$r['MARKS_OBTAINED'],
                'total_marks' => (int)$r['TOTAL_MARKS'],
                'percentage' => (float)$r['PERCENTAGE'],
                'grade_letter' => $r['GRADE_LETTER'],
                'grade_points' => (float)$r['GRADE_POINTS'],
                'pass_fail' => $r['PASS_FAIL'],
                'status' => $r['STATUS'],
                'graded_at' => $r['GRADED_AT'],
                'remarks' => $r['REMARKS']
            ];
        }, $results);

        successResponse($formatted);

    } catch (Exception $e) {
        errorResponse('Failed to fetch results: ' . $e->getMessage(), 500);
    }
}

function handleStoreResult() {
    requireFaculty();

    $input = json_decode(file_get_contents('php://input'), true);

    $errors = validateRequired($input, ['student_id', 'exam_id', 'marks_obtained']);
    if (!empty($errors)) {
        errorResponse('Validation failed: ' . implode(', ', $errors), 400);
    }

    global $user;

    try {
        $check_sql = "SELECT RESULT_ID FROM RESULTS WHERE STUDENT_ID = :student_id AND EXAM_ID = :exam_id";
        $stmt = executeQuery($check_sql, [
            ':student_id' => $input['student_id'],
            ':exam_id' => $input['exam_id']
        ]);

        $existing = fetchOne($stmt);

        $marks = (float)$input['marks_obtained'];
        $total = (int)($input['total_marks'] ?? 100);
        $percentage = ($marks / $total) * 100;

        if ($percentage >= 90) { $grade = 'O'; $points = 10.00; }
        elseif ($percentage >= 80) { $grade = 'A+'; $points = 9.00; }
        elseif ($percentage >= 70) { $grade = 'A'; $points = 8.00; }
        elseif ($percentage >= 60) { $grade = 'B+'; $points = 7.00; }
        elseif ($percentage >= 50) { $grade = 'B'; $points = 6.00; }
        elseif ($percentage >= 40) { $grade = 'C'; $points = 5.00; }
        else { $grade = 'F'; $points = 0.00; }

        $pass_fail = $percentage >= 40 ? 'PASS' : 'FAIL';

        if ($existing) {
            $sql = "UPDATE RESULTS SET
                    MARKS_OBTAINED = :marks, TOTAL_MARKS = :total, PERCENTAGE = :percentage,
                    GRADE_LETTER = :grade, GRADE_POINTS = :points, PASS_FAIL = :pass_fail,
                    GRADED_BY = :grader, GRADED_AT = datetime('now'), REMARKS = :remarks
                    WHERE STUDENT_ID = :student_id AND EXAM_ID = :exam_id";

            executeQuery($sql, [
                ':marks' => $marks,
                ':total' => $total,
                ':percentage' => $percentage,
                ':grade' => $grade,
                ':points' => $points,
                ':pass_fail' => $pass_fail,
                ':grader' => $user['role_id'],
                ':remarks' => $input['remarks'] ?? null,
                ':student_id' => $input['student_id'],
                ':exam_id' => $input['exam_id']
            ]);

            $result_id = $existing['RESULT_ID'];
            $message = 'Result updated successfully';
        } else {
            $sql = "INSERT INTO RESULTS (STUDENT_ID, EXAM_ID, MARKS_OBTAINED, TOTAL_MARKS, PERCENTAGE,
                                            GRADE_LETTER, GRADE_POINTS, PASS_FAIL, STATUS, GRADED_BY, GRADED_AT, REMARKS)
                    VALUES (:student_id, :exam_id, :marks, :total, :percentage,
                            :grade, :points, :pass_fail, 'DRAFT', :grader, datetime('now'), :remarks)";

            executeQuery($sql, [
                ':student_id' => $input['student_id'],
                ':exam_id' => $input['exam_id'],
                ':marks' => $marks,
                ':total' => $total,
                ':percentage' => $percentage,
                ':grade' => $grade,
                ':points' => $points,
                ':pass_fail' => $pass_fail,
                ':grader' => $user['role_id'],
                ':remarks' => $input['remarks'] ?? null
            ]);

            $result_id = getLastInsertId();
            $message = 'Result stored successfully';
        }

        successResponse(['result_id' => $result_id], $message, 201);

    } catch (Exception $e) {
        errorResponse('Failed to store result: ' . $e->getMessage(), 500);
    }
}

function handlePublishResults() {
    requireAdmin();

    $exam_id = $_GET['exam_id'] ?? null;

    if (!$exam_id) {
        notFoundResponse('Exam ID required');
    }

    try {
        $sql = "UPDATE RESULTS SET STATUS = 'PUBLISHED'
                WHERE EXAM_ID = :exam_id AND STATUS = 'DRAFT'";

        executeQuery($sql, [':exam_id' => $exam_id]);

        $update_exam_sql = "UPDATE EXAMS SET STATUS = 'COMPLETED' WHERE EXAM_ID = :exam_id";
        executeQuery($update_exam_sql, [':exam_id' => $exam_id]);

        successResponse(null, 'Results published successfully');

    } catch (Exception $e) {
        errorResponse('Failed to publish results: ' . $e->getMessage(), 500);
    }
}

function handleAutoGrade() {
    requireFaculty();

    $attempt_id = $_GET['attempt_id'] ?? null;

    if (!$attempt_id) {
        errorResponse('Attempt ID required', 400);
    }

    try {
        global $db;
        $result = AutoGrader::gradeExamAttempt($attempt_id, $db);

        successResponse($result, 'Auto-grading complete');

    } catch (Exception $e) {
        errorResponse('Failed to auto-grade: ' . $e->getMessage(), 500);
    }
}

function handleAutoGradeExam() {
    requireFaculty();

    $input = json_decode(file_get_contents('php://input'), true);
    $exam_id = $input['exam_id'] ?? null;

    if (!$exam_id) {
        errorResponse('Exam ID required', 400);
    }

    try {
        global $db;

        // Get all submitted attempts for this exam
        $attempts_sql = "SELECT ATTEMPT_ID, STUDENT_ID FROM EXAM_ATTEMPTS
                         WHERE EXAM_ID = :exam_id AND STATUS = 'SUBMITTED'";
        $attempts_stmt = executeQuery($attempts_sql, [':exam_id' => $exam_id]);

        $gradedCount = 0;
        $errors = [];

        while ($attempt = fetchOne($attempts_stmt)) {
            try {
                $gradeResult = AutoGrader::gradeExamAttempt($attempt['ATTEMPT_ID'], $db);

                // Calculate grade
                $percentage = $gradeResult['percentage'];
                if ($percentage >= 90) { $grade = 'O'; $points = 10.00; }
                elseif ($percentage >= 80) { $grade = 'A+'; $points = 9.00; }
                elseif ($percentage >= 70) { $grade = 'A'; $points = 8.00; }
                elseif ($percentage >= 60) { $grade = 'B+'; $points = 7.00; }
                elseif ($percentage >= 50) { $grade = 'B'; $points = 6.00; }
                elseif ($percentage >= 40) { $grade = 'C'; $points = 5.00; }
                else { $grade = 'F'; $points = 0.00; }

                $pass_fail = $percentage >= 40 ? 'PASS' : 'FAIL';

                // Insert or update result
                $check_sql = "SELECT RESULT_ID FROM RESULTS WHERE STUDENT_ID = :student_id AND EXAM_ID = :exam_id";
                $check_stmt = executeQuery($check_sql, [
                    ':student_id' => $attempt['STUDENT_ID'],
                    ':exam_id' => $exam_id
                ]);

                $existing = fetchOne($check_stmt);
                global $user;

                if ($existing) {
                    $sql = "UPDATE RESULTS SET
                            MARKS_OBTAINED = :marks, TOTAL_MARKS = :total, PERCENTAGE = :percentage,
                            GRADE_LETTER = :grade, GRADE_POINTS = :points, PASS_FAIL = :pass_fail,
                            GRADED_BY = :grader, GRADED_AT = datetime('now'),
                            REMARKS = 'Auto-graded'
                            WHERE STUDENT_ID = :student_id AND EXAM_ID = :exam_id";
                } else {
                    $sql = "INSERT INTO RESULTS (STUDENT_ID, EXAM_ID, MARKS_OBTAINED, TOTAL_MARKS, PERCENTAGE,
                                                    GRADE_LETTER, GRADE_POINTS, PASS_FAIL, STATUS, GRADED_BY, GRADED_AT, REMARKS)
                            VALUES (:student_id, :exam_id, :marks, :total, :percentage,
                                    :grade, :points, :pass_fail, 'DRAFT', :grader, datetime('now'), 'Auto-graded')";
                }

                executeQuery($sql, [
                    ':student_id' => $attempt['STUDENT_ID'],
                    ':exam_id' => $exam_id,
                    ':marks' => $gradeResult['obtained_marks'],
                    ':total' => $gradeResult['total_marks'],
                    ':percentage' => $percentage,
                    ':grade' => $grade,
                    ':points' => $points,
                    ':pass_fail' => $pass_fail,
                    ':grader' => $user['role_id']
                ]);

                $gradedCount++;

            } catch (Exception $e) {
                $errors[] = "Attempt {$attempt['ATTEMPT_ID']}: " . $e->getMessage();
            }
        }

        successResponse([
            'graded_count' => $gradedCount,
            'errors' => $errors,
            'message' => "Auto-graded $gradedCount submissions"
        ], 'Auto-grading complete');

    } catch (Exception $e) {
        errorResponse('Failed to auto-grade exam: ' . $e->getMessage(), 500);
    }
}
