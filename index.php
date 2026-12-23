<?php

require_once __DIR__ . '/php/helper-functions.php';

?>
<!DOCTYPE html>
<html lang="en">
<head>

    <meta charset="utf-8">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <!--<meta name="viewport" content="width=device-width, initial-scale=1">-->
    <meta name="description" content="">
    <meta name="author" content="">
    <meta name="csrf-token" content="<?php echo htmlspecialchars(getCsrfToken()); ?>">
    
    <title>Calendar</title>	

    <link id="icon" rel="shortcut icon" type="image/x-icon" href="../favicon.ico"/>
	
    <link href="css/styles.css" rel="stylesheet">
    <link href="css/googleFonts/font.css" rel="stylesheet">

    <script src="js/jquery.js"></script>
    <script src="js/jquery-ui.js"></script>
    <script src="js/SharedUtilities.js"></script>
    <script src="js/Window.js"></script>
    <script src="js/Calendar.js"></script>
    <script src="js/EventType.js"></script>
    <script src="js/DateRange.js"></script>
    <script src="js/Month.js"></script>
    <script src="js/Day.js"></script>
    <script src="js/Cell.js"></script>
    <script src="js/Event.js"></script>
    <script src="js/event-and-date-crud.js"></script>
    <script src="js/global-variables-and-parameters.js"></script>
    <script src="js/init.js"></script>
    <script src="js/translate.js"></script>
    <script src="js/helper-functions.js"></script>
    <script src="js/DOMEventListeners.js"></script>    
</head>

<script>

	$(document).ready(function(){
        initializeApp(); 
	});

</script>

<body>
    
    <button onclick="addEvent()">Add event</button>
    <button onclick="preProcessCalendarData()">Fetch Data</button>
    <button onclick="addEventType('frei', 'e6a321')">Add event type</button>
    <button onclick="deleteEvent('f08db250-ecfe-11f1-b2ac-4c796e9137c8')">Delete event</button>
    <button onclick="editEvent('2175253f-af7a-11f1-b3a4-4c796e9137c8', 'Test', '37940a20-ad44-11f1-834f-4c796e9137c8', eventDotColor = 'ffffff', includeEventInMail = 0)">Edit Event</button>
    <button onclick="changeEventPosition('f08db250-ecfe-11f1-b2ac-4c796e9137c8', 1, 10, -1)">Change order</button>
    <button onclick="addDateRangeToEvent('c0433454-cfe5-11f1-a3bd-4c796e9137c8', '2028-04-07', '2028-04-07')">Add Date Range to Existing Event</button>
    <button onclick="editEventDateRange('2212b0d5-ed00-11f1-b2ac-4c796e9137c8', '22123a13-ed00-11f1-b2ac-4c796e9137c8', '2026-01-08', '2026-01-15')">Edit Range</button>
    <button onclick="deleteEventDateRange('b278fb20-af7d-11f1-b3a4-4c796e9137c8', '9528971e-af7a-11f1-b3a4-4c796e9137c8')">Delete Range</button>

    

    <?php
        // Display custom footer elements 
        if (file_exists(__DIR__ . '/footer.php')) {
            include __DIR__ . '/footer.php';
        }
    ?>
</body>
</html>
