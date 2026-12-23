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

    getWindowContent(eventTypes){

        console.log(eventTypes);

        const defaultDateToPick = this.day.getYear() + "-" + prependZeros(this.day.getMonthNumber(), 2) + "-" + prependZeros(this.day.getDayNumber(), 2);

        const eventTypeDropDownItemsNewEvent = buildEventTypeDropdownMenu(eventTypes);

        return `
                <section class="event-section event-creator">

                    <div class="date-picker-group">
                        <input type="date" class="date-input date-input--start" value="`+defaultDateToPick+`">
                        <input type="date" class="date-input date-input--end" value="`+defaultDateToPick+`">
                    </div>
                    <br>
                    <div class="dropdown">
                        <button class="dropdown-toggle">Event Type</button>
                        ${eventTypeDropDownItemsNewEvent}
                    </div>
                    <textarea class="event-description" placeholder="Lorem ipsum" spellcheck="false"></textarea>
                    <br>
                    <div class="action-bar">
                        <img src="./img/add.svg" alt="Add" class="action-btn action-btn--add">
                        <img src="./img/notify.svg" alt="Notify" class="action-btn action-btn--notify action-btn-notify-active">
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