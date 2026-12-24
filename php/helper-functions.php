<?php

/**
 * Fetches the currently selected user language and all translation rows from the `dictionary` table.
 *
 * @return array{userLanguage: array, dictionary: array} Selected language record(s) and dictionary entries.
 * @throws PDOException If a database query fails.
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

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Updates the active application language in the `language` table inside a transaction.
 *
 * @param array $postData POST payload containing `language` (e.g. "en" or "de").
 * @return void
 * @throws Exception If the language code is empty or not present in the `language` table.
 */
function updateLanguage(array $postData): void {
    $language = trim($postData['language'] ?? '');

    if (empty($language)) {
        throw new Exception("Language cannot be empty.");
    }

    runInTransaction(getPDO(), function (PDO $pdo) use ($language) {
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
    });
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Starts the PHP session if needed and returns the session's CSRF token, generating a new 64-char hex token on first call.
 *
 * @return string Active session CSRF token.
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

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Trims and validates an optional hex color string, stripping any leading '#' and returning lowercase 6-digit hex.
 *
 * @param string|null $rawColor Raw hex color input (with or without '#'), or null/empty.
 * @return string|null Lowercase 6-character hex string, or null if input is empty.
 * @throws Exception If a non-empty value is not a valid 6-character hexadecimal color.
 */
function normalizeHexColor(?string $rawColor): ?string {
    $trimmed = trim($rawColor ?? '');
    if ($trimmed === '') {
        return null;
    }
    $hex = ltrim($trimmed, '#');
    if (!preg_match('/^[0-9a-fA-F]{6}$/', $hex)) {
        throw new Exception("Invalid hex color format.");
    }
    return strtolower($hex);
}

?>