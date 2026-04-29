<?php
/**
 * Smoke Test — verifies the PHP server is serving from the correct root
 * Run AFTER starting the backend with: cd backend && php -S localhost:8000
 * Then visit: http://localhost:8000/smoke_test.php
 * Or run from CLI (from college-exam-system/ root): php backend/smoke_test.php
 */

header('Content-Type: text/plain; charset=utf-8');

$baseUrl  = 'http://localhost:8000';
$pass     = 0;
$fail     = 0;
$results  = [];

// ── helpers ──────────────────────────────────────────────────────────────────

function httpRequest(string $method, string $url, array $body = [], array $headers = []): array {
    $ctx = [
        'http' => [
            'method'        => $method,
            'ignore_errors' => true,
            'timeout'       => 5,
            'header'        => implode("\r\n", array_merge([
                'Content-Type: application/json',
                'Accept: application/json',
            ], $headers)),
        ],
    ];

    if (!empty($body)) {
        $ctx['http']['content'] = json_encode($body);
    }

    $context  = stream_context_create($ctx);
    $raw      = @file_get_contents($url, false, $context);
    $status   = 0;

    if (isset($http_response_header[0])) {
        preg_match('/HTTP\/\d\.\d\s+(\d+)/', $http_response_header[0], $m);
        $status = (int)($m[1] ?? 0);
    }

    $json = $raw ? @json_decode($raw, true) : null;

    return ['status' => $status, 'body' => $json, 'raw' => $raw];
}

function check(string $label, bool $ok, string $detail = ''): void {
    global $pass, $fail, $results;
    if ($ok) {
        $pass++;
        $results[] = "[PASS] $label" . ($detail ? " — $detail" : '');
    } else {
        $fail++;
        $results[] = "[FAIL] $label" . ($detail ? " — $detail" : '');
    }
}

function section(string $title): void {
    global $results;
    $results[] = '';
    $results[] = str_repeat('=', 60);
    $results[] = "  $title";
    $results[] = str_repeat('=', 60);
}

// ── detect if running from CLI or browser ────────────────────────────────────

$isCli = PHP_SAPI === 'cli';

// When running via CLI the server may not be up; just check file paths instead.
if ($isCli) {
    $root = __DIR__;  // backend/

    section('FILE PATH CHECKS (CLI mode)');

    $files = [
        'api/auth.php'       => 'Auth API',
        'api/db_viewer.php'  => 'DB Viewer API',
        'api/admin.php'      => 'Admin API',
        'api/students.php'   => 'Students API',
        'api/exams.php'      => 'Exams API',
        'config/db_connect.php' => 'DB Connect config',
        'config/constants.php'  => 'Constants config',
        'middleware/cors.php'   => 'CORS middleware',
        'middleware/jwt_verify.php' => 'JWT middleware',
    ];

    foreach ($files as $rel => $label) {
        $full = $root . DIRECTORY_SEPARATOR . $rel;
        check($label, file_exists($full), $rel);
    }

    section('DATABASE FILE CHECK');

    $dbPath = $root . '/../database/exam_system.db';
    check('exam_system.db exists', file_exists($dbPath), realpath($dbPath) ?: $dbPath);

    if (file_exists($dbPath)) {
        $db     = new SQLite3($dbPath);
        $count  = (int)$db->querySingle("SELECT COUNT(*) FROM USERS");
        check("USERS table has rows", $count > 0, "$count users found");
        $db->close();
    }

    section('ENV FILE CHECK');

    $envPath = $root . '/../frontend/.env.local';
    if (file_exists($envPath)) {
        $content = file_get_contents($envPath);
        // Should NOT contain /backend/api — that was the broken path
        $hasBrokenPath = strpos($content, '/backend/api') !== false;
        $hasCorrectPath = strpos($content, 'http://localhost:8000/api') !== false
                       || strpos($content, 'NEXT_PUBLIC_API_URL') !== false;

        check('.env.local exists',        true);
        check('API URL uses /api (not /backend/api)', !$hasBrokenPath,
              $hasBrokenPath ? 'STILL has /backend/api — fix it!' : 'correct');
        check('NEXT_PUBLIC_API_URL defined', $hasCorrectPath);

        // Show current value
        foreach (explode("\n", trim($content)) as $line) {
            if (strpos($line, 'NEXT_PUBLIC_API_URL') === 0) {
                $results[] = "      -> $line";
            }
        }
    } else {
        check('.env.local exists', false, 'create frontend/.env.local');
    }

    section('URL MAPPING EXPLANATION');
    $results[] = 'PHP started from:  backend/';
    $results[] = 'Server root:       backend/';
    $results[] = '';
    $results[] = 'URL                              => File served';
    $results[] = str_repeat('-', 60);
    $results[] = 'GET  /api/auth.php               => backend/api/auth.php       ✓';
    $results[] = 'GET  /api/db_viewer.php          => backend/api/db_viewer.php  ✓';
    $results[] = 'GET  /backend/api/auth.php       => backend/backend/api/auth.php ✗ (404)';
    $results[] = '';
    $results[] = 'frontend/.env.local must be:';
    $results[] = '  NEXT_PUBLIC_API_URL=http://localhost:8000/api';

} else {
    // ── HTTP mode (browser or curl) ──────────────────────────────────────────

    section('CORS PREFLIGHT — OPTIONS /api/auth.php');

    $pre = httpRequest('OPTIONS', "$baseUrl/api/auth.php?action=login", [], [
        'Origin: http://localhost:3000',
        'Access-Control-Request-Method: POST',
        'Access-Control-Request-Headers: Content-Type, Authorization',
    ]);
    check('OPTIONS returns 200',      $pre['status'] === 200, "HTTP {$pre['status']}");

    // ── Login tests ──────────────────────────────────────────────────────────

    section('LOGIN — POST /api/auth.php?action=login');

    $testLogins = [
        ['email' => 'rajesh.admin@college.edu',   'password' => 'password123', 'role' => 'ADMIN',    'label' => 'Admin'],
        ['email' => 'priya.hod@college.edu',       'password' => 'password123', 'role' => 'HOD',      'label' => 'HOD'],
        ['email' => 'amit.faculty@college.edu',    'password' => 'password123', 'role' => 'FACULTY',  'label' => 'Faculty'],
        ['email' => 'arjun.student@college.edu',   'password' => 'password123', 'role' => 'STUDENT',  'label' => 'Student'],
        ['email' => 'kavita.examiner@college.edu', 'password' => 'password123', 'role' => 'EXAMINER', 'label' => 'Examiner'],
    ];

    $adminToken = null;

    foreach ($testLogins as $creds) {
        $res = httpRequest('POST', "$baseUrl/api/auth.php?action=login", [
            'email'    => $creds['email'],
            'password' => $creds['password'],
            'role'     => $creds['role'],
        ]);

        $ok    = $res['status'] === 200 && ($res['body']['status'] ?? '') === 'success';
        $token = $res['body']['data']['token'] ?? null;
        $name  = $res['body']['data']['user']['full_name'] ?? 'unknown';
        check("{$creds['label']} login", $ok, $ok ? "Welcome $name" : "HTTP {$res['status']} — " . ($res['body']['message'] ?? $res['raw']));

        if ($creds['role'] === 'ADMIN' && $token) {
            $adminToken = $token;
        }
    }

    // ── Wrong credential rejection ───────────────────────────────────────────

    section('REJECTION — wrong credentials');

    $bad = httpRequest('POST', "$baseUrl/api/auth.php?action=login", [
        'email'    => 'rajesh.admin@college.edu',
        'password' => 'wrongpassword',
        'role'     => 'ADMIN',
    ]);
    check('Wrong password → 401', $bad['status'] === 401, "HTTP {$bad['status']}");

    $badRole = httpRequest('POST', "$baseUrl/api/auth.php?action=login", [
        'email'    => 'rajesh.admin@college.edu',
        'password' => 'password123',
        'role'     => 'STUDENT',   // admin trying to log in as student
    ]);
    check('Wrong role → 401', $badRole['status'] === 401, "HTTP {$badRole['status']}");

    // ── Register test ────────────────────────────────────────────────────────

    section('REGISTER — POST /api/auth.php?action=register');

    $uniqEmail = 'smoketest.' . time() . '@college.edu';
    $reg = httpRequest('POST', "$baseUrl/api/auth.php?action=register", [
        'full_name'     => 'Smoke Test User',
        'email'         => $uniqEmail,
        'phone'         => '9000000001',
        'password'      => 'SmokePass@123',
        'role'          => 'STUDENT',
        'enrollment_no' => 'SMOKE-' . time(),
        'branch'        => 'CSE',
        'semester'      => 1,
        'section'       => 'A',
        'batch_year'    => (int)date('Y'),
    ]);

    $regOk = $reg['status'] === 201 && ($reg['body']['status'] ?? '') === 'success';
    check('New student registered (201)', $regOk,
        $regOk ? "user_id=" . ($reg['body']['data']['user_id'] ?? '?') : "HTTP {$reg['status']} — " . ($reg['body']['message'] ?? $reg['raw']));

    // duplicate
    if ($regOk) {
        $dup = httpRequest('POST', "$baseUrl/api/auth.php?action=register", [
            'full_name' => 'Dup User',
            'email'     => $uniqEmail,
            'phone'     => '9000000002',
            'password'  => 'SmokePass@123',
            'role'      => 'STUDENT',
        ]);
        check('Duplicate email → 409', $dup['status'] === 409, "HTTP {$dup['status']}");
    }

    // ── Admin-protected route ────────────────────────────────────────────────

    section('/me — GET /api/auth.php?action=me (requires token)');

    if ($adminToken) {
        $me = httpRequest('GET', "$baseUrl/api/auth.php?action=me", [], [
            "Authorization: Bearer $adminToken",
        ]);
        $meOk = $me['status'] === 200 && isset($me['body']['data']['user_id']);
        check('/me with valid token → 200', $meOk,
            $meOk ? "role=" . ($me['body']['data']['role'] ?? '?') : "HTTP {$me['status']}");
    } else {
        check('/me with valid token → 200', false, 'skipped — no admin token');
    }

    $noAuth = httpRequest('GET', "$baseUrl/api/auth.php?action=me");
    check('/me without token → 401', $noAuth['status'] === 401, "HTTP {$noAuth['status']}");

    // ── DB Viewer (admin-only) ───────────────────────────────────────────────

    section('DB VIEWER — GET /api/db_viewer.php?action=stats');

    if ($adminToken) {
        $stats = httpRequest('GET', "$baseUrl/api/db_viewer.php?action=stats", [], [
            "Authorization: Bearer $adminToken",
        ]);
        $statsOk = $stats['status'] === 200 && isset($stats['body']['data']['overview']);
        check('DB stats with admin token → 200', $statsOk,
            $statsOk ? "tables=" . ($stats['body']['data']['overview']['total_tables'] ?? '?') : "HTTP {$stats['status']}");
    } else {
        check('DB stats with admin token → 200', false, 'skipped — no admin token');
    }

    $noAuthStats = httpRequest('GET', "$baseUrl/api/db_viewer.php?action=stats");
    check('DB stats without token → 401', $noAuthStats['status'] === 401, "HTTP {$noAuthStats['status']}");

    // ── URL path check ───────────────────────────────────────────────────────

    section('WRONG PATH CHECK (must be 404)');

    $wrong = httpRequest('GET', "$baseUrl/backend/api/auth.php");
    check('/backend/api/auth.php gives 404 (old broken path)', $wrong['status'] === 404,
        "HTTP {$wrong['status']} — " . ($wrong['status'] === 404 ? 'correct, path does not exist' : 'UNEXPECTED — old path still works?'));
}

// ── Summary ──────────────────────────────────────────────────────────────────

section('SUMMARY');

$total = $pass + $fail;
$results[] = "Passed : $pass / $total";
$results[] = "Failed : $fail / $total";
$results[] = '';

if ($fail === 0) {
    $results[] = 'ALL CHECKS PASSED!';
    if (!$isCli) {
        $results[] = '';
        $results[] = 'Login and Register pages are connected to the database.';
        $results[] = 'API base URL: http://localhost:8000/api';
        $results[] = 'Frontend URL: http://localhost:3000';
    }
} else {
    $results[] = "$fail check(s) failed — see [FAIL] lines above.";
    if ($isCli) {
        $results[] = '';
        $results[] = 'Common fix: make sure frontend/.env.local contains:';
        $results[] = '  NEXT_PUBLIC_API_URL=http://localhost:8000/api';
        $results[] = '';
        $results[] = 'Start backend from the backend/ directory:';
        $results[] = '  cd backend && php -S localhost:8000';
    }
}

$results[] = '';

echo implode("\n", $results) . "\n";
