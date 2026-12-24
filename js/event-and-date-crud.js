// Automatically append the CSRF token to all jQuery AJAX POST requests
$.ajaxSetup({
    beforeSend: function(jqXHR, settings) {
        if (settings.type.toUpperCase() === 'POST') {
            const csrfToken = document.querySelector('meta[name="csrf-token"]').getAttribute('content');
            
            // Append token whether data is a string or an object
            if (typeof settings.data === 'string') {
                settings.data += '&csrf_token=' + encodeURIComponent(csrfToken);
            } else if (typeof settings.data === 'object') {
                settings.data.csrf_token = csrfToken;
            }
        }
    }
});

/* ---------------------------------------------------------------------------------------------------------------------- */

/**
 * Sends a CSRF-protected AJAX POST request to `php/routing.php` and optionally reloads the page or returns parsed JSON.
 *
 * @param {Object} payload - Request parameters including the backend `action` name.
 * @param {boolean} [reload=true] - Whether to reload the page automatically on success.
 * @param {boolean} [returnData=false] - Whether to parse and return JSON response data instead of a boolean status.
 * @returns {Promise<boolean|Object|null>} Parsed JSON (or null on failure) when `returnData` is true; otherwise boolean success status.
 */
async function apiRequest(payload, reload = true, returnData = false) {
    let success = true;
    let responseData = null;

    try {
        const response = await $.ajax({
            url: 'php/routing.php',
            type: 'POST',
            data: payload,
            dataType: returnData ? 'json' : undefined
        });

        responseData = response;
    } catch (xhr) {
        console.error("Server returned an error:", xhr.status, xhr.responseText);
        if (!returnData && xhr.responseText) {
            alert(translate(xhr.responseText));
        }
        success = false;
    }

    if (reload && success) {
        location.reload();
    }

    if (returnData) {
        return success ? responseData : null;
    }

    return success;
}

/* ---------------------------------------------------------------------------------------------------------------------- */

/**
 * Creates a new event and its initial date range(s) in the database.
 *
 * @param {{ eventData: Object, eventDateRanges: Array<{start: string, end: string}> }} event - Event payload and date ranges.
 * @param {boolean} [reload=true] - Whether to reload the page on success.
 * @returns {Promise<boolean>} True if the request succeeded.
 */
async function addEvent(event, reload = true) {
    return await apiRequest({
        action: "addEvent",
        eventData: event.eventData,
        eventDateRanges: event.eventDateRanges
    }, reload);
}

/* ---------------------------------------------------------------------------------------------------------------------- */

/**
 * Deletes an event and all associated date ranges and orderings from the database.
 *
 * @param {string} eventId - UUID of the event to delete.
 * @param {boolean} [reload=true] - Whether to reload the page on success.
 * @returns {Promise<boolean>} True if the request succeeded.
 */
async function deleteEvent(eventId, reload = true) {
    return await apiRequest({
        action: "deleteEvent",
        eventId: eventId
    }, reload);
}

/* ---------------------------------------------------------------------------------------------------------------------- */

/**
 * Updates an existing event's description, type, dot color, and mail notification flag.
 *
 * @param {string} eventId - UUID of the event to update.
 * @param {string} eventDescription - Updated event description text.
 * @param {string} eventType - UUID of the selected event type.
 * @param {string|null} [eventDotColor=null] - 6-character hex color without '#', or null.
 * @param {number|boolean} [includeEventInMail=1] - Truthy/1 to include in mail notifications, falsy/0 to exclude.
 * @param {boolean} [reload=true] - Whether to reload the page on success.
 * @returns {Promise<boolean>} True if the request succeeded.
 */
async function editEvent(eventId, eventDescription, eventType, eventDotColor = null, includeEventInMail = 1, reload = true) {
    return await apiRequest({
        action: "editEvent",
        eventId: eventId,
        eventData: {
            event_description: eventDescription,
            event_type: eventType,
            event_dot_color: eventDotColor,
            include_event_in_mail: includeEventInMail ? 1 : 0
        }
    }, reload);
}

/* ---------------------------------------------------------------------------------------------------------------------- */

/**
 * Adds a new date range to an existing event and triggers server-side range merging and ordering reconciliation.
 *
 * @param {string} eventId - UUID of the target event.
 * @param {string} startDate - Start date in "YYYY-MM-DD" format.
 * @param {string|null} [endDate=null] - End date in "YYYY-MM-DD" format, or null for a single-day range.
 * @param {boolean} [reload=true] - Whether to reload the page on success.
 * @returns {Promise<boolean>} True if the request succeeded.
 */
async function addDateRangeToEvent(eventId, startDate, endDate = null, reload = true) {
    return await apiRequest({
        action: "addDateToEvent",
        eventId: eventId,
        startDate: startDate,
        endDate: endDate
    }, reload);
}

/* ---------------------------------------------------------------------------------------------------------------------- */

/**
 * Updates the start and end dates of an existing date range and triggers server-side reconciliation.
 *
 * @param {string} rangeId - UUID of the date range to update.
 * @param {string} eventId - UUID of the parent event.
 * @param {string} startDate - New start date in "YYYY-MM-DD" format.
 * @param {string} endDate - New end date in "YYYY-MM-DD" format.
 * @param {boolean} [reload=true] - Whether to reload the page on success.
 * @returns {Promise<boolean>} True if the request succeeded.
 */
async function editEventDateRange(rangeId, eventId, startDate, endDate, reload = true) {
    return await apiRequest({
        action: "editEventDateRange",
        rangeId: rangeId,
        eventId: eventId,
        startDate: startDate,
        endDate: endDate
    }, reload);
}

/* ---------------------------------------------------------------------------------------------------------------------- */

/**
 * Deletes a specific date range from an event and reconciles remaining ranges and orderings.
 *
 * @param {string} rangeId - UUID of the date range to delete.
 * @param {string} eventId - UUID of the parent event.
 * @param {boolean} [reload=true] - Whether to reload the page on success.
 * @returns {Promise<boolean>} True if the request succeeded.
 */
async function deleteEventDateRange(rangeId, eventId, reload = true) {
    return await apiRequest({
        action: "deleteEventDateRange",
        rangeId: rangeId,
        eventId: eventId
    }, reload);
}

/* ---------------------------------------------------------------------------------------------------------------------- */

/**
 * Creates a new event type in the database with an optional background color.
 *
 * @param {string} eventType - Name of the new event type.
 * @param {string|null} [eventBackgroundColor=null] - 6-character hex color without '#', or null.
 * @param {boolean} [reload=true] - Whether to reload the page on success.
 * @returns {Promise<boolean>} True if the request succeeded.
 */
async function addEventType(eventType, eventBackgroundColor = null, reload = true) {
    return await apiRequest({
        action: "addEventType",
        eventType: eventType,
        eventBackgroundColor: eventBackgroundColor
    }, reload);
}

/* ---------------------------------------------------------------------------------------------------------------------- */

/**
 * Updates an existing event type's name and optional background color.
 *
 * @param {string} eventTypeId - UUID of the event type to update.
 * @param {string} eventType - Updated event type name/key.
 * @param {string|null} [eventBackgroundColor=null] - 6-character hex color without '#', or null.
 * @param {boolean} [reload=true] - Whether to reload the page on success.
 * @returns {Promise<boolean>} True if the request succeeded.
 */
async function editEventType(eventTypeId, eventType, eventBackgroundColor = null, reload = true) {
    return await apiRequest({
        action: "editEventType",
        eventTypeId: eventTypeId,
        eventType: eventType,
        eventBackgroundColor: eventBackgroundColor
    }, reload);
}

/* ---------------------------------------------------------------------------------------------------------------------- */

/**
 * Deletes an unused event type from the database.
 *
 * @param {string} eventTypeId - UUID of the event type to delete.
 * @param {boolean} [reload=true] - Whether to reload the page on success.
 * @returns {Promise<boolean>} True if the request succeeded.
 */
async function deleteEventType(eventTypeId, reload = true) {
    return await apiRequest({
        action: "deleteEventType",
        eventTypeId: eventTypeId
    }, reload);
}

/* ---------------------------------------------------------------------------------------------------------------------- */

/**
 * Persists the selected UI language code to the database without reloading the page.
 *
 * @param {string} language - Language code (e.g. "en" or "de").
 * @returns {Promise<boolean>} True if the language was updated successfully.
 */
async function updateLanguage(language) {
    return await apiRequest({
        action: "updateLanguage",
        language: language
    }, false);
}

/* ---------------------------------------------------------------------------------------------------------------------- */

/**
 * Swaps an event's display position on a specific month/day with its immediate neighbor.
 *
 * @param {string} eventId - UUID of the event to move.
 * @param {number} month - One-based month number (1-12).
 * @param {number} day - Day of month (1-31).
 * @param {number} change - Direction to shift: -1 (move up) or 1 (move down).
 * @returns {Promise<boolean>} True if the reorder succeeded.
 */
async function changeEventPosition(eventId, month, day, change) {
    return await apiRequest({
        action: "changeEventPosition",
        eventId: eventId,
        month: month,
        day: day,
        change: change
    }, false);
}

/* ---------------------------------------------------------------------------------------------------------------------- */

/**
 * Fetches all events, date ranges, orderings, and event types from the backend.
 *
 * @returns {Promise<{events: Object[], eventDateRanges: Object[], orderings: Object[], eventTypes: Object[]}>} Raw calendar dataset.
 */
async function fetchDataFromDatabase() {
    // reload = false, returnData = true
    const response = await apiRequest({ action: "getAllCalendarData" }, false, true);
    return response ?? { events: [], eventDateRanges: [], orderings: [], eventTypes: [] };
}

/* ---------------------------------------------------------------------------------------------------------------------- */

/**
 * Fetches all event ordering records from the backend.
 *
 * @returns {Promise<{orderings: Object[]}>} Object containing raw ordering rows.
 */
async function fetchOrderingsFromDatabase() {
    // reload = false, returnData = true
    const response = await apiRequest({ action: "getAllOrderings" }, false, true);
    return response ?? { orderings: [] };
}

/* ---------------------------------------------------------------------------------------------------------------------- */

/**
 * Fetches the full calendar dataset and indexes event orderings by "MM-DD" for fast lookup.
 *
 * @returns {Promise<{events: Object[], eventDateRanges: Object[], orderings: Object[], eventTypes: Object[], orderingsByMM_DD: Map<string, Object<string, number>>}>} Prepared calendar data and ordering map.
 */
async function preProcessDatabaseData() {
    const { events = [], eventDateRanges = [], orderings = [], eventTypes = [] } = await fetchDataFromDatabase();

    const { orderingsByMM_DD } = await preProcessOrderings(orderings);

    return { events, eventDateRanges, orderings, eventTypes, orderingsByMM_DD };
}

/* ---------------------------------------------------------------------------------------------------------------------- */

/**
 * Builds a Map keyed by zero-padded "MM-DD" strings to `{ event_id: position }` objects, fetching orderings if none are supplied.
 *
 * @param {Object[]|null} [initialOrderings=null] - Optional pre-fetched ordering rows to avoid an extra network request.
 * @returns {Promise<{orderings: Object[], orderingsByMM_DD: Map<string, Object<string, number>>}>} Raw orderings array and indexed Map.
 */
async function preProcessOrderings(initialOrderings = null) {
    const orderings = initialOrderings ?? (await fetchOrderingsFromDatabase()).orderings ?? [];
    const orderingsByMM_DD = new Map(); // "MM-DD" → { event_id: position }

    orderings.forEach(o => {
        const mm_dd = `${String(o.month).padStart(2, '0')}-${String(o.day).padStart(2, '0')}`;
        
        if (!orderingsByMM_DD.has(mm_dd)) {
            orderingsByMM_DD.set(mm_dd, {});
        }
        orderingsByMM_DD.get(mm_dd)[o.event_id] = o.position;
    });

    return { orderings, orderingsByMM_DD };
}