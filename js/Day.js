class Day extends SharedUtilities{
    constructor(date){
        super();
        this.dayNumber = date.getDate();                                                                       
        this.monthIndex = date.getMonth();                                                                   
        this.year = date.getFullYear();                                                                  
        this.weekDayIndex = date.getDay()
        this.events = new Map();
        this.eventPositions = new Map();
        this.id = this.constructDayID(date);
    }

    getID(){
        return this.id;
    }

    getWeekDayIndex(){
        return this.weekDayIndex;
    }

    getWeekDayString(){
        return arrWeekDays[this.weekDayIndex];
    }

    getDayNumber(){
        return this.dayNumber;   // already exists: date.getDate()
    }

    getMonthIndex(){
        return this.monthIndex;
    }

    getMonthNumber(){
        return this.monthIndex+1;
    }

    getMonthString(){
        return arrMonths[this.monthIndex];
    }

    getYear(){
        return this.year;
    }

    getEvents(){
        return this.events;
    }

    isWeekEnd(){
        return (this.weekDayIndex == 0 || this.weekDayIndex == 6);
    }

    addEvent(id, eventObject){
        this.events.set(id, eventObject);
    }

    setEventPosition(eventID, position){
        this.eventPositions.set(eventID, position);
    }
}