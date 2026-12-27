---
paths:
  - "aviso.js"
  - "sgo.js"
  - "content.js"
  - "regles.js"
  - "options.*"
  - "nettoyage.*"
---

## Intégration Aviso

Les icônes s'insèrent dans la cellule « Dispositions réalisées », dans l'ordre fixe de
`AVISO_ORDER` :

`AVISO_ADD_CLASS` (grise, « + ») **ou** `AVISO_LOCAL_CLASS` (jaune, Clausier Personnel) →
`AVISO_EDIT_CLASS` (crayon jaune) → `AVISO_ADD_COMMUN_CLASS` (« + » bleu, mode administrateur, toute ligne à code sans
snippet commun, comme le « + » gris) **ou** `AVISO_ICON_CLASS` (bleue, Clausier Commun) →
`AVISO_EDIT_COMMUN_CLASS` (crayon bleu, mode administrateur seulement : modification directe) →
`AVISO_SITESECURITE_CLASS` → `AVISO_LEGIFRANCE_CLASS` → `AVISO_IMPORT_CLASS` (verte, DatAviso AI)

- Le « + » et l'icône jaune occupent la même place et ne coexistent jamais : le « + » n'apparaît
  que sans snippet personnel, même si un snippet commun existe.
- L'ordre tient parce que `placerIcone` pose chaque icône en `afterend` de la plus proche
  précédente déjà présente, jamais à une position absolue : les données arrivent dans un ordre
  quelconque. Une nouvelle icône s'ajoute dans `AVISO_ORDER`, pas par un enchaînement à la main.
- **Liens réglementaires** (`liensReglementairesLigne`) : une icône par source, chacune réglable par
  trame (`source<Trame><Source>`, `sourcesReglementaires()`, regles.js, lu par aviso.js et
  options.js). BUP reconnu au numéro « R.42xx-n » quelle que soit la trame, ERP au code, Habitation
  aux lignes « Art. N » d'une trame `SH-…` (`articlesHabParLigne`, arrêtée au premier titre
  « TRAVAUX », qui relève d'autres textes). HAND : Légifrance seul, un texte par partie de la trame (ligne de titre `data-level="1"`, rattachement par
  `data-level1`, `articlesHandParLigne`) : ERP 2017 (`sourceHandLegifrance`), logements 2015 et saisonniers
  2014 (`sourceHandHabLegifrance`), code du travail : lieux de travail 1994 (`sourceHandTravailLegifrance`). Jamais un « Art. N » rattaché au texte d'une autre partie.
- La corbeille (`AVISO_CLEAR_CLASS`) est hors de cet ordre : elle flotte au bord droit, sur
  **toutes** les lignes, y compris sans code de Référentiel.
- Quand une source change (`snippets`, `localSnippets`, `importedArticles`), `retirerIconesAviso`
  retire les icônes qui en dépendent et le scan les repose : elles capturent leur snippet à la pose.
- La fenêtre d'édition (crayon, « + ») vit dans un Shadow DOM et stoppe la propagation des
  évènements clavier et souris, pour qu'Aviso n'y réagisse pas.
- Les lignes se chargent en AJAX → `MutationObserver` + `scheduleAvisoScan()` (debounce 150 ms).
  Toute icône doit donc être **idempotente** (`if (container.querySelector(...)) return;`).
- **Piège d'affichage** : le `<textarea class="verification">` et le `<div class="verification">`
  partagent le même id. Après écriture, **recopier** la valeur complète du textarea dans le div,
  ne jamais y concaténer — Aviso resynchronise déjà sur `change`, un ajout afficherait un doublon.
- Les infobulles natives ne défilent pas : prévisualisation tronquée à 700 caractères
  (`tronquerPourInfobulle`). Le texte **inséré** n'est jamais tronqué.
- Après écriture, `ajusterHauteurAviso` agrandit le champ (jamais il ne le rapetisse), plafonné
  à 60 % de la fenêtre. Un élément masqué ne se mesure pas : le textarea se réajuste au `focus`.
- **Liens d'affaire** (`scanLiensAffaire`, appelé par chaque scan) : SGO, SharePoint et
  Explorateur (`search-ms:`, Windows seulement, sur `C:\Users\` : l'Explorateur ne développe pas
  `%USERPROFILE%` dans ce protocole, essayé et abandonné en v2.20.1) à partir du numéro avant « / ». Liste : dans `td.std_links`, empilées après la loupe, avec ses classes `btn btn-primary`
  (couleurs identiques par construction), libellés en texte de 11 px. `disposerLiensListe` les
  pose hors du flux (position absolue) pour ne pas grandir la ligne, ne réserve que la largeur
  (padding-right), et les range côte à côte si la ligne est trop basse. Barre : 22 px, blanc. Barre bleue : numéro lu dans `#cur_plan_aff`, liens à gauche
  de `#metier_header_selector`, dont le parent est en flex `row-reverse` — le côté d'insertion
  suit le sens réel d'affichage. Repli après `#cur_plan_aff` si le sélecteur est absent.
  Un réglage par lien (`lienSgo`, `lienSharepoint`, `lienExplorateur`, actifs par défaut).
- **Champ « Remarque »** : un éditeur TinyMCE dans une iframe sans `src`, que Chrome n'injecte
  pas et que TinyMCE remplit par `document.write` (qui efface les listeners et donne à l'iframe
  l'URL de la page). `lierEditeurRiche` y branche depuis la page parente le listener de saisie,
  rebranché au scan, au survol et au focus. Le critère est l'**attribut** `src` absent, jamais
  l'URL du document. Ne pas ajouter `match_about_blank` : l'expansion s'y ferait deux fois.
- **Boutons d'avis et de conformité** (`scanSelecteursAvis`, appelé par chaque scan) : une
  rangée posée juste avant chaque `<select>` reconnu, qu'elle pilote (`input` + `change`, comme
  un choix à la main) et dont elle suit l'état ; le menu fait foi. Relevé sur Aviso :
  `td.remarques > #show_avis > select[name="verification[<id>][avis_id]"]`, options
  `[Aucun]`, `Favorable` (1), `Observations` (2, **au pluriel** — une comparaison exacte à
  « Observation » a laissé la v2.28.0 sans aucun bouton), `Hors mission` (5), `A préciser` (28),
  `Sans Objet` (29). Familles dans `MENUS_AVIS`, reconnues à deux options propres comparées par
  `cleAvis` (sans accents, ponctuation ni pluriel). Réglage unique `modeAvis` (`modeAvis()`, regles.js,
  lu par aviso.js et options.js) : `'boutons'` par défaut (rangée posée, menu masqué) ou
  `'menu'` (menu d'origine, aucun bouton) — jamais de menu masqué sans boutons. Les anciennes clés
  `boutonsAvis` / `masquerMenusAvis` (v2.29–2.31) ne servent plus qu'à reprendre un ancien
  réglage. Aucune rangée sur les chemins de `PAGES_SANS_BOUTONS_AVIS` (validation de plan,
  `/verifications/edit/`, #110), quel que soit le réglage : ses menus ne sont pas des avis de ligne. Un menu masqué porte `data-dataviso-menu-masque`, seul critère pour le réafficher.
  La règle « jamais de menu masqué sans boutons » vaut aussi pour les options : une rangée est
  liée au jeu d'options sur lequel elle a été construite (`signatureOptions`) et reconstruite dès
  qu'il change ; si aucune option n'est utilisable, le menu d'origine reste visible. Aviso remplit
  parfois ces menus par AJAX après le premier scan, et masquer un menu sans bouton prive la ligne
  de tout moyen de choisir. Un bouton retient la **valeur** de son option, jamais l'option
  elle-même, et la retrouve au clic : les options peuvent être remplacées sans que le `<select>`
  le soit, et une référence gardée colorait le bouton sans rien enregistrer. Le menu n'est écouté
  qu'une fois (`ecouterMenuAvis`, `menusEcoutes`) : il survit à sa rangée, et un écouteur par
  rangée s'y accumulerait.
  Couleur et abrégé d'un avis vont par paire dans `AVIS_STYLES` ; un avis absent s'affiche en gris
  avec le libellé d'Aviso. La famille d'un menu est retenue par menu (`famillesMenus`), la
  signature de ses options pour clé et non le menu seul — sinon un menu encore vide resterait
  classé « pas un menu d'avis » pour toujours.
  Place des liens `#open_remarques_pa` et `#open_clausier` (`elargirConteneurAvis`) : quand le
  menu est masqué, `#show_avis` (50 % de la cellule) prend `min-width: max-content` et
  `#rmq_buttons_tpl` (28 %) `width: auto`. Les liens se placent alors à la suite des boutons ou
  passent d'eux-mêmes à la ligne : c'est la mise en page qui les écarte, **sans mesure ni
  déplacement**. L'ancien replacement mesuré (`ajusterLiensRemarques`, v2.32.1–2.33.2) ratait les
  liens qu'Aviso affiche après le scan (simple changement de style, invisible au
  `MutationObserver`, qui ne suit que `childList`) et les lignes sans « Descendre l'avis » (#115).
  L'élargissement suit le masquage du menu (`masquerMenuAvis` / `demasquerMenuAvis`), marqué par
  `data-dataviso-avis-elargi`, seul critère pour rendre ces styles à Aviso.
- **Bouton de nettoyage du CCTP** (`scanBoutonNettoyage`, #139) : cadre principal seulement, sur les chemins de `PAGES_NETTOYAGE`, posé après l'ancre relevée (révision : `add_docs_from_pa` dans son `div.btn-group`, à défaut `.btn-documents-provisoires` ; provisoires : `#import_to_aviso_btn_prov` « Inclure les documents dans @VISO », en haut et en bas, à défaut « Ajout multiple »), classes `btn btn-primary` d'Aviso, `type="button"`. Sans ancre, flottant en bas à droite (Shadow DOM fermé), retiré dès qu'une ancre apparaît. Il n'ouvre que `nettoyage.html` (message `OUVRIR_NETTOYAGE`) : le choix de dossier reste à l'extension, jamais accordé au site. La page ne modifie **jamais** un fichier source : elle ne fait que lire la sélection, et crée un dossier neuf (permis dans la source, ignoré à la relecture).
- **Suppression groupée des documents provisoires** (`scanBoutonSuppressionProvisoires`, #183) : cadre principal, chemin `/documents_provisoires`, bouton `btn btn-danger` ajouté au bout de la barre de chaque `#import_to_aviso_btn_prov`, seulement s'il y a des liens `destroy`. Refait la requête rails-ujs de chaque ligne (POST `_method=delete` + `csrf-token`), limitée aux liens du tableau de même origine et de chemin `/documents_provisoires/destroy/` : seule suppression dans Aviso hors de la corbeille, irréversible, donc une confirmation avec le nombre, arrêt à la première erreur, rechargement.
- **Champ « Etendue mission »** (`elargirEtendueMission`, appelé par chaque scan, toute page d'Aviso, modifiable ou non : champ reconnu à la fin de son nom `[etendue_mission]` ou bloc qui suit le libellé « Etendue mission: » (`ETENDUE_MISSION_LIBELLE`, texte entier, pour ne pas prendre l'alerte de l'acte, #154) ; hauteur sur le `textarea` ou le `.form-control` du bloc) : bloc `.input-group` triplé (largeur d'origine lue au style calculé, retenue dans `data-dataviso-largeur-origine`), plafonné au bord droit de la fenêtre, puis hauteur portée à celle du texte (jamais réduite, sans plafond). La `.form-group` prend une marge droite négative du dépassement, sans quoi le bloc passe sous son libellé. Mesure reprise par `IntersectionObserver` (l'onglet s'ouvre sans mutation du DOM) et au `resize`.
- **Fenêtre « Reformulation de la remarque »** (`agrandirReformulation`, appelé par chaque scan, une fois par iframe `…_reformulation_ifr`, puis au `resize`) : la boîte `.ui-dialog` prend l'espace à droite de `#main-menu` (fixe, z-index 1000, passerait par-dessus) et sous `#main_bar`, 1 400 px au plus, centrée, z-index 111 (au-dessus du bouton fixe « Enregistrer » de la page, 110, qui masquait la croix) ; `max-height` du contenu levé ; chaque `.input-group` (350 px par Aviso) prend la ligne moins le libellé ; l'iframe (100 px par Aviso) la hauteur qui reste dans l'écran. Une seule fois par ouverture : la fenêtre reste déplaçable.
- **Compteur de relecture** (`scanRelecture`, appelé par chaque scan, #171) : pastille flottante en bas à gauche (Shadow DOM), cadre principal seulement, hors `PAGES_SANS_BOUTONS_AVIS`. États par `etatsRelecture` (regles.js, testé) : rattachement par `data-ref-id` et `data-level1…3`, un titre qui a des lignes filles n'est jamais « sans avis », un ancêtre en Sans objet / Hors mission couvre ses lignes. Lecture seule ; le surlignage passe par `animate()`, aucun style laissé. Un avis ou une saisie ne mutent pas le DOM : un écouteur `change` (capture, document) relance le scan.
- **Toute modification d'une page se désactive** (#225) : une nouvelle modification = un nom dans
  `MODIFICATIONS` (regles.js), sa case de même id dans une rubrique (`details.groupe`) de la carte « Modifications des pages web »
  (options.html), ses clés `reglage_modif_…_off` / `_on` et leurs libellés. Le code lit `MODIFS`
  (content.js, `null` tant que les réglages ne sont pas lus : rien n'est modifié avant). Désactivée,
  une icône ou un bouton est retiré par le scan suivant ; un style posé sur un élément d'Aviso
  reste jusqu'au rechargement. Une corbeille en attente d'annulation n'est jamais retirée.
