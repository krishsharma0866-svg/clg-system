<?php
/**
 * Students API
 * Student profile CRUD, bulk upload
 */

require_once __DIR__ . '/../config/db_connect.php';
require_once __DIR__ . '/../config/constants.php';
require_once __DIR__ . '/../middleware/cors.php';
require_once __DIR__ . '/../middleware/jwt_verify.php';
require_once __DIR__ . '/../middleware/role_check.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    handleGetStudents();
} elseif ($method === 'POST') {
    $action = $_GET['action'] ?? 'create';
    if ($action === 'bulk-upload') {
        handleBulkUpload();
    } else {
        handleCreateStudent();
    }
} elseif ($method === 'PUT') {
    handleUpdateStudent();
} elseif ($method === 'DELETE') {
    handleDeleteStudent();
} else {
    errorResponse('Method not allowed');
}

function handleGetStudents() {
    $user = requireAnyRole();

    $student_id = $_GET['id'] ?? null;
    $branch = $_GET['branch'] ?? null;
    $semester = $_GET['semester'] ?? null;

    $sql = "SELECT s.STUDENT_ID, s.USER_ID, s.ENROLLMENT_NO, u.FULL_NAME, u.EMAIL, u.PHONE,
                   s.DOB, s.BRANCH, s.SEMESTER, s.SECTION, s.BATCH_YEAR,
                   s.GUARDIAN_NAME, s.GUARDIAN_PHONE, s.CURRENT_CGPA, s.BACKLOG_COUNT, s.IS_ACTIVE
            FROM STUDENTS s
            JOIN USERS u ON s.USER_ID = u.USER_ID
            WHERE 1=1";

    $params = [];

    if ($student_id) {
        $sql .= " AND s.STUDENT_ID = :student_id";
        $params[':student_id'] = $student_id;
    }

    if ($user['role'] === ROLE_STUDENT) {
        $sql .= " AND s.STUDENT_ID = :user_student_id";
        $params[':user_student_id'] = $user['role_id'];
    }

    if ($branch) {
        $sql .= " AND s.BRANCH = :branch";
        $params[':branch'] = $branch;
    }

    if ($semester) {
        $sql .= " AND s.SEMESTER = :semester";
        $params[':semester'] = (int)$semester;
    }

    $sql .= " ORDER BY s.ENROLLMENT_NO";

    try {
        $stmt = executeQuery($sql, $params);
        $students = fetchAll($stmt);

        $formatted_students = array_map(function($s) {
            return [
                'student_id' => (int)$s['STUDENT_ID'],
                'user_id' => (int)$s['USER_ID'],
                'enrollment_no' => $s['ENROLLMENT_NO'],
                'full_name' => $s['FULL_NAME'],
                'email' => $s['EMAIL'],
                'phone' => $s['PHONE'],
                'dob' => $s['DOB'],
                'branch' => $s['BRANCH'],
                'semester' => (int)$s['SEMESTER'],
                'section' => $s['SECTION'],
                'batch_year' => (int)$s['BATCH_YEAR'],
                'guardian_name' => $s['GUARDIAN_NAME'],
                'guardian_phone' => $s['GUARDIAN_PHONE'],
                'current_cgpa' => (float)$s['CURRENT_CGPA'],
                'backlog_count' => (int)$s['BACKLOG_COUNT'],
                'is_active' => (int)$s['IS_ACTIVE']
            ];
        }, $students);

        successResponse($formatted_students);

    } catch (Exception $e) {
        errorResponse('Failed to fetch students: ' . $e->getMessage(), 500);
    }
}

function handleCreateStudent() {
    requireAdmin();

    $input = json_decode(file_get_contents('php://input'), true);

    $errors = validateRequired($input, ['full_name', 'email', 'phone', 'branch', 'semester']);
    if (!empty($errors)) {
        errorResponse('Validation failed: ' . implode(', ', $errors), 400);
    }

    try {
        $password_hash = password_hash($input['password'] ?? 'password123', PASS_HASH_ALGO, ['cost' => PASS_HASH_COST]);

        $user_sql = "INSERT INTO USERS (FULL_NAME, EMAIL, PHONE, PASSWORD_HASH, ROLE, IS_ACTIVE)
                     VALUES (:full_name, :email, :phone, :password_hash, 'STUDENT', 1)";

        executeQuery($user_sql, [
            ':full_name' => $input['full_name'],
            ':email' => $input['email'],
            ':phone' => $input['phone'],
            ':password_hash' => $password_hash
        ]);

        $user_id = getLastInsertId();

        $enrollment_no = generateEnrollmentNo($input['batch_year'] ?? date('Y'));

        $student_sql = "INSERT INTO STUDENTS (USER_ID, ENROLLMENT_NO, DOB, BRANCH, SEMESTER, SECTION, BATCH_YEAR, GUARDIAN_NAME, GUARDIAN_PHONE, IS_ACTIVE)
                        VALUES (:user_id, :enroll_no, :dob, :branch, :semester, :section, :batch_year, :guardian_name, :guardian_phone, 1)";

        executeQuery($student_sql, [
            ':user_id' => $user_id,
            ':enroll_no' => $enrollment_no,
            ':dob' => $input['dob'] ?? null,
            ':branch' => $input['branch'],
            ':semester' => $input['semester'],
            ':section' => $input['section'] ?? 'A',
            ':batch_year' => $input['batch_year'] ?? date('Y'),
            ':guardian_name' => $input['guardian_name'] ?? null,
            ':guardian_phone' => $input['guardian_phone'] ?? null
        ]);

        $student_id = getLastInsertId();

        successResponse([
            'student_id' => $student_id,
            'enrollment_no' => $enrollment_no
        ], 'Student created successfully', 201);

    } catch (Exception $e) {
        errorResponse('Failed to create student: ' . $e->getMessage(), 500);
    }
}

function handleUpdateStudent() {
    $user = requireAnyRole();

    $input = json_decode(file_get_contents('php://input'), true);
    $student_id = $_GET['id'] ?? null;

    if (!$student_id) {
        notFoundResponse('Student ID required');
    }

    if ($user['role'] === ROLE_STUDENT && $user['role_id'] != $student_id) {
        forbiddenResponse('Cannot update other student profiles');
    }

    try {
        $set_clauses = [];
        $params = [':student_id' => $student_id];

        if (isset($input['dob'])) {
            $set_clauses[] = "DOB = :dob";
            $params[':dob'] = $input['dob'];
        }
        if (isset($input['semester'])) {
            $set_clauses[] = "SEMESTER = :semester";
            $params[':semester'] = (int)$input['semester'];
        }
        if (isset($input['section'])) {
            $set_clauses[] = "SECTION = :section";
            $params[':section'] = $input['section'];
        }
        if (isset($input['guardian_name'])) {
            $set_clauses[] = "GUARDIAN_NAME = :guardian_name";
            $params[':guardian_name'] = $input['guardian_name'];
        }
        if (isset($input['guardian_phone'])) {
            $set_clauses[] = "GUARDIAN_PHONE = :guardian_phone";
            $params[':guardian_phone'] = $input['guardian_phone'];
        }

        if (!empty($set_clauses)) {
            $sql = "UPDATE STUDENTS SET " . implode(', ', $set_clauses) . " WHERE STUDENT_ID = :student_id";
            executeQuery($sql, $params);
        }

        if (isset($input['full_name']) || isset($input['phone'])) {
            $user_set = [];
            $user_params = [];

            if (isset($input['full_name'])) {
                $user_set[] = "FULL_NAME = :full_name";
                $user_params[':full_name'] = $input['full_name'];
            }
            if (isset($input['phone'])) {
                $user_set[] = "PHONE = :phone";
                $user_params[':phone'] = $input['phone'];
            }

            if (!empty($user_set)) {
                $user_sql = "UPDATE USERS SET " . implode(', ', $user_set) .
                            " WHERE USER_ID = (SELECT USER_ID FROM STUDENTS WHERE STUDENT_ID = :student_id)";
                $user_params[':student_id'] = $student_id;
                executeQuery($user_sql, $user_params);
            }
        }

        successResponse(null, 'Student updated successfully');

    } catch (Exception $e) {
        errorResponse('Failed to update student: ' . $e->getMessage(), 500);
    }
}

function handleDeleteStudent() {
    requireAdmin();

    $student_id = $_GET['id'] ?? null;

    if (!$student_id) {
        notFoundResponse('Student ID required');
    }

    try {
        $sql = "UPDATE STUDENTS SET IS_ACTIVE = 0 WHERE STUDENT_ID = :student_id";
        executeQuery($sql, [':student_id' => $student_id]);

        successResponse(null, 'Student deactivated successfully');

    } catch (Exception $e) {
        errorResponse('Failed to delete student: ' . $e->getMessage(), 500);
    }
}

function handleBulkUpload() {
    requireAdmin();

    if (!isset($_FILES['csv_file'])) {
        errorResponse('No CSV file uploaded', 400);
    }

    $file = $_FILES['csv_file'];

    if ($file['error'] !== UPLOAD_ERR_OK) {
        errorResponse('File upload error', 400);
    }

    $handle = fopen($file['tmp_name'], 'r');

    if (!$handle) {
        errorResponse('Could not read CSV file', 400);
    }

    $header = fgetcsv($handle);
    $required_cols = ['full_name', 'email', 'phone', 'branch', 'semester', 'batch_year'];

    foreach ($required_cols as $col) {
        if (!in_array($col, $header)) {
            fclose($handle);
            errorResponse("Missing required column: $col", 400);
        }
    }

    $created = 0;
    $errors = [];
    $row_num = 1;

    try {
        while (($data = fgetcsv($handle)) !== false) {
            $row_num++;
            $row = array_combine($header, $data);

            try {
                $check_sql = "SELECT USER_ID FROM USERS WHERE EMAIL = :email";
                $stmt = executeQuery($check_sql, [':email' => $row['email']]);
                if (fetchOne($stmt)) {
                    $errors[] = "Row $row_num: Email already exists";
                    continue;
                }

                $password_hash = password_hash($row['password'] ?? 'changeme123', PASS_HASH_ALGO, ['cost' => PASS_HASH_COST]);

                $user_sql = "INSERT INTO USERS (FULL_NAME, EMAIL, PHONE, PASSWORD_HASH, ROLE, IS_ACTIVE)
                             VALUES (:full_name, :email, :phone, :password_hash, 'STUDENT', 1)";

                executeQuery($user_sql, [
                    ':full_name' => $row['full_name'],
                    ':email' => $row['email'],
                    ':phone' => $row['phone'],
                    ':password_hash' => $password_hash
                ]);

                $user_id = getLastInsertId();

                $enrollment_no = generateEnrollmentNo($row['batch_year']);

                $student_sql = "INSERT INTO STUDENTS (USER_ID, ENROLLMENT_NO, BRANCH, SEMESTER, SECTION, BATCH_YEAR, GUARDIAN_NAME, GUARDIAN_PHONE, IS_ACTIVE)
                                VALUES (:user_id, :enroll_no, :branch, :semester, :section, :batch_year, :guardian_name, :guardian_phone, 1)";

                executeQuery($student_sql, [
                    ':user_id' => $user_id,
                    ':enroll_no' => $enrollment_no,
                    ':branch' => $row['branch'],
                    ':semester' => (int)$row['semester'],
                    ':section' => $row['section'] ?? 'A',
                    ':batch_year' => (int)$row['batch_year'],
                    ':guardian_name' => $row['guardian_name'] ?? null,
                    ':guardian_phone' => $row['guardian_phone'] ?? null
                ]);

                $created++;

            } catch (Exception $e) {
                $errors[] = "Row $row_num: " . $e->getMessage();
            }
        }

        fclose($handle);

        successResponse([
            'created' => $created,
            'errors' => $errors
        ], 'Bulk upload completed');

    } catch (Exception $e) {
        fclose($handle);
        errorResponse('Bulk upload failed: ' . $e->getMessage(), 500);
    }
}

function generateEnrollmentNo($year) {
    $sql = "SELECT COUNT(*) as cnt FROM STUDENTS WHERE ENROLLMENT_NO LIKE :pattern";
    $stmt = executeQuery($sql, [':pattern' => "{$year}-CSE-%"]);
    $row = fetchOne($stmt);
    $next_num = ((int)($row['cnt'] ?? $row['CNT'] ?? 0)) + 1;
    return sprintf('%s-CSE-%04d', $year, $next_num);
}
