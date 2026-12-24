/**
 * Translates an English key into the active `userLanguage` using the loaded `dictionary`, falling back to the original text.
 *
 * @param {string} text - Source English text or dictionary key.
 * @returns {string} Localized text if available, otherwise the original `text`.
 */
function translate(text) {

    // Look up translation safely using optional chaining (?.)
    const translatedText = dictionary[text.toLowerCase()]?.[userLanguage];

    // Return original text if language is English or if translation isn't found
    if (userLanguage === "en" || !translatedText) {
        return text;
    }

    return translatedText;
}