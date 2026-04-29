<?php
/**
 * End-to-End Connection Test
 * Tests: DB connection, user query, login logic, register logic
 * Run from browser: http://localhost:8000/backend/test_connection.php
 * Or CLI: php backend/test_connection.php
 */

require_once __DIR__ . '/config/db_connect.php';
require_once __DIR__ . '/config/constants.php';

header('Content-Type: text/plain; charset=utf-8');

$pass = 0;
$fail = 0;

function ok(string $label): void {
    global $pass;
    $pass++;
    echo "[PASS] $label\n";
}

function fail(string $label, string $reason = ''): void {
    global $fail;
    $fail++;
    echo "[FAIL] $label" . ($reason ? " — $reason" : '') . "\n";
}

function section(string $title): void {
    echo "\n" . str_repeat('=', 60) . "\n";
    echo "  $title\n";
    echo str_repeat('=', 60) . "\n";
}

echo "College Exam System — End-to-End Test\n";
echo "Generated: " . date('Y-m-d H:i:s') . "\n";

// ─────────────────────────────────────────────────────────────
// 1. DATABASE CONNECTION
// ─────────────────────────────────────────────────────────────
section('1. Database Connection');

try {
    $conn = getDbConnection();
    if ($conn instanceof SQLite3) {
        ok('SQLite3 connection established');
    } else {
        fail('SQLite3 connection', 'getDbConnection() did not return SQLite3 instance');
    }
} catch (Exception $e) {
    fail('SQLite3 connection', $e->getMessage());
    echo "\nCannot continue without DB. Exiting.\n";
    exit(1);
}

// ─────────────────────────────────────────────────────────────
// 2. TABLE EXISTENCE
// ─────────────────────────────────────────────────────────────
section('2. Required Tables');

$requiredTables = [
    'USERS', 'STUDENTS', 'FACULTY', 'SESSIONS',
    'EXAMS', 'SUBJECTS', 'DEPARTMENTS', 'ROOMS',
    'RESULTS', 'QUESTION_BANK', 'EXAM_ATTEMPTS',
    'ATTENDANCE', 'NOTIFICATIONS',
];

foreach ($requiredTables as $table) {
    $exists = $conn->querySingle("SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name='$table'");
    if ($exists) {
        $rowCount = $conn->querySingle("SELECT COUNT(*) FROM \"$table\"");
        ok("Table $table exists ($rowCount rows)");
    } else {
        fail("Table $table", 'does not exist — run setup_sqlite.php');
    }
}

// ─────────────────────────────────────────────────────────────
// 3. SEED DATA VERIFICATION
// ─────────────────────────────────────────────────────────────
section('3. Seed Data');

$userCount = (int)$conn->querySingle('SELECT COUNT(*) FROM USERS');
if ($userCount >= 5) {
    ok("USERS table has $userCount seeded users");
} else {
    fail('USERS seed data', "only $userCount users found (expected >= 5)");
}

$studentCount = (int)$conn->querySingle('SELECT COUNT(*) FROM STUDENTS');
if ($studentCount >= 1) {
    ok("STUDENTS table has $studentCount records");
} else {
    fail('STUDENTS seed data', 'no student records found');
}

$facultyCount = (int)$conn->querySingle('SELECT COUNT(*) FROM FACULTY');
if ($facultyCount >= 1) {
    ok("FACULTY table has $facultyCount records");
} else {
    fail('FACULTY seed data', 'no faculty records found');
}

$deptCount = (int)$conn->querySingle('SELECT COUNT(*) FROM DEPARTMENTS');
if ($deptCount >= 1) {
    ok("DEPARTMENTS table has $deptCount records");
} else {
    fail('DEPARTMENTS seed data', 'no department records found');
}

// ─────────────────────────────────────────────────────────────
// 4. USER ROLES PRESENT
// ─────────────────────────────────────────────────────────────
section('4. User Roles');

$roles = ['ADMIN', 'HOD', 'FACULTY', 'STUDENT', 'EXAMINER'];
foreach ($roles as $role) {
    $count = (int)$conn->querySingle("SELECT COUNT(*) FROM USERS WHERE ROLE = '$role'");
    if ($count > 0) {
        ok("Role $role has $count user(s)");
    } else {
        fail("Role $role", 'no users with this role found');
    }
}

// ─────────────────────────────────────────────────────────────
// 5. LOGIN SIMULATION
// ─────────────────────────────────────────────────────────────
section('5. Login Simulation (password = password123)');

$testUsers = [
    ['email' => 'rajesh.admin@college.edu',   'role' => 'ADMIN',    'label' => 'Admin login'],
    ['email' => 'priya.hod@college.edu',       'role' => 'HOD',      'label' => 'HOD login'],
    ['email' => 'amit.faculty@college.edu',    'role' => 'FACULTY',  'label' => 'Faculty login'],
    ['email' => 'arjun.student@college.edu',   'role' => 'STUDENT',  'label' => 'Student login'],
    ['email' => 'kavita.examiner@college.edu', 'role' => 'EXAMINER', 'label' => 'Examiner login'],
];

$testPassword = 'password123';

foreach ($testUsers as $u) {
    try {
        $stmt = $conn->prepare(
            "SELECT USER_ID, FULL_NAME, PASSWORD_HASH, ROLE, IS_ACTIVE
             FROM USERS WHERE EMAIL = :email AND ROLE = :role AND IS_ACTIVE = 1"
        );
        if (!$stmt) {
            fail($u['label'], 'prepare() failed: ' . $conn->lastErrorMsg());
            continue;
        }
        $stmt->bindValue(':email', $u['email'], SQLITE3_TEXT);
        $stmt->bindValue(':role',  $u['role'],  SQLITE3_TEXT);
        $result = $stmt->execute();
        $user   = $result ? $result->fetchArray(SQLITE3_ASSOC) : null;

        if (!$user) {
            fail($u['label'], "user not found (email={$u['email']}, role={$u['role']})");
            continue;
        }

        if (!password_verify($testPassword, $user['PASSWORD_HASH'])) {
            fail($u['label'], 'password_verify() returned false — hash may be invalid');
            continue;
        }

        ok("{$u['label']} — {$user['FULL_NAME']} (ID {$user['USER_ID']})");

    } catch (Exception $e) {
        fail($u['label'], $e->getMessage());
    }
}

// ─────────────────────────────────────────────────────────────
// 6. WRONG CREDENTIALS REJECTION
// ─────────────────────────────────────────────────────────────
section('6. Wrong Credentials Rejection');

$stmt = $conn->prepare(
    "SELECT PASSWORD_HASH FROM USERS WHERE EMAIL = :email AND IS_ACTIVE = 1"
);
$stmt->bindValue(':email', 'rajesh.admin@college.edu', SQLITE3_TEXT);
$result = $stmt->execute();
$row    = $result ? $result->fetchArray(SQLITE3_ASSOC) : null;

if ($row) {
    if (!password_verify('wrongpassword', $row['PASSWORD_HASH'])) {
        ok('Wrong password correctly rejected');
    } else {
        fail('Wrong password rejection', 'password_verify() returned true for wrong password!');
    }
} else {
    fail('Wrong password rejection', 'could not fetch admin user for test');
}

// Test wrong role
$stmt2 = $conn->prepare(
    "SELECT USER_ID FROM USERS WHERE EMAIL = :email AND ROLE = :role AND IS_ACTIVE = 1"
);
$stmt2->bindValue(':email', 'rajesh.admin@college.edu', SQLITE3_TEXT);
$stmt2->bindValue(':role',  'STUDENT',                  SQLITE3_TEXT);
$result2 = $stmt2->execute();
$wrongRole = $result2 ? $result2->fetchArray(SQLITE3_ASSOC) : null;

if (!$wrongRole) {
    ok('Wrong role correctly rejected (admin email + STUDENT role)');
} else {
    fail('Wrong role rejection', 'user was found when it should not have been');
}

// ─────────────────────────────────────────────────────────────
// 7. REGISTRATION SIMULATION
// ─────────────────────────────────────────────────────────────
section('7. Registration Simulation');

$testEmail = 'test.register.' . time() . '@college.edu';
$testPass  = password_hash('TestPass@123', PASSWORD_BCRYPT, ['cost' => 10]);

try {
    // Check duplicate detection
    $checkStmt = $conn->prepare('SELECT USER_ID FROM USERS WHERE EMAIL = :email');
    $checkStmt->bindValue(':email', $testEmail, SQLITE3_TEXT);
    $checkResult = $checkStmt->execute();
    $existing    = $checkResult ? $checkResult->fetchArray(SQLITE3_ASSOC) : null;

    if (!$existing) {
        ok('Duplicate email check correctly returned no existing user for new email');
    } else {
        fail('Duplicate email check', 'found existing user for a brand-new random email');
    }

    // Insert new user
    $insStmt = $conn->prepare(
        "INSERT INTO USERS (FULL_NAME, EMAIL, PHONE, PASSWORD_HASH, ROLE, IS_ACTIVE, CREATED_AT)
         VALUES (:name, :email, :phone, :hash, :role, 1, datetime('now'))"
    );
    $insStmt->bindValue(':name',  'Test Register User', SQLITE3_TEXT);
    $insStmt->bindValue(':email', $testEmail,           SQLITE3_TEXT);
    $insStmt->bindValue(':phone', '9999999999',         SQLITE3_TEXT);
    $insStmt->bindValue(':hash',  $testPass,            SQLITE3_TEXT);
    $insStmt->bindValue(':role',  'STUDENT',            SQLITE3_TEXT);
    $insResult = $insStmt->execute();

    if ($insResult) {
        $newUserId = $conn->lastInsertRowID();
        ok("New STUDENT user inserted (USER_ID = $newUserId, email = $testEmail)");

        // Insert matching STUDENTS row
        $stuStmt = $conn->prepare(
            "INSERT INTO STUDENTS (USER_ID, ENROLLMENT_NO, BRANCH, SEMESTER, SECTION, BATCH_YEAR, IS_ACTIVE)
             VALUES (:uid, :enroll, :branch, :sem, :sec, :batch, 1)"
        );
        $enrollNo = '2024-TEST-' . $newUserId;
        $stuStmt->bindValue(':uid',    $newUserId, SQLITE3_INTEGER);
        $stuStmt->bindValue(':enroll', $enrollNo,  SQLITE3_TEXT);
        $stuStmt->bindValue(':branch', 'CSE',      SQLITE3_TEXT);
        $stuStmt->bindValue(':sem',    1,           SQLITE3_INTEGER);
        $stuStmt->bindValue(':sec',    'A',         SQLITE3_TEXT);
        $stuStmt->bindValue(':batch',  2024,        SQLITE3_INTEGER);
        $stuResult = $stuStmt->execute();

        if ($stuResult) {
            ok("STUDENTS profile row created (enrollment = $enrollNo)");
        } else {
            fail('STUDENTS insert', $conn->lastErrorMsg());
        }

        // Verify login works for new user
        $verifyStmt = $conn->prepare(
            "SELECT PASSWORD_HASH FROM USERS WHERE USER_ID = :uid AND IS_ACTIVE = 1"
        );
        $verifyStmt->bindValue(':uid', $newUserId, SQLITE3_INTEGER);
        $verifyResult = $verifyStmt->execute();
        $newUserRow   = $verifyResult ? $verifyResult->fetchArray(SQLITE3_ASSOC) : null;

        if ($newUserRow && password_verify('TestPass@123', $newUserRow['PASSWORD_HASH'])) {
            ok('Newly registered user can log in (password verified)');
        } else {
            fail('Newly registered user login', 'password_verify failed for new user');
        }

        // Duplicate email detection
        $dupStmt = $conn->prepare('SELECT USER_ID FROM USERS WHERE EMAIL = :email');
        $dupStmt->bindValue(':email', $testEmail, SQLITE3_TEXT);
        $dupResult = $dupStmt->execute();
        $dup       = $dupResult ? $dupResult->fetchArray(SQLITE3_ASSOC) : null;

        if ($dup) {
            ok('Duplicate email detection works (same email found after insert)');
        } else {
            fail('Duplicate email detection', 'could not find just-inserted email');
        }

        // Cleanup — remove test user (cascades to STUDENTS via FK)
        $delStmt = $conn->prepare('DELETE FROM USERS WHERE USER_ID = :uid');
        $delStmt->bindValue(':uid', $newUserId, SQLITE3_INTEGER);
        $delResult = $delStmt->execute();

        if ($delResult && $conn->changes() > 0) {
            ok("Test user cleaned up (USER_ID $newUserId deleted)");
        } else {
            fail('Cleanup', 'DELETE did not remove test user');
        }

    } else {
        fail('New user INSERT', $conn->lastErrorMsg());
    }

} catch (Exception $e) {
    fail('Registration simulation', $e->getMessage());
}

// ─────────────────────────────────────────────────────────────
// 8. JWT GENERATION & VERIFICATION
// ─────────────────────────────────────────────────────────────
section('8. JWT Token (generateJWT / verifyJWT)');

try {
    $payload = [
        'user_id'   => 1,
        'role_id'   => 1,
        'role'      => 'ADMIN',
        'email'     => 'rajesh.admin@college.edu',
        'full_name' => 'Rajesh Kumar',
        'iat'       => time(),
        'exp'       => time() + 86400,
    ];

    $token = generateJWT($payload);

    if (is_string($token) && substr_count($token, '.') === 2) {
        ok('generateJWT() returned a valid 3-part JWT string');
    } else {
        fail('generateJWT()', 'token is not a valid 3-part JWT');
    }

    $decoded = verifyJWT($token);

    if ($decoded && $decoded['user_id'] === 1 && $decoded['role'] === 'ADMIN') {
        ok('verifyJWT() successfully decoded token (user_id=1, role=ADMIN)');
    } else {
        fail('verifyJWT()', 'decoded payload mismatch or returned false');
    }

    // Tampered token should fail
    $parts    = explode('.', $token);
    $parts[1] = base64_encode('{"user_id":99,"role":"HACKER","exp":9999999999}');
    $tampered = implode('.', $parts);
    $bad      = verifyJWT($tampered);

    if ($bad === false) {
        ok('Tampered JWT correctly rejected by verifyJWT()');
    } else {
        fail('Tampered JWT rejection', 'verifyJWT() accepted a tampered token!');
    }

} catch (Exception $e) {
    fail('JWT test', $e->getMessage());
}

// ─────────────────────────────────────────────────────────────
// 9. CORS HEADERS CHECK
// ─────────────────────────────────────────────────────────────
section('9. Constants & Configuration');

defined('JWT_SECRET') && strlen(JWT_SECRET) >= 32
    ? ok('JWT_SECRET is set and >= 32 chars')
    : fail('JWT_SECRET', 'not set or too short');

defined('PASS_HASH_ALGO') && PASS_HASH_ALGO === PASSWORD_BCRYPT
    ? ok('PASS_HASH_ALGO is PASSWORD_BCRYPT')
    : fail('PASS_HASH_ALGO', 'not set to PASSWORD_BCRYPT');

defined('ROLE_ADMIN') && ROLE_ADMIN === 'ADMIN'
    ? ok("ROLE_ADMIN = 'ADMIN'")
    : fail('ROLE_ADMIN constant');

defined('JWT_EXPIRY') && JWT_EXPIRY > 0
    ? ok('JWT_EXPIRY = ' . JWT_EXPIRY . ' seconds')
    : fail('JWT_EXPIRY constant');

$dbFile = DB_PATH;
file_exists($dbFile)
    ? ok('DB_PATH file exists: ' . basename($dbFile))
    : fail('DB_PATH', "file not found at $dbFile");

// ─────────────────────────────────────────────────────────────
// 10. FRONTEND API URL
// ─────────────────────────────────────────────────────────────
section('10. Frontend .env.local Check');

$envFile = __DIR__ . '/../frontend/.env.local';
if (file_exists($envFile)) {
    $envContent = file_get_contents($envFile);
    if (strpos($envContent, 'NEXT_PUBLIC_API_URL') !== false) {
        ok('.env.local exists and contains NEXT_PUBLIC_API_URL');
        $lines = explode("\n", trim($envContent));
        foreach ($lines as $line) {
            if (strpos($line, 'NEXT_PUBLIC_API_URL') === 0) {
                echo "      -> $line\n";
            }
        }
    } else {
        fail('.env.local', 'file exists but NEXT_PUBLIC_API_URL is missing');
    }
} else {
    fail('.env.local', "file not found at $envFile — create frontend/.env.local");
}

// ─────────────────────────────────────────────────────────────
// SUMMARY
// ─────────────────────────────────────────────────────────────
section('SUMMARY');

$total = $pass + $fail;
echo "Passed : $pass / $total\n";
echo "Failed : $fail / $total\n";
echo "\n";

if ($fail === 0) {
    echo "ALL TESTS PASSED!\n";
    echo "The database is properly connected to login and register.\n\n";
    echo "To start the system:\n";
    echo "  Backend  -> cd backend && php -S localhost:8000\n";
    echo "  Frontend -> cd frontend && npm run dev\n";
    echo "\nDemo credentials (password = password123):\n";
    echo "  Admin    : rajesh.admin@college.edu\n";
    echo "  HOD      : priya.hod@college.edu\n";
    echo "  Faculty  : amit.faculty@college.edu\n";
    echo "  Student  : arjun.student@college.edu\n";
    echo "  Examiner : kavita.examiner@college.edu\n";
} else {
    echo "$fail test(s) failed. Fix the issues above before running the app.\n";
}

echo "\n";
