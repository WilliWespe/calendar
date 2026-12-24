/**
 * Bootstraps the application by loading language settings, updating the page title, registering DOM listeners, and instantiating Calendar.
 *
 * @returns {Promise<void>}
 */
async function initializeApp() {

    let languageSettings = await loadLanguageSettings();
    userLanguage = languageSettings.userLanguage?.[0]?.user_language || 'en';
    dictionary = buildDictionary(languageSettings.dictionary ?? []);

    window.document.title = firstCharUpperCase(translate("Calendar"));

    registerDOMEventListeners();

    calendar = new Calendar();
    await calendar.pipeline();
}