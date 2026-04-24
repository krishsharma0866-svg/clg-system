<?php
/**
 * Admin API - Admin-only operations
 */
require_once __DIR__ . '/../config/db_connect.php';
require_once __DIR__ . '/../config/constants.php';
require_once __DIR__ . '/../middleware/cors.php';
require_once __DIR__ . '/../middleware/jwt_verify.php';
require_once __DIR__ . '/../middleware/role_check.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $action = $_GET['action'] ?? 'dashboard';

    switch ($action) {
        case 'dashboard':
            handleGetDashboard();
            break;
        case 'stats':
            handleGetStats();
            break;
        case 'departments':
            handleGetDepartments();
            break;
        case 'rooms':
            handleGetRooms();
            break;
        case 'audit-logs':
            handleGetAuditLogs();
            break;
        default:
            notFoundResponse('Invalid action');
    }
} elseif ($method === 'POST') {
    $action = $_GET['action'] ?? 'create';

    switch ($action) {
        case 'departments':
            handleCreateDepartment();
            break;
        case 'rooms':
            handleCreateRoom();
            break;
        default:
            notFoundResponse('Invalid action');
    }
} elseif ($method === 'PUT') {
    $action = $_GET['action'] ?? 'update';

    switch ($action) {
        case 'rooms':
            handleUpdateRoom();
            break;
        default:
            notFoundResponse('Invalid action');
    }
} else {
    errorResponse('Method not allowed');
}

function handleGetDashboard() {
    requireAdmin();

    try {
        $stats = [];

        $student_count_sql = "SELECT COUNT(*) as COUNT FROM STUDENTS WHERE IS_ACTIVE = 1";
        $stmt = executeQuery($student_count_sql);
        $stats['students'] = (int)fetchOne($stmt)['COUNT'];

        $faculty_count_sql = "SELECT COUNT(*) as COUNT FROM FACULTY WHERE IS_ACTIVE = 1";
        $stmt = executeQuery($faculty_count_sql);
        $stats['faculty'] = (int)fetchOne($stmt)['COUNT'];

        $exam_count_sql = "SELECT COUNT(*) as COUNT FROM EXAMS WHERE STATUS = 'SCHEDULED'";
        $stmt = executeQuery($exam_count_sql);
        $stats['upcoming_exams'] = (int)fetchOne($stmt)['COUNT'];

        $result_count_sql = "SELECT COUNT(*) as COUNT FROM RESULTS WHERE STATUS = 'DRAFT'";
        $stmt = executeQuery($result_count_sql);
        $stats['pending_results'] = (int)fetchOne($stmt)['COUNT'];

        $recent_exams_sql = "SELECT e.EXAM_ID, e.EXAM_NAME, s.SUBJECT_NAME, e.EXAM_DATE, e.STATUS
                             FROM EXAMS e
                             JOIN SUBJECTS s ON e.SUBJECT_ID = s.SUBJECT_ID
                             ORDER BY e.EXAM_DATE DESC
                             LIMIT 5";
        $stmt = executeQuery($recent_exams_sql);
        $recent_exams = fetchAll($stmt);

        $top_students_sql = "SELECT s.ENROLLMENT_NO, u.FULL_NAME, s.CURRENT_CGPA, s.BRANCH
                             FROM STUDENTS s
                             JOIN USERS u ON s.USER_ID = u.USER_ID
                             WHERE s.IS_ACTIVE = 1
                             ORDER BY s.CURRENT_CGPA DESC
                             LIMIT 5";
        $stmt = executeQuery($top_students_sql);
        $top_students = fetchAll($stmt);

        successResponse([
            'stats' => $stats,
            'recent_exams' => array_map(function($e) {
                return [
                    'exam_id' => (int)$e['EXAM_ID'],
                    'exam_name' => $e['EXAM_NAME'],
                    'subject_name' => $e['SUBJECT_NAME'],
                    'exam_date' => $e['EXAM_DATE'],
                    'status' => $e['STATUS']
                ];
            }, $recent_exams),
            'top_students' => array_map(function($s) {
                return [
                    'enrollment_no' => $s['ENROLLMENT_NO'],
                    'name' => $s['FULL_NAME'],
                    'cgpa' => (float)$s['CURRENT_CGPA'],
                    'branch' => $s['BRANCH']
                ];
            }, $top_students)
        ]);

    } catch (Exception $e) {
        errorResponse('Failed to fetch dashboard: ' . $e->getMessage(), 500);
    }
}

function handleGetStats() {
    requireAdmin();

    $branch = $_GET['branch'] ?? null;
    $semester = $_GET['semester'] ?? null;

    try {
        $conditions = " WHERE 1=1";
        $params = [];

        if ($branch) {
            $conditions .= " AND s.BRANCH = :branch";
            $params[':branch'] = $branch;
        }

        if ($semester) {
            $conditions .= " AND s.SEMESTER = :semester";
            $params[':semester'] = (int)$semester;
        }

        $sql = "SELECT
                    COUNT(DISTINCT s.STUDENT_ID) as total_students,
                    AVG(s.CURRENT_CGPA) as avg_cgpa,
                    SUM(s.BACKLOG_COUNT) as total_backlogs,
                    COUNT(DISTINCT CASE WHEN s.CURRENT_CGPA >= 8.0 THEN s.STUDENT_ID END) as distinction_count,
                    COUNT(DISTINCT CASE WHEN s.CURRENT_CGPA < 5.0 THEN s.STUDENT_ID END) as at_risk_count
                FROM STUDENTS s
                $conditions";

        $stmt = executeQuery($sql, $params);
        $stats = fetchOne($stmt);

        successResponse([
            'total_students' => (int)($stats['TOTAL_STUDENTS'] ?? 0),
            'average_cgpa' => round((float)($stats['AVG_CGPA'] ?? 0), 2),
            'total_backlogs' => (int)($stats['TOTAL_BACKLOGS'] ?? 0),
            'distinction_count' => (int)($stats['DISTINCTION_COUNT'] ?? 0),
            'at_risk_count' => (int)($stats['AT_RISK_COUNT'] ?? 0)
        ]);

    } catch (Exception $e) {
        errorResponse('Failed to fetch stats: ' . $e->getMessage(), 500);
    }
}

function handleGetDepartments() {
    requireAnyRole();

    try {
        $sql = "SELECT DEPT_ID, DEPT_NAME, HOD_FACULTY_ID, ESTABLISHED_YEAR FROM DEPARTMENTS ORDER BY DEPT_NAME";
        $stmt = executeQuery($sql);
        $departments = fetchAll($stmt);

        $formatted = array_map(function($d) {
            return [
                'dept_id' => (int)$d['DEPT_ID'],
                'dept_name' => $d['DEPT_NAME'],
                'hod_faculty_id' => $d['HOD_FACULTY_ID'] ? (int)$d['HOD_FACULTY_ID'] : null,
                'established_year' => (int)$d['ESTABLISHED_YEAR']
            ];
        }, $departments);

        successResponse($formatted);

    } catch (Exception $e) {
        errorResponse('Failed to fetch departments: ' . $e->getMessage(), 500);
    }
}

function handleCreateDepartment() {
    requireAdmin();

    $input = json_decode(file_get_contents('php://input'), true);

    $errors = validateRequired($input, ['dept_name']);
    if (!empty($errors)) {
        errorResponse('Validation failed: ' . implode(', ', $errors), 400);
    }

    try {
        $sql = "INSERT INTO DEPARTMENTS (DEPT_NAME, ESTABLISHED_YEAR)
                VALUES (:dept_name, :year)";

        executeQuery($sql, [
            ':dept_name' => $input['dept_name'],
            ':year' => $input['established_year'] ?? date('Y')
        ]);

        $dept_id = getLastInsertId();

        successResponse(['dept_id' => $dept_id], 'Department created successfully', 201);

    } catch (Exception $e) {
        errorResponse('Failed to create department: ' . $e->getMessage(), 500);
    }
}

function handleGetRooms() {
    requireAnyRole();

    $available_only = isset($_GET['available_only']) && $_GET['available_only'] === 'true';

    $sql = "SELECT ROOM_ID, ROOM_NUMBER, BLOCK, CAPACITY, HAS_PROJECTOR, IS_LAB, IS_AVAILABLE
            FROM ROOMS WHERE 1=1";

    if ($available_only) {
        $sql .= " AND IS_AVAILABLE = 1";
    }

    $sql .= " ORDER BY BLOCK, ROOM_NUMBER";

    try {
        $stmt = executeQuery($sql);
        $rooms = fetchAll($stmt);

        $formatted = array_map(function($r) {
            return [
                'room_id' => (int)$r['ROOM_ID'],
                'room_number' => $r['ROOM_NUMBER'],
                'block' => $r['BLOCK'],
                'capacity' => (int)$r['CAPACITY'],
                'has_projector' => (int)$r['HAS_PROJECTOR'] === 1,
                'is_lab' => (int)$r['IS_LAB'] === 1,
                'is_available' => (int)$r['IS_AVAILABLE'] === 1
            ];
        }, $rooms);

        successResponse($formatted);

    } catch (Exception $e) {
        errorResponse('Failed to fetch rooms: ' . $e->getMessage(), 500);
    }
}

function handleCreateRoom() {
    requireAdmin();

    $input = json_decode(file_get_contents('php://input'), true);

    $errors = validateRequired($input, ['room_number', 'capacity']);
    if (!empty($errors)) {
        errorResponse('Validation failed: ' . implode(', ', $errors), 400);
    }

    try {
        $sql = "INSERT INTO ROOMS (ROOM_NUMBER, BLOCK, CAPACITY, HAS_PROJECTOR, IS_LAB, IS_AVAILABLE)
                VALUES (:room_number, :block, :capacity, :projector, :is_lab, 1)";

        executeQuery($sql, [
            ':room_number' => $input['room_number'],
            ':block' => $input['block'] ?? 'Main',
            ':capacity' => (int)$input['capacity'],
            ':projector' => $input['has_projector'] ?? 0,
            ':is_lab' => $input['is_lab'] ?? 0
        ]);

        $room_id = getLastInsertId();

        successResponse(['room_id' => $room_id], 'Room created successfully', 201);

    } catch (Exception $e) {
        errorResponse('Failed to create room: ' . $e->getMessage(), 500);
    }
}

function handleUpdateRoom() {
    requireAdmin();

    $input = json_decode(file_get_contents('php://input'), true);
    $room_id = $_GET['id'] ?? null;

    if (!$room_id) {
        notFoundResponse('Room ID required');
    }

    try {
        $set_clauses = [];
        $params = [':room_id' => $room_id];

        if (isset($input['room_number'])) {
            $set_clauses[] = "ROOM_NUMBER = :room_number";
            $params[':room_number'] = $input['room_number'];
        }
        if (isset($input['block'])) {
            $set_clauses[] = "BLOCK = :block";
            $params[':block'] = $input['block'];
        }
        if (isset($input['capacity'])) {
            $set_clauses[] = "CAPACITY = :capacity";
            $params[':capacity'] = (int)$input['capacity'];
        }
        if (isset($input['has_projector'])) {
            $set_clauses[] = "HAS_PROJECTOR = :projector";
            $params[':projector'] = (int)$input['has_projector'];
        }
        if (isset($input['is_lab'])) {
            $set_clauses[] = "IS_LAB = :is_lab";
            $params[':is_lab'] = (int)$input['is_lab'];
        }
        if (isset($input['is_available'])) {
            $set_clauses[] = "IS_AVAILABLE = :available";
            $params[':available'] = (int)$input['is_available'];
        }

        if (empty($set_clauses)) {
            successResponse(null, 'No fields to update');
            return;
        }

        $sql = "UPDATE ROOMS SET " . implode(', ', $set_clauses) . " WHERE ROOM_ID = :room_id";

        executeQuery($sql, $params);

        successResponse(null, 'Room updated successfully');

    } catch (Exception $e) {
        errorResponse('Failed to update room: ' . $e->getMessage(), 500);
    }
}

function handleGetAuditLogs() {
    requireAdmin();

    $limit = (int)($_GET['limit'] ?? 100);
    $user_id = $_GET['user_id'] ?? null;

    $sql = "SELECT al.LOG_ID, al.USER_ID, u.FULL_NAME, al.ACTION, al.TABLE_NAME,
                   al.RECORD_ID, al.IP_ADDRESS, al.TIMESTAMP
            FROM AUDIT_LOGS al
            LEFT JOIN USERS u ON al.USER_ID = u.USER_ID
            WHERE 1=1";

    $params = [];

    if ($user_id) {
        $sql .= " AND al.USER_ID = :user_id";
        $params[':user_id'] = $user_id;
    }

    $sql .= " ORDER BY al.TIMESTAMP DESC LIMIT $limit";

    try {
        $stmt = executeQuery($sql, $params);
        $logs = fetchAll($stmt);

        $formatted = array_map(function($l) {
            return [
                'log_id' => (int)$l['LOG_ID'],
                'user_id' => $l['USER_ID'] ? (int)$l['USER_ID'] : null,
                'user_name' => $l['FULL_NAME'],
                'action' => $l['ACTION'],
                'table_name' => $l['TABLE_NAME'],
                'record_id' => $l['RECORD_ID'] ? (int)$l['RECORD_ID'] : null,
                'ip_address' => $l['IP_ADDRESS'],
                'timestamp' => $l['TIMESTAMP']
            ];
        }, $logs);

        successResponse($formatted);

    } catch (Exception $e) {
        errorResponse('Failed to fetch audit logs: ' . $e->getMessage(), 500);
    }
}
