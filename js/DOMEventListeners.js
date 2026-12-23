function syncDateInputPairs(){
    document.addEventListener('change', (e) => {
      const input = e.target.closest('input[type="date"]');
      const group = input?.closest('.date-picker-group');
      if (!group) return;

      const start = group.querySelector('.date-input--start');
      const end = group.querySelector('.date-input--end');
      if (!start?.value || !end?.value) return;

      if (input === start && end.value < start.value) {
        end.value = start.value;
      } else if (input === end && end.value < start.value) {
        start.value = end.value;
      }
    });
}

function handleEventTypeDropdownChange() {
  document.addEventListener('click', (e) => {
    const target = e.target instanceof Element ? e.target : null;
    const item = target?.closest('.dropdown-item');
    if (!item) return;

    // Ignore the "+" creation button if handled separately.
    if (item.textContent?.trim() === '+') return;

    const dropdown = item.closest('.dropdown');
    const toggle = dropdown?.querySelector('.dropdown-toggle');
    if (!toggle) return;

    // 1. Update text and keep the selected item's ID for saving later.
    toggle.textContent = item.textContent?.trim() ?? '';
    if (item.id) {
      toggle.dataset.selectedId = item.id;
    } else {
      delete toggle.dataset.selectedId;
    }

    // 2. Sync inline background color.
    const itemColor = item.style.backgroundColor || item.style.background || '';
    toggle.style.backgroundColor = itemColor;

    // 3. Show or hide the custom color picker inside this section's .action-bar.
    const actionBar = item.closest('section.event-section')?.querySelector('.action-bar');
    if (!actionBar) return;

    const existingPicker = actionBar.querySelector('.color-picker');

    if (!itemColor) {
      if (!existingPicker) {
        const picker = document.createElement('input');
        picker.type = 'color';
        picker.className = 'color-picker';
        picker.value = '#cc00cc';
        actionBar.appendChild(picker);
      }
    } else {
      existingPicker?.remove();
    }
  });
}

function toggleNotification(){
    document.addEventListener('click', (e) => {
      const notifyButton = e.target.closest?.('.action-btn--notify');
      if (!notifyButton) return;

      const isActive = notifyButton.classList.contains('action-btn-notify-active');
      notifyButton.classList.toggle('action-btn-notify-active', !isActive);
      notifyButton.classList.toggle('action-btn-notify-inactive', isActive);
    });
}

function addEventClickListener(){

    document.addEventListener('click', (e) => {
      const target = e.target instanceof Element ? e.target : null;
      const addButton = target?.closest('.action-btn--add, .action-button--add');
      if (!addButton) return;

      // Scope strictly to this single event section.
      const section = addButton.closest('section.event-section');
      if (!section) return;

      const startDate = section.querySelector('.date-input--start')?.value ?? '';
      const endDate = section.querySelector('.date-input--end')?.value ?? '';

      const toggle = section.querySelector('.dropdown-toggle');
      const eventType = toggle?.dataset.selectedId ?? '';

      const eventDescription = section.querySelector('.event-description')?.value ?? '';

      const notifyButton = section.querySelector('.action-btn--notify, .action-button--notify');
      const notifyActive = notifyButton?.classList.contains('action-btn-notify-active') ?? false;

      const colorPicker = section.querySelector('.color-picker');
      const eventDotColor = colorPicker
        ? colorPicker.value.replace(/^#/, '').toLowerCase()
        : '00ff00';

      const event = {
        eventData: {
          event_description: eventDescription,
          event_type: eventType,
          event_dot_color: eventDotColor,
          include_event_in_mail: notifyActive,
        },
        eventDateRanges: [
          { start: startDate, end: endDate },
        ],
      };

      addEvent(event);
    });
}