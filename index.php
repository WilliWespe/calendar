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
    <script src="js/WindowGUI.js"></script>
    <script src="js/SearchView.js"></script>
    <script src="js/SettingsView.js"></script>
    <script src="js/Calendar.js"></script>
    <script src="js/EventType.js"></script>
    <script src="js/DateRange.js"></script>
    <script src="js/Month.js"></script>
    <script src="js/Day.js"></script>
    <script src="js/Cell.js"></script>
    <script src="js/CalendarEvent.js"></script>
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
    <?php
        // Display custom footer elements 
        if (file_exists(__DIR__ . '/footer.php')) {
            include __DIR__ . '/footer.php';
        }
    ?>
</body>
</html>
