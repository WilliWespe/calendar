/**
 * Asynchronously fetches all calendar events, date ranges, and orderings.
 * 
 * @returns {Promise<{events: Array, eventDateRanges: Array, orderings: Array, eventTypes: Array}>} 
 */
async function loadLanguageSettings() {
    let payload = {
        action: "getLanguageSettings"
    };

    try {
        // 1. Await the jQuery AJAX call and capture the response
        const response = await $.ajax({
            url: 'php/routing.php',
            type: 'POST',
            data: payload,
            dataType: 'json' // Ensures jQuery parses the JSON string into an object
        });

        // 2. Return the data so it can be destructured
        return response;

    } catch (xhr) {
        // 3. Handle errors
        console.error("Server returned an error:", xhr.status, xhr.responseText);
        
        // Return empty objects to prevent destructuring crashes on failure
        return { userLanguage: new String(), dictionary: [] };
    }
}

function buildDictionary(rows, keyField = 'en') {
    return Object.fromEntries(
        rows.map(row => {
            const { [keyField]: key, ...translations } = row;
            return [key.toLowerCase(), translations];
        })
    );
}

function firstCharUpperCase(str){
    return str.charAt(0).toUpperCase() + str.slice(1);
}

function isNotEmpty(obj) {
  if (obj == null || obj == undefined) return false;                          // null or undefined
  if (typeof obj === "string") return obj.length > 0;     // covers ""
  if (Array.isArray(obj)) return obj.length > 0;
  if (obj instanceof Map || obj instanceof Set) return obj.size > 0;
  return true;                                            // numbers, booleans, etc.
}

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

function prependZeros(str, n){
    let zerosToAdd = n - (""+str).length;

    if(zerosToAdd > 0){
        return "0".repeat(zerosToAdd) + str;
    }
    return str;
}

/**
 * Normalizes a hex color string (with or without leading '#') into CSS hex format.
 * @param {string | null | undefined} hex
 * @returns {string | null}
 */
function normalizeHex(hex) {
  if (!hex) return null;
  const trimmed = hex.trim().replace(/^#/, '');
  return /^[0-9a-fA-F]{3,8}$/.test(trimmed) ? `#${trimmed}` : null;
}

/**
 * Escapes text for safe HTML interpolation.
 * @param {string} value
 * @returns {string}
 */
function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

/**
 * Parses a "YYYY-MM-DD" string into a local Date at midnight (avoids UTC offset shifts).
 * @param {string|Date} dateValue
 * @returns {Date}
 */
function parseLocalDate(dateValue) {
    if (dateValue instanceof Date) {
        return new Date(dateValue.getFullYear(), dateValue.getMonth(), dateValue.getDate());
    }
    const [year, month, day] = String(dateValue).split('-').map(Number);
    return new Date(year, month - 1, day);
}

/**
 * Returns the translated 2-letter capitalized weekday abbreviation (e.g. "Di", "Mo").
 * @param {Date} date
 * @returns {string}
 */
function getShortWeekday(date) {
    const weekDayString = translate(arrWeekDays[date.getDay()]);
    return firstCharUpperCase(weekDayString.slice(0, 2));
}

/**
 * Formats a DateRange for display inside a date chip:
 * Single day: "Di / 2026-09-12"
 * Multi-day:  "Do / 2028-09-31 ~ Sa / 2028-10-03"
 * @param {DateRange} dateRange
 * @returns {string}
 */
function formatDateRangeChipLabel(dateRange) {
    const startPart = `${getShortWeekday(dateRange.getStartDate())} / ${dateRange.getStartDateString()}`;
    if (dateRange.isSingleDay()) {
        return startPart;
    }
    const endPart = `${getShortWeekday(dateRange.getEndDate())} / ${dateRange.getEndDateString()}`;
    return `${startPart} ~ ${endPart}`;
}

/**
 * Builds the `<div class="dropdown-menu">` HTML from an `eventTypes` Map.
 * @param {Map<string, { id?: string, type: string, backgroundColor: string | null }>} eventTypes
 * @returns {string}
 */
function buildEventTypeDropdownMenu(eventTypes) {
    const items = [];

    for (const [key, entry] of eventTypes.entries()) {
        const id = entry?.id ?? key;
        const hex = normalizeHex(entry?.backgroundColor);
        const styleAttr = hex ? ` style="background: linear-gradient(to left top, ${hex}, #fff);"` : '';
        const label = escapeHtml(firstCharUpperCase(translate(entry?.type ?? '')));

        items.push(
            `    <span class="dropdown-item" data-type-id="${escapeHtml(id)}"${styleAttr}>${label}</span>`
        );
    }

    items.push('    <span class="dropdown-item">+</span>');

    return `<div class="dropdown-menu">\n${items.join('\n')}\n</div>`;
}

/**
 * Computes the Levenshtein edit distance between two strings.
 * @param {string} a
 * @param {string} b
 * @returns {number}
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

/**
 * Checks whether a single normalized query token fuzzy-matches a target text
 * via exact substring match or adaptive Levenshtein distance on words/prefixes.
 * @param {string} token - lowercased query word
 * @param {string} text
 * @returns {boolean}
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

/**
 * Matches a multi-word search query against an array of searchable text fields.
 * Every query token must match at least one field.
 * @param {string} query
 * @param {string[]} fields
 * @returns {boolean}
 */
function fuzzyMatchFields(query, fields) {
    const tokens = String(query ?? '').trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (tokens.length === 0) return true;

    const uniqueFields = [...new Set(fields.filter(Boolean))];
    return tokens.every(token => uniqueFields.some(field => fuzzyMatchToken(token, field)));
}