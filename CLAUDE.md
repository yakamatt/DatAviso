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

## Règles par domaine

Le détail est dans `.claude/rules/`, chargé quand un fichier concerné est ouvert avec Read, Edit ou Write.
**Avant de modifier un fichier par le shell (`sed`, script) ou de décider sans ouvrir de fichier, lire d'abord la règle du domaine.**
Toute nouvelle consigne propre à un domaine s'ajoute dans sa règle, pas ici : ce fichier est relu à chaque requête.

| Règle | Contenu |
|---|---|
| `aviso.md` | Section « Intégration Aviso » : icônes, avis, liens, champs, suppression groupée |
| `administrateur.md` | Section « Mode administrateur » : code, champs désignés, badge |
| `apps-script.md` | Section « Apps Script » : redéploiement « Nouvelle version », revue, synthèses |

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
