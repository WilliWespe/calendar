class SearchView{

    /**
     * Creates the SearchView controller responsible for rendering the search UI and filtering/sorting events.
     *
     * @param {Calendar} calendar - Parent Calendar instance providing access to loaded events and event types.
     * @param {WindowGUI} windowGUI - Modal window manager used to render the search view and track history.
     */
    constructor(calendar, windowGUI){
        this.calendar = calendar;
        this.windowGUI = windowGUI;

        $(document).keydown((e) => {
            // Check for Ctrl + F (or Cmd + F on Mac if you add e.metaKey)
            if (e.ctrlKey && e.key.toLowerCase() === 'f') {
                e.preventDefault(); // Prevents the browser's default find bar from opening
                this.openSearchWindow();
            }
        });
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Renders the search modal window and immediately populates the initial filtered results.
     *
     * @param {Object} [options] - Navigation history options.
     * @param {boolean} [options.recordHistory=true] - Whether to push this view onto window history.
     * @returns {void}
     */
    openSearchWindow({ recordHistory = true } = {}) {
        const windowTitle = firstCharUpperCase(translate("Search"));
        const windowContent = this.getSearchWindowContent();

        this.windowGUI.render(windowTitle, windowContent, {
            recordHistory,
            historyKey: "search",
            restore: () => this.openSearchWindow({ recordHistory: false })
        });

        this.updateSearchResults();
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Builds the HTML markup for the search bar, filter dropdown, sorting controls, and results container.
     *
     * @returns {string} HTML string for the search view.
     */
    getSearchWindowContent() {
        const eventTypeCheckboxesHTML = [...this.calendar.eventTypes.values()].map(eventType => {
            const id = escapeHtml(eventType.getID());
            const label = escapeHtml(firstCharUpperCase(translate(eventType.getType() ?? '')));
            return `<div>${label} <input type="checkbox" class="search-filter-event-type" value="${id}" checked></div>`;
        }).join('\n');

        // Monday (1) through Sunday (0)
        const weekDayOrder = [1, 2, 3, 4, 5, 6, 0];
        const weekDayCheckboxesHTML = weekDayOrder.map(dayIndex => {
            const label = escapeHtml(firstCharUpperCase(translate(arrWeekDays[dayIndex])));
            return `<div>${label} <input type="checkbox" class="search-filter-weekday" value="${dayIndex}"></div>`;
        }).join('\n');

        return `
            <section id="search-section">

                <div class="search-bar-wrapper">

                    <div class="dropdown dropdown--filter">
                        <button type="button" id="search-filter">
                            <span class="filter-knob filter-knob--top"></span>
                            <span class="filter-knob filter-knob--middle"></span>
                            <span class="filter-knob filter-knob--bottom"></span>
                        </button>

                        <div class="dropdown-menu dropdown-menu--filter">
                            <span class="dropdown-item">
                                `+translate('Start Date')+` <input type="date" id="search-filter-start-date" class="date-input">
                            </span>
                            <span class="dropdown-item">
                                `+translate('End Date')+` <input type="date" id="search-filter-end-date" class="date-input">
                            </span>
                            <span class="dropdown-item search-filter-group">
                                <a href="#" class="search-filter-clear-all">`+translate('Clear All')+`</a> | <a href="#" class="search-filter-select-all">`+translate('Select All')+`</a>
                                ${eventTypeCheckboxesHTML}
                            </span>
                            <span class="dropdown-item search-filter-group">
                                <a href="#" class="search-filter-clear-all">`+translate('Clear All')+`</a> | <a href="#" class="search-filter-select-all">`+translate('Select All')+`</a>
                                ${weekDayCheckboxesHTML}
                            </span>
                            <span class="dropdown-item">
                                <div>`+translate('Sort by')+`</div>
                                <input type="radio" id="sort-title-asc" name="search-results-order" value="desc-asc">
                                <label for="sort-title-asc">`+translate('Description')+` (a-z)</label><br>
                                <input type="radio" id="sort-title-desc" name="search-results-order" value="desc-desc">
                                <label for="sort-title-desc">`+translate('Description')+` (z-a)</label><br>
                                <input type="radio" id="sort-date-asc" name="search-results-order" value="date-asc" checked>
                                <label for="sort-date-asc">`+translate('Date')+` (`+translate('ascending')+`)</label><br>
                                <input type="radio" id="sort-date-desc" name="search-results-order" value="date-desc">
                                <label for="sort-date-desc">`+translate('Date')+` (`+translate('descending')+`)</label>
                            </span>
                        </div>
                    </div>

                    <input type="text" name="search" id="search-bar" placeholder="`+translate('Search something')+`" autocomplete="off">

                </div>

                <div id="search-results"></div>

            </section>
        `;
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Checks whether an event has at least one date range overlapping the active date bounds and matching selected weekdays.
     *
     * @param {CalendarEvent} eventObj - The event being evaluated.
     * @param {Date|null} filterStart - Inclusive lower date bound, or null if unset.
     * @param {Date|null} filterEnd - Inclusive upper date bound, or null if unset.
     * @param {Set<number>} selectedWeekdays - Selected JS weekday indices (0 = Sunday .. 6 = Saturday).
     * @returns {boolean} True if the event satisfies both date and weekday filters.
     */
    eventMatchesDateAndWeekdayFilters(eventObj, filterStart, filterEnd, selectedWeekdays) {
        const hasDateFilter = Boolean(filterStart || filterEnd);
        const hasWeekdayFilter = selectedWeekdays.size > 0 && selectedWeekdays.size < 7;

        if (!hasDateFilter && !hasWeekdayFilter) {
            return true;
        }

        const ranges = [...eventObj.getAllDateRanges().values()];
        if (ranges.length === 0) {
            return false;
        }

        for (const range of ranges) {
            const rangeStart = range.getStartDate();
            const rangeEnd = range.getEndDate();

            const clampedStart = filterStart && filterStart > rangeStart ? filterStart : rangeStart;
            const clampedEnd = filterEnd && filterEnd < rangeEnd ? filterEnd : rangeEnd;

            // Inclusive overlap check
            if (clampedStart > clampedEnd) {
                continue;
            }

            if (!hasWeekdayFilter) {
                return true;
            }

            // Any span of 7 consecutive days covers all 7 weekdays, so at most 7 iterations are needed
            const dt = new Date(clampedStart);
            for (let step = 0; step < 7 && dt <= clampedEnd; step++) {
                if (selectedWeekdays.has(dt.getDay())) {
                    return true;
                }
                dt.setDate(dt.getDate() + 1);
            }
        }

        return false;
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Computes the earliest start timestamp or latest end timestamp across all of an event's date ranges for sorting.
     *
     * @param {CalendarEvent} eventObj - The event to inspect.
     * @param {'earliest'|'latest'} [bound='earliest'] - Whether to return the earliest start or latest end timestamp.
     * @returns {number} Epoch timestamp in milliseconds (or +/-Infinity if the event has no ranges).
     */
    getEventBoundaryTimestamp(eventObj, bound = 'earliest') {
        const ranges = [...eventObj.getAllDateRanges().values()];
        if (ranges.length === 0) {
            return bound === 'earliest' ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY;
        }

        if (bound === 'earliest') {
            return Math.min(...ranges.map(r => r.getStartDate().getTime()));
        }
        return Math.max(...ranges.map(r => r.getEndDate().getTime()));
    }

    /* ---------------------------------------------------------------------------------------------------------------- */

    /**
     * Reads active search/filter/sort inputs from the DOM, filters and sorts all events, and renders matching cards.
     *
     * @returns {void}
     */
    updateSearchResults() {
        const searchSection = document.getElementById('search-section');
        const resultsContainer = document.getElementById('search-results');
        if (!searchSection || !resultsContainer) return;

        const query = searchSection.querySelector('#search-bar')?.value ?? '';
        const startVal = searchSection.querySelector('#search-filter-start-date')?.value ?? '';
        const endVal = searchSection.querySelector('#search-filter-end-date')?.value ?? '';
        const filterStart = startVal ? parseLocalDate(startVal) : null;
        const filterEnd = endVal ? parseLocalDate(endVal) : null;

        const selectedEventTypes = new Set(
            [...searchSection.querySelectorAll('.search-filter-event-type:checked')].map(cb => cb.value)
        );
        const selectedWeekdays = new Set(
            [...searchSection.querySelectorAll('.search-filter-weekday:checked')].map(cb => Number(cb.value))
        );
        const sortBy = searchSection.querySelector('input[name="search-results-order"]:checked')?.value ?? 'date-asc';

        // calendar.events is keyed by event_id, guaranteeing each event appears at most once
        const filteredEvents = [...this.calendar.events.values()].filter(eventObj => {
            const eventType = eventObj.getType();
            const eventTypeId = eventType?.getID() ?? '';

            if (!selectedEventTypes.has(eventTypeId)) {
                return false;
            }

            if (!this.eventMatchesDateAndWeekdayFilters(eventObj, filterStart, filterEnd, selectedWeekdays)) {
                return false;
            }

            const rawType = eventType?.getType() ?? '';
            const translatedType = translate(rawType);
            return fuzzyMatchFields(query, [
                eventObj.getDescription() ?? '',
                rawType,
                translatedType
            ]);
        });

        filteredEvents.sort((a, b) => {
            const descA = a.getDescription() ?? '';
            const descB = b.getDescription() ?? '';

            switch (sortBy) {
                case 'desc-asc':
                    return descA.localeCompare(descB, undefined, { sensitivity: 'base' });
                case 'desc-desc':
                    return descB.localeCompare(descA, undefined, { sensitivity: 'base' });
                case 'date-desc': {
                    const diff = this.getEventBoundaryTimestamp(b, 'latest') - this.getEventBoundaryTimestamp(a, 'latest');
                    return diff !== 0 ? diff : descA.localeCompare(descB, undefined, { sensitivity: 'base' });
                }
                case 'date-asc':
                default: {
                    const diff = this.getEventBoundaryTimestamp(a, 'earliest') - this.getEventBoundaryTimestamp(b, 'earliest');
                    return diff !== 0 ? diff : descA.localeCompare(descB, undefined, { sensitivity: 'base' });
                }
            }
        });

        if (filteredEvents.length === 0) {
            resultsContainer.innerHTML = `<p class="search-empty-state">`+translate('No matching events found.')+`</p>`;
            return;
        }

        resultsContainer.innerHTML = filteredEvents
            .map(eventObj => renderEventCard(eventObj, { readonly: true }))
            .join('\n<hr class="event-editor-divider">\n');
    }
}