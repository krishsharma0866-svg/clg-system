<?php
/**
 * Questions API - Question Bank Management
 */

require_once __DIR__ . '/../config/db_connect.php';
require_once __DIR__ . '/../config/constants.php';
require_once __DIR__ . '/../middleware/cors.php';
require_once __DIR__ . '/../middleware/jwt_verify.php';
require_once __DIR__ . '/../middleware/role_check.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    handleGetQuestions();
} elseif ($method === 'POST') {
    handleCreateQuestion();
} elseif ($method === 'PUT') {
    handleUpdateQuestion();
} elseif ($method === 'DELETE') {
    handleDeleteQuestion();
} else {
    errorResponse('Method not allowed');
}

function handleGetQuestions() {
    requireAnyRole();

    $question_id = $_GET['id'] ?? null;
    $subject_id = $_GET['subject_id'] ?? null;
    $difficulty = $_GET['difficulty'] ?? null;
    $question_type = $_GET['type'] ?? null;

    $sql = "SELECT q.QUESTION_ID, q.SUBJECT_ID, s.SUBJECT_CODE, s.SUBJECT_NAME,
                   q.QUESTION_TEXT, q.QUESTION_TYPE, q.OPTION_A, q.OPTION_B,
                   q.OPTION_C, q.OPTION_D, q.MARKS, q.DIFFICULTY, q.TOPIC_TAG,
                   q.CREATED_BY, q.CREATED_AT
            FROM QUESTION_BANK q
            JOIN SUBJECTS s ON q.SUBJECT_ID = s.SUBJECT_ID
            WHERE 1=1";

    $params = [];

    if ($question_id) {
        $sql .= " AND q.QUESTION_ID = :question_id";
        $params[':question_id'] = $question_id;
    }

    if ($subject_id) {
        $sql .= " AND q.SUBJECT_ID = :subject_id";
        $params[':subject_id'] = $subject_id;
    }

    if ($difficulty) {
        $sql .= " AND q.DIFFICULTY = :difficulty";
        $params[':difficulty'] = $difficulty;
    }

    if ($question_type) {
        $sql .= " AND q.QUESTION_TYPE = :question_type";
        $params[':question_type'] = $question_type;
    }

    $sql .= " ORDER BY s.SUBJECT_CODE, q.DIFFICULTY";

    try {
        $stmt = executeQuery($sql, $params);
        $questions = fetchAll($stmt);

        $formatted = array_map(function($q) {
            return [
                'question_id' => (int)$q['QUESTION_ID'],
                'subject_id' => (int)$q['SUBJECT_ID'],
                'subject_code' => $q['SUBJECT_CODE'],
                'subject_name' => $q['SUBJECT_NAME'],
                'question_text' => $q['QUESTION_TEXT'],
                'question_type' => $q['QUESTION_TYPE'],
                'options' => [
                    'A' => $q['OPTION_A'],
                    'B' => $q['OPTION_B'],
                    'C' => $q['OPTION_C'],
                    'D' => $q['OPTION_D']
                ],
                'marks' => (int)$q['MARKS'],
                'difficulty' => $q['DIFFICULTY'],
                'topic_tag' => $q['TOPIC_TAG'],
                'created_by' => (int)$q['CREATED_BY'],
                'created_at' => $q['CREATED_AT']
            ];
        }, $questions);

        successResponse($formatted);

    } catch (Exception $e) {
        errorResponse('Failed to fetch questions: ' . $e->getMessage(), 500);
    }
}

function handleCreateQuestion() {
    requireRole([ROLE_FACULTY, ROLE_EXAMINER, ROLE_ADMIN, ROLE_HOD]);

    $input = json_decode(file_get_contents('php://input'), true);

    $errors = validateRequired($input, ['subject_id', 'question_text', 'question_type', 'correct_answer', 'marks', 'difficulty']);
    if (!empty($errors)) {
        errorResponse('Validation failed: ' . implode(', ', $errors), 400);
    }

    global $user;

    try {
        $sql = "INSERT INTO QUESTION_BANK (SUBJECT_ID, QUESTION_TEXT, QUESTION_TYPE,
                                            OPTION_A, OPTION_B, OPTION_C, OPTION_D, CORRECT_ANSWER,
                                            MARKS, DIFFICULTY, TOPIC_TAG, CREATED_BY, CREATED_AT)
                VALUES (:subject_id, :question_text, :question_type,
                        :option_a, :option_b, :option_c, :option_d, :correct_answer,
                        :marks, :difficulty, :topic_tag, :created_by, datetime('now'))";

        executeQuery($sql, [
            ':subject_id' => $input['subject_id'],
            ':question_text' => $input['question_text'],
            ':question_type' => $input['question_type'],
            ':option_a' => $input['option_a'] ?? null,
            ':option_b' => $input['option_b'] ?? null,
            ':option_c' => $input['option_c'] ?? null,
            ':option_d' => $input['option_d'] ?? null,
            ':correct_answer' => $input['correct_answer'],
            ':marks' => (int)$input['marks'],
            ':difficulty' => $input['difficulty'],
            ':topic_tag' => $input['topic_tag'] ?? null,
            ':created_by' => $user['role_id']
        ]);

        $question_id = getLastInsertId();

        successResponse(['question_id' => $question_id], 'Question created successfully', 201);

    } catch (Exception $e) {
        errorResponse('Failed to create question: ' . $e->getMessage(), 500);
    }
}

function handleUpdateQuestion() {
    requireFaculty();

    $input = json_decode(file_get_contents('php://input'), true);
    $question_id = $_GET['id'] ?? null;

    if (!$question_id) {
        notFoundResponse('Question ID required');
    }

    try {
        $set_clauses = [];
        $params = [':question_id' => $question_id];

        if (isset($input['question_text'])) {
            $set_clauses[] = "QUESTION_TEXT = :question_text";
            $params[':question_text'] = $input['question_text'];
        }
        if (isset($input['option_a'])) {
            $set_clauses[] = "OPTION_A = :option_a";
            $params[':option_a'] = $input['option_a'];
        }
        if (isset($input['option_b'])) {
            $set_clauses[] = "OPTION_B = :option_b";
            $params[':option_b'] = $input['option_b'];
        }
        if (isset($input['option_c'])) {
            $set_clauses[] = "OPTION_C = :option_c";
            $params[':option_c'] = $input['option_c'];
        }
        if (isset($input['option_d'])) {
            $set_clauses[] = "OPTION_D = :option_d";
            $params[':option_d'] = $input['option_d'];
        }
        if (isset($input['correct_answer'])) {
            $set_clauses[] = "CORRECT_ANSWER = :correct_answer";
            $params[':correct_answer'] = $input['correct_answer'];
        }
        if (isset($input['marks'])) {
            $set_clauses[] = "MARKS = :marks";
            $params[':marks'] = (int)$input['marks'];
        }
        if (isset($input['difficulty'])) {
            $set_clauses[] = "DIFFICULTY = :difficulty";
            $params[':difficulty'] = $input['difficulty'];
        }
        if (isset($input['topic_tag'])) {
            $set_clauses[] = "TOPIC_TAG = :topic_tag";
            $params[':topic_tag'] = $input['topic_tag'];
        }

        if (empty($set_clauses)) {
            successResponse(null, 'No fields to update');
            return;
        }

        $sql = "UPDATE QUESTION_BANK SET " . implode(', ', $set_clauses) . " WHERE QUESTION_ID = :question_id";
        executeQuery($sql, $params);

        successResponse(null, 'Question updated successfully');

    } catch (Exception $e) {
        errorResponse('Failed to update question: ' . $e->getMessage(), 500);
    }
}

function handleDeleteQuestion() {
    requireFaculty();

    $question_id = $_GET['id'] ?? null;

    if (!$question_id) {
        notFoundResponse('Question ID required');
    }

    try {
        $sql = "DELETE FROM QUESTION_BANK WHERE QUESTION_ID = :question_id";
        executeQuery($sql, [':question_id' => $question_id]);

        successResponse(null, 'Question deleted successfully');

    } catch (Exception $e) {
        errorResponse('Failed to delete question: ' . $e->getMessage(), 500);
    }
}
        executeQuery($sql, [':question_id' => $question_id]);

        successResponse(null, 'Question deleted successfully');

    } catch (Exception $e) {
        errorResponse('Failed to delete question: ' . $e->getMessage(), 500);
    }
}
