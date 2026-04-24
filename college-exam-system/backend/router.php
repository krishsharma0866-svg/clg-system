<?php
/**
 * Router for PHP Built-in Development Server
 * Routes all API requests through the front controller
 */

// Get the request URI
$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

// If it's a direct file request (like .php files in /api/), serve it
if (file_exists(__DIR__ . $uri) && is_file(__DIR__ . $uri)) {
    return false; // Let PHP's built-in server handle it
}

// All other requests go through the API routing
// The individual API files already have their own routing logic
// This just ensures proper error handling for missing routes

header('Content-Type: application/json');
http_response_code(404);
echo json_encode([
    'status' => 'error',
    'message' => 'Route not found: ' . $uri,
    'code' => 404
]);
