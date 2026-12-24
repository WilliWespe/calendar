class Calendar{

    /**
     * Initializes calendar collections, the modal window manager, and the SearchView and SettingsView controllers.
     */
    constructor(){

        this.id = "calendar-container";

        this.eventTypes = new Map();
        this.events = new Map();
        this.months = new Map();
        this.days = new Map();
        this.cells = new Map();

        this.windowGUI = new WindowGUI();
        this.searchView = new SearchView(this, this.windowGUI)
        this.settingsView = new SettingsView(this, this.windowGUI)
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Loads database records, builds all domain objects and calendar grid structures, applies orderings, and renders the UI.
     *
     * @returns {Promise<void>}
     */
    async pipeline(){

        const { events, eventDateRanges, eventTypes, orderingsByMM_DD } = await preProcessDatabaseData();

        this.createEventTypeObjects(eventTypes);
        this.createEventObjects(events);
        this.linkDateRangesToEvents(eventDateRanges);
        this.createCalendarStructure();
        this.populateDaysWithEvents();
        this.applyOrderingToEventsPerDay(orderingsByMM_DD);

        this.render();
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Re-fetches event orderings from the server and reapplies them to every loaded day.
     *
     * @returns {Promise<void>}
     */
    async refreshOrderingToEventsPerDay(){

        const { orderingsByMM_DD } = await preProcessOrderings();
        this.applyOrderingToEventsPerDay(orderingsByMM_DD);
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Instantiates all 12 Month columns and their 32 Cell objects (header + 31 day slots), then populates Day objects.
     *
     * @returns {void}
     */
    createCalendarStructure(){
        for(var monthIndex=0; monthIndex<arrMonths.length; monthIndex++){                                                                                        // Loop through all months (0-11)

            var month = new Month(monthIndex);

            this.addMonth(month);

            for(var cellNumber=0; cellNumber<32; cellNumber++){                                                                                    // Loop through all cells of a month (31 days + header)

                // Create new cell, if cellNumber == 0 (most upper cell), add month name from array

                var cell = new Cell(monthIndex + '-' + cellNumber, month);

                if(cellNumber == 0){
                    cell.setCellType("month-cell", true);
                }
                if(cellNumber == 31){
                    cell.setCellType("bottom-cell", true);
                }

                month.addCell(cell);
                this.addCell(cell);
            }
        }
 
        this.createDayObjects();                                                                                           // Go through all cells, and add the date and weekday
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Generates rolling Day instances for the next 365 (or 366 in leap years) days starting today and binds them to cells.
     *
     * @returns {void}
     */
    createDayObjects(){

        var daysIntoTheFuture = 0;                                                                                                                                                   

        for(var dayNumber=0; dayNumber<365; dayNumber++){                                                               // Loop through a whole year (leapyear exception see below)                                                                                                 

            var rollingDate = new Date();                                                                               
            rollingDate.setDate(rollingDate.getDate()+daysIntoTheFuture);      
            
            var rollingDateDay = rollingDate.getDate();                                                                 
            var rollingDateMonth = rollingDate.getMonth();
            var rollingDateYear = rollingDate.getFullYear(); 

            var day = new Day(rollingDate);
            var cell = this.getCell(day.getID());
        
            cell.setDay(day);
            cell.setCellType("day-cell", true);

            this.addDay(day);

            if(rollingDateYear == nextYear){                                                                            // If the loop got into next year
                cell.setCellType("next-year", true);                                                                             // Add this class to the cell, to indicate that it's next year
            }

            if(rollingDateMonth == 1 && rollingDateDay == 29){                                                          // If there is a 29th Feb in this calendar, decrease dayNumber by one, so the loop iterates 366 times
                dayNumber--;
            }

            daysIntoTheFuture++;                                                                                             // Increase days in the future
        }
    }  

    /* ---------------------------------------------------------------------------------------------------------------- */
    
    /**
     * Hydrates raw event-type database rows into EventType instances stored in `this.eventTypes`.
     *
     * @param {Object[]} eventTypes - Raw event type records fetched from the database.
     * @returns {void}
     */
    createEventTypeObjects(eventTypes){
        for(let eventTypeItem of eventTypes){

            let id = eventTypeItem["event_type_id"];
            let type = eventTypeItem["event_type"];
            let backgroundColor = eventTypeItem["event_type_background_color"];

            let eventTypeObject = new EventType(id, type, backgroundColor);

            this.eventTypes.set(id, eventTypeObject);
        }
    }

    /* ---------------------------------------------------------------------------------------------------------------- */
    
    /**
     * Hydrates raw event database rows into CalendarEvent instances stored in `this.events`.
     *
     * @param {Object[]} events - Raw event records fetched from the database.
     * @returns {void}
     */
    createEventObjects(events){
        for(let eventItem of events){

            let id = eventItem["event_id"];
            let description = eventItem["event_description"];
            let eventTypeObject = this.eventTypes.get(eventItem["event_type"]);
            let dotColor = eventItem["event_dot_color"];
            let includeEventInMail = eventItem["include_event_in_mail"];

            let eventObject = new CalendarEvent(id, description, eventTypeObject, dotColor, includeEventInMail);

            this.events.set(id, eventObject);
        }
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Hydrates raw date-range rows into DateRange instances and attaches each to its parent CalendarEvent.
     *
     * @param {Object[]} eventDateRanges - Raw date range records fetched from the database.
     * @returns {void}
     */
    linkDateRangesToEvents(eventDateRanges){
        for(let dateRangeItem of eventDateRanges){

            let id = dateRangeItem["range_id"];
            let startDate = dateRangeItem["start_date"];
            let endDate = dateRangeItem["end_date"];
            let eventObject = this.events.get(dateRangeItem["event_id"]);

            let dateRangeObject = new DateRange(id, startDate, endDate)

            eventObject.addDateRange(id, dateRangeObject);
        }
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Maps every CalendarEvent onto each matching Day object covered by its date ranges.
     *
     * @returns {void}
     */
    populateDaysWithEvents(){
        for(let eventObject of this.events.values()){
            let allDatesOfEvent = eventObject.getAllDates();

            for(let date of allDatesOfEvent.values()){

                let dayObject = this.days.get(constructDayID(date));
                if(isNotEmpty(dayObject)){
                    dayObject.addEvent(eventObject.getID(), eventObject);
                }
            }
        }
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Clears existing per-day event positions and applies the provided ordering map to each matching Day.
     *
     * @param {Map<string, Object<string, number>>} orderingsByMM_DD - Map of "MM-DD" keys to `{ event_id: position }` maps.
     * @returns {void}
     */
    applyOrderingToEventsPerDay(orderingsByMM_DD) {
        for (let dayObject of this.days.values()) {
            dayObject.clearEventPositions()
        }

        for (let [MMDD, eventIDsAndPosition] of orderingsByMM_DD) {
            for (let [eventID, position] of Object.entries(eventIDsAndPosition)) {
                let dayObject = this.getDayByMMDD(MMDD);
                if (isNotEmpty(dayObject)) {
                    dayObject.setEventPosition(eventID, position);
                }
            }
        }
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Appends the calendar container to the DOM, materializes all months and cells, scrolls to today, and binds click handling.
     *
     * @returns {void}
     */
    render(){

        $("body").append(`<div id="`+this.id+`"></div>`);

        let freeEventType = [...this.eventTypes.values()].find(obj => obj.getType() === "free");
        if(isNotEmpty(freeEventType) && isNotEmpty(freeEventType.getBackgroundColor())){
            fallBackFreeBackgroundColor = freeEventType.getBackgroundColor();
        }

        for (let monthObject of this.months.values()) {
            monthObject.materialize();
            for (let cellObject of monthObject.getCells().values()) {
                cellObject.materialize();
            }
        }

        this.scrollToToday();

        document.getElementById(this.id).addEventListener('click', (event) => {
            this.handleClickEvents(event);
        });
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Scrolls the calendar view to today's cell, centering it on narrow viewports.
     *
     * @returns {void}
     */
    scrollToToday(){
        let todayDate = new Date();
        let todayCellID = this.cells.get(todayDate.getMonth() + "-" + todayDate.getDate()).getHTMLID();

		let todayCellDOMElement = document.getElementById(todayCellID);
        let windowWidth = $(window).width();

        let scrollMode = windowWidth <= 1300 ? "center" : "nearest";

		todayCellDOMElement.scrollIntoView({ behavior: "instant", block: scrollMode, inline: "nearest" });
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Refreshes event orderings and opens the day detail/editor modal window for the given cell.
     *
     * @param {Cell} cell - The clicked or targeted calendar cell.
     * @param {Object} [options] - Navigation history options.
     * @param {boolean} [options.recordHistory=true] - Whether to push this view onto window history.
     * @returns {Promise<void>}
     */
    async openWindowForCell(cell, { recordHistory = true } = {}) {
        if (!cell || !cell.getDay()) return;

        await this.refreshOrderingToEventsPerDay();
        const windowTitle = cell.getWindowTitle();
        const windowContent = cell.getWindowContent(this.eventTypes);

        this.windowGUI.render(windowTitle, windowContent, {
            recordHistory,
            historyKey: `day:${cell.getID()}`,
            restore: () => this.openWindowForCell(cell, { recordHistory: false })
        });
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Resolves a "YYYY-MM-DD" date string to its corresponding calendar cell and opens its day window.
     *
     * @param {string} dateString - Date string in "YYYY-MM-DD" format.
     * @returns {Promise<void>}
     */
    async openWindowForDate(dateString) {
        if (!dateString) return;

        const date = parseLocalDate(dateString);
        const cell = this.getCell(constructDayID(date));
        await this.openWindowForCell(cell);
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Handles delegated click events inside the calendar container and opens the day window when a day cell is clicked.
     *
     * @param {MouseEvent} event - The click event triggered inside the calendar container.
     * @returns {Promise<void>}
     */
    async handleClickEvents(event) {
        if (event.target.classList.contains('day-cell')) {
            const cell = this.getCell(event.target.id);
            await this.openWindowForCell(cell);
        }
    }

    /* ---------------------------------------------------------------------------------------------------------------- */
    
    /**
     * Registers a Cell instance in the calendar's cell lookup map.
     *
     * @param {Cell} cell - The cell to store.
     * @returns {void}
     */
    addCell(cell){
        this.cells.set(cell.getID(), cell);
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Registers a Day instance in the calendar's day lookup map.
     *
     * @param {Day} day - The day to store.
     * @returns {void}
     */
    addDay(day){
        this.days.set(day.getID(), day);
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Registers a Month instance in the calendar's month lookup map.
     *
     * @param {Month} month - The month to store.
     * @returns {void}
     */
    addMonth(month){
        this.months.set(month.getID(), month);
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Retrieves a Cell by its internal ID or HTML element ID (stripping a leading "cell-" prefix if present).
     *
     * @param {string} cellID - Cell ID ("monthIndex-cellNumber") or HTML ID ("cell-monthIndex-cellNumber").
     * @returns {Cell|undefined} The matching Cell, or undefined if not found.
     */
    getCell(cellID){
        return this.cells.get(cellID.replace("cell-", ""));
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Looks up a Day object from a 1-based "MM-DD" string (e.g., "03-15").
     *
     * @param {string} MMDD - Month and day formatted as "MM-DD".
     * @returns {Day|undefined} The matching Day, or undefined if not found.
     */
    getDayByMMDD(MMDD) {
        let [MM, DD] = MMDD.split('-').map(Number);
        return this.days.get(`${MM - 1}-${DD}`);
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Opens the settings modal window via the SettingsView controller.
     *
     * @param {Object} [options] - Navigation history options forwarded to `SettingsView.openSettingsWindow`.
     * @returns {void}
     */
    openSettingsWindow(options) {
        this.settingsView.openSettingsWindow(options);
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Opens the search modal window via the SearchView controller.
     *
     * @param {Object} [options] - Navigation history options forwarded to `SearchView.openSearchWindow`.
     * @returns {void}
     */
    openSearchWindow(options) {
        this.searchView.openSearchWindow(options);
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Refreshes the displayed search results via the SearchView controller.
     *
     * @returns {void}
     */
    updateSearchResults() {
        this.searchView.updateSearchResults();
    }
    
}

