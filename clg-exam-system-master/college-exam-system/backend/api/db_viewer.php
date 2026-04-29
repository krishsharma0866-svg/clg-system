<?php
/**
 * Database Viewer API
 * Provides read-only access to database structure and data for Admin panel
 * Supports: table list, schema, row data, SQL schema dump
 */

require_once __DIR__ . '/../config/db_connect.php';
require_once __DIR__ . '/../config/constants.php';
require_once __DIR__ . '/../middleware/cors.php';
require_once __DIR__ . '/../middleware/jwt_verify.php';

// Only allow admin role
$currentUser = jwtVerify();
if ($currentUser['role'] !== ROLE_ADMIN) {
    forbiddenResponse('Only administrators can access the database viewer');
}

$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? 'tables';

if ($method !== 'GET') {
    errorResponse('Method not allowed. Only GET is supported.', 405);
}

switch ($action) {
    case 'tables':
        handleGetTables();
        break;
    case 'schema':
        handleGetSchema();
        break;
    case 'data':
        handleGetTableData();
        break;
    case 'sql_dump':
        handleGetSqlDump();
        break;
    case 'stats':
        handleGetDbStats();
        break;
    case 'search':
        handleSearch();
        break;
    default:
        notFoundResponse('Invalid action. Use: tables, schema, data, sql_dump, stats, search');
}

// ─────────────────────────────────────────────
// ACTION HANDLERS
// ─────────────────────────────────────────────

/**
 * GET /db_viewer.php?action=tables
 * Returns all tables with row counts and column counts
 */
function handleGetTables() {
    try {
        $conn = getDbConnection();

        // Fetch all user-created tables
        $result = $conn->query(
            "SELECT name FROM sqlite_master WHERE type='table' AND name != 'sqlite_sequence' ORDER BY name"
        );

        $tables = [];
        while ($row = $result->fetchArray(SQLITE3_ASSOC)) {
            $tableName = $row['name'];

            // Row count
            $countRow = $conn->querySingle("SELECT COUNT(*) as cnt FROM \"$tableName\"", true);
            $rowCount  = $countRow['cnt'] ?? 0;

            // Column count via PRAGMA
            $colResult  = $conn->query("PRAGMA table_info(\"$tableName\")");
            $columns    = [];
            $colCount   = 0;
            while ($col = $colResult->fetchArray(SQLITE3_ASSOC)) {
                $colCount++;
                $columns[] = [
                    'cid'          => $col['cid'],
                    'name'         => $col['name'],
                    'type'         => $col['type'],
                    'not_null'     => (bool)$col['notnull'],
                    'default'      => $col['dflt_value'],
                    'primary_key'  => (bool)$col['pk'],
                ];
            }

            // Get CREATE SQL
            $createSql = $conn->querySingle(
                "SELECT sql FROM sqlite_master WHERE type='table' AND name='$tableName'"
            );

            $tables[] = [
                'name'         => $tableName,
                'row_count'    => (int)$rowCount,
                'column_count' => $colCount,
                'columns'      => $columns,
                'create_sql'   => $createSql,
            ];
        }

        successResponse([
            'tables'      => $tables,
            'total_count' => count($tables),
        ], 'Tables fetched successfully');

    } catch (Exception $e) {
        errorResponse('Failed to fetch tables: ' . $e->getMessage(), 500);
    }
}

/**
 * GET /db_viewer.php?action=schema&table=USERS
 * Returns full schema for a specific table
 */
function handleGetSchema() {
    $table = $_GET['table'] ?? '';
    if (empty($table)) {
        errorResponse('table parameter is required', 400);
    }

    // Sanitize: only allow alphanumeric + underscore
    if (!preg_match('/^[A-Za-z_][A-Za-z0-9_]*$/', $table)) {
        errorResponse('Invalid table name', 400);
    }

    try {
        $conn = getDbConnection();

        // Verify table exists
        $exists = $conn->querySingle(
            "SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name='$table'"
        );
        if (!$exists) {
            notFoundResponse("Table '$table' not found");
        }

        // Columns
        $colResult = $conn->query("PRAGMA table_info(\"$table\")");
        $columns   = [];
        while ($col = $colResult->fetchArray(SQLITE3_ASSOC)) {
            $columns[] = [
                'cid'         => (int)$col['cid'],
                'name'        => $col['name'],
                'type'        => $col['type'],
                'not_null'    => (bool)$col['notnull'],
                'default'     => $col['dflt_value'],
                'primary_key' => (bool)$col['pk'],
            ];
        }

        // Foreign keys
        $fkResult = $conn->query("PRAGMA foreign_key_list(\"$table\")");
        $foreignKeys = [];
        while ($fk = $fkResult->fetchArray(SQLITE3_ASSOC)) {
            $foreignKeys[] = [
                'id'       => $fk['id'],
                'seq'      => $fk['seq'],
                'table'    => $fk['table'],
                'from'     => $fk['from'],
                'to'       => $fk['to'],
                'on_update'=> $fk['on_update'],
                'on_delete'=> $fk['on_delete'],
            ];
        }

        // Indexes
        $idxResult = $conn->query("PRAGMA index_list(\"$table\")");
        $indexes   = [];
        while ($idx = $idxResult->fetchArray(SQLITE3_ASSOC)) {
            $idxInfoResult = $conn->query("PRAGMA index_info(\"{$idx['name']}\")");
            $idxCols = [];
            while ($ic = $idxInfoResult->fetchArray(SQLITE3_ASSOC)) {
                $idxCols[] = $ic['name'];
            }
            $indexes[] = [
                'name'    => $idx['name'],
                'unique'  => (bool)$idx['unique'],
                'origin'  => $idx['origin'],
                'columns' => $idxCols,
            ];
        }

        // CREATE SQL
        $createSql = $conn->querySingle(
            "SELECT sql FROM sqlite_master WHERE type='table' AND name='$table'"
        );

        // Row count
        $rowCount = $conn->querySingle("SELECT COUNT(*) FROM \"$table\"");

        successResponse([
            'table'        => $table,
            'row_count'    => (int)$rowCount,
            'columns'      => $columns,
            'foreign_keys' => $foreignKeys,
            'indexes'      => $indexes,
            'create_sql'   => $createSql,
        ], 'Schema fetched successfully');

    } catch (Exception $e) {
        errorResponse('Failed to fetch schema: ' . $e->getMessage(), 500);
    }
}

/**
 * GET /db_viewer.php?action=data&table=USERS&page=1&limit=20&order_by=USER_ID&order=ASC
 * Returns paginated rows for a table. Sensitive columns (PASSWORD_HASH, TOKEN_HASH) are masked.
 */
function handleGetTableData() {
    $table   = $_GET['table']    ?? '';
    $page    = max(1, (int)($_GET['page']    ?? 1));
    $limit   = min(100, max(1, (int)($_GET['limit']   ?? 20)));
    $orderBy = $_GET['order_by'] ?? '';
    $order   = strtoupper($_GET['order'] ?? 'ASC') === 'DESC' ? 'DESC' : 'ASC';

    if (empty($table)) {
        errorResponse('table parameter is required', 400);
    }

    if (!preg_match('/^[A-Za-z_][A-Za-z0-9_]*$/', $table)) {
        errorResponse('Invalid table name', 400);
    }

    if (!empty($orderBy) && !preg_match('/^[A-Za-z_][A-Za-z0-9_]*$/', $orderBy)) {
        errorResponse('Invalid order_by column name', 400);
    }

    // Columns to mask for security
    $maskedColumns = ['PASSWORD_HASH', 'TOKEN_HASH'];

    try {
        $conn = getDbConnection();

        // Verify table exists
        $exists = $conn->querySingle(
            "SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name='$table'"
        );
        if (!$exists) {
            notFoundResponse("Table '$table' not found");
        }

        // Total count
        $totalRows = (int)$conn->querySingle("SELECT COUNT(*) FROM \"$table\"");
        $totalPages = (int)ceil($totalRows / $limit);
        $offset     = ($page - 1) * $limit;

        // Get columns for this table
        $colResult  = $conn->query("PRAGMA table_info(\"$table\")");
        $colNames   = [];
        while ($col = $colResult->fetchArray(SQLITE3_ASSOC)) {
            $colNames[] = $col['name'];
        }

        // Build ORDER BY clause
        $orderClause = '';
        if (!empty($orderBy) && in_array($orderBy, $colNames)) {
            $orderClause = "ORDER BY \"$orderBy\" $order";
        } elseif (!empty($colNames)) {
            $orderClause = "ORDER BY \"" . $colNames[0] . "\" $order";
        }

        // Fetch data
        $sql    = "SELECT * FROM \"$table\" $orderClause LIMIT $limit OFFSET $offset";
        $result = $conn->query($sql);
        $rows   = [];

        while ($row = $result->fetchArray(SQLITE3_ASSOC)) {
            // Mask sensitive fields
            foreach ($maskedColumns as $masked) {
                if (array_key_exists($masked, $row)) {
                    $row[$masked] = '••••••••••••••••';
                }
            }
            $rows[] = $row;
        }

        successResponse([
            'table'       => $table,
            'columns'     => $colNames,
            'rows'        => $rows,
            'pagination'  => [
                'page'        => $page,
                'limit'       => $limit,
                'total_rows'  => $totalRows,
                'total_pages' => $totalPages,
                'has_next'    => $page < $totalPages,
                'has_prev'    => $page > 1,
            ],
        ], 'Data fetched successfully');

    } catch (Exception $e) {
        errorResponse('Failed to fetch table data: ' . $e->getMessage(), 500);
    }
}

/**
 * GET /db_viewer.php?action=sql_dump
 * Returns the full SQL CREATE schema for all tables (safe, read-only)
 */
function handleGetSqlDump() {
    try {
        $conn = getDbConnection();

        $result = $conn->query(
            "SELECT name, sql FROM sqlite_master WHERE type='table' AND name != 'sqlite_sequence' ORDER BY name"
        );

        $dump   = [];
        $rawSql = "-- ============================================================\n";
        $rawSql .= "-- College Examination System — SQLite Database Schema\n";
        $rawSql .= "-- Generated: " . date('Y-m-d H:i:s') . "\n";
        $rawSql .= "-- ============================================================\n\n";

        while ($row = $result->fetchArray(SQLITE3_ASSOC)) {
            $tableName = $row['name'];
            $createSql = $row['sql'];

            // Row count
            $rowCount = (int)$conn->querySingle("SELECT COUNT(*) FROM \"$tableName\"");

            // Columns
            $colResult = $conn->query("PRAGMA table_info(\"$tableName\")");
            $columns   = [];
            while ($col = $colResult->fetchArray(SQLITE3_ASSOC)) {
                $columns[] = [
                    'name'        => $col['name'],
                    'type'        => $col['type'],
                    'not_null'    => (bool)$col['notnull'],
                    'primary_key' => (bool)$col['pk'],
                    'default'     => $col['dflt_value'],
                ];
            }

            $dump[] = [
                'table'      => $tableName,
                'row_count'  => $rowCount,
                'columns'    => $columns,
                'create_sql' => $createSql,
            ];

            $rawSql .= "-- Table: $tableName ($rowCount rows)\n";
            $rawSql .= $createSql . ";\n\n";
        }

        // Indexes
        $idxResult = $conn->query(
            "SELECT name, sql FROM sqlite_master WHERE type='index' AND sql IS NOT NULL ORDER BY name"
        );
        $rawSql .= "-- ============================================================\n";
        $rawSql .= "-- INDEXES\n";
        $rawSql .= "-- ============================================================\n\n";
        while ($idx = $idxResult->fetchArray(SQLITE3_ASSOC)) {
            $rawSql .= $idx['sql'] . ";\n";
        }

        successResponse([
            'tables'  => $dump,
            'raw_sql' => $rawSql,
            'total'   => count($dump),
        ], 'SQL dump generated successfully');

    } catch (Exception $e) {
        errorResponse('Failed to generate SQL dump: ' . $e->getMessage(), 500);
    }
}

/**
 * GET /db_viewer.php?action=stats
 * Returns overall database statistics
 */
function handleGetDbStats() {
    try {
        $conn = getDbConnection();

        // All tables
        $result = $conn->query(
            "SELECT name FROM sqlite_master WHERE type='table' AND name != 'sqlite_sequence' ORDER BY name"
        );
        $tableStats = [];
        $totalRows  = 0;
        while ($row = $result->fetchArray(SQLITE3_ASSOC)) {
            $t     = $row['name'];
            $count = (int)$conn->querySingle("SELECT COUNT(*) FROM \"$t\"");
            $totalRows += $count;

            $colResult = $conn->query("PRAGMA table_info(\"$t\")");
            $colCount  = 0;
            while ($colResult->fetchArray()) { $colCount++; }

            $tableStats[] = [
                'table'        => $t,
                'row_count'    => $count,
                'column_count' => $colCount,
            ];
        }

        // Index count
        $indexCount = (int)$conn->querySingle(
            "SELECT COUNT(*) FROM sqlite_master WHERE type='index' AND sql IS NOT NULL"
        );

        // Database file size
        $dbPath   = DB_PATH;
        $fileSize = file_exists($dbPath) ? filesize($dbPath) : 0;

        // Role distribution
        $roleResult = $conn->query("SELECT ROLE, COUNT(*) as cnt FROM USERS GROUP BY ROLE ORDER BY cnt DESC");
        $roleStats  = [];
        while ($r = $roleResult->fetchArray(SQLITE3_ASSOC)) {
            $roleStats[] = ['role' => $r['ROLE'], 'count' => (int)$r['cnt']];
        }

        // Recent registrations (last 7 days)
        $recentUsers = (int)$conn->querySingle(
            "SELECT COUNT(*) FROM USERS WHERE CREATED_AT >= datetime('now', '-7 days')"
        );

        // Active sessions
        $activeSessions = (int)$conn->querySingle(
            "SELECT COUNT(*) FROM SESSIONS WHERE EXPIRES_AT > datetime('now')"
        );

        successResponse([
            'overview' => [
                'total_tables'    => count($tableStats),
                'total_rows'      => $totalRows,
                'total_indexes'   => $indexCount,
                'db_size_bytes'   => $fileSize,
                'db_size_human'   => formatFileSize($fileSize),
                'recent_users_7d' => $recentUsers,
                'active_sessions' => $activeSessions,
            ],
            'table_stats' => $tableStats,
            'role_stats'  => $roleStats,
        ], 'Stats fetched successfully');

    } catch (Exception $e) {
        errorResponse('Failed to fetch stats: ' . $e->getMessage(), 500);
    }
}

/**
 * GET /db_viewer.php?action=search&table=USERS&q=admin&column=EMAIL
 * Simple text search within a column of a table
 */
function handleSearch() {
    $table  = $_GET['table']  ?? '';
    $query  = $_GET['q']      ?? '';
    $column = $_GET['column'] ?? '';
    $limit  = min(50, max(1, (int)($_GET['limit'] ?? 20)));

    if (empty($table) || empty($query)) {
        errorResponse('table and q (search query) parameters are required', 400);
    }

    if (!preg_match('/^[A-Za-z_][A-Za-z0-9_]*$/', $table)) {
        errorResponse('Invalid table name', 400);
    }

    if (!empty($column) && !preg_match('/^[A-Za-z_][A-Za-z0-9_]*$/', $column)) {
        errorResponse('Invalid column name', 400);
    }

    // Blocked sensitive columns
    $blockedColumns = ['PASSWORD_HASH', 'TOKEN_HASH'];
    if (in_array(strtoupper($column), $blockedColumns)) {
        errorResponse('Search on this column is not permitted', 403);
    }

    $maskedColumns = ['PASSWORD_HASH', 'TOKEN_HASH'];

    try {
        $conn = getDbConnection();

        // Verify table
        $exists = $conn->querySingle(
            "SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name='$table'"
        );
        if (!$exists) {
            notFoundResponse("Table '$table' not found");
        }

        // Get columns
        $colResult = $conn->query("PRAGMA table_info(\"$table\")");
        $colNames  = [];
        while ($col = $colResult->fetchArray(SQLITE3_ASSOC)) {
            $colNames[] = $col['name'];
        }

        // Build WHERE clause
        $safeQuery = SQLite3::escapeString($query);
        if (!empty($column) && in_array($column, $colNames)) {
            $where = "WHERE CAST(\"$column\" AS TEXT) LIKE '%$safeQuery%'";
        } else {
            // Search all text-compatible columns (exclude sensitive)
            $searchCols = array_filter($colNames, function($c) use ($blockedColumns) {
                return !in_array(strtoupper($c), $blockedColumns);
            });
            if (empty($searchCols)) {
                errorResponse('No searchable columns in this table', 400);
            }
            $conditions = array_map(fn($c) => "CAST(\"$c\" AS TEXT) LIKE '%$safeQuery%'", $searchCols);
            $where      = 'WHERE ' . implode(' OR ', $conditions);
        }

        $sql    = "SELECT * FROM \"$table\" $where LIMIT $limit";
        $result = $conn->query($sql);
        $rows   = [];

        while ($row = $result->fetchArray(SQLITE3_ASSOC)) {
            foreach ($maskedColumns as $m) {
                if (array_key_exists($m, $row)) {
                    $row[$m] = '••••••••••••••••';
                }
            }
            $rows[] = $row;
        }

        // Count total matches
        $countSql  = "SELECT COUNT(*) FROM \"$table\" $where";
        $totalMatches = (int)$conn->querySingle($countSql);

        successResponse([
            'table'         => $table,
            'query'         => $query,
            'column'        => $column ?: 'all',
            'columns'       => $colNames,
            'rows'          => $rows,
            'total_matches' => $totalMatches,
            'showing'       => count($rows),
        ], 'Search completed');

    } catch (Exception $e) {
        errorResponse('Search failed: ' . $e->getMessage(), 500);
    }
}

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────

function formatFileSize(int $bytes): string {
    if ($bytes >= 1073741824) return round($bytes / 1073741824, 2) . ' GB';
    if ($bytes >= 1048576)    return round($bytes / 1048576, 2) . ' MB';
    if ($bytes >= 1024)       return round($bytes / 1024, 2) . ' KB';
    return $bytes . ' B';
}
