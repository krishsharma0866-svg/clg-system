<?php
/**
 * Admin API - Admin-only operations
 * Full real-time dashboard with rich stats, charts, activity feed, and system health
 */
require_once __DIR__ . '/../config/db_connect.php';
require_once __DIR__ . '/../config/constants.php';
require_once __DIR__ . '/../middleware/cors.php';
require_once __DIR__ . '/../middleware/jwt_verify.php';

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

// ─────────────────────────────────────────────────────────────────────────────
// DASHBOARD — rich real-time data
// ─────────────────────────────────────────────────────────────────────────────
function handleGetDashboard() {
    requireAdmin();

    try {
        $conn = getDbConnection();

        // ── Core counts ───────────────────────────────────────────────────────
        $totalStudents   = (int)$conn->querySingle("SELECT COUNT(*) FROM STUDENTS WHERE IS_ACTIVE = 1");
        $totalFaculty    = (int)$conn->querySingle("SELECT COUNT(*) FROM FACULTY  WHERE IS_ACTIVE = 1");
        $totalExaminers  = (int)$conn->querySingle("SELECT COUNT(*) FROM USERS    WHERE ROLE = 'EXAMINER' AND IS_ACTIVE = 1");
        $totalHODs       = (int)$conn->querySingle("SELECT COUNT(*) FROM USERS    WHERE ROLE = 'HOD'      AND IS_ACTIVE = 1");
        $totalUsers      = (int)$conn->querySingle("SELECT COUNT(*) FROM USERS    WHERE IS_ACTIVE = 1");

        $scheduledExams  = (int)$conn->querySingle("SELECT COUNT(*) FROM EXAMS WHERE STATUS = 'SCHEDULED'");
        $ongoingExams    = (int)$conn->querySingle("SELECT COUNT(*) FROM EXAMS WHERE STATUS = 'ONGOING'");
        $completedExams  = (int)$conn->querySingle("SELECT COUNT(*) FROM EXAMS WHERE STATUS = 'COMPLETED'");
        $totalExams      = (int)$conn->querySingle("SELECT COUNT(*) FROM EXAMS");

        $draftResults    = (int)$conn->querySingle("SELECT COUNT(*) FROM RESULTS WHERE STATUS = 'DRAFT'");
        $publishedResults= (int)$conn->querySingle("SELECT COUNT(*) FROM RESULTS WHERE STATUS = 'PUBLISHED'");

        $pendingApprovals= (int)$conn->querySingle(
            "SELECT COUNT(*) FROM EXAMS WHERE STATUS = 'SCHEDULED' AND CREATED_BY IS NOT NULL"
        );

        $totalSubjects   = (int)$conn->querySingle("SELECT COUNT(*) FROM SUBJECTS");
        $totalRooms      = (int)$conn->querySingle("SELECT COUNT(*) FROM ROOMS WHERE IS_AVAILABLE = 1");
        $totalDepts      = (int)$conn->querySingle("SELECT COUNT(*) FROM DEPARTMENTS");
        $totalQuestions  = (int)$conn->querySingle("SELECT COUNT(*) FROM QUESTION_BANK");

        // Active sessions
        $activeSessions  = (int)$conn->querySingle(
            "SELECT COUNT(*) FROM SESSIONS WHERE EXPIRES_AT > datetime('now')"
        );

        // ── New users this week ───────────────────────────────────────────────
        $newUsersThisWeek = (int)$conn->querySingle(
            "SELECT COUNT(*) FROM USERS WHERE CREATED_AT >= datetime('now', '-7 days') AND IS_ACTIVE = 1"
        );

        // ── Avg CGPA ──────────────────────────────────────────────────────────
        $avgCgpa = round((float)$conn->querySingle(
            "SELECT COALESCE(AVG(CURRENT_CGPA), 0) FROM STUDENTS WHERE IS_ACTIVE = 1 AND CURRENT_CGPA > 0"
        ), 2);

        // ── Pass rate ─────────────────────────────────────────────────────────
        $totalResults = (int)$conn->querySingle("SELECT COUNT(*) FROM RESULTS WHERE STATUS = 'PUBLISHED'");
        $passResults  = (int)$conn->querySingle("SELECT COUNT(*) FROM RESULTS WHERE PASS_FAIL = 'PASS' AND STATUS = 'PUBLISHED'");
        $passRate     = $totalResults > 0 ? round(($passResults / $totalResults) * 100, 1) : 0;

        // ── Exam attempts today ───────────────────────────────────────────────
        $attemptsToday = (int)$conn->querySingle(
            "SELECT COUNT(*) FROM EXAM_ATTEMPTS WHERE DATE(START_TIME) = DATE('now')"
        );

        // ── Suspicious attempts ───────────────────────────────────────────────
        $suspiciousAttempts = (int)$conn->querySingle(
            "SELECT COUNT(*) FROM EXAM_ATTEMPTS WHERE STATUS = 'SUSPICIOUS'"
        );

        // ── Branch-wise student distribution ──────────────────────────────────
        $branchResult = $conn->query(
            "SELECT BRANCH, COUNT(*) as cnt FROM STUDENTS WHERE IS_ACTIVE = 1 GROUP BY BRANCH ORDER BY cnt DESC"
        );
        $branchDistribution = [];
        while ($row = $branchResult->fetchArray(SQLITE3_ASSOC)) {
            $branchDistribution[] = ['branch' => $row['BRANCH'], 'count' => (int)$row['cnt']];
        }

        // ── Semester-wise distribution ────────────────────────────────────────
        $semResult = $conn->query(
            "SELECT SEMESTER, COUNT(*) as cnt FROM STUDENTS WHERE IS_ACTIVE = 1 GROUP BY SEMESTER ORDER BY SEMESTER"
        );
        $semesterDistribution = [];
        while ($row = $semResult->fetchArray(SQLITE3_ASSOC)) {
            $semesterDistribution[] = ['semester' => (int)$row['SEMESTER'], 'count' => (int)$row['cnt']];
        }

        // ── Exam status breakdown ─────────────────────────────────────────────
        $examStatusBreakdown = [
            ['status' => 'Scheduled',  'count' => $scheduledExams,  'color' => '#3B82F6'],
            ['status' => 'Ongoing',    'count' => $ongoingExams,    'color' => '#10B981'],
            ['status' => 'Completed',  'count' => $completedExams,  'color' => '#6B7280'],
        ];

        // ── Role distribution ─────────────────────────────────────────────────
        $roleResult = $conn->query(
            "SELECT ROLE, COUNT(*) as cnt FROM USERS WHERE IS_ACTIVE = 1 GROUP BY ROLE ORDER BY cnt DESC"
        );
        $roleDistribution = [];
        while ($row = $roleResult->fetchArray(SQLITE3_ASSOC)) {
            $roleDistribution[] = ['role' => $row['ROLE'], 'count' => (int)$row['cnt']];
        }

        // ── Recent 5 exams ────────────────────────────────────────────────────
        $recentExamsResult = $conn->query(
            "SELECT e.EXAM_ID, e.EXAM_NAME, s.SUBJECT_NAME, s.SUBJECT_CODE,
                    e.EXAM_DATE, e.START_TIME, e.END_TIME, e.STATUS,
                    e.BRANCH, e.SEMESTER, e.TOTAL_MARKS, e.DURATION_MINUTES,
                    u.FULL_NAME as created_by_name
             FROM EXAMS e
             JOIN SUBJECTS s ON e.SUBJECT_ID = s.SUBJECT_ID
             LEFT JOIN FACULTY f ON e.CREATED_BY = f.FACULTY_ID
             LEFT JOIN USERS u ON f.USER_ID = u.USER_ID
             ORDER BY e.CREATED_AT DESC
             LIMIT 8"
        );
        $recentExams = [];
        while ($row = $recentExamsResult->fetchArray(SQLITE3_ASSOC)) {
            $recentExams[] = [
                'exam_id'        => (int)$row['EXAM_ID'],
                'exam_name'      => $row['EXAM_NAME'],
                'subject_name'   => $row['SUBJECT_NAME'],
                'subject_code'   => $row['SUBJECT_CODE'],
                'exam_date'      => $row['EXAM_DATE'],
                'start_time'     => $row['START_TIME'],
                'end_time'       => $row['END_TIME'],
                'status'         => $row['STATUS'],
                'branch'         => $row['BRANCH'],
                'semester'       => (int)$row['SEMESTER'],
                'total_marks'    => (int)$row['TOTAL_MARKS'],
                'duration_minutes'=> (int)$row['DURATION_MINUTES'],
                'created_by'     => $row['created_by_name'] ?? 'System',
            ];
        }

        // ── Top 5 students by CGPA ────────────────────────────────────────────
        $topStudentsResult = $conn->query(
            "SELECT s.ENROLLMENT_NO, u.FULL_NAME, s.CURRENT_CGPA,
                    s.BRANCH, s.SEMESTER, s.BACKLOG_COUNT
             FROM STUDENTS s
             JOIN USERS u ON s.USER_ID = u.USER_ID
             WHERE s.IS_ACTIVE = 1 AND s.CURRENT_CGPA > 0
             ORDER BY s.CURRENT_CGPA DESC
             LIMIT 5"
        );
        $topStudents = [];
        while ($row = $topStudentsResult->fetchArray(SQLITE3_ASSOC)) {
            $topStudents[] = [
                'enrollment_no' => $row['ENROLLMENT_NO'],
                'name'          => $row['FULL_NAME'],
                'cgpa'          => round((float)$row['CURRENT_CGPA'], 2),
                'branch'        => $row['BRANCH'],
                'semester'      => (int)$row['SEMESTER'],
                'backlog_count' => (int)$row['BACKLOG_COUNT'],
            ];
        }

        // ── Recent registrations ──────────────────────────────────────────────
        $recentUsersResult = $conn->query(
            "SELECT USER_ID, FULL_NAME, EMAIL, ROLE, CREATED_AT
             FROM USERS
             WHERE IS_ACTIVE = 1
             ORDER BY CREATED_AT DESC
             LIMIT 6"
        );
        $recentUsers = [];
        while ($row = $recentUsersResult->fetchArray(SQLITE3_ASSOC)) {
            $recentUsers[] = [
                'user_id'    => (int)$row['USER_ID'],
                'full_name'  => $row['FULL_NAME'],
                'email'      => $row['EMAIL'],
                'role'       => $row['ROLE'],
                'created_at' => $row['CREATED_AT'],
            ];
        }

        // ── Recent results ────────────────────────────────────────────────────
        $recentResultsResult = $conn->query(
            "SELECT r.RESULT_ID, u.FULL_NAME as student_name, s2.ENROLLMENT_NO,
                    e.EXAM_NAME, r.MARKS_OBTAINED, r.TOTAL_MARKS,
                    r.GRADE_LETTER, r.PASS_FAIL, r.STATUS, r.GRADED_AT
             FROM RESULTS r
             JOIN STUDENTS s2 ON r.STUDENT_ID = s2.STUDENT_ID
             JOIN USERS u ON s2.USER_ID = u.USER_ID
             JOIN EXAMS e ON r.EXAM_ID = e.EXAM_ID
             ORDER BY r.GRADED_AT DESC
             LIMIT 6"
        );
        $recentResults = [];
        while ($row = $recentResultsResult->fetchArray(SQLITE3_ASSOC)) {
            $recentResults[] = [
                'result_id'      => (int)$row['RESULT_ID'],
                'student_name'   => $row['student_name'],
                'enrollment_no'  => $row['ENROLLMENT_NO'],
                'exam_name'      => $row['EXAM_NAME'],
                'marks_obtained' => (float)$row['MARKS_OBTAINED'],
                'total_marks'    => (float)$row['TOTAL_MARKS'],
                'grade_letter'   => $row['GRADE_LETTER'],
                'pass_fail'      => $row['PASS_FAIL'],
                'status'         => $row['STATUS'],
                'graded_at'      => $row['GRADED_AT'],
            ];
        }

        // ── Recent active exam attempts ───────────────────────────────────────
        $liveAttemptsResult = $conn->query(
            "SELECT ea.ATTEMPT_ID, u.FULL_NAME as student_name,
                    e.EXAM_NAME, ea.START_TIME, ea.STATUS, ea.TAB_SWITCH_COUNT
             FROM EXAM_ATTEMPTS ea
             JOIN STUDENTS s ON ea.STUDENT_ID = s.STUDENT_ID
             JOIN USERS u ON s.USER_ID = u.USER_ID
             JOIN EXAMS e ON ea.EXAM_ID = e.EXAM_ID
             WHERE ea.STATUS IN ('ONGOING', 'SUSPICIOUS')
             ORDER BY ea.START_TIME DESC
             LIMIT 5"
        );
        $liveAttempts = [];
        while ($row = $liveAttemptsResult->fetchArray(SQLITE3_ASSOC)) {
            $liveAttempts[] = [
                'attempt_id'       => (int)$row['ATTEMPT_ID'],
                'student_name'     => $row['student_name'],
                'exam_name'        => $row['EXAM_NAME'],
                'start_time'       => $row['START_TIME'],
                'status'           => $row['STATUS'],
                'tab_switch_count' => (int)$row['TAB_SWITCH_COUNT'],
            ];
        }

        // ── Notifications count ───────────────────────────────────────────────
        $unreadNotifications = (int)$conn->querySingle(
            "SELECT COUNT(*) FROM NOTIFICATIONS WHERE IS_READ = 0"
        );

        // ── DB file size ──────────────────────────────────────────────────────
        $dbPath   = DB_PATH;
        $dbSizeBytes = file_exists($dbPath) ? filesize($dbPath) : 0;
        $dbSizeHuman = formatBytes($dbSizeBytes);

        // ── Compose response ──────────────────────────────────────────────────
        successResponse([
            'generated_at' => date('Y-m-d H:i:s'),

            // Core counts shown as cards
            'stats' => [
                'students'          => $totalStudents,
                'faculty'           => $totalFaculty,
                'examiners'         => $totalExaminers,
                'hods'              => $totalHODs,
                'total_users'       => $totalUsers,
                'upcoming_exams'    => $scheduledExams,
                'ongoing_exams'     => $ongoingExams,
                'completed_exams'   => $completedExams,
                'total_exams'       => $totalExams,
                'pending_results'   => $draftResults,
                'published_results' => $publishedResults,
                'pending_approvals' => $pendingApprovals,
                'total_subjects'    => $totalSubjects,
                'available_rooms'   => $totalRooms,
                'total_departments' => $totalDepts,
                'total_questions'   => $totalQuestions,
                'active_sessions'   => $activeSessions,
                'new_users_7d'      => $newUsersThisWeek,
                'avg_cgpa'          => $avgCgpa,
                'pass_rate'         => $passRate,
                'attempts_today'    => $attemptsToday,
                'suspicious_attempts' => $suspiciousAttempts,
                'unread_notifications'=> $unreadNotifications,
            ],

            // Chart data
            'charts' => [
                'branch_distribution'   => $branchDistribution,
                'semester_distribution' => $semesterDistribution,
                'exam_status'           => $examStatusBreakdown,
                'role_distribution'     => $roleDistribution,
            ],

            // Table / list data
            'recent_exams'    => $recentExams,
            'top_students'    => $topStudents,
            'recent_users'    => $recentUsers,
            'recent_results'  => $recentResults,
            'live_attempts'   => $liveAttempts,

            // System info
            'system' => [
                'db_size_bytes' => $dbSizeBytes,
                'db_size_human' => $dbSizeHuman,
                'active_sessions' => $activeSessions,
                'php_version'   => PHP_VERSION,
                'server_time'   => date('Y-m-d H:i:s'),
            ],
        ]);

    } catch (Exception $e) {
        errorResponse('Failed to fetch dashboard: ' . $e->getMessage(), 500);
    }
}

// ─────────────────────────────────────────────────────────────────────────────
function handleGetStats() {
    requireAdmin();

    $branch   = $_GET['branch']   ?? null;
    $semester = $_GET['semester'] ?? null;

    try {
        $conditions = " WHERE s.IS_ACTIVE = 1";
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
                    COUNT(DISTINCT s.STUDENT_ID)                                              as total_students,
                    COALESCE(AVG(s.CURRENT_CGPA), 0)                                          as avg_cgpa,
                    COALESCE(SUM(s.BACKLOG_COUNT), 0)                                         as total_backlogs,
                    COUNT(DISTINCT CASE WHEN s.CURRENT_CGPA >= 8.0 THEN s.STUDENT_ID END)     as distinction_count,
                    COUNT(DISTINCT CASE WHEN s.CURRENT_CGPA < 5.0  THEN s.STUDENT_ID END)     as at_risk_count
                FROM STUDENTS s
                $conditions";

        $stmt = executeQuery($sql, $params);
        $row  = fetchOne($stmt);

        successResponse([
            'total_students'    => (int)($row['total_students']    ?? 0),
            'average_cgpa'      => round((float)($row['avg_cgpa']  ?? 0), 2),
            'total_backlogs'    => (int)($row['total_backlogs']    ?? 0),
            'distinction_count' => (int)($row['distinction_count'] ?? 0),
            'at_risk_count'     => (int)($row['at_risk_count']     ?? 0),
        ]);

    } catch (Exception $e) {
        errorResponse('Failed to fetch stats: ' . $e->getMessage(), 500);
    }
}

// ─────────────────────────────────────────────────────────────────────────────
function handleGetDepartments() {
    requireAnyRole();

    try {
        $stmt       = executeQuery("SELECT DEPT_ID, DEPT_NAME, HOD_FACULTY_ID, ESTABLISHED_YEAR FROM DEPARTMENTS ORDER BY DEPT_NAME");
        $departments = fetchAll($stmt);

        $formatted = array_map(function ($d) {
            return [
                'dept_id'        => (int)$d['DEPT_ID'],
                'dept_name'      => $d['DEPT_NAME'],
                'hod_faculty_id' => $d['HOD_FACULTY_ID'] ? (int)$d['HOD_FACULTY_ID'] : null,
                'established_year'=> (int)$d['ESTABLISHED_YEAR'],
            ];
        }, $departments);

        successResponse($formatted);

    } catch (Exception $e) {
        errorResponse('Failed to fetch departments: ' . $e->getMessage(), 500);
    }
}

// ─────────────────────────────────────────────────────────────────────────────
function handleCreateDepartment() {
    requireAdmin();

    $input  = json_decode(file_get_contents('php://input'), true);
    $errors = validateRequired($input, ['dept_name']);

    if (!empty($errors)) {
        errorResponse('Validation failed: ' . implode(', ', $errors), 400);
    }

    try {
        executeQuery(
            "INSERT INTO DEPARTMENTS (DEPT_NAME, ESTABLISHED_YEAR) VALUES (:dept_name, :year)",
            [':dept_name' => $input['dept_name'], ':year' => $input['established_year'] ?? date('Y')]
        );
        successResponse(['dept_id' => getLastInsertId()], 'Department created', 201);
    } catch (Exception $e) {
        errorResponse('Failed to create department: ' . $e->getMessage(), 500);
    }
}

// ─────────────────────────────────────────────────────────────────────────────
function handleGetRooms() {
    requireAnyRole();

    $availableOnly = isset($_GET['available_only']) && $_GET['available_only'] === 'true';

    $sql = "SELECT ROOM_ID, ROOM_NUMBER, BLOCK, CAPACITY, HAS_PROJECTOR, IS_LAB, IS_AVAILABLE FROM ROOMS WHERE 1=1";
    if ($availableOnly) $sql .= " AND IS_AVAILABLE = 1";
    $sql .= " ORDER BY BLOCK, ROOM_NUMBER";

    try {
        $stmt  = executeQuery($sql);
        $rooms = fetchAll($stmt);

        $formatted = array_map(function ($r) {
            return [
                'room_id'      => (int)$r['ROOM_ID'],
                'room_number'  => $r['ROOM_NUMBER'],
                'block'        => $r['BLOCK'],
                'capacity'     => (int)$r['CAPACITY'],
                'has_projector'=> (int)$r['HAS_PROJECTOR'] === 1,
                'is_lab'       => (int)$r['IS_LAB'] === 1,
                'is_available' => (int)$r['IS_AVAILABLE'] === 1,
            ];
        }, $rooms);

        successResponse($formatted);
    } catch (Exception $e) {
        errorResponse('Failed to fetch rooms: ' . $e->getMessage(), 500);
    }
}

// ─────────────────────────────────────────────────────────────────────────────
function handleCreateRoom() {
    requireAdmin();

    $input  = json_decode(file_get_contents('php://input'), true);
    $errors = validateRequired($input, ['room_number', 'capacity']);

    if (!empty($errors)) {
        errorResponse('Validation failed: ' . implode(', ', $errors), 400);
    }

    try {
        executeQuery(
            "INSERT INTO ROOMS (ROOM_NUMBER, BLOCK, CAPACITY, HAS_PROJECTOR, IS_LAB, IS_AVAILABLE)
             VALUES (:room_number, :block, :capacity, :projector, :is_lab, 1)",
            [
                ':room_number' => $input['room_number'],
                ':block'       => $input['block']         ?? 'Main',
                ':capacity'    => (int)$input['capacity'],
                ':projector'   => (int)($input['has_projector'] ?? 0),
                ':is_lab'      => (int)($input['is_lab']        ?? 0),
            ]
        );
        successResponse(['room_id' => getLastInsertId()], 'Room created', 201);
    } catch (Exception $e) {
        errorResponse('Failed to create room: ' . $e->getMessage(), 500);
    }
}

// ─────────────────────────────────────────────────────────────────────────────
function handleUpdateRoom() {
    requireAdmin();

    $input   = json_decode(file_get_contents('php://input'), true);
    $room_id = $_GET['id'] ?? null;

    if (!$room_id) { notFoundResponse('Room ID required'); return; }

    $set    = [];
    $params = [':room_id' => $room_id];

    if (isset($input['room_number']))  { $set[] = "ROOM_NUMBER = :room_number"; $params[':room_number'] = $input['room_number']; }
    if (isset($input['block']))        { $set[] = "BLOCK = :block";              $params[':block']       = $input['block']; }
    if (isset($input['capacity']))     { $set[] = "CAPACITY = :capacity";        $params[':capacity']    = (int)$input['capacity']; }
    if (isset($input['has_projector'])){ $set[] = "HAS_PROJECTOR = :proj";       $params[':proj']        = (int)$input['has_projector']; }
    if (isset($input['is_lab']))       { $set[] = "IS_LAB = :is_lab";            $params[':is_lab']      = (int)$input['is_lab']; }
    if (isset($input['is_available'])) { $set[] = "IS_AVAILABLE = :avail";       $params[':avail']       = (int)$input['is_available']; }

    if (empty($set)) { successResponse(null, 'Nothing to update'); return; }

    try {
        executeQuery("UPDATE ROOMS SET " . implode(', ', $set) . " WHERE ROOM_ID = :room_id", $params);
        successResponse(null, 'Room updated');
    } catch (Exception $e) {
        errorResponse('Failed to update room: ' . $e->getMessage(), 500);
    }
}

// ─────────────────────────────────────────────────────────────────────────────
function handleGetAuditLogs() {
    requireAdmin();

    $limit   = min(200, max(1, (int)($_GET['limit']   ?? 100)));
    $user_id = $_GET['user_id'] ?? null;

    $sql    = "SELECT al.LOG_ID, al.USER_ID, u.FULL_NAME, al.ACTION, al.TABLE_NAME,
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

        $formatted = array_map(function ($l) {
            return [
                'log_id'     => (int)$l['LOG_ID'],
                'user_id'    => $l['USER_ID'] ? (int)$l['USER_ID'] : null,
                'user_name'  => $l['FULL_NAME'],
                'action'     => $l['ACTION'],
                'table_name' => $l['TABLE_NAME'],
                'record_id'  => $l['RECORD_ID'] ? (int)$l['RECORD_ID'] : null,
                'ip_address' => $l['IP_ADDRESS'],
                'timestamp'  => $l['TIMESTAMP'],
            ];
        }, $logs);

        successResponse($formatted);
    } catch (Exception $e) {
        errorResponse('Failed to fetch audit logs: ' . $e->getMessage(), 500);
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────
function formatBytes(int $bytes): string {
    if ($bytes >= 1073741824) return round($bytes / 1073741824, 2) . ' GB';
    if ($bytes >= 1048576)    return round($bytes / 1048576,    2) . ' MB';
    if ($bytes >= 1024)       return round($bytes / 1024,       2) . ' KB';
    return $bytes . ' B';
}
