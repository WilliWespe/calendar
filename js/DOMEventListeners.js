/**
 * Keeps start/end date inputs inside a `.date-picker-group` synchronized by auto-filling empty siblings and preventing inverted ranges.
 *
 * @param {Event} e - The originating change event.
 * @param {Element} target - The element that triggered the event.
 * @returns {void}
 */
function syncDateInputPairs(e, target) {
    const input = target.closest('input[type="date"]');
    const group = input?.closest('.date-picker-group');
    if (!group) return;

    const start = group.querySelector('.date-input--start');
    const end = group.querySelector('.date-input--end');
    if (!start || !end) return;

    // Auto-fill the empty sibling when entering a new date range
    if (input === start && start.value && !end.value) {
        end.value = start.value;
        return;
    }
    if (input === end && end.value && !start.value) {
        start.value = end.value;
        return;
    }

    if (!start.value || !end.value) return;

    if (input === start && end.value < start.value) {
        end.value = start.value;
    } else if (input === end && end.value < start.value) {
        start.value = end.value;
    }
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Updates the dropdown toggle label, selected type ID, background gradient, and custom color picker visibility when an event type is chosen.
 *
 * @param {MouseEvent} e - The originating click event.
 * @param {Element} target - The clicked DOM element.
 * @returns {void}
 */
function handleEventTypeDropdownChange(e, target) {
    const item = target.closest('.dropdown-item');
    if (!item) return;

    // Ignore items inside the search filter dropdown.
    if (item.closest('.dropdown--filter')) return;

    // Ignore the "+" creation button if handled separately.
    if (item.textContent?.trim() === '+') return;

    const dropdown = item.closest('.dropdown');
    const toggle = dropdown?.querySelector('.dropdown-toggle');
    if (!toggle) return;

    // 1. Update text and keep the selected item's ID for saving later.
    toggle.textContent = item.textContent?.trim() ?? '';
    const selectedId = item.dataset.typeId || item.id;
    if (selectedId) {
        toggle.dataset.selectedId = selectedId;
    } else {
        delete toggle.dataset.selectedId;
    }

    // 2. Sync inline background (supports both solid colors and linear-gradients).
    const itemColor = item.style.background || item.style.backgroundColor || '';
    toggle.style.background = itemColor;

    // 3. Show or hide the custom color picker inside this section's .action-bar.
    const section = item.closest('section.event-section');
    const actionBar = section?.querySelector('.action-bar');
    if (!actionBar) return;

    const existingPicker = actionBar.querySelector('.color-picker');

    if (!itemColor) {
        if (!existingPicker) {
            const picker = createColorPicker(section?.dataset.dotColor);
            actionBar.appendChild(picker);
        }
    } else {
        existingPicker?.remove();
    }
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Toggles the active/inactive mail notification state on an editable event's notify button.
 *
 * @param {MouseEvent} e - The originating click event.
 * @param {Element} target - The clicked DOM element.
 * @returns {void}
 */
function toggleNotification(e, target) {
    const notifyButton = target.closest('.action-btn--notify');
    if (!notifyButton) return;

    // Do not toggle notification state on read-only search results.
    if (notifyButton.closest('.event-section--readonly')) return;

    const isActive = notifyButton.classList.contains('action-btn-notify-active');
    notifyButton.classList.toggle('action-btn-notify-active', !isActive);
    notifyButton.classList.toggle('action-btn-notify-inactive', isActive);
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Collects field values from the event creator form and submits a new event to the backend.
 *
 * @param {MouseEvent} e - The originating click event.
 * @param {Element} target - The clicked DOM element.
 * @returns {void}
 */
function addEventClickListener(e, target) {
    const addButton = target.closest('.action-btn--add');
    if (!addButton) return;

    const section = addButton.closest('section.event-section');
    if (!section) return;

    const startDate = section.querySelector('.date-input--start')?.value ?? '';
    const endDate = section.querySelector('.date-input--end')?.value ?? '';

    const toggle = section.querySelector('.dropdown-toggle');
    const eventType = toggle?.dataset.selectedId ?? '';

    const eventDescription = section.querySelector('.event-description')?.value ?? '';

    const notifyButton = section.querySelector('.action-btn--notify');
    const notifyActive = notifyButton?.classList.contains('action-btn-notify-active') ?? false;

    const colorPicker = section.querySelector('.color-picker');
    const eventDotColor = getPickerHex(colorPicker);

    const event = {
        eventData: {
            event_description: eventDescription,
            event_type: eventType,
            event_dot_color: eventDotColor,
            include_event_in_mail: notifyActive ? 1 : 0,
        },
        eventDateRanges: [
            { start: startDate, end: endDate },
        ],
    };

    addEvent(event);
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Opens the calendar day window for the start date of a clicked event date chip.
 *
 * @param {MouseEvent} e - The originating click event.
 * @param {Element} target - The clicked DOM element.
 * @returns {Promise<void>}
 */
async function handleDateChipClick(e, target) {
    if (target.closest('.date-chip-remove')) return;

    const chip = target.closest('.event-editor .date-chip:not(.date-chip--add)');
    if (!chip) return;

    const startDate = chip.dataset.startDate;
    if (!startDate || !calendar) return;

    await calendar.openWindowForDate(startDate);
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Appends a new start/end date picker pair inside an event editor, or removes the last empty pair when toggled off.
 *
 * @param {MouseEvent} e - The originating click event.
 * @param {Element} target - The clicked DOM element.
 * @returns {void}
 */
function handleAddDateRangeToggle(e, target) {
    const addChip = target.closest('.event-editor .date-chip--add');
    if (!addChip) return;

    const section = addChip.closest('section.event-editor');
    const container = section?.querySelector('.new-date-picker-container');
    if (!container) return;

    const existingGroups = container.querySelectorAll('.date-picker-group--new');
    const lastGroup = existingGroups[existingGroups.length - 1];

    // If an empty new-date pair is already visible, clicking "+" hides it again.
    // If it already has a date entered, clicking "+" adds another pair.
    if (lastGroup) {
        const startVal = lastGroup.querySelector('.date-input--start')?.value ?? '';
        const endVal = lastGroup.querySelector('.date-input--end')?.value ?? '';
        if (!startVal && !endVal) {
            const nextBreak = lastGroup.nextElementSibling;
            if (nextBreak?.tagName === 'BR') {
                nextBreak.remove();
            }
            lastGroup.remove();
            return;
        }
    }

    container.insertAdjacentHTML('beforeend', `
        <div class="date-picker-group date-picker-group--new">
            <input type="date" class="date-input date-input--start">
            <input type="date" class="date-input date-input--end">
        </div>
        <br>
    `);
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Prompts for confirmation and deletes the clicked date range (or the entire event if it is the last range).
 *
 * @param {MouseEvent} e - The originating click event.
 * @param {Element} target - The clicked DOM element.
 * @returns {Promise<void>}
 */
async function handleDeleteDateChip(e, target) {
    const removeBtn = target.closest('.event-editor .date-chip-remove');
    if (!removeBtn) return;

    e.stopPropagation();

    const chip = removeBtn.closest('.date-chip');
    const section = removeBtn.closest('section.event-editor');
    if (!chip || !section) return;

    const eventId = section.dataset.eventId;
    const rangeId = chip.dataset.rangeId;
    if (!eventId || !rangeId) return;

    const allChips = section.querySelectorAll('.event-dates .date-chip:not(.date-chip--add)');
    const isLastChip = allChips.length <= 1;

    const chipLabel = chip.textContent.replace('✖', '').trim();
    const confirmMessage = isLastChip
        ? `${translate('Are you sure you want to delete the date range')} "${chipLabel}"?\n\n${translate('This is the last date range of this event. Deleting it will delete the entire event')}.`
        : `${translate('Are you sure you want to delete the date range')} "${chipLabel}"?`;

    if (!confirm(confirmMessage)) return;

    if (isLastChip) {
        const ok = await deleteEvent(eventId, false);
        if (ok) {
            alert(translate('This was the last date range of the event. The entire event has been deleted.'));
            location.reload();
        }
    } else {
        await deleteEventDateRange(rangeId, eventId);
    }
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Validates and persists edits to an event's metadata, modified date range, and newly added date ranges, then reloads the page.
 *
 * @param {MouseEvent} e - The originating click event.
 * @param {Element} target - The clicked DOM element.
 * @returns {Promise<void>}
 */
async function handleSaveEventEdit(e, target) {
    const saveBtn = target.closest('.event-editor .action-btn--save');
    if (!saveBtn) return;

    const section = saveBtn.closest('section.event-editor');
    if (!section) return;

    const eventId = section.dataset.eventId;
    if (!eventId) return;

    const eventDescription = section.querySelector('.event-description')?.value.trim() ?? '';
    const toggle = section.querySelector('.dropdown-toggle');
    const eventType = toggle?.dataset.selectedId ?? '';

    if (!eventDescription) {
        alert(translate('Event description cannot be empty.'));
        return;
    }
    if (!eventType) {
        alert(translate('Please select an event type.'));
        return;
    }

    const notifyButton = section.querySelector('.action-btn--notify');
    const includeEventInMail = notifyButton?.classList.contains('action-btn-notify-active') ? 1 : 0;

    const colorPicker = section.querySelector('.color-picker');
    const eventDotColor = getPickerHex(colorPicker);

    // Check whether the currently selected existing date range was modified
    const editDateGroup = section.querySelector('.date-picker-group--edit');
    const editRangeId = editDateGroup?.dataset.rangeId ?? '';
    const origStart = editDateGroup?.dataset.originalStart ?? '';
    const origEnd = editDateGroup?.dataset.originalEnd ?? '';
    const editStart = editDateGroup?.querySelector('.date-input--start')?.value ?? '';
    const editEnd = editDateGroup?.querySelector('.date-input--end')?.value ?? '';

    const dateRangeChanged = Boolean(
        editRangeId && editStart && editEnd && (editStart !== origStart || editEnd !== origEnd)
    );

    if (dateRangeChanged && editStart > editEnd) {
        alert(translate('Start date must be before or equal to end date.'));
        return;
    }

    // Collect any newly added date ranges created via the "+" chip
    const newDateRanges = [];
    const newDateGroups = section.querySelectorAll('.date-picker-group--new');
    for (const group of newDateGroups) {
        let start = group.querySelector('.date-input--start')?.value ?? '';
        let end = group.querySelector('.date-input--end')?.value ?? '';

        if (!start && !end) continue;
        if (!start) start = end;
        if (!end) end = start;

        if (start > end) {
            alert(translate('Start date must be before or equal to end date.'));
            return;
        }
        newDateRanges.push({ start, end });
    }

    // 1. Save event metadata
    const editOk = await editEvent(
        eventId,
        eventDescription,
        eventType,
        eventDotColor,
        includeEventInMail,
        false
    );
    if (!editOk) return;

    // 2. Save edited existing range FIRST (before reconciliation can reassign range UUIDs)
    if (dateRangeChanged) {
        const rangeOk = await editEventDateRange(editRangeId, eventId, editStart, editEnd, false);
        if (!rangeOk) return;
    }

    // 3. Add any new date ranges
    for (const range of newDateRanges) {
        const addOk = await addDateRangeToEvent(eventId, range.start, range.end, false);
        if (!addOk) return;
    }

    location.reload();
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Prompts for confirmation and deletes the targeted event from the database.
 *
 * @param {MouseEvent} e - The originating click event.
 * @param {Element} target - The clicked DOM element.
 * @returns {Promise<void>}
 */
async function handleDeleteEvent(e, target) {
    const deleteBtn = target.closest('.event-editor .action-btn--delete');
    if (!deleteBtn) return;

    const section = deleteBtn.closest('section.event-editor');
    const eventId = section?.dataset.eventId;
    if (!eventId) return;

    if (!confirm(translate('Are you sure you want to delete this event?'))) return;

    await deleteEvent(eventId);
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Swaps the positions of two DOM nodes in place while preserving sibling elements and unsaved form state.
 *
 * @param {Node} nodeA - First DOM node to swap.
 * @param {Node} nodeB - Second DOM node to swap.
 * @returns {void}
 */
function swapDOMElements(nodeA, nodeB) {
    const placeholder = document.createComment('swap-placeholder');
    nodeA.parentNode.insertBefore(placeholder, nodeA);
    nodeB.parentNode.insertBefore(nodeA, nodeB);
    placeholder.parentNode.insertBefore(nodeB, placeholder);
    placeholder.remove();
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Moves an event up or down in the day's display order on the server and swaps its editor card in the DOM.
 *
 * @param {MouseEvent} e - The originating click event.
 * @param {Element} target - The clicked DOM element.
 * @returns {Promise<void>}
 */
async function handleReorderEvent(e, target) {
    const reorderBtn = target.closest('.event-editor .reorder-btn');
    if (!reorderBtn) return;

    const section = reorderBtn.closest('section.event-editor');
    const listContainer = section?.closest('.event-editors-list');
    if (!section || !listContainer) return;

    // Prevent overlapping reorder requests from rapid clicks
    if (listContainer.dataset.reordering === 'true') return;

    const change = Number(reorderBtn.dataset.change);
    if (change !== -1 && change !== 1) return;

    const editors = [...listContainer.querySelectorAll(':scope > section.event-editor')];
    const currentIndex = editors.indexOf(section);
    const targetIndex = currentIndex + change;

    // Already at top or bottom — nothing to swap
    if (targetIndex < 0 || targetIndex >= editors.length) return;

    const eventId = section.dataset.eventId;
    const month = Number(listContainer.dataset.month);
    const day = Number(listContainer.dataset.day);
    if (!eventId || !month || !day) return;

    listContainer.dataset.reordering = 'true';
    try {
        const ok = await changeEventPosition(eventId, month, day, change);
        if (ok) {
            // Swap the two <section> nodes in place: keeps <hr> dividers and unsaved inputs intact
            swapDOMElements(section, editors[targetIndex]);
        }
    } finally {
        delete listContainer.dataset.reordering;
    }
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Opens the settings modal window when the footer controls button or dropdown "+" item is clicked.
 *
 * @param {MouseEvent} e - The originating click event.
 * @param {Element} target - The clicked DOM element.
 * @returns {void}
 */
function handleOpenSettingsClick(e, target) {
    if (!calendar) return;

    const controlsBtn = target.closest('.footer-cell--controls');
    const dropdownItem = target.closest('.dropdown-item');
    const isAddTypeItem = dropdownItem && dropdownItem.textContent?.trim() === '+';

    if (controlsBtn || isAddTypeItem) {
        calendar.openSettingsWindow();
    }
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Saves the newly selected UI language to the backend and reverts the select value if the request fails.
 *
 * @param {Event} e - The originating change event.
 * @param {Element} target - The changed DOM element.
 * @returns {Promise<void>}
 */
async function handleLanguageChange(e, target) {
    const select = target.closest('#language-select');
    if (!select) return;

    const newLanguage = select.value;
    const ok = await updateLanguage(newLanguage);
    if (ok) {
        pendingLanguage = newLanguage;
    } else {
        select.value = pendingLanguage ?? userLanguage;
    }
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Shows or hides the color picker and updates the live gradient preview when an event type's background checkbox is toggled.
 *
 * @param {Event} e - The originating change event.
 * @param {Element} target - The changed DOM element.
 * @returns {void}
 */
function handleEventTypeBackgroundToggle(e, target) {
    const checkbox = target.closest('.event-type-editor .event-type-bg-checkbox');
    if (!checkbox) return;

    const editor = checkbox.closest('.event-type-editor');
    const input = editor?.querySelector('.event-type-editor-input');
    const actionBar = editor?.querySelector('.action-bar');
    if (!editor || !input || !actionBar) return;

    const existingPicker = actionBar.querySelector('.color-picker');

    if (checkbox.checked) {
        if (!existingPicker) {
            const picker = createColorPicker(editor.dataset.lastColor);
            actionBar.appendChild(picker);
        }
        const activeColor = actionBar.querySelector('.color-picker').value;
        input.style.background = buildTypeGradient(activeColor);
    } else {
        if (existingPicker) {
            editor.dataset.lastColor = existingPicker.value;
            existingPicker.remove();
        }
        input.style.background = '';
    }
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Syncs the event type input's gradient preview and stored `lastColor` attribute as the color picker value changes.
 *
 * @param {Event} e - The originating input or change event.
 * @param {Element} target - The color picker element.
 * @returns {void}
 */
function handleEventTypeColorChange(e, target) {
    const picker = target.closest('.event-type-editor .color-picker');
    if (!picker) return;

    const editor = picker.closest('.event-type-editor');
    const input = editor?.querySelector('.event-type-editor-input');
    if (!editor || !input) return;

    editor.dataset.lastColor = picker.value;
    input.style.background = buildTypeGradient(picker.value);
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Validates and saves name and background color changes for an existing event type in settings.
 *
 * @param {MouseEvent} e - The originating click event.
 * @param {Element} target - The clicked DOM element.
 * @returns {Promise<void>}
 */
async function handleSaveEventType(e, target) {
    const saveBtn = target.closest('.event-type-editor:not(.event-type-editor--new) .action-btn--save');
    if (!saveBtn) return;

    const editor = saveBtn.closest('.event-type-editor');
    const input = editor?.querySelector('.event-type-editor-input');
    const checkbox = editor?.querySelector('.event-type-bg-checkbox');
    if (!editor || !input || !checkbox) return;

    const eventTypeId = editor.dataset.eventTypeId;
    const enteredName = input.value.trim();

    if (!eventTypeId || !enteredName) {
        alert(translate('Event type name cannot be empty.'));
        return;
    }

    // Preserve the original untranslated key (e.g. "free") if the user only changed the color
    const displayedName = input.dataset.displayedName ?? '';
    const rawName = input.dataset.rawName ?? enteredName;
    const nameToSave = enteredName === displayedName ? rawName : enteredName;

    const picker = editor.querySelector('.color-picker');
    const backgroundColor = checkbox.checked ? getPickerHex(picker) : null;

    await editEventType(eventTypeId, nameToSave, backgroundColor);
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Verifies an event type is unused, confirms deletion, and removes it via the backend.
 *
 * @param {MouseEvent} e - The originating click event.
 * @param {Element} target - The clicked DOM element.
 * @returns {Promise<void>}
 */
async function handleDeleteEventType(e, target) {
    const deleteBtn = target.closest('.event-type-editor:not(.event-type-editor--new) .action-btn--delete');
    if (!deleteBtn) return;

    const editor = deleteBtn.closest('.event-type-editor');
    const eventTypeId = editor?.dataset.eventTypeId;
    if (!eventTypeId) return;

    // Fast client-side check against loaded events (also enforced server-side in PHP)
    const usedByEvents = calendar
        ? [...calendar.events.values()].filter(ev => ev.getType()?.getID() === eventTypeId)
        : [];

    if (usedByEvents.length > 0) {
        alert(
            translate(`This event type cannot be deleted because it is currently used by this many event(s): `) + usedByEvents.length + `. ` +
            translate(`Please change the event type of those events or delete all of them first.`)
        );
        return;
    }

    const typeName = editor.querySelector('.event-type-editor-input')?.value.trim() || 'this event type';
    if (!confirm(translate(`Are you sure you want to delete`) + ` "${typeName}"?`)) return;

    await deleteEventType(eventTypeId);
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Validates and creates a new event type from the settings view.
 *
 * @param {MouseEvent} e - The originating click event.
 * @param {Element} target - The clicked DOM element.
 * @returns {Promise<void>}
 */
async function handleAddEventType(e, target) {
    const addBtn = target.closest('.event-type-editor--new .action-btn--add');
    if (!addBtn) return;

    const editor = addBtn.closest('.event-type-editor--new');
    const input = editor?.querySelector('.event-type-editor-input');
    const checkbox = editor?.querySelector('.event-type-bg-checkbox');
    if (!editor || !input || !checkbox) return;

    const newTypeName = input.value.trim();
    if (!newTypeName) {
        alert(translate('Please enter a name for the new event type.'));
        return;
    }

    const picker = editor.querySelector('.color-picker');
    const backgroundColor = checkbox.checked ? getPickerHex(picker) : null;

    await addEventType(newTypeName, backgroundColor);
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Opens the search modal window when the footer search button is clicked.
 *
 * @param {MouseEvent} e - The originating click event.
 * @param {Element} target - The clicked DOM element.
 * @returns {void}
 */
function handleOpenSearchClick(e, target) {
    if (!calendar) return;

    if (target.closest('.footer-cell--search')) {
        calendar.openSearchWindow();
    }
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Toggles the search filter dropdown open/closed and dismisses it when clicking outside.
 *
 * @param {MouseEvent} e - The originating click event.
 * @param {Element} target - The clicked DOM element.
 * @returns {void}
 */
function handleSearchFilterDropdownToggle(e, target) {
    const filterBtn = target.closest('#search-filter');
    if (filterBtn) {
        filterBtn.closest('.dropdown--filter')?.classList.toggle('is-open');
        return;
    }

    // Close pinned filter menu when clicking outside of it
    if (!target.closest('.dropdown--filter')) {
        document.querySelectorAll('.dropdown--filter.is-open').forEach(el => {
            el.classList.remove('is-open');
        });
    }
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Triggers live search result updates as the user types in the search bar.
 *
 * @param {Event} e - The originating input event.
 * @param {Element} target - The input element.
 * @returns {void}
 */
function handleSearchInput(e, target) {
    if (target.id === 'search-bar' && calendar) {
        calendar.updateSearchResults();
    }
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Re-runs search filtering and sorting when any date, checkbox, or radio control inside the filter menu changes.
 *
 * @param {Event} e - The originating change event.
 * @param {Element} target - The changed filter control element.
 * @returns {void}
 */
function handleSearchFilterChange(e, target) {
    if (calendar && target.closest('#search-section .dropdown-menu--filter')) {
        calendar.updateSearchResults();
    }
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Checks or unchecks all checkboxes in a search filter group when "Select All" or "Clear All" is clicked.
 *
 * @param {MouseEvent} e - The originating click event.
 * @param {Element} target - The clicked link element.
 * @returns {void}
 */
function handleSearchFilterBatchLinks(e, target) {
    if (!calendar) return;

    const clearLink = target.closest('.search-filter-clear-all');
    const selectLink = target.closest('.search-filter-select-all');
    if (!clearLink && !selectLink) return;

    e.preventDefault();

    const group = target.closest('.search-filter-group');
    if (!group) return;

    const shouldCheck = Boolean(selectLink);
    group.querySelectorAll('input[type="checkbox"]').forEach(cb => {
        cb.checked = shouldCheck;
    });

    calendar.updateSearchResults();
}

/* ---------------------------------------------------------------------------------------------------------------- */

/**
 * Registers the three delegated document-level event listeners (`click`, `change`, `input`) that dispatch to all UI handlers.
 *
 * @returns {void}
 */
function registerDOMEventListeners() {
    document.addEventListener('click', (e) => {
        const target = e.target instanceof Element ? e.target : null;
        if (!target) return;

        handleEventTypeDropdownChange(e, target);
        toggleNotification(e, target);
        addEventClickListener(e, target);
        handleDateChipClick(e, target);
        handleAddDateRangeToggle(e, target);
        handleDeleteDateChip(e, target);
        handleSaveEventEdit(e, target);
        handleDeleteEvent(e, target);
        handleReorderEvent(e, target);
        handleOpenSettingsClick(e, target);
        handleSaveEventType(e, target);
        handleDeleteEventType(e, target);
        handleAddEventType(e, target);
        handleOpenSearchClick(e, target);
        handleSearchFilterDropdownToggle(e, target);
        handleSearchFilterBatchLinks(e, target);
    });

    document.addEventListener('change', (e) => {
        const target = e.target instanceof Element ? e.target : null;
        if (!target) return;

        syncDateInputPairs(e, target);
        handleLanguageChange(e, target);
        handleEventTypeBackgroundToggle(e, target);
        handleEventTypeColorChange(e, target);
        handleSearchFilterChange(e, target);
    });

    document.addEventListener('input', (e) => {
        const target = e.target instanceof Element ? e.target : null;
        if (!target) return;

        handleEventTypeColorChange(e, target);
        handleSearchInput(e, target);
    });
}