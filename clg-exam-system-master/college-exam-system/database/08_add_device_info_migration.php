<?php
/**
 * Migration: Add DEVICE_INFO column to EXAM_ATTEMPTS
 */

$dbPath = __DIR__ . '/exam_system.db';

if (!file_exists($dbPath)) {
    echo "Database not found. Run setup_sqlite.php first.\n";
    exit(1);
}

try {
    $db = new SQLite3($dbPath);
    $db->busyTimeout(5000);
    $db->exec('PRAGMA foreign_keys = ON;');
    
    echo "Adding DEVICE_INFO column to EXAM_ATTEMPTS...\n";
    
    $columns = $db->query("PRAGMA table_info(EXAM_ATTEMPTS)");
    $hasDeviceInfo = false;
    
    while ($col = $columns->fetchArray(SQLITE3_ASSOC)) {
        if ($col['name'] === 'DEVICE_INFO') $hasDeviceInfo = true;
    }
    
    if (!$hasDeviceInfo) {
        $db->exec("ALTER TABLE EXAM_ATTEMPTS ADD COLUMN DEVICE_INFO TEXT");
        echo "DEVICE_INFO column added successfully.\n";
    } else {
        echo "DEVICE_INFO column already exists. Skipping.\n";
    }
    
    $db->close();
    echo "Migration complete!\n";
    
} catch (Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
    exit(1);
}
