# DatAviso — extension Chrome gratuite

Remplace automatiquement un texte court (ex: `;sig`) par un texte prédéfini, dans n'importe quel champ de texte du navigateur — **100% gratuit**. Les snippets viennent de deux sources : le **Clausier Commun**, un tableau Google Sheets partagé que l'extension lit sans jamais le modifier, et le **Clausier Personnel**, propre à chaque utilisateur et enregistré dans son navigateur.

## 1. Installer l'extension dans Chrome

1. Ouvrez `chrome://extensions`
2. Activez le **Mode développeur** (en haut à droite)
3. Cliquez sur **Charger l'extension non empaquetée**
4. Sélectionnez le dossier `snippet-expander` (celui qui contient `manifest.json`)
5. L'icône de l'extension apparaît dans la barre d'outils — **un clic dessus ouvre un petit menu** (voir section 2)
6. À la première installation, la page Options s'ouvre automatiquement avec une bannière 📌 vous invitant à épingler l'extension (clic sur le puzzle 🧩 en haut du navigateur, puis sur l'épingle à côté de DatAviso) pour l'avoir toujours sous la main

## 2. Utiliser l'extension

- À l'installation, un **tutoriel** visuel d'une seule page s'ouvre dans un onglet (les clausiers, les boutons Réglementation, la frappe d'un déclencheur, puis les liens d'affaire et la copie du numéro) ; le lien **"Tutoriel"** en haut du popup permet de le revoir.
- Après une mise à jour qui change quelque chose pour l'utilisateur, une **pastille rouge** s'allume sur l'icône de l'extension. Le clic sur l'icône l'éteint et ouvre la page **Nouveautés** : ce qui a changé, version publiée par version publiée, la plus récente en tête, un titre et une maquette par nouveauté. Le lien **"Nouveautés"**, en bas du popup à côté de la version, la rouvre.
- Cliquez sur l'icône de l'extension pour ouvrir le petit menu ("popup"). En tête, une ligne d'état : nombre de snippets communs et personnels, date de la dernière synchro du Clausier Commun (encadrée de rouge, avec un lien vers les Paramètres, si elle a échoué). Puis les deux clausiers dans la couleur de leur source : **"Modifier le Clausier Personnel"** en jaune (ouvre la page Paramètres sur cette section) et **"Consulter le Clausier Commun"** en sarcelle (ouvre le Google Sheets). Ensuite l'import **DatAviso AI** (en vert ; une fois un dossier chargé, le bouton annonce qu'un nouvel import le remplace). **Tutoriel** et **Paramètres** sont en tête, à droite du nom. En pied, une ligne par action rare : « Partager l’extension » : **Copier le lien** ou **Par e-mail** pour partager la fiche du Chrome Web Store avec vos collègues, **Donner mon avis** (formulaire de retour), puis la version installée et le lien **Nouveautés**. Le popup ne défile jamais : tout tient dans sa hauteur, mode administrateur compris.
- Un snippet a un **déclencheur** (ex: `;sig`, `/adresse`) et un **contenu**.
- Tapez le déclencheur dans n'importe quel champ (Gmail, formulaires web, réseaux sociaux, contenteditable, champ « Remarque » d'Aviso...) : après une courte temporisation (1 seconde par défaut, réglable), il se remplace par le contenu — les sauts de ligne et retours à la ligne sont respectés.
- Seule une **frappe au clavier** déclenche l'expansion (y compris coller avec Ctrl/Cmd+V) : un déclencheur collé à la souris ou dicté reste tel quel, et une page ne peut pas faire développer un déclencheur à votre place pour lire le snippet (#124).
- **Deux clausiers** : à déclencheur égal, le snippet du **Clausier Personnel l'emporte** sur celui du Clausier Commun (voir section 2 ter).
- Placeholders disponibles : `{date}`, `{time}`, `{cursor}` (repositionne le curseur après expansion).
- **Clausier Commun en lecture seule** : ses snippets se créent, se modifient et se suppriment dans le tableau Google Sheets partagé (bouton "Consulter le Clausier Commun" du popup ou de la page Paramètres).
- **Mise à jour du Clausier Commun** : il se met à jour automatiquement en arrière-plan (fréquence réglable, toutes les heures par défaut — voir Paramètres avancés). En tête de la page Paramètres, une ligne d'état donne le nombre de snippets communs et la date de la dernière actualisation ; pour en forcer une immédiatement : "Actualiser maintenant", juste en dessous.
- **Zone de test** : sur la page Paramètres, un champ de texte libre permet de taper un déclencheur existant et de voir l'expansion se produire en direct — pratique pour vérifier que tout fonctionne sans avoir à ouvrir un autre site.
- **Intégration Aviso** : sur l'application Aviso, des icônes apparaissent automatiquement à côté de "Dispositions réalisées", selon le code du "Référentiel" de la ligne (ex: "GN 4"). De gauche à droite :
  - l'icône **jaune** **ajoute** le contenu du snippet du Clausier Personnel, et l'affiche au survol pour le relire avant de cliquer. Le **crayon jaune** à sa droite ouvre une fenêtre d'édition par-dessus la page pour le modifier ou le supprimer, sans quitter Aviso ;
  - à leur place, sur une ligne **sans** snippet personnel, l'icône **"+"** (grise) crée ce snippet : la fenêtre d'édition s'ouvre avec un déclencheur qui reprend le Référentiel (`/GN13`) et un contenu prérempli avec **le texte déjà saisi dans "Dispositions réalisées"**. Une fois le snippet enregistré, il est **ajouté aussitôt à la cellule**, sans doublon : tout le snippet si la cellule était vide, ou seulement la suite si vous avez complété le texte prérempli (rien si vous l'avez réécrit). Le "+" laisse ensuite la place à l'icône jaune et au crayon ;
  - l'icône **bleue** **ajoute** le contenu du snippet du Clausier Commun, avec le même aperçu au survol. Elle n'apparaît que si le code correspond au déclencheur d'un snippet du Google Sheets ;
  - les **liens réglementaires** ouvrent dans un nouvel onglet l'article de la ligne, sur **sitesecurite.com** et sur **Légifrance**, deux icônes côte à côte. Ils s'affichent dès que la ligne désigne un article connu, **y compris sur les lignes sans snippet** — consulter le texte reste utile quand il n'y a rien à insérer. Trames couvertes (tables dans `sitesecurite-articles.js` et `legifrance-articles.js`) :
    - **ERP** (SEI-…) : règlement de sécurité du 25 juin 1980, reconnu au code d'article (`GN 4`, `CH 12-1`). Le 1er juin 2027, les liens Légifrance des articles modifiés ou créés par l'arrêté du 19 février 2026 passent d'eux-mêmes à la nouvelle rédaction ;
    - **Habitation** (SH-IN, SH-EL, SH-TB…) : arrêté du 31 janvier 1986, lignes « Art. N » (`Art. 29 bis`, `Art. 78-1`). Les parties « TRAVAUX… » de SH-IN, qui relèvent d'autres textes, n'ont pas de lien ;
    - **BUP incendie** : code du travail, lignes `R.4216-…` et `R.4227-…`, quelle que soit la trame ; une ligne qui cite aussi l'arrêté du 5 août 1992 renvoie à l'article R. Les lignes `R.144-…` (code de la construction, BUP dont l'autorisation d'urbanisme est déposée à compter du 1er janvier 2027) sont reconnues de la même façon ;
    - **BUP accessibilité** : code du travail, lignes `R.4214-26` à `R.4214-28`.

    Chaque source se règle par trame dans les Paramètres, carte « Modifications des pages web » > Liens réglementaires (toutes actives par défaut). Sur la trame **HAND** (accessibilité des personnes handicapées), le lien Légifrance ouvre l'article du texte de la partie où se trouve la rubrique : ERP neufs, arrêté du 20 avril 2017 (`Art. 7.1` ouvre l'article 7-1) ; logements neufs, arrêté du 24 décembre 2015 (`Art. 6.1` ouvre l'article 6) ; logements à occupation temporaire ou saisonnière, arrêté du 14 mars 2014 ; code du travail, arrêté du 27 juin 1994 (lieux de travail). Une case pour les ERP, une pour les deux parties logements, une pour les lieux de travail ;
  - l'icône **verte** ajoute les données **DatAviso AI** de cet article (voir ci-dessous), et affiche au survol le texte qui sera inséré. Elle n'apparaît que si un article importé porte le même code.

  Au-dessus du **menu déroulant d'avis** (Aucun, Favorable, Observation, Hors mission, À préciser, Sans objet), une rangée de **boutons colorés**, aux libellés abrégés pour tenir sur une ligne (Aucun, Fav., Obs., H.M., À préc., S.O. ; libellé complet au survol), choisit l'avis d'un clic : Favorable en vert, Observation en orange, À préciser en bleu, les autres en gris. Le bouton de l'avis en cours est plein. Le menu fait foi : les boutons le pilotent et suivent son état. Les menus de **conformité** (Aucun, Conforme, Non conforme, Hors mission, Sans objet) reçoivent la même rangée : Conf. en vert, Non conf. en orange, les autres en gris. De même sur les attestations HAND (Aucun, Réglementaire, Non Réglementaire, Sans objet, Hors mission) : Régl. en vert, Non régl. en orange. Par défaut, les boutons **remplacent** le menu, qui est masqué (il reste dans la page et Aviso enregistre l'avis comme avant). Paramètres, carte « Modifications des pages web » > Avis et conformité, permet de revenir au menu déroulant d'origine, sans bouton. Sur la page de validation de plan (adresses en `/verifications/edit/`), les menus restent toujours ceux d'Aviso.

  Au bord droit de la cellule, une **corbeille** (visible dès que la cellule contient du texte, sur toutes les lignes) efface son contenu d'un clic. Elle devient aussitôt un bouton **"Annuler l'effacement"**, qui remet le texte tant que la cellule est restée vide.

  Toute insertion s'ajoute à la suite du texte existant, sans jamais l'écraser, et le champ s'agrandit pour montrer tout le texte inséré (jusqu'à 60 % de la hauteur de la fenêtre, avec défilement au-delà). L'intégration est toujours active sur Aviso et sans effet sur les autres sites.

- **Liens vers l'affaire** : à partir du numéro d'affaire (`29462057`, ou 7 chiffres pour les plus anciennes), trois petites icônes, « SGO », « ShP » et « C:\ », ouvrent :
  - **SGO** : la fiche de l'affaire, dans un nouvel onglet ;
  - **SharePoint** : une recherche du numéro, dans un nouvel onglet ;
  - **l'Explorateur Windows** : une recherche des fichiers et dossiers de `C:\Users\` (qui contient le dossier « Bureau Veritas » de chacun) contenant le numéro (Windows uniquement, l'icône n'apparaît pas sur Mac). Chrome demande d'abord « Ouvrir Explorateur Windows ? », autorisable une fois pour toutes.

  Elles apparaissent sur la liste **Plans Affaires**, empilées à droite de la loupe de chaque ligne et dans le même style qu'elle (blanc sur fond bleu), et dans la **barre bleue** d'une affaire ouverte, à gauche du sélecteur « BTS ». Chacune se désactive dans les Paramètres, carte « Modifications des pages web » > Liens vers l'affaire.

  Un clic sur le titre de l'affaire dans la barre bleue copie le numéro d'affaire, et un message discret le confirme quelques secondes. Pendant une sélection à la souris (un double-clic sur le numéro, par exemple), le clic ne copie rien : la sélection se copie comme d'habitude, avec ⌘C ou Ctrl+C.

- **Champ « Etendue mission »** : partout dans Aviso (onglet « Détail du Plan d'Affaire » d'une affaire, onglet « Renseignements Généraux » d'un acte d'informations émis…), modifiable ou non, le champ est affiché trois fois plus large qu'Aviso ne le prévoit (dans la limite de la fenêtre), et assez haut pour montrer tout le texte déjà saisi, pour le lire sans défiler.
- **Fenêtre « Reformulation de la remarque »** (acte d'informations émis) : la fenêtre prend l'espace libre de l'écran, à droite du menu et sous la barre d'Aviso (1 400 px de large au plus, centrée), et la zone de saisie en occupe toute la largeur et la hauteur restante. Elle reste déplaçable.

- **SGO, champ « Commentaire » de la revue de mise en place (RMP)** : il fait 150 px de haut au moins et grandit avec son contenu, pour que le texte soit toujours visible en entier.

- **Compteur de relecture** : dans un rapport, une pastille en bas à gauche compte les lignes **sans avis** (menu sur « [Aucun] ») et **à compléter** (avis donné, « Dispositions réalisées » vide) ; un clic fait défiler jusqu'à la ligne suivante concernée, en boucle. Ne sont pas comptés : un titre de chapitre dont les lignes ont leur propre menu d'avis, une ligne d'un chapitre en « Sans objet » ou « Hors mission », et les dispositions vides de ces deux avis. Une ligne d'un chapitre replié mène au titre visible qui la précède. Lecture seule, rien n'est écrit dans Aviso.
- **Filtre par avis** : dans la barre du haut d'un rapport, un bouton par avis donné (« Fav. 118 », aux couleurs des boutons d'avis), aligné sur les boutons d'avis des lignes quand la largeur le permet. Un clic n'affiche que les lignes de cet avis, plusieurs boutons s'additionnent, un second clic relâche le bouton. Pendant le filtre, les titres de chapitre sans avis sont masqués. Rien n'est écrit dans Aviso, le filtre disparaît au rechargement.

- **Prépare les PDF avant import Aviso** : bouton dans la barre d'outils des pages de documents d'Aviso (il n'est pas dans le popup) : après « Copie Docs autre Plan d'affaire » sur la révision de documents (`/revision_documents/…`), après « Inclure les documents dans @VISO » sur les documents provisoires (`/documents_provisoires…`) ; flottant en bas à droite si ces boutons sont introuvables. La page qui s'ouvre demande le dossier des fichiers reçus (lu seulement, sous-dossiers compris ; Chrome demande de confirmer l'« importation », rien n'est envoyé ; les fichiers OneDrive en ligne seulement sont téléchargés au moment de la copie), propose de retirer la mention « reçu le AAAA-MM-JJ », de limiter chaque nom à 50 caractères (extension comprise et conservée) et de regrouper tous les sous-dossiers, montre chaque nom avant/après, puis **copie** les fichiers dans un nouveau dossier « DatAviso nettoyage AAAA-MM-JJ HHhMM » créé à l'endroit choisi (le dossier source lui-même est permis : rien d'existant n'y est modifié). Sans regroupement, les noms des sous-dossiers sont nettoyés de la même façon. Les doublons de nom prennent « (2) », « (3) »… Une fois la copie faite, la page nomme le dossier choisi et le dossier créé (Chrome ne donne pas de chemin complet), et « Copier le nom du dossier » permet de le retrouver par la recherche de l'Explorateur ou du Finder. Les fichiers d'origine ne sont jamais modifiés, et rien ne quitte l'ordinateur. Chrome refuse de choisir directement Téléchargements, Bureau ou Documents comme dossier de travail : prendre un sous-dossier, ou en créer un dans la fenêtre.
- **Retient le « Nombre par page » des listes d'Aviso** (Plans Affaires, documents provisoires…) : le dernier nombre choisi à la main est retenu sur ce poste, liste par liste, et remis à l'ouverture de la liste. Il suffit de choisir une autre valeur pour qu'elle soit retenue à son tour.
- **Supprimer tous les documents provisoires** : sur la page des documents provisoires (`/documents_provisoires…`), bouton rouge après « Inclure les documents dans @VISO », présent dès qu'il y a un document. Après une seule confirmation (avec le nombre), supprime un à un les documents affichés, par la même requête que le bouton rouge de chaque ligne d'Aviso, puis recharge la liste. Définitif ; arrêt à la première erreur.

## 2 bis. DatAviso AI — importer des données de dossier par article

Indépendamment des snippets, l'extension peut mémoriser des **données propres à un dossier**, article par article, pour les réinjecter dans Aviso. Ces données et les zones qui les gèrent sont regroupées sous le nom **DatAviso AI**.

**Format attendu** — un bloc par article, séparés par une ligne vide :

```
GN 12 — Justification des classements de comportement au feu
  Exigence      : Les constructeurs, propriétaires... doivent être en mesure de justifier [...]
  Travaux prévus: Néant — le dossier ne décrit aucun travaux relevant de cet article.
  Source        : —
  Statut        : Non renseigné
```

- La **ligne d'en-tête** donne le code de l'article (`GN 12` → `GN12`, la même normalisation que le Référentiel Aviso) et son titre. Le séparateur est un tiret, simple `-`, demi-cadratin `–` ou cadratin `—`. Les codes à suffixe sont acceptés (`CH 12-1` → `CH12-1`), et distincts de l'article de base (`CH 12`).
- **Les référentiels sans code d'article sont acceptés** : les missions solidité (trames LP et LE) listent des rubriques nommées plutôt que des articles. L'en-tête est alors le libellé seul, sur sa propre ligne, et le code en est déduit comme le fait Aviso, texte avant le premier `" - "` sinon le libellé entier, espaces retirés et majuscules :

```
Reconnaissance des sols
  Dispositions prévues : Assise déterminée selon le rapport de sol G2 AVP/PRO [...]
  Source               : LOT 02 p. 41 et p. 42
  Observation          : le rapport de sol n'est pas dans les pièces transmises.
```

- Un en-tête se reconnaît **à sa position** : colonne 0, quand les champs sont indentés. Un fichier d'import ne doit donc contenir **que des blocs**, sans bandeau ni titre de section, faute de quoi ces lignes seraient prises pour des en-têtes.
- Les **lignes de champ** sont de la forme `Libellé : valeur`. Les libellés ne sont pas figés dans le code : toute rubrique est reconnue, jusqu'à 80 caractères et sans point. Une valeur peut contenir des `:` (la découpe se fait au premier), et se poursuivre sur les lignes suivantes.
- **Aucune ligne n'est perdue** : une ligne qui ne ressemble pas à `Libellé : valeur` est rattachée au champ précédent, ou conservée telle quelle si elle ouvre le bloc. Tout le texte situé sous l'en-tête se retrouve donc dans l'article.

**Importer** : cliquez sur l'icône de l'extension, puis "📄 Importer un fichier .txt" dans "📥 DatAviso AI". Chaque import **remplace entièrement** les données précédentes. Le bouton "Effacer", à sa droite, vide tout après confirmation.

**Consulter / importer / supprimer** : page Paramètres, carte "DatAviso AI" — mêmes boutons d'import (.txt) et d'effacement que dans le popup. Le tableau est replié par défaut ("Afficher les articles"), et s'ouvre de lui-même dès qu'une recherche est saisie. Aperçu ligne par ligne, suppression article par article ou en bloc.

**Utiliser dans Aviso** : sur une ligne dont le Référentiel correspond à un article importé, une icône verte apparaît. La survoler affiche **le texte exact qui sera inséré** (tronqué à 700 caractères dans l'infobulle uniquement) ; un clic ajoute **tous ses champs** dans "Dispositions réalisées", à la suite du texte existant et **sans le titre de l'article** (la ligne Aviso porte déjà son Référentiel).

## 2 ter. Clausier Personnel — vos propres snippets

À côté du Clausier Commun partagé, chaque utilisateur peut tenir ses **propres snippets**, gérés depuis la carte "Clausier Personnel" de la page Paramètres (ou le bouton "Modifier le Clausier Personnel" du popup) :

- **Ajouter** avec le formulaire toujours visible en haut de la carte. **Modifier, supprimer** dans la liste, repliée par défaut ("Afficher les snippets") et ouverte d'elle-même dès qu'une recherche est saisie ; ou depuis Aviso (bouton "+" et crayon jaune, voir section 2).
- **Tout supprimer** : bouton en bas de la liste, après un message d'alerte qui rappelle que la suppression est définitive et invite à exporter d'abord.
- **Priorité** : au clavier, un snippet personnel remplace celui du Clausier Commun qui porte le même déclencheur. Sur Aviso, les deux restent disponibles, l'icône jaune pour le personnel, la bleue pour le commun.
- **Importer** un fichier `.xlsx` ou `.csv` : une ligne par snippet, colonnes `declencheur` et `contenu`, dans n'importe quel ordre. Des **modèles vierges** dans les deux formats se téléchargent depuis la même carte. Le `/` initial est ajouté s'il manque (`GN 4` devient `/GN 4`), et les lignes sans déclencheur ou sans contenu sont ignorées. Si un déclencheur existe déjà avec un autre contenu, l'import affiche les deux et demande **Remplacer**, **Ignorer**, **Remplacer tout**, **Ignorer tout** ou **Annuler l'import** — rien n'est enregistré avant la fin. Le format `.xls` (Excel 97-2003) n'est pas lu : enregistrez le fichier en `.xlsx` ou `.csv`.
- **Exporter** en `.xlsx` ou `.csv` (séparateur `;`, UTF-8, s'ouvre directement dans Excel).

⚠️ Le Clausier Personnel est enregistré **dans ce navigateur** (`chrome.storage.local`). Il est conservé lors des mises à jour de l'extension, mais **effacé si on la désinstalle**, et il ne se retrouve pas sur un autre ordinateur : exportez-le régulièrement, et importez l'export pour le transporter.

**Sauvegarde anonyme** (depuis la v2.21.0) : à chaque actualisation du Clausier Commun, les snippets personnels ajoutés ou modifiés sont copiés dans l'onglet `Local_Snippets_Backup` du Google Sheets (`trigger | content | Ref_User | Date`), pour enrichir le Clausier Commun. `Ref_User` est un identifiant aléatoire, sans nom ni adresse ; une seule ligne par utilisateur et par déclencheur, la dernière version remplaçant la précédente. Cette copie ne sert pas à restaurer : l'extension ne la relit jamais. Désactivable dans Paramètres avancés.

**Statistiques d'utilisation anonymes** (depuis la v2.22.0) : pour mesurer l'adoption et savoir quelles fonctions servent vraiment, l'extension compte combien de fois chaque fonction a servi (expansion au clavier selon le clausier, chaque icône Aviso, liens d'affaire, imports et exports, ouvertures du popup, des Paramètres, du tutoriel et des nouveautés) et envoie ces totaux, avec la synchro, dans l'onglet masqué `Statistiques` du Google Sheets : une ligne par `Ref_User` et par jour, avec la version, le nombre de snippets personnels et d'articles DatAviso AI. Jamais le texte tapé ou inséré, les pages visitées, les déclencheurs ni les données d'Aviso. Les jours envoyés sont oubliés par le navigateur ; le tableau les conserve 24 mois. Désactivable dans Paramètres avancés (les compteurs pas encore envoyés sont alors effacés).

## 3. Partage en temps réel avec une équipe (Google Sheets, gratuit)

À l'installation, l'extension importe automatiquement les snippets partagés par défaut (URL Google Sheets pré-configurée dans le code, synchro auto activée toutes les heures). Il n'y a pas d'interface pour changer cette URL depuis l'extension : pour utiliser votre propre Google Sheet, modifiez la constante `DEFAULT_WEBAPP_URL` dans `background.js` (voir étape c ci-dessous).

### a. Créer le Google Sheet
1. Créez un nouveau Google Sheet (sheets.new)
2. Renommez le premier onglet en `Snippets`
3. Ajoutez la ligne d'en-tête : `trigger | content` (la colonne `folder` des anciens tableaux n'est plus utilisée et peut être supprimée)

### b. Déployer le script gratuit (Google Apps Script)
1. Dans le Sheet : **Extensions > Apps Script**
2. Collez le contenu de `google-apps-script/Code.gs`
3. **Déployer > Nouveau déploiement > Application Web**
4. "Exécuter en tant que" : **Moi** — "Qui a accès" : **Tout le monde**
5. Déployez, autorisez les permissions, copiez l'**URL de l'application Web** (`.../exec`)

### c. Configurer l'extension
1. Ouvrez **Paramètres avancés > Tableau de référence** et renseignez les deux adresses :
   - **Adresse du tableau Google Sheets** : l'URL du Sheet lui-même (`https://docs.google.com/spreadsheets/d/.../edit`), utilisée pour l'ouvrir depuis l'extension
   - **Adresse de l'application Web** : l'URL `.../exec` obtenue à l'étape b, celle qui sert réellement les données

   (Les valeurs par défaut restent celles définies dans le code, `DEFAULT_WEBAPP_URL` et `DEFAULT_SHEET_URL` ; ces champs permettent d'en changer sans toucher aux fichiers.)
2. Ajustez si besoin la fréquence d'actualisation automatique dans **Paramètres avancés > Saisie et actualisation** (optionnel, toutes les heures par défaut)

⚠️ **Après toute modification de `Code.gs`**, redéployez : **Déployer > Gérer les déploiements > (crayon) > Version : "Nouvelle version" > Déployer**. Sans nouvelle version, l'URL `/exec` continue de servir l'ancien code.

Le code d'écriture de l'extension s'en protège : avant tout envoi, il interroge le script (`?probe=backup` pour la sauvegarde du Clausier Personnel, `?probe=stats` pour les statistiques) et n'envoie rien si la réponse ne le confirme pas. Cette vérification existe parce qu'une version antérieure de `Code.gs` réécrivait le tableau entier sur n'importe quel POST : un client récent parlant à un script ancien effaçait tous les snippets.

### d. Mise à jour des données
L'extension lit le Sheet à chaque récupération ("Actualiser maintenant" en tête de la page Paramètres, ou synchro automatique en arrière-plan) : les snippets du Clausier Commun sont alors **entièrement remplacés** par le contenu actuel du Sheet. Le Clausier Personnel n'est jamais touché par cette synchro.

**Depuis la v2.18.0, l'extension n'écrit plus dans l'onglet `Snippets`** : le bouton "+" d'Aviso crée le snippet dans le Clausier Personnel. Ses seules écritures sont la sauvegarde anonyme (onglet `Local_Snippets_Backup`, section 2 ter) et les statistiques d'utilisation (onglet `Statistiques`), créés par le script au premier envoi. Depuis la v2.23.1 (API v6), le script n'accepte plus aucun ajout de ligne par POST : son adresse étant publique, cet ajout permettait à n'importe qui d'injecter un snippet dans le Clausier Commun. Seul le menu du garant (section 3 e) modifie l'onglet `Snippets`. Tout texte d'utilisateur est écrit précédé d'une apostrophe invisible, pour que Sheets ne le transforme ni en formule (« => voir plan »), ni en nombre, ni en date.

**Garde-fou** : si le tableau distant revient vide alors que des snippets sont enregistrés localement, la synchro est refusée et la copie locale conservée — un bandeau d'alerte s'affiche alors dans la page Paramètres. Un tableau vidé par accident ne fait donc pas disparaître la dernière copie des snippets. Pour vider délibérément le tableau, supprimez d'abord les snippets locaux (ou réinstallez l'extension).

Pour ajouter, modifier ou supprimer un snippet du Clausier Commun : faites-le directement dans le Google Sheet (lien "Consulter le Clausier Commun" du popup ou de la page Paramètres), puis forcez l'actualisation pour récupérer le résultat sans attendre la synchro automatique.

### e. Revue du Clausier Commun à partir des sauvegardes (garant)
Le menu **Clausier** du Google Sheets (ajouté par `Code.gs`, visible des éditeurs du tableau) aide le garant du Clausier Commun à profiter des Clausiers Personnels sauvegardés :

1. **Clausier > Préparer la revue** remplit l'onglet `Revue`, une ligne par déclencheur, les plus partagés en premier :
   - 🆕 **Nouveau** : un déclencheur absent du Clausier Commun ;
   - ✏️ **Variante** : un déclencheur commun dont des utilisateurs ont écrit un autre texte. Un texte identique au texte commun n'est pas proposé.

   Les déclencheurs sont rapprochés sans tenir compte de la casse, des espaces ni du préfixe (`/gn4` = `/GN4` = `GN4`). Chaque ligne donne le texte commun actuel, la proposition (le texte le plus répandu), le nombre d'utilisateurs et les autres variantes.
2. Pour chaque ligne, choisir **Adopter** ou **Ignorer** dans la colonne *Décision*. *Adopter* enregistre la colonne *Texte final*, pré-remplie avec la proposition et modifiable.

   Relancer *Préparer la revue* ne perd pas ce travail : les décisions pas encore appliquées et les *Texte final* retouchés à la main sont repris pour le même déclencheur, même si la proposition a changé entre-temps. La colonne *Type* le signale : ✍️ *retouche conservée*, ou 🔄 *proposition changée* quand la proposition n'est plus celle sur laquelle vous aviez travaillé (à relire). Une ligne travaillée qui ne revient pas dans la nouvelle revue est listée, et la préparation demande confirmation avant de l'effacer.
3. **Clausier > Appliquer les décisions** ajoute les nouveaux snippets à `Snippets` et remplace le texte des variantes adoptées, après avoir copié l'ancien texte dans l'onglet `Historique`. Une ligne dont le texte commun a changé depuis la préparation n'est pas appliquée. Les variantes adoptées ou ignorées ne sont plus reproposées (onglet `Revue_Traités`), sauf si un utilisateur les modifie.

**Clausier > Synthèse hebdomadaire des statistiques** (onglet `Synthèse_Hebdo`, une semaine du lundi au dimanche par ligne) et **Synthèse mensuelle** (onglet `Synthèse_Mensuelle`, un mois par ligne) donnent, de la période la plus récente à la plus ancienne :
- les installations actives (extension ouverte au moins un jour) et les utilisateurs actifs (au moins une fonction utilisée) ;
- en jaune : les totaux du **Clausier Personnel** (expansions au clavier + icône jaune) et du **Clausier Commun** (expansions au clavier + icône bleue), les clics sur l'**icône verte DatAviso AI**, puis l'usage de **chaque lien externe**, une colonne par lien : SGO, SharePoint, sitesecurite, Légifrance, Explorateur ;
- le détail de chaque usage, puis les versions en service.

 Les lignes de plus de 24 mois sont supprimées de l'onglet `Statistiques` au fil des envois.

**Clausier > Définir le code administrateur** fixe le code du **mode administrateur** de l'extension (12 caractères au moins, stocké en empreinte dans les propriétés du script). Saisi dans Paramètres avancés > Mode administrateur, il donne au garant, sur ce poste seulement :
- un **compteur sur l'icône** : nouvelles installations (rouge) et propositions pas encore dans la revue (jaune), détaillées dans le popup, où « Actualiser » relance la synchro du Clausier Commun et recharge ces compteurs. Le jour où une réforme réglementaire prévue entre en vigueur (BUP au 1er janvier 2027), une alerte rouge s'y ajoute : « Vérifier » ouvre le texte, « Vu » la retire une fois les liens et les trames contrôlés ;
- une **page de statistiques** avec graphiques (popup > Administration > Stats), qui affiche aussitôt les dernières données lues puis les actualise, sur 7, 30 ou 90 jours, 12 mois, un seul jour ou entre deux dates choisies, en trois onglets : **Pilotage** (indicateurs et écart avec la période précédente, utilisations avec moyenne glissante et repères de version, part du Clausier Commun, entonnoir d'adoption, calendrier d'activité), **Fonctions** (familles empilées, détail triable avec tendance sur 16 semaines, sitesecurite face à Légifrance, réglages coupés, fonctions jamais utilisées) et **Mon tableau** (blocs à afficher au choix, retenus sur ce poste : alertes, objectifs réglables, migration des versions, fidélité par cohorte…). Pilotage montre aussi les postes en service et les utilisateurs actifs par version, jour par jour, avec moyenne glissante et période précédente, l'évolution du nombre de snippets du Clausier Commun et de ceux modifiés, et les revues tranchées par jour. La case « Masquer les administrateurs » écarte tout poste qui a ouvert au moins une fois la page de statistiques. Chaque bloc se déplace par sa poignée ⠿ et se redimensionne par son coin, et le bouton ◫ le met en demi-largeur pour placer deux blocs par ligne ; la disposition est retenue sur ce poste (« Disposition d'origine » la rétablit) ;
- un **clic droit** sur tout champ de saisie ou texte sélectionné : créer un snippet personnel, ou proposer un snippet au Clausier Commun. La proposition arrive dans la prochaine revue, en tête, marquée 🛡️ *proposé par le garant* ; rien n'est écrit dans `Snippets` avant « Appliquer les décisions ». Le champ cliqué est **désigné pour tous** (onglet `Champs` du Google Sheets, relu à la synchro) : chez chaque utilisateur, les icônes d'Aviso flottent à son coin haut droit. Le « + » gris apparaît tant qu'il n'y a pas de snippet personnel, sinon l'icône jaune, puis l'icône bleue dès que le snippet existe dans le Clausier Commun. Un clic ajoute le snippet à la fin du champ ; le ✕, au survol et pour le garant seulement, retire le champ de l'onglet `Champs`. Dans la colonne `page` de cet onglet, une « * » couvre une partie variable de l'adresse (`https://aviso2.bureauveritas.com/diffusions/*new*` pour toutes les diffusions). « Activer le clausier sur ce champ » désigne un champ sans créer de snippet, avec un déclencheur proposé d'office ; son « + » gris crée la phrase dans le Clausier Personnel, et, pour le garant, un « + » bleu l'ajoute directement au Clausier Commun (comme dans Aviso) tant qu'elle n'y est pas ; le crayon jaune (chez tous) et le crayon bleu (garant) modifient ensuite chaque clausier ;
- au **clic droit**, partout sur une page, « **créer une issue GitHub…** » : le formulaire GitHub s'ouvre, rattaché au Project et prérempli avec l'adresse de la page (sans paramètres) et l'emplacement de l'élément cliqué, jamais son contenu (le dépôt est public). Il faut être connecté à GitHub ; rien n'est créé avant la validation du formulaire ;
- un **crayon bleu** dans Aviso, à droite de l'icône bleue de chaque ligne qui a un snippet commun : il ouvre « Modifier le Clausier Commun » sur le texte actuel, et **Enregistrer** le remplace aussitôt dans `Snippets`, sans revue (l'ancien texte est copié dans `Historique`). Rien n'est écrit si le texte a changé depuis l'ouverture. Sur une ligne sans snippet commun, un **« + » bleu** (carré bleu, « + » blanc) prend la place de l'icône bleue : il ajoute aussitôt le snippet « /<code> » de la ligne à `Snippets`, prérempli avec le texte de la cellule, sans revue. La fenêtre du crayon bleu a aussi un bouton **🗑️ Supprimer** : après confirmation, la ligne quitte `Snippets` et son texte est copié dans `Historique`. Le mode administrateur ne crée dans `Snippets` que des déclencheurs « / » suivis d'au moins deux caractères sans espace.

Le script doit être redéployé en « Nouvelle version » (API v8). Après 10 codes faux en un quart d'heure, le mode administrateur est suspendu un quart d'heure pour tous.

Les onglets `Local_Snippets_Backup`, `Statistiques`, `Historique` et `Revue_Traités` sont **masqués** ; `Revue` ne s'affiche que pendant une revue. Masquer n'est pas protéger : toute personne qui a accès au tableau peut les réafficher ou en faire une copie. Le menu fonctionne dès l'enregistrement du code dans l'éditeur Apps Script, sans redéploiement (rechargez le tableau pour le voir apparaître).

## 4. Réglages de la page Paramètres

**Carte « Modifications des pages web »**, toujours visible : tout ce que l'extension ajoute ou change dans une page, désactivable un par un, tout étant actif par défaut. Icônes et boutons disparaissent aussitôt des onglets ouverts, les agrandissements au prochain chargement de la page. Sept rubriques repliables, chacune indiquant ce qui y est désactivé :
- **Listes d'Aviso** : recherche lancée au choix d'un filtre, roue crantée, « Nombre par page » retenu
  - **Liste Plans Affaires** : le filtre coché à l'ouverture de la liste et après « Effacer » (Derniers consultés, choix d'Aviso, par défaut ; Qui me concerne ; Dont je suis Chargé d'Affaire ; Où mon CB intervient ; Que mon CB gère ; Dont je suis accompagnant ; Mes favoris). Sur la liste, une roue crantée ⚙ à gauche de « Filtrer » ouvre directement cette carte. Choisir un filtre sur la liste lance aussitôt la recherche, sans cliquer « Filtrer »
- **Snippets sur tous les sites** : expansion au clavier, icônes à côté des champs désignés par le garant
- **Saisie d'un rapport** : icônes du Clausier Personnel, du Clausier Commun et de DatAviso AI, corbeille, compteur de relecture, filtre par avis
  - **Avis et conformité** : deux choix exclusifs pour les menus d'avis et de conformité d'Aviso, « Boutons colorés » (par défaut, le menu est masqué) ou « Menu déroulant d'origine » (sans bouton)
- **Liens réglementaires** : une grille, une ligne par trame et une colonne par source. sitesecurite.com et Légifrance pour ERP, Habitation, BUP incendie et BUP accessibilité ; Légifrance seul pour les trois parties de HAND (ERP neufs, habitation neuve, lieux de travail). Tout est coché par défaut
- **Liens vers l'affaire** : une case par lien (SGO, SharePoint, Explorateur Windows), tous activés par défaut ; titre de l'affaire sélectionnable, numéro copié d'un clic
- **Documents** : boutons « Prépare les PDF avant import Aviso » et « Supprimer tous les documents »
- **Zones de texte agrandies** : « Dispositions réalisées », « Etendue mission », « Reformulation de la remarque », « Commentaire » de la RMP dans SGO

**Paramètres avancés**, repliés en bas de page :
- **Saisie et actualisation** : temporisation avant expansion (ms, 500 par défaut : délai après la fin de la frappe avant remplacement, pour qu'un mot plus long contenant un déclencheur ne s'expanse pas par erreur) et intervalle d'actualisation automatique du Clausier Commun (minutes, 60 par défaut)
- **Participation anonyme** : sauvegarde anonyme du Clausier Personnel et statistiques d'utilisation, chacune désactivable
- **Tableau de référence** : adresses du Google Sheets et de son application Web (voir 3)
- **Mode administrateur** : réservé au garant du Clausier Commun, sur présentation du code défini dans le tableau (voir 3 e)

La version installée figure en pied de page. Chrome installe les mises à jour depuis le Chrome Web Store, sans action de votre part.

## 5. Mettre l'extension sur GitHub

### a. Créer le dépôt
1. Sur [github.com](https://github.com), créez un compte si nécessaire (gratuit)
2. Cliquez sur **New repository**, donnez-lui un nom (ex: `snippet-expander`), laissez-le **Public** (nécessaire pour que l'extension puisse lire les fichiers "raw" gratuitement) ou **Privé** si vous avez un compte payant, puis **Create repository**

### b. Pousser le code
Un dépôt Git a déjà été initialisé localement dans le dossier fourni. Depuis un terminal, dans le dossier `snippet-expander` :

```bash
git remote add origin https://github.com/VOTRE-UTILISATEUR/snippet-expander.git
git branch -M main
git push -u origin main
```

(Remplacez l'URL par celle de votre dépôt. Git vous demandera de vous authentifier — utilisez un token d'accès personnel GitHub si le mot de passe classique est refusé : **Settings > Developer settings > Personal access tokens**.)

### c. Mettre à jour une installation en mode développeur
Une extension chargée en mode développeur (« non empaquetée ») ne se met pas à jour toute seule, et l'extension ne vérifie plus GitHub elle-même depuis la v2.23.0 (le bloc « Mise à jour de l'extension (mode développeur) » des Paramètres a été retiré, avec l'accès à `raw.githubusercontent.com`). Pour passer à une nouvelle version : remplacez les fichiers dans **le même dossier**, puis cliquez sur **Actualiser** ⟳ sur la carte « DatAviso » de `chrome://extensions`. Comme `chrome.storage` est lié à l'identifiant de l'extension (dérivé du chemin du dossier), vos snippets et paramètres sont conservés tant que vous réutilisez ce dossier.

## 6. Publier sur le Chrome Web Store

Une fois publiée, l'extension se met à jour **automatiquement et silencieusement** — Chrome vérifie et installe les nouvelles versions tout seul, comme pour n'importe quelle extension du Store.

### a. Créer un compte développeur Chrome Web Store
1. Rendez-vous sur [chrome.google.com/webstore/devconsole](https://chrome.google.com/webstore/devconsole)
2. Connectez-vous avec un compte Google, payez les frais d'inscription unique de **5 $ US**

### b. Préparer le package
1. Incrémentez `version` dans `manifest.json` si besoin
2. Depuis le dossier `snippet-expander` (celui qui contient `manifest.json`), créez un zip du contenu du dossier (**pas** du dossier lui-même) :
   ```bash
   zip -r snippet-expander.zip . -x ".git/*" -x ".DS_Store" -x "*.md"
   ```

### c. Créer la fiche sur le Developer Dashboard
1. **New Item** > uploadez `snippet-expander.zip`
2. Renseignez : description courte/longue, catégorie ("Outils de productivité"), langue
3. Icônes déjà incluses dans `icons/` (16/32/48/128px) — fournissez en plus une image promo 440×280 (obligatoire) et idéalement 1400×560 (facultative)
4. Ajoutez 1 à 5 captures d'écran de la page Options et d'un exemple d'expansion en action

### d. Déclarer les pratiques de confidentialité (obligatoire)
Dans l'onglet **"Privacy practices"** du dashboard :
- **Chaque permission est à justifier** ; le Store refuse toute permission demandée mais non utilisée (refus « Purple Potassium » en v2.18.0, pour `activeTab`). Justifications à reprendre :
  - **Scripts de contenu sur `<all_urls>`** : détecter la frappe d'un déclencheur et le remplacer par son texte dans n'importe quel champ, sur n'importe quel site ; intégration Aviso
  - **`host_permissions`** (`script.google.com`, `script.googleusercontent.com`) : lire le Clausier Commun depuis le script Apps Script (qui redirige sa réponse vers `googleusercontent.com`), et y envoyer la sauvegarde anonyme du Clausier Personnel et les statistiques d'utilisation anonymes
  - **`storage`** : enregistrer les snippets, les réglages et les données DatAviso AI
  - **`unlimitedStorage`** : le Clausier Personnel et les données DatAviso AI, conservés dans le navigateur, peuvent dépasser la limite de 10 Mo de `chrome.storage.local`
  - **`alarms`** : actualiser périodiquement le Clausier Commun (toutes les heures par défaut), et envoyer à ce moment la sauvegarde et les statistiques anonymes
  - **`contextMenus`** : en mode administrateur (garant du Clausier Commun, activé par un code), ajouter au clic droit d'un champ de saisie ou d'un texte sélectionné la création d'un snippet personnel, la proposition d'un snippet au Clausier Commun ou l'activation du clausier sur le champ, et, sur toute la page, l'ouverture d'un formulaire GitHub prérempli pour signaler une modification à faire. Sans ce mode, aucune entrée n'est créée
- **Avant chaque soumission**, vérifier que toute nouvelle permission est réellement utilisée par une installation depuis le Store, pas seulement en mode développeur
- **Usage des données** : l'extension lit du texte dans les champs des pages visitées (fonctionnalité cœur), sans jamais l'envoyer, et récupère vos snippets depuis l'URL Google Sheets que *vous* configurez. Deux données sont envoyées vers ce même Google Sheets, chacune désactivable : la **copie anonyme du Clausier Personnel** (déclencheur, contenu, identifiant aléatoire, date), à déclarer comme « Website content » (la catégorie du formulaire la plus proche d'un texte rédigé par l'utilisateur), et les **statistiques d'utilisation anonymes** (nombre d'utilisations de chaque fonction par jour, version, nombre de snippets personnels et d'articles DatAviso AI, identifiant aléatoire), à déclarer comme « activité de l'utilisateur ». Ni l'une ni l'autre n'est vendue ou utilisée à d'autres fins que l'amélioration de l'extension et du Clausier Commun
- **URL de politique de confidentialité** : `https://github.com/yakamatt/DatAviso/blob/main/PRIVACY.md` ([PRIVACY.md](PRIVACY.md)). À mettre à jour, avec la date en tête, dès qu'une donnée envoyée ou une permission change
- Cochez la case de certification de conformité au programme développeur

### e. Soumettre pour examen
1. **Submit for review**
2. Le délai d'examen est généralement de quelques heures à quelques jours pour une première soumission
3. Une fois approuvée, l'extension est disponible publiquement (ou en accès restreint si vous choisissez une visibilité "non répertoriée"/"privée" pour un usage interne à une équipe)

## Structure du projet

```
snippet-expander/
├── manifest.json          # Configuration de l'extension (Manifest V3)
├── background.js          # Récupération Google Sheets, sauvegarde du Clausier Personnel, statistiques, tutoriel, alarmes
├── content.js              # Toutes les pages : remplacement du texte, fenêtre d'édition, champs désignés
├── aviso.js                # Intégration Aviso, chargée sur ce site seulement
├── sitesecurite-articles.js # Tables article ERP, Habitation, code du travail -> page sitesecurite.com (générées, cf. en-tête)
├── legifrance-articles.js # Tables article HAND, ERP, Habitation, code du travail -> article sur Légifrance (relevées, cf. en-tête)
├── imported-data.js         # Analyse du texte importé (données de dossier par article)
├── clausier-fichiers.js     # Import/export du Clausier Personnel (.xlsx, .csv), sans dépendance
├── popup.html/css/js       # Popup de l'icône (barre d'outils) : clausiers, DatAviso AI, avis, Paramètres
├── tutoriel.html/css/js    # Tutoriel visuel, ouvert à l'installation et depuis le popup
├── nouveautes.html/css/js  # Nouveautés par version publiée, ouvertes après une mise à jour et depuis le popup
├── partage.js              # Lien d'installation à partager (popup)
├── options.html/css/js     # Page Paramètres : Clausier Personnel, DatAviso AI, paramètres avancés
├── statistiques.html/css/js # Page de statistiques du mode administrateur (graphiques SVG)
├── icons/                  # Icônes de l'extension
├── CHANGELOG.md             # Historique des versions
├── PRIVACY.md               # Politique de confidentialité (URL déclarée sur le Chrome Web Store)
└── google-apps-script/
    └── Code.gs               # Script à déployer sur Google Sheets (backend gratuit)
```
