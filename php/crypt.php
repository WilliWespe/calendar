<?php
require_once 'get-db-connection.php';

/* ---------------------------------------------------------------------------------------------------------------------- */

/**
 * Encrypts a plaintext event description using AES-256-CBC with a random 16-byte IV.
 *
 * @param string $plaintext Plaintext description to encrypt.
 * @return string Base64-encoded concatenation of the IV and raw ciphertext.
 * @throws Exception If the encryption key is invalid/missing or OpenSSL encryption fails.
 */
function encryptDescription(string $plaintext): string {
    $key = getEncryptionKey();

    $iv = openssl_random_pseudo_bytes(16); // 16 bytes for AES
    $ciphertext = openssl_encrypt(
        $plaintext,
        'AES-256-CBC',
        $key,
        OPENSSL_RAW_DATA,
        $iv
    );
    if ($ciphertext === false) {
        throw new Exception("Encryption failed: " . openssl_error_string());
    }
    return base64_encode($iv . $ciphertext);
}

/* ---------------------------------------------------------------------------------------------------------------------- */

/**
 * Decrypts a base64-encoded AES-256-CBC event description previously created by `encryptDescription()`.
 *
 * @param string $encrypted Base64-encoded (IV + ciphertext) string from the database.
 * @return string Decrypted plaintext description.
 * @throws Exception If the encryption key is invalid/missing, base64 decoding fails, or OpenSSL decryption fails.
 */
function decryptDescription(string $encrypted): string {
    $key = getEncryptionKey();

    $data = base64_decode($encrypted);
    if ($data === false) {
        throw new Exception("Invalid base64 encoding.");
    }

    $iv = substr($data, 0, 16);
    $ciphertext = substr($data, 16);
    $plaintext = openssl_decrypt(
        $ciphertext,
        'AES-256-CBC',
        $key,
        OPENSSL_RAW_DATA,
        $iv
    );
    if ($plaintext === false) {
        throw new Exception("Decryption failed: " . openssl_error_string());
    }
    return $plaintext;
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Retrieves and validates the AES-256 encryption key from the `ENCRYPTION_KEY_CALENDAR` environment variable.
 *
 * @return string Validated encryption key (at least 32 bytes).
 * @throws Exception If the environment variable is missing or shorter than 32 bytes.
 */
function getEncryptionKey(): string {
    $key = getenv('ENCRYPTION_KEY_CALENDAR');
    if (empty($key)) {
        throw new Exception("ENCRYPTION_KEY_CALENDAR environment variable is not set.");
    }
    if (strlen($key) < 32) {
        throw new Exception("ENCRYPTION_KEY_CALENDAR must be at least 32 bytes (256 bits).");
    }
    return $key;
}

?>