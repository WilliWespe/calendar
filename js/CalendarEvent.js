class CalendarEvent{

    /**
     * Creates a CalendarEvent model representing a single calendar event.
     *
     * @param {string} id - Event UUID.
     * @param {string} description - Decrypted event description text.
     * @param {EventType|undefined} type - Associated EventType instance.
     * @param {string|null} dot_color - Optional 6-character hex color (without '#') used when the event type has no background color.
     * @param {number|boolean|string} include_event_in_mail - Flag indicating whether the event is included in mail notifications.
     */
    constructor(id, description, type, dot_color, include_event_in_mail){
        this.id = id;
        this.description = description;
        this.type = type;
        this.dotColor = dot_color;
        this.include_event_in_mail = include_event_in_mail;
        this.dateRanges = new Map();
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Returns the event's unique identifier.
     *
     * @returns {string} Event UUID.
     */
    getID(){
        return this.id;
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Returns the event's associated EventType instance.
     *
     * @returns {EventType|undefined} The event's type object.
     */
    getType(){
        return this.type;
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Returns the custom dot/line indicator color for this event.
     *
     * @returns {string|null} Hex color string without '#', or null if unset.
     */
    getDotColor(){
        return this.dotColor;
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Attaches a DateRange instance to this event.
     *
     * @param {string} id - DateRange UUID.
     * @param {DateRange} dateRangeObject - The DateRange instance to associate.
     * @returns {void}
     */
    addDateRange(id, dateRangeObject){
        this.dateRanges.set(id, dateRangeObject);
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Returns all DateRange instances belonging to this event.
     *
     * @returns {Map<string, DateRange>} Map of range UUIDs to DateRange instances.
     */
    getAllDateRanges(){
        return this.dateRanges;
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Returns the event's text description.
     *
     * @returns {string} Event description.
     */
    getDescription() {
        return this.description;
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Returns whether this event should be included in mail notifications.
     *
     * @returns {boolean} True if mail notifications are enabled for this event.
     */
    getIncludeEventInMail() {
        return Boolean(Number(this.include_event_in_mail));
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Expands all of the event's date ranges into a deduplicated Map of local Date objects.
     *
     * @returns {Map<string, Date>} Map keyed by "YYYY-M-D" to local Date instances.
     */
    getAllDates() {
        const allDates = new Map();
        for (const dateRangeObject of this.dateRanges.values()) {
            const dt = new Date(dateRangeObject.getStartDate());
            const endDate = dateRangeObject.getEndDate();
            while (dt <= endDate) {
                const key = `${dt.getFullYear()}-${dt.getMonth()}-${dt.getDate()}`;
                allDates.set(key, new Date(dt));
                dt.setDate(dt.getDate() + 1);
            }
        }
        return allDates;
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Returns all multi-day date ranges of this event whose month and day match the given Day.
     *
     * @param {Day} day - The reference Day instance whose month and day number are checked.
     * @returns {DateRange[]} Matching non-single-day DateRange instances.
     */
    getMultiDateRangesForDay(day) {
        return [...this.dateRanges.values()].filter(
            range => !range.isSingleDay() && range.containsMonthDay(day.getMonthIndex(), day.getDayNumber())
        );
    }
}