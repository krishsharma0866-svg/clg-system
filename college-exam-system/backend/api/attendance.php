<?php
/**
 * Attendance API - Mark and fetch attendance
 */
require_once __DIR__ . '/../config/db_connect.php';
require_once __DIR__ . '/../config/constants.php';
require_once __DIR__ . '/../middleware/cors.php';
require_once __DIR__ . '/../middleware/jwt_verify.php';
require_once __DIR__ . '/../middleware/role_check.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    handleGetAttendance();
} elseif ($method === 'POST') {
    handleMarkAttendance();
} else {
    errorResponse('Method not allowed');
}

function handleGetAttendance() {
    $user = requireAnyRole();

    $student_id = $_GET['student_id'] ?? null;
    $subject_id = $_GET['subject_id'] ?? null;
    $from_date = $_GET['from_date'] ?? null;
    $to_date = $_GET['to_date'] ?? null;

    if ($user['role'] === ROLE_STUDENT) {
        $student_id = $user['role_id'];
    }

    $sql = "SELECT a.ATTENDANCE_ID, a.STUDENT_ID, s.ENROLLMENT_NO, u.FULL_NAME,
                   a.SUBJECT_ID, sub.SUBJECT_CODE, sub.SUBJECT_NAME,
                   a.ATTENDANCE_DATE, a.STATUS, a.REMARKS
            FROM ATTENDANCE a
            JOIN STUDENTS s ON a.STUDENT_ID = s.STUDENT_ID
            JOIN USERS u ON s.USER_ID = u.USER_ID
            JOIN SUBJECTS sub ON a.SUBJECT_ID = sub.SUBJECT_ID
            WHERE 1=1";

    $params = [];

    if ($student_id) {
        $sql .= " AND a.STUDENT_ID = :student_id";
        $params[':student_id'] = $student_id;
    }

    if ($subject_id) {
        $sql .= " AND a.SUBJECT_ID = :subject_id";
        $params[':subject_id'] = $subject_id;
    }

    if ($from_date) {
        $sql .= " AND a.ATTENDANCE_DATE >= :from_date";
        $params[':from_date'] = $from_date;
    }

    if ($to_date) {
        $sql .= " AND a.ATTENDANCE_DATE <= :to_date";
        $params[':to_date'] = $to_date;
    }

    $sql .= " ORDER BY a.ATTENDANCE_DATE DESC";

    try {
        $stmt = executeQuery($sql, $params);
        $records = fetchAll($stmt);

        $formatted = array_map(function($r) {
            return [
                'attendance_id' => (int)$r['ATTENDANCE_ID'],
                'student_id' => (int)$r['STUDENT_ID'],
                'enrollment_no' => $r['ENROLLMENT_NO'],
                'student_name' => $r['FULL_NAME'],
                'subject_id' => (int)$r['SUBJECT_ID'],
                'subject_code' => $r['SUBJECT_CODE'],
                'subject_name' => $r['SUBJECT_NAME'],
                'attendance_date' => $r['ATTENDANCE_DATE'],
                'status' => $r['STATUS'],
                'remarks' => $r['REMARKS']
            ];
        }, $records);

        successResponse($formatted);

    } catch (Exception $e) {
        errorResponse('Failed to fetch attendance: ' . $e->getMessage(), 500);
    }
}

function handleMarkAttendance() {
    requireFaculty();

    $input = json_decode(file_get_contents('php://input'), true);

    $errors = validateRequired($input, ['subject_id', 'date', 'attendance']);
    if (!empty($errors)) {
        errorResponse('Validation failed: ' . implode(', ', $errors), 400);
    }

    global $user;

    try {
        $attendance_records = $input['attendance'];
        $subject_id = $input['subject_id'];
        $date = $input['date'];
        $remarks = $input['remarks'] ?? null;

        foreach ($attendance_records as $record) {
            $check_sql = "SELECT ATTENDANCE_ID FROM ATTENDANCE
                          WHERE STUDENT_ID = :student_id AND SUBJECT_ID = :subject_id
                          AND ATTENDANCE_DATE = :date";
            $stmt = executeQuery($check_sql, [
                ':student_id' => $record['student_id'],
                ':subject_id' => $subject_id,
                ':date' => $date
            ]);

            if (fetchOne($stmt)) {
                $update_sql = "UPDATE ATTENDANCE SET STATUS = :status, REMARKS = :remarks
                               WHERE STUDENT_ID = :student_id AND SUBJECT_ID = :subject_id
                               AND ATTENDANCE_DATE = :date";
                executeQuery($update_sql, [
                    ':status' => $record['status'],
                    ':remarks' => $remarks,
                    ':student_id' => $record['student_id'],
                    ':subject_id' => $subject_id,
                    ':date' => $date
                ]);
            } else {
                $insert_sql = "INSERT INTO ATTENDANCE (STUDENT_ID, SUBJECT_ID, FACULTY_ID, ATTENDANCE_DATE, STATUS, REMARKS)
                               VALUES (:student_id, :subject_id, :faculty_id, :date, :status, :remarks)";

                executeQuery($insert_sql, [
                    ':student_id' => $record['student_id'],
                    ':subject_id' => $subject_id,
                    ':faculty_id' => $user['role_id'],
                    ':date' => $date,
                    ':status' => $record['status'],
                    ':remarks' => $remarks
                ]);

                $attendance_id = getLastInsertId();
            }
        }

        successResponse(null, 'Attendance marked successfully');

    } catch (Exception $e) {
        errorResponse('Failed to mark attendance: ' . $e->getMessage(), 500);
    }
}
