/**
 * Fetches the active UI language and translation dictionary rows from the backend.
 *
 * @returns {Promise<{userLanguage: Object[], dictionary: Object[]}>} Selected language record(s) and dictionary entries.
 */
async function loadLanguageSettings() {
    const response = await apiRequest({ action: "getLanguageSettings" }, false, true);
    return response ?? { userLanguage: [], dictionary: [] };
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Converts flat database translation rows into a lowercase-keyed lookup object.
 *
 * @param {Object[]} rows - Raw rows from the `dictionary` table.
 * @param {string} [keyField='en'] - Column name used as the lookup key.
 * @returns {Object<string, Object<string, string>>} Map of lowercase source terms to language-code translation maps.
 */
function buildDictionary(rows, keyField = 'en') {
    return Object.fromEntries(
        rows.map(row => {
            const { [keyField]: key, ...translations } = row;
            return [key.toLowerCase(), translations];
        })
    );
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Capitalizes the first character of a string while leaving the rest unchanged.
 *
 * @param {string} str - Input string.
 * @returns {string} String with its first character uppercased.
 */
function firstCharUpperCase(str){
    return str.charAt(0).toUpperCase() + str.slice(1);
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Checks whether a value is non-nullish and non-empty (supports strings, arrays, Maps, Sets, and primitives).
 *
 * @param {*} obj - Value to test.
 * @returns {boolean} True if the value is defined and has content.
 */
function isNotEmpty(obj) {
  if (obj == null || obj == undefined) return false;                          // null or undefined
  if (typeof obj === "string") return obj.length > 0;     // covers ""
  if (Array.isArray(obj)) return obj.length > 0;
  if (obj instanceof Map || obj instanceof Set) return obj.size > 0;
  return true;                                            // numbers, booleans, etc.
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Computes the RGB channel-wise average of one or more hex color strings.
 *
 * @param {string[]} colors - Array of 3- or 6-digit hex color strings (with or without leading '#').
 * @returns {string} Uppercase 6-digit hex color prefixed with '#' (defaults to "#000000" if empty).
 */
function averageHexColors(colors) {
    if (!colors || colors.length === 0) return "#000000";

    let totalR = 0, totalG = 0, totalB = 0;
    let count = colors.length;

    for (let hex of colors) {
        // Clean the string (remove '#' and whitespace)
        hex = hex.replace(/^#/, '').trim();

        // Expand short 3-digit hex (#ABC -> #AABBCC)
        if (hex.length === 3) {
            hex = hex.split('').map(char => char + char).join('');
        }

        // Parse integer values for individual R, G, B channels
        const r = parseInt(hex.substring(0, 2), 16);
        const g = parseInt(hex.substring(2, 4), 16);
        const b = parseInt(hex.substring(4, 6), 16);

        // Accumulate channel totals
        totalR += r;
        totalG += g;
        totalB += b;
    }

    // Calculate the floor/round average for each channel
    const avgR = Math.round(totalR / count);
    const avgG = Math.round(totalG / count);
    const avgB = Math.round(totalB / count);

    // Convert channels back to 2-digit hex and pad with leading zeros if necessary
    const toHex = (channel) => channel.toString(16).padStart(2, '0');

    return `#${toHex(avgR)}${toHex(avgG)}${toHex(avgB)}`.toUpperCase();
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Builds the CSS linear-gradient value used to style event types that have a background color.
 *
 * @param {string|null|undefined} hex - Normalized CSS hex color string (with '#').
 * @returns {string} CSS `linear-gradient(...)` value, or empty string if no hex is provided.
 */
function buildTypeGradient(hex) {
    return hex ? `linear-gradient(to left top, ${hex}, #fff)` : '';
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Extracts a lowercase 6-character hex string (without '#') from a color input element.
 *
 * @param {HTMLInputElement|null} picker - Color picker input element.
 * @returns {string|null} Lowercase hex string without '#', or null if no picker exists.
 */
function getPickerHex(picker) {
    return picker ? picker.value.replace(/^#/, '').toLowerCase() : null;
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Creates a configured `<input type="color" class="color-picker">` DOM element.
 *
 * @param {string|null|undefined} hex - Initial hex color (falls back to "#cc00cc" if invalid/empty).
 * @returns {HTMLInputElement} Newly created color picker element.
 */
function createColorPicker(hex) {
    const picker = document.createElement('input');
    picker.type = 'color';
    picker.className = 'color-picker';
    picker.value = normalizeHex(hex) || '#cc00cc';
    return picker;
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Left-pads a string or number with leading zeros until it reaches the specified length.
 *
 * @param {string|number} str - Value to pad.
 * @param {number} n - Target minimum character length.
 * @returns {string|number} Zero-padded string, or original value if already at least length `n`.
 */
function prependZeros(str, n){
    let zerosToAdd = n - (""+str).length;

    if(zerosToAdd > 0){
        return "0".repeat(zerosToAdd) + str;
    }
    return str;
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Normalizes a hex color string (with or without leading '#') into valid CSS hex format.
 *
 * @param {string|null|undefined} hex - Raw hex string to validate and normalize.
 * @returns {string|null} Normalized "#..." hex string, or null if invalid or empty.
 */
function normalizeHex(hex) {
  if (!hex) return null;
  const trimmed = hex.trim().replace(/^#/, '');
  return /^[0-9a-fA-F]{3,8}$/.test(trimmed) ? `#${trimmed}` : null;
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Escapes HTML special characters (`&`, `<`, `>`, `"`) for safe interpolation into HTML templates.
 *
 * @param {*} value - Value to convert to string and escape.
 * @returns {string} HTML-safe escaped string.
 */
function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Parses a "YYYY-MM-DD" string (or Date) into a local-timezone Date at midnight to avoid UTC offset shifts.
 *
 * @param {string|Date} dateValue - Date string in "YYYY-MM-DD" format or an existing Date instance.
 * @returns {Date} Local midnight Date object.
 */
function parseLocalDate(dateValue) {
    if (dateValue instanceof Date) {
        return new Date(dateValue.getFullYear(), dateValue.getMonth(), dateValue.getDate());
    }
    const [year, month, day] = String(dateValue).split('-').map(Number);
    return new Date(year, month - 1, day);
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Returns the localized, capitalized 2-letter weekday abbreviation (e.g. "Di", "Th") for a Date.
 *
 * @param {Date} date - Local Date instance.
 * @returns {string} Two-letter capitalized weekday abbreviation.
 */
function getShortWeekday(date) {
    const weekDayString = translate(arrWeekDays[date.getDay()]);
    return firstCharUpperCase(weekDayString.slice(0, 2));
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Formats a DateRange into the display label shown inside a date chip (single date or "start ~ end").
 *
 * @param {DateRange} dateRange - The date range to format.
 * @returns {string} Formatted chip label (e.g. "Di / 2026-09-12" or "Do / 2026-09-10 ~ Sa / 2026-09-12").
 */
function formatDateRangeChipLabel(dateRange) {
    const startPart = `${getShortWeekday(dateRange.getStartDate())} / ${dateRange.getStartDateString()}`;
    if (dateRange.isSingleDay()) {
        return startPart;
    }
    const endPart = `${getShortWeekday(dateRange.getEndDate())} / ${dateRange.getEndDateString()}`;
    return `${startPart} ~ ${endPart}`;
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Builds the `.dropdown-menu` HTML containing all event type options plus the "+" settings shortcut.
 *
 * @param {Map<string, EventType>} eventTypes - Map of event type UUIDs to EventType objects.
 * @returns {string} HTML string for the dropdown menu.
 */
function buildEventTypeDropdownMenu(eventTypes) {
    const items = [];

    for (const [key, entry] of eventTypes.entries()) {
        const id = entry?.id ?? key;
        const hex = normalizeHex(entry?.backgroundColor);
        const styleAttr = hex ? ` style="background: ${buildTypeGradient(hex)};"` : '';
        const label = escapeHtml(firstCharUpperCase(translate(entry?.type ?? '')));

        items.push(
            `    <span class="dropdown-item" data-type-id="${escapeHtml(id)}"${styleAttr}>${label}</span>`
        );
    }

    items.push('    <span class="dropdown-item">+</span>');

    return `<div class="dropdown-menu">\n${items.join('\n')}\n</div>`;
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Computes the Levenshtein edit distance (insertions, deletions, substitutions) between two strings.
 *
 * @param {string} a - First string.
 * @param {string} b - Second string.
 * @returns {number} Minimum single-character edit distance between `a` and `b`.
 */
function levenshteinDistance(a, b) {
    if (a === b) return 0;
    if (a.length === 0) return b.length;
    if (b.length === 0) return a.length;

    let prev = new Array(b.length + 1);
    let curr = new Array(b.length + 1);

    for (let j = 0; j <= b.length; j++) {
        prev[j] = j;
    }

    for (let i = 1; i <= a.length; i++) {
        curr[0] = i;
        for (let j = 1; j <= b.length; j++) {
            const cost = a[i - 1] === b[j - 1] ? 0 : 1;
            curr[j] = Math.min(
                prev[j] + 1,        // deletion
                curr[j - 1] + 1,    // insertion
                prev[j - 1] + cost  // substitution
            );
        }
        [prev, curr] = [curr, prev];
    }

    return prev[b.length];
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Tests whether a single lowercased search token matches a text via exact substring or adaptive Levenshtein distance.
 *
 * @param {string} token - Single lowercased query word.
 * @param {string} text - Candidate text field to search against.
 * @returns {boolean} True if the token matches the text.
 */
function fuzzyMatchToken(token, text) {
    if (!text) return false;
    const normalizedText = String(text).toLowerCase();

    // Fast path: exact substring match (covers prefixes and short terms)
    if (normalizedText.includes(token)) return true;

    const len = token.length;
    if (len <= 2) return false;

    const maxDist = len <= 4 ? 1 : len <= 7 ? 2 : Math.floor(len / 3);
    const words = normalizedText.split(/[\s,.;:!?()\-_/\\|]+/).filter(Boolean);

    for (const word of words) {
        if (Math.abs(word.length - len) <= maxDist && levenshteinDistance(token, word) <= maxDist) {
            return true;
        }
        // Prefix fuzzy match so typos still match while typing longer words
        if (word.length > len) {
            if (levenshteinDistance(token, word.slice(0, len)) <= maxDist) {
                return true;
            }
            if (levenshteinDistance(token, word.slice(0, len + 1)) <= maxDist) {
                return true;
            }
        }
    }

    return false;
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Checks whether every whitespace-separated token in a search query fuzzy-matches at least one candidate text field.
 *
 * @param {string} query - Raw user search query.
 * @param {string[]} fields - List of searchable text fields for an event.
 * @returns {boolean} True if the query is empty or all tokens match.
 */
function fuzzyMatchFields(query, fields) {
    const tokens = String(query ?? '').trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (tokens.length === 0) return true;

    const uniqueFields = [...new Set(fields.filter(Boolean))];
    return tokens.every(token => uniqueFields.some(field => fuzzyMatchToken(token, field)));
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Renders the HTML markup for an event card in either editable (day modal) or read-only (search results) mode.
 *
 * @param {CalendarEvent} eventObj - The event to render.
 * @param {Object} [options] - Rendering mode and context options.
 * @param {boolean} [options.readonly=false] - True to render a disabled read-only card for search results.
 * @param {Day|null} [options.activeDay=null] - Currently open Day used to highlight and pre-select the matching date range.
 * @param {string} [options.eventTypeDropdownMenu=''] - Pre-built dropdown menu HTML inserted in editable mode.
 * @returns {string} HTML string for the `<section>` event card.
 */
function renderEventCard(eventObj, { readonly = false, activeDay = null, eventTypeDropdownMenu = '' } = {}) {
    const eventType = eventObj.getType();
    const eventTypeId = escapeHtml(eventType?.getID() ?? '');
    const eventTypeLabel = escapeHtml(firstCharUpperCase(translate(eventType?.getType() ?? '')));
    const eventTypeBgHex = normalizeHex(eventType?.getBackgroundColor());
    const toggleStyleAttr = eventTypeBgHex ? ` style="background: ${buildTypeGradient(eventTypeBgHex)};"` : '';

    const rawDotColor = eventObj.getDotColor() ?? '';
    const dotColorHex = normalizeHex(rawDotColor) ?? '#cc00cc';
    const disabledAttr = readonly ? ' disabled' : '';
    const colorPickerHTML = eventTypeBgHex
        ? ''
        : `<input type="color" class="color-picker" value="${dotColorHex}"${disabledAttr}>`;

    const notifyClass = eventObj.getIncludeEventInMail()
        ? 'action-btn-notify-active'
        : 'action-btn-notify-inactive';

    const sortedRanges = [...eventObj.getAllDateRanges().values()].sort((a, b) =>
        (a.getStartDate() - b.getStartDate()) || (a.getEndDate() - b.getEndDate())
    );

    const activeRange = (!readonly && activeDay
        ? sortedRanges.find(r => r.containsMonthDay(activeDay.getMonthIndex(), activeDay.getDayNumber()))
        : null) ?? sortedRanges[0];

    const chipsHTML = sortedRanges.map(range => {
        const bgColor = DATE_CHIP_COLORS[Math.floor(Math.random() * DATE_CHIP_COLORS.length)];
        const isSelected = !readonly && activeRange && range.getID() === activeRange.getID();
        const label = escapeHtml(formatDateRangeChipLabel(range));

        return `
            <div class="date-chip${isSelected ? ' date-chip--selected' : ''}"
                 style="background:${bgColor};"
                 ${readonly ? '' : `data-range-id="${escapeHtml(range.getID())}"`}
                 data-start-date="${escapeHtml(range.getStartDateString())}"
                 data-end-date="${escapeHtml(range.getEndDateString())}">
                ${label}${readonly ? '' : ' <span class="date-chip-remove">&#10006;</span>'}
            </div>
        `;
    }).join('');

    const activeRangeId = escapeHtml(activeRange?.getID() ?? '');
    const activeStart = escapeHtml(activeRange?.getStartDateString() ?? '');
    const activeEnd = escapeHtml(activeRange?.getEndDateString() ?? '');

    const sectionAttrs = readonly
        ? 'class="event-section event-editor event-section--readonly"'
        : `class="event-section event-editor" data-event-id="${escapeHtml(eventObj.getID())}" data-dot-color="${escapeHtml(rawDotColor)}"`;

    const dateGroupAttrs = readonly
        ? 'class="date-picker-group"'
        : `class="date-picker-group date-picker-group--edit" data-range-id="${activeRangeId}" data-original-start="${activeStart}" data-original-end="${activeEnd}"`;

    const editActionButtons = readonly ? '' : `
        <div class="reorder-btn reorder-btn--up" data-change="-1">&lt;</div>
        <div class="reorder-btn reorder-btn--down" data-change="1">&gt;</div>
        <img src="./img/save.svg" alt="Save" class="action-btn action-btn--save">
        <img src="./img/delete.svg" alt="Delete" class="action-btn action-btn--delete">
    `;

    return `
        <section ${sectionAttrs}>
            <div class="event-dates">
                ${chipsHTML}
                ${readonly ? '' : '<div class="date-chip date-chip--add">+</div>'}
            </div>
            <br>
            ${readonly ? '' : '<div class="new-date-picker-container"></div>'}
            <div ${dateGroupAttrs}>
                <input type="date" class="date-input date-input--start" value="${activeStart}"${disabledAttr}>
                <input type="date" class="date-input date-input--end" value="${activeEnd}"${disabledAttr}>
            </div>
            <br>
            <div class="dropdown">
                <button type="button" class="dropdown-toggle"${readonly ? ' disabled' : ` data-selected-id="${eventTypeId}"`}${toggleStyleAttr}>${eventTypeLabel}</button>
                ${readonly ? '' : eventTypeDropdownMenu}
            </div>
            <textarea class="event-description" placeholder="Lorem ipsum" spellcheck="false"${disabledAttr}>${escapeHtml(eventObj.getDescription() ?? '')}</textarea>
            <br>
            <div class="action-bar">
                ${editActionButtons}
                <img src="./img/notify.svg" alt="Notify" class="action-btn action-btn--notify ${notifyClass}">
                ${colorPickerHTML}
            </div>
        </section>
    `;
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Constructs a zero-based month/day lookup ID from a Date object (e.g. "11-24" for December 24).
 *
 * @param {Date} date - Local Date instance.
 * @returns {string} Day ID in "monthIndex-dayNumber" format.
 */
function constructDayID(date){
    return date.getMonth() + '-' + date.getDate();
}