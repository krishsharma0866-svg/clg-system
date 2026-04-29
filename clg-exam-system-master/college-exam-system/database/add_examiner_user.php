<?php
/**
 * Add Examiner user to database for testing
 */

$dbPath = __DIR__ . '/exam_system.db';

if (!file_exists($dbPath)) {
    echo "Database not found. Run setup_sqlite.php first.\n";
    exit(1);
}

try {
    $db = new SQLite3($dbPath);
    $db->busyTimeout(5000);
    
    echo "Adding Examiner user...\n";
    
    $hash = password_hash('password123', PASSWORD_BCRYPT, ['cost' => 10]);
    
    // Check if examiner already exists
    $check = $db->querySingle("SELECT COUNT(*) FROM USERS WHERE EMAIL = 'dr.examiner@college.edu'");
    
    if ($check > 0) {
        echo "Examiner user already exists.\n";
    } else {
        // Insert examiner user
        $db->exec("INSERT INTO USERS (USER_ID, FULL_NAME, EMAIL, PHONE, PASSWORD_HASH, ROLE, IS_ACTIVE, CREATED_AT) VALUES 
            (19, 'Dr. Sunita Rao', 'dr.examiner@college.edu', '9876543228', '$hash', 'EXAMINER', 1, datetime('now'))");
        
        echo "Examiner user created successfully!\n";
    }
    
    // Verify
    $result = $db->query("SELECT USER_ID, FULL_NAME, EMAIL, ROLE FROM USERS WHERE ROLE = 'EXAMINER'");
    echo "\nExaminer users:\n";
    while ($row = $result->fetchArray(SQLITE3_ASSOC)) {
        echo "  ID: {$row['USER_ID']}, Name: {$row['FULL_NAME']}, Email: {$row['EMAIL']}\n";
    }
    
    $db->close();
    echo "\nDone!\n";
    
} catch (Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
    exit(1);
}
