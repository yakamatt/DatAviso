# DatAviso

Extension Chrome **Manifest V3** d'expansion de texte, avec une intégration métier sur
l'application **Aviso** (contrôle technique bâtiment). Deux sources de snippets :

- le **Clausier Commun** : un Google Sheets partagé, lu par l'extension (clé `snippets`) ;
- le **Clausier Personnel** : propre à chaque utilisateur, dans `chrome.storage.local` (clé
  `localSnippets`). À déclencheur égal, il l'emporte au clavier (`rebuildActiveSnippets`). Une
  copie anonyme part dans l'onglet `Local_Snippets_Backup` du même classeur (voir Apps Script).

JavaScript natif, aucune dépendance, **aucune étape de build**. Pas de `node` sur cette machine :
la vérification est manuelle dans Chrome (`chrome://extensions` > « Charger l'extension non
empaquetée », puis ⟳ après chaque modification). Seules les règles pures (`regles.js`, `legifrance-articles.js`,
`imported-data.js`, fonctions de `Code.gs`) ont des tests : `tests/regles.test.js`, lancé par
`node --test tests/*.test.js` dans GitHub Actions (`.github/workflows/tests.yml`) à chaque push.
Le reste ne se vérifie qu'à la main : ne prétends jamais avoir « testé » ce que les tests ne
couvrent pas, dis ce que tu as vérifié et comment.

## Carte des fichiers

| Fichier | Rôle |
|---|---|
| `manifest.json` | MV3. La version y est la source de vérité, à monter avec le CHANGELOG |
| `content.js` | Sur toute page : expansion de texte, fenêtre d'édition d'un snippet (`ouvrirFenetreSnippet`, la seule, un mode par usage dans `FENETRE_MODES`), clic droit et champs désignés |
| `aviso.js` | Toute l'intégration Aviso (~2 000 lignes), chargée après content.js sur `aviso2.bureauveritas.com` seulement, dans la même portée. content.js ne l'appelle que par `surMajSource` : rien de propre à Aviso n'y retourne |
| `sgo.js` | Hauteur du champ « Commentaire » de la RMP de SGO (#224), chargé sur cette seule page. AngularJS : le champ arrive après le chargement, d'où le `MutationObserver` |
| `regles.js` | Règles pures partagées par content.js, aviso.js, options.js et popup.js, chargé en premier partout : codes de Référentiel (`extractRefCode`, `triggerToRefCode`), réglages « Modifications des pages web » (`MODIFICATIONS`, `modificationsActives`, `sourcesReglementaires`, `modeAvis`, `delaiExpansion`), expansion (`resolveContent`, `positionCurseur`, `snippetsActifs`, `trouverSnippet`), dates (`jourLocal`, `depuis`). Sans `chrome.*` : les tests le chargent sous Node |
| `imported-data.js` | Parseur des données « DatAviso AI » (fichier `.txt`) et import commun au popup et aux Paramètres (`enregistrerImportDataviso`) |
| `tests/regles.test.js` | Tests Node des règles pures (invariant 6 compris), hors du paquet du Store |
| `tests/donnees.test.js` | Tests Node de ce qui peut faire perdre des données : revue, sauvegarde et statistiques de `Code.gs` (faux onglet Sheets, limite de 50 000 caractères comprise), jeton administrateur, fichiers du Clausier Personnel, noms du nettoyage du CCTP |
| `clausier-fichiers.js` | Import/export du Clausier Personnel en `.xlsx` et `.csv`, zip et XML écrits à la main |
| `sitesecurite-articles.js` | Tables des articles ERP, Habitation et code du travail → URL sitesecurite.com |
| `legifrance-articles.js` | Tables des articles HAND, ERP, Habitation et code du travail → URL Légifrance (identifiants relevés, contrôlés par empreinte) |
| `background.js` | Service worker (charge `regles.js` par `importScripts`) : synchro Sheets, sauvegarde du Clausier Personnel, statistiques d'utilisation, ouverture du tutoriel, alarmes |
| `jetons.css` | Jetons communs (couleurs, polices, ombre, mode sombre) des quatre pages de l'extension, chargés avant la feuille de chaque page. Système visuel décrit dans `DESIGN.md` |
| `options.js/html/css` | Page Paramètres : état du Clausier Commun, Clausier Personnel, DatAviso AI, zone de test, carte « Modifications des pages web » (une case par modification, avis, liens), paramètres avancés repliés (dont l'activation du mode administrateur) |
| `statistiques.js/html/css` | Page de statistiques du mode administrateur, graphiques SVG écrits à la main |
| `popup.js/html/css` | Popup de l'icône : ligne d'état (snippets, synchro), lien du tutoriel, liens vers les deux clausiers, import DatAviso AI, formulaire de retour, partage |
| `nouveautes.js/html/css` | Nouveautés par version publiée (#91), ouvertes par le popup après une mise à jour (pastille rouge) ou par son lien |
| `tutoriel.js/html/css` | Tutoriel visuel sur une seule page (clausiers, puis ergonomie Aviso, #120) : maquettes HTML avec les vraies icônes, pas de captures d'écran |
| `nettoyage.js/html/css` | Nettoyage des fichiers du CCTP avant import Aviso (#139), ouvert seulement depuis Aviso (retiré du popup en v2.36.1) : dossier source lu par `<input webkitdirectory>` (File System Access refuse les fichiers OneDrive en ligne seulement, v2.36.2), copie renommée dans un dossier neuf choisi par `showDirectoryPicker` (aucune permission) |
| `partage.js` | Lien d'installation du Store à copier ou envoyer, utilisé par le popup |
| `google-apps-script/Code.gs` | Mini-API côté Sheets. **Copie de référence** : le code qui tourne vit dans l'éditeur Apps Script, ce fichier ne se déploie pas tout seul |

## Invariants — à ne jamais casser

Chacun vient d'un incident réel. Les commentaires du code expliquent le pourquoi : lis-les avant
de « simplifier ».

1. **Le Google Sheets fait autorité, et rien d'extérieur n'écrit dans l'onglet `Snippets`.**
   Depuis la v2.18.0, le « + » crée le snippet dans le Clausier Personnel. L'ajout de ligne par
   POST a été **retiré** (API v6, v2.23.1) : le script est ouvert à « N'importe quel utilisateur »
   et son adresse est publique (background.js, sur GitHub), un simple POST injectait un snippet
   chez tous les utilisateurs (un déclencheur `e` aurait remplacé chaque « e » tapé). Ne jamais
   rouvrir d'écriture publique vers `Snippets`. Deux voies d'écriture seulement dans cet onglet : le menu
   **Clausier > Appliquer les décisions**, lancé par le garant depuis le tableau, et le crayon
   et le « + » bleus d'Aviso (demandes admin `modifier`, v2.41.1, `ajouter`, v2.42.0, et
   `supprimer`, v2.44.0, choix du garant : sans revue). Tout remplacement ou suppression copie
   l'ancien texte dans `Historique`, et jamais s'il a changé depuis qu'il a été montré (revue
   préparée, fenêtre ouverte). `ajouter` ne crée qu'un déclencheur absent, « / » suivi d'au moins
   deux caractères sans espace (`/GN4`) : un code administrateur qui fuit peut réécrire ou
   supprimer des textes (tous gardés dans `Historique`), pas injecter un déclencheur « e ».
2. **`doPost` n'accepte que `backup`, `stats` et `admin`, chacun confiné à ses onglets.** Une version
   ancienne faisait `clearContents()` puis réécrivait : un POST vers un script non redéployé a
   réellement vidé le tableau (v2.15.0). `sauvegarderClausier_` met à jour une ligne par couple
   `Ref_User` + déclencheur dans `Local_Snippets_Backup`, `enregistrerStatistiques_` une ligne par
   `Ref_User` + date dans `Statistiques`, jamais ailleurs. `admin` (mode administrateur, v2.35.0)
   exige le code administrateur, dont le script ne garde qu'une empreinte (jamais dans
   l'extension, dont le code est public). Il lit, et écrit deux fois : la proposition du garant,
   par `sauvegarderClausier_` sous le `Ref_User` réservé `GARANT-ADMIN` (refusé à la sauvegarde
   publique), qui n'atteint `Snippets` que par la revue ; et `modifierClausierCommun_` /
   `ajouterClausierCommun_` (invariant 1) ; enfin `retenirChamp_` / `oublierChamp_`, dans l'onglet
   `Champs` seul (#193). **Tout texte d'utilisateur écrit dans
   une cellule passe par `texteBrut_`** : sans l'apostrophe qu'elle ajoute, Sheets lit « => voir
   plan » comme une formule (#ERROR!, texte perdu, puis propagé au Clausier Commun par la revue).
3. **Sonder avant d'écrire.** La sauvegarde fait un GET `?probe=backup`, les statistiques
   `?probe=stats`, et le POST n'est émis que si la signature revient. Un ancien script répond un
   tableau — `Array.isArray` le démasque.
4. **Une synchro ne remplace jamais des snippets par un tableau vide** (`pullFromSheet`). La copie
   locale est conservée et un bandeau s'affiche dans les Paramètres. La synchro ne touche jamais
   au Clausier Personnel.
5. **Rien n'est écrasé ni effacé dans Aviso sans un clic explicite.** Toute insertion s'ajoute à
   la suite du texte existant (`appendAvisoText`), y compris le report d'un snippet créé par le
   « + » (`reporterCreationDansAviso` n'ajoute que ce qui manque, jamais de remplacement). Le
   seul effacement de texte est la corbeille, et il s'annule (« Annuler l'effacement »). La
   seule suppression d'objets est celle des documents provisoires (#183), irréversible : clic,
   puis confirmation qui donne le nombre. Toute écriture
   dans une cellule passe par `ecrireAvisoValeur`.
6. **Même règle de code des deux côtés.** `extractRefCode` (regles.js) et `importedHeader`
   (imported-data.js) doivent calculer le code *à l'identique* : tous deux passent par
   `normalizeRefCode`, et `tests/regles.test.js` le vérifie sur des libellés réels (à compléter
   quand une nouvelle forme apparaît). Les désaccorder casse silencieusement toute reconnaissance
   des référentiels.
7. **Aucune permission que n'utilise pas une installation depuis le Store.** La v2.18.0 a été
   refusée pour `activeTab`, demandée mais jamais appelée. `host_permissions` liste les seuls
   hôtes contactés par `fetch` ; ajouter un hôte ou une API, c'est d'abord l'ajouter au manifeste
   et à la justification « Privacy practices » (README, section 6 d), et mettre à jour
   `PRIVACY.md`, la politique de confidentialité publiée sur le Store. `contextMenus` (v2.35.0)
   ne sert qu'au clic droit du mode administrateur : `majMenusAdmin` ne crée le menu qu'avec un
   code actif.
8. **Le Clausier Personnel ne se restaure que par l'export.** Il vit dans le navigateur, une
   désinstallation l'efface. La copie anonyme du Sheets n'est **jamais relue** par l'extension :
   c'est une matière pour enrichir le Clausier Commun, pas une sauvegarde. Elle reste
   désactivable (`sauvegardeClausier`), ne transmet ni nom ni adresse (`refUser` aléatoire dans
   `storage.sync`), et ne part qu'avec la synchro (empreintes `backupEmpreintes` : seul ce qui
   a changé est envoyé, un échec est retenté). Un import ne remplace jamais un snippet existant sans accord (fenêtre
   de conflit), et n'écrit rien avant la fin.
9. **Les statistiques ne comptent que la nature d'un usage.** Une clé de `STATS_CLES`
   (background.js) par fonction, jamais un texte, une adresse, un déclencheur ni une donnée
   d'Aviso. Tout passe par le message `STAT` et la file `fileStats`, sous réserve de
   `statistiquesUtilisation`. L'envoi porte les **totaux** du jour et le script remplace la ligne
   (`Ref_User` + date) : ne jamais envoyer d'écart, un renvoi compterait double. Une nouvelle
   fonction comptée = une clé dans `STATS_CLES`, un libellé dans `STATS_LIBELLES` (Code.gs), et
   la liste de PRIVACY.md si sa nature change.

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

## Mode administrateur

Réservé au garant (#119). Code défini par le menu **Clausier > Définir le code administrateur**,
saisi dans Paramètres avancés, retenu dans `storage.local` (`adminCode`, ce poste seulement) et
présenté à chaque demande `admin` dans le corps du POST, après la sonde `?probe=admin`. Seul un
code **refusé** est oublié (`refuse`), jamais un blocage temporaire (10 essais / 15 min, pour tous).
- Les pages de l'extension seules envoient le message `ADMIN` ; le script de contenu n'a droit qu'à
  `proposer`, `modifier`, `ajouter`, `supprimer`, `champ` et `oublier-champ`, avec le jeton à usage unique remis à un vrai clic (`storage.session`).
- Badge : un seul texte, une seule couleur dans Chrome. Total, rouge s'il y a une installation
  nouvelle, sinon jaune ; détail dans l'infobulle et le popup. Installation = premier jour de
  `Statistiques` d'un `Ref_User` ; « Vu » retient la date (`adminDepuis`) et les refs du jour.
- Champs désignés (#193) : onglet `Champs` du Sheets (page, sélecteur, déclencheurs), écrit par les
  demandes `champ` / `oublier-champ`, lu par tous (`?champs=1`, à chaque `pullFromSheet`, clé
  `champsCommuns`) ; la rangée s'affiche chez tous, le ✕ chez le garant seul. Les anciens
  `champsRetenus` (storage.local, avant v2.43.0) ne s'affichent plus qu'au garant. Page = origine + chemin,
  sélecteur unique (`selecteurDuChamp`). Icônes d'Aviso par déclencheur (« + » gris ou jaune, puis
  bleue), en SVG écrit dans content.js (`ICONE_CHAMP_*`) : rendre les fichiers d'icônes « web
  accessible » à tous les sites laisserait toute page détecter l'extension. Shadow DOM sur `<body>`, position absolue,
  jamais dans la mise en page du site ; un clic **ajoute** à la fin (`ajouterAuChamp`), jamais de
  remplacement. Observateur et minuterie seulement sur une page qui a des champs retenus.
- Issue GitHub au clic droit (`urlNouvelleIssue`, regles.js) : ouvre le formulaire prérempli, jamais
  d'appel à l'API ni de jeton GitHub dans l'extension. Le dépôt est public : adresse sans paramètres,
  jamais la valeur ni le texte de l'élément cliqué.
- Revue en attente (`propositionsEnAttente_`) : même filtre que `preparerRevue`, moins ce qui est
  déjà dans l'onglet `Revue`.

## Apps Script

`API_VERSION` dans `Code.gs` (v8 aujourd'hui) est la poignée de main avec l'extension. Après
**toute** modification : Déployer > Gérer les déploiements > crayon > **« Nouvelle version »**.
Choisir « Version la plus récente » laisse l'ancien code en service — c'est l'erreur classique, le
guide complet est en commentaire en tête de `Code.gs`.

Le menu **Clausier** (`onOpen`, `preparerRevue`, `appliquerDecisions`) s'exécute dans le tableau
avec le code enregistré, sans redéploiement. Il rapproche les déclencheurs par `cleDeclencheur_`
(casse, espaces et préfixe ignorés) ; les onglets du garant (`Local_Snippets_Backup`,
`Statistiques`, `Historique`, `Revue_Traités`) restent masqués — masquer n'est pas protéger.
Une variante qui ferait dépasser une cellule est écartée de la revue et signalée (`variantesQuiTiennent_`) :
jamais de `clear()` avant d'être sûr que l'écriture passera. Régénérer la revue reporte décisions et « Texte final » retouchés (`lireRevueEnCours_`, colonnes
lues par nom) : le travail du garant ne se perd jamais sans confirmation.
Les synthèses hebdomadaire et mensuelle (`syntheseStatistiques_`, totaux de
`STATS_REGROUPEMENTS` en tête) lisent `Statistiques`, dont les lignes de plus de 24 mois sont
purgées au plus une fois par jour, au fil des envois (`purgerStatistiques_`).

Quand tu touches au contrat du POST, prévois toujours le script resté en version précédente :
**dégrader, jamais casser** (la ligne se crée sans contenu, le tableau s'ouvre quand même).

## Tutoriel

- Ouvert par `chrome.runtime.onInstalled` (background.js) **à l'installation initiale seulement**
  (`reason === 'install'`), jamais à une mise à jour. Ensuite, seul le lien « 🎓 Tutoriel » du
  popup l'ouvre.
- **À chaque version destinée au Chrome Web Store, mettre le tutoriel à jour** avec ce qui change
  pour l'utilisateur (étapes, maquettes, icônes), pour les nouveaux utilisateurs et ceux qui le
  rouvrent.

## Nouveautés

- `nouveautes.html` (#91) : une section `data-version` par version publiée sur le Store qui change
  quelque chose pour l'utilisateur, la plus récente en tête. Chaque nouveauté : un titre et une maquette, **sans texte** (choix du garant), maquettes comme le tutoriel (classes
  de `tutoriel.css`). Rien du mode administrateur, aucune version sans nouveauté visible.
- **À chaque « push store » d'une version qui change quelque chose pour l'utilisateur** : proposer
  sa section au garant, qui valide le texte, et remonter `VERSION_NOUVEAUTES` (regles.js) à cette
  version (un test vérifie qu'elle n'est pas plus ancienne que la première section ; la v2.55.0,
  qui apporte la page, n'y a pas de section). Sans nouveauté visible, ne toucher
  ni l'une ni l'autre : la mise à jour n'allume alors rien.
- Pastille : `onInstalled` (`reason === 'update'`, jamais à l'installation) pose `nouveautesNonVues`
  si `nouveautesAMontrer(previousVersion)`. Elle partage le badge du mode administrateur
  (`afficherBadgeAdmin`, compte 1, rouge). L'ouverture du popup l'éteint (`NOUVEAUTES_VUES`) et
  ouvre la page à sa place, une seule fois.

## Travailler depuis une issue

Le suivi se fait sur le GitHub Project <https://github.com/users/yakamatt/projects/1>, lié au
dépôt. Champs : **Status** (`Idée` → `À faire` → `En cours` → `En revue` → `Fusionné (main)` →
`Publié (Store)` — les deux derniers sont distincts, le Store ajoute le zip, la revue Google et la
mise à jour du tutoriel), **Nature** (`Fonctionnalité`, `Correctif`, `Doc`, `Store / Conformité`)
et **Version cible**, qui groupe ce qui part dans un même envoi.

- **Une session par issue.** Elle s'ouvre sur le numéro : lire l'issue avec `gh issue view`, pas
  attendre que son contenu soit collé.
- **« Ne code rien » ouvre une phase de réflexion** : rendre les options et leurs conséquences,
  sans toucher aux fichiers. Sans cette mention, la demande est à traiter.
- **Une issue dont le corps ne dit pas ce qui est attendu** (ou qui décrit l'état actuel sans
  demander de changement) n'est pas prête : le travail de la session est alors de la transformer
  en demande exploitable, pas de devenir ce qu'elle ne dit pas.
- **La conclusion retourne dans l'issue** avant la fin de la session — décision, options
  écartées, et pourquoi. Le contexte d'une session disparaît ; l'issue est ce qui reste, et c'est
  d'elle que repartira la suivante.
- **Déplacer la carte** quand l'état change, et la rattacher au projet si elle n'y est pas
  (`gh project item-add 1 --owner yakamatt --url <issue>`).
- Une issue qui se découpe devient des **sous-issues** (`gh issue create --parent <n>`), pas une
  liste de cases dans le corps : la progression du parent se calcule alors toute seule.

## Conventions de travail

- **Deux ordres, exécutés sans redemander.** Sans l'un d'eux, ne rien pousser.
  - **« push gh »** : commit, push, PR vers `main`, fusion (`gh pr merge --merge --delete-branch`).
    Fusionner seulement ce qui a été vérifié, et dire ce qui ne l'a pas été. Si `Code.gs` a
    changé, rappeler le redéploiement « Nouvelle version » (section Apps Script).
  - **« push store »** : d'abord « push gh » si le travail n'est pas sur `main`, puis, depuis
    `main`, le zip du paquet seul (`zip -r … manifest.json *.js *.html *.css icons -x '*.DS_Store'`,
    soit 43 entrées depuis la v2.59.0 (`sgo.js`), dossier `icons/` compris) dans `dist/` et le dossier `../Chrome store/`, nommé
    `snippet-expander-vX.Y.Z.zip`. Puis, par **Claude in Chrome** dans le Chrome de l'utilisateur
    (déjà connecté au Developer Dashboard) : fiche de l'extension > Package > envoi du zip,
    contrôle que la version affichée est la nouvelle, **Submit for review**. Avant : vérifier que
    cette version n'est pas déjà en ligne ou en revue (sinon le dire, ne rien envoyer) et que le
    tutoriel est à jour (section Tutoriel). Si le sélecteur de fichier ne se remplit pas par
    l'extension, ou si Google redemande mot de passe ou code, s'arrêter et laisser l'utilisateur
    faire ce geste. Les textes de la fiche et les « Privacy practices » ne changent que sur sa
    demande.
- Branches : `feature/...` ou `fix/...`, en français, kebab-case.
- Messages de commit **en français**, sujet à l'impératif, corps qui explique *pourquoi* et quel
  problème observé est corrigé — pas la liste des lignes changées.
- Une fonctionnalité = version `manifest.json` + entrée CHANGELOG + README si le comportement
  visible change. Les trois ensemble, dans le même commit.
- **Toute nouvelle action de l'utilisateur dans l'extension est comptée dès sa création**, dans
  le même commit : clic sur une icône, un bouton ou un lien, case ou réglage des Paramètres,
  import, export, ouverture d'une page… Seul le Google Sheets en est exclu (menu Clausier du
  garant, édition du tableau). Une action sans compteur ne se mesure jamais : on ne sait pas si
  elle sert. Pour chacune, sous l'invariant 9 (la nature de l'usage, jamais une donnée — ni
  l'avis choisi, ni un texte, ni la valeur d'un réglage autre que son sens) :
  - l'appel `compterUsage('<cle>')` au moment de l'action (content.js, aviso.js, options.js, popup.js) ;
  - la clé dans `STATS_CLES` (background.js), sans quoi elle est ignorée en silence ;
  - son libellé dans `STATS_LIBELLES` (Code.gs ; un test le vérifie : les clés sans libellé sont
    plafonnées à 40, `STATS_COLONNES_INCONNUES_MAX`), et dans `STATS_REGROUPEMENTS` si elle mérite
    une colonne en tête de synthèse ;
  - le rappel « recopier `Code.gs` et enregistrer » dans le CHANGELOG et au « push gh » ;
  - PRIVACY.md si la nature des données comptées change.
  Une case de réglage se compte dans ses deux sens, en deux clés (`…_off`, `…_on`), en
  l'ajoutant au tableau des cases d'options.js ; un choix exclusif (boutons radio), une clé par
  option (`reglage_mode_avis_boutons`, `…_menu`). Exception : la case des statistiques ne compte
  que sa réactivation (désactiver, c'est refuser d'être compté).
- `.DS_Store` et `dist/` sont ignorés. Ne jamais les committer.
- Code et commentaires en français, comme l'existant.

## Piège de synchronisation

**Ne pas éditer un fichier via l'interface GitHub pendant qu'une branche locale est ouverte
dessus.** La v2.17.0 a ainsi été écrite deux fois en parallèle (PR #47 en ligne, commit local) :
deux commits frères du même parent, conflit, et le risque de garder la moitié de chaque version.
En cas de divergence : comparer les arbres avec `git diff origin/main <branche>` avant de résoudre,
pour savoir lequel est un sur-ensemble de l'autre.
