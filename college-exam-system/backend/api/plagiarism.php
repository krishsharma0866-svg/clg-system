<?php
/**
 * Plagiarism API - Upload PDFs, proxy to Python Flask
 */
require_once __DIR__ . '/../config/db_connect.php';
require_once __DIR__ . '/../config/constants.php';
require_once __DIR__ . '/../middleware/cors.php';
require_once __DIR__ . '/../middleware/jwt_verify.php';
require_once __DIR__ . '/../middleware/role_check.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'POST') {
    $action = $_GET['action'] ?? 'upload';

    switch ($action) {
        case 'upload':
            handleUpload();
            break;
        case 'check':
            handleCheckPlagiarism();
            break;
        default:
            notFoundResponse('Invalid action');
    }
} elseif ($method === 'GET') {
    handleGetReports();
} elseif ($method === 'PUT') {
    handleUpdateReport();
} else {
    errorResponse('Method not allowed');
}

function handleUpload() {
    requireFaculty();

    if (!isset($_FILES['files']) || !isset($_POST['exam_id'])) {
        errorResponse('Files and exam_id required', 400);
    }

    $exam_id = (int)$_POST['exam_id'];
    $files = $_FILES['files'];

    $upload_dir = __DIR__ . '/../uploads/answer_sheets/';

    if (!is_dir($upload_dir)) {
        mkdir($upload_dir, 0755, true);
    }

    $uploaded_paths = [];

    try {
        for ($i = 0; $i < count($files['name']); $i++) {
            if ($files['error'][$i] !== UPLOAD_ERR_OK) {
                continue;
            }

            $ext = pathinfo($files['name'][$i], PATHINFO_EXTENSION);
            $student_id = $_POST['student_ids'][$i] ?? uniqid();

            $filename = "exam_{$exam_id}_student_{$student_id}_" . time() . ".$ext";
            $filepath = $upload_dir . $filename;

            if (move_uploaded_file($files['tmp_name'][$i], $filepath)) {
                $uploaded_paths[] = [
                    'student_id' => $student_id,
                    'filepath' => $filepath,
                    'filename' => $filename
                ];
            }
        }

        successResponse([
            'uploaded_count' => count($uploaded_paths),
            'files' => $uploaded_paths,
            'exam_id' => $exam_id
        ], 'Files uploaded successfully');

    } catch (Exception $e) {
        errorResponse('Upload failed: ' . $e->getMessage(), 500);
    }
}

function handleCheckPlagiarism() {
    requireExaminer();

    $input = json_decode(file_get_contents('php://input'), true);

    $errors = validateRequired($input, ['exam_id', 'file_paths']);
    if (!empty($errors)) {
        errorResponse('Validation failed: ' . implode(', ', $errors), 400);
    }

    try {
        $flask_url = 'http://localhost:5000/api/plagiarism/check';

        $ch = curl_init($flask_url);
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($input));
        curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/json']);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_TIMEOUT, 60);

        $response = curl_exec($ch);
        $http_code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        if ($http_code === 200 && $response) {
            $result = json_decode($response, true);

            foreach ($result['suspicious_pairs'] ?? [] as $pair) {
                $insert_sql = "INSERT INTO PLAGIARISM_REPORTS
                               (EXAM_ID, STUDENT1_ID, STUDENT2_ID, SIMILARITY_SCORE,
                                FLAGGED_SECTIONS_JSON, STATUS)
                               VALUES
                               (:exam_id, :student1, :student2, :score, :sections, 'PENDING')";

                executeQuery($insert_sql, [
                    ':exam_id' => $input['exam_id'],
                    ':student1' => $pair['student1_id'],
                    ':student2' => $pair['student2_id'],
                    ':score' => $pair['similarity_score'],
                    ':sections' => json_encode($pair['flagged_sections'] ?? [])
                ]);

                $report_id = getLastInsertId();
            }

            return successResponse($result);
        }

        errorResponse('Plagiarism check service unavailable', 503);

    } catch (Exception $e) {
        errorResponse('Plagiarism check failed: ' . $e->getMessage(), 500);
    }
}

function handleGetReports() {
    requireExaminer();

    $exam_id = $_GET['exam_id'] ?? null;
    $status = $_GET['status'] ?? null;

    $sql = "SELECT pr.REPORT_ID, pr.EXAM_ID, pr.STUDENT1_ID, s1.ENROLLMENT_NO as STUDENT1_ENROLLMENT,
                   s1.FULL_NAME as STUDENT1_NAME, pr.STUDENT2_ID, s2.ENROLLMENT_NO as STUDENT2_ENROLLMENT,
                   s2.FULL_NAME as STUDENT2_NAME, pr.SIMILARITY_SCORE, pr.FLAGGED_SECTIONS_JSON,
                   pr.STATUS, pr.REVIEWED_BY, pr.REVIEWED_AT,
                   e.EXAM_NAME
            FROM PLAGIARISM_REPORTS pr
            JOIN EXAMS e ON pr.EXAM_ID = e.EXAM_ID
            JOIN STUDENTS s1 ON pr.STUDENT1_ID = s1.STUDENT_ID
            JOIN STUDENTS s2 ON pr.STUDENT2_ID = s2.STUDENT_ID
            WHERE 1=1";

    $params = [];

    if ($exam_id) {
        $sql .= " AND pr.EXAM_ID = :exam_id";
        $params[':exam_id'] = $exam_id;
    }

    if ($status) {
        $sql .= " AND pr.STATUS = :status";
        $params[':status'] = $status;
    }

    $sql .= " ORDER BY pr.SIMILARITY_SCORE DESC";

    try {
        $stmt = executeQuery($sql, $params);
        $reports = fetchAll($stmt);

        $formatted = array_map(function($r) {
            return [
                'report_id' => (int)$r['REPORT_ID'],
                'exam_id' => (int)$r['EXAM_ID'],
                'exam_name' => $r['EXAM_NAME'],
                'student1' => [
                    'id' => (int)$r['STUDENT1_ID'],
                    'enrollment_no' => $r['STUDENT1_ENROLLMENT'],
                    'name' => $r['STUDENT1_NAME']
                ],
                'student2' => [
                    'id' => (int)$r['STUDENT2_ID'],
                    'enrollment_no' => $r['STUDENT2_ENROLLMENT'],
                    'name' => $r['STUDENT2_NAME']
                ],
                'similarity_score' => (float)$r['SIMILARITY_SCORE'],
                'flagged_sections' => json_decode($r['FLAGGED_SECTIONS_JSON'] ?? '[]', true),
                'status' => $r['STATUS'],
                'reviewed_by' => $r['REVIEWED_BY'] ? (int)$r['REVIEWED_BY'] : null,
                'reviewed_at' => $r['REVIEWED_AT']
            ];
        }, $reports);

        successResponse($formatted);

    } catch (Exception $e) {
        errorResponse('Failed to fetch reports: ' . $e->getMessage(), 500);
    }
}

function handleUpdateReport() {
    requireExaminer();

    $input = json_decode(file_get_contents('php://input'), true);

    $errors = validateRequired($input, ['report_id', 'status']);
    if (!empty($errors)) {
        errorResponse('Validation failed: ' . implode(', ', $errors), 400);
    }

    global $user;

    try {
        $sql = "UPDATE PLAGIARISM_REPORTS
                SET STATUS = :status, REVIEWED_BY = :reviewer, REVIEWED_AT = datetime('now')
                WHERE REPORT_ID = :report_id";

        executeQuery($sql, [
            ':status' => $input['status'],
            ':reviewer' => $user['role_id'],
            ':report_id' => $input['report_id']
        ]);

        if ($input['status'] === 'ACTION_TAKEN') {
            $report_sql = "SELECT STUDENT1_ID, STUDENT2_ID, SIMILARITY_SCORE FROM PLAGIARISM_REPORTS WHERE REPORT_ID = :report_id";
            $stmt = executeQuery($report_sql, [':report_id' => $input['report_id']]);
            $report = fetchOne($stmt);

            foreach ([$report['STUDENT1_ID'], $report['STUDENT2_ID']] as $student_id) {
                $insert_sql = "INSERT INTO DISCIPLINARY_FLAGS
                               (STUDENT_ID, REASON, SEVERITY, RAISED_BY, STATUS)
                               VALUES (:student_id, :reason, 'HIGH', :raised_by, 'RESOLVED')";

                executeQuery($insert_sql, [
                    ':student_id' => $student_id,
                    ':reason' => 'Plagiarism case - Similarity: ' . $report['SIMILARITY_SCORE'] . '%',
                    ':raised_by' => $user['role_id']
                ]);

                $flag_id = getLastInsertId();
            }
        }

        successResponse(null, 'Report updated successfully');

    } catch (Exception $e) {
        errorResponse('Failed to update report: ' . $e->getMessage(), 500);
    }
}
