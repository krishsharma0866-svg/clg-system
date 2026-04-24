<?php
/**
 * Analytics API - Proxy to Python Flask AI Service
 */
require_once __DIR__ . '/../config/db_connect.php';
require_once __DIR__ . '/../config/constants.php';
require_once __DIR__ . '/../middleware/cors.php';
require_once __DIR__ . '/../middleware/jwt_verify.php';
require_once __DIR__ . '/../middleware/role_check.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'POST') {
    $action = $_GET['action'] ?? 'student';
    
    switch ($action) {
        case 'student':
            handleStudentAnalytics();
            break;
        case 'department':
            handleDepartmentAnalytics();
            break;
        case 'exam':
            handleExamAnalytics();
            break;
        default:
            notFoundResponse('Invalid action');
    }
} else {
    errorResponse('Method not allowed');
}

function handleStudentAnalytics() {
    requireAnyRole();
    
    $input = json_decode(file_get_contents('php://input'), true);
    
    $errors = validateRequired($input, ['student_id']);
    if (!empty($errors)) {
        errorResponse('Validation failed: ' . implode(', ', $errors), 400);
    }
    
    try {
        $sql = "SELECT s.STUDENT_ID, s.ENROLLMENT_NO, u.FULL_NAME, s.BRANCH, s.SEMESTER, s.CURRENT_CGPA, s.BACKLOG_COUNT
                FROM STUDENTS s
                JOIN USERS u ON s.USER_ID = u.USER_ID
                WHERE s.STUDENT_ID = :student_id";
        
        $stmt = executeQuery($sql, [':student_id' => $input['student_id']]);
        $student = fetchOne($stmt);
        
        if (!$student) {
            notFoundResponse('Student not found');
        }
        
        $results_sql = "SELECT r.RESULT_ID, r.MARKS_OBTAINED, r.TOTAL_MARKS, r.PERCENTAGE, r.GRADE_LETTER,
                               e.EXAM_ID, e.EXAM_DATE, sub.SUBJECT_CODE, sub.SUBJECT_NAME, sub.SEMESTER
                        FROM RESULTS r
                        JOIN EXAMS e ON r.EXAM_ID = e.EXAM_ID
                        JOIN SUBJECTS sub ON e.SUBJECT_ID = sub.SUBJECT_ID
                        WHERE r.STUDENT_ID = :student_id AND r.STATUS = 'PUBLISHED'
                        ORDER BY e.EXAM_DATE";
        
        $results_stmt = executeQuery($results_sql, [':student_id' => $input['student_id']]);
        $results = fetchAll($results_stmt);
        
        $flask_payload = [
            'student_id' => (int)$input['student_id'],
            'student_data' => [
                'enrollment_no' => $student['ENROLLMENT_NO'],
                'name' => $student['FULL_NAME'],
                'branch' => $student['BRANCH'],
                'semester' => (int)$student['SEMESTER'],
                'current_cgpa' => (float)$student['CURRENT_CGPA'],
                'backlog_count' => (int)$student['BACKLOG_COUNT']
            ],
            'results' => array_map(function($r) {
                return [
                    'exam_id' => (int)$r['EXAM_ID'],
                    'exam_date' => $r['EXAM_DATE'],
                    'subject_code' => $r['SUBJECT_CODE'],
                    'subject_name' => $r['SUBJECT_NAME'],
                    'semester' => (int)$r['SEMESTER'],
                    'marks_obtained' => (float)$r['MARKS_OBTAINED'],
                    'total_marks' => (int)$r['TOTAL_MARKS'],
                    'percentage' => (float)$r['PERCENTAGE'],
                    'grade' => $r['GRADE_LETTER']
                ];
            }, $results)
        ];
        
        $flask_response = callFlaskAI('/api/analytics/student', $flask_payload);
        
        successResponse($flask_response);
        
    } catch (Exception $e) {
        errorResponse('Failed to get student analytics: ' . $e->getMessage(), 500);
    }
}

function handleDepartmentAnalytics() {
    requireFaculty();
    
    $input = json_decode(file_get_contents('php://input'), true);
    
    $errors = validateRequired($input, ['dept_id', 'semester']);
    if (!empty($errors)) {
        errorResponse('Validation failed: ' . implode(', ', $errors), 400);
    }
    
    try {
        $stats_sql = "SELECT d.DEPT_NAME, 
                             COUNT(DISTINCT s.STUDENT_ID) as TOTAL_STUDENTS,
                             AVG(s.CURRENT_CGPA) as AVG_CGPA,
                             SUM(s.BACKLOG_COUNT) as TOTAL_BACKLOGS
                      FROM DEPARTMENTS d
                      LEFT JOIN SUBJECTS sub ON d.DEPT_ID = sub.DEPT_ID
                      LEFT JOIN EXAMS e ON sub.SUBJECT_ID = e.SUBJECT_ID
                      LEFT JOIN RESULTS r ON e.EXAM_ID = r.EXAM_ID
                      LEFT JOIN STUDENTS s ON r.STUDENT_ID = s.STUDENT_ID
                      WHERE d.DEPT_ID = :dept_id AND sub.SEMESTER = :semester
                      GROUP BY d.DEPT_NAME";
        
        $stmt = executeQuery($stats_sql, [
            ':dept_id' => $input['dept_id'],
            ':semester' => $input['semester']
        ]);
        $stats = fetchOne($stmt);
        
        $flask_payload = [
            'dept_id' => (int)$input['dept_id'],
            'semester' => (int)$input['semester'],
            'department_name' => $stats['DEPT_NAME'],
            'total_students' => (int)($stats['TOTAL_STUDENTS'] ?? 0),
            'average_cgpa' => (float)($stats['AVG_CGPA'] ?? 0),
            'total_backlogs' => (int)($stats['TOTAL_BACKLOGS'] ?? 0)
        ];
        
        $flask_response = callFlaskAI('/api/analytics/department', $flask_payload);
        
        successResponse($flask_response);
        
    } catch (Exception $e) {
        errorResponse('Failed to get department analytics: ' . $e->getMessage(), 500);
    }
}

function handleExamAnalytics() {
    requireFaculty();
    
    $input = json_decode(file_get_contents('php://input'), true);
    $exam_id = $input['exam_id'] ?? $_GET['exam_id'] ?? null;
    
    if (!$exam_id) {
        notFoundResponse('Exam ID required');
    }
    
    try {
        $analytics_sql = "SELECT ea.ANALYTICS_ID, ea.EXAM_ID, ea.QUESTION_ID,
                                 ea.CORRECT_COUNT, ea.WRONG_COUNT, ea.SKIP_COUNT,
                                 ea.AVG_TIME_SECONDS, ea.DIFFICULTY_INDEX,
                                 q.QUESTION_TEXT, q.DIFFICULTY
                          FROM EXAM_ANALYTICS ea
                          JOIN QUESTION_BANK q ON ea.QUESTION_ID = q.QUESTION_ID
                          WHERE ea.EXAM_ID = :exam_id
                          ORDER BY q.DIFFICULTY, ea.DIFFICULTY_INDEX DESC";
        
        $stmt = executeQuery($analytics_sql, [':exam_id' => $exam_id]);
        $analytics = fetchAll($stmt);
        
        $formatted = array_map(function($a) {
            return [
                'analytics_id' => (int)$a['ANALYTICS_ID'],
                'question_id' => (int)$a['QUESTION_ID'],
                'question_text' => substr($a['QUESTION_TEXT'], 0, 100) . '...',
                'difficulty' => $a['DIFFICULTY'],
                'correct_count' => (int)$a['CORRECT_COUNT'],
                'wrong_count' => (int)$a['WRONG_COUNT'],
                'skip_count' => (int)$a['SKIP_COUNT'],
                'avg_time_seconds' => (float)$a['AVG_TIME_SECONDS'],
                'difficulty_index' => (float)$a['DIFFICULTY_INDEX']
            ];
        }, $analytics);
        
        successResponse($formatted);
        
    } catch (Exception $e) {
        errorResponse('Failed to get exam analytics: ' . $e->getMessage(), 500);
    }
}

function callFlaskAI($endpoint, $payload) {
    $flask_url = 'http://localhost:5000' . $endpoint;
    
    $ch = curl_init($flask_url);
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($payload));
    curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/json']);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_TIMEOUT, 30);
    
    $response = curl_exec($ch);
    $http_code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    
    if ($http_code === 200 && $response) {
        return json_decode($response, true);
    }
    
    return [
        'status' => 'fallback',
        'message' => 'AI service unavailable, returning raw data',
        'data' => $payload
    ];
}
