<?php
/**
 * Role-Based Access Control Middleware
 * Enforces role-based access to protected routes
 */

require_once __DIR__ . '/../config/constants.php';
require_once __DIR__ . '/jwt_verify.php';

function requireRole($allowed_roles) {
    if (!is_array($allowed_roles)) {
        $allowed_roles = [$allowed_roles];
    }
    
    $user = jwtVerify();
    
    if (!in_array($user['role'], $allowed_roles)) {
        forbiddenResponse('Access denied: Insufficient permissions');
    }
    
    return $user;
}

function requireAdmin() {
    return requireRole(ROLE_ADMIN);
}

function requireFaculty() {
    return requireRole([ROLE_FACULTY, ROLE_ADMIN, ROLE_HOD]);
}

function requireStudent() {
    return requireRole(ROLE_STUDENT);
}

function requireHod() {
    return requireRole(ROLE_HOD);
}

function requireExaminer() {
    return requireRole([ROLE_EXAMINER, ROLE_ADMIN]);
}

function requireAnyRole() {
    return requireRole([ROLE_STUDENT, ROLE_FACULTY, ROLE_EXAMINER, ROLE_ADMIN, ROLE_HOD]);
}

function checkOwnership($resource_user_id, $current_user) {
    if ($current_user['role'] === ROLE_ADMIN || $current_user['role'] === ROLE_HOD) {
        return true;
    }
    
    return $resource_user_id == $current_user['user_id'];
}
