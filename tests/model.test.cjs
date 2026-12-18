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
