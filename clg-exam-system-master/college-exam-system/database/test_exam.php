<?php
require_once __DIR__ . '/../backend/config/db_connect.php';
require_once __DIR__ . '/../backend/config/constants.php';

try {
    $db = getDbConnection();
    
    // Check exam structure
    echo "=== Recent Exams ===\n";
    $result = $db->query('SELECT EXAM_ID, EXAM_NAME, APPROVAL_STATUS, STATUS, CREATED_BY, EXAMINER_ID FROM EXAMS ORDER BY EXAM_ID DESC LIMIT 5');
    while ($row = $result->fetchArray(SQLITE3_ASSOC)) {
        echo json_encode($row) . "\n";
    }
    
    // Check columns
    echo "\n=== EXAMS Columns ===\n";
    $cols = $db->query('PRAGMA table_info(EXAMS)');
    while ($col = $cols->fetchArray(SQLITE3_ASSOC)) {
        echo "{$col['name']} ({$col['type']})\n";
    }
    
} catch (Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
}
