<?php
/**
 * Test examiner exam creation
 */

// Set up request
$_SERVER['REQUEST_METHOD'] = 'POST';
$_SERVER['HTTP_ORIGIN'] = 'http://localhost:3000';
$_GET['action'] = 'create-by-examiner';

// Login first to get token
require_once __DIR__ . '/../backend/config/db_connect.php';
require_once __DIR__ . '/../backend/config/constants.php';

// Generate token for examiner
$token_payload = [
    'user_id' => 19,
    'role_id' => 19,
    'role' => 'EXAMINER',
    'email' => 'dr.examiner@college.edu',
    'full_name' => 'Dr. Sunita Rao',
    'iat' => time(),
    'exp' => time() + JWT_EXPIRY
];

$token = generateJWT($token_payload);
$_SERVER['HTTP_AUTHORIZATION'] = "Bearer $token";

// Now call the exam creation
$input = [
    'exam_name' => 'Test Exam by Examiner',
    'subject_id' => 1,
    'branch' => 'CSE',
    'semester' => 5,
    'section' => 'A',
    'exam_type' => 'MCQ',
    'exam_date' => '2026-06-15',
    'start_time' => '10:00',
    'end_time' => '11:30',
    'total_marks' => 50,
    'passing_marks' => 20,
    'duration_minutes' => 90,
    'negative_marking' => 0.25,
];

// Temporarily replace file_get_contents
file_put_contents('php://temp', json_encode($input));

try {
    require_once __DIR__ . '/../backend/middleware/cors.php';
    require_once __DIR__ . '/../backend/middleware/jwt_verify.php';
    require_once __DIR__ . '/../backend/middleware/role_check.php';
    
    $user = requireExaminer();
    echo "User authenticated: " . json_encode($user) . "\n";
    
    // Check conflicts
    require_once __DIR__ . '/../backend/api/exams.php';
    
} catch (Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
    echo "Trace: " . $e->getTraceAsString() . "\n";
}
