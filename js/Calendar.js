class Calendar extends SharedUtilities{

    constructor(){
        super();

        this.id = "calendar-container";

        this.eventTypes = new Map();
        this.events = new Map();
        this.months = new Map();
        this.days = new Map();
        this.cells = new Map();

        this.window = new Window();

        this.raw_db_data = [];

        this.db_data_events = [];
        this.db_data_event_date_ranges = [];
        this.db_data_orderings = [];
        this.db_data_event_types = [];
        this.db_data_events_by_date = new Map();
        this.db_data_orderings_by_mm_dd = new Map();

        this.pipeline();
    }

    async pipeline(){

        await this.loadDatabaseData();

        this.createEventTypeObjects();
        this.createEventObjects();
        this.linkDateRangesToEvents();
        this.createCalendarStructure();
        this.createDayObjects();
        this.populateDaysWithEvents();
        this.applyOrderingToEventsPerDay();

        this.render();
    }

    async loadDatabaseData() {
        // Da preProcessDatabaseData ein Objekt liefert, entpacken wir es direkt in die Klassen-Variablen
        const { 
            events, 
            eventDateRanges, 
            orderings, 
            eventTypes, 
            eventsByDate, 
            orderingsByMM_DD 
        } = await preProcessDatabaseData();

        this.db_data_events = events;
        this.db_data_event_date_ranges = eventDateRanges;
        this.db_data_orderings = orderings;
        this.db_data_event_types = eventTypes;
        this.db_data_events_by_date = eventsByDate;
        this.db_data_orderings_by_mm_dd = orderingsByMM_DD; // Jetzt ist es eine gültige Map!
    }

    async refreshOrderingToEventsPerDay(){

        const {
            orderings, 
            orderingsByMM_DD 
        } = await preProcessOrderings();

        this.db_data_orderings = orderings;
        this.db_data_orderings_by_mm_dd = orderingsByMM_DD; 

        this.applyOrderingToEventsPerDay();
    }

    createCalendarStructure(){
        for(var monthIndex=0; monthIndex<arrMonths.length; monthIndex++){                                                                                        // Loop through all months (0-11)

            var month = new Month();
            month.setID(monthIndex);

            this.addMonth(month);

            for(var cellNumber=0; cellNumber<32; cellNumber++){                                                                                    // Loop through all cells of a month (31 days + header)

                // Create new cell, if cellNumber == 0 (most upper cell), add month name from array

                var cell = new Cell();
                cell.setID(monthIndex+'-'+cellNumber);
                cell.setMonth(month);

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
            this.months.get(rollingDateMonth).addDay(day)

            if(rollingDateYear == nextYear){                                                                            // If the loop got into next year
                cell.setCellType("next-year", true);                                                                             // Add this class to the cell, to indicate that it's next year
            }

            if(rollingDateMonth == 1 && rollingDateDay == 29){                                                          // If there is a 29th Feb in this calendar, decrease dayNumber by one, so the loop iterates 366 times
                dayNumber--;
            }

            daysIntoTheFuture++;                                                                                             // Increase days in the future
        }
    }  
    
    createEventTypeObjects(){
        for(let eventTypeItem of this.db_data_event_types){

            let id = eventTypeItem["event_type_id"];
            let type = eventTypeItem["event_type"];
            let backgroundColor = eventTypeItem["event_type_background_color"];

            let eventTypeObject = new EventType(id, type, backgroundColor);

            this.eventTypes.set(id, eventTypeObject);
        }
    }
    
    createEventObjects(){
        for(let eventItem of this.db_data_events){

            let id = eventItem["event_id"];
            let description = eventItem["event_description"];
            let eventTypeObject = this.eventTypes.get(eventItem["event_type"]);
            let dotColor = eventItem["event_dot_color"];
            let includeEventInMail = eventItem["include_event_in_mail"];

            let eventObject = new Event(id, description, eventTypeObject, dotColor, includeEventInMail);

            this.events.set(id, eventObject);
        }
    }

    linkDateRangesToEvents(){
        for(let dateRangeItem of this.db_data_event_date_ranges){

            let id = dateRangeItem["range_id"];
            let startDate = dateRangeItem["start_date"];
            let endDate = dateRangeItem["end_date"];
            let eventObject = this.events.get(dateRangeItem["event_id"]);

            let dateRangeObject = new DateRange(id, startDate, endDate)

            eventObject.addDateRange(id, dateRangeObject);
        }
    }

    populateDaysWithEvents(){
        for(let eventObject of this.events.values()){
            let allDatesOfEvent = eventObject.getAllDates();

            for(let date of allDatesOfEvent.values()){

                let dayObject = this.days.get(this.constructDayID(date));
                if(isNotEmpty(dayObject)){
                    dayObject.addEvent(eventObject.getID(), eventObject);
                }
            }
        }
    }

    applyOrderingToEventsPerDay() {
        for (let dayObject of this.days.values()) {
            dayObject.eventPositions.clear();
        }

        for (let [MMDD, eventIDsAndPosition] of this.db_data_orderings_by_mm_dd) {
            for (let [eventID, position] of Object.entries(eventIDsAndPosition)) {
                let dayObject = this.getDayByMMDD(MMDD);
                if (isNotEmpty(dayObject)) {
                    dayObject.setEventPosition(eventID, position);
                }
            }
        }
    }

    render(){

        $("body").append(`<div id="`+this.id+`"></div>`);

        let freeEventType = [...this.eventTypes.values()].find(obj => obj.type === "free");
        if(isNotEmpty(freeEventType) && isNotEmpty(freeEventType.backgroundColor)){
            fallBackFreeBackgroundColor = freeEventType.backgroundColor;
        }

        for(let monthObject of this.months.values()){
            
            monthObject.materialize();

            let monthIndex = monthObject.getID();
            const cellsOfMonth = new Map(
                [...this.cells].filter(([key, value]) => key.startsWith(`${monthIndex}-`))
            );

            for(let cellObject of cellsOfMonth.values()){
                cellObject.materialize();
            }      
        }

        this.scrollToToday();

        document.getElementById(this.id).addEventListener('click', (event) => {
            this.handleClickEvents(event);
        });
    }

    scrollToToday(){
        let todayDate = new Date();
        let todayCellID = this.cells.get(todayDate.getMonth() + "-" + todayDate.getDate()).getHTMLID();

		let todayCellDOMElement = document.getElementById(todayCellID);
        let windowWidth = $(window).width();

        let scrollMode = windowWidth <= 1300 ? "center" : "nearest";

		todayCellDOMElement.scrollIntoView({ behavior: "instant", block: scrollMode, inline: "nearest" });
    }

    async openWindowForCell(cell, { recordHistory = true } = {}) {
        if (!cell || !cell.getDay()) return;

        await this.refreshOrderingToEventsPerDay();
        const windowTitle = cell.getWindowTitle();
        const windowContent = cell.getWindowContent(this.eventTypes);

        this.window.render(windowTitle, windowContent, {
            recordHistory,
            historyKey: `day:${cell.getID()}`,
            restore: () => this.openWindowForCell(cell, { recordHistory: false })
        });
    }

    async openWindowForDate(dateString) {
        if (!dateString) return;

        const date = parseLocalDate(dateString);
        const cell = this.getCell(this.constructDayID(date));
        await this.openWindowForCell(cell);
    }

    async handleClickEvents(event) {
        if (event.target.classList.contains('day-cell')) {
            const cell = this.getCell(event.target.id);
            await this.openWindowForCell(cell);
        }
    }

    openSettingsWindow({ recordHistory = true } = {}) {
        const windowTitle = firstCharUpperCase(translate("Settings"));
        const windowContent = this.getSettingsWindowContent();

        this.window.render(windowTitle, windowContent, {
            recordHistory,
            historyKey: "settings",
            restore: () => this.openSettingsWindow({ recordHistory: false })
        });
    }

    getSettingsWindowContent() {
        const currentLang = pendingLanguage ?? userLanguage;

        const existingTypeEditorsHTML = [...this.eventTypes.values()].map(eventType => {
            const id = escapeHtml(eventType.getID());
            const rawName = eventType.getType() ?? '';
            const displayName = firstCharUpperCase(translate(rawName));
            const hex = normalizeHex(eventType.getBackgroundColor());

            const inputStyleAttr = hex
                ? ` style="background: linear-gradient(to left top, ${hex}, #fff);"`
                : '';
            const checkedAttr = hex ? ' checked' : '';
            const colorPickerHTML = hex
                ? `<input type="color" class="color-picker" value="${hex}">`
                : '';

            return `
                <div class="section-rule"></div>

                <div class="event-type-editor"
                     data-event-type-id="${id}"
                     data-last-color="${hex ?? '#cc00cc'}">
                    <input type="text"
                           class="event-type-editor-input"
                           placeholder="${escapeHtml(displayName)}"
                           value="${escapeHtml(displayName)}"
                           data-raw-name="${escapeHtml(rawName)}"
                           data-displayed-name="${escapeHtml(displayName)}"${inputStyleAttr}>
                    <div class="event-type-editor-label">
                        `+translate('Background Color')+` <input type="checkbox" class="event-type-bg-checkbox"${checkedAttr}>
                    </div>
                    <div class="action-bar">
                        <img src="./img/save.svg" alt="Save" class="action-btn action-btn--save">
                        <img src="./img/delete.svg" alt="Delete" class="action-btn action-btn--delete">
                        ${colorPickerHTML}
                    </div>
                </div>
            `;
        }).join('');

        return `
            <section id="settings">

                <div id="language-settings" class="settings-group">
                    <span class="settings-title">`+translate('Language')+`:</span>
                    <br>
                    <select name="language" id="language-select">
                        <option value="en"${currentLang === 'en' ? ' selected' : ''}>`+firstCharUpperCase(translate('english'))+`</option>
                        <option value="de"${currentLang === 'de' ? ' selected' : ''}>`+firstCharUpperCase(translate('german'))+`</option>
                    </select>
                </div>

                <hr>

                <div id="event-type-settings" class="settings-group">
                    <span class="settings-title">`+translate('Event Types')+`:</span>

                    ${existingTypeEditorsHTML}

                    <div class="section-rule"></div>

                    <div class="event-type-editor event-type-editor--new" data-last-color="#cc00cc">
                        <input type="text" class="event-type-editor-input" placeholder="`+translate('New Event Type')+`">
                        <div class="event-type-editor-label">
                            `+translate('Background Color')+` <input type="checkbox" class="event-type-bg-checkbox">
                        </div>
                        <div class="action-bar">
                            <img src="./img/add.svg" alt="Add" class="action-btn action-btn--add">
                        </div>
                    </div>

                </div>

            </section>
        `;
    }

    openSearchWindow({ recordHistory = true } = {}) {
        const windowTitle = firstCharUpperCase(translate("Search"));
        const windowContent = this.getSearchWindowContent();

        this.window.render(windowTitle, windowContent, {
            recordHistory,
            historyKey: "search",
            restore: () => this.openSearchWindow({ recordHistory: false })
        });

        this.updateSearchResults();
    }

    getSearchWindowContent() {
        const eventTypeCheckboxesHTML = [...this.eventTypes.values()].map(eventType => {
            const id = escapeHtml(eventType.getID());
            const label = escapeHtml(firstCharUpperCase(translate(eventType.getType() ?? '')));
            return `<div>${label} <input type="checkbox" class="search-filter-event-type" value="${id}" checked></div>`;
        }).join('\n');

        // Monday (1) through Sunday (0)
        const weekDayOrder = [1, 2, 3, 4, 5, 6, 0];
        const weekDayCheckboxesHTML = weekDayOrder.map(dayIndex => {
            const label = escapeHtml(firstCharUpperCase(translate(arrWeekDays[dayIndex])));
            return `<div>${label} <input type="checkbox" class="search-filter-weekday" value="${dayIndex}"></div>`;
        }).join('\n');

        return `
            <section id="search-section">

                <div class="search-bar-wrapper">

                    <div class="dropdown dropdown--filter">
                        <button type="button" id="search-filter">
                            <label for="search-bar">search</label>
                            <span class="filter-knob filter-knob--top"></span>
                            <span class="filter-knob filter-knob--middle"></span>
                            <span class="filter-knob filter-knob--bottom"></span>
                        </button>

                        <div class="dropdown-menu dropdown-menu--filter">
                            <span class="dropdown-item">
                                `+translate('Start Date')+` <input type="date" id="search-filter-start-date" class="date-input">
                            </span>
                            <span class="dropdown-item">
                                `+translate('End Date')+` <input type="date" id="search-filter-end-date" class="date-input">
                            </span>
                            <span class="dropdown-item search-filter-group">
                                <a href="#" class="search-filter-clear-all">`+translate('Clear All')+`</a> | <a href="#" class="search-filter-select-all">`+translate('Select All')+`</a>
                                ${eventTypeCheckboxesHTML}
                            </span>
                            <span class="dropdown-item search-filter-group">
                                <a href="#" class="search-filter-clear-all">`+translate('Clear All')+`</a> | <a href="#" class="search-filter-select-all">`+translate('Select All')+`</a>
                                ${weekDayCheckboxesHTML}
                            </span>
                            <span class="dropdown-item">
                                <div>`+translate('Sort by')+`</div>
                                <input type="radio" id="sort-title-asc" name="search-results-order" value="desc-asc">
                                <label for="sort-title-asc">`+translate('Description')+` (a-z)</label><br>
                                <input type="radio" id="sort-title-desc" name="search-results-order" value="desc-desc">
                                <label for="sort-title-desc">`+translate('Description')+` (z-a)</label><br>
                                <input type="radio" id="sort-date-asc" name="search-results-order" value="date-asc" checked>
                                <label for="sort-date-asc">`+translate('Datum')+` (`+translate('ascending')+`)</label><br>
                                <input type="radio" id="sort-date-desc" name="search-results-order" value="date-desc">
                                <label for="sort-date-desc">`+translate('Datum')+` (`+translate('descending')+`)</label>
                            </span>
                        </div>
                    </div>

                    <input type="text" name="search" id="search-bar" placeholder="`+translate('Search something')+`" autocomplete="off">

                </div>

                <div id="search-results"></div>

            </section>
        `;
    }

    eventMatchesDateAndWeekdayFilters(eventObj, filterStart, filterEnd, selectedWeekdays) {
        const hasDateFilter = Boolean(filterStart || filterEnd);
        const hasWeekdayFilter = selectedWeekdays.size > 0 && selectedWeekdays.size < 7;

        if (!hasDateFilter && !hasWeekdayFilter) {
            return true;
        }

        const ranges = [...eventObj.getAllDateRanges().values()];
        if (ranges.length === 0) {
            return false;
        }

        for (const range of ranges) {
            const rangeStart = range.getStartDate();
            const rangeEnd = range.getEndDate();

            const clampedStart = filterStart && filterStart > rangeStart ? filterStart : rangeStart;
            const clampedEnd = filterEnd && filterEnd < rangeEnd ? filterEnd : rangeEnd;

            // Inclusive overlap check
            if (clampedStart > clampedEnd) {
                continue;
            }

            if (!hasWeekdayFilter) {
                return true;
            }

            // Any span of 7 consecutive days covers all 7 weekdays, so at most 7 iterations are needed
            const dt = new Date(clampedStart);
            for (let step = 0; step < 7 && dt <= clampedEnd; step++) {
                if (selectedWeekdays.has(dt.getDay())) {
                    return true;
                }
                dt.setDate(dt.getDate() + 1);
            }
        }

        return false;
    }

    getEventBoundaryTimestamp(eventObj, bound = 'earliest') {
        const ranges = [...eventObj.getAllDateRanges().values()];
        if (ranges.length === 0) {
            return bound === 'earliest' ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY;
        }

        if (bound === 'earliest') {
            return Math.min(...ranges.map(r => r.getStartDate().getTime()));
        }
        return Math.max(...ranges.map(r => r.getEndDate().getTime()));
    }

    updateSearchResults() {
        const searchSection = document.getElementById('search-section');
        const resultsContainer = document.getElementById('search-results');
        if (!searchSection || !resultsContainer) return;

        const query = searchSection.querySelector('#search-bar')?.value ?? '';
        const startVal = searchSection.querySelector('#search-filter-start-date')?.value ?? '';
        const endVal = searchSection.querySelector('#search-filter-end-date')?.value ?? '';
        const filterStart = startVal ? parseLocalDate(startVal) : null;
        const filterEnd = endVal ? parseLocalDate(endVal) : null;

        const selectedEventTypes = new Set(
            [...searchSection.querySelectorAll('.search-filter-event-type:checked')].map(cb => cb.value)
        );
        const selectedWeekdays = new Set(
            [...searchSection.querySelectorAll('.search-filter-weekday:checked')].map(cb => Number(cb.value))
        );
        const sortBy = searchSection.querySelector('input[name="search-results-order"]:checked')?.value ?? 'date-asc';

        // calendar.events is keyed by event_id, guaranteeing each event appears at most once
        const filteredEvents = [...this.events.values()].filter(eventObj => {
            const eventType = eventObj.getType();
            const eventTypeId = eventType?.getID() ?? '';

            if (!selectedEventTypes.has(eventTypeId)) {
                return false;
            }

            if (!this.eventMatchesDateAndWeekdayFilters(eventObj, filterStart, filterEnd, selectedWeekdays)) {
                return false;
            }

            const rawType = eventType?.getType() ?? '';
            const translatedType = translate(rawType);
            return fuzzyMatchFields(query, [
                eventObj.getDescription() ?? '',
                rawType,
                translatedType
            ]);
        });

        filteredEvents.sort((a, b) => {
            const descA = a.getDescription() ?? '';
            const descB = b.getDescription() ?? '';

            switch (sortBy) {
                case 'desc-asc':
                    return descA.localeCompare(descB, undefined, { sensitivity: 'base' });
                case 'desc-desc':
                    return descB.localeCompare(descA, undefined, { sensitivity: 'base' });
                case 'date-desc': {
                    const diff = this.getEventBoundaryTimestamp(b, 'latest') - this.getEventBoundaryTimestamp(a, 'latest');
                    return diff !== 0 ? diff : descA.localeCompare(descB, undefined, { sensitivity: 'base' });
                }
                case 'date-asc':
                default: {
                    const diff = this.getEventBoundaryTimestamp(a, 'earliest') - this.getEventBoundaryTimestamp(b, 'earliest');
                    return diff !== 0 ? diff : descA.localeCompare(descB, undefined, { sensitivity: 'base' });
                }
            }
        });

        if (filteredEvents.length === 0) {
            resultsContainer.innerHTML = `<p class="search-empty-state">`+translate('No matching events found.')+`</p>`;
            return;
        }

        resultsContainer.innerHTML = filteredEvents
            .map(eventObj => this.buildSearchResultItemHTML(eventObj))
            .join('\n<hr>\n');
    }

    buildSearchResultItemHTML(eventObj) {
        const eventType = eventObj.getType();
        const eventTypeLabel = escapeHtml(firstCharUpperCase(translate(eventType?.getType() ?? '')));
        const eventTypeBgHex = normalizeHex(eventType?.getBackgroundColor());
        const toggleStyleAttr = eventTypeBgHex
            ? ` style="background: linear-gradient(to left top, ${eventTypeBgHex}, #fff);"`
            : '';

        const dotColorHex = normalizeHex(eventObj.getDotColor()) ?? '#cc00cc';
        const colorPickerHTML = eventTypeBgHex
            ? ''
            : `<input type="color" class="color-picker" value="${dotColorHex}" disabled>`;

        const notifyClass = eventObj.getIncludeEventInMail()
            ? 'action-btn-notify-active'
            : 'action-btn-notify-inactive';

        const sortedRanges = [...eventObj.getAllDateRanges().values()].sort((a, b) =>
            (a.getStartDate() - b.getStartDate()) || (a.getEndDate() - b.getEndDate())
        );

        const chipsHTML = sortedRanges.map((range, index) => {
            const bgColor = DATE_CHIP_COLORS[Math.floor(Math.random()*DATE_CHIP_COLORS.length)];
            const label = escapeHtml(formatDateRangeChipLabel(range));

            return `
                <div class="date-chip"
                     style="background:${bgColor};"
                     data-start-date="${escapeHtml(range.getStartDateString())}"
                     data-end-date="${escapeHtml(range.getEndDateString())}">
                    ${label}
                </div>
            `;
        }).join('');

        const firstRange = sortedRanges[0];
        const firstStart = escapeHtml(firstRange?.getStartDateString() ?? '');
        const firstEnd = escapeHtml(firstRange?.getEndDateString() ?? '');

        return `
            <section class="event-section event-editor event-section--readonly">
                <div class="event-dates">
                    ${chipsHTML}
                </div>
                <br>
                <div class="date-picker-group">
                    <input type="date" class="date-input date-input--start" value="${firstStart}" disabled>
                    <input type="date" class="date-input date-input--end" value="${firstEnd}" disabled>
                </div>
                <br>
                <div class="dropdown">
                    <button type="button" class="dropdown-toggle" disabled${toggleStyleAttr}>${eventTypeLabel}</button>
                </div>
                <textarea class="event-description" placeholder="Lorem ipsum" spellcheck="false" disabled>${escapeHtml(eventObj.getDescription() ?? '')}</textarea>
                <br>
                <div class="action-bar">
                    <img src="./img/notify.svg" alt="Notify" class="action-btn action-btn--notify ${notifyClass}">
                    ${colorPickerHTML}
                </div>
            </section>
        `;
    }
    
    addCell(cell){
        this.cells.set(cell.getID(), cell);
    }

    addDay(day){
        this.days.set(day.getID(), day);
    }

    addMonth(month){
        this.months.set(month.getID(), month);
    }

    getCell(cellID){
        return this.cells.get(cellID.replace("cell-", ""));
    }

    getDayByMMDD(MMDD) {
        let [MM, DD] = MMDD.split('-').map(Number);
        return this.days.get(`${MM - 1}-${DD}`);
    }
    
}

