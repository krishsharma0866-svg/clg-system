<?php
/**
 * Application Constants
 */

define('APP_NAME', 'College Examination System');
define('APP_VERSION', '1.0.0');
define('APP_URL', 'http://localhost:8000');

define('JWT_SECRET', 'your-super-secret-jwt-key-change-in-production-minimum-32-chars');
define('JWT_EXPIRY', 86400 * 7);
define('JWT_ALGO', 'HS256');

define('UPLOAD_PATH', __DIR__ . '/../uploads');
define('UPLOAD_MAX_SIZE', 10 * 1024 * 1024);

define('PASS_HASH_COST', 10);
define('PASS_HASH_ALGO', PASSWORD_BCRYPT);

define('NEGATIVE_MARKING', 0.25);

define('ROLE_STUDENT', 'STUDENT');
define('ROLE_FACULTY', 'FACULTY');
define('ROLE_EXAMINER', 'EXAMINER');
define('ROLE_ADMIN', 'ADMIN');
define('ROLE_HOD', 'HOD');

define('EXAM_STATUS_SCHEDULED', 'SCHEDULED');
define('EXAM_STATUS_ONGOING', 'ONGOING');
define('EXAM_STATUS_COMPLETED', 'COMPLETED');
define('EXAM_STATUS_CANCELLED', 'CANCELLED');

define('RESULT_STATUS_DRAFT', 'DRAFT');
define('RESULT_STATUS_PUBLISHED', 'PUBLISHED');

define('ATTEMPT_STATUS_ONGOING', 'ONGOING');
define('ATTEMPT_STATUS_SUBMITTED', 'SUBMITTED');
define('ATTEMPT_STATUS_SUSPICIOUS', 'SUSPICIOUS');
define('ATTEMPT_STATUS_CANCELLED', 'CANCELLED');

define('TAB_SWITCH_THRESHOLD', 3);
define('PLAGIARISM_THRESHOLD', 70);

function jsonResponse($status, $data = null, $message = '', $code = 200) {
    header('Content-Type: application/json');
    http_response_code($code);
    echo json_encode([
        'status' => $status,
        'data' => $data,
        'message' => $message,
        'code' => $code
    ]);
    exit;
}

function successResponse($data = null, $message = 'Success', $code = 200) {
    jsonResponse('success', $data, $message, $code);
}

function errorResponse($message = 'Error', $code = 400) {
    jsonResponse('error', null, $message, $code);
}

function unauthorizedResponse($message = 'Unauthorized') {
    jsonResponse('error', null, $message, 401);
}

function forbiddenResponse($message = 'Forbidden') {
    jsonResponse('error', null, $message, 403);
}

function notFoundResponse($message = 'Not Found') {
    jsonResponse('error', null, $message, 404);
}

function serverErrorResponse($message = 'Internal Server Error') {
    jsonResponse('error', null, $message, 500);
}

function getBearerToken() {
    $headers = getallheaders();
    $auth = $headers['Authorization'] ?? $headers['authorization'] ?? '';
    
    if (preg_match('/Bearer\s+(.+)/i', $auth, $matches)) {
        return $matches[1];
    }
    
    return null;
}

function generateJWT($payload) {
    $header = [
        'typ' => 'JWT',
        'alg' => JWT_ALGO
    ];
    
    $header_encoded = base64UrlEncode(json_encode($header));
    $payload_encoded = base64UrlEncode(json_encode($payload));
    
    $signature = hash_hmac('sha256', "$header_encoded.$payload_encoded", JWT_SECRET, true);
    $signature_encoded = base64UrlEncode($signature);
    
    return "$header_encoded.$payload_encoded.$signature_encoded";
}

function verifyJWT($token) {
    $parts = explode('.', $token);
    
    if (count($parts) !== 3) {
        return false;
    }
    
    list($header_encoded, $payload_encoded, $signature_encoded) = $parts;
    
    $expected_signature = base64UrlEncode(
        hash_hmac('sha256', "$header_encoded.$payload_encoded", JWT_SECRET, true)
    );
    
    if ($signature_encoded !== $expected_signature) {
        return false;
    }
    
    $payload = json_decode(base64UrlDecode($payload_encoded), true);
    
    if (isset($payload['exp']) && $payload['exp'] < time()) {
        return false;
    }
    
    return $payload;
}

function base64UrlEncode($data) {
    return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
}

function base64UrlDecode($data) {
    return base64_decode(strtr($data, '-_', '+/'));
}

function sanitizeInput($input) {
    if (is_array($input)) {
        return array_map('sanitizeInput', $input);
    }
    return htmlspecialchars(trim($input), ENT_QUOTES, 'UTF-8');
}

function validateRequired($data, $fields) {
    $errors = [];
    foreach ($fields as $field) {
        if (!isset($data[$field]) || (is_array($data[$field]) ? empty($data[$field]) : trim($data[$field]) === '')) {
            $errors[] = "$field is required";
        }
    }
    return $errors;
}

function formatDate($date, $format = 'Y-m-d H:i:s') {
    if ($date instanceof DateTime) {
        return $date->format($format);
    }
    return date($format, strtotime($date));
}
