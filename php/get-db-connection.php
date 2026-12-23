<?php
// Get PDO (PHP Data Objects) connection
function getPDO(): PDO {
    static $pdo = null;
    if ($pdo === null) {
        $host = getenv('DB_HOST_CALENDAR') ?: 'localhost';
        $db   = getenv('DB_NAME_CALENDAR') ?: 'calendar';
        $user = getenv('DB_USER_CALENDAR') ?: 'root';
        $pass = getenv('DB_PASS_CALENDAR') !== false ? getenv('DB_PASS') : '';

        // Data Source Name
        $dsn = "mysql:host={$host};dbname={$db};charset=utf8mb4";

        $pdo = new PDO(
            $dsn,
            $user,
            $pass,
            [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]
        );
    }
    return $pdo;
}
?>