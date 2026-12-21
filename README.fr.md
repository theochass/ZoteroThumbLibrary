# ZoteroThumbLibrary

[English](README.md) · **Français**

Un plugin Zotero pour macOS qui remplace le tableau de la bibliothèque par une grille défilante de vignettes : page des PDF, couverture des EPUB et aperçu des images locales. Le bouton de vue compacte, dans la barre d'outils de la bibliothèque, bascule entre la grille et la liste.

> **Version modifiée.** Ce dépôt est un fork de [gchapron/ZoteroThumbLibrary](https://github.com/gchapron/ZoteroThumbLibrary), fondé sur sa version 0.1.10. La version 0.2.0, datée du 18 décembre 2026, ajoute un bouton pour masquer les titres, le zoom par pincement et par défilement, des aperçus plus nets et un style de grille allégé. La version 0.3.0, datée du 21 décembre 2026, ajoute une interface en français, une commande de tri, le choix de la page de PDF utilisée comme aperçu, des cartes libellées pour les documents sans aperçu et une limite de cache réglable. Les modifications sont listées dans [Modifications de ce fork](#modifications-de-ce-fork). L'œuvre d'origine et cette version sont toutes deux sous licence AGPL-3.0-or-later.

![La grille avec titres : la commande de tri dans la barre d'outils, les aperçus au-dessus de leur légende, un document sélectionné par un anneau et un titre surligné, une note affichant son texte, et des cartes libellées pour un PDF protégé, un fichier bureautique et une capture web](docs/images/grid-titles.png)

![La grille sans titres : aperçus seuls dans des cellules carrées, des documents sans aperçu affichant leur titre, et une note affichant son texte](docs/images/grid-minimal.png)

Les deux captures utilisent des fichiers et des notes de synthèse, dans un profil Zotero jetable, avec Zotero en anglais.

Ce document est la traduction de [README.md](README.md). En cas d'écart, la version anglaise fait foi.

## Installation

Conçu pour **Zotero 9.0.x et 10.0.x**. La version 0.1.10 a été testée dans **Zotero 10.0.4 sous macOS**, avec un profil isolé et des fichiers de synthèse. Le bouton des titres, le zoom gestuel et les aperçus de 800 pixels de la version 0.2.0 ont été vérifiés de la même façon dans **Zotero 10.0.11** ; le zoom a été piloté par des événements de molette simulés, pas par un trackpad physique. Les ajouts de la version 0.3.0 y ont été vérifiés aussi, avec Zotero en français et en anglais. Les versions antérieures ont été testées dans Zotero 9.0.6 ; l'interface des collections de Zotero 9 reste prise en charge par un adaptateur de compatibilité et par des tests portables.

1. Récupérer le **fichier `.xpi` de ZoteroThumbLibrary** pour cette version. Si la page Releases de ce dépôt en propose un, télécharger ce fichier. Sinon le construire, ce qui ne demande que Python 3 : télécharger ou cloner les sources et lancer `python3 scripts/build.py` ; l'installateur est écrit dans `dist/ZoteroThumbLibrary-0.3.0.xpi`. Les archives ZIP et TAR du code source ne peuvent pas être installées comme plugins.
2. Dans Zotero, choisir **Outils → Extensions**.
3. Ouvrir le menu de la roue dentée, choisir **Install Plugin From File…** et sélectionner le fichier XPI.
4. Redémarrer Zotero si cela est demandé.

Les [releases du dépôt d'origine](https://github.com/gchapron/ZoteroThumbLibrary/releases) contiennent le plugin d'origine, sans les modifications de ce fork. Les deux portent le même identifiant de plugin : installer l'un remplace l'autre et conserve vos réglages. Le plugin se désactive ou se supprime depuis la fenêtre Extensions de Zotero. Pour mettre à jour, installer un XPI plus récent de la même façon.

## Utilisation

- Chaque document parent utilise sa meilleure pièce jointe ; les pièces jointes indépendantes ont leur propre carte.
- Les collections, les recherches enregistrées, les marqueurs et la recherche rapide s'appuient sur la vue filtrée et l'ordre de tri de Zotero. Zotero 10 permet de sélectionner plusieurs collections ou bibliothèques à la fois ; la grille suit toute la sélection.
- Un clic sélectionne une carte et affiche ses métadonnées. Un double-clic ou Entrée l'ouvre normalement.
- ⌘-clic ou Maj-clic font une sélection multiple, les flèches déplacent la sélection, et ⌘A sélectionne les documents affichés.
- La touche **Suppr (⌫)** du Mac, au-dessus de Retour, applique aux entrées sélectionnées l'action de suppression normale de Zotero. Dans la bibliothèque, elle les met à la corbeille ; dans une collection, elle les retire de cette collection, y compris de toutes les collections sélectionnées dans Zotero 10. **⌘Suppr** met à la corbeille les documents d'une collection. Dans la corbeille, la confirmation de suppression définitive de Zotero s'applique. Les droits et les boîtes de confirmation de Zotero sont conservés. Maintenir la touche enfoncée ne supprime pas les entrées suivantes.
- **Espace** ouvre ou ferme le fichier sélectionné dans **Zotero7QuickLook**, si une version de ce plugin compatible avec votre Zotero est installée. Ses raccourcis Échap, ⌘Y, Maj-Espace et Option-Espace fonctionnent aussi depuis la grille. L'aperçu conserve la sélection et le focus de la grille.
- Faire glisser une carte sur un marqueur du panneau des marqueurs, en bas à gauche de Zotero, attribue ce marqueur. Glisser une carte déjà sélectionnée emporte tous les documents sélectionnés ; glisser une carte non sélectionnée sélectionne d'abord ce document. Sous macOS, maintenir **⌘** en déposant retire le marqueur.
- Faire glisser des fichiers du Finder dans un espace vide de la grille les importe dans la bibliothèque courante ou dans les collections sélectionnées. Les déposer sur la carte d'un document parent les joint à ce document. Comme dans la vue en liste, un dépôt normal copie les fichiers dans Zotero ; un **⌘-dépôt** les déplace et un **⌘⌥-dépôt** crée un lien vers les originaux. Les droits habituels de Zotero, le renommage des fichiers et la récupération automatique des métadonnées s'appliquent.
- Les touches **1 à 9** basculent le marqueur coloré correspondant sur les documents sélectionnés ; **0** retire leurs marqueurs colorés. Il faut d'abord attribuer les couleurs et les positions de raccourci dans le panneau des marqueurs de Zotero. Les touches du pavé numérique fonctionnent aussi. C'est le gestionnaire natif de Zotero qui décide de la bascule pour une sélection mixte ; Zotero 10 désactive ces raccourcis quand plusieurs bibliothèques sont sélectionnées. Les bibliothèques en lecture seule ne peuvent pas être modifiées. Les actions sur les marqueurs et la suppression utilisent l'annulation native de Zotero 10.
- Le clic droit donne les actions habituelles de Zotero sur les documents.
- L'ordre se choisit avec la **commande de tri** de la barre d'outils de la grille. Elle affiche le champ et le sens du tri de la liste de documents de Zotero, et son menu change ce même tri : les colonnes visibles de la liste, puis Titre, Créateur, Date, Date d'ajout, Date de modification et Type de document quand leur colonne est masquée, et Croissant ou Décroissant. Un tri fait dans la liste se retrouve dans la grille, et inversement. Les vues à ordre fixe, comme Lectures récentes, désactivent la commande.
- Pour afficher **une autre page d'un PDF** comme aperçu, faire un clic droit sur sa carte et utiliser **Page d'aperçu**, à la fin du menu : Page suivante, Page précédente, Choisir la page… ou Revenir à la première page. L'entrée apparaît quand une seule carte est sélectionnée et que son aperçu est une page de PDF. La carte garde son image actuelle jusqu'à ce que la nouvelle page soit prête.
- Les cartes se redimensionnent avec le curseur de la barre d'outils de la grille, par un **pincement au trackpad**, ou en faisant défiler avec **⌘** ou **Ctrl** enfoncé. Le zoom gestuel garde en place la rangée située sous le pointeur ; le curseur garde le même document en haut de la zone visible. La largeur des cellules va de 80 à 400 pixels, et les changements de colonnes sont animés.
- Le **bouton des titres**, à côté du curseur, masque les titres et les métadonnées. La grille affiche alors les aperçus seuls dans des cellules carrées plus serrées, sans la barre d'aide ; l'infobulle de chaque carte donne toujours son titre, son auteur et son année, et un document sans aperçu affiche son titre à la place de l'image.
- Le choix de la vue, la taille des cartes, le réglage des titres et les pages de PDF choisies sont mémorisés.
- Les libellés, les infobulles et les menus du plugin sont en **français** quand Zotero est en français, et en anglais sinon.

La vue en liste reste nécessaire pour un tri secondaire, le choix des colonnes, déplier plusieurs pièces jointes et faire les autres opérations propres au tableau. Les pièces jointes dépliées sont regroupées dans la carte de leur parent. Désactiver le plugin retire ses commandes et son moteur de rendu, et rétablit la liste d'origine.

## Aperçus et limites

Les aperçus sont rendus jusqu'à **800 pixels** sur leur plus grand côté, pour que les plus grandes cellules restent nettes sur un écran 2×. Une image plus petite garde ses dimensions en pixels et n'est jamais agrandie au-delà. Les PDF, les EPUB et les images doivent être disponibles localement. Les pièces jointes manquantes ne sont pas téléchargées automatiquement.

Une carte sans aperçu dit ce qu'est le document et pourquoi il n'a pas d'aperçu, sur la carte et dans son infobulle :

- une **note** affiche le début de son texte, ou « Note vide » ;
- un document **sans fichier joint** affiche son type de document, et celui dont la seule pièce jointe est un lien web est traité de la même façon ;
- une **capture web** porte la mention « Page web non rendue » : les pages enregistrées ne sont volontairement pas dessinées, voir plus bas ;
- un **document bureautique**, ou tout autre type de fichier, est nommé, par son extension quand il en a une, avec la mention « Type de fichier sans aperçu » ;
- un PDF, un EPUB ou une image porte la mention « Fichier absent de cet ordinateur », « Fichier vide », « Fichier trop volumineux » (plus de **256 Mio**), « Protégé par mot de passe », « Fichier endommagé » ou « Sans image de couverture » ;
- tout autre échec affiche « Aperçu indisponible ».

Quand les titres sont masqués, une telle carte affiche son titre, et aussi sa nature dès que la cellule fait au moins 150 pixels ; la raison reste dans l'infobulle.

Les captures web ne sont pas rendues. En dessiner une demanderait de charger une page enregistrée dans Zotero, et cette version ne comporte pas de moyen de le faire en ayant coupé, de façon vérifiable, les scripts de la page et son accès au réseau ; elle ne le tente donc pas.

La page choisie avec **Page d'aperçu** est enregistrée par pièce jointe, selon la bibliothèque et la clé du document, dans la préférence locale `extensions.zotero.libraryIconView.previewPages`. Elle n'est pas synchronisée et ne modifie ni le fichier, ni ses annotations, ni la page à laquelle Zotero l'ouvre. Un numéro de page au-delà de la fin du fichier affiche sa dernière page. À sa première ouverture dans une session, le menu peut indiquer « Page 2 » sans le nombre de pages, qui est connu une fois le PDF rendu dans cette session.

Les aperçus de PDF utilisent le PDF.js intégré à Zotero sur toutes les plateformes, macOS compris. La génération reste dans Zotero et ne lance aucun processus Quick Look, ce qui supprime l'activité répétée de processus associée au scintillement du Dock. Aucun logiciel supplémentaire n'est nécessaire. La version 0.1.9 utilise **trois moteurs de rendu indépendants, chacun avec son worker PDF.js** ; chaque worker est réutilisé d'un fichier à l'autre, et les ressources du document sont libérées après le rendu. Sur les versions de Zotero qui le permettent, les PDF de plus de 512 Kio sont lus par plages d'octets à la demande, au lieu de copier le fichier entier pour ne rendre que la première page ; le chargement en arrière-plan de PDF.js est désactivé. Les PDF plus petits sont lus en une fois, ce qui évite le surcoût des lectures par plages. Certains gros fichiers peuvent malgré tout demander la plus grande partie de leur contenu. L'ordonnanceur du moteur de rendu caché évite l'ancien délai d'une seconde par page. Quick Look n'est appelé que lorsque vous le demandez par votre plugin d'aperçu, qui est distinct.

Les couvertures d'EPUB viennent directement de l'image de couverture déclarée par le livre : métadonnées `cover-image` d'EPUB 3, métadonnées de couverture d'EPUB 2, et pages de couverture qui enveloppent une image matricielle dans du HTML ou du SVG. Elles gardent les proportions naturelles de la couverture, sans page blanche supplémentaire autour de l'illustration. Seules les ressources locales de l'archive sont lues ; le HTML du livre n'est ni ouvert ni exécuté.

Le plugin ne modifie ni les fichiers joints ni les annotations. Il ne rend que les cartes proches de la zone visible, fait passer le travail en attente pour la zone affichée avant le préchargement hors écran, et abandonne pendant le défilement les demandes en file devenues inutiles. Un rendu déjà commencé se termine et est mis en cache, même si sa carte est sortie de l'écran. Les événements de défilement sont regroupés par image d'animation. Revenir loin en arrière rattache les **mêmes éléments d'image déjà chargés**, pendant que la validation des sources se fait en arrière-plan. Quatre lectures de cache simultanées se font indépendamment des nouveaux rendus de PDF : des PDF lents ne retardent donc pas les aperçus enregistrés. Les demandes pour une même pièce jointe partagent une seule tâche, y compris celles de cartes parentes différentes. La préférence de réduction des animations est respectée. Les deux barres d'outils des vignettes tiennent sur une rangée compacte de 32 pixels.

Les aperçus générés sont conservés dans un cache local persistant de fichiers PNG, qui survit aux redémarrages de Zotero et est limité à **2 000 aperçus** par défaut. Quand la limite est dépassée, un nettoyage différé supprime les aperçus consultés le moins récemment ; un aperçu évincé est régénéré s'il est revu. Les anciennes limites de 128 Mio et de 30 jours restent supprimées.

Cette limite est la préférence `extensions.zotero.libraryIconView.cacheLimit`. Pour la changer, ouvrir **Paramètres → Avancées → Éditeur de configuration**, chercher `libraryIconView.cacheLimit` et saisir un nombre d'aperçus compris entre **100 et 20 000**. Une valeur hors de cette plage est ramenée à la borne la plus proche, et zéro ou un nombre négatif donne la valeur par défaut de 2 000. Le changement s'applique tout de suite : une limite plus basse supprime en quelques secondes les aperçus utilisés le moins récemment. La place occupée dépend des aperçus eux-mêmes ; la taille du dossier de cache indiqué plus bas la donne.

Le cache sur disque et les images décodées n'ont pas la même durée de vie. Les versions antérieures ne gardaient que 48 cartes détachées et créaient de nouveaux éléments d'image lors d'un retour lointain, ce qui pouvait recharger et redécoder des PNG même sous la limite de 2 000 fichiers. La version 0.1.9 conserve jusqu'à **2 000 éléments d'image chargés**, séparément de ces 48 cartes, et verrouille un ensemble de travail d'images décodées récemment utilisées, au moyen de l'API d'images de Gecko. Ces verrous sont limités à **512 Mio de pixels RGBA estimés** et libérés à l'éviction ou à l'arrêt. Ce n'est pas un plafond sur la mémoire totale du processus : les images compressées, les surfaces mises à l'échelle et les workers PDF consomment de la mémoire en plus. Les images hors de l'ensemble verrouillé restent réutilisables, mais Gecko peut redécoder leurs pixels si la mémoire vient à manquer. Le DOM reste virtualisé, et les chaînes d'images de secours restent bornées.

Le cache sur disque se trouve dans `cache/zoteroThumbLibrary/v1`, dans le dossier de profil de Zotero. La version 0.2.0 rend des aperçus plus grands que les versions antérieures (jusqu'à 800 pixels au lieu de 360 × 480) : les aperçus sont donc générés une nouvelle fois après la mise à jour, et chaque PNG prend plus de place, environ trois à cinq fois plus pour des photographies ; la limite de 2 000 aperçus élimine aussi les anciens fichiers, plus petits, à mesure que les nouveaux sont écrits. Le chemin de la source, l'identifiant de la pièce jointe, la taille du fichier, sa date de modification et, pour une page de PDF autre que la première, le numéro de la page déterminent la clé de cache : un fichier modifié ou une autre page reçoit son propre aperçu, alors qu'une simple modification des métadonnées conserve l'ancien. Les aperçus de première page créés par la version 0.2.0 restent valables. Les fichiers de cache supprimés ou endommagés sont régénérés, et une panne du système de fichiers fait basculer sur un cache en mémoire borné. Pour récupérer de l'espace disque, quitter Zotero et supprimer ce dossier de cache ; les aperçus seront régénérés au besoin. Le premier aperçu d'un fichier nouveau ou modifié demande toujours un rendu. Chaque moteur de rendu a son propre délai d'expiration de 30 secondes ; un moteur en échec est réinitialisé sans interrompre les autres.

Le moteur de rendu des PDF utilise, dans son document caché dédié, un ordonnanceur non bridé et annulable ; cela évite le délai d'environ une seconde que Gecko impose aux images d'animation d'un document caché, sans changer les réglages d'affichage des pages ni la fenêtre visible de Zotero. Des essais isolés antérieurs ont généré dix PDF simples en une demi-seconde environ par ce chemin. Les numérisations complexes et les fichiers très vectoriels peuvent prendre plus de temps.

Le plugin utilise des interfaces internes de Zotero et autorise l'installation sur Zotero 9.0.x et 10.0.x. Son adaptateur de collections prend en charge la sélection de plusieurs collections de Zotero 10 et conserve l'interface à collection unique de Zotero 9. Les autres versions majeures et les autres systèmes d'exploitation n'ont pas été testés. Les mises à jour sont manuelles : Zotero exige une URL de mise à jour en HTTPS, et le manifeste utilise donc le domaine réservé `updates.invalid`, sans service de mise à jour. Une recherche de mise à jour peut échouer, sans conséquence.

## Modifications de ce fork

La version 0.2.0 modifie la version 0.1.10 du plugin d'origine. Toutes les modifications du plugin ont été faites le 18 décembre 2026 ; l'historique Git les montre comme des changements au-dessus du commit `v0.1.10` d'origine.

- **Bouton des titres.** Un bouton de la barre d'outils de la grille masque les titres et les métadonnées. La mise en page passe à des cellules carrées espacées de 12 pixels, la barre d'aide est masquée, et un document sans aperçu affiche son titre sur son image de remplacement. Le choix est enregistré dans la nouvelle préférence `extensions.zotero.libraryIconView.showTitles`.
- **Zoom gestuel.** Un pincement au trackpad, ou un défilement avec ⌘ ou Ctrl enfoncé, redimensionne les cellules et garde en place la rangée sous le pointeur, y compris quand le nombre de colonnes change. Les pas de zoom sont proportionnels : un geste produit le même effet à toutes les tailles. La plage va de 80 à 400 pixels au lieu de 120 à 260, et le curseur suit les gestes.
- **Aperçus plus nets.** Les aperçus sont rendus jusqu'à 800 pixels sur leur plus grand côté au lieu de 360 × 480, ce qui garde les plus grandes cellules nettes sur un écran 2×. Ils sont régénérés une fois après la mise à jour et prennent plus d'espace disque ; voir [Aperçus et limites](#aperçus-et-limites).
- **Style de la grille.** La sélection est un anneau autour de l'aperçu, avec le titre surligné, à la place d'un cadre de carte teinté. Les aperçus sont posés juste au-dessus de leur légende, les métadonnées suivent un titre d'une ligne sans ligne vide, les ombres sont plus légères, et le curseur de taille a le même aspect en thème clair et en thème sombre.
- **Grilles denses.** La file des aperçus accepte plusieurs centaines de cartes visibles à la fois, ce que de petites cellules dans une grande fenêtre peuvent atteindre, et une grille de plus de 160 cartes montées se réorganise sans animation carte par carte.

Fichiers modifiés : `grid.js`, `grid.css`, `model.js`, `thumbnails.js`, `prefs.js`, `manifest.json`, le README et les tests du dossier `tests/`. L'apparence d'origine de la version 0.1.10 est visible dans [docs/images/ZoteroThumbLibrary.png](docs/images/ZoteroThumbLibrary.png).

Un pincement physique au trackpad ne faisait pas partie des vérifications automatisées : elles ont envoyé à la grille les événements Ctrl+molette que le moteur de Zotero produit pour un pincement.

La présente traduction française, `README.fr.md`, a été ajoutée le 21 décembre 2026.

### Version 0.3.0

La version 0.3.0 modifie la version 0.2.0 de ce fork. Toutes ses modifications ont été faites le 21 décembre 2026.

- **Interface en français.** Les libellés, les infobulles, la barre d'aide et les menus du plugin sont en français quand la langue de Zotero est le français, et en anglais pour toutes les autres langues. Les textes sont dans le nouveau fichier `strings.js`.
- **Commande de tri.** Un bouton de la barre d'outils de la grille affiche le champ et le sens du tri de la liste de documents de Zotero, et son menu trie cette liste : la grille et la liste sont donc toujours d'accord, et le choix est enregistré avec les réglages de colonnes de Zotero. Sur un profil qui n'a pas encore de réglages de colonnes enregistrés, le plugin enregistre d'abord les deux colonnes concernées, comme le fait le menu des colonnes de Zotero, car sinon Zotero oublie le sens du tri.
- **Page d'aperçu.** Un sous-menu **Page d'aperçu**, à la fin du menu des documents de Zotero, choisit la page de PDF affichée sur une carte, avec un retour à la première page. La page est enregistrée dans la nouvelle préférence `extensions.zotero.libraryIconView.previewPages` et fait partie de la clé de cache.
- **Cartes sans aperçu.** Une note affiche son texte. Les autres cartes nomment la nature du document et la raison, comme indiqué dans [Aperçus et limites](#aperçus-et-limites). Les captures web sont libellées et ne sont pas rendues.
- **Limite du cache.** Le nombre d'aperçus en cache est la nouvelle préférence `extensions.zotero.libraryIconView.cacheLimit`, de 100 à 20 000 et de 2 000 par défaut, appliquée pendant que Zotero fonctionne.

Fichiers modifiés : `grid.js`, `grid.css`, `model.js`, `thumbnails.js`, `thumbnail-renderer.js`, `prefs.js`, `bootstrap.js`, `manifest.json`, `scripts/build.py`, le nouveau fichier `strings.js`, les deux fichiers README, les deux captures `docs/images/grid-titles.png` et `docs/images/grid-minimal.png`, et les tests du dossier `tests/`, dont les nouveaux `tests/strings.test.cjs` et `tests/grid-options.test.cjs`.

Ce que les vérifications de la version 0.3.0 ont couvert ou non : chaque point ci-dessus a été essayé dans un Zotero 10.0.11 sans fenêtre sous macOS, sur un profil jetable avec des fichiers de synthèse, en français et en anglais. Les clics droits étaient des événements de souris simulés, les menus ont été lus et actionnés par leurs éléments, car un Zotero sans fenêtre ne dessine pas les menus contextuels dans une capture, et la demande du numéro de page était la vraie boîte de dialogue de Zotero. Zotero 9 n'a pas été lancé, pas plus que Windows ou Linux.

## Construction et tests

Le code source complet du plugin est à la racine du dépôt. La construction se fait avec Python 3 et sa seule bibliothèque standard :

```sh
python3 scripts/build.py
```

Le script écrit dans `dist/` le fichier XPI, reproductible, et `SHA256SUMS.txt`. Ce dossier généré est ignoré par Git ; les installateurs et les sommes de contrôle sont distribués comme fichiers joints aux releases GitHub. Le paquet ne contient que les fichiers d'exécution et la licence, avec des dates et des permissions ZIP fixes. Depuis `dist/`, lancer `shasum -a 256 -c SHA256SUMS.txt` sous macOS vérifie le paquet.

Les tests, sans dépendance, se lancent avec Node :

```sh
node --test tests/*.test.cjs
```

Les tests couvrent les limites de mise en page pour les grandes bibliothèques, la sélection, le regroupement des pièces jointes, la réouverture de la fenêtre, le regroupement des événements de défilement, l'ancrage du zoom, la réutilisation de 2 000 éléments d'image, les limites et la libération des verrous d'images décodées, la réduction des animations, le glisser natif des documents, le dépôt de fichiers entrants et la délégation à l'import natif, les raccourcis de marqueurs colorés, la gestion de la touche Suppr et la continuité de la sélection, la transmission des raccourcis QuickLook, l'extraction des couvertures d'EPUB, le partage des tâches par pièce jointe, l'invalidation selon le fichier source, la limite de 2 000 fichiers sur disque, la récupération du cache, l'indépendance des lectures de cache pendant un rendu de PDF bloqué, la concurrence des moteurs de rendu et l'isolation des pannes par worker, les lectures par plages et leur annulation, la priorité à la zone visible, le défilement rapide, l'ordonnancement du moteur de rendu caché, les textes français et anglais, la commande de tri, la page d'aperçu et sa clé de cache, les libellés des cartes sans aperçu et la limite du cache.

La version actuelle comprend 170 tests portables, tous réussis. Ceux ajoutés en 0.3.0 couvrent le choix de la langue et ses règles de pluriel, la correspondance des textes français et anglais, le menu de tri, le tri par la liste de Zotero sur un profil avec et sans réglages de colonnes enregistrés, les vues à ordre fixe, le menu et la demande du numéro de page, les pages enregistrées et la page dans la clé de cache, les pages au-delà de la fin d'un fichier, la raison enregistrée pour chaque cas d'aperçu absent, le texte d'une carte de note, et les bornes de la limite du cache et son changement à chaud. Ceux ajoutés en 0.2.0 couvrent la mise en page sans légendes, les pas de zoom pour le pincement et pour le défilement avec modificateur, l'ancrage au pointeur à travers les changements de colonnes et au retour, les limites de taille, le bouton des titres et sa préférence enregistrée, les légendes et les infobulles des cartes, la taille d'aperçu de 800 pixels et la clé de cache, et la mise en file pour les grilles denses. Les tests de compatibilité couvrent les contextes à plusieurs collections, la détection de rafraîchissement au repos, les changements de collection pendant une suppression ou un import de fichiers, l'annulation du glisser natif et les droits sur les marqueurs. Les tests de dépôt de fichiers couvrent le ciblage natif des lignes, les modificateurs d'import, les glisser refusés ou internes, les changements de contexte, la gestion des erreurs et le nettoyage des écouteurs. Des vérifications antérieures dans un vrai Zotero ont exercé les événements de glisser des cartes sur le panneau natif des marqueurs, la sélection multiple, le retrait par ⌘-dépôt, la bascule des marqueurs colorés numérotés, l'ancrage de la sélection par plage et la protection des raccourcis en lecture seule.

`tests/file-drop-runtime-result.json` consigne les vérifications du paquet 0.1.10 dans Zotero 10.0.4 : imports dans une collection vide, octets enregistrés identiques et sources préservées, apparition des nouvelles cartes, pièces jointes déposées sur des cartes parentes, déplacement par ⌘, lien par ⌘⌥, et refus des cibles non prises en charge et des bibliothèques en lecture seule. `tests/runtime-file-drop.js` envoie des événements simulés de glisser de fichiers natifs dans un profil jetable protégé ; il n'automatise pas un geste du Finder. L'import de plusieurs fichiers n'a pas été testé en exécution, car le transfert construit par Gecko a refusé un second fichier natif. L'affichage de l'avertissement de lecture seule était neutralisé, tandis que la vérification native des droits restait active.

`tests/preview-performance-runtime-result.json` consigne les vérifications du paquet 0.1.7 par rapport à la 0.1.6, dans un Zotero 10.0.4 sans interface sous macOS. La génération de 96 petits PDF de synthèse distincts a pris **326,5 ms**, contre **5 450,2 ms** auparavant. Après le parcours de 220 pièces jointes, le retour en haut a affiché immédiatement les images décodées en cache, avec **zéro lecture de PNG par le plugin et zéro rendu de PDF**. Les aperçus en cache se sont aussi résolus pendant qu'un nouveau rendu de PDF était volontairement bloqué. Ce sont des mesures de temps sur des données de synthèse, pas une promesse pour des numérisations complexes ou des fichiers très vectoriels ; la vérification a porté sur le DOM réel et le moteur PDF.js, sans revue visuelle sur captures d'écran.

Ces compteurs antérieurs ne mesuraient ni les chargements d'images par le navigateur ni l'éviction des surfaces décodées. La sonde de non-régression de la 0.1.9, `tests/runtime-preview-rich.js`, compte aussi les créations d'éléments d'image, les événements de chargement d'image et les appels explicites de décodage, et applique une pression sur la mémoire après le parcours de 480 PDF contenant images et vecteurs. Elle compare séparément un et trois moteurs de rendu, ainsi que les lectures de la source pour un gros PDF de plusieurs pages. Les jeux d'essai peuvent être régénérés avec `tests/make-preview-runtime-fixtures.py` ; toutes les sondes d'intégration exigent un profil isolé, uniquement de synthèse, et ne doivent pas être lancées sur une bibliothèque personnelle.

`tests/preview-rich-runtime-result.json` consigne le résultat du paquet 0.1.9 : même élément d'image et pixels de canevas identiques après retour en arrière et pression sur la mémoire, sans nouveau chargement d'image, événement de décodage ou rendu de PDF. Les 480 verrous d'image conservés ont tous été libérés à l'arrêt. Le rendu de 96 PDF contenant images et vecteurs a pris **2,004 s avec trois moteurs contre 2,358 s avec un seul** ; la 0.1.8 prenait 2,394 s. Un PDF de 76,98 Mo n'a demandé que **6,33 Mo de lectures de la source**, en 19 ms contre 53 ms auparavant. Ce sont des mesures de synthèse sur une seule machine. L'ensemble de travail de 480 images tient dans le budget de pixels décodés ; le test n'implique pas que 2 000 images de taille maximale restent toutes verrouillées en même temps.

`tests/zotero10-runtime-result.json` consigne les vérifications de la 0.1.6 dans Zotero 10.0.4 : plusieurs collections et bibliothèques sélectionnées, attribution native de marqueurs avec annulation et rétablissement, annulation de la suppression et de la mise à la corbeille, aperçus de PDF et d'EPUB, réutilisation du cache, continuité du zoom, nettoyage du cycle de vie et redémarrage à froid. La copie de test de QuickLook, distincte, était limitée à Zotero 9 ; son intégration n'était donc pas activée dans le profil Zotero 10, et la transmission des raccourcis reste couverte par les tests portables.

Les fichiers `tests/runtime-zotero10-*.js` contiennent des vérifications d'intégration pour le banc de développement jetable et protégé, et pour ses jeux d'essai de synthèse. Ce ne sont pas des tests autonomes, et ils ne doivent pas être lancés sur une bibliothèque personnelle.

`tests/delete-runtime-result.json` consigne les vérifications de la touche Suppr de la 0.1.5 dans un profil Zotero jetable : confirmation native et annulation, sélection multiple, corbeille de la bibliothèque, retrait de la collection ou ⌘Suppr, protection contre la répétition et gestion de la lecture seule.

`tests/runtime-results.json` conserve la vérification des versions précédentes dans un vrai Zotero, avec un profil jetable et des fichiers de synthèse. Les vérifications comprenaient un PNG de première page décodé en **360 × 466**, la sélection native, le filtrage par collection, la recherche et les états vides, le changement de vue, le nettoyage à la désactivation et à la réactivation, la réouverture de la fenêtre principale et un redémarrage à froid de l'application. Ces vérifications en exécution ont inspecté le DOM réel et l'état de l'application ; aucune revue visuelle sur captures d'écran n'a été faite. Une vraie bibliothèque de 100 000 PDF n'a pas été chargée ; les limites pour les grandes bibliothèques ont été vérifiées par les tests portables du modèle.

## Publier une release

1. Fixer la version voulue dans `manifest.json`, mettre à jour le README, puis lancer les tests et la construction ci-dessus.
2. Vérifier l'installateur dans un profil Zotero jetable et conserver les résultats dans `tests/`.
3. Commiter et pousser les sources, puis créer un tag Git correspondant à la version du manifeste (par exemple `v0.1.6`) sur ce commit précis.
4. Créer un brouillon de release GitHub pour ce tag, ajouter les notes de version et joindre le XPI généré et `SHA256SUMS.txt`. Vérifier les fichiers joints avant de publier.

Le tag conserve les sources de la release ; ses fichiers joints fournissent le paquet installable. Les fichiers générés restent hors des commits.

## Références pour le développement

Ces pages sont en anglais.

- [Développement de plugins Zotero](https://www.zotero.org/support/dev/client_coding/plugin_development)
- [Migration des plugins vers Zotero 10](https://www.zotero.org/support/dev/zotero_10_for_developers)
- [Cycle de vie des plugins Zotero et points d'accroche du lecteur](https://www.zotero.org/support/dev/zotero_7_for_developers)
- [Code source de Zotero](https://github.com/zotero/zotero)
- [Code source du lecteur de Zotero](https://github.com/zotero/reader)
- [Spécification EPUB 3.3](https://www.w3.org/TR/epub-33/)

Licence : **AGPL-3.0-or-later**. Voir [LICENSE](LICENSE). Ce fork est une version modifiée de [gchapron/ZoteroThumbLibrary](https://github.com/gchapron/ZoteroThumbLibrary) ; il est distribué sous la même licence, avec son code source complet dans ce dépôt.
