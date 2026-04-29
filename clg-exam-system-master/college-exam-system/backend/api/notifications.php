<?php
/**
 * Notifications API
 */
require_once __DIR__ . '/../config/db_connect.php';
require_once __DIR__ . '/../config/constants.php';
require_once __DIR__ . '/../middleware/cors.php';
require_once __DIR__ . '/../middleware/jwt_verify.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    handleGetNotifications();
} elseif ($method === 'PUT') {
    handleMarkAsRead();
} else {
    errorResponse('Method not allowed');
}

function handleGetNotifications() {
    $user = requireAuth();
    
    $unread_only = isset($_GET['unread_only']) && $_GET['unread_only'] === 'true';
    
    $sql = "SELECT NOTIF_ID, USER_ID, TITLE, MESSAGE, NOTIF_TYPE, IS_READ, CREATED_AT
            FROM NOTIFICATIONS
            WHERE USER_ID = :user_id";
    
    if ($unread_only) {
        $sql .= " AND IS_READ = 0";
    }
    
    $sql .= " ORDER BY CREATED_AT DESC";
    
    try {
        $stmt = executeQuery($sql, [':user_id' => $user['user_id']]);
        $notifications = fetchAll($stmt);
        
        $count_sql = "SELECT COUNT(*) as UNREAD_COUNT FROM NOTIFICATIONS WHERE USER_ID = :user_id AND IS_READ = 0";
        $count_stmt = executeQuery($count_sql, [':user_id' => $user['user_id']]);
        $count = fetchOne($count_stmt);
        
        $formatted = array_map(function($n) {
            return [
                'id' => (int)$n['NOTIF_ID'],
                'title' => $n['TITLE'],
                'message' => $n['MESSAGE'],
                'type' => $n['NOTIF_TYPE'],
                'is_read' => (int)$n['IS_READ'] === 1,
                'created_at' => $n['CREATED_AT']
            ];
        }, $notifications);
        
        successResponse([
            'notifications' => $formatted,
            'unread_count' => (int)$count['UNREAD_COUNT']
        ]);
        
    } catch (Exception $e) {
        errorResponse('Failed to fetch notifications: ' . $e->getMessage(), 500);
    }
}

function handleMarkAsRead() {
    $user = requireAuth();
    
    $input = json_decode(file_get_contents('php://input'), true);
    $notif_ids = $input['notification_ids'] ?? null;
    
    try {
        if ($notif_ids && is_array($notif_ids)) {
            $placeholders = implode(',', array_fill(0, count($notif_ids), ':id'));
            $sql = "UPDATE NOTIFICATIONS SET IS_READ = 1 
                    WHERE NOTIF_ID IN ($placeholders) AND USER_ID = :user_id";
            
            $params = [':user_id' => $user['user_id']];
            foreach ($notif_ids as $i => $id) {
                $params[":id$i"] = $id;
            }
            
            executeQuery($sql, $params);
        } else {
            $sql = "UPDATE NOTIFICATIONS SET IS_READ = 1 WHERE USER_ID = :user_id";
            executeQuery($sql, [':user_id' => $user['user_id']]);
        }
        
        successResponse(null, 'Notifications marked as read');
        
    } catch (Exception $e) {
        errorResponse('Failed to mark notifications: ' . $e->getMessage(), 500);
    }
}
