const { test } = require('node:test');
const assert = require('node:assert/strict');
const model = require('../model.js');

test('large libraries keep the rendered range bounded and within the collection', () => {
  for (const width of [180, 440, 1400]) {
    for (const scroll of [0, 1500, 300000]) {
      const l = model.layout(100000, width, 172, scroll, 800);
      assert.ok(l.columns >= 1);
      assert.ok(l.start >= 0 && l.end <= 100000);
      assert.ok(l.end - l.start < 80);
    }
  }
  const empty = model.layout(0, 440, 172, 0, 800);
  assert.equal(empty.start, 0);
  assert.equal(empty.end, 0);
});

test('expanded child rows do not duplicate parent cards; standalone attachments stay visible', () => {
  const parent = { id: 1 };
  const attachment = { id: 2, parentItemID: 1 };
  const standalone = { id: 3 };
  const annotation = { id: 4, isAnnotation: () => true };
  assert.deepEqual(model.topLevel([parent, attachment, standalone, annotation]), [parent, standalone]);
  assert.deepEqual(model.topLevel([attachment]), [attachment]);
});

test('multi-selection supports command toggle and forward/reverse shift ranges', () => {
  const ids = [10, 20, 30, 40];
  assert.deepEqual(model.selection(ids, [10], 20, 10, true, false), [10, 20]);
  assert.deepEqual(model.selection(ids, [10, 20], 20, 10, true, false), [10]);
  assert.deepEqual(model.selection(ids, [], 40, 20, false, true), [20, 30, 40]);
  assert.deepEqual(model.selection(ids, [], 10, 30, false, true), [10, 20, 30]);
  assert.deepEqual(model.selection(ids, [10], 20, 99, false, true), [20]);
});

test('hiding captions gives square cells in a tighter grid that stays bounded', () => {
  const titled = model.layout(1000, 900, 172, 0, 600);
  const bare = model.layout(1000, 900, 172, 0, 600, false);
  assert.equal(titled.rowHeight, 272);
  assert.equal(bare.rowHeight - bare.gap, bare.cellWidth, 'a card is exactly its square cell');
  assert.ok(bare.gap < titled.gap && bare.padding < titled.padding);
  assert.ok(bare.height < titled.height);
  // A small cell on a very large pane mounts hundreds of cards, never the library.
  const dense = model.layout(100000, 3000, model.minSize, 100000, 1600, false);
  assert.ok(dense.end - dense.start > 160 && dense.end - dense.start < 1000);
});

test('sizes are clamped to the supported range and bad preferences fall back to the default', () => {
  assert.equal(model.clampSize(undefined), model.defaultSize);
  assert.equal(model.clampSize('nonsense'), model.defaultSize);
  assert.equal(model.clampSize(0), model.defaultSize);
  assert.equal(model.clampSize(1), model.minSize);
  assert.equal(model.clampSize(5000), model.maxSize);
  assert.equal(model.clampSize('260'), 260);
});

test('zoom steps are multiplicative, reversible, and scaled to the gesture', () => {
  // Gecko's pinch: ctrl+wheel in pixels, -100 per unit of magnification.
  assert.ok(Math.abs(model.zoomFactor(-10, 0, true) - Math.exp(0.1)) < 1e-12);
  assert.ok(Math.abs(model.zoomFactor(-10, 0, true) * model.zoomFactor(10, 0, true) - 1) < 1e-12);
  assert.ok(model.zoomFactor(-10, 0, false) < model.zoomFactor(-10, 0, true),
    'modifier scrolling travels farther per event than a pinch, so each pixel counts for less');
  assert.ok(model.zoomFactor(-1, 1, true) > 1.03 && model.zoomFactor(-1, 1, true) < 1.1,
    'one wheel line is a small step, also with Ctrl held');
  assert.ok(model.zoomFactor(1, 1, false) < 1);
  assert.ok(model.zoomFactor(-100000, 0, false) <= Math.exp(0.3), 'one event cannot jump across the range');
  assert.ok(model.zoomFactor(100000, 2, false) >= Math.exp(-0.3));
});

test('a pointer anchor keeps the same point of the same row under the pointer', () => {
  const count = 500, viewport = 600;
  for (const captions of [true, false]) {
    const old = model.layout(count, 900, 172, 3059, viewport, captions);
    const anchor = model.captureAnchorAt(old, 3059, count, 450, 300);
    const row = Math.floor(anchor.index / old.columns);
    assert.ok(anchor.fraction >= 0 && anchor.fraction <= 1);
    assert.ok(Math.abs(old.padding + (row + anchor.fraction) * old.rowHeight - 3059 - 300) < 1e-9,
      'inside the rows the anchored point is the pointer itself');
    for (const size of [80, 120, 242, 400]) {
      for (const nextCaptions of [true, false]) {
        const next = model.layout(count, 900, size, 0, viewport, nextCaptions);
        const scroll = model.restoreAnchor(anchor, next, viewport);
        const nextRow = Math.floor(anchor.index / next.columns);
        const y = next.padding + (nextRow + anchor.fraction) * next.rowHeight - scroll;
        const clamped = scroll === 0 || scroll === Math.max(0, next.height - viewport);
        assert.ok(clamped || Math.abs(y - anchor.offset) < 1e-9, `size ${size}`);
      }
    }
  }
});

test('a pointer outside the rows anchors the nearest card and row edge', () => {
  const layout = model.layout(10, 900, 172, 0, 600);
  const above = model.captureAnchorAt(layout, 0, 10, -50, 5);
  assert.deepEqual([above.index, above.fraction, above.offset], [0, 0, layout.padding]);
  const below = model.captureAnchorAt(layout, 0, 10, 5000, 5000);
  assert.equal(below.index, 9, 'a short last row anchors its last card');
  assert.equal(below.fraction, 1);
  assert.equal(model.captureAnchorAt(layout, 0, 0, 10, 10), null);
  assert.equal(model.captureAnchorAt(null, 0, 10, 10, 10), null);
});

test('the cache limit keeps a usable value within its bounds and replaces an unusable one by the default', () => {
  assert.equal(model.clampCacheLimit(2000), 2000);
  assert.equal(model.clampCacheLimit(5000.9), 5000);
  assert.equal(model.clampCacheLimit('750'), 750);
  assert.equal(model.clampCacheLimit(3), model.minCacheLimit);
  assert.equal(model.clampCacheLimit(999999), model.maxCacheLimit);
  for (const value of [0, -50, NaN, undefined, null, 'many', Infinity]) {
    assert.equal(model.clampCacheLimit(value), model.defaultCacheLimit, String(value));
  }
  assert.deepEqual([model.minCacheLimit, model.defaultCacheLimit, model.maxCacheLimit], [100, 2000, 20000]);
});

test('preview pages are whole numbers from one, capped by a known page count, and only later pages are stored', () => {
  assert.equal(model.clampPage(3), 3);
  assert.equal(model.clampPage(3.9), 3);
  assert.equal(model.clampPage('7'), 7);
  for (const value of [0, -2, NaN, undefined, 'x']) assert.equal(model.clampPage(value), 1, String(value));
  assert.equal(model.clampPage(99, 12), 12);
  assert.equal(model.clampPage(99, undefined), 99, 'an unknown page count does not cap the page');
  assert.equal(model.clampPage(99, null), 99);
  assert.deepEqual(model.parsePages('{"1/ABCD2345":3,"2/WXYZ6789":1,"1/QRST2345":"4","1/BAD":"x"}'),
    { '1/ABCD2345': 3, '1/QRST2345': 4 });
  for (const text of [undefined, '', 'not json', '[1,2]', '3', 'null']) assert.deepEqual(model.parsePages(text), {}, String(text));
  const pages = { '1/ABCD2345': 3 };
  assert.deepEqual(model.withPage(pages, '1/EFGH2345', 2), { '1/ABCD2345': 3, '1/EFGH2345': 2 });
  assert.deepEqual(model.withPage(pages, '1/ABCD2345', 1), {}, 'the first page is the default and is not stored');
  assert.deepEqual(pages, { '1/ABCD2345': 3 }, 'the stored pages are not modified in place');
});

test('sort choices are the visible columns, then common fields of hidden columns and the field in use', () => {
  const columns = [
    { dataKey: 'title' }, { dataKey: 'firstCreator' }, { dataKey: 'hasAttachment' },
    { dataKey: 'date', hidden: true }, { dataKey: 'dateAdded', hidden: true }, { dataKey: 'dateModified', hidden: true },
    { dataKey: 'itemType', hidden: true }, { dataKey: 'publisher', hidden: true }, { dataKey: 'rights', hidden: true },
    { dataKey: 'feedOnly', hidden: true, disabled: true }
  ];
  assert.deepEqual(model.sortFields(columns, 'title'),
    ['title', 'firstCreator', 'hasAttachment', 'date', 'dateAdded', 'dateModified', 'itemType']);
  assert.deepEqual(model.sortFields(columns, 'publisher').at(-1), 'publisher', 'a hidden field in use is still offered');
  assert.ok(!model.sortFields(columns, 'feedOnly').includes('feedOnly'), 'a column disabled in this view is not');
  const reordered = [{ dataKey: 'dateAdded' }, { dataKey: 'title' }, { dataKey: 'firstCreator', hidden: true }];
  assert.deepEqual(model.sortFields(reordered, 'dateAdded'), ['dateAdded', 'title', 'firstCreator']);
  assert.deepEqual(model.sortFields(undefined, 'title'), []);
});

test('a note card shows the plain text of the note, one line per block, cut when long', () => {
  const html = '<div data-schema-version="9"><h1>Reading&nbsp;notes</h1><p>Rivers <b>that</b> do not exist<br>still need names.</p>'
    + '<ul><li>Quiet Meander &amp; tributaries</li><li>&ldquo;Glass&rdquo; &#233;t&#xe9; &lt;b&gt;</li></ul>'
    + '<style>p { color: red }</style><script>alert(1)</script></div>';
  assert.equal(model.noteText(html),
    'Reading notes\nRivers that do not exist\nstill need names.\nQuiet Meander & tributaries\n&ldquo;Glass&rdquo; été <b>');
  assert.equal(model.noteText(''), '');
  assert.equal(model.noteText(undefined), '');
  assert.equal(model.noteText('<p>   </p><p></p>'), '');
  const long = model.noteText('<p>' + 'word '.repeat(400) + '</p>');
  assert.equal(Array.from(long).length, 600);
  assert.ok(long.endsWith('…'));
  assert.equal(model.noteText('<p>😀😀😀😀</p>', 2), '😀😀…', 'a cut never splits a character');
});

test('a file without a preview is named by what it is, and the reason by why it has none', () => {
  const kind = status => model.fileKind(status);
  assert.deepEqual(kind({ mime: 'application/pdf', filename: 'a.pdf' }), { key: 'kindPDF' });
  assert.deepEqual(kind({ mime: 'application/epub+zip' }), { key: 'kindEPUB' });
  assert.deepEqual(kind({ mime: 'image/jpeg', filename: 'a.jpg' }), { key: 'kindImage' });
  assert.deepEqual(kind({ mime: 'text/html', filename: 'page.html', snapshot: true }), { key: 'kindSnapshot' });
  assert.deepEqual(kind({ mime: 'text/html', filename: 'page.html' }), { key: 'kindFileType', value: 'HTML' });
  assert.deepEqual(kind({ mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }), { key: 'kindOffice' });
  assert.deepEqual(kind({ mime: 'application/msword' }), { key: 'kindOffice' });
  assert.deepEqual(kind({ mime: 'application/vnd.oasis.opendocument.text' }), { key: 'kindOffice' });
  assert.deepEqual(kind({ mime: 'application/octet-stream', filename: 'slides.pptx' }), { key: 'kindOffice' });
  assert.deepEqual(kind({ mime: 'text/csv', filename: 'data.csv' }), { key: 'kindFileType', value: 'CSV' });
  assert.deepEqual(kind({ mime: 'application/octet-stream', filename: 'README' }), { key: 'kindFile' });
  assert.deepEqual(kind(), { key: 'kindFile' });
  const reasons = { noAttachment: 'reasonNoAttachment', link: 'reasonLink', unsupported: 'reasonUnsupported',
    missing: 'reasonMissing', empty: 'reasonEmpty', tooLarge: 'reasonTooLarge', encrypted: 'reasonEncrypted',
    damaged: 'reasonDamaged', noCover: 'reasonNoCover', failed: 'reasonFailed' };
  for (const [reason, key] of Object.entries(reasons)) assert.equal(model.reasonKey({ reason, mime: 'text/csv' }), key);
  assert.equal(model.reasonKey({ reason: 'unsupported', mime: 'text/html', snapshot: true }), 'reasonSnapshot');
  assert.equal(model.reasonKey({ reason: 'unsupported', mime: 'application/xhtml+xml' }), 'reasonSnapshot');
  assert.equal(model.reasonKey({ reason: 'missing', mime: 'text/html', snapshot: true }), 'reasonMissing');
  for (const status of [{}, undefined, { reason: null }, { reason: 'notFile' }]) assert.equal(model.reasonKey(status), 'noPreview');
  const strings = require('../strings.js');
  for (const key of [...Object.values(reasons), 'reasonSnapshot', 'noPreview', 'kindPDF', 'kindEPUB', 'kindImage',
    'kindSnapshot', 'kindOffice', 'kindFileType', 'kindFile']) assert.ok(key in strings.en, key);
});
