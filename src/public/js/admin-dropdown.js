(() => {
  const selects = document.querySelectorAll("select:not([multiple]):not([size])");
  if (!selects.length) return;

  const list = document.createElement("div");
  list.id = "admin-dropdown-options";
  list.className = "athlex-dropdown-listbox";
  list.setAttribute("role", "listbox");
  list.hidden = true;
  document.body.append(list);

  let opened;
  let optionRows = [];
  let activeIndex = -1;
  let typeahead = "";
  let typeaheadTime = 0;

  function close() {
    if (!opened) return;
    opened.trigger.setAttribute("aria-expanded", "false");
    opened.trigger.removeAttribute("aria-activedescendant");
    list.hidden = true;
    opened = undefined;
    activeIndex = -1;
    typeahead = "";
  }

  function activate(index) {
    if (index < 0 || index >= optionRows.length) return;
    optionRows[activeIndex]?.classList.remove("is-highlighted");
    activeIndex = index;
    const row = optionRows[index];
    row.classList.add("is-highlighted");
    opened.trigger.setAttribute("aria-activedescendant", row.id);
    const rowBounds = row.getBoundingClientRect();
    const listBounds = list.getBoundingClientRect();
    if (rowBounds.top < listBounds.top) list.scrollTop -= listBounds.top - rowBounds.top;
    else if (rowBounds.bottom > listBounds.bottom) list.scrollTop += rowBounds.bottom - listBounds.bottom;
  }

  function open(control, firstKey) {
    if (control.select.disabled) return;
    close();
    opened = control;
    const { select, trigger, label } = control;
    const options = Array.from(select.options).filter((option) => !option.disabled);
    if (!options.length) {
      close();
      return;
    }

    optionRows = options.map((option, index) => {
      const row = document.createElement("div");
      row.id = `${list.id}-${index}`;
      row.className = "athlex-dropdown-option";
      row.dataset.tone = control.getTone(option.value);
      row.setAttribute("role", "option");
      row.setAttribute("aria-selected", String(option.selected));
      row.textContent = option.label;
      row.addEventListener("pointermove", (event) => {
        if (event.pointerType === "mouse" && activeIndex !== index) activate(index);
      });
      row.addEventListener("click", () => commit(option.value));
      return row;
    });

    list.replaceChildren(...optionRows);
    list.setAttribute("aria-label", label());
    const bounds = trigger.getBoundingClientRect();
    const viewport = document.documentElement;
    const width = Math.min(Math.max(bounds.width, 140), viewport.clientWidth - 16);
    const below = viewport.clientHeight - bounds.bottom - 12;
    const above = bounds.top - 12;
    const fitsBelow = below >= Math.min(optionRows.length * 40 + 12, 280);
    const placeBelow = fitsBelow || below >= above;
    list.style.width = `${width}px`;
    list.style.left = `${Math.max(8, Math.min(bounds.left, viewport.clientWidth - width - 8))}px`;
    list.style.maxHeight = `${Math.max(0, Math.min(280, placeBelow ? below : above))}px`;
    list.style.top = placeBelow ? `${bounds.bottom + 6}px` : "auto";
    list.style.bottom = placeBelow ? "auto" : `${viewport.clientHeight - bounds.top + 6}px`;
    list.hidden = false;
    trigger.setAttribute("aria-expanded", "true");

    const selected = options.findIndex((option) => option.selected);
    activate(firstKey === "End" ? options.length - 1
      : firstKey === "Home" ? 0
      : selected >= 0 ? selected
      : firstKey === "ArrowUp" ? options.length - 1 : 0);
  }

  function commit(value) {
    const { select, trigger, sync } = opened;
    close();
    trigger.focus({ preventScroll: true });
    if (select.value !== value) {
      select.value = value;
      select.dispatchEvent(new Event("input", { bubbles: true }));
      select.dispatchEvent(new Event("change", { bubbles: true }));
    }
    sync();
  }

  function onKey(event, control) {
    const { key } = event;
    if (key === "Tab") {
      close();
      return;
    }
    if (key === "Escape" && opened) {
      event.preventDefault();
      close();
      return;
    }
    if (control.select.disabled) return;

    if (["ArrowDown", "ArrowUp", "Home", "End", "Enter", " "].includes(key)) {
      event.preventDefault();
      if (opened !== control) return open(control, key);

      if (key === "Home") activate(0);
      else if (key === "End") activate(optionRows.length - 1);
      else if (key === "ArrowDown") activate(Math.min(activeIndex + 1, optionRows.length - 1));
      else if (key === "ArrowUp") activate(Math.max(activeIndex - 1, 0));
      else optionRows[activeIndex]?.click();
    } else if (key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      if (opened !== control) open(control);
      if (!opened) return;

      const now = Date.now();
      typeahead = (now - typeaheadTime < 700 ? typeahead : "") + key.toLowerCase();
      typeaheadTime = now;
      const prefix = [...typeahead].every((letter) => letter === typeahead[0])
        ? typeahead[0] : typeahead;
      const start = prefix.length === 1 ? activeIndex + 1 : activeIndex;
      const indexes = optionRows.map((_, index) => (start + index) % optionRows.length);
      const found = indexes.find((index) => optionRows[index].textContent.toLowerCase().startsWith(prefix));
      if (found !== undefined) activate(found);
    }
  }

  const controls = Array.from(selects, (select, index) => {
    const wrapper = document.createElement("span");
    wrapper.className = "athlex-dropdown";
    const trigger = document.createElement("span");
    trigger.className = "athlex-dropdown-trigger";
    trigger.setAttribute("role", "combobox");
    trigger.setAttribute("aria-haspopup", "listbox");
    trigger.setAttribute("aria-expanded", "false");
    trigger.setAttribute("aria-controls", list.id);
    const error = document.createElement("span");
    error.id = `admin-dropdown-error-${index}`;
    error.className = "athlex-dropdown-message";
    error.setAttribute("aria-live", "polite");

    const labelElement = select.labels?.[0];
    const label = () => select.getAttribute("aria-label") ||
      Array.from(labelElement?.childNodes ?? [])
        .filter((node) => node !== select && node !== wrapper)
        .map((node) => node.textContent).join(" ").trim() || select.name;

    const status = select.classList.contains("product-status-select") ||
      select.classList.contains("member-status-select");
    const getTone = (value) => {
      if (!status) return "";
      if (["ACTIVE", "PROCESS"].includes(value)) return "positive";
      if (["BLOCK", "DELETE"].includes(value)) return "negative";
      return value === "PAUSE" ? "paused" : "";
    };

    for (const name of ["member-status-select", "product-status-select", "product-gender-select"]) {
      if (select.classList.contains(name)) wrapper.classList.add(name + "-dropdown");
    }

    const sync = () => {
      trigger.textContent = select.selectedOptions[0]?.label ?? select.options[0]?.label ?? "";
      trigger.dataset.tone = getTone(select.value);
      trigger.setAttribute("aria-label", label());
      trigger.setAttribute("aria-disabled", String(select.disabled));
      if (select.required) trigger.setAttribute("aria-required", "true");
      else trigger.removeAttribute("aria-required");
      trigger.tabIndex = select.disabled ? -1 : 0;
      if (select.disabled || select.validity.valid) {
        trigger.removeAttribute("aria-invalid");
        trigger.removeAttribute("aria-describedby");
        error.textContent = "";
      }
      if (select.disabled && opened?.select === select) close();
    };

    const control = { select, wrapper, trigger, label, sync, getTone };
    select.before(wrapper);
    wrapper.append(select, trigger, error);
    select.classList.add("athlex-dropdown-native");
    select.tabIndex = -1;
    select.setAttribute("aria-hidden", "true");
    trigger.addEventListener("click", (event) => {
      event.preventDefault();
      if (select.disabled) return;
      trigger.focus({ preventScroll: true });
      if (opened === control) close();
      else open(control);
    });
    trigger.addEventListener("keydown", (event) => onKey(event, control));
    trigger.addEventListener("blur", () => {
      if (opened === control) close();
    });
    select.addEventListener("focus", () => trigger.focus());
    select.addEventListener("change", sync);
    select.addEventListener("invalid", (event) => {
      event.preventDefault();
      trigger.setAttribute("aria-invalid", "true");
      trigger.setAttribute("aria-describedby", error.id);
      error.textContent = select.validationMessage;
      if (!select.form?.querySelector(":invalid") || select.form.querySelector(":invalid") === select) {
        trigger.focus();
      }
    });
    new MutationObserver(sync).observe(select, { attributes: true, childList: true, subtree: true });
    sync();
    return control;
  });

  list.addEventListener("pointerdown", (event) => {
    // Keep keyboard focus on the combobox when choosing with a pointer.
    if (event.target.closest('[role="option"]')) event.preventDefault();
  });
  document.addEventListener("pointerdown", (event) => {
    if (opened && !opened.wrapper.contains(event.target) && !list.contains(event.target)) close();
  });
  window.addEventListener("resize", close);
  window.addEventListener("scroll", (event) => {
    if (event.target !== list) close();
  }, true);
  document.addEventListener("reset", (event) => {
    const form = event.target;
    setTimeout(() => {
      if (opened?.select.form === form) close();
      for (const control of controls) {
        if (control.select.form === form) control.sync();
      }
    });
  });
})();
