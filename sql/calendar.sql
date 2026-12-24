-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: localhost
-- Erstellungszeit: 24. Dez 2026 um 15:04
-- Server-Version: 10.4.28-MariaDB
-- PHP-Version: 8.2.4

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Datenbank: `calendar`
--

-- --------------------------------------------------------

--
-- Tabellenstruktur für Tabelle `dictionary`
--

CREATE TABLE `dictionary` (
  `en` varchar(255) NOT NULL,
  `de` varchar(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Daten für Tabelle `dictionary`
--

INSERT INTO `dictionary` (`en`, `de`) VALUES
('april', 'april'),
('Are you sure you want to delete', 'Möchtest Du wirklich diesen Event Typ löschen:'),
('Are you sure you want to delete the date range', 'Möchtest Du dieses Datum wirklich löschen'),
('Are you sure you want to delete this event?', 'Möchtest Du dieses Event wirklich löschen?'),
('ascending', 'aufsteigend'),
('august', 'august'),
('Background Color', 'Hintergrundfarbe'),
('birthday', 'geburtstag'),
('calendar', 'kalender'),
('Change must be exactly +1 or -1.', 'Änderung muss genau +1 oder -1 sein.'),
('Clear All', 'Auswahl aufheben'),
('Date range must include \'start\'', 'Datum muss ein Startdatum beinhalten.'),
('december', 'dezember'),
('descending', 'absteigend'),
('Description', 'Beschreibung'),
('End Date', 'Enddatum'),
('english', 'englisch'),
('Event description cannot be empty.', 'Die Event-Beschreibung darf nicht leer sein.'),
('Event not found', 'Event nicht gefunden'),
('Event ordering not found for this date.', 'Keine Eventsortierung gefunden für dieses Datum.'),
('Event type cannot be empty.', 'Event Typ darf nicht leer sein.'),
('Event type ID and name cannot be empty.', 'Event Typ ID und Name dürfen nicht leer sein.'),
('Event type name cannot be empty.', 'Event Typ Name darf nicht leer sein.'),
('Event type not found.', 'Event Typ nicht gefunden.'),
('Event Types', 'Event Typen'),
('february', 'februar'),
('free', 'frei'),
('friday', 'freitag'),
('german', 'deutsch'),
('Invalid hex color format.', 'Invalides Hex Farben Format.'),
('january', 'januar'),
('july', 'juli'),
('june', 'juni'),
('Language', 'Sprache'),
('march', 'märz'),
('may', 'mai'),
('Missing eventId.', 'Fehlende eventId.'),
('Missing eventTypeId.', 'Fehlende Event Typ ID.'),
('Missing parameters for deleting date range.', 'Fehlende Parameter um Datum zu löschen.'),
('Missing parameters for editing date range.', 'Fehlende Parameter um Datum zu modifizieren.'),
('Missing required eventId or startDate.', 'eventId oder Startdatum fehlt.'),
('Missing required parameters for position change.', 'Fehlende Parameter um Position des Events zu ändern.'),
('monday', 'montag'),
('New Event Type', 'Neuer Event Typ'),
('No eventId passed', 'Keine eventId angegeben'),
('No matching events found.', 'Keine passenden Events gefunden.'),
('november', 'november'),
('october', 'oktober'),
('Please change the event type of those events or delete all of them first.', 'Bitte ändere zuerst den Event Typ dieser Events oder lösche die Events.'),
('Please enter a name for the new event type.', 'Bitte gib einen Namen für einen neuen Event Typ ein.'),
('Please select an event type.', 'Bitte wähle einen Event Type aus.'),
('saturday', 'samstag'),
('Search', 'Suche'),
('Search something', 'Suche etwas'),
('Select All', 'Alle auswählen'),
('september', 'september'),
('Settings', 'Einstellungen'),
('Sort by', 'Sortieren'),
('Start Date', 'Startdatum'),
('Start date must be <= end date', 'Startdatum muss <= Enddatum sein'),
('Start date must be before or equal to end date.', 'Das Startdatum muss kleiner oder gleich dem Enddatum sein.'),
('stuff', 'sonstiges'),
('sunday', 'sonntag'),
('This event type cannot be deleted because it is currently used by this many event(s): ', 'Dieser Event Typ kann nicht gelöscht werden, da er im Moment von dieser Anzahl an Events verwendet wird: '),
('This is the last date range of this event. Deleting it will delete the entire event', 'Das ist das letzte Datum dieses Events. Wenn Du das Datum löscht, wird auch das Event gelöscht'),
('This was the last date range of the event. The entire event has been deleted.', 'Das war das letzte Datum des Events. Das Event wurde komplett gelöscht.'),
('thursday', 'donnerstag'),
('tuesday', 'dienstag'),
('wednesday', 'mittwoch');

-- --------------------------------------------------------

--
-- Tabellenstruktur für Tabelle `events`
--

CREATE TABLE `events` (
  `event_id` char(36) NOT NULL,
  `event_description` varchar(2000) NOT NULL,
  `event_type` char(36) NOT NULL,
  `event_dot_color` varchar(6) DEFAULT NULL,
  `include_event_in_mail` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Tabellenstruktur für Tabelle `event_date_ranges`
--

CREATE TABLE `event_date_ranges` (
  `range_id` char(36) NOT NULL,
  `event_id` char(36) NOT NULL,
  `start_date` date NOT NULL,
  `end_date` date NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Tabellenstruktur für Tabelle `event_ordering`
--

CREATE TABLE `event_ordering` (
  `ordering_id` char(36) NOT NULL,
  `event_id` char(36) NOT NULL,
  `month` tinyint(4) NOT NULL,
  `day` tinyint(4) NOT NULL,
  `position` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Tabellenstruktur für Tabelle `event_types`
--

CREATE TABLE `event_types` (
  `event_type_id` char(36) NOT NULL,
  `event_type` varchar(50) NOT NULL,
  `event_type_background_color` varchar(6) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Daten für Tabelle `event_types`
--

INSERT INTO `event_types` (`event_type_id`, `event_type`, `event_type_background_color`) VALUES
('9a1fb941-c8c2-11f1-bf3b-4c796e9137c8', 'birthday', 'ffa500'),
('a19d7430-c8c2-11f1-bf3b-4c796e9137c8', 'stuff', NULL),
('b13a1901-c8c2-11f1-bf3b-4c796e9137c8', 'free', 'e4ff00');

-- --------------------------------------------------------

--
-- Tabellenstruktur für Tabelle `language`
--

CREATE TABLE `language` (
  `user_language` varchar(3) NOT NULL DEFAULT 'de',
  `selected` tinyint(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Daten für Tabelle `language`
--

INSERT INTO `language` (`user_language`, `selected`) VALUES
('de', 0),
('en', 1);

--
-- Indizes der exportierten Tabellen
--

--
-- Indizes für die Tabelle `dictionary`
--
ALTER TABLE `dictionary`
  ADD PRIMARY KEY (`en`);

--
-- Indizes für die Tabelle `events`
--
ALTER TABLE `events`
  ADD PRIMARY KEY (`event_id`),
  ADD KEY `fk_events_type` (`event_type`);

--
-- Indizes für die Tabelle `event_date_ranges`
--
ALTER TABLE `event_date_ranges`
  ADD PRIMARY KEY (`range_id`),
  ADD KEY `idx_event` (`event_id`),
  ADD KEY `idx_start_date` (`start_date`),
  ADD KEY `idx_end_date` (`end_date`);

--
-- Indizes für die Tabelle `event_ordering`
--
ALTER TABLE `event_ordering`
  ADD PRIMARY KEY (`ordering_id`),
  ADD UNIQUE KEY `uk_month_day_position` (`month`,`day`,`position`),
  ADD UNIQUE KEY `uk_event_month_day` (`event_id`,`month`,`day`);

--
-- Indizes für die Tabelle `event_types`
--
ALTER TABLE `event_types`
  ADD PRIMARY KEY (`event_type_id`),
  ADD UNIQUE KEY `uk_event_type` (`event_type`);

--
-- Indizes für die Tabelle `language`
--
ALTER TABLE `language`
  ADD PRIMARY KEY (`user_language`);

--
-- Constraints der exportierten Tabellen
--

--
-- Constraints der Tabelle `events`
--
ALTER TABLE `events`
  ADD CONSTRAINT `fk_events_type` FOREIGN KEY (`event_type`) REFERENCES `event_types` (`event_type_id`);

--
-- Constraints der Tabelle `event_date_ranges`
--
ALTER TABLE `event_date_ranges`
  ADD CONSTRAINT `event_date_ranges_ibfk_1` FOREIGN KEY (`event_id`) REFERENCES `events` (`event_id`) ON DELETE CASCADE;

--
-- Constraints der Tabelle `event_ordering`
--
ALTER TABLE `event_ordering`
  ADD CONSTRAINT `event_ordering_ibfk_1` FOREIGN KEY (`event_id`) REFERENCES `events` (`event_id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
