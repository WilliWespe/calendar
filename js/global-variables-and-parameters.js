var arrMonths = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];    // Array with all months in order
var arrWeekDays = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];                                        // Array with all weekdays in order, starting on Sunday

var today = new Date();                                             // Get todays Date
var currentYear = today.getFullYear();                                // Get todays year
var nextYear = currentYear+1;

let userLanguage = 'en';
let dictionary = {};

let fallBackFreeBackgroundColor = 'e4ff00';
let defaultBackgroundColor = 'ffffff';

const DATE_CHIP_COLORS = [
    '#fdffb6',
    '#caffbf',
    '#9bf6ff',
    '#a0c4ff',
    '#ffadad',
    '#ffd6a5',
    '#bdb2ff',
    '#ffc6ff'
];

let calendar = null;

let pendingLanguage = null;