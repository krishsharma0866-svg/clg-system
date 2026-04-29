<?php
$db = new SQLite3(__DIR__ . '/exam_system.db');
$tables = ['USERS','STUDENTS','FACULTY','SUBJECTS','EXAMS','DEPARTMENTS','ROOMS','QUESTION_BANK','RESULTS'];
foreach($tables as $t) {
    $res = $db->querySingle("SELECT COUNT(*) FROM $t");
    echo "$t: $res rows\n";
}
