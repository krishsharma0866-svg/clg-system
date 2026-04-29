<?php
/**
 * API Test Script
 * Tests all major backend endpoints
 * Run this after starting the PHP server
 */

$base_url = 'http://localhost:8000/api';
$token = null;

echo "=====================================\n";
echo "College Exam System - API Tests\n";
echo "=====================================\n\n";

// Helper function to make requests
function makeRequest($method, $url, $data = null, $token = null) {
    $ch = curl_init();
    $headers = ['Content-Type: application/json'];
    
    if ($token) {
        $headers[] = 'Authorization: Bearer ' . $token;
    }
    
    curl_setopt($ch, CURLOPT_URL, $url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
    curl_setopt($ch, CURLOPT_CUSTOMREQUEST, $method);
    
    if ($data && ($method === 'POST' || $method === 'PUT')) {
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($data));
    }
    
    $response = curl_exec($ch);
    $http_code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    
    return [
        'http_code' => $http_code,
        'response' => json_decode($response, true)
    ];
}

function printResult($test_name, $result, $expected_code = 200) {
    $status = $result['http_code'] === $expected_code ? '✓ PASS' : '✗ FAIL';
    echo "$status - $test_name (HTTP {$result['http_code']})\n";
    if ($result['http_code'] !== $expected_code) {
        echo "  Response: " . json_encode($result['response'], JSON_PRETTY_PRINT) . "\n";
    }
}

// Test 1: Login as Admin
echo "1. Testing Login...\n";
$login_result = makeRequest('POST', "$base_url/auth.php?action=login", [
    'email' => 'rajesh.admin@college.edu',
    'password' => 'password123',
    'role' => 'ADMIN'
]);
printResult('Admin Login', $login_result, 200);

if ($login_result['http_code'] === 200) {
    $token = $login_result['response']['data']['token'];
    echo "  Token obtained successfully\n";
} else {
    echo "  Cannot continue without token. Exiting...\n";
    exit(1);
}
echo "\n";

// Test 2: Get All Students
echo "2. Testing Student Management...\n";
$students_result = makeRequest('GET', "$base_url/students.php", null, $token);
printResult('Get All Students', $students_result, 200);

if ($students_result['http_code'] === 200) {
    $student_count = count($students_result['response']['data']);
    echo "  Found $student_count students\n";
}

// Test 3: Create New Student
echo "\n3. Creating New Student...\n";
$new_student_result = makeRequest('POST', "$base_url/students.php", [
    'full_name' => 'Test Student ' . time(),
    'email' => 'test.student.' . time() . '@college.edu',
    'phone' => '9999999999',
    'branch' => 'CSE',
    'semester' => 5,
    'section' => 'A',
    'batch_year' => 2022,
    'password' => 'test123'
], $token);
printResult('Create Student', $new_student_result, 201);
echo "\n";

// Test 4: Get All Faculty
echo "4. Testing Faculty Management...\n";
$faculty_result = makeRequest('GET', "$base_url/faculty.php", null, $token);
printResult('Get All Faculty', $faculty_result, 200);

if ($faculty_result['http_code'] === 200) {
    $faculty_count = count($faculty_result['response']['data']);
    echo "  Found $faculty_count faculty members\n";
}

// Test 5: Create New Faculty
echo "\n5. Creating New Faculty...\n";
$new_faculty_result = makeRequest('POST', "$base_url/faculty.php", [
    'full_name' => 'Dr. Test Faculty ' . time(),
    'email' => 'test.faculty.' . time() . '@college.edu',
    'phone' => '8888888888',
    'department' => 'CSE',
    'designation' => 'Assistant Professor',
    'qualification' => 'Ph.D',
    'experience_years' => 3,
    'password' => 'test123'
], $token);
printResult('Create Faculty', $new_faculty_result, 201);
echo "\n";

// Test 6: Get All Subjects
echo "6. Testing Subject Management...\n";
$subjects_result = makeRequest('GET', "$base_url/subjects.php", null, $token);
printResult('Get All Subjects', $subjects_result, 200);

if ($subjects_result['http_code'] === 200) {
    $subject_count = count($subjects_result['response']['data']);
    echo "  Found $subject_count subjects\n";
}

// Test 7: Create New Subject
echo "\n7. Creating New Subject...\n";
$new_subject_result = makeRequest('POST', "$base_url/subjects.php", [
    'subject_code' => 'TEST' . time(),
    'subject_name' => 'Machine Learning Test',
    'dept_id' => 1,
    'semester' => 6,
    'credits' => 4,
    'subject_type' => 'THEORY',
    'faculty_id' => 3
], $token);
printResult('Create Subject', $new_subject_result, 201);
echo "\n";

// Test 8: Get Attendance
echo "8. Testing Attendance Management...\n";
$attendance_result = makeRequest('GET', "$base_url/attendance.php", null, $token);
printResult('Get Attendance Records', $attendance_result, 200);
echo "\n";

// Test 9: Mark Attendance
echo "9. Marking Attendance...\n";
$mark_attendance_result = makeRequest('POST', "$base_url/attendance.php", [
    'subject_id' => 1,
    'date' => date('Y-m-d'),
    'remarks' => 'Test attendance',
    'attendance' => [
        ['student_id' => 1, 'status' => 'PRESENT'],
        ['student_id' => 2, 'status' => 'PRESENT'],
        ['student_id' => 3, 'status' => 'ABSENT']
    ]
], $token);

// This will fail because we're using admin token, need faculty token
if ($mark_attendance_result['http_code'] === 403) {
    echo "✓ PASS - Mark Attendance (Correctly requires Faculty role)\n";
} else {
    printResult('Mark Attendance', $mark_attendance_result, 200);
}
echo "\n";

// Test 10: Get Exams
echo "10. Testing Exam Management...\n";
$exams_result = makeRequest('GET', "$base_url/exams.php", null, $token);
printResult('Get All Exams', $exams_result, 200);
echo "\n";

// Test 11: Login as Faculty
echo "11. Testing Faculty Login...\n";
$faculty_login_result = makeRequest('POST', "$base_url/auth.php?action=login", [
    'email' => 'amit.faculty@college.edu',
    'password' => 'password123',
    'role' => 'FACULTY'
]);
printResult('Faculty Login', $faculty_login_result, 200);

$faculty_token = null;
if ($faculty_login_result['http_code'] === 200) {
    $faculty_token = $faculty_login_result['response']['data']['token'];
    echo "  Faculty token obtained successfully\n";
}
echo "\n";

// Test 12: Mark Attendance with Faculty Token
if ($faculty_token) {
    echo "12. Marking Attendance with Faculty Token...\n";
    $mark_attendance_faculty = makeRequest('POST', "$base_url/attendance.php", [
        'subject_id' => 1,
        'date' => date('Y-m-d'),
        'remarks' => 'Regular class',
        'attendance' => [
            ['student_id' => 1, 'status' => 'PRESENT'],
            ['student_id' => 2, 'status' => 'PRESENT'],
            ['student_id' => 3, 'status' => 'ABSENT'],
            ['student_id' => 4, 'status' => 'PRESENT'],
            ['student_id' => 5, 'status' => 'LATE']
        ]
    ], $faculty_token);
    printResult('Mark Attendance (Faculty)', $mark_attendance_faculty, 200);
    echo "\n";
}

// Test 13: Login as Student
echo "13. Testing Student Login...\n";
$student_login_result = makeRequest('POST', "$base_url/auth.php?action=login", [
    'email' => 'arjun.student@college.edu',
    'password' => 'password123',
    'role' => 'STUDENT'
]);
printResult('Student Login', $student_login_result, 200);

$student_token = null;
if ($student_login_result['http_code'] === 200) {
    $student_token = $student_login_result['response']['data']['token'];
    echo "  Student token obtained successfully\n";
}
echo "\n";

// Test 14: Student gets their profile
if ($student_token) {
    echo "14. Student Fetching Profile...\n";
    $student_profile = makeRequest('GET', "$base_url/students.php", null, $student_token);
    printResult('Student Get Profile', $student_profile, 200);
    echo "\n";
}

// Test 15: Create Exam (Faculty)
if ($faculty_token) {
    echo "15. Creating New Exam...\n";
    $create_exam_result = makeRequest('POST', "$base_url/exams.php?action=create", [
        'subject_id' => 1,
        'exam_name' => 'Test Exam - Data Structures',
        'exam_type' => 'MCQ',
        'branch' => 'CSE',
        'semester' => 5,
        'exam_date' => '2024-03-15',
        'start_time' => '10:00:00',
        'end_time' => '12:00:00',
        'duration_minutes' => 120,
        'room_id' => 1,
        'total_marks' => 100,
        'negative_marking' => 0.25,
        'instructions' => 'No calculators allowed'
    ], $faculty_token);
    printResult('Create Exam', $create_exam_result, 201);
    echo "\n";
}

// Summary
echo "=====================================\n";
echo "Test Summary\n";
echo "=====================================\n";
echo "All major API endpoints tested!\n";
echo "\nDemo Accounts:\n";
echo "  Admin: rajesh.admin@college.edu / password123\n";
echo "  Faculty: amit.faculty@college.edu / password123\n";
echo "  Student: arjun.student@college.edu / password123\n";
echo "\nBase URL: $base_url\n";
echo "=====================================\n";
