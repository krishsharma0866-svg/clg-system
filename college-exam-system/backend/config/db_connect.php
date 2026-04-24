<?php
/**
 * Database Configuration for SQLite
 * Uses SQLite3 extension for lightweight database
 */

define('DB_PATH', __DIR__ . '/../../database/exam_system.db');

$db_conn = null;

function getDbConnection() {
    global $db_conn;
    
    if ($db_conn !== null) {
        return $db_conn;
    }
    
    if (!file_exists(DB_PATH)) {
        throw new Exception("Database file not found. Run database/setup_sqlite.php first.");
    }
    
    $db_conn = new SQLite3(DB_PATH);
    $db_conn->busyTimeout(5000);
    $db_conn->exec('PRAGMA foreign_keys = ON;');
    
    return $db_conn;
}

function closeDbConnection() {
    global $db_conn;
    if ($db_conn) {
        $db_conn->close();
        $db_conn = null;
    }
}

function executeQuery($sql, $params = []) {
    $conn = getDbConnection();
    $stmt = $conn->prepare($sql);
    
    if (!$stmt) {
        throw new Exception("SQL Prepare Error: " . $conn->lastErrorMsg());
    }
    
    foreach ($params as $key => $value) {
        $cleanKey = ltrim($key, ':');
        $stmt->bindValue($cleanKey, $value);
    }
    
    $result = $stmt->execute();
    
    if (!$result) {
        throw new Exception("SQL Execute Error: " . $conn->lastErrorMsg());
    }
    
    return $result;
}

function fetchAll($result) {
    $rows = [];
    while ($row = $result->fetchArray(SQLITE3_ASSOC)) {
        $rows[] = $row;
    }
    return $rows;
}

function fetchOne($result) {
    return $result->fetchArray(SQLITE3_ASSOC);
}

function querySingle($sql, $params = []) {
    $conn = getDbConnection();
    $stmt = $conn->prepare($sql);
    
    if (!$stmt) {
        throw new Exception("SQL Prepare Error: " . $conn->lastErrorMsg());
    }
    
    foreach ($params as $key => $value) {
        $cleanKey = ltrim($key, ':');
        $stmt->bindValue($cleanKey, $value);
    }
    
    $result = $stmt->execute();
    return $result ? $result->fetchArray(SQLITE3_ASSOC) : null;
}

function getLastInsertId() {
    $conn = getDbConnection();
    return $conn->lastInsertRowID();
}
