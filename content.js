(() => {
  if (window.__aTraiterSelectionLoaded) return;
  window.__aTraiterSelectionLoaded = true;

  const HOST_ID = "a-traiter-selection-host";
  let host = null;
  let button = null;
  let labelSpan = null;
  let currentText = "";
  let isBusy = false;
  let hideTimer = null;
  let showTimer = null;

  function ensureUI() {
    if (host) return;

    host = document.createElement("div");
    host.id = HOST_ID;
    host.style.cssText = "all: initial; position: fixed; top: 0; left: 0; z-index: 2147483647; pointer-events: none;";

    const shadow = host.attachShadow({ mode: "closed" });
    const style = document.createElement("style");
    style.textContent = `
      :host {
        all: initial;
      }
      .pill {
        position: fixed;
        top: 0;
        left: 0;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 6px 12px;
        border: 1px solid rgba(255, 255, 255, 0.16);
        border-radius: 999px;
        background: #235d46;
        color: #ffffff;
        font: 600 12.5px/1.2 system-ui, -apple-system, "Segoe UI", sans-serif;
        letter-spacing: 0.01em;
        box-shadow: 0 6px 18px rgba(16, 35, 27, 0.28), 0 1px 3px rgba(0, 0, 0, 0.15);
        cursor: pointer;
        pointer-events: auto;
        user-select: none;
        opacity: 0;
        transform: translateY(4px) scale(0.97);
        transition: opacity 120ms ease, transform 120ms ease, background-color 120ms ease;
      }
      .pill.visible {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
      .pill:hover:not(:disabled) {
        background: #1b4937;
      }
      .pill:active:not(:disabled) {
        transform: scale(0.97);
      }
      .pill:disabled {
        cursor: default;
      }
      .pill.saved {
        background: #197a4b;
      }
      .pill.error {
        background: #b91c1c;
      }
      @media (prefers-color-scheme: dark) {
        .pill {
          border-color: rgba(167, 243, 208, 0.28);
          background: #2b6e53;
          box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45), 0 1px 4px rgba(0, 0, 0, 0.3);
        }
        .pill:hover:not(:disabled) {
          background: #348363;
        }
      }
      .pill svg {
        width: 14px;
        height: 14px;
        flex-shrink: 0;
      }
    `;

    button = document.createElement("button");
    button.type = "button";
    button.className = "pill";
    button.setAttribute("aria-label", "Enregistrer la sélection dans À traiter");

    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.setAttribute("viewBox", "0 0 16 16");
    icon.setAttribute("fill", "none");
    icon.setAttribute("aria-hidden", "true");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", "M4 2.5A1.5 1.5 0 0 1 5.5 1h5A1.5 1.5 0 0 1 12 2.5v11.79a.5.5 0 0 1-.8.4L8 12.2l-3.2 2.49a.5.5 0 0 1-.8-.4V2.5Z");
    path.setAttribute("stroke", "currentColor");
    path.setAttribute("stroke-width", "1.4");
    path.setAttribute("stroke-linejoin", "round");
    icon.appendChild(path);

    labelSpan = document.createElement("span");
    labelSpan.textContent = "À traiter";

    button.append(icon, labelSpan);

    // Keep the page selection intact when clicking the floating button.
    const keepSelection = event => {
      event.preventDefault();
      event.stopPropagation();
    };
    button.addEventListener("pointerdown", keepSelection);
    button.addEventListener("mousedown", keepSelection);
    button.addEventListener("click", handleSaveClick);

    shadow.append(style, button);
    (document.body || document.documentElement).appendChild(host);
  }

  function clearTimers() {
    if (hideTimer) {
      clearTimeout(hideTimer);
      hideTimer = null;
    }
    if (showTimer) {
      clearTimeout(showTimer);
      showTimer = null;
    }
  }

  function hidePill() {
    clearTimers();
    if (!host || !button) return;
    button.classList.remove("visible", "saved", "error");
    button.disabled = false;
    labelSpan.textContent = "À traiter";
    host.style.display = "none";
    isBusy = false;
    currentText = "";
  }

  function isEditableTarget(node) {
    const el = node?.nodeType === Node.TEXT_NODE ? node.parentElement : node;
    if (!el || typeof el.closest !== "function") return false;
    return Boolean(el.closest("input, textarea, select"));
  }

  function getSelectionRect(selection) {
    if (!selection.rangeCount) return null;
    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    if (rect.width > 0 || rect.height > 0) return rect;
    const rects = range.getClientRects();
    return rects.length > 0 ? rects[0] : null;
  }

  function showPillForSelection() {
    if (isBusy) return;

    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) {
      hidePill();
      return;
    }

    const text = selection.toString().trim();
    if (!text) {
      hidePill();
      return;
    }

    if (isEditableTarget(selection.anchorNode) || isEditableTarget(selection.focusNode)) {
      hidePill();
      return;
    }

    const rect = getSelectionRect(selection);
    if (!rect || (rect.width === 0 && rect.height === 0)) {
      hidePill();
      return;
    }

    ensureUI();
    clearTimers();
    currentText = text;
    button.classList.remove("saved", "error");
    button.disabled = false;
    labelSpan.textContent = "+ À traiter";

    host.style.display = "block";
    button.classList.remove("visible");

    const margin = 8;
    const width = button.offsetWidth || 96;
    const height = button.offsetHeight || 30;

    let left = rect.left + rect.width / 2 - width / 2;
    left = Math.max(margin, Math.min(left, window.innerWidth - width - margin));

    let top = rect.top - height - margin;
    if (top < margin) {
      top = rect.bottom + margin;
    }
    top = Math.max(margin, Math.min(top, window.innerHeight - height - margin));

    button.style.left = `${Math.round(left)}px`;
    button.style.top = `${Math.round(top)}px`;

    requestAnimationFrame(() => {
      if (button && host.style.display !== "none") {
        button.classList.add("visible");
      }
    });
  }

  async function handleSaveClick(event) {
    event.preventDefault();
    event.stopPropagation();
    if (isBusy || !currentText) return;

    isBusy = true;
    button.disabled = true;
    labelSpan.textContent = "Enregistrement…";

    try {
      const response = await chrome.runtime.sendMessage({
        type: "save-selection",
        title: document.title,
        note: currentText,
        link: window.location.href
      });

      if (response?.ok) {
        button.classList.add("saved");
        labelSpan.textContent = "✓ Enregistré";
      } else {
        button.classList.add("error");
        labelSpan.textContent = "Impossible";
      }
    } catch {
      button.classList.add("error");
      labelSpan.textContent = "Rechargez la page";
    }

    hideTimer = setTimeout(() => {
      hidePill();
    }, 1100);
  }

  function scheduleSelectionCheck() {
    if (isBusy) return;
    if (showTimer) clearTimeout(showTimer);
    showTimer = setTimeout(showPillForSelection, 15);
  }

  document.addEventListener("mouseup", scheduleSelectionCheck, true);
  document.addEventListener("keyup", event => {
    if (event.key === "Escape") {
      hidePill();
      return;
    }
    if (event.shiftKey || event.key.startsWith("Arrow") || ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "a")) {
      scheduleSelectionCheck();
    }
  }, true);

  document.addEventListener("pointerdown", event => {
    if (!host || host.style.display === "none" || isBusy) return;
    if (event.target !== host) hidePill();
  }, true);

  document.addEventListener("selectionchange", () => {
    if (isBusy || !host || host.style.display === "none") return;
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || !selection.toString().trim()) {
      hidePill();
    }
  });

  window.addEventListener("scroll", () => {
    if (!isBusy && host && host.style.display !== "none") hidePill();
  }, { passive: true });

  window.addEventListener("resize", () => {
    if (!isBusy && host && host.style.display !== "none") hidePill();
  }, { passive: true });
})();
