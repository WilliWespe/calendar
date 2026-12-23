class Window {

    constructor() {
        this.title = "";
        this.content = "";
        this.history = [];
        this.historyIndex = -1;
        this.isNavigating = false;
        this.id = "window";
    }

    render(windowTitle, windowContent, options = {}) {
        const {
            recordHistory = true,
            historyKey = null,
            restore = null
        } = options;

        this.title = windowTitle;
        this.content = windowContent;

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

    canGoBack() {
        return this.historyIndex > 0;
    }

    canGoForward() {
        return this.historyIndex >= 0 && this.historyIndex < this.history.length - 1;
    }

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

    async goBack() {
        if (!this.canGoBack()) return;
        await this.navigateToIndex(this.historyIndex - 1);
    }

    async goForward() {
        if (!this.canGoForward()) return;
        await this.navigateToIndex(this.historyIndex + 1);
    }

    destroy() {
        $("#" + this.id).remove();
    }
}