class EventType {

    /**
     * Creates an EventType model representing a category for calendar events.
     *
     * @param {string} id - Event type UUID.
     * @param {string} type - Event type name or translation key (e.g. "birthday", "free").
     * @param {string|null} backgroundColor - Optional 6-character hex background color (without '#'), or null.
     */
    constructor(id, type, backgroundColor) {
        this.id = id;
        this.type = type;
        this.backgroundColor = backgroundColor;
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Returns the event type's unique identifier.
     *
     * @returns {string} Event type UUID.
     */
    getID() {
        return this.id;
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Returns the raw event type name/key.
     *
     * @returns {string} Event type name.
     */
    getType() {
        return this.type;
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Returns the event type's background color hex code, if configured.
     *
     * @returns {string|null} Hex color without '#', or null if this type uses per-event dot colors instead.
     */
    getBackgroundColor() {
        return this.backgroundColor;
    }
}