<?php

/**
 * Fetches all language setting related in a single query batch.
 * 
 * Automatically decrypts event descriptions before returning.
 *
 * @return array{events: array, dateRanges: array, orderings: array, eventTypes: array} Associative array of calendar data.
 * @throws PDOException If a database query fails.
 * @throws Exception If description decryption fails.
 */
function getLanguageSettings(): array {
    $pdo = getPDO();

    // 1. Get the selected user language
    $userLanguage = $pdo->query(
        "SELECT *
         FROM language
         WHERE selected = 1"
    )->fetchAll(PDO::FETCH_ASSOC);

    // 2. Get all dictionary entries
    $dictionary = $pdo->query(
        "SELECT * FROM dictionary"
    )->fetchAll(PDO::FETCH_ASSOC);

    return [
        'userLanguage' => $userLanguage,
        'dictionary' => $dictionary
    ];
}

/**
 * Updates the selected application language in the language table.
 *
 * @param array $postData Contains 'language' (e.g. 'en' or 'de').
 * @return void
 * @throws Exception If the language is missing or does not exist in the table.
 */
function updateLanguage(array $postData): void {
    $language = trim($postData['language'] ?? '');

    if (empty($language)) {
        throw new Exception("Language cannot be empty.");
    }

    $pdo = getPDO();
    $pdo->beginTransaction();

    try {
        $stmtCheck = $pdo->prepare(
            "SELECT COUNT(*) FROM language WHERE user_language = :lang"
        );
        $stmtCheck->execute([':lang' => $language]);

        if ((int)$stmtCheck->fetchColumn() === 0) {
            throw new Exception("Unsupported language: '$language'.");
        }

        $pdo->exec("UPDATE language SET selected = 0");

        $stmtSelect = $pdo->prepare(
            "UPDATE language SET selected = 1 WHERE user_language = :lang"
        );
        $stmtSelect->execute([':lang' => $language]);

        $pdo->commit();
    } catch (Exception $e) {
        $pdo->rollBack();
        throw $e;
    }
}

/**
 * Custom function to parse and load a .env file into environment variables during developement. Can 
 *
 * @param string $filePath Absolute path to the .env file.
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

/**
 * Generates and retrieves a CSRF token for the current session.
 */
function getCsrfToken(): string {
    if (session_status() === PHP_SESSION_NONE) {
        session_start();
    }
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

?>