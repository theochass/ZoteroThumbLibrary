/* SPDX-License-Identifier: AGPL-3.0-or-later */
/* Interface text in English and French, shared with the dependency-free tests.
   Loaded into the bootstrap scope before grid.js. */
var LibraryIconStrings = {
  en: {
    rootLabel: "Library icon view",
    itemsLabel: "Library items",
    zoomTitle: "Thumbnail size · pinch or ⌘-scroll over the grid to zoom",
    sizeLabel: "Thumbnail size",
    help: "Double-click to open · Space for Quick Look · ⌘-click to select several · Pinch or ⌘-scroll to zoom",
    hideTitles: "Hide titles",
    showTitles: "Show titles",
    listView: "Switch to list view",
    iconView: "Switch to icon view",
    count: { one: "{0} item", other: "{0} items" },
    empty: "No items in this view.",
    untitled: "Untitled",
    loading: "Loading preview…",
    noPreview: "No local preview",
    unavailable: "Preview unavailable",
    sortAscending: "Sorted by {0}, ascending",
    sortDescending: "Sorted by {0}, descending",
    sortFixed: "This view has a fixed order",
    ascending: "Ascending",
    descending: "Descending",
    pageMenu: "Preview Page",
    pageCurrent: "Page {0}",
    pageCurrentOf: "Page {0} of {1}",
    pageNext: "Next Page",
    pagePrevious: "Previous Page",
    pageChoose: "Choose Page…",
    pageFirst: "Back to First Page",
    pagePromptTitle: "Preview page",
    pagePrompt: "Page of the PDF to show as its preview:",
    pagePromptOf: "Page of the PDF to show as its preview (1 to {0}):",
    kindNote: "Note",
    kindSnapshot: "Web snapshot",
    kindLink: "Web link",
    kindOffice: "Office document",
    kindPDF: "PDF",
    kindEPUB: "EPUB",
    kindImage: "Image",
    kindFile: "File",
    kindFileType: "{0} file",
    reasonEmptyNote: "Empty note",
    reasonNoAttachment: "No attached file",
    reasonLink: "Link only, no file",
    reasonSnapshot: "Web page not rendered",
    reasonUnsupported: "File type not previewed",
    reasonMissing: "File not on this computer",
    reasonEmpty: "Empty file",
    reasonTooLarge: "File too large",
    reasonEncrypted: "Password-protected",
    reasonDamaged: "Damaged file",
    reasonNoCover: "No cover image",
    reasonFailed: "Preview unavailable"
  },
  fr: {
    rootLabel: "Vue en icônes de la bibliothèque",
    itemsLabel: "Documents de la bibliothèque",
    zoomTitle: "Taille des vignettes · pincez ou défilez avec ⌘ sur la grille pour zoomer",
    sizeLabel: "Taille des vignettes",
    help: "Double-clic pour ouvrir · Espace pour Coup d’œil · ⌘-clic pour en sélectionner plusieurs · Pincez ou défilez avec ⌘ pour zoomer",
    hideTitles: "Masquer les titres",
    showTitles: "Afficher les titres",
    listView: "Passer à la vue en liste",
    iconView: "Passer à la vue en icônes",
    count: { one: "{0} document", other: "{0} documents" },
    empty: "Aucun document dans cette vue.",
    untitled: "Sans titre",
    loading: "Chargement de l’aperçu…",
    noPreview: "Aucun aperçu local",
    unavailable: "Aperçu indisponible",
    sortAscending: "Tri par {0}, croissant",
    sortDescending: "Tri par {0}, décroissant",
    sortFixed: "Cette vue a un ordre fixe",
    ascending: "Croissant",
    descending: "Décroissant",
    pageMenu: "Page d’aperçu",
    pageCurrent: "Page {0}",
    pageCurrentOf: "Page {0} sur {1}",
    pageNext: "Page suivante",
    pagePrevious: "Page précédente",
    pageChoose: "Choisir la page…",
    pageFirst: "Revenir à la première page",
    pagePromptTitle: "Page d’aperçu",
    pagePrompt: "Page du PDF à utiliser comme aperçu :",
    pagePromptOf: "Page du PDF à utiliser comme aperçu (1 à {0}) :",
    kindNote: "Note",
    kindSnapshot: "Capture web",
    kindLink: "Lien web",
    kindOffice: "Document bureautique",
    kindPDF: "PDF",
    kindEPUB: "EPUB",
    kindImage: "Image",
    kindFile: "Fichier",
    kindFileType: "Fichier {0}",
    reasonEmptyNote: "Note vide",
    reasonNoAttachment: "Aucun fichier joint",
    reasonLink: "Lien seul, sans fichier",
    reasonSnapshot: "Page web non rendue",
    reasonUnsupported: "Type de fichier sans aperçu",
    reasonMissing: "Fichier absent de cet ordinateur",
    reasonEmpty: "Fichier vide",
    reasonTooLarge: "Fichier trop volumineux",
    reasonEncrypted: "Protégé par mot de passe",
    reasonDamaged: "Fichier endommagé",
    reasonNoCover: "Sans image de couverture",
    reasonFailed: "Aperçu indisponible"
  },
  // French for every French locale of Zotero, English for all the others.
  language(locale) {
    return /^fr(?:[-_]|$)/i.test(String(locale || "")) ? "fr" : "en";
  },
  // Returns t(key, ...values). A plural entry takes its count as the first value:
  // English is singular for exactly one, French for zero and one.
  for(locale) {
    let language = this.language(locale);
    let table = this[language], fallback = this.en;
    return (key, ...values) => {
      let text = key in table ? table[key] : fallback[key];
      if (text === undefined) return key;
      if (typeof text === "object") {
        let count = Number(values[0]);
        text = (language === "fr" ? count < 2 : count === 1) ? text.one : text.other;
      }
      return text.replace(/\{(\d+)\}/g, (match, index) => index in values ? String(values[index]) : match);
    };
  }
};
if (typeof module !== "undefined") module.exports = LibraryIconStrings;
