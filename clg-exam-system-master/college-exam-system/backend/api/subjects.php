<?php
/**
 * Subjects API
 * Subject management CRUD
 */

require_once __DIR__ . '/../config/db_connect.php';
require_once __DIR__ . '/../config/constants.php';
require_once __DIR__ . '/../middleware/cors.php';
require_once __DIR__ . '/../middleware/jwt_verify.php';
require_once __DIR__ . '/../middleware/role_check.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    handleGetSubjects();
} elseif ($method === 'POST') {
    handleCreateSubject();
} elseif ($method === 'PUT') {
    handleUpdateSubject();
} elseif ($method === 'DELETE') {
    handleDeleteSubject();
} else {
    errorResponse('Method not allowed');
}

function handleGetSubjects() {
    requireAnyRole();

    $subject_id = $_GET['id'] ?? null;
    $dept_id = $_GET['dept_id'] ?? null;
    $semester = $_GET['semester'] ?? null;
    $faculty_id = $_GET['faculty_id'] ?? null;

    $sql = "SELECT sub.SUBJECT_ID, sub.SUBJECT_CODE, sub.SUBJECT_NAME, sub.DEPT_ID, d.DEPT_NAME,
                   sub.SEMESTER, sub.CREDITS, sub.SUBJECT_TYPE, sub.FACULTY_ID, u.FULL_NAME as FACULTY_NAME
            FROM SUBJECTS sub
            LEFT JOIN DEPARTMENTS d ON sub.DEPT_ID = d.DEPT_ID
            LEFT JOIN FACULTY f ON sub.FACULTY_ID = f.FACULTY_ID
            LEFT JOIN USERS u ON f.USER_ID = u.USER_ID
            WHERE 1=1";

    $params = [];

    if ($subject_id) {
        $sql .= " AND sub.SUBJECT_ID = :subject_id";
        $params[':subject_id'] = $subject_id;
    }

    if ($dept_id) {
        $sql .= " AND sub.DEPT_ID = :dept_id";
        $params[':dept_id'] = $dept_id;
    }

    if ($semester) {
        $sql .= " AND sub.SEMESTER = :semester";
        $params[':semester'] = (int)$semester;
    }

    if ($faculty_id) {
        $sql .= " AND sub.FACULTY_ID = :faculty_id";
        $params[':faculty_id'] = $faculty_id;
    }

    $sql .= " ORDER BY sub.SUBJECT_CODE";

    try {
        $stmt = executeQuery($sql, $params);
        $subjects = fetchAll($stmt);

        $formatted = array_map(function($s) {
            return [
                'subject_id' => (int)$s['SUBJECT_ID'],
                'subject_code' => $s['SUBJECT_CODE'],
                'subject_name' => $s['SUBJECT_NAME'],
                'dept_id' => (int)$s['DEPT_ID'],
                'dept_name' => $s['DEPT_NAME'],
                'semester' => (int)$s['SEMESTER'],
                'credits' => (int)$s['CREDITS'],
                'subject_type' => $s['SUBJECT_TYPE'],
                'faculty_id' => $s['FACULTY_ID'] ? (int)$s['FACULTY_ID'] : null,
                'faculty_name' => $s['FACULTY_NAME']
            ];
        }, $subjects);

        successResponse($formatted);

    } catch (Exception $e) {
        errorResponse('Failed to fetch subjects: ' . $e->getMessage(), 500);
    }
}

function handleCreateSubject() {
    requireFaculty();

    $input = json_decode(file_get_contents('php://input'), true);

    $errors = validateRequired($input, ['subject_code', 'subject_name', 'dept_id', 'semester', 'credits']);
    if (!empty($errors)) {
        errorResponse('Validation failed: ' . implode(', ', $errors), 400);
    }

    try {
        $check_sql = "SELECT SUBJECT_ID FROM SUBJECTS WHERE SUBJECT_CODE = :code";
        $stmt = executeQuery($check_sql, [':code' => $input['subject_code']]);
        if (fetchOne($stmt)) {
            errorResponse('Subject code already exists', 409);
        }

        $sql = "INSERT INTO SUBJECTS (SUBJECT_CODE, SUBJECT_NAME, DEPT_ID, SEMESTER, CREDITS, SUBJECT_TYPE, FACULTY_ID)
                VALUES (:code, :name, :dept_id, :semester, :credits, :type, :faculty_id)";

        executeQuery($sql, [
            ':code' => $input['subject_code'],
            ':name' => $input['subject_name'],
            ':dept_id' => $input['dept_id'],
            ':semester' => (int)$input['semester'],
            ':credits' => (int)$input['credits'],
            ':type' => $input['subject_type'] ?? 'THEORY',
            ':faculty_id' => $input['faculty_id'] ?? null
        ]);

        $subject_id = getLastInsertId();

        successResponse(['subject_id' => $subject_id], 'Subject created successfully', 201);

    } catch (Exception $e) {
        errorResponse('Failed to create subject: ' . $e->getMessage(), 500);
    }
}

function handleUpdateSubject() {
    requireFaculty();

    $input = json_decode(file_get_contents('php://input'), true);
    $subject_id = $_GET['id'] ?? null;

    if (!$subject_id) {
        notFoundResponse('Subject ID required');
    }

    try {
        $set_clauses = [];
        $params = [':subject_id' => $subject_id];

        if (isset($input['subject_name'])) {
            $set_clauses[] = "SUBJECT_NAME = :name";
            $params[':name'] = $input['subject_name'];
        }
        if (isset($input['credits'])) {
            $set_clauses[] = "CREDITS = :credits";
            $params[':credits'] = (int)$input['credits'];
        }
        if (isset($input['subject_type'])) {
            $set_clauses[] = "SUBJECT_TYPE = :type";
            $params[':type'] = $input['subject_type'];
        }
        if (isset($input['faculty_id'])) {
            $set_clauses[] = "FACULTY_ID = :faculty_id";
            $params[':faculty_id'] = $input['faculty_id'];
        }

        if (empty($set_clauses)) {
            successResponse(null, 'No fields to update');
            return;
        }

        $sql = "UPDATE SUBJECTS SET " . implode(', ', $set_clauses) . " WHERE SUBJECT_ID = :subject_id";
        executeQuery($sql, $params);

        successResponse(null, 'Subject updated successfully');

    } catch (Exception $e) {
        errorResponse('Failed to update subject: ' . $e->getMessage(), 500);
    }
}

function handleDeleteSubject() {
    requireAdmin();

    $subject_id = $_GET['id'] ?? null;

    if (!$subject_id) {
        notFoundResponse('Subject ID required');
    }

    try {
        $sql = "DELETE FROM SUBJECTS WHERE SUBJECT_ID = :subject_id";
        executeQuery($sql, [':subject_id' => $subject_id]);

        successResponse(null, 'Subject deleted successfully');

    } catch (Exception $e) {
        errorResponse('Failed to delete subject: ' . $e->getMessage(), 500);
    }
}
