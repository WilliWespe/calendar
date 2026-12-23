class DateRange {

    constructor(id, startDate, endDate) {
        this.id = id;
        this.startDateString = startDate;
        this.endDateString = endDate;
        this.startDate = parseLocalDate(startDate);
        this.endDate = parseLocalDate(endDate);
    }

    getID() {
        return this.id;
    }

    getStartDate() {
        return this.startDate;
    }

    getEndDate() {
        return this.endDate;
    }

    getStartDateString() {
        return this.startDateString;
    }

    getEndDateString() {
        return this.endDateString;
    }

    isSingleDay() {
        return this.startDateString === this.endDateString;
    }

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