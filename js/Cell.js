class Cell {

    /**
     * Creates a grid cell belonging to a specific Month column.
     *
     * @param {string} id - Unique cell identifier in "monthIndex-cellNumber" format.
     * @param {Month} month - Parent Month instance.
     */
    constructor(id, month) { 
        this.id = id; 
        this.month = month; 
        this.day = null; 
        this.cellType = new Set(); 
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Appends the cell's HTML markup to its parent month column in the DOM and applies visual styling.
     *
     * @returns {void}
     */
    materialize(){

        let monthColumnHTMLID = this.month.getHTMLID();
        let cellHTMContent = this.getHTMLContent();
        let cellHTML = `
            <div id="`+this.getHTMLID()+`">`+cellHTMContent+`</div>
        `;
        
        $("#"+monthColumnHTMLID).append(cellHTML);

        this.applyStyling();
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Applies CSS classes, background gradients, multi-day border lines, and single-day dot indicators to the cell's DOM element.
     *
     * @returns {void}
     */
    applyStyling(){

        $("#"+this.getHTMLID()).removeClass();
        $("#"+this.getHTMLID()).removeAttr('style');

        let cssClassesToApply = ['cell', ...this.cellType];

        $("#"+this.getHTMLID()).addClass(cssClassesToApply);

        let indicatorColors = this.getIndicatorColors();

        let allBackgroundColors = [...new Set(indicatorColors[0])];
        let allLineColors = indicatorColors[1];
        let allDotColors = indicatorColors[2];

        if(allBackgroundColors.length == 1){
            allBackgroundColors.push(defaultBackgroundColor);
        }

        let indicatorBox = $("#"+this.getHTMLID()+"-event-indicator-box");                                                              
        
        if(allBackgroundColors.length > 1){
            let gradient = "linear-gradient(to top left";                                                               // Initialise gradient
            for(var backgroundColorIndex = 0; backgroundColorIndex < allBackgroundColors.length; backgroundColorIndex++){
                gradient += ",#"+allBackgroundColors[backgroundColorIndex];
            }
            gradient += ")";
            $("#"+this.getHTMLID()).css("background", gradient);
        }   
    
        if(allLineColors.length > 0){                         
            indicatorBox.css("border-right", "solid "+averageHexColors(allLineColors)+" 5px");                      
        }
        if(allDotColors.length > 0){      
            let averageDotColor = averageHexColors(allDotColors);                                                            
            indicatorBox.html("&#9679;");
            indicatorBox.css("color", averageDotColor)
        }
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Collects background colors, multi-day line colors, and single-day dot colors for this cell's Day and its events.
     *
     * @returns {[string[], string[], string[]]} Tuple of `[backgroundColors, lineColors, dotColors]` hex arrays.
     */
    getIndicatorColors(){

        let allBackgroundColors = [];
        let allLineColors = [];
        let allDotColors = [];

        if(isNotEmpty(this.day)){

            if(this.day.isWeekEnd()){
                allBackgroundColors.push(fallBackFreeBackgroundColor);
            }

            let eventObjects = this.day.getEvents();

            if(isNotEmpty(eventObjects)){
                for(let eventItem of eventObjects.values()){

                    let eventTypeObject = eventItem.getType();
                    let backgroundColor = eventTypeObject.getBackgroundColor();

                    let dotColor = eventItem.getDotColor();

                    if(isNotEmpty(backgroundColor)){
                        allBackgroundColors.push(backgroundColor);
                    }
                    else if(isNotEmpty(dotColor)){
                        let isCurrentEventMultiDay = eventItem.getMultiDateRangesForDay(this.day).length > 0;

                        if(isCurrentEventMultiDay){
                            allLineColors.push(dotColor);
                        }
                        else{
                            allDotColors.push(dotColor);
                        }
                    }
                }
            }
        }

        return [allBackgroundColors, allLineColors, allDotColors];
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Generates the inner HTML for this cell (month header label, day weekday/number with indicator box, or empty string).
     *
     * @returns {string} Inner HTML content for the cell element.
     */
    getHTMLContent(){
        if(this.getCellType("month-cell")){
            let monthName = arrMonths[this.month.getID()];
            return firstCharUpperCase(translate(monthName));
        }
        else if(isNotEmpty(this.day)){

            let weekDayString = translate(this.day.getWeekDayString());

            let dayNumber = this.day.getDayNumber();

            return `
                <div id="`+this.getHTMLID()+`-date">`+firstCharUpperCase(weekDayString.slice(0,2)) + " " + dayNumber+`</div>
                <div id="`+this.getHTMLID()+`-event-indicator-box"></div>
            `;
        }
        else{
            return "";
        }
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Formats a localized full date title (e.g. "Thursday, 24. December 2026") for the day modal header.
     *
     * @returns {string} Formatted window title string.
     */
    getWindowTitle(){
        let dayObject = this.day;
        return (
            firstCharUpperCase(translate(dayObject.getWeekDayString())) + ", " + 
            dayObject.getDayNumber() + ". " + 
            firstCharUpperCase(translate(dayObject.getMonthString())) + " " + 
            dayObject.getYear()
        );
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Builds the HTML markup for the day modal window, including the new-event creator form and ordered event editors.
     *
     * @param {Map<string, EventType>} eventTypes - Available event types used to populate dropdown menus.
     * @returns {string} HTML string for the day modal body.
     */
    getWindowContent(eventTypes) {
        const defaultDateToPick =
            this.day.getYear() + "-" +
            prependZeros(this.day.getMonthNumber(), 2) + "-" +
            prependZeros(this.day.getDayNumber(), 2);

        const eventTypeDropdownMenu = buildEventTypeDropdownMenu(eventTypes);

        let html = `
            <section class="event-section event-creator">

                <div class="date-picker-group">
                    <input type="date" class="date-input date-input--start" value="${defaultDateToPick}">
                    <input type="date" class="date-input date-input--end" value="${defaultDateToPick}">
                </div>
                <br>
                <div class="dropdown">
                    <button class="dropdown-toggle">Event Type</button>
                    ${eventTypeDropdownMenu}
                </div>
                <textarea class="event-description" placeholder="Lorem ipsum" spellcheck="false"></textarea>
                <br>
                <div class="action-bar">
                    <img src="./img/add.svg" alt="Add" class="action-btn action-btn--add">
                    <img src="./img/notify.svg" alt="Notify" class="action-btn action-btn--notify action-btn-notify-active">
                </div>

            </section>
        `;

        const orderedEvents = this.day.getOrderedEvents();

        if (orderedEvents.length > 0) {
            const eventEditorsHTML = orderedEvents
                .map(eventObj => renderEventCard(eventObj, { activeDay: this.day, eventTypeDropdownMenu }))
                .join('\n<hr class="event-editor-divider">\n');

            html += `
                <hr>
                <div class="event-editors-list" data-month="${this.day.getMonthNumber()}" data-day="${this.day.getDayNumber()}">
                    ${eventEditorsHTML}
                </div>
            `;
        }

        return html;
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Returns the cell's internal ID.
     *
     * @returns {string} Cell ID in "monthIndex-cellNumber" format.
     */
    getID(){
        return this.id;
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Returns the DOM element ID attribute value for this cell.
     *
     * @returns {string} HTML ID prefixed with "cell-".
     */
    getHTMLID(){
        return 'cell-'+this.id;
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Adds or removes a CSS modifier class tracked on this cell.
     *
     * @param {string} key - CSS class name (e.g. "month-cell", "day-cell", "next-year").
     * @param {boolean} value - True to add the class, false to remove it.
     * @returns {void}
     */
    setCellType(key, value){
        value ? this.cellType.add(key) : this.cellType.delete(key);
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Checks whether a given CSS modifier class is assigned to this cell.
     *
     * @param {string} key - CSS class name to check.
     * @returns {boolean} True if the class is set on this cell.
     */
    getCellType(key){
        return this.cellType.has(key);
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Returns the Day instance bound to this cell, if any.
     *
     * @returns {Day|null} Bound Day instance, or null for header/empty cells.
     */
    getDay(){
        return this.day;
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Binds a Day instance to this cell.
     *
     * @param {Day} day - Day instance representing the calendar date in this cell.
     * @returns {void}
     */
    setDay(day){
        this.day = day;
    }
}