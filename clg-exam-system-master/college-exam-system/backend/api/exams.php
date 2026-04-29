<?php
/**
 * Exams API
 * Exam scheduling, management, conflict checking
 */

require_once __DIR__ . '/../config/db_connect.php';
require_once __DIR__ . '/../config/constants.php';
require_once __DIR__ . '/../middleware/cors.php';
require_once __DIR__ . '/../middleware/jwt_verify.php';
require_once __DIR__ . '/../middleware/role_check.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $action = $_GET['action'] ?? 'list';
    switch ($action) {
        case 'list':
            handleGetExams();
            break;
        case 'upcoming':
            handleGetUpcomingExams();
            break;
        case 'questions':
            handleGetExamQuestions();
            break;
        case 'check-conflicts':
            handleCheckConflicts();
            break;
        case 'pending-approval':
            handleGetPendingExams();
            break;
        case 'my-exams':
            handleGetExaminerExams();
            break;
        default:
            notFoundResponse('Invalid action');
    }
} elseif ($method === 'POST') {
    $action = $_GET['action'] ?? 'create';
    switch ($action) {
        case 'create':
            handleCreateExam();
            break;
        case 'create-by-examiner':
            handleCreateExamByExaminer();
            break;
        case 'approve':
            handleApproveExam();
            break;
        case 'reject':
            handleRejectExam();
            break;
        case 'generate-paper':
            handleGeneratePaper();
            break;
        default:
            notFoundResponse('Invalid action');
    }
} elseif ($method === 'PUT') {
    handleUpdateExam();
} elseif ($method === 'DELETE') {
    handleDeleteExam();
} else {
    errorResponse('Method not allowed');
}

function handleGetExams() {
    $user = requireAnyRole();

    $exam_id = $_GET['id'] ?? null;
    $branch = $_GET['branch'] ?? null;
    $semester = $_GET['semester'] ?? null;
    $status = $_GET['status'] ?? null;
    $subject_id = $_GET['subject_id'] ?? null;
    $approval_status = $_GET['approval_status'] ?? null;

    $sql = "SELECT e.EXAM_ID, e.EXAM_NAME, e.SUBJECT_ID, s.SUBJECT_CODE, s.SUBJECT_NAME,
                   e.BRANCH, e.SEMESTER, e.SECTION, e.EXAM_TYPE, e.EXAM_DATE,
                   e.START_TIME, e.END_TIME, e.ROOM_ID, r.ROOM_NUMBER, r.BLOCK,
                   e.TOTAL_MARKS, e.PASSING_MARKS, e.DURATION_MINUTES, e.NEGATIVE_MARKING,
                   e.STATUS, e.CREATED_BY, e.CREATED_AT,
                   e.APPROVAL_STATUS, e.APPROVED_BY, e.APPROVED_AT, e.HOD_REMARKS, e.EXAMINER_ID,
                   u.FULL_NAME as created_by_name,
                   CASE WHEN e.APPROVED_BY IS NOT NULL THEN appr.FULL_NAME ELSE NULL END as approved_by_name
            FROM EXAMS e
            JOIN SUBJECTS s ON e.SUBJECT_ID = s.SUBJECT_ID
            LEFT JOIN ROOMS r ON e.ROOM_ID = r.ROOM_ID
            LEFT JOIN USERS u ON e.CREATED_BY = u.USER_ID
            LEFT JOIN USERS appr ON e.APPROVED_BY = appr.USER_ID
            WHERE 1=1";

    $params = [];

    // Role-based filtering
    $role = $user['role'];
    
    // Students only see APPROVED exams
    if ($role === ROLE_STUDENT) {
        $sql .= " AND e.APPROVAL_STATUS = 'APPROVED'";
    }
    // Examiners only see their own exams
    elseif ($role === ROLE_EXAMINER) {
        $sql .= " AND e.EXAMINER_ID = :examiner_id";
        $params[':examiner_id'] = $user['user_id'];
    }
    // Faculty see their own created exams
    elseif ($role === ROLE_FACULTY) {
        $sql .= " AND e.CREATED_BY = :created_by";
        $params[':created_by'] = $user['user_id'];
    }
    // HOD and Admin see all exams

    if ($exam_id) {
        $sql .= " AND e.EXAM_ID = :exam_id";
        $params[':exam_id'] = $exam_id;
    }

    if ($branch) {
        $sql .= " AND e.BRANCH = :branch";
        $params[':branch'] = $branch;
    }

    if ($semester) {
        $sql .= " AND e.SEMESTER = :semester";
        $params[':semester'] = (int)$semester;
    }

    if ($status) {
        $sql .= " AND e.STATUS = :status";
        $params[':status'] = $status;
    }

    if ($subject_id) {
        $sql .= " AND e.SUBJECT_ID = :subject_id";
        $params[':subject_id'] = $subject_id;
    }

    if ($approval_status) {
        $sql .= " AND e.APPROVAL_STATUS = :approval_status";
        $params[':approval_status'] = $approval_status;
    }

    $sql .= " ORDER BY e.EXAM_DATE DESC, e.START_TIME";

    try {
        $stmt = executeQuery($sql, $params);
        $exams = fetchAll($stmt);

        $formatted = array_map(function($e) {
            return [
                'exam_id' => (int)$e['EXAM_ID'],
                'exam_name' => $e['EXAM_NAME'],
                'subject_id' => (int)$e['SUBJECT_ID'],
                'subject_code' => $e['SUBJECT_CODE'],
                'subject_name' => $e['SUBJECT_NAME'],
                'branch' => $e['BRANCH'],
                'semester' => (int)$e['SEMESTER'],
                'section' => $e['SECTION'],
                'exam_type' => $e['EXAM_TYPE'],
                'exam_date' => $e['EXAM_DATE'],
                'start_time' => $e['START_TIME'],
                'end_time' => $e['END_TIME'],
                'room_id' => $e['ROOM_ID'] ? (int)$e['ROOM_ID'] : null,
                'room_number' => $e['ROOM_NUMBER'],
                'block' => $e['BLOCK'],
                'total_marks' => (int)$e['TOTAL_MARKS'],
                'passing_marks' => (int)$e['PASSING_MARKS'],
                'duration_minutes' => (int)$e['DURATION_MINUTES'],
                'negative_marking' => (float)$e['NEGATIVE_MARKING'],
                'status' => $e['STATUS'],
                'approval_status' => $e['APPROVAL_STATUS'] ?? 'APPROVED',
                'approved_by' => $e['APPROVED_BY'] ? (int)$e['APPROVED_BY'] : null,
                'approved_by_name' => $e['APPROVED_BY_NAME'] ?? null,
                'approved_at' => $e['APPROVED_AT'] ?? null,
                'hod_remarks' => $e['HOD_REMARKS'] ?? null,
                'examiner_id' => $e['EXAMINER_ID'] ? (int)$e['EXAMINER_ID'] : null,
                'created_by' => (int)$e['CREATED_BY'],
                'created_by_name' => $e['CREATED_BY_NAME'] ?? null,
                'created_at' => $e['CREATED_AT']
            ];
        }, $exams);

        successResponse($formatted);

    } catch (Exception $e) {
        errorResponse('Failed to fetch exams: ' . $e->getMessage(), 500);
    }
}

function handleGetUpcomingExams() {
    requireStudent();

    global $user;

    $student_id = $user['role_id'];

    $sql = "SELECT s.STUDENT_ID, s.BRANCH, s.SEMESTER
            FROM STUDENTS s WHERE s.STUDENT_ID = :student_id";

    $stmt = executeQuery($sql, [':student_id' => $student_id]);
    $student = fetchOne($stmt);

    if (!$student) {
        notFoundResponse('Student not found');
    }

    $sql = "SELECT e.EXAM_ID, e.EXAM_NAME, s.SUBJECT_CODE, s.SUBJECT_NAME,
                   e.EXAM_DATE, e.START_TIME, e.END_TIME, r.ROOM_NUMBER, e.DURATION_MINUTES,
                   e.TOTAL_MARKS, e.EXAM_TYPE,
                   (SELECT COUNT(*) FROM EXAM_ATTEMPTS ea WHERE ea.EXAM_ID = e.EXAM_ID AND ea.STUDENT_ID = :student_id) as ATTEMPTED
            FROM EXAMS e
            JOIN SUBJECTS s ON e.SUBJECT_ID = s.SUBJECT_ID
            LEFT JOIN ROOMS r ON e.ROOM_ID = r.ROOM_ID
            WHERE e.BRANCH = :branch
                AND e.SEMESTER = :semester
                AND date(e.EXAM_DATE) >= date('now')
                AND e.STATUS = 'SCHEDULED'
                AND e.APPROVAL_STATUS = 'APPROVED'
            ORDER BY e.EXAM_DATE, e.START_TIME";

    try {
        $stmt = executeQuery($sql, [
            ':student_id' => $student_id,
            ':branch' => $student['BRANCH'],
            ':semester' => $student['SEMESTER']
        ]);

        $exams = fetchAll($stmt);

        $formatted = array_map(function($e) {
            $exam_datetime = strtotime($e['EXAM_DATE'] . ' ' . $e['START_TIME']);
            $now = time();
            $countdown = $exam_datetime - $now;

            return [
                'exam_id' => (int)$e['EXAM_ID'],
                'exam_name' => $e['EXAM_NAME'],
                'subject_code' => $e['SUBJECT_CODE'],
                'subject_name' => $e['SUBJECT_NAME'],
                'exam_date' => $e['EXAM_DATE'],
                'start_time' => $e['START_TIME'],
                'end_time' => $e['END_TIME'],
                'room_number' => $e['ROOM_NUMBER'],
                'duration_minutes' => (int)$e['DURATION_MINUTES'],
                'total_marks' => (int)$e['TOTAL_MARKS'],
                'exam_type' => $e['EXAM_TYPE'],
                'attempted' => (int)$e['ATTEMPTED'] > 0,
                'countdown_seconds' => max(0, $countdown)
            ];
        }, $exams);

        successResponse($formatted);

    } catch (Exception $e) {
        errorResponse('Failed to fetch upcoming exams: ' . $e->getMessage(), 500);
    }
}

function handleGetExamQuestions() {
    $user = requireStudent();

    $exam_id = $_GET['exam_id'] ?? null;

    if (!$exam_id) {
        notFoundResponse('Exam ID required');
    }

    $student_id = $user['role_id'];

    try {
        $check_attempt_sql = "SELECT ATTEMPT_ID, STATUS FROM EXAM_ATTEMPTS
                              WHERE STUDENT_ID = :student_id AND EXAM_ID = :exam_id
                              ORDER BY START_TIME DESC LIMIT 1";

        $stmt = executeQuery($check_attempt_sql, [
            ':student_id' => $student_id,
            ':exam_id' => $exam_id
        ]);

        $attempt = fetchOne($stmt);

        if ($attempt && $attempt['STATUS'] === 'SUBMITTED') {
            errorResponse('Exam already submitted', 400);
        }

        if (!$attempt) {
            $ip_address = $_SERVER['REMOTE_ADDR'] ?? '127.0.0.1';

            $insert_attempt_sql = "INSERT INTO EXAM_ATTEMPTS (STUDENT_ID, EXAM_ID, START_TIME, IP_ADDRESS, STATUS)
                                   VALUES (:student_id, :exam_id, datetime('now'), :ip, 'ONGOING')";

            executeQuery($insert_attempt_sql, [
                ':student_id' => $student_id,
                ':exam_id' => $exam_id,
                ':ip' => $ip_address
            ]);

            $attempt_id = getLastInsertId();

            $attempt = ['ATTEMPT_ID' => $attempt_id, 'STATUS' => 'ONGOING'];
        }

        $sql = "SELECT eq.EQ_ID, eq.QUESTION_ID, eq.QUESTION_ORDER, eq.MARKS_ALLOTTED,
                       q.QUESTION_TEXT, q.QUESTION_TYPE, q.OPTION_A, q.OPTION_B, q.OPTION_C, q.OPTION_D,
                       q.MARKS
                FROM EXAM_QUESTIONS eq
                JOIN QUESTION_BANK q ON eq.QUESTION_ID = q.QUESTION_ID
                WHERE eq.EXAM_ID = :exam_id
                ORDER BY eq.QUESTION_ORDER";

        $stmt = executeQuery($sql, [':exam_id' => $exam_id]);
        $questions = fetchAll($stmt);

        $shuffled = [];
        foreach ($questions as $q) {
            $options = ['A', 'B', 'C', 'D'];
            shuffle($options);

            $shuffled[] = [
                'eq_id' => (int)$q['EQ_ID'],
                'question_id' => (int)$q['QUESTION_ID'],
                'question_order' => (int)$q['QUESTION_ORDER'],
                'marks_allotted' => (int)$q['MARKS_ALLOTTED'],
                'question_text' => $q['QUESTION_TEXT'],
                'question_type' => $q['QUESTION_TYPE'],
                'options' => [
                    'A' => $q['OPTION_A'],
                    'B' => $q['OPTION_B'],
                    'C' => $q['OPTION_C'],
                    'D' => $q['OPTION_D']
                ],
                'shuffled_options' => $options
            ];
        }

        $exam_info_sql = "SELECT e.EXAM_ID, e.EXAM_NAME, e.TOTAL_MARKS, e.PASSING_MARKS,
                                e.DURATION_MINUTES, e.EXAM_TYPE, e.START_TIME, e.END_TIME,
                                s.SUBJECT_NAME
                         FROM EXAMS e
                         JOIN SUBJECTS s ON e.SUBJECT_ID = s.SUBJECT_ID
                         WHERE e.EXAM_ID = :exam_id";

        $exam_stmt = executeQuery($exam_info_sql, [':exam_id' => $exam_id]);
        $exam_info = fetchOne($exam_stmt);

        successResponse([
            'attempt_id' => (int)$attempt['ATTEMPT_ID'],
            'exam' => [
                'exam_id' => (int)$exam_info['EXAM_ID'],
                'exam_name' => $exam_info['EXAM_NAME'],
                'subject_name' => $exam_info['SUBJECT_NAME'],
                'total_marks' => (int)$exam_info['TOTAL_MARKS'],
                'passing_marks' => (int)$exam_info['PASSING_MARKS'],
                'duration_minutes' => (int)$exam_info['DURATION_MINUTES'],
                'exam_type' => $exam_info['EXAM_TYPE']
            ],
            'questions' => $shuffled,
            'total_questions' => count($shuffled)
        ]);

    } catch (Exception $e) {
        errorResponse('Failed to fetch exam questions: ' . $e->getMessage(), 500);
    }
}

function handleCreateExam() {
    requireFaculty();

    $input = json_decode(file_get_contents('php://input'), true);

    $errors = validateRequired($input, ['exam_name', 'subject_id', 'branch', 'semester', 'exam_date', 'start_time', 'end_time']);
    if (!empty($errors)) {
        errorResponse('Validation failed: ' . implode(', ', $errors), 400);
    }

    global $user;

    try {
        $conflict_result = checkExamConflicts(
            $input['subject_id'],
            $input['exam_date'],
            $input['start_time'],
            $input['end_time'],
            $input['branch'],
            $input['semester'],
            $input['room_id'] ?? null
        );

        if (!$conflict_result['valid']) {
            errorResponse($conflict_result['message'], 400);
        }

        $sql = "INSERT INTO EXAMS (EXAM_NAME, SUBJECT_ID, BRANCH, SEMESTER, SECTION, EXAM_TYPE,
                                    EXAM_DATE, START_TIME, END_TIME, ROOM_ID, TOTAL_MARKS, PASSING_MARKS,
                                    DURATION_MINUTES, NEGATIVE_MARKING, STATUS, CREATED_BY, CREATED_AT)
                VALUES (:exam_name, :subject_id, :branch, :semester, :section, :exam_type,
                        :exam_date, :start_time, :end_time, :room_id,
                        :total_marks, :passing_marks, :duration, :negative_marking, 'SCHEDULED', :created_by, datetime('now'))";

        executeQuery($sql, [
            ':exam_name' => $input['exam_name'],
            ':subject_id' => $input['subject_id'],
            ':branch' => $input['branch'],
            ':semester' => (int)$input['semester'],
            ':section' => $input['section'] ?? null,
            ':exam_type' => $input['exam_type'] ?? 'MCQ',
            ':exam_date' => $input['exam_date'],
            ':start_time' => $input['start_time'],
            ':end_time' => $input['end_time'],
            ':room_id' => $input['room_id'] ?? null,
            ':total_marks' => $input['total_marks'] ?? 100,
            ':passing_marks' => $input['passing_marks'] ?? 40,
            ':duration' => $input['duration_minutes'] ?? 60,
            ':negative_marking' => $input['negative_marking'] ?? 0,
            ':created_by' => $user['role_id']
        ]);

        $exam_id = getLastInsertId();

        successResponse(['exam_id' => $exam_id], 'Exam scheduled successfully', 201);

    } catch (Exception $e) {
        errorResponse('Failed to create exam: ' . $e->getMessage(), 500);
    }
}

function handleGeneratePaper() {
    requireFaculty();

    $input = json_decode(file_get_contents('php://input'), true);

    $errors = validateRequired($input, ['exam_id', 'easy_count', 'medium_count', 'hard_count']);
    if (!empty($errors)) {
        errorResponse('Validation failed: ' . implode(', ', $errors), 400);
    }

    try {
        $sql = "SELECT s.SUBJECT_ID FROM EXAMS e
                JOIN SUBJECTS s ON e.SUBJECT_ID = s.SUBJECT_ID
                WHERE e.EXAM_ID = :exam_id";

        $stmt = executeQuery($sql, [':exam_id' => $input['exam_id']]);
        $exam = fetchOne($stmt);

        if (!$exam) {
            notFoundResponse('Exam not found');
        }

        $subject_id = $exam['SUBJECT_ID'];
        $exam_id = $input['exam_id'];
        $easy_count = $input['easy_count'];
        $medium_count = $input['medium_count'];
        $hard_count = $input['hard_count'];

        // Replace Oracle stored procedure with direct SQL queries
        // Select random questions by difficulty level
        $question_ids = [];

        if ($easy_count > 0) {
            $easy_sql = "SELECT QUESTION_ID FROM QUESTION_BANK
                        WHERE SUBJECT_ID = :subject_id AND DIFFICULTY = 'EASY'
                        ORDER BY RANDOM() LIMIT :count";
            $easy_stmt = getDbConnection()->prepare($easy_sql);
            $easy_stmt->bindValue('subject_id', $subject_id);
            $easy_stmt->bindValue('count', $easy_count);
            $easy_result = $easy_stmt->execute();
            while ($row = $easy_result->fetchArray(SQLITE3_NUM)) {
                $question_ids[] = $row[0];
            }
        }

        if ($medium_count > 0) {
            $medium_sql = "SELECT QUESTION_ID FROM QUESTION_BANK
                          WHERE SUBJECT_ID = :subject_id AND DIFFICULTY = 'MEDIUM'
                          ORDER BY RANDOM() LIMIT :count";
            $medium_stmt = getDbConnection()->prepare($medium_sql);
            $medium_stmt->bindValue('subject_id', $subject_id);
            $medium_stmt->bindValue('count', $medium_count);
            $medium_result = $medium_stmt->execute();
            while ($row = $medium_result->fetchArray(SQLITE3_NUM)) {
                $question_ids[] = $row[0];
            }
        }

        if ($hard_count > 0) {
            $hard_sql = "SELECT QUESTION_ID FROM QUESTION_BANK
                        WHERE SUBJECT_ID = :subject_id AND DIFFICULTY = 'HARD'
                        ORDER BY RANDOM() LIMIT :count";
            $hard_stmt = getDbConnection()->prepare($hard_sql);
            $hard_stmt->bindValue('subject_id', $subject_id);
            $hard_stmt->bindValue('count', $hard_count);
            $hard_result = $hard_stmt->execute();
            while ($row = $hard_result->fetchArray(SQLITE3_NUM)) {
                $question_ids[] = $row[0];
            }
        }

        // Insert selected questions into EXAM_QUESTIONS
        $question_order = 1;
        foreach ($question_ids as $qid) {
            $insert_eq_sql = "INSERT INTO EXAM_QUESTIONS (EXAM_ID, QUESTION_ID, QUESTION_ORDER, MARKS_ALLOTTED)
                              VALUES (:exam_id, :question_id, :order, 1)";
            executeQuery($insert_eq_sql, [
                ':exam_id' => $exam_id,
                ':question_id' => $qid,
                ':order' => $question_order++
            ]);
        }

        successResponse(['message' => "Paper generated with " . count($question_ids) . " questions"]);

    } catch (Exception $e) {
        errorResponse('Failed to generate paper: ' . $e->getMessage(), 500);
    }
}

function handleUpdateExam() {
    requireFaculty();

    $input = json_decode(file_get_contents('php://input'), true);
    $exam_id = $_GET['id'] ?? null;

    if (!$exam_id) {
        notFoundResponse('Exam ID required');
    }

    try {
        $set_clauses = [];
        $params = [':exam_id' => $exam_id];

        if (isset($input['exam_name'])) {
            $set_clauses[] = "EXAM_NAME = :exam_name";
            $params[':exam_name'] = $input['exam_name'];
        }
        if (isset($input['exam_date'])) {
            $set_clauses[] = "EXAM_DATE = :exam_date";
            $params[':exam_date'] = $input['exam_date'];
        }
        if (isset($input['start_time'])) {
            $set_clauses[] = "START_TIME = :start_time";
            $params[':start_time'] = $input['start_time'];
        }
        if (isset($input['end_time'])) {
            $set_clauses[] = "END_TIME = :end_time";
            $params[':end_time'] = $input['end_time'];
        }
        if (isset($input['room_id'])) {
            $set_clauses[] = "ROOM_ID = :room_id";
            $params[':room_id'] = $input['room_id'];
        }
        if (isset($input['total_marks'])) {
            $set_clauses[] = "TOTAL_MARKS = :total_marks";
            $params[':total_marks'] = (int)$input['total_marks'];
        }
        if (isset($input['passing_marks'])) {
            $set_clauses[] = "PASSING_MARKS = :passing_marks";
            $params[':passing_marks'] = (int)$input['passing_marks'];
        }
        if (isset($input['duration_minutes'])) {
            $set_clauses[] = "DURATION_MINUTES = :duration";
            $params[':duration'] = (int)$input['duration_minutes'];
        }
        if (isset($input['status'])) {
            $set_clauses[] = "STATUS = :status";
            $params[':status'] = $input['status'];
        }

        if (empty($set_clauses)) {
            successResponse(null, 'No fields to update');
            return;
        }

        $sql = "UPDATE EXAMS SET " . implode(', ', $set_clauses) . " WHERE EXAM_ID = :exam_id";
        executeQuery($sql, $params);

        successResponse(null, 'Exam updated successfully');

    } catch (Exception $e) {
        errorResponse('Failed to update exam: ' . $e->getMessage(), 500);
    }
}

function handleDeleteExam() {
    requireAdmin();

    $exam_id = $_GET['id'] ?? null;

    if (!$exam_id) {
        notFoundResponse('Exam ID required');
    }

    try {
        $sql = "UPDATE EXAMS SET STATUS = 'CANCELLED' WHERE EXAM_ID = :exam_id";
        executeQuery($sql, [':exam_id' => $exam_id]);

        successResponse(null, 'Exam cancelled successfully');

    } catch (Exception $e) {
        errorResponse('Failed to cancel exam: ' . $e->getMessage(), 500);
    }
}

function handleCheckConflicts() {
    requireFaculty();

    $subject_id = $_GET['subject_id'] ?? null;
    $exam_date = $_GET['date'] ?? null;
    $start_time = $_GET['start_time'] ?? null;
    $end_time = $_GET['end_time'] ?? null;
    $branch = $_GET['branch'] ?? null;
    $semester = $_GET['semester'] ?? null;
    $room_id = $_GET['room_id'] ?? null;

    if (!$subject_id || !$exam_date || !$start_time || !$end_time || !$branch || !$semester) {
        errorResponse('Missing required parameters', 400);
    }

    $result = checkExamConflicts($subject_id, $exam_date, $start_time, $end_time, $branch, $semester, $room_id);

    successResponse($result);
}

function checkExamConflicts($subject_id, $exam_date, $start_time, $end_time, $branch, $semester, $room_id = null) {
    try {
        $sql = "SELECT COUNT(*) as conflict_count,
                       GROUP_CONCAT(EXAM_NAME, ', ') as conflicting_exams
                FROM EXAMS
                WHERE EXAM_DATE = :exam_date
                    AND BRANCH = :branch
                    AND SEMESTER = :semester
                    AND STATUS IN ('SCHEDULED', 'ONGOING')
                    AND APPROVAL_STATUS = 'APPROVED'
                    AND (
                        (START_TIME <= :start_time AND END_TIME > :start_time)
                        OR (START_TIME < :end_time AND END_TIME >= :end_time)
                        OR (START_TIME >= :start_time AND END_TIME <= :end_time)
                    )";

        $stmt = executeQuery($sql, [
            ':exam_date' => $exam_date,
            ':start_time' => $start_time,
            ':end_time' => $end_time,
            ':branch' => $branch,
            ':semester' => (int)$semester
        ]);

        $result = fetchOne($stmt);

        if ($result['conflict_count'] > 0) {
            return [
                'valid' => false,
                'message' => 'Schedule conflict with: ' . $result['conflicting_exams']
            ];
        }

        if ($room_id) {
            $room_sql = "SELECT CAPACITY FROM ROOMS WHERE ROOM_ID = :room_id";
            $room_stmt = executeQuery($room_sql, [':room_id' => $room_id]);
            $room = fetchOne($room_stmt);

            $student_sql = "SELECT COUNT(*) as student_count FROM STUDENTS
                            WHERE BRANCH = :branch AND SEMESTER = :semester AND IS_ACTIVE = 1";
            $student_stmt = executeQuery($student_sql, [
                ':branch' => $branch,
                ':semester' => (int)$semester
            ]);
            $student = fetchOne($student_stmt);

            if ($room && $student && $room['CAPACITY'] < $student['STUDENT_COUNT']) {
                return [
                    'valid' => true,
                    'warning' => "Room capacity ({$room['CAPACITY']}) is less than enrolled students ({$student['STUDENT_COUNT']})"
                ];
            }
        }

        return ['valid' => true];

    } catch (Exception $e) {
        return ['valid' => false, 'message' => 'Error checking conflicts: ' . $e->getMessage()];
    }
}

function handleCreateExamByExaminer() {
    $user = requireExaminer();

    $input = json_decode(file_get_contents('php://input'), true);

    $errors = validateRequired($input, ['exam_name', 'subject_id', 'branch', 'semester', 'exam_date', 'start_time', 'end_time']);
    if (!empty($errors)) {
        errorResponse('Validation failed: ' . implode(', ', $errors), 400);
    }

    try {
        $conflict_result = checkExamConflicts(
            $input['subject_id'],
            $input['exam_date'],
            $input['start_time'],
            $input['end_time'],
            $input['branch'],
            $input['semester'],
            $input['room_id'] ?? null
        );

        if (!$conflict_result['valid']) {
            errorResponse($conflict_result['message'], 400);
        }

        $sql = "INSERT INTO EXAMS (EXAM_NAME, SUBJECT_ID, BRANCH, SEMESTER, SECTION, EXAM_TYPE,
                                    EXAM_DATE, START_TIME, END_TIME, ROOM_ID, TOTAL_MARKS, PASSING_MARKS,
                                    DURATION_MINUTES, NEGATIVE_MARKING, STATUS, APPROVAL_STATUS, CREATED_BY, EXAMINER_ID, CREATED_AT)
                VALUES (:exam_name, :subject_id, :branch, :semester, :section, :exam_type,
                        :exam_date, :start_time, :end_time, :room_id,
                        :total_marks, :passing_marks, :duration, :negative_marking, 'SCHEDULED', 'PENDING', :created_by, :examiner_id, datetime('now'))";

        executeQuery($sql, [
            ':exam_name' => $input['exam_name'],
            ':subject_id' => $input['subject_id'],
            ':branch' => $input['branch'],
            ':semester' => (int)$input['semester'],
            ':section' => $input['section'] ?? null,
            ':exam_type' => $input['exam_type'] ?? 'MCQ',
            ':exam_date' => $input['exam_date'],
            ':start_time' => $input['start_time'],
            ':end_time' => $input['end_time'],
            ':room_id' => $input['room_id'] ?? null,
            ':total_marks' => $input['total_marks'] ?? 100,
            ':passing_marks' => $input['passing_marks'] ?? 40,
            ':duration' => $input['duration_minutes'] ?? 60,
            ':negative_marking' => $input['negative_marking'] ?? 0,
            ':created_by' => $user['user_id'],
            ':examiner_id' => $user['user_id']
        ]);

        $exam_id = getLastInsertId();

        // Notify all HODs about pending exam
        $hod_sql = "SELECT USER_ID FROM USERS WHERE ROLE = 'HOD' AND IS_ACTIVE = 1";
        $hod_stmt = executeQuery($hod_sql);
        while ($hod = fetchOne($hod_stmt)) {
            $notif_sql = "INSERT INTO NOTIFICATIONS (USER_ID, TITLE, MESSAGE, NOTIF_TYPE, IS_READ, CREATED_AT)
                          VALUES (:user_id, :title, :message, :type, 0, datetime('now'))";
            executeQuery($notif_sql, [
                ':user_id' => $hod['USER_ID'],
                ':title' => 'New Exam Pending Approval',
                ':message' => "Exam '{$input['exam_name']}' submitted by examiner needs your approval.",
                ':type' => 'EXAM_APPROVAL'
            ]);
        }

        successResponse(['exam_id' => $exam_id], 'Exam submitted for HOD approval', 201);

    } catch (Exception $e) {
        error_log('Examiner exam creation error: ' . $e->getMessage());
        error_log('Stack trace: ' . $e->getTraceAsString());
        errorResponse('Failed to create exam: ' . $e->getMessage(), 500);
    }
}

function handleGetPendingExams() {
    $user = requireHod();

    $sql = "SELECT e.EXAM_ID, e.EXAM_NAME, e.SUBJECT_ID, s.SUBJECT_CODE, s.SUBJECT_NAME,
                   e.BRANCH, e.SEMESTER, e.SECTION, e.EXAM_TYPE, e.EXAM_DATE,
                   e.START_TIME, e.END_TIME, e.ROOM_ID, r.ROOM_NUMBER, r.BLOCK,
                   e.TOTAL_MARKS, e.PASSING_MARKS, e.DURATION_MINUTES, e.NEGATIVE_MARKING,
                   e.STATUS, e.APPROVAL_STATUS, e.EXAMINER_ID, e.CREATED_AT,
                   u.FULL_NAME as examiner_name, u.EMAIL as examiner_email
            FROM EXAMS e
            JOIN SUBJECTS s ON e.SUBJECT_ID = s.SUBJECT_ID
            LEFT JOIN ROOMS r ON e.ROOM_ID = r.ROOM_ID
            LEFT JOIN USERS u ON e.EXAMINER_ID = u.USER_ID
            WHERE e.APPROVAL_STATUS = 'PENDING'
            ORDER BY e.CREATED_AT DESC";

    try {
        $stmt = executeQuery($sql);
        $exams = fetchAll($stmt);

        $formatted = array_map(function($e) {
            return [
                'exam_id' => (int)$e['EXAM_ID'],
                'exam_name' => $e['EXAM_NAME'],
                'subject_id' => (int)$e['SUBJECT_ID'],
                'subject_code' => $e['SUBJECT_CODE'],
                'subject_name' => $e['SUBJECT_NAME'],
                'branch' => $e['BRANCH'],
                'semester' => (int)$e['SEMESTER'],
                'section' => $e['SECTION'],
                'exam_type' => $e['EXAM_TYPE'],
                'exam_date' => $e['EXAM_DATE'],
                'start_time' => $e['START_TIME'],
                'end_time' => $e['END_TIME'],
                'room_id' => $e['ROOM_ID'] ? (int)$e['ROOM_ID'] : null,
                'room_number' => $e['ROOM_NUMBER'],
                'block' => $e['BLOCK'],
                'total_marks' => (int)$e['TOTAL_MARKS'],
                'passing_marks' => (int)$e['PASSING_MARKS'],
                'duration_minutes' => (int)$e['DURATION_MINUTES'],
                'negative_marking' => (float)$e['NEGATIVE_MARKING'],
                'status' => $e['STATUS'],
                'approval_status' => $e['APPROVAL_STATUS'],
                'examiner_id' => (int)$e['EXAMINER_ID'],
                'examiner_name' => $e['examiner_name'] ?? null,
                'examiner_email' => $e['examiner_email'] ?? null,
                'created_at' => $e['CREATED_AT']
            ];
        }, $exams);

        successResponse($formatted);

    } catch (Exception $e) {
        errorResponse('Failed to fetch pending exams: ' . $e->getMessage(), 500);
    }
}

function handleGetExaminerExams() {
    $user = requireExaminer();

    $sql = "SELECT e.EXAM_ID, e.EXAM_NAME, e.SUBJECT_ID, s.SUBJECT_CODE, s.SUBJECT_NAME,
                   e.BRANCH, e.SEMESTER, e.SECTION, e.EXAM_TYPE, e.EXAM_DATE,
                   e.START_TIME, e.END_TIME, e.ROOM_ID, r.ROOM_NUMBER, r.BLOCK,
                   e.TOTAL_MARKS, e.PASSING_MARKS, e.DURATION_MINUTES, e.NEGATIVE_MARKING,
                   e.STATUS, e.APPROVAL_STATUS, e.APPROVED_AT, e.HOD_REMARKS,
                   CASE WHEN e.APPROVED_BY IS NOT NULL THEN appr.FULL_NAME ELSE NULL END as approved_by_name,
                   e.CREATED_AT
            FROM EXAMS e
            JOIN SUBJECTS s ON e.SUBJECT_ID = s.SUBJECT_ID
            LEFT JOIN ROOMS r ON e.ROOM_ID = r.ROOM_ID
            LEFT JOIN USERS appr ON e.APPROVED_BY = appr.USER_ID
            WHERE e.EXAMINER_ID = :examiner_id
            ORDER BY e.CREATED_AT DESC";

    try {
        $stmt = executeQuery($sql, [':examiner_id' => $user['user_id']]);
        $exams = fetchAll($stmt);

        $formatted = array_map(function($e) {
            return [
                'exam_id' => (int)$e['EXAM_ID'],
                'exam_name' => $e['EXAM_NAME'],
                'subject_code' => $e['SUBJECT_CODE'],
                'subject_name' => $e['SUBJECT_NAME'],
                'branch' => $e['BRANCH'],
                'semester' => (int)$e['SEMESTER'],
                'section' => $e['SECTION'],
                'exam_type' => $e['EXAM_TYPE'],
                'exam_date' => $e['EXAM_DATE'],
                'start_time' => $e['START_TIME'],
                'end_time' => $e['END_TIME'],
                'room_number' => $e['ROOM_NUMBER'],
                'block' => $e['BLOCK'],
                'total_marks' => (int)$e['TOTAL_MARKS'],
                'passing_marks' => (int)$e['PASSING_MARKS'],
                'duration_minutes' => (int)$e['DURATION_MINUTES'],
                'negative_marking' => (float)$e['NEGATIVE_MARKING'],
                'status' => $e['STATUS'],
                'approval_status' => $e['APPROVAL_STATUS'],
                'approved_by_name' => $e['APPROVED_BY_NAME'] ?? null,
                'approved_at' => $e['APPROVED_AT'] ?? null,
                'hod_remarks' => $e['HOD_REMARKS'] ?? null,
                'created_at' => $e['CREATED_AT']
            ];
        }, $exams);

        successResponse($formatted);

    } catch (Exception $e) {
        errorResponse('Failed to fetch examiner exams: ' . $e->getMessage(), 500);
    }
}

function handleApproveExam() {
    $user = requireHod();

    $input = json_decode(file_get_contents('php://input'), true);
    $exam_id = $input['exam_id'] ?? null;

    if (!$exam_id) {
        errorResponse('Exam ID required', 400);
    }

    try {
        // Check exam exists and is pending
        $check_sql = "SELECT EXAM_ID, EXAM_NAME, EXAMINER_ID, APPROVAL_STATUS, BRANCH, SEMESTER FROM EXAMS WHERE EXAM_ID = :exam_id";
        $check_stmt = executeQuery($check_sql, [':exam_id' => $exam_id]);
        $exam = fetchOne($check_stmt);

        if (!$exam) {
            notFoundResponse('Exam not found');
        }

        if ($exam['APPROVAL_STATUS'] !== 'PENDING') {
            errorResponse('Exam is not pending approval', 400);
        }

        // Approve the exam
        $update_sql = "UPDATE EXAMS SET 
                       APPROVAL_STATUS = 'APPROVED',
                       APPROVED_BY = :approved_by,
                       APPROVED_AT = datetime('now'),
                       HOD_REMARKS = :remarks
                       WHERE EXAM_ID = :exam_id";

        executeQuery($update_sql, [
            ':approved_by' => $user['user_id'],
            ':remarks' => $input['remarks'] ?? 'Approved by HOD',
            ':exam_id' => $exam_id
        ]);

        // Notify examiner about approval
        $notif_sql = "INSERT INTO NOTIFICATIONS (USER_ID, TITLE, MESSAGE, NOTIF_TYPE, IS_READ, CREATED_AT)
                      VALUES (:user_id, :title, :message, :type, 0, datetime('now'))";
        executeQuery($notif_sql, [
            ':user_id' => $exam['EXAMINER_ID'],
            ':title' => 'Exam Approved',
            ':message' => "Your exam '{$exam['EXAM_NAME']}' has been approved by HOD and is now visible to students.",
            ':type' => 'EXAM_APPROVED'
        ]);

        // Notify all students in the branch/semester
        $student_sql = "SELECT s.USER_ID FROM STUDENTS s WHERE s.BRANCH = :branch AND s.SEMESTER = :semester AND s.IS_ACTIVE = 1";
        $student_stmt = executeQuery($student_sql, [
            ':branch' => $exam['BRANCH'],
            ':semester' => (int)$exam['SEMESTER']
        ]);
        
        while ($student = fetchOne($student_stmt)) {
            executeQuery($notif_sql, [
                ':user_id' => $student['USER_ID'],
                ':title' => 'New Exam Scheduled',
                ':message' => "Exam '{$exam['EXAM_NAME']}' has been scheduled. Check your dashboard for details.",
                ':type' => 'EXAM_SCHEDULE'
            ]);
        }

        successResponse(null, 'Exam approved successfully and forwarded to students');

    } catch (Exception $e) {
        errorResponse('Failed to approve exam: ' . $e->getMessage(), 500);
    }
}

function handleRejectExam() {
    $user = requireHod();

    $input = json_decode(file_get_contents('php://input'), true);
    $exam_id = $input['exam_id'] ?? null;
    $reason = $input['reason'] ?? 'No reason provided';

    if (!$exam_id) {
        errorResponse('Exam ID required', 400);
    }

    try {
        // Check exam exists and is pending
        $check_sql = "SELECT EXAM_ID, EXAM_NAME, EXAMINER_ID, APPROVAL_STATUS FROM EXAMS WHERE EXAM_ID = :exam_id";
        $check_stmt = executeQuery($check_sql, [':exam_id' => $exam_id]);
        $exam = fetchOne($check_stmt);

        if (!$exam) {
            notFoundResponse('Exam not found');
        }

        if ($exam['APPROVAL_STATUS'] !== 'PENDING') {
            errorResponse('Exam is not pending approval', 400);
        }

        // Reject the exam - it will NOT be forwarded to anyone
        $update_sql = "UPDATE EXAMS SET 
                       APPROVAL_STATUS = 'REJECTED',
                       APPROVED_BY = :approved_by,
                       APPROVED_AT = datetime('now'),
                       HOD_REMARKS = :remarks,
                       STATUS = 'CANCELLED'
                       WHERE EXAM_ID = :exam_id";

        executeQuery($update_sql, [
            ':approved_by' => $user['user_id'],
            ':remarks' => "Rejected: $reason",
            ':exam_id' => $exam_id
        ]);

        // Notify examiner about rejection
        $notif_sql = "INSERT INTO NOTIFICATIONS (USER_ID, TITLE, MESSAGE, NOTIF_TYPE, IS_READ, CREATED_AT)
                      VALUES (:user_id, :title, :message, :type, 0, datetime('now'))";
        executeQuery($notif_sql, [
            ':user_id' => $exam['EXAMINER_ID'],
            ':title' => 'Exam Rejected',
            ':message' => "Your exam '{$exam['EXAM_NAME']}' has been rejected by HOD. Reason: $reason",
            ':type' => 'EXAM_REJECTED'
        ]);

        successResponse(null, 'Exam rejected. Examiner has been notified.');

    } catch (Exception $e) {
        errorResponse('Failed to reject exam: ' . $e->getMessage(), 500);
    }
}
