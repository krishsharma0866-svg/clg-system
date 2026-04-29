<?php
/**
 * Exam Session API - Start exam, submit answers, track tab switches
 */

require_once __DIR__ . '/../config/db_connect.php';
require_once __DIR__ . '/../config/constants.php';
require_once __DIR__ . '/../middleware/cors.php';
require_once __DIR__ . '/../middleware/jwt_verify.php';
require_once __DIR__ . '/../middleware/role_check.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'POST') {
    $action = $_GET['action'] ?? 'submit';

    switch ($action) {
        case 'start':
            handleStartExam();
            break;
        case 'submit':
            handleSubmitExam();
            break;
        case 'log-tab-switch':
            handleLogTabSwitch();
            break;
        case 'save-answer':
            handleSaveAnswer();
            break;
        case 'auto-submit':
            handleAutoSubmit();
            break;
        default:
            notFoundResponse('Invalid action');
    }
} elseif ($method === 'GET') {
    $action = $_GET['action'] ?? 'status';
    switch ($action) {
        case 'status':
            handleGetExamStatus();
            break;
        default:
            notFoundResponse('Invalid action');
    }
} else {
    errorResponse('Method not allowed');
}

function handleStartExam() {
    $user = requireStudent();

    $exam_id = $_GET['exam_id'] ?? null;

    if (!$exam_id) {
        notFoundResponse('Exam ID required');
    }

    $student_id = $user['role_id'];

    try {
        $check_sql = "SELECT ATTEMPT_ID, STATUS FROM EXAM_ATTEMPTS
                      WHERE STUDENT_ID = :student_id AND EXAM_ID = :exam_id
                      AND STATUS = 'ONGOING'
                      ORDER BY START_TIME DESC LIMIT 1";

        $stmt = executeQuery($check_sql, [
            ':student_id' => $student_id,
            ':exam_id' => $exam_id
        ]);

        $existing = fetchOne($stmt);

        if ($existing) {
            successResponse([
                'attempt_id' => (int)$existing['ATTEMPT_ID'],
                'resumed' => true,
                'message' => 'Resuming existing exam attempt'
            ]);
        }

        $eligibility_sql = "SELECT IS_ELIGIBLE, REASON FROM EXAM_ELIGIBILITY
                           WHERE STUDENT_ID = :student_id AND EXAM_ID = :exam_id";
        $elig_stmt = executeQuery($eligibility_sql, [
            ':student_id' => $student_id,
            ':exam_id' => $exam_id
        ]);
        $eligibility = fetchOne($elig_stmt);

        if ($eligibility && $eligibility['IS_ELIGIBLE'] == 0) {
            errorResponse('Not eligible for exam: ' . $eligibility['REASON'], 403);
        }

        $ip_address = $_SERVER['REMOTE_ADDR'] ?? '127.0.0.1';
        $device_info = $_SERVER['HTTP_USER_AGENT'] ?? 'Unknown';

        $insert_sql = "INSERT INTO EXAM_ATTEMPTS (STUDENT_ID, EXAM_ID, START_TIME, IP_ADDRESS, DEVICE_INFO, STATUS)
                       VALUES (:student_id, :exam_id, datetime('now'), :ip, :device, 'ONGOING')";

        executeQuery($insert_sql, [
            ':student_id' => $student_id,
            ':exam_id' => $exam_id,
            ':ip' => $ip_address,
            ':device' => substr($device_info, 0, 255)
        ]);

        $attempt_id = getLastInsertId();

        successResponse([
            'attempt_id' => $attempt_id,
            'resumed' => false,
            'message' => 'Exam started successfully'
        ], 'Exam started', 201);

    } catch (Exception $e) {
        errorResponse('Failed to start exam: ' . $e->getMessage(), 500);
    }
}

function handleSubmitExam() {
    $user = requireStudent();

    $input = json_decode(file_get_contents('php://input'), true);

    $errors = validateRequired($input, ['attempt_id', 'answers']);
    if (!empty($errors)) {
        errorResponse('Validation failed: ' . implode(', ', $errors), 400);
    }

    $student_id = $user['role_id'];
    $attempt_id = $input['attempt_id'];
    $answers = $input['answers'];

    try {
        $verify_sql = "SELECT ea.ATTEMPT_ID, ea.EXAM_ID, e.EXAM_NAME, e.NEGATIVE_MARKING
                       FROM EXAM_ATTEMPTS ea
                       JOIN EXAMS e ON ea.EXAM_ID = e.EXAM_ID
                       WHERE ea.ATTEMPT_ID = :attempt_id AND ea.STUDENT_ID = :student_id AND ea.STATUS = 'ONGOING'";

        $stmt = executeQuery($verify_sql, [
            ':attempt_id' => $attempt_id,
            ':student_id' => $student_id
        ]);

        $attempt = fetchOne($stmt);

        if (!$attempt) {
            errorResponse('Invalid or already submitted attempt', 400);
        }

        foreach ($answers as $answer) {
            $check_sql = "SELECT ANSWER_ID FROM STUDENT_ANSWERS WHERE ATTEMPT_ID = :attempt_id AND QUESTION_ID = :question_id";
            $check_stmt = executeQuery($check_sql, [
                ':attempt_id' => $attempt_id,
                ':question_id' => $answer['question_id']
            ]);
            $existing = fetchOne($check_stmt);

            if ($existing) {
                $update_sql = "UPDATE STUDENT_ANSWERS SET
                               SELECTED_OPTION = :selected_option,
                               ANSWER_TEXT = :answer_text,
                               TIME_SPENT_SECONDS = :time_spent
                               WHERE ATTEMPT_ID = :attempt_id AND QUESTION_ID = :question_id";
                executeQuery($update_sql, [
                    ':attempt_id' => $attempt_id,
                    ':question_id' => $answer['question_id'],
                    ':selected_option' => $answer['selected_option'] ?? null,
                    ':answer_text' => $answer['answer_text'] ?? null,
                    ':time_spent' => $answer['time_spent'] ?? 0,
                ]);
            } else {
                $insert_sql = "INSERT INTO STUDENT_ANSWERS (ATTEMPT_ID, QUESTION_ID, SELECTED_OPTION, ANSWER_TEXT, TIME_SPENT_SECONDS, IS_FLAGGED)
                               VALUES (:attempt_id, :question_id, :selected_option, :answer_text, :time_spent, :is_flagged)";

                executeQuery($insert_sql, [
                    ':attempt_id' => $attempt_id,
                    ':question_id' => $answer['question_id'],
                    ':selected_option' => $answer['selected_option'] ?? null,
                    ':answer_text' => $answer['answer_text'] ?? null,
                    ':time_spent' => $answer['time_spent'] ?? 0,
                    ':is_flagged' => $answer['is_flagged'] ?? 0
                ]);
            }
        }

        $update_sql = "UPDATE EXAM_ATTEMPTS SET STATUS = 'SUBMITTED', END_TIME = datetime('now'), SUBMIT_TYPE = 'MANUAL'
                       WHERE ATTEMPT_ID = :attempt_id";
        executeQuery($update_sql, [':attempt_id' => $attempt_id]);

        successResponse([
            'attempt_id' => $attempt_id,
            'submitted_at' => date('Y-m-d H:i:s'),
            'message' => 'Exam submitted successfully. Results will be available after grading.'
        ]);

    } catch (Exception $e) {
        errorResponse('Failed to submit exam: ' . $e->getMessage(), 500);
    }
}

function handleLogTabSwitch() {
    $user = requireStudent();

    $input = json_decode(file_get_contents('php://input'), true);

    $attempt_id = $input['attempt_id'] ?? null;

    if (!$attempt_id) {
        notFoundResponse('Attempt ID required');
    }

    $student_id = $user['role_id'];

    try {
        // First get the current tab switch count
        $get_sql = "SELECT TAB_SWITCH_COUNT FROM EXAM_ATTEMPTS
                    WHERE ATTEMPT_ID = :attempt_id AND STUDENT_ID = :student_id AND STATUS = 'ONGOING'";
        $get_stmt = executeQuery($get_sql, [
            ':attempt_id' => $attempt_id,
            ':student_id' => $student_id
        ]);
        $current = fetchOne($get_stmt);

        if (!$current) {
            errorResponse('Invalid or expired attempt', 400);
        }

        $new_count = (int)$current['TAB_SWITCH_COUNT'] + 1;

        // Update the tab switch count
        $update_sql = "UPDATE EXAM_ATTEMPTS
                       SET TAB_SWITCH_COUNT = :new_count
                       WHERE ATTEMPT_ID = :attempt_id AND STUDENT_ID = :student_id";
        executeQuery($update_sql, [
            ':new_count' => $new_count,
            ':attempt_id' => $attempt_id,
            ':student_id' => $student_id
        ]);

        if ($new_count > TAB_SWITCH_THRESHOLD) {
            $flag_sql = "UPDATE EXAM_ATTEMPTS SET STATUS = 'SUSPICIOUS' WHERE ATTEMPT_ID = :attempt_id";
            executeQuery($flag_sql, [':attempt_id' => $attempt_id]);

            successResponse([
                'tab_switch_count' => $new_count,
                'flagged' => true,
                'message' => 'Exam flagged due to excessive tab switches'
            ]);
        }

        successResponse([
            'tab_switch_count' => $new_count,
            'flagged' => false
        ]);

    } catch (Exception $e) {
        errorResponse('Failed to log tab switch: ' . $e->getMessage(), 500);
    }
}

function handleSaveAnswer() {
    $user = requireStudent();

    $input = json_decode(file_get_contents('php://input'), true);

    $errors = validateRequired($input, ['attempt_id', 'question_id']);
    if (!empty($errors)) {
        errorResponse('Validation failed: ' . implode(', ', $errors), 400);
    }

    $student_id = $user['role_id'];

    try {
        $verify_sql = "SELECT ATTEMPT_ID FROM EXAM_ATTEMPTS
                       WHERE ATTEMPT_ID = :attempt_id AND STUDENT_ID = :student_id AND STATUS = 'ONGOING'";
        $stmt = executeQuery($verify_sql, [
            ':attempt_id' => $input['attempt_id'],
            ':student_id' => $student_id
        ]);

        if (!fetchOne($stmt)) {
            errorResponse('Invalid or expired attempt', 400);
        }

        $check_sql = "SELECT ANSWER_ID FROM STUDENT_ANSWERS WHERE ATTEMPT_ID = :attempt_id AND QUESTION_ID = :question_id";
        $check_stmt = executeQuery($check_sql, [
            ':attempt_id' => $input['attempt_id'],
            ':question_id' => $input['question_id']
        ]);
        $existing = fetchOne($check_stmt);

        if ($existing) {
            $set_clauses = [];
            $params = [':attempt_id' => $input['attempt_id'], ':question_id' => $input['question_id']];

            if (isset($input['selected_option'])) {
                $set_clauses[] = "SELECTED_OPTION = :selected_option";
                $params[':selected_option'] = $input['selected_option'];
            }
            if (isset($input['answer_text'])) {
                $set_clauses[] = "ANSWER_TEXT = :answer_text";
                $params[':answer_text'] = $input['answer_text'];
            }
            if (isset($input['time_spent'])) {
                $set_clauses[] = "TIME_SPENT_SECONDS = :time_spent";
                $params[':time_spent'] = $input['time_spent'];
            }
            if (isset($input['is_flagged'])) {
                $set_clauses[] = "IS_FLAGGED = :is_flagged";
                $params[':is_flagged'] = (int)$input['is_flagged'];
            }

            if (!empty($set_clauses)) {
                $update_sql = "UPDATE STUDENT_ANSWERS SET " . implode(', ', $set_clauses) .
                              " WHERE ATTEMPT_ID = :attempt_id AND QUESTION_ID = :question_id";
                executeQuery($update_sql, $params);
            }
        } else {
            $insert_sql = "INSERT INTO STUDENT_ANSWERS (ATTEMPT_ID, QUESTION_ID, SELECTED_OPTION, ANSWER_TEXT, TIME_SPENT_SECONDS, IS_FLAGGED)
                           VALUES (:attempt_id, :question_id, :selected_option, :answer_text, :time_spent, :is_flagged)";
            executeQuery($insert_sql, [
                ':attempt_id' => $input['attempt_id'],
                ':question_id' => $input['question_id'],
                ':selected_option' => $input['selected_option'] ?? null,
                ':answer_text' => $input['answer_text'] ?? null,
                ':time_spent' => $input['time_spent'] ?? 0,
                ':is_flagged' => $input['is_flagged'] ?? 0
            ]);
        }

        successResponse(null, 'Answer saved');

    } catch (Exception $e) {
        errorResponse('Failed to save answer: ' . $e->getMessage(), 500);
    }
}

function handleAutoSubmit() {
    $user = requireStudent();

    $input = json_decode(file_get_contents('php://input'), true);
    $attempt_id = $input['attempt_id'] ?? null;

    if (!$attempt_id) {
        notFoundResponse('Attempt ID required');
    }

    $student_id = $user['role_id'];

    try {
        $update_sql = "UPDATE EXAM_ATTEMPTS SET STATUS = 'SUBMITTED', END_TIME = datetime('now'), SUBMIT_TYPE = 'AUTO'
                       WHERE ATTEMPT_ID = :attempt_id AND STUDENT_ID = :student_id AND STATUS = 'ONGOING'";
        executeQuery($update_sql, [
            ':attempt_id' => $attempt_id,
            ':student_id' => $student_id
        ]);

        successResponse([
            'attempt_id' => $attempt_id,
            'submitted_at' => date('Y-m-d H:i:s'),
            'submit_type' => 'AUTO',
            'message' => 'Exam auto-submitted due to time expiry'
        ]);

    } catch (Exception $e) {
        errorResponse('Failed to auto-submit: ' . $e->getMessage(), 500);
    }
}

function handleGetExamStatus() {
    $user = requireStudent();

    $attempt_id = $_GET['attempt_id'] ?? null;

    if (!$attempt_id) {
        notFoundResponse('Attempt ID required');
    }

    $student_id = $user['role_id'];

    try {
        $sql = "SELECT ea.ATTEMPT_ID, ea.STATUS, ea.START_TIME, ea.END_TIME, ea.TAB_SWITCH_COUNT,
                       e.EXAM_ID, e.EXAM_NAME, e.DURATION_MINUTES,
                       (SELECT COUNT(*) FROM STUDENT_ANSWERS sa WHERE sa.ATTEMPT_ID = ea.ATTEMPT_ID) as ANSWERED_COUNT,
                       (SELECT COUNT(*) FROM EXAM_QUESTIONS eq WHERE eq.EXAM_ID = ea.EXAM_ID) as TOTAL_QUESTIONS
                FROM EXAM_ATTEMPTS ea
                JOIN EXAMS e ON ea.EXAM_ID = e.EXAM_ID
                WHERE ea.ATTEMPT_ID = :attempt_id AND ea.STUDENT_ID = :student_id";

        $stmt = executeQuery($sql, [
            ':attempt_id' => $attempt_id,
            ':student_id' => $student_id
        ]);

        $status = fetchOne($stmt);

        if (!$status) {
            notFoundResponse('Attempt not found');
        }

        $start_time = strtotime($status['START_TIME']);
        $duration_seconds = $status['DURATION_MINUTES'] * 60;
        $end_time = $start_time + $duration_seconds;
        $remaining = max(0, $end_time - time());

        successResponse([
            'attempt_id' => (int)$status['ATTEMPT_ID'],
            'exam_id' => (int)$status['EXAM_ID'],
            'exam_name' => $status['EXAM_NAME'],
            'status' => $status['STATUS'],
            'start_time' => $status['START_TIME'],
            'end_time' => date('Y-m-d H:i:s', $end_time),
            'duration_minutes' => (int)$status['DURATION_MINUTES'],
            'remaining_seconds' => $remaining,
            'answered_count' => (int)$status['ANSWERED_COUNT'],
            'total_questions' => (int)$status['TOTAL_QUESTIONS'],
            'tab_switch_count' => (int)$status['TAB_SWITCH_COUNT']
        ]);

    } catch (Exception $e) {
        errorResponse('Failed to get exam status: ' . $e->getMessage(), 500);
    }
}
