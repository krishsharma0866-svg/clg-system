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
    }
    
    $payload = verifyJWT($token);
    
    if (!$payload) {
        unauthorizedResponse('Invalid or expired token');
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
