class DateRange {

    /**
     * Creates a DateRange representing an inclusive span between a start date and end date.
     *
     * @param {string} id - DateRange UUID.
     * @param {string} startDate - Inclusive start date in "YYYY-MM-DD" format.
     * @param {string} endDate - Inclusive end date in "YYYY-MM-DD" format.
     */
    constructor(id, startDate, endDate) {
        this.id = id;
        this.startDateString = startDate;
        this.endDateString = endDate;
        this.startDate = parseLocalDate(startDate);
        this.endDate = parseLocalDate(endDate);
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Returns the date range's unique identifier.
     *
     * @returns {string} DateRange UUID.
     */
    getID() {
        return this.id;
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Returns the parsed local Date object for the start of the range.
     *
     * @returns {Date} Local midnight Date for the start date.
     */
    getStartDate() {
        return this.startDate;
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Returns the parsed local Date object for the end of the range.
     *
     * @returns {Date} Local midnight Date for the end date.
     */
    getEndDate() {
        return this.endDate;
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Returns the raw start date string.
     *
     * @returns {string} Start date in "YYYY-MM-DD" format.
     */
    getStartDateString() {
        return this.startDateString;
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Returns the raw end date string.
     *
     * @returns {string} End date in "YYYY-MM-DD" format.
     */
    getEndDateString() {
        return this.endDateString;
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Checks whether the range starts and ends on the exact same calendar day.
     *
     * @returns {boolean} True if start and end dates are identical.
     */
    isSingleDay() {
        return this.startDateString === this.endDateString;
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Checks whether any date in this range falls on the specified month index and day of month (regardless of year).
     *
     * @param {number} monthIndex - Zero-based month index (0 = January .. 11 = December).
     * @param {number} dayNumber - Day of the month (1-31).
     * @returns {boolean} True if the month/day pair occurs within the range.
     */
    containsMonthDay(monthIndex, dayNumber) {
        const dt = new Date(this.startDate);
        while (dt <= this.endDate) {
            if (dt.getMonth() === monthIndex && dt.getDate() === dayNumber) {
                return true;
            }
            dt.setDate(dt.getDate() + 1);
        }
        return false;
    }
}