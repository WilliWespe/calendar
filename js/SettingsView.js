class SettingsView{

    /**
     * Creates the SettingsView controller responsible for rendering language and event-type management UI.
     *
     * @param {Calendar} calendar - Parent Calendar instance providing access to loaded event types.
     * @param {WindowGUI} windowGUI - Modal window manager used to render the settings view and track history.
     */
    constructor(calendar, windowGUI){
        this.calendar = calendar;
        this.windowGUI = windowGUI;
    }
    
    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Renders the settings modal window (language selector and event type management).
     *
     * @param {Object} [options] - Navigation history options.
     * @param {boolean} [options.recordHistory=true] - Whether to push this view onto window history.
     * @returns {void}
     */
    openSettingsWindow({ recordHistory = true } = {}) {
        const windowTitle = firstCharUpperCase(translate("Settings"));
        const windowContent = this.getSettingsWindowContent();

        this.windowGUI.render(windowTitle, windowContent, {
            recordHistory,
            historyKey: "settings",
            restore: () => this.openSettingsWindow({ recordHistory: false })
        });
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Builds the HTML markup for the settings window, including language options and event type editors.
     *
     * @returns {string} HTML string for the settings view.
     */
    getSettingsWindowContent() {
        const currentLang = pendingLanguage ?? userLanguage;

        const existingTypeEditorsHTML = [...this.calendar.eventTypes.values()].map(eventType => {
            const id = escapeHtml(eventType.getID());
            const rawName = eventType.getType() ?? '';
            const displayName = firstCharUpperCase(translate(rawName));
            const hex = normalizeHex(eventType.getBackgroundColor());

            const inputStyleAttr = hex
                ? ` style="background: ${buildTypeGradient(hex)};"`
                : '';
            const checkedAttr = hex ? ' checked' : '';
            const colorPickerHTML = hex
                ? `<input type="color" class="color-picker" value="${hex}">`
                : '';

            return `
                <div class="section-rule"></div>

                <div class="event-type-editor"
                     data-event-type-id="${id}"
                     data-last-color="${hex ?? '#cc00cc'}">
                    <input type="text"
                           class="event-type-editor-input"
                           placeholder="${escapeHtml(displayName)}"
                           value="${escapeHtml(displayName)}"
                           data-raw-name="${escapeHtml(rawName)}"
                           data-displayed-name="${escapeHtml(displayName)}"${inputStyleAttr}>
                    <div class="event-type-editor-label">
                        `+translate('Background Color')+` <input type="checkbox" class="event-type-bg-checkbox"${checkedAttr}>
                    </div>
                    <div class="action-bar">
                        <img src="./img/save.svg" alt="Save" class="action-btn action-btn--save">
                        <img src="./img/delete.svg" alt="Delete" class="action-btn action-btn--delete">
                        ${colorPickerHTML}
                    </div>
                </div>
            `;
        }).join('');

        return `
            <section id="settings">

                <div id="language-settings" class="settings-group">
                    <span class="settings-title">`+translate('Language')+`:</span>
                    <br>
                    <select name="language" id="language-select">
                        <option value="en"${currentLang === 'en' ? ' selected' : ''}>`+firstCharUpperCase(translate('english'))+`</option>
                        <option value="de"${currentLang === 'de' ? ' selected' : ''}>`+firstCharUpperCase(translate('german'))+`</option>
                    </select>
                </div>

                <hr>

                <div id="event-type-settings" class="settings-group">
                    <span class="settings-title">`+translate('Event Types')+`:</span>

                    ${existingTypeEditorsHTML}

                    <div class="section-rule"></div>

                    <div class="event-type-editor event-type-editor--new" data-last-color="#cc00cc">
                        <input type="text" class="event-type-editor-input" placeholder="`+translate('New Event Type')+`">
                        <div class="event-type-editor-label">
                            `+translate('Background Color')+` <input type="checkbox" class="event-type-bg-checkbox">
                        </div>
                        <div class="action-bar">
                            <img src="./img/add.svg" alt="Add" class="action-btn action-btn--add">
                        </div>
                    </div>

                </div>

            </section>
        `;
    }
}