<?php

// Adjust this path to point to where your .env file lives relative to routing.php
loadEnv(__DIR__ . '/../.env');

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Parses a `.env` file and populates environment variables (`putenv`, `$_ENV`, `$_SERVER`) if not already defined.
 *
 * @param string $filePath Absolute path to the `.env` file.
 * @return void
 */
function loadEnv(string $filePath): void {
    if (!file_exists($filePath)) {
        return;
    }

    $lines = file($filePath, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    foreach ($lines as $line) {
        // Skip comment lines
        $line = trim($line);
        if ($line === '' || str_starts_with($line, '#')) {
            continue;
        }

        // Split into key and value by the first '='
        if (strpos($line, '=') !== false) {
            list($name, $value) = explode('=', $line, 2);
            $name = trim($name);
            $value = trim($value);

            // Remove surrounding quotes (single or double) if present
            if (preg_match('/^"(.*)"$/', $value, $matches) || preg_match("/^'(.*)'$/", $value, $matches)) {
                $value = $matches[1];
            }

            // Set environment variables if not already defined
            if (!array_key_exists($name, $_SERVER) && !array_key_exists($name, $_ENV)) {
                putenv("$name=$value");
                $_ENV[$name] = $value;
                $_SERVER[$name] = $value;
            }
        }
    }
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Returns a lazily initialized, shared PDO (PHP Data Object) MySQL connection configured from environment variables with exception error mode.
 *
 * @return PDO Shared database connection instance.
 * @throws PDOException If connecting to the database fails.
 */
function getPDO(): PDO {
    static $pdo = null;
    if ($pdo === null) {
        $host = getenv('DB_HOST_CALENDAR') ?: 'localhost';
        $db   = getenv('DB_NAME_CALENDAR') ?: 'calendar';
        $user = getenv('DB_USER_CALENDAR') ?: 'root';
        $pass = getenv('DB_PASS_CALENDAR') !== false ? getenv('DB_PASS_CALENDAR') : '';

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

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Executes a callback within a database transaction, transparently participating in an already active outer transaction if nested.
 *
 * @param PDO $pdo Active PDO connection.
 * @param callable $callback Closure receiving `$pdo` and performing transactional queries.
 * @return mixed Whatever value `$callback` returns.
 * @throws Throwable Re-throws any error or exception after rolling back an outer transaction.
 */
function runInTransaction(PDO $pdo, callable $callback) {
    $isNested = $pdo->inTransaction();
    if (!$isNested) {
        $pdo->beginTransaction();
    }
    try {
        $result = $callback($pdo);
        if (!$isNested) {
            $pdo->commit();
        }
        return $result;
    } catch (Throwable $e) {
        if (!$isNested && $pdo->inTransaction()) {
            $pdo->rollBack();
        }
        throw $e;
    }
}

?>