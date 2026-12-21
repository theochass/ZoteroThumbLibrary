const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

// A minimal element: attributes, children and listeners are all a test needs.
function node(tag) {
  const attrs = new Map(), listeners = new Map();
  return { localName: tag, tagName: tag, children: [], style: {}, textContent: "", hidden: false, disabled: false, title: "",
    setAttribute(name, value) { attrs.set(name, String(value)); },
    getAttribute(name) { return attrs.has(name) ? attrs.get(name) : null; },
    append(...children) { this.children.push(...children); for (const child of children) child.parentNode = this; },
    replaceChildren(...children) { this.children = children; },
    get lastChild() { return this.children.at(-1); },
    addEventListener(type, listener) { listeners.set(type, listener); },
    removeEventListener(type) { listeners.delete(type); },
    fire(type, event) { return listeners.get(type)?.(event); }, has(type) { return listeners.has(type); },
    remove() { this.removed = true; }, openPopup(...args) { this.opened = args; },
    getClientRects() { return [{}]; }, querySelector() { return null; }, contains() { return false; } };
}

function fixture({ locale, prefs = {}, items = {} } = {}) {
  prefs = new Map(Object.entries(prefs));
  const engineOptions = [], limits = [], observers = [];
  const names = { "itemFields.title": "Title", "column-creator": "Creator", "itemFields.dateAdded": "Date Added",
    "itemFields.date": "Date", "zotero.items.itemType": "Item Type" };
  const Zotero = { locale,
    Prefs: { get: name => prefs.get(name), set: (name, value) => { prefs.set(name, value); },
      registerObserver(name, handler) { observers.push({ name, handler }); return observers.length; }, unregisterObserver() {} },
    Items: { get: id => items[id] }, ItemTypes: { getLocalizedString: id => ({ 2: "Book", 7: "Livre" })[id] },
    Intl: { strings: names }, getString: key => names[key], debug() {}, logError(error) { throw error; } };
  const scope = vm.createContext({ Zotero, Services: { prompt: {} },
    LibraryThumbnails: class {
      constructor(options) { engineOptions.push(options); this.statuses = new Map(); }
      status(id) { return this.statuses.get(id); }
      setDiskLimit(value) { limits.push(value); }
      peek() {} destroy() {} setVisibleItems() {}
    } });
  for (const file of ["model.js", "strings.js", "grid.js"]) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, "../" + file), "utf8"), scope);
  }
  const itemMenu = node("menupopup"), popupset = node("popupset");
  popupset.append(itemMenu);
  const doc = { createElementNS: (ns, tag) => node(tag), createXULElement: tag => node(tag),
    getElementById: id => id === "zotero-itemmenu" ? itemMenu : null };
  const controller = new scope.LibraryIconView({ document: doc, clearTimeout() {}, clearInterval() {} }, "file:///plugin/");
  controller.enabled = true;
  controller.root = node("section");
  return { controller, Zotero, prefs, engineOptions, limits, observers, itemMenu, popupset, doc, scope };
}

// Objects made inside the plugin's context compare by structure once copied into this one.
const plain = value => JSON.parse(JSON.stringify(value));

function card(controller, item) {
  const made = controller.createCard(item);
  made.isConnected = true;
  return made;
}

test("the plugin's own labels follow Zotero's language", () => {
  for (const [locale, expected] of [
    ["fr-FR", { hide: "Masquer les titres", show: "Afficher les titres", list: "Passer à la vue en liste",
      grid: "Passer à la vue en icônes", loading: "Chargement de l’aperçu…", untitled: "Sans titre", count: "1 document" }],
    ["en-US", { hide: "Hide titles", show: "Show titles", list: "Switch to list view", grid: "Switch to icon view",
      loading: "Loading preview…", untitled: "Untitled", count: "1 item" }],
    ["de-DE", { hide: "Hide titles", show: "Show titles", list: "Switch to list view", grid: "Switch to icon view",
      loading: "Loading preview…", untitled: "Untitled", count: "1 item" }]
  ]) {
    const { controller } = fixture({ locale });
    controller.captionButton = node("button");
    controller.applyCaptions();
    assert.equal(controller.captionButton.title, expected.hide, locale);
    assert.equal(controller.captionButton.getAttribute("aria-label"), expected.hide);
    controller.captions = false;
    controller.applyCaptions();
    assert.equal(controller.captionButton.title, expected.show);
    controller.tree = node("div"); controller.button = node("button"); controller.originalAria = null;
    controller.tree.removeAttribute = () => {};
    controller.applyMode();
    assert.equal(controller.button.title, expected.list);
    controller.enabled = false;
    controller.applyMode();
    assert.equal(controller.button.title, expected.grid);
    const untitled = card(controller, { id: 1 });
    assert.equal(untitled._title.textContent, expected.untitled);
    assert.equal(untitled._placeholder.lastChild.textContent, expected.loading);
    assert.equal(controller.t("count", 1), expected.count);
  }
});

test("a card without a preview names the file and the reason, in the placeholder and in the tooltip", async () => {
  const { controller } = fixture({ locale: "fr-FR" });
  const fields = { title: "Contrat", firstCreator: "Tanaka", date: "2020" };
  const item = { id: 7, itemTypeID: 7, getField: name => fields[name] || "" };
  const made = card(controller, item);
  assert.equal(made.title, "Contrat\nTanaka · 2020");
  const expect = (status, kind, reason) => {
    controller.describeMissing(made, item, status);
    assert.equal(made._placeholderKind.textContent, kind, JSON.stringify(status));
    assert.equal(made._placeholder.lastChild.textContent, reason);
    assert.equal(made.title, `Contrat\nTanaka · 2020\n${[kind, reason].filter(Boolean).join(" · ")}`);
  };
  expect({ reason: "encrypted", attachmentID: 8, mime: "application/pdf", filename: "c.pdf" }, "PDF", "Protégé par mot de passe");
  expect({ reason: "damaged", attachmentID: 8, mime: "application/pdf" }, "PDF", "Fichier endommagé");
  expect({ reason: "missing", attachmentID: 8, mime: "application/pdf" }, "PDF", "Fichier absent de cet ordinateur");
  expect({ reason: "tooLarge", attachmentID: 8, mime: "application/pdf" }, "PDF", "Fichier trop volumineux");
  expect({ reason: "noCover", attachmentID: 8, mime: "application/epub+zip" }, "EPUB", "Sans image de couverture");
  expect({ reason: "unsupported", attachmentID: 8, mime: "text/html", snapshot: true }, "Capture web", "Page web non rendue");
  expect({ reason: "unsupported", attachmentID: 8, mime: "application/msword", filename: "a.doc" },
    "Document bureautique", "Type de fichier sans aperçu");
  expect({ reason: "unsupported", attachmentID: 8, mime: "text/csv", filename: "d.csv" }, "Fichier CSV", "Type de fichier sans aperçu");
  expect({ reason: "noAttachment" }, "Livre", "Aucun fichier joint");
  expect(undefined, "", "Aucun aperçu local");
  // The labels reach the card through loadThumbnail, and a preview that arrives later clears them.
  controller.engine.statuses.set(7, { reason: "encrypted", attachmentID: 8, mime: "application/pdf" });
  controller.engine.get = async () => null;
  controller.loadThumbnail(made, item);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(made.title, "Contrat\nTanaka · 2020\nPDF · Protégé par mot de passe");
  assert.equal(made._preview.children[0], made._placeholder);
  controller.engine.statuses.set(7, { reason: null, attachmentID: 8, mime: "application/pdf", page: 1 });
  controller.engine.get = async () => ({ src: "file:///cache/a.png", width: 3, height: 4 });
  controller.prepareThumbnail = async () => node("img");
  made._previewReady = false;
  controller.loadThumbnail(made, item);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(made.title, "Contrat\nTanaka · 2020");
  const english = fixture({ locale: "en-GB" }).controller;
  const other = card(english, item);
  english.describeMissing(other, item, { reason: "encrypted", attachmentID: 8, mime: "application/pdf" });
  assert.equal(other.title, "Contrat\nTanaka · 2020\nPDF · Password-protected");
});

test("a note card shows the note's text and an empty note says so", () => {
  const { controller } = fixture({ locale: "en-US" });
  let html = "<div><h1>Reading notes</h1><p>Rivers &amp; names</p></div>";
  const note = { id: 3, isNote: () => true, getNote: () => html, getDisplayTitle: () => "Reading notes" };
  const made = card(controller, note);
  assert.equal(made._placeholder.getAttribute("data-kind"), "note");
  assert.equal(made._placeholderNote.textContent, "Reading notes\nRivers & names");
  assert.equal(made._placeholder.getAttribute("data-empty"), "false");
  controller.describeMissing(made, note, { reason: "notFile" });
  assert.equal(made.title, "Reading notes\nNote");
  assert.equal(made._placeholderKind.textContent, "");
  html = "<div><p>Edited</p></div>";
  controller.updateCard(made, note);
  assert.equal(made._placeholderNote.textContent, "Edited", "an edited note refreshes in place");
  html = "";
  controller.updateCard(made, note);
  assert.equal(made._placeholderNote.textContent, "Empty note");
  assert.equal(made._placeholder.getAttribute("data-empty"), "true", "which the stylesheet shows as a remark, not as note text");
  const failing = card(controller, { id: 4, isNote: () => true, getNote: () => { throw new Error("not loaded"); } });
  assert.equal(failing._placeholderNote.textContent, "Empty note");
  const file = card(controller, { id: 5, getField: () => "A book" });
  assert.equal(file._placeholder.getAttribute("data-kind"), "file");
  assert.equal(file._placeholderNote.textContent, "");
});

test("the cache limit comes from the preference, within bounds, and follows it while Zotero runs", () => {
  assert.equal(fixture().engineOptions[0].maxDiskEntries, 2000, "the default without a stored preference");
  assert.equal(fixture({ prefs: { "libraryIconView.cacheLimit": 750 } }).engineOptions[0].maxDiskEntries, 750);
  assert.equal(fixture({ prefs: { "libraryIconView.cacheLimit": 5 } }).engineOptions[0].maxDiskEntries, 100);
  assert.equal(fixture({ prefs: { "libraryIconView.cacheLimit": 1e9 } }).engineOptions[0].maxDiskEntries, 20000);
  assert.equal(fixture({ prefs: { "libraryIconView.cacheLimit": -1 } }).engineOptions[0].maxDiskEntries, 2000);
  const { controller, prefs, limits } = fixture({ prefs: { "libraryIconView.cacheLimit": 750 } });
  prefs.set("libraryIconView.cacheLimit", 300);
  controller.applyCacheLimit();
  prefs.set("libraryIconView.cacheLimit", 1);
  controller.applyCacheLimit();
  assert.deepEqual(limits, [300, 100]);
  assert.equal(controller.cacheLimit, 100);
});

test("the chosen page of each PDF is stored by library and key and handed to the preview engine", () => {
  const items = { 8: { id: 8, libraryID: 1, key: "ABCD2345" }, 9: { id: 9, libraryID: 2, key: "ABCD2345" }, 10: { id: 10 } };
  const { controller, prefs, engineOptions } = fixture({ items, prefs: { "libraryIconView.previewPages": '{"1/ABCD2345":4}' } });
  const pageOf = engineOptions[0].pageOf;
  assert.equal(pageOf(items[8]), 4);
  assert.equal(pageOf(items[9]), undefined, "the same key in another library is another file");
  assert.equal(pageOf(items[10]), undefined);
  const refreshes = [];
  controller.refresh = force => refreshes.push(force);
  assert.equal(controller.setPreviewPage(9, 3, 10), true);
  assert.equal(prefs.get("libraryIconView.previewPages"), '{"1/ABCD2345":4,"2/ABCD2345":3}');
  assert.equal(pageOf(items[9]), 3);
  assert.deepEqual(refreshes, [true], "every card of that file asks for its preview again");
  assert.equal(controller.setPreviewPage(9, 3, 10), false, "the same page changes nothing");
  assert.equal(controller.setPreviewPage(9, 99, 10), true);
  assert.equal(pageOf(items[9]), 10, "a known page count caps the page");
  assert.equal(controller.setPreviewPage(8, 1), true);
  assert.equal(prefs.get("libraryIconView.previewPages"), '{"2/ABCD2345":10}', "the first page is not stored");
  assert.equal(controller.setPreviewPage(10, 2), false, "an item without a key is ignored");
  assert.equal(refreshes.length, 3);
  // A page past the end of a file whose length was unknown: the engine drew the last page.
  controller.setPreviewPage(8, 50);
  controller.syncPage({ reason: null, mime: "application/pdf", attachmentID: 8, page: 12, pages: 12 });
  assert.equal(pageOf(items[8]), 12);
  controller.syncPage({ reason: null, mime: "application/pdf", attachmentID: 8, page: 12, pages: 12 });
  controller.syncPage({ reason: "encrypted", mime: "application/pdf", attachmentID: 9, page: 1 });
  controller.syncPage({ reason: null, mime: "image/png", attachmentID: 9, page: 1 });
  controller.syncPage(undefined);
  assert.equal(prefs.get("libraryIconView.previewPages"), '{"2/ABCD2345":10,"1/ABCD2345":12}');
});

test("the item menu offers the preview page for one selected PDF card only", () => {
  const items = { 8: { id: 8, libraryID: 1, key: "ABCD2345" } };
  const { controller, itemMenu, prefs } = fixture({ locale: "fr-FR", items });
  controller.listen = (el, type, listener) => el.addEventListener(type, listener);
  controller.buildMenus();
  assert.deepEqual(itemMenu.children.map(child => child.localName), ["menuseparator", "menu"],
    "appended after Zotero's own entries, which it addresses by position");
  assert.equal(controller.pageMenu.getAttribute("label"), "Page d’aperçu");
  let selected = [7];
  controller.view = { getSelectedItems: () => selected };
  const show = status => {
    controller.engine.statuses.set(7, status);
    itemMenu.fire("popupshowing", { target: itemMenu });
    return controller.pageMenu.hidden ? null : controller.pagePopup.children.map(entry => entry.localName === "menuseparator" ? "---"
      : entry.getAttribute("label") + (entry.getAttribute("disabled") === "true" ? " [off]" : ""));
  };
  const pdf = { reason: null, mime: "application/pdf", attachmentID: 8 };
  assert.deepEqual(show({ ...pdf, page: 1 }), ["Page 1 [off]", "---", "Page suivante", "Page précédente [off]",
    "Choisir la page…", "---", "Revenir à la première page [off]"]);
  assert.equal(controller.pageSeparator.hidden, false);
  assert.deepEqual(show({ ...pdf, page: 3, pages: 5 }), ["Page 3 sur 5 [off]", "---", "Page suivante", "Page précédente",
    "Choisir la page…", "---", "Revenir à la première page"]);
  assert.deepEqual(show({ ...pdf, page: 5, pages: 5 }).slice(2, 4), ["Page suivante [off]", "Page précédente"]);
  assert.deepEqual(show({ ...pdf, page: 1, pages: 1 }).filter(label => !label.endsWith("[off]")), ["---", "---"],
    "a one-page file has nothing to choose");
  itemMenu.fire("popupshowing", { target: controller.pagePopup });
  assert.equal(controller.pageMenu.hidden, false, "opening a submenu does not rebuild the entry");
  for (const status of [undefined, { ...pdf, reason: "encrypted" }, { reason: null, mime: "image/png", attachmentID: 8, page: 1 },
    { reason: null, mime: "application/epub+zip", attachmentID: 8, page: 1 }, { reason: "notFile" }]) {
    assert.equal(show(status), null, JSON.stringify(status));
    assert.equal(controller.pageSeparator.hidden, true);
  }
  selected = [7, 9];
  assert.equal(show({ ...pdf, page: 1 }), null, "several selected cards");
  selected = [7];
  controller.enabled = false;
  assert.equal(show({ ...pdf, page: 1 }), null, "the list view is showing");
  controller.enabled = true;
  // Commands.
  const refreshes = [];
  controller.refresh = force => refreshes.push(force);
  const command = action => {
    const entry = controller.pagePopup.children.find(child => child.getAttribute?.("data-ziv-page") === action);
    controller.pagePopup.fire("command", { target: entry });
    return prefs.get("libraryIconView.previewPages");
  };
  show({ ...pdf, page: 2, pages: 5 });
  assert.equal(command("next"), '{"1/ABCD2345":3}');
  show({ ...pdf, page: 3, pages: 5 });
  assert.equal(command("previous"), '{"1/ABCD2345":2}');
  const asked = [];
  let answer = 5;
  controller.promptPage = (page, pages) => { asked.push([page, pages]); return answer; };
  show({ ...pdf, page: 2, pages: 5 });
  assert.equal(command("choose"), '{"1/ABCD2345":5}');
  answer = null;
  show({ ...pdf, page: 5, pages: 5 });
  assert.equal(command("choose"), '{"1/ABCD2345":5}', "a cancelled prompt changes nothing");
  assert.deepEqual(asked, [[2, 5], [5, 5]]);
  assert.equal(command("first"), "{}");
  assert.equal(refreshes.length, 4);
  controller.destroy();
  assert.ok(controller.pageMenu.removed && controller.pageSeparator.removed && controller.sortMenu.removed,
    "shutdown leaves nothing in Zotero's menus");
});

test("the page prompt accepts a page number and nothing else", () => {
  const { controller, scope } = fixture({ locale: "en-US" });
  const seen = [];
  let typed = " 7 ", accepted = true;
  scope.Services.prompt.prompt = (window, title, text, input) => { seen.push([title, text, input.value]); input.value = typed; return accepted; };
  assert.equal(controller.promptPage(2, 12), 7);
  assert.equal(controller.promptPage(2, null), 7);
  assert.deepEqual(seen, [["Preview page", "Page of the PDF to show as its preview (1 to 12):", "2"],
    ["Preview page", "Page of the PDF to show as its preview:", "2"]]);
  for (typed of ["abc", "", "0", "-3", "2.5"]) assert.equal(controller.promptPage(2, 12), null, typed);
  typed = "4"; accepted = false;
  assert.equal(controller.promptPage(2, 12), null, "cancelled");
});

// Zotero's item list, reduced to its sort state: column definitions, stored column
// settings, the table's own copies of the columns, and the toggle a header click calls.
function sortView({ field = "title", direction = 1, prefs } = {}) {
  const defs = [
    { dataKey: "title", label: "itemFields.title" }, { dataKey: "firstCreator", label: "column-creator" },
    { dataKey: "date", label: "itemFields.date", hidden: true, sortReverse: true },
    { dataKey: "dateAdded", label: "itemFields.dateAdded", hidden: true, sortReverse: true },
    { dataKey: "plugin", label: "My Column" }, { dataKey: "feedOnly", label: "Feed", hidden: true, disabled: true }
  ];
  const view = { isSortable: true, stored: 0, toggles: [], sorts: [], prefs,
    columns: defs.map(def => ({ ...def })), table: defs.map(def => ({ ...def })),
    _getColumns() { return this.columns; },
    getSortField() { return this.sorted.dataKey; },
    getSortDirection() { return this.columns.find(column => column.dataKey === this.sorted.dataKey).sortDirection || 1; },
    _getColumnPrefs() { return this.prefs || {}; },
    _storeColumnPrefs(value) {
      this.prefs = value; this.stored++;
      // As in Zotero: columns are rebuilt from the definitions and the stored settings.
      this.columns = defs.map(def => ({ ...def, ...(value[def.dataKey] || {}) }));
      this.sorted = this.columns.find(column => column.sortDirection) || this.sorted;
    } };
  view.tree = { _columns: { getAsArray: () => view.table, async toggleSort(index) {
    view.toggles.push(index);
    let sorted;
    view.table.forEach((column, i) => {
      if (i !== index) delete column.sortDirection;
      else { sorted = column; column.sortDirection = column.sortDirection ? -column.sortDirection : column.sortReverse ? -1 : 1; }
    });
    const settings = view._getColumnPrefs(), column = view.columns[index];
    if (view.sorted.dataKey !== column.dataKey) {
      delete view.sorted.sortDirection;
      if (settings[view.sorted.dataKey]) delete settings[view.sorted.dataKey].sortDirection;
    }
    view.sorted = column;
    column.sortDirection = sorted.sortDirection;
    if (settings[column.dataKey]) settings[column.dataKey].sortDirection = sorted.sortDirection;
    view.sorts.push([view.getSortField(), view.getSortDirection()]);
    view._storeColumnPrefs(settings);
  } } };
  view.sorted = view.columns.find(column => column.dataKey === field);
  view.sorted.sortDirection = direction;
  view.table.find(column => column.dataKey === field).sortDirection = direction;
  return view;
}

function sortFixture(options, locale = "en-US") {
  const made = fixture({ locale });
  const { controller } = made;
  controller.listen = (el, type, listener) => el.addEventListener(type, listener);
  controller.buildMenus();
  controller.sortButton = node("button"); controller.sortLabel = node("span"); controller.sortArrow = node("span");
  controller.view = sortView(options);
  controller.refreshes = 0;
  controller.refresh = () => { controller.refreshes++; controller.updateSort(); };
  return { ...made, view: controller.view };
}

test("the sort button shows the list's sort field and direction, in Zotero's own column names", () => {
  const { controller, view } = sortFixture();
  controller.updateSort();
  assert.equal(controller.sortButton.hidden, false);
  assert.equal(controller.sortLabel.textContent, "Title");
  assert.equal(controller.sortButton.title, "Sorted by Title, ascending");
  assert.equal(controller.sortButton.getAttribute("aria-label"), "Sorted by Title, ascending");
  const arrow = () => controller.sortArrow.children[0].children[0].getAttribute("d");
  const up = arrow();
  // A sort made in the list is picked up on the next refresh or poll.
  delete view.sorted.sortDirection;
  view.sorted = view.columns.find(column => column.dataKey === "dateAdded");
  view.sorted.sortDirection = -1;
  controller.updateSort();
  assert.equal(controller.sortLabel.textContent, "Date Added");
  assert.equal(controller.sortButton.title, "Sorted by Date Added, descending");
  assert.notEqual(arrow(), up, "the arrow points the other way");
  view.sorted = view.columns.find(column => column.dataKey === "plugin");
  controller.updateSort();
  assert.equal(controller.sortLabel.textContent, "My Column", "a plug-in column keeps its plain label");
  const french = sortFixture({ field: "title", direction: -1 }, "fr-FR").controller;
  french.updateSort();
  assert.equal(french.sortButton.title, "Tri par Title, décroissant");
  const none = sortFixture().controller;
  none.view = { getSortedItems: () => [] };
  none.updateSort();
  assert.equal(none.sortButton.hidden, true, "a view without Zotero's sort functions hides the control");
});

test("the sort menu lists the fields and directions and marks the current ones", () => {
  const { controller } = sortFixture({ field: "dateAdded", direction: -1 }, "fr-FR");
  controller.openSortMenu();
  const entries = controller.sortMenu.children.map(entry => entry.localName === "menuseparator" ? "---"
    : (entry.getAttribute("checked") === "true" ? "● " : "  ") + entry.getAttribute("label"));
  assert.deepEqual(entries, ["  Title", "  Creator", "  My Column", "  Date", "● Date Added", "---", "  Croissant", "● Décroissant"]);
  assert.ok(controller.sortMenu.children.every(entry => entry.localName === "menuseparator" || entry.getAttribute("type") === "radio"));
  assert.equal(controller.sortMenu.opened[0], controller.sortButton, "the menu opens under the button");
});

test("choosing a field or a direction sorts Zotero's own list and stores the choice with its column settings", async () => {
  const { controller, view } = sortFixture();
  const choose = async (attribute, value) => {
    controller.openSortMenu();
    const entry = controller.sortMenu.children.find(child => child.getAttribute?.(attribute) === String(value));
    controller.sortMenu.fire("command", { target: entry });
    for (let i = 0; i < 5; i++) await new Promise(resolve => setImmediate(resolve));
  };
  // A new profile has no stored column settings; Zotero would then forget the direction.
  await choose("data-ziv-field", "dateAdded");
  assert.deepEqual(view.sorts.at(-1), ["dateAdded", -1], "a date starts with the newest first, as in the list");
  assert.deepEqual(view.toggles, [3], "one sort, through the list's own toggle");
  assert.deepEqual(plain(view.prefs), { title: {}, dateAdded: { sortDirection: -1 } });
  assert.equal(view.getSortField(), "dateAdded");
  assert.equal(view.getSortDirection(), -1, "the direction survives Zotero rebuilding its columns");
  assert.equal(controller.sortButton.title, "Sorted by Date Added, descending");
  assert.equal(controller.refreshes, 1, "the grid then reads the list's new order");
  await choose("data-ziv-direction", 1);
  assert.deepEqual(view.sorts.at(-1), ["dateAdded", 1]);
  assert.equal(view.prefs.dateAdded.sortDirection, 1);
  await choose("data-ziv-field", "firstCreator");
  assert.deepEqual(view.sorts.at(-1), ["firstCreator", 1]);
  assert.deepEqual(plain(view.prefs), { title: {}, dateAdded: {}, firstCreator: { sortDirection: 1 } });
  await choose("data-ziv-direction", -1);
  assert.deepEqual(view.sorts.at(-1), ["firstCreator", -1]);
  const sorts = view.sorts.length;
  await choose("data-ziv-direction", -1);
  await choose("data-ziv-field", "firstCreator");
  assert.equal(view.sorts.length, sorts, "choosing the current field or direction sorts nothing");
  assert.equal(await controller.setSort("feedOnly", 1), false, "a column disabled in this view is refused");
  assert.equal(await controller.setSort("nothing", 1), false);
  assert.equal(view.sorts.length, sorts);
  // Existing settings are kept as they are.
  const stored = sortFixture({ prefs: { title: { width: 300, sortDirection: 1 }, firstCreator: { width: 120 } } });
  assert.equal(await stored.controller.setSort("firstCreator", -1), true);
  assert.deepEqual(plain(stored.view.prefs), { title: { width: 300 }, firstCreator: { width: 120, sortDirection: -1 } });
  assert.equal(stored.view.stored, 1, "only the sort itself stored settings");
});

test("a view with a fixed order disables the sort control", async () => {
  const { controller, view } = sortFixture({}, "fr-FR");
  view.isSortable = false;
  controller.updateSort();
  assert.equal(controller.sortButton.disabled, true);
  assert.equal(controller.sortButton.title, "Cette vue a un ordre fixe");
  controller.openSortMenu();
  assert.equal(controller.sortMenu.opened, undefined);
  assert.equal(await controller.setSort("dateAdded", -1), false);
  assert.deepEqual(view.toggles, []);
  view.isSortable = true;
  controller.updateSort();
  assert.equal(controller.sortButton.disabled, false);
});
