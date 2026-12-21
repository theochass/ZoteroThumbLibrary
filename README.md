# ZoteroThumbLibrary

**English** · [Français](README.fr.md)

A macOS Zotero plugin that replaces the library table with a scrollable grid of PDF page thumbnails, EPUB covers, and local image previews. Use the compact view button in the library toolbar to switch between the grid and list.

> **Modified version.** This repository is a fork of [gchapron/ZoteroThumbLibrary](https://github.com/gchapron/ZoteroThumbLibrary), based on its version 0.1.10. Version 0.2.0, dated 18 December 2026, adds a titles toggle, pinch and scroll zoom, sharper previews, and a lighter grid style. Version 0.3.0, dated 21 December 2026, adds a French interface, a sort control, a choice of the PDF page used as a preview, labelled cards for items without a preview, and a configurable cache limit. The modifications are listed under [Changes in this fork](#changes-in-this-fork). The original work and this version are both licensed under AGPL-3.0-or-later.

![The grid with titles: the sort control in the toolbar, previews above their captions, one item selected with a ring and a highlighted title, a note showing its text, and labelled cards for a protected PDF, an Office file and a web snapshot](docs/images/grid-titles.png)

![The grid with titles hidden: bare previews in square cells, items without a preview showing their title, and a note showing its text](docs/images/grid-minimal.png)

Both captures use synthetic files and notes in a disposable Zotero profile, with Zotero in English.

## Install

Built for **Zotero 9.0.x and 10.0.x**. Version 0.1.10 was tested inside **Zotero 10.0.4 on macOS**, using an isolated profile and synthetic files. Version 0.2.0's titles toggle, gesture zoom, and 800-pixel previews were checked the same way inside **Zotero 10.0.11**; zoom was driven with synthetic wheel events, not a physical trackpad. Version 0.3.0's additions were checked there too, with Zotero in French and in English. Earlier releases were tested inside Zotero 9.0.6; the Zotero 9 collection interface remains supported by a compatibility adapter and portable tests.

1. Get the **ZoteroThumbLibrary `.xpi`** for this version. If this repository's Releases page offers one, download that asset. Otherwise build it, which needs only Python 3: download or clone the source and run `python3 scripts/build.py`; the installer is written to `dist/ZoteroThumbLibrary-0.3.0.xpi`. The source-code ZIP and TAR archives themselves cannot be installed as plugins.
2. In Zotero, choose **Tools → Plugins**.
3. Open the gear menu, choose **Install Plugin From File…**, and select the XPI.
4. Restart Zotero if prompted.

The [upstream releases](https://github.com/gchapron/ZoteroThumbLibrary/releases) contain the original plugin without the changes of this fork. Both use the same plugin ID, so installing one replaces the other and keeps your settings. The plugin can be disabled or removed from Zotero's Plugins window. To update, install a newer XPI the same way.

## Use

- Each parent item uses its best attachment; standalone attachments have their own cards.
- Collections, saved searches, tags, and quick search use Zotero's existing filtered item view and sort order. Zotero 10 can select several collections or libraries at once; the grid follows the full selection.
- Click to select a card and view its metadata. Double-click or press Enter to open it normally.
- Use ⌘-click or Shift-click for multiple selection, arrow keys to move, and ⌘A to select the displayed items.
- Press the Mac **Delete (⌫)** key above Return to apply Zotero's normal delete action to the selected entries. In the library this moves them to Trash; in a collection it removes them from that collection, including all selected collections in Zotero 10. **⌘Delete** moves collection items to Trash. In Trash, Zotero's permanent-deletion confirmation applies. Native permissions and confirmation dialogs are preserved. Holding the key does not delete successive entries.
- Press **Space** to open or close the selected file in **Zotero7QuickLook**, when a version of that plugin compatible with your Zotero version is installed. Its Escape, ⌘Y, Shift-Space, and Option-Space shortcuts also work from the grid. Previewing preserves the selection and grid focus.
- Drag a card onto a tag in Zotero's bottom-left tag panel to assign that tag. Dragging an already-selected card includes all selected items; dragging an unselected card selects that item first. On macOS, hold **⌘** while dropping to remove the tag.
- Drag files from Finder into empty space in icon view to import them into the current library or selected collections. Drop onto a parent-item card to attach the files to that item. As in list view, a normal drop copies files into Zotero; **⌘-drop** moves them and **⌘⌥-drop** links to the originals. Zotero's usual permissions, file renaming, and automatic metadata retrieval apply.
- Press **1–9** to toggle the corresponding colored tag on the selected items, or **0** to remove their colored tags. Assign colors and shortcut positions in Zotero's tag panel first. Number-pad keys work too. The native Zotero handler determines how mixed selections toggle; Zotero 10 disables these shortcuts when multiple libraries are selected. Read-only libraries cannot be changed. Tag and Delete actions use Zotero 10's native Undo behavior.
- Right-click for Zotero's normal item actions.
- Choose the order with the **sort control** in the grid's toolbar. It shows the field and direction of Zotero's own item list, and its menu changes that same sort: the list's visible columns, then Title, Creator, Date, Date Added, Date Modified and Item Type when their column is hidden, and Ascending or Descending. A sort made in the list shows up in the grid, and the reverse. Views with a fixed order, such as Recently Read, disable the control.
- To show **another page of a PDF** as its preview, right-click its card and use **Preview Page** at the end of the menu: Next Page, Previous Page, Choose Page…, or Back to First Page. The entry appears when one card is selected and its preview is a PDF page. The card keeps its current image until the new page is ready.
- Resize cards with the slider in the grid's toolbar, by **pinching on a trackpad**, or by scrolling with **⌘** or **Ctrl** held. Gesture zoom keeps the row under the pointer in place; the slider keeps the same item at the top of the viewport. Cell widths range from 80 to 400 pixels, and column changes animate.
- Use the **titles button** next to the slider to hide titles and metadata. The grid then shows bare previews in tighter square cells, without the hint bar; each card's tooltip still gives its title, creator, and year, and an item without a preview shows its title in place of the image.
- The view choice, card size, titles setting, and chosen PDF pages are remembered.
- The plugin's own labels, tooltips, and menus are in **French** when Zotero runs in French, and in English otherwise.

Switch to list view for a secondary sort, choosing columns, expanding multiple attachments, and other table-specific operations. Expanded children are grouped into their parent's card. Disabling the plugin removes its controls and renderer and restores the original list.

## Previews and limits

Previews are rendered up to **800 pixels** on their longest side, so the largest cells stay sharp on a 2× display. A smaller image keeps its own pixel dimensions and is never enlarged beyond them. PDFs, EPUBs, and images must be available locally. Missing attachments are not downloaded automatically.

A card without a preview says what the item is and why it has none, on the card and in its tooltip:

- a **note** shows the beginning of its text, or “Empty note”;
- an item **without an attached file** shows its item type, and one whose only attachment is a web link is treated the same way;
- a **web snapshot** is labelled “Web page not rendered”: saved pages are deliberately not drawn, see below;
- an **Office document** or any other file type is named, by its extension when it has one, with “File type not previewed”;
- a PDF, EPUB, or image is labelled “File not on this computer”, “Empty file”, “File too large” (over **256 MiB**), “Password-protected”, “Damaged file”, or “No cover image”;
- anything else that fails shows “Preview unavailable”.

With titles hidden, such a card shows its title, and its kind too once the cell is at least 150 pixels; the reason stays in the tooltip.

Web snapshots are not rendered. Drawing one would mean loading a saved page inside Zotero, and this version does not include a way to do that with the page's scripts and network access verifiably switched off, so it does not try.

The page chosen with **Preview Page** is stored per attachment, by library and item key, in the local preference `extensions.zotero.libraryIconView.previewPages`. It is not synced and does not change the file, its annotations, or the page Zotero opens. A page number beyond the end of the file shows its last page. The first time the menu opens in a session it may show “Page 2” without the page count, which is known once the PDF has been rendered in that session.

PDF previews use Zotero's bundled PDF.js on every platform, including macOS. Generation stays inside Zotero and does not launch Quick Look processes, eliminating the repeated process activity associated with Dock flickering. No extra software is needed. Version 0.1.9 uses **three independent renderers and PDF.js workers**, reusing each worker between files while releasing document resources after rendering. On supported Zotero builds, PDFs above 512 KiB are read in requested byte ranges instead of copying the entire file just to render page one; PDF.js background fetching is disabled. Smaller PDFs use one local read, avoiding range-request overhead. Some large files can still require most of their contents. The hidden-renderer scheduler avoids the former one-second delay per page. Quick Look is invoked only when you request it through your separate preview plugin.

EPUB covers come directly from the book's declared cover image, including EPUB 3 cover-image metadata, EPUB 2 cover metadata, and cover pages that wrap a raster image in HTML or SVG. They retain the cover's natural proportions without an extra white page around the artwork. Only local archive resources are read; book HTML is not opened or executed.

The plugin does not modify attachment files or annotations. It renders only cards near the visible area, reprioritizes pending work for the current viewport ahead of offscreen preloading, and discards obsolete queued requests when scrolling. A render already in progress finishes and is cached, even if its card has scrolled away. Scroll events are coalesced into animation frames. Returning farther back reattaches the **same loaded image elements**, while source validation runs in the background. Four concurrent cache lookups run independently of new PDF rendering, so slow PDFs cannot hold up saved previews. Requests for the same attachment share one job, including requests from different parent cards. Reduced-motion preferences are respected. Both thumbnail toolbars use a compact 32-pixel row.

Generated previews are retained in a persistent local PNG cache that survives Zotero restarts, limited to **2,000 previews** by default. Deferred cleanup removes the oldest accessed previews when the limit is exceeded; evicted previews are generated again if revisited. The former 128 MiB and 30-day limits remain removed.

The limit is the preference `extensions.zotero.libraryIconView.cacheLimit`. To change it, open **Settings → Advanced → Config Editor**, search for `libraryIconView.cacheLimit`, and enter a number of previews from **100 to 20,000**. A value outside that range is brought to the nearest bound, and zero or a negative number means the default of 2,000. The change applies at once: a lower limit removes the least recently used previews within a few seconds. The space this takes depends on the previews themselves; the size of the cache directory named below shows it.

The disk cache and decoded images have different lifetimes. Earlier versions kept only 48 detached cards and created new image elements on distant scroll-back, which could load and decode PNGs again even below the 2,000-file limit. Version 0.1.9 retains up to **2,000 loaded image elements** separately from those 48 cards and pins a recently used decoded working set through Gecko's image API. Pins are limited to **512 MiB of estimated RGBA pixels** and released on eviction or shutdown. This is not a cap on total process memory: compressed images, scaled surfaces, and PDF workers consume additional memory. Images outside the pinned working set remain reusable, but Gecko may decode their pixels again under memory pressure. The DOM stays virtualized, and fallback image strings remain bounded.

The disk cache is stored under `cache/zoteroThumbLibrary/v1` in the Zotero profile directory. Version 0.2.0 renders larger previews than earlier versions (up to 800 pixels instead of 360 × 480), so previews are generated once more after updating and each PNG takes more space, roughly three to five times as much for photographs; the 2,000-preview limit also removes the earlier, smaller files as new ones are written. Source path, attachment ID, file size, modification time, and, for a PDF page other than the first, the page number determine the cache key, so changed files and other pages get their own previews while ordinary metadata edits retain them. First-page previews made by version 0.2.0 stay valid. Removed or damaged cache files are regenerated, and a filesystem failure falls back to bounded in-memory caching. To reclaim disk space, quit Zotero and remove this cache directory; previews will then be generated again as needed. The first preview of a new or changed file still needs rendering. Each renderer has an independent 30-second timeout; a failed renderer is reset without interrupting the others.

The PDF renderer uses an unthrottled, cancellable scheduler inside its dedicated hidden document; this avoids Gecko's approximately one-second hidden-animation-frame delay without changing page display settings or the visible Zotero window. Earlier isolated testing generated ten simple PDFs in about half a second using this path. Complex scans and vector-heavy files can take longer.

The plugin uses internal Zotero interfaces and permits installation on Zotero 9.0.x and 10.0.x. Its collection adapter supports Zotero 10's multiple selected collections and retains Zotero 9's single-collection interface. Other major versions and operating systems have not been tested. Updates are manual: Zotero requires an HTTPS update URL, so the manifest uses the reserved `updates.invalid` domain without an update service. An update check may fail harmlessly.

## Changes in this fork

Version 0.2.0 modifies version 0.1.10 of the original plugin. All modifications to the plugin were made on 18 December 2026; the Git history shows them as changes on top of the upstream `v0.1.10` commit.

- **Titles toggle.** A button in the grid's toolbar hides titles and metadata. The layout switches to square cells with a 12-pixel gap, the hint bar is hidden, and an item without a preview shows its title on its placeholder. The choice is stored in the new preference `extensions.zotero.libraryIconView.showTitles`.
- **Gesture zoom.** A trackpad pinch, or scrolling with ⌘ or Ctrl held, resizes the cells and keeps the row under the pointer in place, including across column changes. Zoom steps are proportional, so a gesture feels the same at every size. The size range is 80–400 pixels instead of 120–260, and the slider follows the gestures.
- **Sharper previews.** Previews are rendered up to 800 pixels on their longest side instead of 360 × 480, which keeps the largest cells sharp on a 2× display. Previews are regenerated once after updating and take more disk space; see [Previews and limits](#previews-and-limits).
- **Grid style.** The selection is a ring around the preview with a highlighted title, in place of a tinted card frame. Previews sit directly above their captions, metadata follows a one-line title without a blank line, shadows are lighter, and the size slider looks the same in light and dark themes.
- **Dense grids.** The preview queue accepts several hundred visible cards at once, which small cells on a large window can reach, and a grid of more than 160 mounted cards reflows without per-card animation.

Changed files: `grid.js`, `grid.css`, `model.js`, `thumbnails.js`, `prefs.js`, `manifest.json`, this README, and the tests under `tests/`. The original 0.1.10 appearance is shown in [docs/images/ZoteroThumbLibrary.png](docs/images/ZoteroThumbLibrary.png).

A physical trackpad pinch was not part of the automated checks: they sent the grid the Ctrl+wheel events that Zotero's engine produces for a pinch.

A French translation of this document, [README.fr.md](README.fr.md), was added on 21 December 2026.

### Version 0.3.0

Version 0.3.0 modifies version 0.2.0 of this fork. All of its modifications were made on 21 December 2026.

- **French interface.** The plugin's labels, tooltips, hint bar, and menus are in French when Zotero's language is French, and in English for every other language. The texts are in the new file `strings.js`.
- **Sort control.** A button in the grid's toolbar shows the sort field and direction of Zotero's item list, and its menu sorts that list, so the grid and the list always agree and the choice is saved with Zotero's column settings. On a profile that has no stored column settings yet, the plugin first records the two columns involved, as Zotero's own column menu does, because Zotero otherwise forgets the direction.
- **Preview page.** A **Preview Page** submenu at the end of Zotero's item menu selects the PDF page shown on a card, with a way back to the first page. The page is stored in the new preference `extensions.zotero.libraryIconView.previewPages` and is part of the cache key.
- **Cards without a preview.** A note shows its text. Other cards name the kind of item and the reason, as listed under [Previews and limits](#previews-and-limits). Web snapshots are labelled and not rendered.
- **Cache limit.** The number of cached previews is the new preference `extensions.zotero.libraryIconView.cacheLimit`, from 100 to 20,000 and 2,000 by default, applied while Zotero runs.

Changed files: `grid.js`, `grid.css`, `model.js`, `thumbnails.js`, `thumbnail-renderer.js`, `prefs.js`, `bootstrap.js`, `manifest.json`, `scripts/build.py`, the new `strings.js`, both README files, the two captures `docs/images/grid-titles.png` and `docs/images/grid-minimal.png`, and the tests under `tests/`, including the new `tests/strings.test.cjs` and `tests/grid-options.test.cjs`.

What the checks of 0.3.0 did and did not cover: every item above was exercised in a windowless Zotero 10.0.11 on macOS, on a disposable profile with synthetic files, in French and in English. Right-clicks were synthetic mouse events, the menus were read and operated through their elements because a windowless Zotero does not draw pop-up menus into a capture, and the page prompt was Zotero's real dialog. Zotero 9 was not run, and neither were Windows or Linux.

## Build and test

The complete plugin source is at the repository root. Build with Python 3 using only its standard library:

```sh
python3 scripts/build.py
```

The script writes the reproducible XPI and `SHA256SUMS.txt` to `dist/`. This generated directory is ignored by Git; installers and checksums are distributed as GitHub Release assets. It packages only the runtime files and license, with fixed ZIP timestamps and permissions. From `dist/`, run `shasum -a 256 -c SHA256SUMS.txt` on macOS to check the package.

Run the dependency-free tests with Node:

```sh
node --test tests/*.test.cjs
```

Tests cover large-library layout bounds, selection, attachment grouping, window reopening, scroll coalescing, zoom anchoring, reuse of 2,000 image elements, decoded-image lock limits and release, reduced motion, native item dragging, incoming file drops and native import delegation, colored-tag shortcuts, Delete-key handling and selection continuity, QuickLook shortcut forwarding, EPUB cover extraction, shared attachment jobs, source-file invalidation, the 2,000-file disk limit, cache recovery, independent cache reads during a stalled PDF render, renderer concurrency and per-worker failure isolation, range reads and cancellation, viewport priority, rapid scrolling, hidden-renderer scheduling, the French and English texts, the sort control, the preview page and its cache key, the labels of cards without a preview, and the cache limit.

The current build includes 170 passing portable tests. Those added in 0.3.0 cover the choice of language and its plural rules, the matching French and English texts, the sort menu, sorting through Zotero's own list on a profile with and without stored column settings, fixed-order views, the page menu and prompt, the stored pages and the page in the cache key, pages beyond the end of a file, the reason recorded for each kind of missing preview, the text of a note card, and the bounds and live change of the cache limit. Those added in 0.2.0 cover the caption-free layout, zoom steps for pinch and modifier scrolling, pointer anchoring across column changes and back, the size limits, the titles toggle and its saved preference, card captions and tooltips, the 800-pixel preview size and cache key, and queueing for dense grids. Compatibility tests cover plural collection contexts, idle refresh detection, collection changes during deletion and file imports, native drag cancellation, and tag permissions. File-drop tests cover native row targeting, import modifiers, rejected and internal drags, changed contexts, error handling, and listener cleanup. Earlier actual Zotero checks exercise card drag events through the native tag panel, multiple selection, Command-drop removal, numbered colored-tag toggling, range-selection anchoring, and the read-only shortcut guard.

`tests/file-drop-runtime-result.json` records the packaged 0.1.10 checks inside Zotero 10.0.4: imports into an empty collection, matching stored bytes and preserved sources, new cards appearing, attachments dropped onto parent cards, Command-move, Command-Option-link, and rejection of unsupported targets and read-only libraries. `tests/runtime-file-drop.js` dispatches synthetic native-file drag events in a guarded disposable profile; it does not automate a Finder gesture. Multiple-file imports were not runtime-tested because Gecko's constructed transfer rejected a second native file. The read-only warning display was stubbed while the native permission check remained active.

`tests/preview-performance-runtime-result.json` records the packaged 0.1.7 checks against 0.1.6 inside headless Zotero 10.0.4 on macOS. Generating 96 distinct tiny synthetic PDFs took **326.5 ms**, versus **5,450.2 ms** before. After traversing 220 attachments, returning to the top immediately displayed decoded cached images with **zero plugin PNG reads or PDF renders**. Cached previews also resolved while a new PDF render was deliberately stalled. These are synthetic timing measurements, not a promise for complex scans or vector-heavy files; verification used the actual DOM and PDF.js renderer, without screenshot-based visual review.

Those earlier engine counters did not measure browser image loads or decoded-surface eviction. The 0.1.9 regression probe, `tests/runtime-preview-rich.js`, also counts image element creation, image load events, and explicit decode calls, and applies memory pressure after traversing 480 image/vector PDFs. It separately benchmarks one versus three renderers and source reads for a large multipage PDF. The fixtures can be regenerated with `tests/make-preview-runtime-fixtures.py`; all integration probes require an isolated synthetic-only profile and must not be run against a personal library.

`tests/preview-rich-runtime-result.json` records the packaged 0.1.9 result: the same image element and identical canvas pixels after scroll-back and memory pressure, with zero new image loads, decode events, or PDF renders. All 480 retained image locks were released on shutdown. Rendering 96 image/vector PDFs took **2.004 s with three renderers versus 2.358 s with one**; 0.1.8 took 2.394 s. A 76.98 MB PDF needed only **6.33 MB of source reads**, taking 19 ms versus 53 ms previously. These are single-machine synthetic measurements. The 480-image working set fits within the decoded-pixel budget; the test does not imply that all 2,000 maximum-size images remain pinned simultaneously.

`tests/zotero10-runtime-result.json` records the 0.1.6 checks inside Zotero 10.0.4: multiple selected collections and libraries, native tagging and Undo/Redo, Delete and Trash Undo, PDF and EPUB previews, cache reuse, zoom continuity, lifecycle cleanup, and a cold restart. The separate QuickLook test copy was limited to Zotero 9, so its integration was not enabled in the Zotero 10 profile; shortcut forwarding remains covered by portable tests.

`tests/runtime-zotero10-*.js` contain integration checks for the guarded disposable development harness and its synthetic fixtures. They are not standalone tests and must not be run against a personal library.

`tests/delete-runtime-result.json` records the 0.1.5 Delete-key checks in a disposable Zotero profile: native confirmation and cancellation, multiple selection, library Trash, collection removal versus Command-Delete, repeat protection, and read-only handling.

`tests/runtime-results.json` preserves the preceding releases' actual Zotero verification using a disposable profile and synthetic files. Checks included a decoded **360 × 466** first-page PNG, native selection, collection filtering, search and empty states, view switching, disable/enable cleanup, main-window reopening, and a cold application restart. Runtime checks inspected live DOM and application state; no screenshot-based visual review was completed. A real library containing 100,000 PDFs was not loaded; large-library bounds were checked by the portable model tests.

## Publish a release

1. Set the intended version in `manifest.json`, update the README, and run the tests and build above.
2. Verify the installer in a disposable Zotero profile and retain the results under `tests/`.
3. Commit and push the source, then create a Git tag matching the manifest version (for example, `v0.1.6`) on that exact commit.
4. Create a draft GitHub Release for the tag, add release notes, and attach the generated XPI and `SHA256SUMS.txt`. Verify the assets before publishing.

The tag preserves the release source; its assets provide the installable package. Keep generated files out of commits.

## Development references

- [Zotero plugin development](https://www.zotero.org/support/dev/client_coding/plugin_development)
- [Zotero 10 plugin migration](https://www.zotero.org/support/dev/zotero_10_for_developers)
- [Zotero plugin lifecycle and reader hooks](https://www.zotero.org/support/dev/zotero_7_for_developers)
- [Zotero source](https://github.com/zotero/zotero)
- [Zotero reader source](https://github.com/zotero/reader)
- [EPUB 3.3 specification](https://www.w3.org/TR/epub-33/)

License: **AGPL-3.0-or-later**. See [LICENSE](LICENSE). This fork is a modified version of [gchapron/ZoteroThumbLibrary](https://github.com/gchapron/ZoteroThumbLibrary) and is distributed under the same license, with its complete source in this repository.
