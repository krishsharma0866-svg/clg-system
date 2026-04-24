<?php
/**
 * Faculty API
 * Faculty profile CRUD operations
 */

require_once __DIR__ . '/../config/db_connect.php';
require_once __DIR__ . '/../config/constants.php';
require_once __DIR__ . '/../middleware/cors.php';
require_once __DIR__ . '/../middleware/jwt_verify.php';
require_once __DIR__ . '/../middleware/role_check.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    handleGetFaculty();
} elseif ($method === 'POST') {
    handleCreateFaculty();
} elseif ($method === 'PUT') {
    handleUpdateFaculty();
} elseif ($method === 'DELETE') {
    handleDeleteFaculty();
} else {
    errorResponse('Method not allowed');
}

function handleGetFaculty() {
    $user = requireAnyRole();

    $faculty_id = $_GET['id'] ?? null;
    $department = $_GET['department'] ?? null;

    $sql = "SELECT f.FACULTY_ID, f.USER_ID, u.FULL_NAME, u.EMAIL, u.PHONE,
                   f.DESIGNATION, f.DEPARTMENT, f.EXPERIENCE_YEARS, f.QUALIFICATION, f.IS_ACTIVE
            FROM FACULTY f
            JOIN USERS u ON f.USER_ID = u.USER_ID
            WHERE 1=1";

    $params = [];

    if ($faculty_id) {
        $sql .= " AND f.FACULTY_ID = :faculty_id";
        $params[':faculty_id'] = $faculty_id;
    }

    if ($user['role'] === ROLE_FACULTY) {
        $sql .= " AND f.FACULTY_ID = :user_faculty_id";
        $params[':user_faculty_id'] = $user['role_id'];
    }

    if ($department) {
        $sql .= " AND f.DEPARTMENT = :department";
        $params[':department'] = $department;
    }

    $sql .= " ORDER BY u.FULL_NAME";

    try {
        $stmt = executeQuery($sql, $params);
        $faculty_list = fetchAll($stmt);

        $formatted = array_map(function($f) {
            return [
                'faculty_id' => (int)$f['FACULTY_ID'],
                'user_id' => (int)$f['USER_ID'],
                'full_name' => $f['FULL_NAME'],
                'email' => $f['EMAIL'],
                'phone' => $f['PHONE'],
                'designation' => $f['DESIGNATION'],
                'department' => $f['DEPARTMENT'],
                'experience_years' => (int)$f['EXPERIENCE_YEARS'],
                'qualification' => $f['QUALIFICATION'],
                'is_active' => (int)$f['IS_ACTIVE']
            ];
        }, $faculty_list);

        successResponse($formatted);

    } catch (Exception $e) {
        errorResponse('Failed to fetch faculty: ' . $e->getMessage(), 500);
    }
}

function handleCreateFaculty() {
    requireAdmin();

    $input = json_decode(file_get_contents('php://input'), true);

    $errors = validateRequired($input, ['full_name', 'email', 'phone', 'department', 'designation']);
    if (!empty($errors)) {
        errorResponse('Validation failed: ' . implode(', ', $errors), 400);
    }

    try {
        $check_sql = "SELECT USER_ID FROM USERS WHERE EMAIL = :email";
        $stmt = executeQuery($check_sql, [':email' => $input['email']]);
        if (fetchOne($stmt)) {
            errorResponse('Email already registered', 409);
        }

        $password_hash = password_hash($input['password'] ?? 'faculty123', PASS_HASH_ALGO, ['cost' => PASS_HASH_COST]);

        $user_sql = "INSERT INTO USERS (FULL_NAME, EMAIL, PHONE, PASSWORD_HASH, ROLE, IS_ACTIVE)
                     VALUES (:full_name, :email, :phone, :password_hash, 'FACULTY', 1)";

        executeQuery($user_sql, [
            ':full_name' => $input['full_name'],
            ':email' => $input['email'],
            ':phone' => $input['phone'],
            ':password_hash' => $password_hash
        ]);

        $user_id = getLastInsertId();

        $faculty_sql = "INSERT INTO FACULTY (USER_ID, DESIGNATION, DEPARTMENT, EXPERIENCE_YEARS, QUALIFICATION, IS_ACTIVE)
                        VALUES (:user_id, :designation, :department, :experience, :qualification, 1)";

        executeQuery($faculty_sql, [
            ':user_id' => $user_id,
            ':designation' => $input['designation'],
            ':department' => $input['department'],
            ':experience' => $input['experience_years'] ?? 0,
            ':qualification' => $input['qualification']
        ]);

        $faculty_id = getLastInsertId();

        successResponse([
            'faculty_id' => $faculty_id,
            'user_id' => $user_id
        ], 'Faculty created successfully', 201);

    } catch (Exception $e) {
        errorResponse('Failed to create faculty: ' . $e->getMessage(), 500);
    }
}

function handleUpdateFaculty() {
    requireFaculty();

    $input = json_decode(file_get_contents('php://input'), true);
    $faculty_id = $_GET['id'] ?? null;

    if (!$faculty_id) {
        notFoundResponse('Faculty ID required');
    }

    try {
        $set_clauses = [];
        $params = [':faculty_id' => $faculty_id];

        if (isset($input['designation'])) {
            $set_clauses[] = "DESIGNATION = :designation";
            $params[':designation'] = $input['designation'];
        }
        if (isset($input['experience_years'])) {
            $set_clauses[] = "EXPERIENCE_YEARS = :experience";
            $params[':experience'] = (int)$input['experience_years'];
        }
        if (isset($input['qualification'])) {
            $set_clauses[] = "QUALIFICATION = :qualification";
            $params[':qualification'] = $input['qualification'];
        }

        if (!empty($set_clauses)) {
            $sql = "UPDATE FACULTY SET " . implode(', ', $set_clauses) . " WHERE FACULTY_ID = :faculty_id";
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
                            " WHERE USER_ID = (SELECT USER_ID FROM FACULTY WHERE FACULTY_ID = :faculty_id)";
                $user_params[':faculty_id'] = $faculty_id;
                executeQuery($user_sql, $user_params);
            }
        }

        successResponse(null, 'Faculty updated successfully');

    } catch (Exception $e) {
        errorResponse('Failed to update faculty: ' . $e->getMessage(), 500);
    }
}

function handleDeleteFaculty() {
    requireAdmin();

    $faculty_id = $_GET['id'] ?? null;

    if (!$faculty_id) {
        notFoundResponse('Faculty ID required');
    }

    try {
        $sql = "UPDATE FACULTY SET IS_ACTIVE = 0 WHERE FACULTY_ID = :faculty_id";
        executeQuery($sql, [':faculty_id' => $faculty_id]);

        successResponse(null, 'Faculty deactivated successfully');

    } catch (Exception $e) {
        errorResponse('Failed to delete faculty: ' . $e->getMessage(), 500);
    }
}
