<?php
/**
 * Migration: Add exam approval workflow
 * Adds PENDING_APPROVAL and REJECTED statuses
 * Adds approval tracking columns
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
    
    echo "Applying exam approval workflow migration...\n";
    
    // Check if APPROVAL_STATUS column exists
    $columns = $db->query("PRAGMA table_info(EXAMS)");
    $hasApprovalStatus = false;
    $hasApprovedBy = false;
    $hasHodRemarks = false;
    
    while ($col = $columns->fetchArray(SQLITE3_ASSOC)) {
        if ($col['name'] === 'APPROVAL_STATUS') $hasApprovalStatus = true;
        if ($col['name'] === 'APPROVED_BY') $hasApprovedBy = true;
        if ($col['name'] === 'HOD_REMARKS') $hasHodRemarks = true;
    }
    
    // SQLite doesn't support ALTER TABLE ADD CHECK constraint easily
    // We need to recreate the table with new constraints
    
    if (!$hasApprovalStatus) {
        echo "Adding approval workflow columns...\n";
        
        // Create new table with updated schema
        $db->exec("ALTER TABLE EXAMS ADD COLUMN APPROVAL_STATUS TEXT DEFAULT 'PENDING' CHECK (APPROVAL_STATUS IN ('PENDING', 'APPROVED', 'REJECTED'))");
        $db->exec("ALTER TABLE EXAMS ADD COLUMN APPROVED_BY INTEGER");
        $db->exec("ALTER TABLE EXAMS ADD COLUMN APPROVED_AT DATETIME");
        $db->exec("ALTER TABLE EXAMS ADD COLUMN HOD_REMARKS TEXT");
        $db->exec("ALTER TABLE EXAMS ADD COLUMN EXAMINER_ID INTEGER");
        
        // Update existing exams to be approved (since they're already scheduled)
        $db->exec("UPDATE EXAMS SET APPROVAL_STATUS = 'APPROVED' WHERE STATUS IN ('SCHEDULED', 'ONGOING', 'COMPLETED')");
        
        echo "Approval columns added successfully.\n";
    } else {
        echo "Approval columns already exist. Skipping.\n";
    }
    
    // Create index for approval status
    $db->exec("CREATE INDEX IF NOT EXISTS IDX_EXAMS_APPROVAL_STATUS ON EXAMS(APPROVAL_STATUS)");
    $db->exec("CREATE INDEX IF NOT EXISTS IDX_EXAMS_EXAMINER ON EXAMS(EXAMINER_ID)");
    
    // Verify
    $pendingCount = $db->querySingle("SELECT COUNT(*) FROM EXAMS WHERE APPROVAL_STATUS = 'PENDING'");
    $approvedCount = $db->querySingle("SELECT COUNT(*) FROM EXAMS WHERE APPROVAL_STATUS = 'APPROVED'");
    
    echo "Migration complete!\n";
    echo "  Pending approval: $pendingCount\n";
    echo "  Approved: $approvedCount\n";
    
    $db->close();
    
} catch (Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
    exit(1);
}
