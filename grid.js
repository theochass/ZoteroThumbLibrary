var LibraryIconView = class {
  constructor(window, rootURI, version = "0") {
    this.window = window;
    this.doc = window.document;
    this.rootURI = rootURI;
    this.version = version;
    this.items = [];
    this.cards = new Map();
    this.detachedCards = new Map();
    // Cards are virtualized independently of their image requests. Keeping the
    // same <img> avoids starting a new file load every time a card is recreated.
    this.previewImages = new Map();
    this.previewLoads = new Map();
    this.previewSourceBytes = 0;
    this.maxPreviewImages = 2000;
    this.maxPreviewSourceBytes = 12 * 1024 * 1024;
    this.lockedPreviewImages = new Map();
    this.lockedPreviewBytes = 0;
    this.maxLockedPreviewBytes = 512 * 1024 * 1024;
    this.previewEpoch = 0;
    this.renderFrame = null;
    this.pendingAnchor = null;
    this.disposers = [];
    this.enabled = Zotero.Prefs.get("libraryIconView.enabled") !== false;
    this.captions = Zotero.Prefs.get("libraryIconView.showTitles") !== false;
    this.size = Math.round(LibraryGridModel.clampSize(Zotero.Prefs.get("libraryIconView.size")));
    // French when Zotero is in French, English otherwise.
    this.strings = LibraryIconStrings.for(Zotero.locale);
    this.cacheLimit = LibraryGridModel.clampCacheLimit(Zotero.Prefs.get("libraryIconView.cacheLimit"));
    // PDF pages chosen as previews, by attachment: {"libraryID/key": page}.
    this.pages = LibraryGridModel.parsePages(Zotero.Prefs.get("libraryIconView.previewPages"));
    this.engine = new LibraryThumbnails({ Zotero, window, rootURI, maxDiskEntries: this.cacheLimit,
      pageOf: attachment => this.pages[this.pageKey(attachment)] });
  }

  t(key, ...values) {
    this.strings ||= LibraryIconStrings.for(Zotero.locale);
    return this.strings(key, ...values);
  }

  el(tag, attrs = {}, text) {
    let el = this.doc.createElementNS("http://www.w3.org/1999/xhtml", tag);
    for (let [name, value] of Object.entries(attrs)) el.setAttribute(name, value);
    if (text !== undefined) el.textContent = text;
    return el;
  }

  xul(tag, attrs = {}) {
    let el = this.doc.createXULElement(tag);
    for (let [name, value] of Object.entries(attrs)) el.setAttribute(name, value);
    return el;
  }

  listen(el, event, listener, options) {
    el.addEventListener(event, listener, options);
    this.disposers.push(() => el.removeEventListener(event, listener, options));
  }

  async init() {
    this.pane = this.doc.getElementById("zotero-items-pane");
    this.tree = this.doc.getElementById("zotero-items-tree");
    let toolbar = this.doc.getElementById("zotero-items-toolbar");
    if (!this.pane || !this.tree || !toolbar) throw new Error("Library Icon View: library pane unavailable");
    this.originalPosition = this.pane.style.position;
    this.originalVisibility = this.tree.style.visibility;
    this.originalAria = this.tree.getAttribute("aria-hidden");
    this.pane.style.position = "relative";
    // Gecko retains stylesheet contents across add-on hot upgrades at the same
    // XPI URL. A release-specific URL makes the new toolbar geometry immediate.
    this.style = this.el("link", { rel: "stylesheet", href: this.rootURI + "grid.css?v=" + encodeURIComponent(this.version) });
    this.doc.documentElement.append(this.style);
    this.button = this.el("button", { id: "ziv-toggle", type: "button", "aria-controls": "ziv-root" });
    toolbar.insertBefore(this.button, toolbar.querySelector("spacer"));
    this.listen(this.button, "click", () => this.toggle());
    this.root = this.el("section", { id: "ziv-root", "aria-label": this.t("rootLabel") });
    let header = this.el("div", { class: "ziv-header" });
    this.count = this.el("span", { id: "ziv-count", "aria-live": "polite" });
    // The current sort of Zotero's item list; its menu changes that same sort.
    this.sortButton = this.el("button", { id: "ziv-sort", type: "button", "aria-haspopup": "menu", hidden: "" });
    this.sortLabel = this.el("span", { class: "ziv-sort-label" });
    this.sortArrow = this.el("span", { class: "ziv-sort-arrow" });
    this.sortButton.append(this.sortLabel, this.sortArrow);
    this.listen(this.sortButton, "click", () => this.openSortMenu());
    this.captionButton = this.el("button", { id: "ziv-captions", type: "button" });
    this.captionButton.append(this.icon([["rect", { x: 4, y: 3, width: 12, height: 9, rx: 1.5 }],
      ["path", { d: "M4 15h12M4 17.5h7" }]]));
    this.listen(this.captionButton, "click", () => this.setCaptions(!this.captions));
    let zoom = this.el("label", { class: "ziv-zoom" });
    zoom.title = this.t("zoomTitle");
    let slider = this.slider = this.el("input", { type: "range", min: LibraryGridModel.minSize,
      max: LibraryGridModel.maxSize, value: this.size, "aria-label": this.t("sizeLabel") });
    // Small and large four-cell grids flank the slider in place of a text label.
    let cells = (origin, size, step) => [0, step].flatMap(x => [0, step].map(y =>
      ["rect", { x: origin + x, y: origin + y, width: size, height: size, rx: 1 }]));
    zoom.append(this.icon(cells(5, 4, 6), 14), slider, this.icon(cells(3, 6, 8)));
    header.append(this.count, this.sortButton, this.captionButton, zoom);
    this.listen(slider, "input", () => this.setSize(Number(slider.value)));
    this.listen(slider, "change", () => this.persistSize());
    this.viewport = this.el("div", { id: "ziv-viewport", tabindex: "0", role: "listbox", "aria-label": this.t("itemsLabel"), "aria-multiselectable": "true" });
    this.canvas = this.el("div", { id: "ziv-cards" });
    this.viewport.append(this.canvas);
    this.root.append(header, this.viewport, this.el("div", { class: "ziv-help" }, this.t("help")));
    this.pane.append(this.root);
    this.buildMenus();
    this.listen(this.viewport, "scroll", () => this.scheduleRender(), { passive: true });
    // Not passive: a zoom gesture must cancel Gecko's own handling of the event.
    this.listen(this.viewport, "wheel", event => this.onWheel(event), { passive: false });
    this.listen(this.viewport, "keydown", event => this.keydown(event));
    this.listen(this.root, "dragover", event => this.onFileDragOver(event));
    this.listen(this.root, "drop", event => this.onFileDrop(event));
    this.listen(this.root, "dragleave", event => this.onFileDragLeave(event));
    this.resize = new this.window.ResizeObserver(() => this.scheduleRender({ preserveAnchor: true, animate: true }));
    this.resize.observe(this.viewport);
    this.onRefresh = () => this.scheduleRefresh();
    this.onSelect = () => this.syncSelection();
    this.bindView();
    this.observerID = Zotero.Notifier.registerObserver({ notify: (event, type, ids) => {
      if (type === "item") {
        // Metadata and last-read changes do not change a PDF's first page.
        // File changes are detected by the renderer's source fingerprint.
        if (event === "delete") for (let id of ids || []) {
          this.engine.invalidate(id);
          this.invalidatePreview(id);
        }
        if (ids?.length && ids.every(id => Zotero.Items.get(id)?.isAnnotation?.())) return;
      }
      this.scheduleRefresh(true);
    } }, ["item", "collection-item", "collection", "search", "itemtree"], "libraryIconView", 100);
    // Refresh listeners cover filters; a lightweight fallback covers sort/expand and view replacement.
    this.interval = this.window.setInterval(() => {
      if (this.enabled && this.root.getClientRects().length) this.pollView();
    }, 1200);
    this.cacheLimitObserver = Zotero.Prefs.registerObserver?.("libraryIconView.cacheLimit", () => this.applyCacheLimit());
    this.applyMode();
    this.applyCaptions();
    this.refresh();
  }

  // The preference can change while Zotero runs; a smaller limit prunes the cache.
  applyCacheLimit() {
    this.cacheLimit = LibraryGridModel.clampCacheLimit(Zotero.Prefs.get("libraryIconView.cacheLimit"));
    this.engine.setDiskLimit?.(this.cacheLimit);
  }

  buildMenus() {
    this.itemMenu = this.doc.getElementById("zotero-itemmenu");
    if (!this.itemMenu || typeof this.doc.createXULElement !== "function") return;
    this.sortMenu = this.xul("menupopup", { id: "ziv-sort-menu" });
    this.itemMenu.parentNode.append(this.sortMenu);
    this.listen(this.sortMenu, "command", event => this.onSortCommand(event));
    // Zotero addresses its own entries by position, so ours come after all of them.
    this.pageSeparator = this.xul("menuseparator", { id: "ziv-page-separator", hidden: "true" });
    this.pageMenu = this.xul("menu", { id: "ziv-page-menu", label: this.t("pageMenu"), hidden: "true" });
    this.pagePopup = this.xul("menupopup");
    this.pageMenu.append(this.pagePopup);
    this.itemMenu.append(this.pageSeparator, this.pageMenu);
    this.listen(this.itemMenu, "popupshowing", event => {
      if (event.target === this.itemMenu) this.updatePageMenu();
    });
    this.listen(this.pagePopup, "command", event => this.onPageCommand(event));
  }

  // The sort belongs to Zotero's item list: it is read from there and changed there.
  sortState() {
    let view = this.view;
    if (!view || typeof view.getSortField !== "function" || typeof view._getColumns !== "function") return null;
    try {
      return { columns: view._getColumns(), field: view.getSortField(),
        direction: view.getSortDirection?.() < 0 ? -1 : 1,
        sortable: view.isSortable !== false && typeof view.tree?._columns?.toggleSort === "function" };
    }
    catch (_) { return null; }
  }

  // The column's name as the list shows it: a key of Zotero's strings, or plain text.
  columnLabel(column) {
    let label = String(column?.label || column?.dataKey || "");
    try {
      if ((Zotero.Intl?.strings && label in Zotero.Intl.strings)
        || /^[^\s]+\w\.\w[^\s]+$/.test(label) || /^\w+(-\w+){2,}$/.test(label)) {
        return Zotero.getString(label) || label;
      }
    }
    catch (_) {}
    return label;
  }

  updateSort() {
    if (!this.sortButton) return;
    let state = this.sortState();
    let signature = state ? [state.field, state.direction, state.sortable].join(":") : "";
    if (signature === this.sortSignature) return;
    this.sortSignature = signature;
    this.sortButton.hidden = !state;
    if (!state) return;
    let name = this.columnLabel(state.columns.find(column => column.dataKey === state.field));
    let label = state.sortable ? this.t(state.direction < 0 ? "sortDescending" : "sortAscending", name)
      : this.t("sortFixed");
    this.sortLabel.textContent = name;
    this.sortButton.disabled = !state.sortable;
    this.sortButton.setAttribute("aria-label", label);
    this.sortButton.title = label;
    this.sortArrow.replaceChildren(this.icon([["path", { d: state.direction < 0
      ? "M10 4v12M5.5 11.5 10 16l4.5-4.5" : "M10 16V4M5.5 8.5 10 4l4.5 4.5" }]], 12));
  }

  openSortMenu() {
    let state = this.sortState();
    if (!state?.sortable || !this.sortMenu) return;
    let fields = LibraryGridModel.sortFields(state.columns, state.field).map(key => this.xul("menuitem", {
      type: "radio", name: "ziv-sort-field", "data-ziv-field": key,
      label: this.columnLabel(state.columns.find(column => column.dataKey === key)),
      ...(key === state.field ? { checked: "true" } : {}) }));
    let direction = value => this.xul("menuitem", { type: "radio", name: "ziv-sort-direction",
      "data-ziv-direction": value, label: this.t(value < 0 ? "descending" : "ascending"),
      ...(value === state.direction ? { checked: "true" } : {}) });
    this.sortMenu.replaceChildren(...fields, this.xul("menuseparator"), direction(1), direction(-1));
    this.sortMenu.openPopup(this.sortButton, "after_start", 0, 2, false, false);
  }

  onSortCommand(event) {
    let state = this.sortState();
    if (!state?.sortable) return;
    let field = event.target.getAttribute?.("data-ziv-field");
    let direction = Number(event.target.getAttribute?.("data-ziv-direction"));
    // Another field starts in its usual direction: newest first for dates.
    if (field) {
      this.setSort(field, field === state.field ? state.direction
        : state.columns.find(column => column.dataKey === field)?.sortReverse ? -1 : 1);
    }
    else if (direction) this.setSort(state.field, direction);
  }

  async setSort(field, direction) {
    let view = this.view, state = this.sortState();
    direction = direction < 0 ? -1 : 1;
    if (!state?.sortable || this.sorting) return false;
    if (state.field === field && state.direction === direction) return true;
    this.sorting = true;
    try {
      // Zotero keeps a sort direction only for a column that has stored settings,
      // which a new profile lacks. Record both columns first, as its own column
      // menu does, so the list, its saved state and the grid stay in agreement.
      if (typeof view._getColumnPrefs === "function" && typeof view._storeColumnPrefs === "function") {
        let prefs = view._getColumnPrefs(), changed = false;
        for (let key of new Set([state.field, field])) {
          if (!prefs[key]) { prefs[key] = {}; changed = true; }
        }
        if (!prefs[state.field].sortDirection) { prefs[state.field].sortDirection = state.direction; changed = true; }
        if (changed) view._storeColumnPrefs(prefs);
      }
      let index = view._getColumns().findIndex(column => column.dataKey === field && !column.disabled);
      let table = view.tree._columns;
      let column = index < 0 ? null : table.getAsArray?.()[index];
      if (column?.dataKey !== field) return false;
      // The list's own toggle reverses a sorted column: start it from the other direction.
      column.sortDirection = -direction;
      await table.toggleSort(index);
    }
    catch (error) {
      Zotero.logError(error);
      return false;
    }
    finally { this.sorting = false; }
    if (!this.dead && this.view === view) this.refresh();
    return true;
  }

  pageKey(attachment) {
    return attachment?.libraryID && attachment.key ? `${attachment.libraryID}/${attachment.key}` : "";
  }

  // Offered in Zotero's item menu for one selected card whose preview is a PDF page.
  updatePageMenu() {
    this.pageTarget = null;
    let selected = this.enabled && !this.dead && this.root?.getClientRects().length
      ? this.view?.getSelectedItems?.(true) || [] : [];
    let status = selected.length === 1 ? this.engine.status?.(selected[0]) : null;
    let shown = !!status && !status.reason && status.mime === "application/pdf" && !!status.attachmentID;
    this.pageSeparator.hidden = this.pageMenu.hidden = !shown;
    if (!shown) return;
    let page = LibraryGridModel.clampPage(status.page), pages = status.pages || null;
    this.pageTarget = { attachmentID: status.attachmentID, page, pages };
    let entry = (action, label, disabled) => this.xul("menuitem", { label: this.t(label),
      "data-ziv-page": action, ...(disabled ? { disabled: "true" } : {}) });
    this.pagePopup.replaceChildren(
      this.xul("menuitem", { disabled: "true",
        label: pages ? this.t("pageCurrentOf", page, pages) : this.t("pageCurrent", page) }),
      this.xul("menuseparator"),
      entry("next", "pageNext", pages !== null && page >= pages),
      entry("previous", "pagePrevious", page <= 1),
      entry("choose", "pageChoose", pages === 1),
      this.xul("menuseparator"),
      entry("first", "pageFirst", page <= 1));
  }

  onPageCommand(event) {
    let target = this.pageTarget, action = event.target.getAttribute?.("data-ziv-page");
    if (!target || !action) return;
    let page = { next: target.page + 1, previous: target.page - 1, first: 1 }[action];
    if (action === "choose") page = this.promptPage(target.page, target.pages);
    if (page === null || page === undefined) return;
    this.setPreviewPage(target.attachmentID, page, target.pages);
  }

  // Zotero's own modal prompt. Null when cancelled or when the text is not a page number.
  promptPage(page, pages) {
    let input = { value: String(page) };
    let text = pages ? this.t("pagePromptOf", pages) : this.t("pagePrompt");
    if (!Services.prompt.prompt(this.window, this.t("pagePromptTitle"), text, input, null, {})) return null;
    let value = Number(String(input.value).trim());
    return Number.isInteger(value) && value >= 1 ? value : null;
  }

  setPreviewPage(attachmentID, page, pages) {
    let key = this.pageKey(Zotero.Items.get(attachmentID));
    page = LibraryGridModel.clampPage(page, pages);
    if (!key || (this.pages[key] || 1) === page) return false;
    this.pages = LibraryGridModel.withPage(this.pages, key, page);
    Zotero.Prefs.set("libraryIconView.previewPages", JSON.stringify(this.pages));
    // Every card showing this file asks again and keeps its image until the new page is ready.
    this.refresh(true);
    return true;
  }

  // A chosen page past the end of the file was drawn as its last page: remember that one.
  syncPage(status) {
    if (!status || status.reason || status.mime !== "application/pdf" || !(status.page >= 1)) return;
    let key = this.pageKey(Zotero.Items.get(status.attachmentID));
    if (!key || (this.pages[key] || 1) <= status.page) return;
    this.pages = LibraryGridModel.withPage(this.pages, key, status.page);
    Zotero.Prefs.set("libraryIconView.previewPages", JSON.stringify(this.pages));
  }

  icon(shapes, size = 18) {
    let ns = "http://www.w3.org/2000/svg";
    let svg = this.doc.createElementNS(ns, "svg");
    for (let [name, value] of Object.entries({ viewBox: "0 0 20 20", width: size, height: size,
      "aria-hidden": "true", focusable: "false", fill: "none", stroke: "currentColor",
      "stroke-width": 1.4, "stroke-linecap": "round", "stroke-linejoin": "round" })) svg.setAttribute(name, value);
    for (let [tag, attrs] of shapes) {
      let shape = this.doc.createElementNS(ns, tag);
      for (let [name, value] of Object.entries(attrs)) shape.setAttribute(name, value);
      svg.append(shape);
    }
    return svg;
  }

  bindView() {
    let candidate = this.window.ZoteroPane?.itemsView;
    let view = candidate?.onRefresh && candidate?.onSelect && typeof candidate.getSortedItems === "function"
      ? candidate : null;
    if (view === this.view) return;
    this.view?.onRefresh?.removeListener(this.onRefresh);
    this.view?.onSelect?.removeListener(this.onSelect);
    this.view = view;
    view?.onRefresh?.addListener(this.onRefresh);
    view?.onSelect?.addListener(this.onSelect);
  }

  collectionRows(view = this.view) {
    if (!view) return [];
    // Zotero 10 removed the singular property. Do not even read it when the
    // plural API exists; Zotero 9 still supplies one collection row.
    if ("collectionTreeRows" in view) {
      let rows = view.collectionTreeRows;
      return Array.isArray(rows) ? rows : [];
    }
    return view.collectionTreeRow ? [view.collectionTreeRow] : [];
  }

  contextKey(view = this.view) {
    return JSON.stringify([view?.viewMode || "",
      this.collectionRows(view).map(row => [row.id, row.ref?.libraryID])]);
  }

  pollView() {
    this.bindView();
    this.updateSort();
    if (!this.view) return;
    let state = [this.view, this.view._rows, this.view._rowMap,
      this.view.rowCount, this.contextKey()];
    if (this.pollState && state.every((value, index) => value === this.pollState[index])) return;
    this.pollState = state;
    this.refresh();
  }

  scheduleRefresh(force = false) {
    if (this.dead) return;
    this.forceRefresh ||= force;
    this.window.clearTimeout(this.refreshTimer);
    this.refreshTimer = this.window.setTimeout(() => {
      this.refresh(this.forceRefresh);
      this.forceRefresh = false;
    }, 100);
  }

  captureAnchor() {
    let anchor = LibraryGridModel.captureAnchor(this.layout, this.viewport.scrollTop, this.items.length);
    if (anchor) anchor.id = this.items[anchor.index]?.id;
    return anchor;
  }

  scheduleRender({ preserveAnchor = false, animate = false } = {}) {
    if (this.dead || !this.enabled) return;
    if (preserveAnchor && !this.pendingAnchor) this.pendingAnchor = this.captureAnchor();
    this.animateNextRender ||= animate;
    if (this.renderFrame !== null) return;
    this.renderFrame = this.window.requestAnimationFrame(() => {
      this.renderFrame = null;
      this.render();
    });
  }

  captureAnchorAt(x, y) {
    let anchor = LibraryGridModel.captureAnchorAt(this.layout, this.viewport.scrollTop, this.items.length, x, y);
    if (anchor) anchor.id = this.items[anchor.index]?.id;
    return anchor;
  }

  setSize(value, anchor = null) {
    let size = Math.round(LibraryGridModel.clampSize(value));
    if (size === this.size) return;
    if (!this.pendingAnchor) this.pendingAnchor = anchor || this.captureAnchor();
    this.size = size;
    // The slider follows wheel and trackpad zoom.
    if (this.slider && Number(this.slider.value) !== size) this.slider.value = size;
    this.sizeDirty = true;
    this.window.clearTimeout(this.sizeTimer);
    this.sizeTimer = this.window.setTimeout(() => this.persistSize(), 150);
    this.scheduleRender({ animate: true });
  }

  persistSize() {
    this.window.clearTimeout(this.sizeTimer);
    if (!this.sizeDirty) return;
    this.sizeDirty = false;
    Zotero.Prefs.set("libraryIconView.size", this.size);
  }

  onWheel(event) {
    if (this.dead || !this.enabled || !(event.ctrlKey || event.metaKey)) return;
    // Gecko delivers a macOS trackpad pinch as ctrl+wheel. Cancelling it also
    // keeps a held modifier from scrolling the grid while it zooms.
    event.preventDefault(); event.stopPropagation();
    if (!event.deltaY || !this.layout || !this.items.length) return;
    let now = Number(event.timeStamp) || 0;
    let gesture = this.zoomGesture;
    // One gesture keeps one card's row under the pointer. Re-anchoring on every
    // event would pick a neighbour after each column change and drift through the list.
    if (!gesture || now - gesture.time > 400 || now < gesture.time
      || Math.abs(event.clientX - gesture.x) + Math.abs(event.clientY - gesture.y) > 12
      || !this.cards.has(gesture.anchor.id)) {
      let rect = this.viewport.getBoundingClientRect();
      let anchor = this.captureAnchorAt(event.clientX - rect.left, event.clientY - rect.top);
      if (!anchor) return;
      // Sizes are whole pixels; the exact value accumulates small pinch steps.
      gesture = this.zoomGesture = { anchor, x: event.clientX, y: event.clientY, size: this.size };
    }
    gesture.time = now;
    if (Math.round(gesture.size) !== this.size) gesture.size = this.size;
    gesture.size = LibraryGridModel.clampSize(gesture.size
      * LibraryGridModel.zoomFactor(event.deltaY, event.deltaMode, event.ctrlKey));
    this.setSize(gesture.size, { ...gesture.anchor });
  }

  setCaptions(value) {
    value = !!value;
    if (value === this.captions) return;
    if (!this.pendingAnchor) this.pendingAnchor = this.captureAnchor();
    this.captions = value;
    Zotero.Prefs.set("libraryIconView.showTitles", value);
    this.applyCaptions();
    this.scheduleRender({ animate: true });
  }

  applyCaptions() {
    this.root.setAttribute("data-captions", String(!!this.captions));
    this.captionButton.setAttribute("aria-pressed", String(!!this.captions));
    let label = this.t(this.captions ? "hideTitles" : "showTitles");
    this.captionButton.setAttribute("aria-label", label);
    this.captionButton.title = label;
  }

  toggle() {
    this.enabled = !this.enabled;
    if (!this.enabled) {
      this.clearFileDrop();
      this.engine.clearQueue();
      if (this.renderFrame !== null) this.window.cancelAnimationFrame(this.renderFrame);
      this.renderFrame = null;
      this.pendingAnchor = null;
    }
    Zotero.Prefs.set("libraryIconView.enabled", this.enabled);
    this.applyMode();
    if (this.enabled) this.refresh(true);
  }

  applyMode() {
    this.root.hidden = !this.enabled;
    this.tree.style.visibility = this.enabled ? "hidden" : this.originalVisibility;
    if (this.enabled) this.tree.setAttribute("aria-hidden", "true");
    else if (this.originalAria === null) this.tree.removeAttribute("aria-hidden");
    else this.tree.setAttribute("aria-hidden", this.originalAria);
    this.button.setAttribute("aria-pressed", String(this.enabled));
    let label = this.t(this.enabled ? "listView" : "iconView");
    this.button.setAttribute("aria-label", label);
    this.button.title = label;
    let svg = this.icon(this.enabled ? [["path", { d: "M3 5h1M7 5h10M3 10h1M7 10h10M3 15h1M7 15h10" }]]
      : [[3, 3], [11, 3], [3, 11], [11, 11]].map(([x, y]) => ["rect", { x, y, width: 6, height: 6, rx: 1 }]));
    this.button.replaceChildren(svg);
  }

  refresh(force = false) {
    if (this.dead || !this.enabled) return;
    this.bindView();
    this.updateSort();
    if (!this.view) return;
    let collection = this.contextKey();
    this.pollState = [this.view, this.view._rows, this.view._rowMap, this.view.rowCount, collection];
    let items = LibraryGridModel.topLevel(this.view.getSortedItems().filter(item => item instanceof Zotero.Item));
    let key = collection + ":" + items.map(item => item.id).join(",");
    if (force || key !== this.key) {
      if (key !== this.key) this.engine.clearQueue();
      this.previewEpoch++;
      if (collection !== this.collection) {
        this.viewport.scrollTop = 0;
        this.pendingAnchor = null;
      }
      else if (!this.pendingAnchor) this.pendingAnchor = this.captureAnchor();
      this.collection = collection;
      this.key = key;
      this.items = items;
      // Retain keyed cards and their decoded images across item notifications.
      // Metadata and previews refresh in place rather than flashing placeholders.
      this.renderSignature = null;
      this.count.textContent = this.t("count", items.length);
      this.render();
    }
    this.syncSelection();
  }

  render() {
    if (this.dead || !this.enabled || !this.viewport) return;
    if (this.renderFrame !== null) this.window.cancelAnimationFrame(this.renderFrame);
    this.renderFrame = null;
    let width = this.viewport.clientWidth, height = this.viewport.clientHeight;
    // A background Zotero tab can temporarily report zero dimensions. Keep its
    // anchor and cards until the visible viewport has real geometry again.
    if (!width || !height) return;
    let scrollTop = this.viewport.scrollTop;
    let layout = LibraryGridModel.layout(this.items.length, width, this.size, scrollTop, height, this.captions);
    // Measuring and animating several hundred small cards costs more than the
    // transition is worth; a dense grid reflows directly.
    let animate = this.animateNextRender && this.cards.size <= 160
      && !this.window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.animateNextRender = false;
    let before = animate ? new Map([...this.cards].map(([id, card]) => [id, card.getBoundingClientRect()])) : null;
    if (this.pendingAnchor) {
      let index = this.items.findIndex(item => item.id === this.pendingAnchor.id);
      if (index >= 0) this.pendingAnchor.index = index;
      this.pendingAnchor.index = Math.min(this.pendingAnchor.index, Math.max(0, this.items.length - 1));
      scrollTop = LibraryGridModel.restoreAnchor(this.pendingAnchor, layout, height);
      this.pendingAnchor = null;
    }
    if (this.canvas.style.height !== `${layout.height}px`) this.canvas.style.height = `${layout.height}px`;
    if (Math.abs(this.viewport.scrollTop - scrollTop) > 0.5) this.viewport.scrollTop = scrollTop;
    layout = this.layout = LibraryGridModel.layout(this.items.length, width, this.size, scrollTop, height, this.captions);
    let signature = [layout.start, layout.end, layout.columns, layout.cellWidth,
      layout.rowHeight, layout.left, this.items.length, this.previewEpoch].join(":");
    if (signature === this.renderSignature) return;
    this.renderSignature = signature;
    if (!this.items.length) {
      this.engine.setVisibleItems([]);
      for (let card of this.cards.values()) this.retireCard(card);
      this.cards.clear();
      if (!this.empty) {
        this.empty = this.el("div", { class: "ziv-empty" }, this.t("empty"));
        this.canvas.append(this.empty);
      }
      return;
    }
    this.empty?.remove(); this.empty = null;
    let wanted = new Set(this.items.slice(layout.start, layout.end).map(item => item.id));
    let priorityItems = new Set();
    for (let i = layout.start; i < layout.end; i++) {
      let top = layout.padding + Math.floor(i / layout.columns) * layout.rowHeight;
      if (top + layout.rowHeight > scrollTop && top < scrollTop + height) priorityItems.add(this.items[i].id);
    }
    this.engine.setVisibleItems(wanted, { priorityItems });
    for (let [id, card] of this.cards) {
      if (!wanted.has(id)) { this.retireCard(card); this.cards.delete(id); }
    }
    let previewRequests = [];
    for (let i = layout.start; i < layout.end; i++) {
      let item = this.items[i];
      let card = this.cards.get(item.id);
      if (!card) {
        card = this.detachedCards.get(item.id) || this.createCard(item);
        this.detachedCards.delete(item.id);
        this.cards.set(item.id, card);
        this.canvas.append(card);
      }
      if (card._previewEpoch !== this.previewEpoch) this.updateCard(card, item);
      let retained = this.previewImages.get(item.id);
      if (retained) this.touchPreview(item.id, retained);
      if (!card._previewReady && !card._previewPending) previewRequests.push({ card, item, index: i });
      let x = layout.left + (i % layout.columns) * (layout.cellWidth + layout.gap);
      let y = layout.padding + Math.floor(i / layout.columns) * layout.rowHeight;
      let geometry = `${x}:${y}:${layout.cellWidth}:${layout.rowHeight}`;
      if (card._geometry !== geometry) {
        card._motion?.cancel(); card._motion = null;
        card.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        card.style.width = `${layout.cellWidth}px`;
        card.style.height = `${layout.rowHeight - layout.gap}px`;
        card._geometry = geometry;
      }
      card.setAttribute("aria-posinset", i + 1);
      card.setAttribute("aria-setsize", this.items.length);
    }
    // Queue the pages the user can see before the two overscan rows above/below.
    let previewPriority = request => {
      let top = layout.padding + Math.floor(request.index / layout.columns) * layout.rowHeight;
      if (priorityItems.has(request.item.id)) return 0;
      return Math.min(Math.abs(top + layout.rowHeight - scrollTop), Math.abs(top - scrollTop - height)) + 1;
    };
    previewRequests.sort((a, b) => previewPriority(a) - previewPriority(b));
    for (let { card, item } of previewRequests) this.loadThumbnail(card, item);
    if (before) {
      // FLIP: measure in two batches and animate only transforms. No repeated
      // layout/paint of every thumbnail during the transition's animation frames.
      let transitions = [];
      for (let [id, card] of this.cards) {
        let old = before.get(id);
        if (!old) continue;
        let next = card.getBoundingClientRect();
        if (!old.width || !next.width || !old.height || !next.height) continue;
        if (Math.abs(old.x - next.x) + Math.abs(old.y - next.y)
          + Math.abs(old.width - next.width) + Math.abs(old.height - next.height) < 0.5) continue;
        transitions.push({ card, old, next });
      }
      for (let { card, old, next } of transitions) {
        let position = card.style.transform;
        card._motion = card.animate([
          { transform: `${position} translate(${old.x - next.x}px, ${old.y - next.y}px) scale(${old.width / next.width}, ${old.height / next.height})` },
          { transform: position }
        ], { duration: 180, easing: "cubic-bezier(.2,.7,.2,1)" });
      }
    }
    this.syncSelection();
  }

  retireCard(card) {
    if (card.contains(this.doc.activeElement)) this.viewport.focus({ preventScroll: true });
    card._motion?.cancel(); card._motion = null;
    card._previewToken = (card._previewToken || 0) + 1;
    card._previewPending = false;
    card.remove();
    this.detachedCards.delete(card._itemID);
    this.detachedCards.set(card._itemID, card);
    // Keep card metadata/listeners bounded; image requests have their own cache.
    while (this.detachedCards.size > 48) this.detachedCards.delete(this.detachedCards.keys().next().value);
  }

  createCard(item) {
    let card = this.el("div", { class: "ziv-card", role: "option", tabindex: "-1", draggable: "true", "data-item-id": item.id });
    // FLIP coordinates require this origin even if Gecko retains an older stylesheet after a hot update.
    card.style.transformOrigin = "top left";
    let preview = this.el("div", { class: "ziv-preview", "aria-hidden": "true" });
    let placeholder = this.el("span", { class: "ziv-placeholder" });
    // Without captions a missing preview shows the item's title instead of its
    // status. The status stays last: loadThumbnail() updates lastChild.
    // A card without a preview says what the item is and why; a note shows its text.
    card._placeholderTitle = this.el("span", { class: "ziv-placeholder-title" });
    card._placeholderKind = this.el("span", { class: "ziv-placeholder-kind" });
    card._placeholderNote = this.el("span", { class: "ziv-placeholder-note" });
    placeholder.append(this.el("span", { class: "ziv-placeholder-icon" }, "▤"), card._placeholderTitle,
      card._placeholderKind, card._placeholderNote, this.el("small", {}, this.t("loading")));
    preview.append(placeholder);
    let caption = this.el("span", { class: "ziv-caption" });
    card._title = this.el("span", { class: "ziv-title" });
    card._meta = this.el("span", { class: "ziv-meta" });
    caption.append(card._title, card._meta);
    card.append(preview, caption);
    card.addEventListener("click", event => this.select(item.id, event));
    card.addEventListener("dblclick", event => this.open(item, event));
    card.addEventListener("dragstart", event => this.startDrag(event, item.id));
    card.addEventListener("dragend", () => this.endDrag());
    card.addEventListener("contextmenu", async event => {
      event.preventDefault();
      if (!this.view.getSelectedItems(true).includes(item.id)) await this.select(item.id, {});
      this.window.ZoteroPane.onItemsContextMenuOpen(event);
    });
    card._itemID = item.id;
    card._preview = preview;
    card._placeholder = placeholder;
    this.describeCard(card, item);
    return card;
  }

  describeCard(card, item) {
    let title = item.getDisplayTitle?.() || item.getField?.("title") || this.t("untitled");
    let creator = item.getField?.("firstCreator") || "";
    let year = (item.getField?.("date") || "").match(/\d{4}/)?.[0] || "";
    let meta = [creator, year].filter(Boolean).join(" · ");
    card.setAttribute("aria-label", title);
    // The tooltip is the only caption when titles are hidden.
    card._tooltip = meta ? `${title}\n${meta}` : title;
    card.title = card._missing ? `${card._tooltip}\n${card._missing}` : card._tooltip;
    card._title.textContent = title;
    card._meta.textContent = meta;
    card._placeholderTitle.textContent = title;
    let note = item.isNote?.() ? this.noteBody(item) : null;
    card._placeholder.setAttribute("data-kind", note === null ? "file" : "note");
    card._placeholder.setAttribute("data-empty", String(note === ""));
    card._placeholderNote.textContent = note === null ? "" : note || this.t("reasonEmptyNote");
  }

  noteBody(item) {
    try { return LibraryGridModel.noteText(item.getNote()); }
    catch (_) { return ""; }
  }

  // Say what the item is and why it has no preview, on the card and in its tooltip.
  describeMissing(card, item, status) {
    let kind = "", reason = this.t(LibraryGridModel.reasonKey(status || {}));
    if (item.isNote?.()) [kind, reason] = [this.t("kindNote"), ""];
    else if (status?.attachmentID) {
      let file = LibraryGridModel.fileKind(status);
      kind = this.t(file.key, file.value);
    }
    else if (status?.reason === "noAttachment") {
      try { kind = Zotero.ItemTypes.getLocalizedString(item.itemTypeID) || ""; } catch (_) {}
    }
    card._placeholder.lastChild.textContent = reason || kind;
    if (card._placeholderKind) card._placeholderKind.textContent = reason ? kind : "";
    card._missing = [kind, reason].filter(Boolean).join(" · ");
    if (card._tooltip) card.title = `${card._tooltip}\n${card._missing}`;
  }

  updateCard(card, item) {
    this.describeCard(card, item);
    card._previewEpoch = this.previewEpoch;
    card._previewReady = false;
    card._previewPending = false;
    card._previewToken = (card._previewToken || 0) + 1;
  }

  loadThumbnail(card, item) {
    let token = card._previewToken = (card._previewToken || 0) + 1;
    card._previewPending = true;
    // Restore the exact loaded image node before any asynchronous validation.
    // Recreating an <img> with a cached file URL still starts an image request.
    if (!card._preview.querySelector("img")) {
      let retained = this.previewImages.get(item.id);
      if (retained) {
        this.touchPreview(item.id, retained);
        card._preview.replaceChildren(retained.image);
      }
      else {
        let cached = this.engine.peek(item);
        if (cached?.src) this.prepareThumbnail(item.id, cached).then(img => {
          if (!this.dead && token === card._previewToken && card.isConnected
            && !card._previewReady && !card._preview.querySelector("img")) card._preview.replaceChildren(img);
        }).catch(() => {});
      }
    }
    this.engine.get(item, { visibleOnly: true }).then(async result => {
      if (this.dead || token !== card._previewToken || !card.isConnected) return;
      if (result?.src) {
        this.syncPage(this.engine.status?.(item.id));
        if (card._missing) {
          card._missing = "";
          card.title = card._tooltip;
        }
        let oldImage = card._preview.querySelector("img");
        if (oldImage?.getAttribute("src") !== result.src) {
          let img = await this.prepareThumbnail(item.id, result);
          if (this.dead || token !== card._previewToken || !card.isConnected) return;
          card._preview.replaceChildren(img);
        }
        else this.rememberPreview(item.id, oldImage, result);
      }
      else {
        this.forgetPreview(item.id);
        this.describeMissing(card, item, this.engine.status?.(item.id));
        card._preview.replaceChildren(card._placeholder);
      }
      card._previewReady = true;
    }).catch(error => {
      if (this.dead || token !== card._previewToken) return;
      if (!card._preview.querySelector("img")) {
        card._placeholder.lastChild.textContent = this.t("unavailable");
        card._preview.replaceChildren(card._placeholder);
      }
      card._previewReady = true;
      Zotero.debug(`Library Icon View preview: ${error.message}`);
    }).finally(() => {
      if (token === card._previewToken) card._previewPending = false;
    });
  }

  thumbnailImage(result) {
    return this.el("img", { src: result.src, alt: "", draggable: "false", decoding: "async",
      width: result.width, height: result.height });
  }

  prepareThumbnail(id, result) {
    let retained = this.previewImages.get(id);
    if (retained?.src === result.src) {
      this.touchPreview(id, retained);
      return Promise.resolve(retained.image);
    }
    let loading = this.previewLoads.get(id);
    if (loading?.src === result.src) return loading.promise;
    let image = this.thumbnailImage(result);
    loading = { src: result.src };
    this.previewLoads.set(id, loading);
    loading.promise = image.decode().then(() => {
      // Decoding may finish after its card scrolls away. Retain that completed
      // image, while preventing an older source from replacing a newer request.
      if (!this.dead && this.previewLoads.get(id) === loading) this.rememberPreview(id, image, result);
      return image;
    }).finally(() => {
      if (this.previewLoads.get(id) === loading) this.previewLoads.delete(id);
    });
    return loading.promise;
  }

  rememberPreview(id, image, result) {
    let retained = this.previewImages.get(id);
    if (retained?.image === image) {
      this.touchPreview(id, retained);
      return;
    }
    this.forgetPreview(id, false);
    let sourceBytes = result.src.length * 2;
    if (sourceBytes > this.maxPreviewSourceBytes) return;
    retained = { image, src: result.src, attachmentID: result.attachmentID,
      sourceBytes, decodedBytes: Number(result.width) * Number(result.height) * 4 };
    this.previewImages.set(id, retained);
    this.previewSourceBytes += sourceBytes;
    this.touchPreview(id, retained);
    while (this.previewImages.size > this.maxPreviewImages || this.previewSourceBytes > this.maxPreviewSourceBytes) {
      this.forgetPreview(this.previewImages.keys().next().value);
    }
  }

  touchPreview(id, retained) {
    this.previewImages.delete(id);
    this.previewImages.set(id, retained);
    if (this.lockedPreviewImages.has(id)) {
      this.lockedPreviewImages.delete(id);
      this.lockedPreviewImages.set(id, retained);
      return;
    }
    // Pin a bounded working set of decoded surfaces. The remaining image
    // requests stay reusable, but Gecko may discard their pixels under pressure.
    if (!Number.isFinite(retained.decodedBytes) || retained.decodedBytes <= 0
      || retained.decodedBytes > this.maxLockedPreviewBytes) return;
    try {
      let iface = Components.interfaces.nsIImageLoadingContent;
      let content = typeof retained.image.getRequest === "function"
        ? retained.image : retained.image.QueryInterface(iface);
      let request = content.getRequest(iface.CURRENT_REQUEST);
      if (!request || typeof request.lockImage !== "function") return;
      while (this.lockedPreviewBytes + retained.decodedBytes > this.maxLockedPreviewBytes) {
        this.unlockPreview(this.lockedPreviewImages.keys().next().value);
      }
      request.lockImage();
      retained.lockRequest = request;
      this.lockedPreviewImages.set(id, retained);
      this.lockedPreviewBytes += retained.decodedBytes;
    }
    catch (_) { /* Older Gecko builds can still reuse the loaded image node. */ }
  }

  unlockPreview(id) {
    let retained = this.lockedPreviewImages.get(id);
    if (!retained) return;
    this.lockedPreviewImages.delete(id);
    this.lockedPreviewBytes -= retained.decodedBytes;
    try { retained.lockRequest.unlockImage(); } catch (_) {}
    retained.lockRequest = null;
  }

  forgetPreview(id, cancelLoad = true) {
    if (cancelLoad) this.previewLoads.delete(id);
    let retained = this.previewImages.get(id);
    if (!retained) return;
    this.unlockPreview(id);
    this.previewSourceBytes -= retained.sourceBytes;
    this.previewImages.delete(id);
  }

  invalidatePreview(id) {
    id = Number(id);
    this.previewLoads.delete(id);
    for (let [itemID, retained] of this.previewImages) {
      if (itemID === id || retained.attachmentID === id) this.forgetPreview(itemID);
    }
  }

  async select(id, event) {
    let ids = this.items.map(item => item.id);
    let selected = LibraryGridModel.selection(ids, this.view.getSelectedItems(true), id, this.anchor,
      event.metaKey || event.ctrlKey, event.shiftKey);
    if (!event.shiftKey) this.anchor = id;
    this.focusID = id;
    if (selected.length) await this.view.selectItems(selected, true, true);
    else this.view.selection.clearSelection();
    if (this.dead) return;
    this.syncSelection();
    this.cards.get(id)?.focus({ preventScroll: true });
  }

  syncSelection() {
    if (this.dead || !this.view) return;
    let selected = new Set(this.view.getSelectedItems(true));
    for (let [id, card] of this.cards) {
      let value = String(selected.has(id));
      if (card.getAttribute("aria-selected") !== value) card.setAttribute("aria-selected", value);
    }
  }

  startDrag(event, id) {
    this.bindView();
    let view = this.view;
    let index = view?.getRowIndexByID?.(id);
    // A missing native row is reported as false, which must not become row 0.
    if (this.dead || !this.enabled || Zotero.locked || !event.dataTransfer
      || !Number.isInteger(index) || index < 0 || typeof view.onDragStart !== "function") {
      event.preventDefault();
      return;
    }
    this.endDrag();
    this.dragSource = { view, row: this.collectionRows(view)[0] };
    try {
      let wasSelected = view.getSelectedItems(true).includes(id);
      // DataTransfer is writable only during this synchronous event. Zotero
      // selects an unselected source row and preserves an existing multiselection.
      // It also supplies the item IDs, file flavors and collection drag context
      // required by the tag selector and other native drop targets.
      let started = view.onDragStart(event, index);
      this.dragSource.row = Zotero.DragDrop.currentDragSource;
      if (started === false || event.defaultPrevented) {
        this.endDrag();
        return;
      }
      if (!wasSelected) this.anchor = id;
      this.focusID = id;
      this.syncSelection();
      let card = this.cards.get(id);
      if (card) {
        let rect = card.getBoundingClientRect();
        event.dataTransfer.setDragImage(card,
          Math.max(0, Math.min(rect.width, event.clientX - rect.left)),
          Math.max(0, Math.min(rect.height, event.clientY - rect.top)));
      }
      event.stopPropagation();
    }
    catch (error) {
      event.preventDefault();
      this.endDrag();
      Zotero.logError(error);
    }
  }

  endDrag() {
    let source = this.dragSource;
    if (!source) return;
    this.dragSource = null;
    try { source.view.onDragEnd(); }
    catch (error) { Zotero.logError(error); }
    finally {
      if (Zotero.DragDrop.currentDragSource === source.row) Zotero.DragDrop.currentDragSource = null;
    }
  }

  fileDropTarget(event) {
    this.bindView();
    let view = this.view;
    let transfer = event.dataTransfer;
    // Internal Zotero drags may also carry files. Let their existing targets
    // handle them instead of importing another copy of an attachment.
    if (this.dead || !this.enabled || Zotero.locked || !transfer
      || !transfer.types.includes("application/x-moz-file")
      || Array.from(transfer.types).some(type => type.startsWith("zotero/"))
      || typeof view?.onDragOver !== "function" || typeof view.onDrop !== "function"
      || typeof view.canDropCheck !== "function" || !this.collectionRows(view).length) return null;
    let card = event.target.closest?.(".ziv-card") || null;
    let row = -1;
    if (card) {
      let id = Number(card.getAttribute("data-item-id"));
      row = view.getRowIndexByID?.(id);
      if (this.cards.get(id) !== card || !Number.isInteger(row) || row < 0) return null;
    }
    return { view, row, card, element: card || this.viewport };
  }

  onFileDragOver(event) {
    if (this.dead || !this.enabled) return;
    event.preventDefault();
    event.stopPropagation();
    try {
      let target = this.fileDropTarget(event);
      if (this.fileDrop?.view !== target?.view || this.fileDrop?.element !== target?.element) this.clearFileDrop();
      if (!target) {
        if (event.dataTransfer) event.dataTransfer.dropEffect = "none";
        return;
      }
      this.fileDrop = target;
      let rect = target.element.getBoundingClientRect();
      // Native rows use the event target's vertical position to distinguish
      // attachment drops from drops between rows. The whole icon is one target,
      // including its image and caption; gaps use the native blank-space row.
      target.view.onDragOver({
        target: target.element, currentTarget: target.element,
        clientY: rect.top + rect.height / 2,
        dataTransfer: event.dataTransfer,
        metaKey: event.metaKey, altKey: event.altKey,
        ctrlKey: event.ctrlKey, shiftKey: event.shiftKey,
        preventDefault: () => event.preventDefault(),
        stopPropagation: () => event.stopPropagation()
      }, target.row);
      // Zotero returns false for both accepted and rejected dragovers.
      if (event.dataTransfer.dropEffect === "none") this.clearFileDrop();
      else target.element.setAttribute("data-file-drop", "true");
    }
    catch (error) {
      this.clearFileDrop();
      if (event.dataTransfer) event.dataTransfer.dropEffect = "none";
      Zotero.logError(error);
    }
  }

  async onFileDrop(event) {
    if (this.dead || !this.enabled) return;
    event.preventDefault();
    event.stopPropagation();
    try {
      let target = this.fileDropTarget(event);
      let orient = target?.card ? 0 : -1;
      // Resolve and validate again: collections and native row indices may have
      // changed during the drag. onDrop itself assumes validation already ran.
      if (!target || !target.view.canDropCheck(target.row, orient, event.dataTransfer)) {
        if (event.dataTransfer) event.dataTransfer.dropEffect = "none";
        this.clearFileDrop();
        return;
      }
      let context = this.contextKey(target.view);
      Zotero.DragDrop.currentOrientation = orient;
      // Start synchronously while Gecko still exposes the native file payload.
      // Zotero owns import/link/move, permissions, renaming and recognition.
      let pending = target.view.onDrop(event, target.row);
      this.clearFileDrop();
      await pending;
      if (!this.dead && this.enabled && this.view === target.view
        && this.window.ZoteroPane.itemsView === target.view
        && this.contextKey(target.view) === context) this.scheduleRefresh(true);
    }
    catch (error) {
      this.clearFileDrop();
      Zotero.logError(error);
    }
  }

  onFileDragLeave(event) {
    if (!event.relatedTarget || !this.root.contains(event.relatedTarget)) this.clearFileDrop();
  }

  clearFileDrop() {
    let target = this.fileDrop;
    if (!target) return;
    this.fileDrop = null;
    target.element.removeAttribute("data-file-drop");
    try { target.view.onDragLeave?.(); }
    catch (error) { Zotero.logError(error); }
    Zotero.DragDrop.currentDropEffect = null;
  }

  async open(item, event) {
    try { await this.window.ZoteroPane.viewItems([item], event); }
    catch (error) { Zotero.logError(error); }
  }

  forwardPreviewShortcut(event) {
    // Zotero7QuickLook owns its native-tree listener and open/close state.
    // Send it the same shortcut without moving focus or changing selection.
    let space = (event.code === "Space" || event.key === " ") && !event.ctrlKey && !event.metaKey;
    let commandY = event.key.toLowerCase() === "y" && event.metaKey && !event.ctrlKey && !event.altKey;
    if ((!space && !commandY && event.key !== "Escape") || !this.tree
      || !this.doc.getElementById("quicklook-menu-item")) return false;
    if (event.repeat && event.key !== "Escape") {
      event.preventDefault(); event.stopPropagation();
      return true;
    }
    let forwarded = new this.window.KeyboardEvent("keydown", {
      key: event.key, code: space ? "Space" : event.code, bubbles: true, cancelable: true,
      altKey: event.altKey, shiftKey: event.shiftKey, ctrlKey: event.ctrlKey,
      metaKey: event.metaKey, repeat: false
    });
    this.tree.dispatchEvent(forwarded);
    if (!forwarded.defaultPrevented) return false;
    event.preventDefault(); event.stopPropagation();
    return true;
  }

  forwardTagShortcut(event) {
    if (event.shiftKey || event.ctrlKey || event.metaKey || event.altKey || event.isComposing
      || !/^(?:Digit|Numpad)[0-9]$/.test(event.code)) return false;
    this.bindView();
    if (!this.view || typeof this.view.handleKeyDown !== "function") return false;
    // Use physical key codes, as Zotero does, including on non-US keyboards.
    // The native handler owns colored-tag positions, mixed selections, toggling,
    // and 0 (remove colored tags). Keep read-only libraries unchanged.
    let readOnly = this.collectionRows().some(row => row.editable === false)
      || this.view.getSelectedItems().some(item => item?.isEditable?.() === false);
    if (readOnly || this.view.handleKeyDown(event) === false) {
      event.preventDefault(); event.stopPropagation();
      return true;
    }
    return false;
  }

  forwardDeleteShortcut(event) {
    if (!["Backspace", "Delete"].includes(event.key) || event.defaultPrevented || event.isComposing
      || this.dead || !this.enabled || event.target?.isContentEditable
      || event.target?.closest?.("input, textarea, select, textbox")) return false;
    // Zotero's pane keypress handler accepts Backspace on macOS and forward
    // Delete on every platform. Grid cards are outside its native tree target.
    if (event.key === "Backspace" && !Zotero.isMac) return false;
    this.bindView();
    if (!this.view || typeof this.window.ZoteroPane?.deleteSelectedItems !== "function") return false;
    event.preventDefault(); event.stopPropagation();
    // A held key or an in-flight deletion must not act on the next selection.
    if (event.repeat || this.deleting || Zotero.locked || !this.view.getSelectedItems(true).length) return true;
    let force = !!(event.metaKey || (!Zotero.isMac && event.shiftKey));
    this.deleteSelection(force);
    return true;
  }

  async deleteSelection(force) {
    this.deleting = true;
    let view = this.view;
    let rows = [...this.collectionRows(view)];
    let context = this.contextKey(view);
    try {
      // Keep native permissions, confirmation dialogs, cancellation, collection
      // removal, Trash, and permanent deletion in Zotero's own command.
      await this.window.ZoteroPane.deleteSelectedItems(force);
      if (this.dead || !this.enabled || this.view !== view || this.window.ZoteroPane.itemsView !== view) return;
      let currentRows = this.collectionRows(view);
      if (this.contextKey(view) !== context || rows.length !== currentRows.length
        || rows.some((row, index) => row !== currentRows[index])) return;
      this.refresh();
      if (!this.items.some(item => item.id === this.focusID)) {
        let visible = new Set(this.items.map(item => item.id));
        this.focusID = view.getSelectedItems(true).find(id => visible.has(id));
        this.anchor = this.focusID;
      }
      // Retiring a focused card moves focus to the viewport. Resume keyboard
      // navigation at Zotero's surviving selection without stealing field focus.
      if (this.doc.activeElement === this.viewport) this.cards.get(this.focusID)?.focus({ preventScroll: true });
    }
    catch (error) { Zotero.logError(error); }
    finally { this.deleting = false; }
  }

  keydown(event) {
    if (this.forwardDeleteShortcut(event)) return;
    if (this.forwardPreviewShortcut(event)) return;
    if (this.forwardTagShortcut(event)) return;
    let ids = this.items.map(item => item.id);
    if (!ids.length) return;
    let index = ids.indexOf(this.focusID || this.view.getSelectedItems(true)[0]);
    let current = Math.max(0, index);
    let next = current;
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "a") {
      event.preventDefault(); event.stopPropagation();
      this.view.selectItems(ids, true, true); return;
    }
    switch (event.key) {
      case "ArrowRight": next = index < 0 ? 0 : next + 1; break;
      case "ArrowLeft": next--; break;
      case "ArrowDown": next = index < 0 ? 0 : next + this.layout.columns; break;
      case "ArrowUp": next -= this.layout.columns; break;
      case "Home": next = 0; break;
      case "End": next = ids.length - 1; break;
      case "Enter":
        this.open(this.items[current], event); break;
      case " ": this.select(ids[current], event); break;
      default: return;
    }
    event.preventDefault(); event.stopPropagation();
    if (["Enter", " "].includes(event.key)) return;
    next = Math.max(0, Math.min(ids.length - 1, next));
    let top = this.layout.padding + Math.floor(next / this.layout.columns) * this.layout.rowHeight;
    if (top < this.viewport.scrollTop) this.viewport.scrollTop = top;
    else if (top + this.layout.rowHeight > this.viewport.scrollTop + this.viewport.clientHeight)
      this.viewport.scrollTop = top + this.layout.rowHeight - this.viewport.clientHeight;
    this.render();
    this.select(ids[next], event);
  }

  destroy() {
    if (this.dead) return;
    this.endDrag();
    this.clearFileDrop();
    this.dead = true;
    this.persistSize();
    if (this.renderFrame !== null) this.window.cancelAnimationFrame(this.renderFrame);
    this.renderFrame = null;
    this.window.clearInterval(this.interval);
    this.window.clearTimeout(this.refreshTimer);
    this.resize?.disconnect();
    this.view?.onRefresh?.removeListener(this.onRefresh);
    this.view?.onSelect?.removeListener(this.onSelect);
    if (this.observerID) Zotero.Notifier.unregisterObserver(this.observerID);
    if (this.cacheLimitObserver) Zotero.Prefs.unregisterObserver(this.cacheLimitObserver);
    for (let dispose of this.disposers) dispose();
    this.engine.destroy();
    this.root?.remove(); this.style?.remove(); this.button?.remove();
    this.sortMenu?.remove(); this.pageSeparator?.remove(); this.pageMenu?.remove();
    if (this.tree) {
      this.tree.style.visibility = this.originalVisibility;
      if (this.originalAria === null) this.tree.removeAttribute("aria-hidden");
      else this.tree.setAttribute("aria-hidden", this.originalAria);
    }
    if (this.pane) this.pane.style.position = this.originalPosition;
    for (let card of [...this.cards.values(), ...this.detachedCards.values()]) card._motion?.cancel();
    this.cards.clear();
    this.detachedCards.clear();
    for (let id of this.previewImages.keys()) this.forgetPreview(id);
    this.previewLoads.clear();
  }
};
