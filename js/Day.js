class Day{

    /**
     * Creates a Day model representing a specific date in the rolling calendar year.
     *
     * @param {Date} date - Local Date instance for this day.
     */
    constructor(date){
        
        this.dayNumber = date.getDate();                                                                       
        this.monthIndex = date.getMonth();                                                                   
        this.year = date.getFullYear();                                                                  
        this.weekDayIndex = date.getDay()
        this.events = new Map();
        this.eventPositions = new Map();
        this.id = constructDayID(date);
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Returns the day's lookup ID in "monthIndex-dayNumber" format.
     *
     * @returns {string} Day ID (e.g. "11-24").
     */
    getID(){
        return this.id;
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Returns the lowercase English weekday name for this day.
     *
     * @returns {string} Weekday name (e.g. "thursday").
     */
    getWeekDayString(){
        return arrWeekDays[this.weekDayIndex];
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Returns the day of the month.
     *
     * @returns {number} Day number (1-31).
     */
    getDayNumber(){
        return this.dayNumber;   // already exists: date.getDate()
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Returns the zero-based month index.
     *
     * @returns {number} Month index (0-11).
     */
    getMonthIndex(){
        return this.monthIndex;
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Returns the one-based calendar month number.
     *
     * @returns {number} Month number (1-12).
     */
    getMonthNumber(){
        return this.monthIndex+1;
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Returns the lowercase English month name for this day.
     *
     * @returns {string} Month name (e.g. "december").
     */
    getMonthString(){
        return arrMonths[this.monthIndex];
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Returns the four-digit calendar year of this day.
     *
     * @returns {number} Full year (e.g. 2026).
     */
    getYear(){
        return this.year;
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Returns the Map of all CalendarEvent instances occurring on this day.
     *
     * @returns {Map<string, CalendarEvent>} Map of event UUIDs to CalendarEvent objects.
     */
    getEvents(){
        return this.events;
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Checks whether this day falls on a Saturday or Sunday.
     *
     * @returns {boolean} True if the day is a weekend day.
     */
    isWeekEnd(){
        return (this.weekDayIndex == 0 || this.weekDayIndex == 6);
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Associates a CalendarEvent with this day.
     *
     * @param {string} id - Event UUID.
     * @param {CalendarEvent} eventObject - The event occurring on this day.
     * @returns {void}
     */
    addEvent(id, eventObject){
        this.events.set(id, eventObject);
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Sets the display sort position of a specific event on this day.
     *
     * @param {string} eventID - Event UUID.
     * @param {number|string} position - Numeric display rank (1-based).
     * @returns {void}
     */
    setEventPosition(eventID, position){
        this.eventPositions.set(eventID, position);
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Returns this day's events sorted ascending by their stored position (unranked events appear last).
     *
     * @returns {CalendarEvent[]} Ordered array of CalendarEvent instances.
     */
    getOrderedEvents() {
        return [...this.events.values()].sort((a, b) => {
            const posA = this.eventPositions.has(a.getID()) ? Number(this.eventPositions.get(a.getID())) : Number.MAX_SAFE_INTEGER;
            const posB = this.eventPositions.has(b.getID()) ? Number(this.eventPositions.get(b.getID())) : Number.MAX_SAFE_INTEGER;
            return posA - posB;
        });
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Removes all stored event ordering positions for this day.
     *
     * @returns {void}
     */
    clearEventPositions() {
        this.eventPositions.clear(); 
    }
}