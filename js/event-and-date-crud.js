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

/**
 * Sends an AJAX POST to routing.php. Reloads the page on success.
 * Set reload: false if you make several calls in a row and want to
 * reload once at the end yourself.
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
            alert(xhr.responseText);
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

async function addEvent(event, reload = true) {
    return await apiRequest({
        action: "addEvent",
        eventData: event.eventData,
        eventDateRanges: event.eventDateRanges
    }, reload);
}

/* ---------------------------------------------------------------------------------------------------------------------- */

/**
 * Deletes an event and all its associated data from the database.
 * 
 * @param {string} eventId - The UUID of the event to delete.
 * @returns {Promise<void>}
 */
async function deleteEvent(eventId, reload = true) {
    return await apiRequest({
        action: "deleteEvent",
        eventId: eventId
    }, reload);
}

/* ---------------------------------------------------------------------------------------------------------------------- */

/**
 * Updates an existing event.
 * 
 * @param {string} eventId - The UUID of the event.
 * @param {string} eventDescription - The new text description.
 * @param {string} eventType - The UUID of the event_type.
 * @param {string|null} eventDotColor - Hex color (without #) or null.
 * @param {number|boolean} includeEventInMail - 1/true or 0/false.
 * @returns {Promise<void>}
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
 * Adds a new date range to an existing event and triggers server-side reconciliation.
 * 
 * @param {string} eventId - The UUID of the existing event.
 * @param {string} startDate - The start date (YYYY-MM-DD format).
 * @param {string|null} [endDate=null] - The end date (YYYY-MM-DD format). Leave null for a single day.
 * @returns {Promise<void>}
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
 * Edits an existing date range for an event and triggers server-side reconciliation.
 * 
 * @param {string} rangeId - The UUID of the specific date range to modify.
 * @param {string} eventId - The UUID of the parent event.
 * @param {string} startDate - The new start date (YYYY-MM-DD format).
 * @param {string} endDate - The new end date (YYYY-MM-DD format).
 * @returns {Promise<void>}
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
 * Deletes a specific date range from an event and cleans up orphaned orderings.
 * 
 * @param {string} rangeId - The UUID of the date range to delete.
 * @param {string} eventId - The UUID of the parent event.
 * @returns {Promise<void>}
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
 * Adds a new event type to the database, optionally with a background color.
 * 
 * @param {string} eventType - The name of the new event type.
 * @param {string|null} [eventBackgroundColor=null] - The hex color code (without #) for the background, or null.
 * @returns {Promise<void>}
 */
async function addEventType(eventType, eventBackgroundColor = null, reload = true) {
    return await apiRequest({
        action: "addEventType",
        eventType: eventType,
        eventBackgroundColor: eventBackgroundColor
    }, reload);
}

async function editEventType(eventTypeId, eventType, eventBackgroundColor = null, reload = true) {
    return await apiRequest({
        action: "editEventType",
        eventTypeId: eventTypeId,
        eventType: eventType,
        eventBackgroundColor: eventBackgroundColor
    }, reload);
}

/* ---------------------------------------------------------------------------------------------------------------------- */

async function deleteEventType(eventTypeId, reload = true) {
    return await apiRequest({
        action: "deleteEventType",
        eventTypeId: eventTypeId
    }, reload);
}

/* ---------------------------------------------------------------------------------------------------------------------- */

async function updateLanguage(language) {
    return await apiRequest({
        action: "updateLanguage",
        language: language
    }, false);
}

/* ---------------------------------------------------------------------------------------------------------------------- */

/**
 * Swaps the position of an event on a specific day.
 * 
 * @param {string} eventId - The UUID of the event.
 * @param {number} month - The month (1-12).
 * @param {number} day - The day (1-31).
 * @param {number} change - Pass -1 to move up (decrease position), or 1 to move down (increase position).
 * @returns {Promise<void>}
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
 * Asynchronously fetches all calendar events, date ranges, and orderings.
 * 
 * @returns {Promise<{events: Array, eventDateRanges: Array, orderings: Array, eventTypes: Array}>} 
 */
async function fetchDataFromDatabase() {
    // reload = false, returnData = true
    const response = await apiRequest({ action: "getAllCalendarData" }, false, true);
    return response ?? { events: [], eventDateRanges: [], orderings: [], eventTypes: [] };
}

/* ---------------------------------------------------------------------------------------------------------------------- */

/**
 * Asynchronously fetches only orderings.
 * 
 * @returns {Promise<{orderings: Array}>} 
 */
async function fetchOrderingsFromDatabase() {
    // reload = false, returnData = true
    const response = await apiRequest({ action: "getAllOrderings" }, false, true);
    return response ?? { orderings: [] };
}

/* ---------------------------------------------------------------------------------------------------------------------- */

/**
 * Fetches calendar data and processes it into Maps for O(1) lookups in the UI.
 * Logs out the processed structures for verification.
 * 
 * @returns {Promise<void>}
 */
async function preProcessDatabaseData() {
    const { events = [], eventDateRanges = [], orderings = [], eventTypes = [] } = await fetchDataFromDatabase();

    // SCHRITT 1: Indexiere Events vorab in einer Map für O(1) statt .find()
    const eventsLookup = new Map(events.map(e => [e.event_id, e]));

    // SCHRITT 2: Datumsbereiche ohne Zeitzonen-Bug auflösen
    const eventsByDate = new Map(); // "YYYY-MM-DD" → events[]

    eventDateRanges.forEach(range => {
        // Exaktes Event ohne Schleifensuche aus dem Lookup holen
        const matchingEvent = eventsLookup.get(range.event_id);
        if (!matchingEvent) return;

        const start = new Date(range.start_date);
        const end = new Date(range.end_date);

        for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
            // Zeitzonen-sichere Konvertierung in lokale YYYY-MM-DD
            const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
            
            if (!eventsByDate.has(dateStr)) {
                eventsByDate.set(dateStr, []);
            }
            eventsByDate.get(dateStr).push(matchingEvent);
        }
    });

    // SCHRITT 3: Await fixen! preProcessOrderings ist async.
    const { orderingsByMM_DD } = await preProcessOrderings(orderings);

    // KISS: Kompaktes, strukturiertes Logging der finalen Zustände
    console.log("=== Datenvorbereitung abgeschlossen ===", {
        events, eventDateRanges, orderings, eventTypes, eventsByDate, orderingsByMM_DD
    });

    // Rückgabe als klares Objekt statt anonymem Index-Array
    return { events, eventDateRanges, orderings, eventTypes, eventsByDate, orderingsByMM_DD };
}

/* ---------------------------------------------------------------------------------------------------------------------- */

/**
 * Fetches calendar data and processes it into Maps for O(1) lookups in the UI.
 * Logs out the processed structures for verification.
 * 
 * @returns {Promise<void>}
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

/*
/**
 * Resolves clicked cell events, sorts them based on ordering, and triggers UI rendering.
 * 
 * @param {string|Date} date - The date of the cell clicked, formatted appropriately.
 * @returns {void}
 *\/
// On cell click (instant, no network request):
function onCellClick(date) {
    const events = eventsByDate.get(date) || [];
    const mm_dd = `${String(new Date(date).getMonth() + 1).padStart(2, '0')}-${String(new Date(date).getDate()).padStart(2, '0')}`;
    const ordering = orderingsByMM_DD.get(mm_dd) || {};

    // Sort events by position
    events.sort((a, b) => (ordering[a.event_id] || 0) - (ordering[b.event_id] || 0));

    renderEvents(events);
}
*/