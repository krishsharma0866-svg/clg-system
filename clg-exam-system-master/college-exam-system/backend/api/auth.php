<?php
/**
 * Authentication API
 * Handles login, register, logout for all roles
 */

require_once __DIR__ . '/../config/db_connect.php';
require_once __DIR__ . '/../config/constants.php';
require_once __DIR__ . '/../middleware/cors.php';
require_once __DIR__ . '/../middleware/jwt_verify.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'POST') {
    $action = $_GET['action'] ?? 'login';
    
    switch ($action) {
        case 'login':
            handleLogin();
            break;
        case 'register':
            handleRegister();
            break;
        case 'logout':
            handleLogout();
            break;
        case 'me':
            handleMe();
            break;
        case 'refresh':
            handleRefresh();
            break;
        default:
            notFoundResponse('Invalid action');
    }
} else {
    errorResponse('Method not allowed');
}

function handleLogin() {
    $input = json_decode(file_get_contents('php://input'), true);
    
    $errors = validateRequired($input, ['email', 'password', 'role']);
    if (!empty($errors)) {
        errorResponse('Validation failed: ' . implode(', ', $errors), 400);
    }
    
    $email = sanitizeInput($input['email']);
    $password = $input['password'];
    $role = sanitizeInput($input['role']);
    
    $sql = "SELECT u.*, 
            CASE 
                WHEN u.ROLE = 'STUDENT' THEN s.STUDENT_ID
                WHEN u.ROLE = 'FACULTY' THEN f.FACULTY_ID
                ELSE u.USER_ID
            END as role_id
            FROM USERS u
            LEFT JOIN STUDENTS s ON u.USER_ID = s.USER_ID
            LEFT JOIN FACULTY f ON u.USER_ID = f.USER_ID
            WHERE u.EMAIL = :email AND u.ROLE = :role AND u.IS_ACTIVE = 1";
    
    try {
        $stmt = executeQuery($sql, [
            ':email' => $email,
            ':role' => $role
        ]);
        
        $user = fetchOne($stmt);
        
        if (!$user || !password_verify($password, $user['PASSWORD_HASH'])) {
            errorResponse('Invalid email, password, or role', 401);
        }
        
        $token_payload = [
            'user_id' => (int)$user['USER_ID'],
            'role_id' => (int)($user['role_id'] ?? $user['USER_ID']),
            'role' => $user['ROLE'],
            'email' => $user['EMAIL'],
            'full_name' => $user['FULL_NAME'],
            'iat' => time(),
            'exp' => time() + JWT_EXPIRY
        ];
        
        $token = generateJWT($token_payload);
        
        $ip_address = $_SERVER['REMOTE_ADDR'] ?? '127.0.0.1';
        $device_info = $_SERVER['HTTP_USER_AGENT'] ?? 'Unknown';
        
        $session_sql = "INSERT INTO SESSIONS (USER_ID, TOKEN_HASH, IP_ADDRESS, DEVICE_INFO, EXPIRES_AT)
                        VALUES (:user_id, :token_hash, :ip, :device, datetime(:expiry, 'unixepoch'))";
        
        $expiryTime = time() + JWT_EXPIRY;
        executeQuery($session_sql, [
            ':user_id' => $user['USER_ID'],
            ':token_hash' => hash('sha256', $token),
            ':ip' => $ip_address,
            ':device' => substr($device_info, 0, 255),
            ':expiry' => $expiryTime
        ]);
        
        $response_data = [
            'token' => $token,
            'user' => [
                'user_id' => (int)$user['USER_ID'],
                'role_id' => (int)($user['role_id'] ?? $user['USER_ID']),
                'role' => $user['ROLE'],
                'email' => $user['EMAIL'],
                'full_name' => $user['FULL_NAME'],
                'phone' => $user['PHONE']
            ],
            'expires_in' => JWT_EXPIRY
        ];
        
        if ($user['ROLE'] === ROLE_STUDENT) {
            $student_sql = "SELECT ENROLLMENT_NO, BRANCH, SEMESTER FROM STUDENTS WHERE USER_ID = :user_id";
            $student_stmt = executeQuery($student_sql, [':user_id' => $user['USER_ID']]);
            $student = fetchOne($student_stmt);
            if ($student) {
                $response_data['user']['enrollment_no'] = $student['ENROLLMENT_NO'];
                $response_data['user']['branch'] = $student['BRANCH'];
                $response_data['user']['semester'] = (int)$student['SEMESTER'];
            }
        }
        
        successResponse($response_data, 'Login successful');
        
    } catch (Exception $e) {
        errorResponse('Login failed: ' . $e->getMessage(), 500);
    }
}

function handleRegister() {
    $input = json_decode(file_get_contents('php://input'), true);
    
    $required = ['full_name', 'email', 'password', 'phone', 'role'];
    $errors = validateRequired($input, $required);
    
    if (!empty($errors)) {
        errorResponse('Validation failed: ' . implode(', ', $errors), 400);
    }
    
    $full_name = sanitizeInput($input['full_name']);
    $email = sanitizeInput($input['email']);
    $phone = sanitizeInput($input['phone']);
    $password = $input['password'];
    $role = sanitizeInput($input['role']);
    
    $valid_roles = [ROLE_STUDENT, ROLE_FACULTY, ROLE_EXAMINER, ROLE_ADMIN, ROLE_HOD];
    if (!in_array($role, $valid_roles)) {
        errorResponse('Invalid role specified', 400);
    }
    
    if (strlen($password) < 8) {
        errorResponse('Password must be at least 8 characters', 400);
    }
    
    try {
        $check_sql = "SELECT USER_ID FROM USERS WHERE EMAIL = :email";
        $check_stmt = executeQuery($check_sql, [':email' => $email]);
        if (fetchOne($check_stmt)) {
            errorResponse('Email already registered', 409);
        }
        
        $password_hash = password_hash($password, PASS_HASH_ALGO, ['cost' => PASS_HASH_COST]);
        
        $insert_sql = "INSERT INTO USERS (FULL_NAME, EMAIL, PHONE, PASSWORD_HASH, ROLE, IS_ACTIVE, CREATED_AT)
                       VALUES (:full_name, :email, :phone, :password_hash, :role, 1, datetime('now'))";
        
        executeQuery($insert_sql, [
            ':full_name' => $full_name,
            ':email' => $email,
            ':phone' => $phone,
            ':password_hash' => $password_hash,
            ':role' => $role
        ]);
        
        $user_id = getLastInsertId();
        
        if ($role === ROLE_STUDENT) {
            $enrollment_no = $input['enrollment_no'] ?? generateEnrollmentNo($input['batch_year'] ?? date('Y'));
            
            $student_sql = "INSERT INTO STUDENTS (USER_ID, ENROLLMENT_NO, BRANCH, SEMESTER, SECTION, BATCH_YEAR, IS_ACTIVE)
                            VALUES (:user_id, :enroll_no, :branch, :semester, :section, :batch_year, 1)";
            
            executeQuery($student_sql, [
                ':user_id' => $user_id,
                ':enroll_no' => $enrollment_no,
                ':branch' => $input['branch'] ?? 'CSE',
                ':semester' => $input['semester'] ?? 1,
                ':section' => $input['section'] ?? 'A',
                ':batch_year' => $input['batch_year'] ?? date('Y')
            ]);
        } elseif ($role === ROLE_FACULTY || $role === ROLE_HOD || $role === ROLE_EXAMINER) {
            $faculty_sql = "INSERT INTO FACULTY (USER_ID, DESIGNATION, DEPARTMENT, QUALIFICATION, IS_ACTIVE)
                            VALUES (:user_id, :designation, :department, :qualification, 1)";
            
            executeQuery($faculty_sql, [
                ':user_id' => $user_id,
                ':designation' => $input['designation'] ?? 'Assistant Professor',
                ':department' => $input['department'] ?? 'Computer Science',
                ':qualification' => $input['qualification'] ?? 'Ph.D'
            ]);
            
            if ($role === ROLE_HOD) {
                $dept_sql = "UPDATE DEPARTMENTS SET HOD_FACULTY_ID = (SELECT FACULTY_ID FROM FACULTY WHERE USER_ID = :user_id) 
                             WHERE DEPT_NAME = :department";
                executeQuery($dept_sql, [
                    ':user_id' => $user_id,
                    ':department' => $input['department'] ?? 'Computer Science'
                ]);
            }
        }
        
        successResponse([
            'user_id' => $user_id,
            'message' => 'Registration successful'
        ], 'User registered successfully', 201);
        
    } catch (Exception $e) {
        errorResponse('Registration failed: ' . $e->getMessage(), 500);
    }
}

function handleLogout() {
    try {
        $token = getBearerToken();
        
        if ($token) {
            $sql = "DELETE FROM SESSIONS WHERE TOKEN_HASH = :token_hash";
            executeQuery($sql, [':token_hash' => hash('sha256', $token)]);
        }
        
        successResponse(null, 'Logout successful');
        
    } catch (Exception $e) {
        errorResponse('Logout failed: ' . $e->getMessage(), 500);
    }
}

function handleMe() {
    try {
        $user = jwtVerify();
        
        $sql = "SELECT u.USER_ID, u.FULL_NAME, u.EMAIL, u.PHONE, u.ROLE, u.IS_ACTIVE, u.LAST_LOGIN
                FROM USERS u WHERE u.USER_ID = :user_id";
        
        $stmt = executeQuery($sql, [':user_id' => $user['user_id']]);
        $user_data = fetchOne($stmt);
        
        if (!$user_data) {
            notFoundResponse('User not found');
        }
        
        $response = [
            'user_id' => (int)$user_data['USER_ID'],
            'full_name' => $user_data['FULL_NAME'],
            'email' => $user_data['EMAIL'],
            'phone' => $user_data['PHONE'],
            'role' => $user_data['ROLE'],
            'is_active' => (int)$user_data['IS_ACTIVE'],
            'last_login' => $user_data['LAST_LOGIN']
        ];
        
        if ($user_data['ROLE'] === ROLE_STUDENT) {
            $sql = "SELECT STUDENT_ID, ENROLLMENT_NO, BRANCH, SEMESTER, SECTION, CURRENT_CGPA, BACKLOG_COUNT
                    FROM STUDENTS WHERE USER_ID = :user_id";
            $stmt = executeQuery($sql, [':user_id' => $user['user_id']]);
            $student = fetchOne($stmt);
            if ($student) {
                $response['profile'] = [
                    'student_id' => (int)$student['STUDENT_ID'],
                    'enrollment_no' => $student['ENROLLMENT_NO'],
                    'branch' => $student['BRANCH'],
                    'semester' => (int)$student['SEMESTER'],
                    'section' => $student['SECTION'],
                    'current_cgpa' => (float)$student['CURRENT_CGPA'],
                    'backlog_count' => (int)$student['BACKLOG_COUNT']
                ];
            }
        } elseif ($user_data['ROLE'] === ROLE_FACULTY) {
            $sql = "SELECT FACULTY_ID, DESIGNATION, DEPARTMENT, EXPERIENCE_YEARS, QUALIFICATION
                    FROM FACULTY WHERE USER_ID = :user_id";
            $stmt = executeQuery($sql, [':user_id' => $user['user_id']]);
            $faculty = fetchOne($stmt);
            if ($faculty) {
                $response['profile'] = [
                    'faculty_id' => (int)$faculty['FACULTY_ID'],
                    'designation' => $faculty['DESIGNATION'],
                    'department' => $faculty['DEPARTMENT'],
                    'experience_years' => (int)$faculty['EXPERIENCE_YEARS'],
                    'qualification' => $faculty['QUALIFICATION']
                ];
            }
        }
        
        successResponse($response);
        
    } catch (Exception $e) {
        errorResponse('Failed to fetch user: ' . $e->getMessage(), 500);
    }
}

function handleRefresh() {
    try {
        $old_token = getBearerToken();
        
        if (!$old_token) {
            unauthorizedResponse('No token provided');
        }
        
        $payload = verifyJWT($old_token);
        
        if (!$payload) {
            unauthorizedResponse('Invalid token');
        }
        
        $new_payload = [
            'user_id' => $payload['user_id'],
            'role_id' => $payload['role_id'],
            'role' => $payload['role'],
            'email' => $payload['email'],
            'full_name' => $payload['full_name'],
            'iat' => time(),
            'exp' => time() + JWT_EXPIRY
        ];
        
        $new_token = generateJWT($new_payload);
        
        successResponse([
            'token' => $new_token,
            'expires_in' => JWT_EXPIRY
        ]);
        
    } catch (Exception $e) {
        errorResponse('Token refresh failed: ' . $e->getMessage(), 500);
    }
}

function generateEnrollmentNo($year) {
    $sql = "SELECT COUNT(*) as cnt FROM STUDENTS WHERE BATCH_YEAR = :year";
    $stmt = executeQuery($sql, [':year' => $year]);
    $row = $stmt->fetchArray(SQLITE3_ASSOC);
    $count = $row['cnt'] + 1;
    return sprintf('%s-CSE-%04d', $year, $count);
}
