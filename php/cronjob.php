<?php

declare(strict_types=1);

// Prevent public web requests from triggering reminder emails.
// If your hoster runs cronjobs via HTTP instead of CLI, replace this check
// with a secret token check (e.g. comparing $_GET['token'] against getenv('CRON_SECRET_CALENDAR')).
if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit('Forbidden: CLI access only.');
}

require_once __DIR__ . '/get-db-connection.php';
require_once __DIR__ . '/crypt.php';
require_once __DIR__ . '/event-and-date-crud.php';
require_once __DIR__ . '/helper-functions.php';

date_default_timezone_set(getenv('APP_TIMEZONE_CALENDAR') ?: 'Europe/Berlin');

// Match behavior flags:
// - MATCH_YEAR = true matches exact YYYY-MM-DD dates (set to false to match MM-DD across all years).
// - NOTIFY_ONLY_START_AND_END = true triggers only on start_date / end_date of multi-day ranges (same as the old cronjob).
const MATCH_YEAR = true;
const NOTIFY_ONLY_START_AND_END = true;

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Checks whether a date range triggers a notification for the given target date.
 *
 * @param string $startDate Inclusive range start date in "YYYY-MM-DD" format.
 * @param string $endDate Inclusive range end date in "YYYY-MM-DD" format.
 * @param DateTimeImmutable $today Target date to evaluate against.
 * @param bool $matchYear Whether the year must match (`true`) or only month and day (`false`).
 * @param bool $notifyOnlyStartAndEnd Whether multi-day ranges trigger only on start/end dates (`true`) or every covered day (`false`).
 * @return bool True if the date range triggers a notification for `$today`.
 * @throws Exception If `$startDate` or `$endDate` cannot be parsed as valid dates.
 */
function rangeMatchesDate(
    string $startDate,
    string $endDate,
    DateTimeImmutable $today,
    bool $matchYear,
    bool $notifyOnlyStartAndEnd
): bool {
    $start = new DateTimeImmutable($startDate);
    $end = new DateTimeImmutable($endDate);

    if ($matchYear) {
        $todayYmd = $today->format('Y-m-d');
        if ($notifyOnlyStartAndEnd) {
            return $start->format('Y-m-d') === $todayYmd || $end->format('Y-m-d') === $todayYmd;
        }
        return $todayYmd >= $start->format('Y-m-d') && $todayYmd <= $end->format('Y-m-d');
    }

    $todayMd = $today->format('m-d');
    if ($notifyOnlyStartAndEnd) {
        return $start->format('m-d') === $todayMd || $end->format('m-d') === $todayMd;
    }

    // Check every day in the range (capped at 366 days so multi-year ranges can't loop excessively)
    $cursor = $start;
    for ($step = 0; $step < 366 && $cursor <= $end; $step++) {
        if ($cursor->format('m-d') === $todayMd) {
            return true;
        }
        $cursor = $cursor->modify('+1 day');
    }

    return false;
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Loads all calendar data via existing helpers, filters today's notifiable events in their configured day order, and sends the reminder email.
 *
 * @return void
 * @throws PDOException If a database query fails.
 * @throws Exception If description decryption fails or a date range cannot be parsed.
 * @throws RuntimeException If mail environment variables are missing or sending the email fails.
 */
function checkForCurrentEvent(): void {
    $data = getAllCalendarData(); // Reuses PDO, .env config, and decryptDescription()

    // Index only events that have mail notifications enabled
    $notifiableEvents = [];
    foreach ($data['events'] as $event) {
        if ((int)$event['include_event_in_mail'] === 1) {
            $notifiableEvents[$event['event_id']] = $event;
        }
    }

    if (empty($notifiableEvents)) {
        return;
    }

    $today = new DateTimeImmutable('today');
    $month = (int)$today->format('n');
    $day = (int)$today->format('j');

    // Deduplicate by event_id so an event with multiple ranges hitting today is listed once
    $matchedEvents = [];
    foreach ($data['eventDateRanges'] as $range) {
        $eventId = $range['event_id'];
        if (!isset($notifiableEvents[$eventId]) || isset($matchedEvents[$eventId])) {
            continue;
        }

        if (rangeMatchesDate(
            $range['start_date'],
            $range['end_date'],
            $today,
            MATCH_YEAR,
            NOTIFY_ONLY_START_AND_END
        )) {
            $matchedEvents[$eventId] = $notifiableEvents[$eventId];
        }
    }

    if (empty($matchedEvents)) {
        return;
    }

    // Apply the same per-day ordering used in the calendar UI
    $positionsByEventId = [];
    foreach ($data['orderings'] as $ordering) {
        if ((int)$ordering['month'] === $month && (int)$ordering['day'] === $day) {
            $positionsByEventId[$ordering['event_id']] = (int)$ordering['position'];
        }
    }

    $orderedEvents = array_values($matchedEvents);
    usort($orderedEvents, static function (array $a, array $b) use ($positionsByEventId): int {
        $posA = $positionsByEventId[$a['event_id']] ?? PHP_INT_MAX;
        $posB = $positionsByEventId[$b['event_id']] ?? PHP_INT_MAX;
        return $posA <=> $posB;
    });

    $formattedLines = array_map(static function (array $event): string {
        $safeText = htmlspecialchars($event['event_description'], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        return nl2br($safeText);
    }, $orderedEvents);

    $msg = '<br>' . implode('<br>', $formattedLines);

    // Respect the selected UI language from the database
    $languageSettings = getLanguageSettings();
    $lang = $languageSettings['userLanguage'][0]['user_language'] ?? 'de';

    sendMail($msg, $lang);
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Sends the daily reminder HTML email using recipient and sender addresses configured in `.env`.
 *
 * @param string $msg Pre-formatted HTML snippet containing the reminder items to include in the email body.
 * @param string $lang Active UI language code (e.g. "de" or "en") used to select the email subject and intro text.
 * @return void
 * @throws RuntimeException If `MAIL_TO_CALENDAR` or `MAIL_FROM_CALENDAR` is unset, or if `mail()` fails.
 */
function sendMail(string $msg, string $lang = 'de'): void {
    $recipient = getenv('MAIL_TO_CALENDAR') ?: '';
    $sender = getenv('MAIL_FROM_CALENDAR') ?: '';

    if ($recipient === '' || $sender === '') {
        throw new RuntimeException('MAIL_TO_CALENDAR and MAIL_FROM_CALENDAR must be set in .env.');
    }

    if ($lang === 'en') {
        $subject = 'Important Reminder!';
        $intro = "Don't forget the following today:";
    } else {
        $subject = 'Wichtige Erinnerung!';
        $intro = 'Heute darfst du folgendes nicht vergessen:';
    }

    $encodedSubject = '=?UTF-8?B?' . base64_encode($subject) . '?=';
    $headers = implode("\r\n", [
        'From: ' . $sender,
        'MIME-Version: 1.0',
        'Content-Type: text/html; charset=UTF-8',
    ]);

    $body = "{$intro} <br><b style='color:red;'>{$msg}</b>";

    $sent = mail($recipient, $encodedSubject, $body, $headers);
    if (!$sent) {
        throw new RuntimeException('Message could not be sent.');
    }

    echo "Message sent successfully...\n";
}

/* ---------------------------------------------------------------------------------------------------------------- */

try {
    checkForCurrentEvent();
} catch (Throwable $e) {
    fwrite(STDERR, 'Cronjob error: ' . $e->getMessage() . "\n");
    exit(1);
}

?>