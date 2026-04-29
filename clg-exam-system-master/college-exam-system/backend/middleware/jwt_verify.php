<?php
/**
 * JWT Verification Middleware
 * Validates JWT token on every protected route
 */

require_once __DIR__ . '/../config/constants.php';

function jwtVerify() {
    $token = getBearerToken();

    if (!$token) {
        unauthorizedResponse('No token provided');
        exit;
    }

    $payload = verifyJWT($token);

    if (!$payload) {
        unauthorizedResponse('Invalid or expired token');
        exit;
    }

    return $payload;
}

function jwtVerifyOptional() {
    $token = getBearerToken();

    if (!$token) {
        return null;
    }

    return verifyJWT($token);
}

function requireAuth() {
    return jwtVerify();
}

function getCurrentUser() {
    return jwtVerify();
}

/**
 * Require the user to be authenticated as ADMIN.
 * Calls unauthorizedResponse / forbiddenResponse and exits on failure.
 */
function requireAdmin() {
    $user = jwtVerify();

    if (!isset($user['role']) || $user['role'] !== ROLE_ADMIN) {
        forbiddenResponse('Admin access required');
        exit;
    }

    return $user;
}

/**
 * Require the user to have one of the given roles.
 * Pass a single role string or an array of role strings.
 *
 * @param  string|string[] $roles
 * @return array  JWT payload
 */
function requireRole($roles) {
    $user = jwtVerify();

    if (is_string($roles)) {
        $roles = [$roles];
    }

    if (!isset($user['role']) || !in_array($user['role'], $roles, true)) {
        forbiddenResponse('Insufficient permissions. Required role(s): ' . implode(', ', $roles));
        exit;
    }

    return $user;
}

/**
 * Require the user to be authenticated with ANY valid role.
 * Simply verifies the token is valid — no role restriction.
 *
 * @return array  JWT payload
 */
function requireAnyRole() {
    return jwtVerify();
}

/**
 * Require the user to be HOD or ADMIN.
 *
 * @return array  JWT payload
 */
function requireHODOrAdmin() {
    return requireRole([ROLE_HOD, ROLE_ADMIN]);
}

/**
 * Require the user to be FACULTY, EXAMINER, HOD, or ADMIN.
 *
 * @return array  JWT payload
 */
function requireFacultyOrAbove() {
    return requireRole([ROLE_FACULTY, ROLE_EXAMINER, ROLE_HOD, ROLE_ADMIN]);
}
