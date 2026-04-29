<?php
$db = new SQLite3(__DIR__ . '/exam_system.db');
$hash = password_hash('password123', PASSWORD_BCRYPT, ['cost' => 10]);
$stmt = $db->prepare('UPDATE USERS SET PASSWORD_HASH = :hash');
$stmt->bindValue(':hash', $hash, SQLITE3_TEXT);
$stmt->execute();
echo "Updated " . $db->changes() . " users with password 'password123'\n";

// Verify
$result = $db->query("SELECT EMAIL, PASSWORD_HASH FROM USERS LIMIT 1");
$row = $result->fetchArray(SQLITE3_ASSOC);
echo "Sample email: " . $row['EMAIL'] . "\n";
echo "Hash starts with: " . substr($row['PASSWORD_HASH'], 0, 20) . "...\n";

// Test password verification
if (password_verify('password123', $row['PASSWORD_HASH'])) {
    echo "Password verification: SUCCESS\n";
} else {
    echo "Password verification: FAILED\n";
}
$db->close();
