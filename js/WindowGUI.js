class WindowGUI {

    /**
     * Initializes the draggable modal window controller and its navigation history stack.
     */
    constructor() {
        this.history = [];
        this.historyIndex = -1;
        this.isNavigating = false;
        this.id = "window";
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Renders the modal window with the provided title and HTML content, optionally recording a history entry.
     *
     * @param {string} windowTitle - Title text displayed in the window header.
     * @param {string} windowContent - Inner HTML rendered inside the window body.
     * @param {Object} [options] - History configuration options.
     * @param {boolean} [options.recordHistory=true] - Whether to record this view in the back/forward history stack.
     * @param {string|null} [options.historyKey=null] - Deduplication key preventing consecutive duplicate history entries.
     * @param {Function|null} [options.restore=null] - Callback invoked to re-render this view during history navigation.
     * @returns {void}
     */
    render(windowTitle, windowContent, options = {}) {
        const {
            recordHistory = true,
            historyKey = null,
            restore = null
        } = options;

        if (recordHistory) {
            this.pushHistory({
                key: historyKey,
                restore: restore ?? (() => this.render(windowTitle, windowContent, { recordHistory: false }))
            });
        }

        this.destroy();

        const backDisabledClass = this.canGoBack() ? "" : " footer-cell--disabled";
        const forwardDisabledClass = this.canGoForward() ? "" : " footer-cell--disabled";

        const windowHtml = `
            <div id="${this.id}">

                <header id="window-header">
                    <div id="window-close">&#10006;</div>
                    <div id="window-title">${windowTitle}</div>
                </header>

                <div id="window-body">
                    <div id="window-content">
                        ${windowContent}
                    </div>
                </div>

                <footer id="window-footer">
                    <div id="window-history-back" class="footer-cell footer-cell--arrow${backDisabledClass}">&lt;</div>
                    <div class="footer-cell footer-cell--search">
                        <button class="footer-search-button">
                            <label for="search-bar">search</label>
                            <span class="search-glass"></span>
                        </button>
                    </div>
                    <div class="footer-cell footer-cell--controls">#</div>
                    <div id="window-history-forward" class="footer-cell footer-cell--arrow${forwardDisabledClass}">&gt;</div>
                </footer>

            </div>
        `;

        const $window = $(windowHtml);

        $window.find("#window-close").on("click", () => {
            this.destroy();
        });

        $window.find("#window-history-back").on("click", () => {
            this.goBack();
        });

        $window.find("#window-history-forward").on("click", () => {
            this.goForward();
        });

        $("body").prepend($window);

        $window.draggable();
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Pushes a view entry onto the navigation history stack, deduplicating consecutive keys and pruning forward entries.
     *
     * @param {{ key: string|null, restore: Function }} entry - History entry containing a deduplication key and restore callback.
     * @returns {void}
     */
    pushHistory(entry) {
        const currentEntry = this.history[this.historyIndex];

        // Avoid pushing consecutive duplicates (e.g. clicking Settings or the same day twice)
        if (currentEntry && entry.key !== null && currentEntry.key === entry.key) {
            this.history[this.historyIndex] = entry;
            return;
        }

        // Navigating somewhere new after stepping back discards the forward branch
        if (this.historyIndex < this.history.length - 1) {
            this.history = this.history.slice(0, this.historyIndex + 1);
        }

        this.history.push(entry);
        this.historyIndex = this.history.length - 1;
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Checks whether there is a previous entry available in the navigation history.
     *
     * @returns {boolean} True if navigating backward is possible.
     */
    canGoBack() {
        return this.historyIndex > 0;
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Checks whether there is a next entry available in the navigation history.
     *
     * @returns {boolean} True if navigating forward is possible.
     */
    canGoForward() {
        return this.historyIndex >= 0 && this.historyIndex < this.history.length - 1;
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Restores the history entry at the specified index while guarding against concurrent navigation calls.
     *
     * @param {number} targetIndex - Target index within `this.history`.
     * @returns {Promise<void>}
     */
    async navigateToIndex(targetIndex) {
        if (this.isNavigating) return;
        if (targetIndex < 0 || targetIndex >= this.history.length) return;

        const previousIndex = this.historyIndex;
        this.historyIndex = targetIndex;
        this.isNavigating = true;

        try {
            await this.history[targetIndex].restore();
        } catch (err) {
            this.historyIndex = previousIndex;
            console.error("Failed to restore window history entry:", err);
        } finally {
            this.isNavigating = false;
        }
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Navigates one step backward in the window history stack if possible.
     *
     * @returns {Promise<void>}
     */
    async goBack() {
        if (!this.canGoBack()) return;
        await this.navigateToIndex(this.historyIndex - 1);
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Navigates one step forward in the window history stack if possible.
     *
     * @returns {Promise<void>}
     */
    async goForward() {
        if (!this.canGoForward()) return;
        await this.navigateToIndex(this.historyIndex + 1);
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Removes the active modal window element from the DOM.
     *
     * @returns {void}
     */
    destroy() {
        $("#" + this.id).remove();
    }
}