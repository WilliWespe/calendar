<?php

// A database connection is required to run the here implemented functions
require_once 'get-db-connection.php';

/* ---------------------------------------------------------------------------------------------------------------------- */

/**
 * Creates a new event and optionally attaches and reconciles its initial date range(s) within a transaction.
 *
 * @param array $postData POST payload containing `eventData` (array) and optional `eventDateRanges` (array of start/end pairs).
 * @return string Newly generated `event_id` UUID.
 * @throws Exception If required fields are missing, dates/colors are invalid, or a database error occurs.
 */
function addEvent(array $postData): string {
    $eventData = $postData['eventData'] ?? [];
    $eventDateRanges = $postData['eventDateRanges'] ?? null;

    return runInTransaction(getPDO(), function (PDO $pdo) use ($eventData, $eventDateRanges) {
        $params = prepareEventData($eventData);
        $eventId = $pdo->query("SELECT UUID()")->fetchColumn();

        $stmt = $pdo->prepare(
            "INSERT INTO events (event_id, event_description, event_type, event_dot_color, include_event_in_mail)
             VALUES (:event_id, :event_description, :event_type, :event_dot_color, :include_event_in_mail)"
        );
        $stmt->execute($params + [':event_id' => $eventId]);

        if ($eventDateRanges !== null) {
            foreach ($eventDateRanges as $range) {
                if (!isset($range['start'])) {
                    throw new Exception("Date range must include 'start'");
                }
                $start = $range['start'];
                $end = $range['end'] ?? $start;

                addDateToEvent([
                    'eventId' => $eventId,
                    'startDate' => $start,
                    'endDate' => $end
                ]);
            }
        }

        return $eventId;
    });
}

/* ---------------------------------------------------------------------------------------------------------------------- */

/**
 * Deletes an event and all cascading date ranges and orderings by its UUID.
 *
 * @param array $postData POST payload containing `eventId` (string UUID).
 * @return void
 * @throws Exception If `eventId` is missing or no matching event exists.
 */
function deleteEvent(array $postData): void {
    $eventId = $postData['eventId'] ?? '';

    if (empty($eventId)) {
        throw new Exception("No eventId passed");
    }

    runInTransaction(getPDO(), function (PDO $pdo) use ($eventId) {
        $stmt = $pdo->prepare("DELETE FROM events WHERE event_id = :event_id");
        $stmt->execute([':event_id' => $eventId]);

        if ($stmt->rowCount() === 0) {
            throw new Exception("Event not found");
        }
    });
}

/* ---------------------------------------------------------------------------------------------------------------------- */

/**
 * Updates an existing event's encrypted description, event type, dot color, and mail notification flag.
 *
 * @param array $postData POST payload containing `eventId` (string UUID) and `eventData` (array).
 * @return void
 * @throws Exception If `eventId` is missing or `eventData` fails validation.
 */
function editEvent(array $postData): void {
    $eventId = $postData['eventId'] ?? '';
    $eventData = $postData['eventData'] ?? [];

    if (empty($eventId)) {
        throw new Exception("Missing eventId.");
    }

    $params = prepareEventData($eventData);
    $pdo = getPDO();

    $stmt = $pdo->prepare(
        "UPDATE events 
        SET event_description = :event_description,
            event_type = :event_type,
            event_dot_color = :event_dot_color,
            include_event_in_mail = :include_event_in_mail
        WHERE event_id = :event_id"
    );
    $stmt->execute($params + [':event_id' => $eventId]);

    // Note: We don't throw an error on rowCount() === 0 because that just means 
    // the user clicked "save" without actually changing any data.
}

/* ---------------------------------------------------------------------------------------------------------------------- */

/**
 * Adds a new date range to an existing event and reconciles overlapping/adjacent ranges and per-day orderings.
 *
 * @param array $postData POST payload containing `eventId`, `startDate` ("YYYY-MM-DD"), and optional `endDate` ("YYYY-MM-DD").
 * @return void
 * @throws Exception If parameters are missing, dates are inverted, or the exact range already exists.
 */
function addDateToEvent(array $postData): void {
    $eventId = $postData['eventId'] ?? '';
    $startDate = $postData['startDate'] ?? '';
    $endDate = !empty($postData['endDate']) ? $postData['endDate'] : null;

    if (empty($eventId) || empty($startDate)) {
        throw new Exception("Missing required eventId or startDate.");
    }

    runInTransaction(getPDO(), function (PDO $pdo) use ($eventId, $startDate, $endDate) {
        $newStart = new DateTime($startDate);
        $newEnd = $endDate ? new DateTime($endDate) : clone $newStart;

        if ($newStart > $newEnd) {
            throw new Exception("Start date must be <= end date");
        }

        $stmt = $pdo->prepare(
            "SELECT EXISTS(
                SELECT 1 FROM event_date_ranges
                WHERE event_id = :event_id AND start_date = :start_date AND end_date = :end_date
            )"
        );
        $stmt->execute([
            ':event_id'   => $eventId,
            ':start_date' => $newStart->format('Y-m-d'),
            ':end_date'   => $newEnd->format('Y-m-d')
        ]);

        if ((bool) $stmt->fetchColumn()) {
            throw new Exception(
                "Date Range from '{$newStart->format('Y-m-d')}' to '{$newEnd->format('Y-m-d')}' " .
                "already exists for event id '$eventId'"
            );
        }

        // 1. Insert the raw unmerged range
        $rangeId = $pdo->query("SELECT UUID()")->fetchColumn();
        $stmtInsert = $pdo->prepare(
            "INSERT INTO event_date_ranges (range_id, event_id, start_date, end_date)
             VALUES (:range_id, :event_id, :start_date, :end_date)"
        );
        $stmtInsert->execute([
            ':range_id'   => $rangeId,
            ':event_id'   => $eventId,
            ':start_date' => $newStart->format('Y-m-d'),
            ':end_date'   => $newEnd->format('Y-m-d')
        ]);

        // 2. Centralized merge and order synchronization
        reconcileEventRangesAndOrdering($eventId, $pdo);
    });
}

/* ---------------------------------------------------------------------------------------------------------------------- */

/**
 * Updates an existing date range's bounds and reconciles the parent event's merged ranges and orderings.
 *
 * @param array $postData POST payload containing `rangeId`, `eventId`, `startDate`, and `endDate`.
 * @return void
 * @throws Exception If required parameters are missing or `startDate` is after `endDate`.
 */
function editEventDateRange(array $postData): void {
    $rangeId = $postData['rangeId'] ?? '';
    $eventId = $postData['eventId'] ?? '';
    $startDate = $postData['startDate'] ?? '';
    $endDate = $postData['endDate'] ?? '';

    if (empty($rangeId) || empty($eventId) || empty($startDate) || empty($endDate)) {
        throw new Exception("Missing parameters for editing date range.");
    }

    if (new DateTime($startDate) > new DateTime($endDate)) {
        throw new Exception("Start date must be <= end date");
    }

    runInTransaction(getPDO(), function (PDO $pdo) use ($rangeId, $eventId, $startDate, $endDate) {
        $stmt = $pdo->prepare(
            "UPDATE event_date_ranges 
             SET start_date = :start, end_date = :end 
             WHERE range_id = :range_id AND event_id = :event_id"
        );
        $stmt->execute([
            ':start'    => $startDate,
            ':end'      => $endDate,
            ':range_id' => $rangeId,
            ':event_id' => $eventId
        ]);

        reconcileEventRangesAndOrdering($eventId, $pdo);
    });
}

/* ---------------------------------------------------------------------------------------------------------------------- */

/**
 * Deletes a specific date range from an event and reconciles orphaned day orderings.
 *
 * @param array $postData POST payload containing `rangeId` and `eventId`.
 * @return void
 * @throws Exception If required parameters are missing or a database error occurs.
 */
function deleteEventDateRange(array $postData): void {
    $rangeId = $postData['rangeId'] ?? '';
    $eventId = $postData['eventId'] ?? '';

    if (empty($rangeId) || empty($eventId)) {
        throw new Exception("Missing parameters for deleting date range.");
    }

    runInTransaction(getPDO(), function (PDO $pdo) use ($rangeId, $eventId) {
        $stmt = $pdo->prepare(
            "DELETE FROM event_date_ranges 
             WHERE range_id = :range_id AND event_id = :event_id"
        );
        $stmt->execute([
            ':range_id' => $rangeId,
            ':event_id' => $eventId
        ]);

        reconcileEventRangesAndOrdering($eventId, $pdo);
    });
}

/* ---------------------------------------------------------------------------------------------------------------------- */

/**
 * Creates a new unique event type with an optional 6-character hex background color.
 *
 * @param array $postData POST payload containing `eventType` (string) and optional `eventBackgroundColor` (hex string).
 * @return string Newly generated `event_type_id` UUID.
 * @throws Exception If the name is empty, already exists, or the hex color is invalid.
 */
function addEventType(array $postData): string {
    $eventType = trim($postData['eventType'] ?? '');
    $eventTypeBackgroundColor = normalizeHexColor($postData['eventBackgroundColor'] ?? null);

    if (empty($eventType)) {
        throw new Exception("Event type cannot be empty.");
    }

    return runInTransaction(getPDO(), function (PDO $pdo) use ($eventType, $eventTypeBackgroundColor) {
        $stmt = $pdo->prepare("SELECT event_type_id FROM event_types WHERE event_type = :event_type");
        $stmt->execute([':event_type' => $eventType]);
        $existingId = $stmt->fetchColumn();

        if ($existingId) {
            throw new Exception("Event type '$eventType' already exists. ID: $existingId");
        }

        $eventTypeId = $pdo->query("SELECT UUID()")->fetchColumn();

        $stmtInsert = $pdo->prepare(
            "INSERT INTO event_types (event_type_id, event_type, event_type_background_color)
             VALUES (:event_type_id, :event_type, :event_type_background_color)"
        );
        $stmtInsert->execute([
            ':event_type_id'               => $eventTypeId,
            ':event_type'                  => $eventType,
            ':event_type_background_color' => $eventTypeBackgroundColor
        ]);

        return $eventTypeId;
    });
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Updates an existing event type's name and optional background color while enforcing unique names.
 *
 * @param array $postData POST payload containing `eventTypeId`, `eventType`, and optional `eventBackgroundColor`.
 * @return void
 * @throws Exception If required inputs are empty, the color is invalid, or the new name conflicts with another type.
 */
function editEventType(array $postData): void {
    $eventTypeId = trim($postData['eventTypeId'] ?? '');
    $eventType = trim($postData['eventType'] ?? '');
    $eventTypeBackgroundColor = normalizeHexColor($postData['eventBackgroundColor'] ?? null);

    if (empty($eventTypeId) || empty($eventType)) {
        throw new Exception("Event type ID and name cannot be empty.");
    }

    runInTransaction(getPDO(), function (PDO $pdo) use ($eventTypeId, $eventType, $eventTypeBackgroundColor) {
        $stmtCheck = $pdo->prepare(
            "SELECT event_type_id FROM event_types
             WHERE event_type = :event_type AND event_type_id != :event_type_id"
        );
        $stmtCheck->execute([
            ':event_type'    => $eventType,
            ':event_type_id' => $eventTypeId
        ]);

        if ($stmtCheck->fetchColumn()) {
            throw new Exception("Event type '$eventType' already exists.");
        }

        $stmtUpdate = $pdo->prepare(
            "UPDATE event_types
             SET event_type = :event_type,
                 event_type_background_color = :event_type_background_color
             WHERE event_type_id = :event_type_id"
        );
        $stmtUpdate->execute([
            ':event_type'                  => $eventType,
            ':event_type_background_color' => $eventTypeBackgroundColor,
            ':event_type_id'               => $eventTypeId
        ]);
    });
}

/* ---------------------------------------------------------------------------------------------------------------------- */

/**
 * Deletes an event type only if no events currently reference it.
 *
 * @param array $postData POST payload containing `eventTypeId` (string UUID).
 * @return void
 * @throws Exception If `eventTypeId` is missing, still referenced by events, or not found.
 */
function deleteEventType(array $postData): void {
    $eventTypeId = trim($postData['eventTypeId'] ?? '');

    if (empty($eventTypeId)) {
        throw new Exception("Missing eventTypeId.");
    }

    runInTransaction(getPDO(), function (PDO $pdo) use ($eventTypeId) {
        $stmtUsage = $pdo->prepare(
            "SELECT COUNT(*) FROM events WHERE event_type = :event_type_id"
        );
        $stmtUsage->execute([':event_type_id' => $eventTypeId]);
        $usageCount = (int)$stmtUsage->fetchColumn();

        if ($usageCount > 0) {
            throw new Exception(
                "This event type cannot be deleted because it is currently used by $usageCount event(s). " .
                "Please change the event type of those events or delete them first."
            );
        }

        $stmtDelete = $pdo->prepare(
            "DELETE FROM event_types WHERE event_type_id = :event_type_id"
        );
        $stmtDelete->execute([':event_type_id' => $eventTypeId]);

        if ($stmtDelete->rowCount() === 0) {
            throw new Exception("Event type not found.");
        }
    });
}

/* ---------------------------------------------------------------------------------------------------------------------- */

/**
 * Swaps an event's ordering position on a given month/day with its adjacent neighbor (-1 up, +1 down).
 *
 * @param array $postData POST payload containing `eventId` (string), `month` (1-12), `day` (1-31), and `change` (-1 or 1).
 * @return void
 * @throws Exception If parameters are missing/invalid or the event has no ordering record on that date.
 */
function changeEventPosition(array $postData): void {
    $eventId = $postData['eventId'] ?? '';
    $month = (int)($postData['month'] ?? 0);
    $day = (int)($postData['day'] ?? 0);
    $change = (int)($postData['change'] ?? 0); // Expected: 1 (move down) or -1 (move up)

    if (empty($eventId) || empty($month) || empty($day) || empty($change)) {
        throw new Exception("Missing required parameters for position change.");
    }

    if ($change !== 1 && $change !== -1) {
        throw new Exception("Change must be exactly +1 or -1.");
    }

    runInTransaction(getPDO(), function (PDO $pdo) use ($eventId, $month, $day, $change) {
        // 1. Get current position of the target event
        $stmtCurrent = $pdo->prepare(
            "SELECT position FROM event_ordering
             WHERE event_id = :event_id AND month = :month AND day = :day FOR UPDATE"
        );
        $stmtCurrent->execute([
            ':event_id' => $eventId,
            ':month'    => $month,
            ':day'      => $day
        ]);
        $currentPosRaw = $stmtCurrent->fetchColumn();

        if ($currentPosRaw === false) {
            throw new Exception("Event ordering not found for this date.");
        }
        $currentPos = (int)$currentPosRaw;

        // 2. Find the next smaller (-1) or next bigger (+1) position on the same day
        if ($change === -1) {
            $stmtNeighbor = $pdo->prepare(
                "SELECT event_id, position FROM event_ordering
                 WHERE month = :month AND day = :day AND position < :current_pos
                 ORDER BY position DESC
                 LIMIT 1 FOR UPDATE"
            );
        } else {
            $stmtNeighbor = $pdo->prepare(
                "SELECT event_id, position FROM event_ordering
                 WHERE month = :month AND day = :day AND position > :current_pos
                 ORDER BY position ASC
                 LIMIT 1 FOR UPDATE"
            );
        }

        $stmtNeighbor->execute([
            ':month'       => $month,
            ':day'         => $day,
            ':current_pos' => $currentPos
        ]);
        $neighbor = $stmtNeighbor->fetch(PDO::FETCH_ASSOC);

        if (!$neighbor) {
            // Already at the top (-1) or bottom (+1) of this day's list
            return;
        }

        $neighborEventId = $neighbor['event_id'];
        $neighborPos = (int)$neighbor['position'];

        // 3. Swap positions safely via temporary position 0
        $stmtUpdate = $pdo->prepare(
            "UPDATE event_ordering SET position = :new_pos
             WHERE event_id = :event_id AND month = :month AND day = :day"
        );

        $stmtUpdate->execute([
            ':new_pos'  => 0,
            ':event_id' => $neighborEventId,
            ':month'    => $month,
            ':day'      => $day
        ]);

        $stmtUpdate->execute([
            ':new_pos'  => $neighborPos,
            ':event_id' => $eventId,
            ':month'    => $month,
            ':day'      => $day
        ]);

        $stmtUpdate->execute([
            ':new_pos'  => $currentPos,
            ':event_id' => $neighborEventId,
            ':month'    => $month,
            ':day'      => $day
        ]);
    });
}

/* ---------------------------------------------------------------------------------------------------------------------- */

/**
 * Fetches all rows from the `event_ordering` table.
 *
 * @return array{orderings: array} Associative array wrapping all ordering rows.
 * @throws PDOException If the database query fails.
 */
function getAllOrderings(): array {
    $pdo = getPDO();

    // 1. Get all orderings
    $orderings = $pdo->query(
        "SELECT * FROM event_ordering"
    )->fetchAll(PDO::FETCH_ASSOC);

    return [
        'orderings' => $orderings
    ];
}

/* ---------------------------------------------------------------------------------------------------------------------- */

/**
 * Fetches all events (with decrypted descriptions), date ranges, orderings, and event types in one payload.
 *
 * @return array{events: array, eventDateRanges: array, orderings: array, eventTypes: array} Complete calendar dataset.
 * @throws PDOException If a database query fails.
 * @throws Exception If description decryption fails.
 */
function getAllCalendarData(): array {
    $pdo = getPDO();

    // 1. Get all events
    $events = $pdo->query(
        "SELECT * FROM events"
    )->fetchAll(PDO::FETCH_ASSOC);

    // --- DECRYPT ALL DESCRIPTIONS ---
    foreach ($events as &$event) {
        $event['event_description'] = decryptDescription($event['event_description']);
    }
    unset($event);

    // 2. Get all date ranges
    $eventDateRanges = $pdo->query(
        "SELECT * FROM event_date_ranges"
    )->fetchAll(PDO::FETCH_ASSOC);

    // 3. Reuse the existing function to get orderings (DRY Compliant)
    $orderingData = getAllOrderings();

    // 4. Get all event types
    $eventTypes = $pdo->query(
        "SELECT * FROM event_types"
    )->fetchAll(PDO::FETCH_ASSOC);

    return [
        'events' => $events,
        'eventDateRanges' => $eventDateRanges,
        'orderings' => $orderingData['orderings'], // Extract the array from the payload
        'eventTypes' => $eventTypes
    ];
}

/* ---------------------------------------------------------------------------------------------------------------------- */

/**
 * Merges overlapping or adjacent date ranges for an event and synchronizes its `event_ordering` rows without leaving gaps.
 *
 * @param string $eventId UUID of the event to reconcile.
 * @param PDO $pdo Active PDO connection already inside a transaction.
 * @return void
 */
function reconcileEventRangesAndOrdering(string $eventId, PDO $pdo): void {
    // 1. Fetch all current ranges for this event, sorted chronologically
    $stmtAll = $pdo->prepare(
        "SELECT range_id, start_date, end_date 
         FROM event_date_ranges 
         WHERE event_id = :event_id 
         ORDER BY start_date ASC"
    );
    $stmtAll->execute([':event_id' => $eventId]);
    $ranges = $stmtAll->fetchAll(PDO::FETCH_ASSOC);

    $coveredDays = [];

    if (!empty($ranges)) {
        $merged = [];
        $current = null;
        
        // Merge logic for overlaps and adjacent days
        foreach ($ranges as $r) {
            $start = new DateTime($r['start_date']);
            $end = new DateTime($r['end_date']);
            
            if ($current === null) {
                $current = ['start' => $start, 'end' => $end];
            } else {
                $checkStart = (clone $start)->modify('-1 day');
                if ($current['end'] >= $checkStart) {
                    if ($end > $current['end']) {
                        $current['end'] = clone $end;
                    }
                } else {
                    $merged[] = $current;
                    $current = ['start' => $start, 'end' => $end];
                }
            }
        }
        if ($current !== null) {
            $merged[] = $current;
        }

        // Wipe old unmerged ranges
        $pdo->prepare("DELETE FROM event_date_ranges WHERE event_id = :event_id")->execute([':event_id' => $eventId]);
        
        // Insert clean merged ranges
        $stmtInsertRange = $pdo->prepare(
            "INSERT INTO event_date_ranges (range_id, event_id, start_date, end_date) 
             VALUES (:range_id, :event_id, :start, :end)"
        );
        
        foreach ($merged as $m) {
            $stmtInsertRange->execute([
                ':range_id' => $pdo->query("SELECT UUID()")->fetchColumn(),
                ':event_id' => $eventId,
                ':start' => $m['start']->format('Y-m-d'),
                ':end' => $m['end']->format('Y-m-d')
            ]);
            
            // Map every single MM-DD required by this final range
            $dt = clone $m['start'];
            while ($dt <= $m['end']) {
                $month = (int)$dt->format('n');
                $day = (int)$dt->format('j');
                $coveredDays["$month-$day"] = ['month' => $month, 'day' => $day];
                $dt->add(new DateInterval('P1D'));
            }
        }
    }

    // 2. Synchronize Event Orderings
    $stmtOrderings = $pdo->prepare(
        "SELECT month, day, position 
         FROM event_ordering 
         WHERE event_id = :event_id"
    );
    $stmtOrderings->execute([':event_id' => $eventId]);
    $existing = $stmtOrderings->fetchAll(PDO::FETCH_ASSOC);

    $existingDays = [];
    $stmtDel = $pdo->prepare(
        "DELETE FROM event_ordering 
         WHERE event_id = :event_id AND month = :month AND day = :day"
    );
    $stmtShift = $pdo->prepare(
        "UPDATE event_ordering 
        SET position = position - 1 
        WHERE month = :month AND day = :day AND position > :pos
        ORDER BY position ASC"
    );

    // Delete lost days and shift
    foreach ($existing as $ord) {
        $mm_dd = $ord['month'] . '-' . $ord['day'];
        $existingDays[$mm_dd] = true;
        
        if (!isset($coveredDays[$mm_dd])) {
            $stmtDel->execute([
                ':event_id' => $eventId, 
                ':month' => $ord['month'], 
                ':day' => $ord['day']
            ]);
            
            // Close the gap so positions remain strictly sequential (1, 2, 3...)
            $stmtShift->execute([
                ':month' => $ord['month'], 
                ':day' => $ord['day'], 
                ':pos' => $ord['position']
            ]);
        }
    }

    // Insert new required days
    $stmtGetMax = $pdo->prepare(
        "SELECT COALESCE(MAX(position), 0) + 1 
         FROM event_ordering 
         WHERE month = :month AND day = :day"
    );
    $stmtInsertOrd = $pdo->prepare(
        "INSERT INTO event_ordering (ordering_id, event_id, month, day, position) 
         VALUES (:ord_id, :event_id, :month, :day, :position)"
    );
    
    foreach ($coveredDays as $mm_dd => $data) {
        if (!isset($existingDays[$mm_dd])) {
            $stmtGetMax->execute([':month' => $data['month'], ':day' => $data['day']]);
            $newPos = $stmtGetMax->fetchColumn();
            
            $stmtInsertOrd->execute([
                ':ord_id' => $pdo->query("SELECT UUID()")->fetchColumn(),
                ':event_id' => $eventId,
                ':month' => $data['month'],
                ':day' => $data['day'],
                ':position' => $newPos
            ]);
        }
    }
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Validates required event fields, encrypts the description, and builds the PDO parameter array for event inserts/updates.
 *
 * @param array $eventData Raw `eventData` payload containing `event_description`, `event_type`, and optional `event_dot_color` / `include_event_in_mail`.
 * @return array{':event_description': string, ':event_type': string, ':event_dot_color': ?string, ':include_event_in_mail': int} Named PDO parameters.
 * @throws Exception If required fields are missing or `event_dot_color` is invalid.
 */
function prepareEventData(array $eventData): array {
    $description = trim($eventData['event_description'] ?? '');
    $eventType = trim($eventData['event_type'] ?? '');
    if ($description === '') {
        throw new Exception("Missing required field: event_description");
    }
    if ($eventType === '') {
        throw new Exception("Missing required field: event_type");
    }
    return [
        ':event_description'     => encryptDescription($description),
        ':event_type'            => $eventType,
        ':event_dot_color'       => normalizeHexColor($eventData['event_dot_color'] ?? null),
        ':include_event_in_mail' => (int)(bool)($eventData['include_event_in_mail'] ?? false),
    ];
}

?>