async function initializeApp() {

    let languageSettings = await loadLanguageSettings();
    userLanguage = languageSettings.userLanguage[0].user_language;
    dictionary = buildDictionary(languageSettings.dictionary);

    window.document.title = firstCharUpperCase(translate("Calendar"));

    syncDateInputPairs();
    handleEventTypeDropdownChange();
    toggleNotification();
    addEventClickListener();
    handleDateChipClick();
    handleAddDateRangeToggle();
    handleDeleteDateChip();
    handleSaveEventEdit();
    handleDeleteEvent();
    handleReorderEvent();
    handleOpenSettingsClick();
    handleLanguageChange();
    handleEventTypeBackgroundToggle();
    handleEventTypeColorChange();
    handleSaveEventType();
    handleDeleteEventType();
    handleAddEventType();
    handleOpenSearchClick();
    handleSearchFilterDropdownToggle();
    handleSearchFilterControls();

    calendar = new Calendar();
}