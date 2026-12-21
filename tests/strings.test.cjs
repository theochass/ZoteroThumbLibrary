const { test } = require("node:test");
const assert = require("node:assert/strict");
const strings = require("../strings.js");

test("the interface is French for every French locale of Zotero and English for all the others", () => {
  for (const locale of ["fr", "fr-FR", "fr-CA", "FR_be"]) assert.equal(strings.language(locale), "fr", locale);
  for (const locale of ["en-US", "en-GB", "de", "fro", "", undefined, null]) assert.equal(strings.language(locale), "en", String(locale));
  assert.equal(strings.for("fr-FR")("hideTitles"), "Masquer les titres");
  assert.equal(strings.for("en-US")("hideTitles"), "Hide titles");
  assert.equal(strings.for("de")("listView"), "Switch to list view");
  assert.equal(strings.for(undefined)("loading"), "Loading preview…");
});

test("both languages define exactly the same texts, with the same placeholders", () => {
  assert.deepEqual(Object.keys(strings.fr).sort(), Object.keys(strings.en).sort());
  const holes = text => typeof text === "object" ? Object.values(text).map(holes).join("|")
    : (text.match(/\{\d+\}/g) || []).sort().join("");
  for (const key of Object.keys(strings.en)) {
    assert.equal(holes(strings.fr[key]), holes(strings.en[key]), key);
    assert.ok(typeof strings.fr[key] === "object" || strings.fr[key].length > 0, key);
  }
});

test("counts follow each language's plural rule and values fill their placeholders", () => {
  const en = strings.for("en-US"), fr = strings.for("fr-FR");
  assert.deepEqual([0, 1, 2, 1200].map(count => en("count", count)), ["0 items", "1 item", "2 items", "1200 items"]);
  assert.deepEqual([0, 1, 2, 1200].map(count => fr("count", count)),
    ["0 document", "1 document", "2 documents", "1200 documents"]);
  assert.equal(en("pageCurrentOf", 3, 12), "Page 3 of 12");
  assert.equal(fr("pageCurrentOf", 3, 12), "Page 3 sur 12");
  assert.equal(fr("sortDescending", "Date d'ajout"), "Tri par Date d'ajout, décroissant");
  assert.equal(en("kindFileType", "CSV"), "CSV file");
  assert.equal(fr("kindFileType", "CSV"), "Fichier CSV");
  assert.equal(en("pagePromptOf"), "Page of the PDF to show as its preview (1 to {0}):", "a missing value leaves its placeholder");
  assert.equal(fr("noSuchText"), "noSuchText", "an unknown key is returned unchanged");
});
