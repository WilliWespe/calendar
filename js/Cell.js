class Cell {

    constructor(){
        
        this.day = null;
        this.month = new Month();
        this.id = new String();
        this.cellType = new Map();
    }

    materialize(){

        let monthColumnHTMLID = this.month.getHTMLID();
        let cellHTMContent = this.getHTMLContent();
        let cellHTML = `
            <div id="`+this.getHTMLID()+`">`+cellHTMContent+`</div>
        `;
        
        $("#"+monthColumnHTMLID).append(cellHTML);

        this.applyStyling();
    }

    applyStyling(){

        $("#"+this.getHTMLID()).removeClass();
        $("#"+this.getHTMLID()).removeAttr('style');

        let cssClassesToApply = ['cell'];

        for(let [infoKey, infoValue] of this.cellType){
            if(infoValue){
                cssClassesToApply.push(infoKey);
            }
        }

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

    getWindowTitle(){
        let dayObject = this.day;
        return (
            firstCharUpperCase(translate(dayObject.getWeekDayString())) + ", " + 
            dayObject.getDayNumber() + ". " + 
            firstCharUpperCase(translate(dayObject.getMonthString())) + " " + 
            dayObject.getYear()
        );
    }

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
                .map(eventObj => this.buildEventEditorHTML(eventObj, eventTypeDropdownMenu))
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

    buildEventEditorHTML(eventObj, eventTypeDropdownMenu) {
        const eventId = escapeHtml(eventObj.getID());
        const eventType = eventObj.getType();
        const eventTypeId = escapeHtml(eventType?.getID() ?? '');
        const eventTypeLabel = escapeHtml(firstCharUpperCase(translate(eventType?.getType() ?? '')));
        const eventTypeBgHex = normalizeHex(eventType?.getBackgroundColor());
        const toggleStyleAttr = eventTypeBgHex
            ? ` style="background: linear-gradient(to left top, ${eventTypeBgHex}, #fff);"`
            : '';

        const rawDotColor = eventObj.getDotColor() ?? '';
        const dotColorHex = normalizeHex(rawDotColor) ?? '#cc00cc';
        const colorPickerHTML = eventTypeBgHex
            ? ''
            : `<input type="color" class="color-picker" value="${dotColorHex}">`;

        const notifyClass = eventObj.getIncludeEventInMail()
            ? 'action-btn-notify-active'
            : 'action-btn-notify-inactive';

        // Sort date ranges chronologically and select the one matching the clicked day (or the first)
        const sortedRanges = [...eventObj.getAllDateRanges().values()].sort((a, b) =>
            a.getStartDateString().localeCompare(b.getStartDateString())
        );

        const activeRange =
            sortedRanges.find(r => r.containsMonthDay(this.day.getMonthIndex(), this.day.getDayNumber())) ??
            sortedRanges[0];

        const chipsHTML = sortedRanges.map((range, index) => {
            const bgColor = DATE_CHIP_COLORS[Math.floor(Math.random()*DATE_CHIP_COLORS.length)];
            const isSelected = activeRange && range.getID() === activeRange.getID();
            const selectedClass = isSelected ? ' date-chip--selected' : '';
            const label = escapeHtml(formatDateRangeChipLabel(range));

            return `
                <div class="date-chip${selectedClass}"
                     style="background:${bgColor};"
                     data-range-id="${escapeHtml(range.getID())}"
                     data-start-date="${escapeHtml(range.getStartDateString())}"
                     data-end-date="${escapeHtml(range.getEndDateString())}">
                    ${label} <span class="date-chip-remove">&#10006;</span>
                </div>
            `;
        }).join('');

        const activeRangeId = escapeHtml(activeRange?.getID() ?? '');
        const activeStart = escapeHtml(activeRange?.getStartDateString() ?? '');
        const activeEnd = escapeHtml(activeRange?.getEndDateString() ?? '');

        return `
            <section class="event-section event-editor"
                     data-event-id="${eventId}"
                     data-dot-color="${escapeHtml(rawDotColor)}">

                <div class="event-dates">
                    ${chipsHTML}
                    <div class="date-chip date-chip--add">+</div>
                </div>
                <br>
                <div class="new-date-picker-container"></div>
                <div class="date-picker-group date-picker-group--edit"
                     data-range-id="${activeRangeId}"
                     data-original-start="${activeStart}"
                     data-original-end="${activeEnd}">
                    <input type="date" class="date-input date-input--start" value="${activeStart}">
                    <input type="date" class="date-input date-input--end" value="${activeEnd}">
                </div>
                <br>
                <div class="dropdown">
                    <button class="dropdown-toggle" data-selected-id="${eventTypeId}"${toggleStyleAttr}>${eventTypeLabel}</button>
                    ${eventTypeDropdownMenu}
                </div>
                <textarea class="event-description" placeholder="Lorem ipsum" spellcheck="false">${escapeHtml(eventObj.getDescription())}</textarea>
                <br>
                <div class="action-bar">
                    <div class="reorder-btn reorder-btn--up" data-change="-1">&lt;</div>
                    <div class="reorder-btn reorder-btn--down" data-change="1">&gt;</div>
                    <img src="./img/save.svg" alt="Save" class="action-btn action-btn--save">
                    <img src="./img/delete.svg" alt="Delete" class="action-btn action-btn--delete">
                    <img src="./img/notify.svg" alt="Notify" class="action-btn action-btn--notify ${notifyClass}">
                    ${colorPickerHTML}
                </div>

            </section>
        `;
    }

    setID(id){
        this.id = id;
    }

    getID(){
        return this.id;
    }

    getHTMLID(){
        return 'cell-'+this.id;
    }

    setCellType(key, value){
        this.cellType.set(key, value);
    }

    getCellType(key){
        return this.cellType.get(key);
    }

    getDay(){
        return this.day;
    }

    setDay(day){
        this.day = day;
    }

    setMonth(month){
        this.month = month;
    }
}