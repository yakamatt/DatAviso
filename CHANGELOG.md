# Changelog — DatAviso

## v2.60.4 — 2026-12-30
- **Statistiques : « Nombre par page » ne compte plus que les changements faits à la main.** L'ancien compteur montait à chaque chargement de liste où l'extension remettait le nombre retenu, ce qui ne mesurait rien. Son historique reste dans le tableau, marqué « (ancien) ». **Recopier `Code.gs` et enregistrer** (libellé du nouveau compteur)

## v2.60.3 — 2026-12-28
- **Administration : la page de statistiques s'affiche tout de suite** avec les dernières données lues, datées, puis s'actualise en arrière-plan. La première ouverture attend toujours le tableau. Rien à recopier dans `Code.gs`

## v2.60.2 — 2026-12-22
- **Correctif : agrandissement du champ « Commentaire » de la RMP dans SGO** (#224). Sur le vrai SGO, le champ restait à deux lignes : SGO le construit après le chargement de la page, et l'extension ne le cherchait qu'une fois, trop tôt. Elle l'attend maintenant, et le retrouve s'il est reconstruit. Rien à recopier dans `Code.gs`

## v2.60.1 — 2026-12-22
- **Tutoriel à jour pour l'envoi sur le Store** : il mentionne le champ « Commentaire » de la RMP dans SGO et indique le bon chemin vers les liens réglementaires, déplacés en v2.58.0. Rien à recopier dans `Code.gs`

## v2.60.0 — 2026-12-22
- **Paramètres : la carte « Modifications des pages web » tient en sept lignes** (#225). Chaque rubrique se déplie d'un clic et indique, repliée, « Tout actif » ou le nombre de réglages désactivés. Les listes d'Aviso passent en tête, dépliées : la roue crantée des Plans Affaires mène directement au filtre. Les avis rejoignent « Saisie d'un rapport », et tous les agrandissements, SGO compris, sont réunis. Aucun réglage n'est perdu. Rien à recopier dans `Code.gs`

## v2.59.0 — 2026-12-22
- **SGO, revue de mise en place (RMP) : le champ « Commentaire » est agrandi** (#224). Il fait 150 px de haut au moins, au lieu de 54, et grandit avec son contenu : le texte est toujours visible en entier, sans défiler. Se désactive dans les Paramètres, carte « Modifications des pages web » (effet au prochain chargement de la page). **Recopier `Code.gs` et enregistrer** (libellés des deux nouveaux compteurs)

## v2.58.0 — 2026-12-22
- **Paramètres : chaque modification des pages web se désactive** (#225). La carte « Dans Aviso » devient « Modifications des pages web » et réunit tout ce que l'extension ajoute ou change dans une page, avec une case chacun : expansion au clavier, champs désignés, icônes de chaque clausier et de DatAviso AI, corbeille, agrandissements, compteur de relecture, filtre par avis, titre copiable, recherche automatique, roue crantée, « Nombre par page », boutons des documents. Les réglages existants (avis, liens réglementaires, liens d'affaire, filtre) y restent, inchangés. Tout est actif par défaut. Icônes et boutons disparaissent aussitôt des onglets ouverts, les agrandissements au prochain chargement de la page. **Recopier `Code.gs` et enregistrer** (libellés des nouveaux compteurs)

## v2.57.0 — 2026-12-22
Corrections de l'audit qualité du 22 décembre. **Recopier `Code.gs` et le redéployer en « Nouvelle version »** (les limites et les compteurs passent par l'adresse publique).
- **Préparer la revue ne peut plus effacer la revue en cours.** L'onglet était vidé avant d'être réécrit, et une cellule de plus de 50 000 caractères faisait échouer l'écriture : décisions et retouches perdues. Les variantes trop longues restent dans la sauvegarde, et le message de fin les nomme
- **Statistiques : limites et rapidité.** L'adresse étant publique, des envois inventés pouvaient remplir le classeur, donc bloquer le Clausier Commun : 40 colonnes inconnues au plus, 800 jours par poste, 8 millions de cellules. Un envoi ne relit plus que deux colonnes au lieu de tout l'onglet
- **Sept compteurs de réglages enfin enregistrés** (liens réglementaires BUP et HAND code du travail) : leur nom dépassait la limite de 40 caractères du script, qui les ignorait en silence
- **Fenêtres bleues du garant : un second essai aboutit** après une coupure réseau ou un tableau occupé, au lieu de « Demande expirée : recommencez »
- **Paramètres : le texte en cours de modification n'est plus perdu** quand le Clausier Personnel change ailleurs ou qu'on tape dans la recherche
- **Import DatAviso AI** : une ligne en minuscule collée à gauche est rattachée à la phrase précédente au lieu d'être prise pour un titre, et le bilan signale les titres sans contenu
- **Une seule fenêtre d'édition** pour les crayons, les « + » et le clic droit. Le déclencheur y est toujours affiché, non modifiable sur une ligne d'Aviso
- **Le code d'Aviso ne se charge plus que sur Aviso** (`aviso.js`) : les autres sites ne reçoivent plus que le remplacement de texte et les champs désignés
- Pied de page des Paramètres sans date de build périmée ; un export fait juste après minuit porte la date du jour
- Compteur `nettoyage_ouvrir_dossier` retiré (bouton supprimé en v2.36.15) ; capture d'écran retirée du dépôt

## v2.56.0 — 2026-12-22
- **Mode administrateur : « DatAviso : créer une issue GitHub… » au clic droit**, partout sur une page (champ, texte, image, lien ou fond). Un onglet s'ouvre sur le formulaire GitHub, rattaché au Project et prérempli avec l'adresse de la page, l'emplacement de l'élément cliqué (sélecteur, balise, libellé d'un champ, taille en pixels) et la version de l'extension : il reste à donner un titre, décrire la modification et valider. Le dépôt étant public, l'adresse est reprise sans ses paramètres et le contenu du champ n'est jamais repris. Rien n'est créé sans la validation dans GitHub, avec le compte qui y est connecté : aucun jeton GitHub dans l'extension. **Recopier `Code.gs` et enregistrer** (libellé du nouveau compteur)

## v2.55.0 — 2026-12-18
- **Page « Nouveautés » et pastille rouge après une mise à jour** (#91). Quand une mise à jour du Chrome Web Store change quelque chose pour l'utilisateur, une pastille rouge s'allume sur l'icône de l'extension (pour tous, mode administrateur compris : elle s'ajoute à son compteur). Le clic sur l'icône l'éteint et ouvre la page des nouveautés : une section par version publiée depuis début octobre (v2.20.4 à v2.54.0), la plus récente en tête, chaque nouveauté réduite à un titre et une maquette, comme celles du tutoriel. Rien du mode administrateur n'y figure. Le lien **Nouveautés**, en bas du popup à côté de la version, la rouvre. Rien à l'installation : le tutoriel s'ouvre déjà. **Recopier `Code.gs` et enregistrer** (libellé du nouveau compteur `nouveautes`)

## v2.54.0 — 2026-12-18
- **Fenêtre « Reformulation de la remarque » : elle prend la place libre de l'écran.** À droite du menu et sous la barre d'Aviso, 1 400 px de large au plus, centrée ; « Texte original » et la zone de saisie occupent toute sa largeur, et la saisie toute la hauteur restante, boutons visibles sans défiler. Elle passe aussi au-dessus du bouton « Enregistrer » de la page, qui cachait sa croix sur un écran étroit. Toujours déplaçable ; recalculée si la fenêtre du navigateur change de taille. Rien à recopier dans `Code.gs`

## v2.53.2 — 2026-12-18
- **Correctif : c'est la zone de saisie de la reformulation qui double de largeur, plus la fenêtre.** La v2.53.1 élargissait la fenêtre, mais Aviso fige la zone de saisie à 350 px : elle restait étroite, et la fenêtre passait sous le menu de gauche. La fenêtre garde sa taille d'origine ; la zone passe à 700 px, ou à la place disponible si l'écran est plus petit. Rien à recopier dans `Code.gs`

## v2.53.1 — 2026-12-18
- **Fenêtre « Reformulation de la remarque » : deux fois plus large**, et donc sa zone de saisie, dans la limite de l'écran (recentrée). Rien à recopier dans `Code.gs`

## v2.53.0 — 2026-12-18
- **Fenêtre « Reformulation de la remarque » : la zone de saisie est agrandie.** Aviso la limite à 100 px (trois ou quatre lignes) ; elle prend maintenant la moitié de la hauteur de la fenêtre, pour relire et reformuler un long texte sans défiler. Rien à recopier dans `Code.gs`

## v2.52.0 — 2026-12-18
- **Listes d'Aviso : le « Nombre par page » est retenu.** Le dernier nombre choisi à la main (Plans Affaires, documents provisoires, et toute liste qui a ce menu) est retenu sur ce poste, liste par liste, et remis à l'ouverture de la liste, comme si on le choisissait. **Recopier `Code.gs` et enregistrer** (libellé du nouveau compteur)

## v2.51.0 — 2026-12-17
- **Statistiques, onglet Pilotage : « Snippets du Clausier Commun »**, en bas de l'onglet. Aires empilées sur les mêmes jours (ou semaines) : les snippets modifiés au moins une fois en bas, les autres au-dessus, le haut de la pile donnant le total du Clausier Commun (détail au survol). La courbe est reconstituée depuis l'onglet « Historique » ; une retouche faite à la main dans le tableau n'y figure pas. Les ajouts validés par la revue (Clausier > Appliquer les décisions) y sont désormais inscrits, comme ceux du « + » bleu. Juste en dessous, **« Revues du Clausier Commun »** : histogramme des propositions tranchées par l'administrateur (Clausier > Appliquer les décisions), adoptées ou ignorées, d'après « Revue_Traités ». **Recopier `Code.gs` et redéployer en « Nouvelle version »** : sans cela, les deux blocs disent de redéployer

## v2.50.1 — 2026-12-16
- **Statistiques : « Masquer les administrateurs » ne retient plus que l'ouverture de la page de statistiques.** Un poste était jusqu'ici classé administrateur dès une action comptée en `admin_…`, ce qui en écartait à tort ; il l'est désormais seulement s'il a ouvert au moins une fois la page de statistiques (`admin_statistiques`). **Recopier `Code.gs` et redéployer en « Nouvelle version »**

## v2.50.0 — 2026-12-16
- **Statistiques : moyenne glissante et période précédente, et blocs deux par ligne.** « Postes en service » et « Utilisateurs actifs par version » s'affichent comme « Utilisations » : moyenne glissante en trait plein (7 jours, ou 4 semaines au-delà de 90 jours, dans l'infobulle aussi) et période précédente en pointillés quand « Comparer » est coché, à la place de la moyenne unique. Le bouton ◫, à droite de la poignée de chaque bloc, le met en demi-largeur pour en placer deux sur une ligne (▭ le remet en pleine largeur), retenu sur ce poste. **Recopier `Code.gs` et enregistrer** (libellé du nouveau compteur)

## v2.49.0 — 2026-12-16
- **Statistiques, onglet Pilotage : moyenne et utilisateurs actifs par version.** « Postes en service par version » a un trait pointillé de moyenne, calculée sur les jours (ou semaines) qui comptent au moins un poste, pour que les week-ends ne la tirent pas vers zéro. Un nouveau bloc, **« Utilisateurs actifs par version »**, juste en dessous, suit le même principe pour les postes qui ont utilisé au moins une fonction. **Recopier `Code.gs` et redéployer en « Nouvelle version »** : sans cela, le nouveau bloc dit de redéployer

## v2.48.1 — 2026-12-16
- **Statistiques : un graphique suit la hauteur de son bloc agrandi.** Jusqu'ici, agrandir un bloc par son coin ne grandissait que le cadre, le graphique gardait sa hauteur fixe. Barres, aires, Commun/Personnel et calendrier occupent maintenant toute la hauteur libre (120 px au moins) ; sans agrandissement, rien ne change. Rien à recopier dans `Code.gs`

## v2.48.0 — 2026-12-16
- **Statistiques : chaque bloc se déplace et se redimensionne, et la disposition est retenue sur ce poste.** La poignée ⠿ en haut de chaque bloc le fait glisser avant ou après un autre bloc du même onglet (ou, au clavier, les flèches une fois la poignée sélectionnée) ; le coin en bas à droite change sa largeur et sa hauteur. Ordre et tailles restent après la fermeture de l'onglet. « Disposition d'origine », à droite des onglets, remet tout en place. **Recopier `Code.gs` et enregistrer** (libellés des trois nouveaux compteurs)

## v2.47.0 — 2026-12-16
- **Statistiques, onglet Pilotage : « Postes en service par version »**, juste sous « Utilisations », sur les mêmes jours (ou semaines au-delà de 90 jours, et le jour choisi parmi les 13 précédents). Chaque barre donne le total des postes, découpé en couleurs par version (correctifs regroupés : v2.45, v2.44…, les plus anciennes ensemble).
- **Statistiques : case « Masquer les administrateurs »**, en haut de la page, retenue sur ce poste. Elle écarte de tous les calculs chaque poste qui a utilisé au moins une fois le mode administrateur, pour ne voir que les utilisateurs ; le nombre de postes masqués s'affiche sous la période. **Recopier `Code.gs` et redéployer en « Nouvelle version »** : sans cela, le nouveau graphique dit de redéployer et la case reste sans effet (deux nouveaux compteurs)

## v2.46.0 — 2026-12-15
- **Mode administrateur : la page de statistiques passe à trois tableaux de bord**, en onglets, sur la même période. **Pilotage** : cinq indicateurs (dont le taux d'activité) avec leur courbe sur 12 semaines et l'écart avec la période précédente ; utilisations avec moyenne glissante, période précédente en pointillés et repères des versions publiées ; part du Clausier Commun face au Personnel, semaine par semaine, avec l'objectif ; entonnoir d'adoption (en service, actifs, Commun, Personnel, DatAviso AI) ; calendrier des actifs sur 13 semaines. **Fonctions** : familles empilées avec filtre, détail triable par volume ou progression avec tendance sur 16 semaines, sitesecurite face à Légifrance, réglages que l'on coupe, fonctions jamais utilisées. **Mon tableau** : blocs à cocher et trois dispositions (Coup d'œil du matin, Revue mensuelle, Tout), retenus sur ce poste ; alertes (postes en retard de version, postes muets, famille en chute), objectifs réglables, migration des versions, fidélité par cohorte, versions en service, fonctions principales. **Recopier `Code.gs` et redéployer en « Nouvelle version »** : sans cela, la page s'affiche, mais l'entonnoir, les écarts de postes, la migration des versions et les cohortes restent vides (13 nouveaux compteurs, libellés dans le même `Code.gs`)

## v2.45.4 — 2026-12-15
- **Liste Plans Affaires : la recherche part dès qu'un filtre est choisi** (#201), sans cliquer « Filtrer » : à la main (Qui me concerne, Mes favoris…), comme pour le filtre coché par l'extension à l'ouverture et après « Effacer »
- **Correctif : « lt » apparaissait dans la roue crantée pendant une recherche.** Aviso réécrit « Filtrer » dans tout bouton de sa classe ; la roue ne la porte plus (même apparence)
- Tutoriel : nouveau bloc « La liste Plans Affaires s'ouvre sur votre filtre » (#201)

## v2.45.3 — 2026-12-15
- **Liste Plans Affaires : roue crantée pleine, gris foncé, pour le bouton Paramètres** (#201), à la place du caractère ⚙ jugé trop grêle. Dessin intégré à l'extension, identique sur Windows et Mac ; le bouton garde l'apparence de « Filtrer »

## v2.45.2 — 2026-12-15
- **Liste Plans Affaires : le bouton « Paramètres » devient une roue crantée ⚙**, même apparence que « Filtrer » (#201)

## v2.45.1 — 2026-12-15
- **Liste Plans Affaires : « Mes favoris » s'ajoute aux filtres au choix, et un bouton « Paramètres » apparaît à gauche de « Filtrer »** (#201). Il ouvre les Paramètres sur la carte « Dans Aviso », dont le réglage « Liste Plans Affaires » passe en tête. **Recopier `Code.gs` et enregistrer** (libellés des deux nouveaux compteurs)

## v2.45.0 — 2026-12-15
- **Liste Plans Affaires : choisir le filtre coché par défaut** (#201). Paramètres, carte « Dans Aviso » > Liste Plans Affaires : Derniers consultés (choix d'Aviso, par défaut), Qui me concerne, Dont je suis Chargé d'Affaire, Où mon CB intervient, Que mon CB gère ou Dont je suis accompagnant. Le filtre choisi est coché à l'ouverture de la liste et après « Effacer », comme d'un clic. Un filtre choisi ensuite à la main n'est pas défait. **Recopier `Code.gs` et enregistrer** (libellés des six nouveaux compteurs)

## v2.44.1 — 2026-12-14
- **Champs désignés : une « * » dans l'adresse de la page couvre plusieurs pages** (#199). Dans la colonne `page` de l'onglet `Champs`, le garant peut remplacer à la main une partie variable de l'adresse par une étoile : `https://aviso2.bureauveritas.com/diffusions/*new*` vaut pour `…/diffusions/4293306/new`, `…/diffusions/4206955/new?go_to=…`, etc. L'étoile remplace n'importe quelle suite de caractères ; les paramètres après « ? » sont toujours ignorés. Le « + » et le ✕ d'un champ ainsi désigné modifient cette même ligne. Sans étoile, rien ne change. Rien à recopier dans `Code.gs`

## v2.44.0 — 2026-12-14
- **Mode administrateur : supprimer un snippet du Clausier Commun depuis le crayon bleu** (choix du garant, #193). La fenêtre « Modifier le Clausier Commun », dans Aviso comme sur un champ désigné, a maintenant un bouton **🗑️ Supprimer**, comme celle du Clausier Personnel. Après confirmation, la ligne quitte aussitôt `Snippets` (chez chaque utilisateur à sa prochaine synchro), et son texte est copié dans `Historique` pour pouvoir la recréer. Rien n'est supprimé si le texte commun a changé depuis l'ouverture de la fenêtre. Revers : un code administrateur qui fuirait permettrait aussi de supprimer des snippets communs (chacun reste dans `Historique`). **Recopier `Code.gs` et redéployer en « Nouvelle version »** : sans cela, Supprimer répond « Demande inconnue : supprimer » et rien ne change

## v2.43.2 — 2026-12-14
- **Champs désignés : crayons jaune et bleu, comme dans Aviso** (#193). Sur un champ désigné, le crayon jaune suit l'icône jaune et modifie le snippet du Clausier Personnel, chez tous. Pour le garant, le crayon bleu suit l'icône bleue et modifie directement le texte du Clausier Commun (ancien texte copié dans `Historique`). **Recopier `Code.gs` et enregistrer** (libellés des deux nouveaux compteurs)

## v2.43.1 — 2026-12-14
- **Champs désignés : « + » gris et « + » bleu, comme dans Aviso** (#193). Le « + » gris d'un champ désigné crée maintenant la phrase dans le Clausier Personnel chez tout le monde, garant compris (il ouvrait chez le garant une proposition au Clausier Commun). Pour le garant, un « + » bleu le suit tant que le déclencheur n'existe pas dans le Clausier Commun : il ouvre « Ajouter au Clausier Commun », prérempli avec le texte du champ, et ajoute aussitôt le snippet à `Snippets`, sans revue. L'icône bleue le remplace ensuite, chez tous à leur prochaine synchro. **Recopier `Code.gs` et enregistrer** (libellé du nouveau compteur)

## v2.43.0 — 2026-12-14
- **Les champs désignés par le garant s'affichent chez tous les utilisateurs** (#193). Jusqu'ici, un champ retenu au clic droit (« Activer le clausier sur ce champ », ou création d'un snippet) n'était connu que du poste du garant, en mode administrateur : les autres utilisateurs ne voyaient rien. Il est maintenant enregistré dans un nouvel onglet `Champs` du Google Sheets (adresse de la page sans paramètres, emplacement du champ, déclencheurs), relu par chaque extension à la synchro. Sur ce champ, chacun voit le « + » gris (créer sa phrase dans son Clausier Personnel) ou l'icône jaune, puis l'icône bleue si le snippet existe dans le Clausier Commun. Aucun snippet n'est nécessaire dans `Snippets` pour désigner un champ. Le ✕ (garant seulement) retire la ligne de `Champs` ; le garant peut aussi corriger l'onglet à la main (déclencheurs séparés par des espaces). Les champs déjà retenus sur le poste du garant restent affichés chez lui seul : les réactiver au clic droit pour les partager. **Recopier `Code.gs` et redéployer en « Nouvelle version »** (API v8) : sans cela, aucun champ ne s'affiche et la désignation répond « Demande inconnue : champ »

## v2.42.1 — 2026-12-11
- **Le « + » bleu s'affiche sur toutes les lignes sans snippet commun.** La v2.42.0 le réservait aux codes ERP (« GN 4 », « CO 24 ») : il manquait sur les rubriques de solidité, les articles BUP « R.4216-n », les « Art. N » d'habitation ou de HAND et les titres, là où le « + » gris apparaît. Il suit maintenant le « + » gris. Le script accepte tout déclencheur « / » suivi d'au moins deux caractères sans espace, toujours jamais par-dessus un snippet existant. **Recopier `Code.gs` et redéployer en « Nouvelle version »**

## v2.42.0 — 2026-12-11
- **Mode administrateur : « + » bleu pour ajouter un snippet au Clausier Commun depuis Aviso.** Sur une ligne qui n'a pas encore de snippet commun, un carré bleu avec un « + » blanc prend la place de l'icône bleue. Il ouvre « Ajouter au Clausier Commun » sur le déclencheur de la ligne (« /CO24 », non modifiable), prérempli avec le texte de la cellule, et **Enregistrer** ajoute aussitôt la ligne à `Snippets`, sans revue (création tracée dans `Historique`). L'icône bleue et le crayon bleu remplacent alors le « + » bleu. Le script n'accepte qu'un déclencheur en forme de code de Référentiel, et jamais par-dessus un snippet existant : un code administrateur qui fuirait ne pourrait pas créer un déclencheur comme « e ». Au survol, le crayon bleu affiche le texte commun actuel. Le « + » gris (Clausier Personnel) ne change pas. **Recopier `Code.gs` et redéployer en « Nouvelle version »**

## v2.41.1 — 2026-12-11
- **Le crayon bleu modifie le Clausier Commun directement, sans revue** (choix du garant). La fenêtre s'intitule « Modifier le Clausier Commun », le déclencheur n'y est pas modifiable, et **Enregistrer** remplace aussitôt le texte dans l'onglet `Snippets`, après avoir copié l'ancien dans `Historique`. Le Clausier Commun de ce poste est actualisé dans la foulée, celui des autres à leur prochaine synchro. Rien n'est écrit si le texte commun a changé depuis l'ouverture de la fenêtre. Le mode administrateur ne crée ni ne supprime jamais de ligne dans `Snippets`. Revers : un code administrateur qui fuirait permettrait de réécrire des textes communs (pas d'en ajouter) ; il se change par Clausier > Définir le code administrateur. **Recopier `Code.gs` et redéployer en « Nouvelle version »** : sans cela, Enregistrer répond « Demande inconnue : modifier » et rien ne change

## v2.41.0 — 2026-12-11
- **Mode administrateur : crayon bleu pour modifier le Clausier Commun depuis Aviso.** Sur chaque ligne qui a un snippet commun, un crayon bleu suit l'icône bleue. Il ouvre la fenêtre « Proposer au Clausier Commun » avec le déclencheur et le texte actuels : la version retouchée arrive dans la prochaine revue, en tête, marquée 🛡️ *proposé par le garant* (type « ✏️ Variante »), et ne remplace le texte commun qu'avec **Clausier > Appliquer les décisions**, qui garde l'ancien dans `Historique`. Rien n'est écrit dans `Snippets` depuis l'extension. Quand le déclencheur existe déjà dans le Clausier Commun, « L'ajouter aussi à mon Clausier Personnel » est décochée d'office (une copie personnelle masquerait ensuite la version adoptée). Le crayon n'apparaît qu'avec un code administrateur actif. **Recopier `Code.gs` et enregistrer** (libellé du nouveau compteur)

## v2.40.3 — 2026-12-08
- **Nouveau texte du mail de partage** (#187). « Envoyer par mail » du popup propose maintenant : « Je te recommande DatAviso, un petit outil qui s'installe/se désinstalle en un clic et qui apporte plein d'améliorations à Aviso ! », suivi du lien d'installation. Rien à recopier dans `Code.gs`

## v2.40.2 — 2026-12-08
- **Réforme BUP du 1er janvier 2027 prête** (#175). Le décret n° 2025-1100 du 19 novembre 2025 abroge les articles R. 4216-1 à R. 4216-34 du code du travail et transfère la sécurité incendie des bâtiments à usage professionnel dans le code de la construction et de l'habitation, articles **R. 144-1 à R. 144-20**, pour les demandes d'autorisation d'urbanisme déposées à compter du 1er janvier 2027. Une ligne Aviso qui commence par « R.144-n » reçoit ses liens sitesecurite.com et Légifrance (réglages « BUP incendie »), dès qu'une trame les citera. Les liens R. 4216 restent : un dossier déposé avant 2027 y reste soumis, et Légifrance comme sitesecurite gardent ces articles consultables. Pas de renvoi automatique R. 4216 → R. 144 : le décret ne donne pas de correspondance article par article
- **Mode administrateur : alerte le jour de la réforme.** Le 1er janvier 2027, l'icône compte une alerte rouge et le popup affiche « Réforme BUP en vigueur (R. 144 du CCH) », avec **Vérifier** (le chapitre sur Légifrance) et **Vu**, pour contrôler ce jour-là les liens et les trames Aviso. **Recopier `Code.gs` et enregistrer** (libellés des deux nouveaux compteurs)

## v2.40.1 — 2026-12-08
- **Le popup ne défile plus.** Avec le mode administrateur, un dossier DatAviso AI chargé ou une alerte de synchro, il dépassait la hauteur que Chrome lui accorde (600 px) et prenait une barre de défilement. Il gagne la place sans rien retirer : **Paramètres** passe en tête à côté de **Tutoriel**, **Effacer** se range à droite de « Remplacer le fichier .txt », **Stats** rejoint **Actualiser** dans le titre « Administration », espacements resserrés, popup un peu plus large (320 px). La ligne de partage s'intitule « Partager l’extension » au lieu de « Collègues ». Rien à recopier dans `Code.gs`

## v2.40.0 — 2026-12-08
- **Documents provisoires : tout supprimer en une fois** (#183). Sur la page des documents provisoires d'un plan d'affaire, un bouton rouge « Supprimer tous les documents » suit « Inclure les documents dans @VISO » (en haut et en bas de la liste), dès qu'il y a au moins un document. Une seule confirmation, qui donne le nombre, puis chaque document affiché est supprimé comme par son propre bouton rouge, et la liste est rechargée. Seuls les documents de la page affichée sont concernés. La suppression est définitive ; elle s'arrête à la première erreur et dit combien de documents ont été supprimés. **Recopier `Code.gs` et enregistrer** (libellé du nouveau compteur)

## v2.39.0 — 2026-12-08
- **Mode administrateur : bouton « Actualiser » dans le popup.** Au bout du titre « Administration », il relance aussitôt la synchro du Clausier Commun (comme « Forcer l'actualisation » des Paramètres, sauvegarde et statistiques comprises) puis recharge les compteurs d'installations et de propositions à revoir, sans attendre la prochaine synchro. Le résultat s'affiche sous la section. **Recopier `Code.gs` et enregistrer** (libellé du nouveau compteur)

## v2.38.4 — 2026-12-07
- **Filtre par avis : même ordre que les boutons d'avis des lignes** (#176). Les boutons de filtre suivent l'ordre du menu d'avis d'Aviso au lieu d'un ordre propre à l'extension. Un avis qu'aucune ligne ne porte n'a plus de bouton (la v2.38.2 les affichait à « 0 »). Rien à recopier dans `Code.gs`

## v2.38.3 — 2026-12-07
- **Filtre par avis : les avis donnés sur un titre comptent** (#176). Sur une attestation HAND, l'avis se donne souvent sur l'article (« Art. 2 §I »), qui est aussi le titre de ses points élémentaires : ces lignes étaient écartées comme des titres, et les boutons restaient à zéro sans rien filtrer. Seul un titre **sans avis** est écarté maintenant, compté nulle part et masqué pendant le filtre. Rien à recopier dans `Code.gs`

## v2.38.2 — 2026-12-07
- **Filtre par avis : tous les avis du menu ont leur bouton** (#176). Seuls les avis déjà donnés avaient un bouton : un rapport neuf, comme une attestation HAND encore vierge, n'affichait que « Aucun ». Chaque option des menus d'avis a maintenant son bouton, à « 0 » tant qu'aucune ligne ne la porte. Rien à recopier dans `Code.gs`

## v2.38.1 — 2026-12-07
- **Filtre par avis : un clic n'affiche que les lignes de cet avis** (#176). Le principe est inversé : un bouton enfoncé ne montre que ses lignes, plusieurs boutons s'additionnent, un second clic relâche le bouton. Pendant le filtre, les titres de chapitre sont masqués aussi. La barre s'aligne sur les boutons d'avis des lignes quand la largeur de l'écran le permet. Rien à recopier dans `Code.gs`

## v2.38.0 — 2026-12-07
- **Filtre des lignes par avis dans un rapport Aviso** (#176). Dans la barre du haut, après « Tous / Avec Avis / mode synthèse », un bouton par avis présent compte ses lignes (« Aucun 42 », « Fav. 118 », « Obs. 9 »…), aux couleurs des boutons d'avis. Un clic masque les lignes de cet avis, un second les réaffiche ; on peut en masquer plusieurs. Les titres de chapitre restent visibles. Rien n'est écrit dans Aviso et le filtre disparaît au rechargement de la page. **Recopier `Code.gs` et enregistrer** (libellé du nouveau compteur)

## v2.37.1 — 2026-12-06
- **Réforme ERP du 1er juin 2027 prête.** L'arrêté du 19 février 2026 (ERP à éléments structuraux combustibles) modifie 41 articles du règlement de sécurité (GN 4, GE 2, 6 et 7, CO 6 à 14, CO 19 à 28, 30, 31, 33, 34, 52, 53 et 59, AM 1 à 5 et 8, EL 5, AS 1 et 4, MS 18) et en crée six (GN 16, AM 1-1 à 1-4, AM 4-1), sans renuméroter ni abroger. Dès le 1er juin 2027, l'icône Légifrance de ces lignes ouvre la nouvelle rédaction ; avant, rien ne change. Un dossier déposé avant cette date reste sous l'ancienne rédaction : Légifrance la donne par « Versions ». sitesecurite.com signale déjà la version future sur ses pages, ses liens restent valables. Rien à recopier dans `Code.gs`

## v2.37.0 — 2026-12-04
- **Compteur de relecture dans un rapport Aviso** (#171). En bas à gauche d'un rapport, une pastille compte les lignes **sans avis** et celles **à compléter** (avis donné, « Dispositions réalisées » vide) ; un clic fait défiler jusqu'à la ligne suivante concernée, surlignée un instant, en boucle. Un titre de chapitre dont les lignes portent l'avis n'est pas compté, ni une ligne d'un chapitre en « Sans objet » ou « Hors mission », qui se passent aussi de dispositions. Une ligne d'un chapitre replié mène au titre visible qui la précède. Lecture seule : rien n'est écrit dans Aviso. Le compteur se met à jour à chaque avis choisi et à la sortie d'un champ. **Recopier `Code.gs` et enregistrer** (libellé du nouveau compteur)

## v2.36.19 — 2026-12-04
- **Clausier sur un champ : éditeurs riches (TinyMCE d'Aviso…) et icônes hors du champ** (#165). Dans un éditeur riche, le clic droit ouvrait la fenêtre dans le cadre de l'éditeur, coupée et illisible, et les icônes s'y posaient aussi. La page principale prend maintenant le champ en charge : fenêtre pleine page, icônes à droite de l'éditeur, ajout du texte à la fin de son contenu. Partout, les icônes se placent à droite du champ, hors de lui, et au-dessus seulement faute de place. Avec la v2.36.18, activer un éditeur riche activait aussi tous les autres de la page (même adresse, même champ vu du cadre) : ces anciens réglages ne s'affichent plus, chaque éditeur est maintenant reconnu à son propre cadre, et il suffit de le réactiver. Rien à recopier dans `Code.gs`

## v2.36.18 — 2026-12-04
- **Mode administrateur : clausier sur n'importe quel champ** (#165). Nouvelle entrée du clic droit, « DatAviso : activer le clausier sur ce champ » : le champ est retenu sans créer de snippet, et ses icônes apparaissent aussitôt. Un déclencheur est proposé d'office (site + nom du champ, « /exemple-commentaire »), modifiable à la création
- **Phrases centralisées dans le tableau** : le « + » d'un champ retenu propose la phrase au Clausier Commun (revue, marquée « proposé par le garant ») et la garde dans le Clausier Personnel. Un déclencheur changé dans la fenêtre remplace celui du champ
- **Fenêtre de création lisible sur tout site** : un site en mode sombre noircissait le fond des champs sous un texte foncé, et un site zoomé rapetissait la fenêtre et les icônes du champ. Icônes du champ plus grandes (20 px) et bordées. **Recopier `Code.gs` et enregistrer** (libellé du nouveau compteur)

## v2.36.17 — 2026-12-04
- **Version affichée en bas du popup** (#166) : « Version 2.36.17 », lue dans le manifeste, pour savoir d'un coup d'œil quelle version est installée. Rien à recopier dans `Code.gs`

## v2.36.16 — 2026-12-04
- **Nettoyage du CCTP : retour au choix d'un seul dossier.** La copie par Téléchargements de la v2.36.15 ouvrait une fenêtre « Enregistrer sous » par fichier chez qui a coché « Demander dans quel dossier enregistrer chaque fichier » dans Chrome : intenable avec beaucoup de fichiers. On choisit de nouveau une fois l'emplacement du dossier de travail. Chrome ne révélant pas le chemin complet d'un dossier choisi, la page affiche « dossier choisi › dossier créé », et « Copier le nom du dossier » sert à le retrouver par la recherche de l'Explorateur ou du Finder. « Ouvrir le dossier créé » (recherche dans `C:\Users\`, peu fiable) est retiré. La permission `downloads` est retirée. Si `Code.gs` a été recopié pour la v2.36.15, **le recopier de nouveau et enregistrer** (libellés d'origine)

## v2.36.15 — 2026-12-04
- **Nettoyage du CCTP : adresse exacte du dossier créé, et ouverture directe.** « Ouvrir le dossier créé » passait par une recherche de l'Explorateur dans `C:\Users\`, lente et pas toujours fructueuse, et « Copier le nom du dossier » ne donnait que son nom : Chrome ne révèle jamais le chemin d'un dossier choisi à la main. Le dossier de travail est maintenant créé dans **Téléchargements** : la page affiche son adresse complète, « Copier l'adresse du dossier » la copie, « Ouvrir le dossier » l'ouvre dans l'Explorateur ou le Finder, sur Windows comme sur Mac. Le choix de l'emplacement disparaît, et avec lui le refus de Chrome sur Téléchargements, Bureau ou Documents. **Nouvelle permission `downloads`** (justification au Store et PRIVACY.md à jour). **Recopier `Code.gs` et enregistrer** (libellés des deux compteurs)

## v2.36.14 — 2026-12-04
- **Page « Prépare les PDF avant import Aviso » : le pourquoi en tête** (#161). Deux lignes disent ce qu'elle fait : regrouper tous les PDF dans un même répertoire temporaire, renommer les fichiers pour éviter les noms tronqués à l'import. Rien à recopier dans `Code.gs`

## v2.36.13 — 2026-12-04
- **Champ « Etendue mission » élargi partout dans Aviso, même non modifiable.** Il ne l'était que sur la fiche Plan d'affaire et dans l'acte d'informations émis, et seulement quand c'était une zone de saisie. Il est maintenant reconnu sur toute page d'Aviso, à son nom ou à son libellé « Etendue mission: » : un champ en lecture seule est élargi de la même façon (trois fois au plus, dans la limite de la fenêtre) et agrandi pour montrer tout son texte. Rien à recopier dans `Code.gs`

## v2.36.12 — 2026-12-04
- **Attestations HAND : boutons d'avis colorés** (#158). Les menus « Aucun, Réglementaire, Non Réglementaire, Sans objet, Hors mission » avaient déjà leur rangée de boutons, mais tous en gris avec le libellé entier : Régl. passe en vert, Non régl. en orange, comme Favorable / Observation et Conforme / Non conforme. Libellé complet au survol. Rien à recopier dans `Code.gs`

## v2.36.11 — 2026-12-02
- **Champ « Etendue mission » : tout le texte visible.** Sur la fiche Plan d'affaire et dans l'acte d'informations émis, un texte déjà saisi qui dépasse la hauteur du champ l'agrandit à l'ouverture, une fois élargi, sans barre de défilement. Le champ n'est jamais rapetissé. Rien à recopier dans `Code.gs`

## v2.36.10 — 2026-12-02
- **Champ « Etendue mission » élargi aussi dans un acte d'informations émis** (#154) : onglet « Renseignements Généraux » d'un rapport (RVRAT…), où Aviso le fige à 350 px. Même règle que sur la fiche Plan d'affaire (v2.36.4, #143) : trois fois plus large, dans la limite de la fenêtre. Rien à recopier dans `Code.gs`

## v2.36.9 — 2026-12-01
Correctifs de l'audit qualité du 1er décembre.
- **Synchro dès le démarrage de Chrome.** L'alarme horaire était recréée à chaque démarrage, mise à jour et réglage modifié, ce qui repoussait chaque fois la synchro d'une heure : un poste où Chrome reste ouvert moins d'une heure ne récupérait jamais le Clausier Commun, et n'envoyait ni sauvegarde ni statistiques. L'alarme n'est plus recréée si elle existe déjà, et sinon la première synchro part au bout d'une minute
- **Curseur à la bonne place après `{date}` ou `{time}`** dans le champ Remarque d'Aviso et les autres éditeurs riches : avec « Le {date}, {cursor}… », le curseur tombait au milieu de la date
- **Import d'un Clausier Personnel** : un snippet créé ailleurs (« + » dans Aviso) pendant qu'une question de conflit attendait n'est plus effacé à la fin de l'import
- **Scan d'Aviso plus rapide** sur les gros rapports : chaque ligne trouve son snippet par un index au lieu de parcourir tout le Clausier, et la corbeille ne relance plus le scan complet de la page à chaque frappe
- **Script du tableau : sauvegarde plafonnée** (#125). 500 snippets au plus par envoi, 100 caractères par déclencheur et 20 000 par texte (au-delà, le snippet est ignoré), 2 000 lignes par utilisateur et 100 000 pour tout l'onglet `Local_Snippets_Backup` (au-delà, seuls les snippets déjà sauvegardés se mettent à jour). Le script est public : sans plafond, une boucle d'envois pouvait remplir le classeur du Clausier Commun. **Recopier `Code.gs` et redéployer en « Nouvelle version »** (l'API reste en v7 ; un script non redéployé continue de fonctionner sans plafond)
- Interne : les règles communes au script de contenu, aux Paramètres et au popup sont dans `regles.js` (une seule copie au lieu de deux ; le délai d'expansion par défaut est de 500 ms partout), l'import DatAviso AI est commun au popup et aux Paramètres, code mort retiré. Premiers tests automatiques (`tests/regles.test.js`, GitHub Actions), dont l'invariant 6

## v2.36.8 — 2026-12-01
- **Statistiques entre deux dates : une seule lecture du tableau par date tapée.** Taper l'année au clavier relisait le tableau à chaque chiffre (0002, 0020, 0202, 2026) ; la lecture part maintenant 0,4 s après la dernière saisie
- Après une lecture échouée, « postes en service » et « utilisateurs actifs » affichent « — » au lieu de rester sur « … », qui laissait croire à un chargement en cours. Rien à recopier dans `Code.gs`

## v2.36.7 — 2026-12-01
- **Page de statistiques du mode administrateur : un seul jour, ou entre deux dates** (#148). Deux choix s'ajoutent à 7 jours, 30 jours, 90 jours et 12 mois :
  - **1 jour** : un champ date (aujourd'hui par défaut). Tuiles et détail par fonction portent sur ce jour seul ; le graphique des utilisations le montre en couleur pleine parmi les 13 jours qui le précèdent, estompés
  - **Entre deux dates** : deux champs « Du … au … », bornés aux données conservées (24 mois). Le graphique des utilisations passe par jour jusqu'à 90 jours, par semaine au-delà ; les graphiques par semaine finissent avec la période choisie
  - La période affichée est rappelée en tête de page (« Du 1 août 2026 au 28 novembre 2026 (120 jours) »)
- Les **postes en service et utilisateurs actifs** d'un intervalle sont des postes **distincts** (un poste venu dix jours compte une fois) : le script du tableau les calcule sur demande, à partir des deux dates seulement. Un script pas encore redéployé affiche ces deux tuiles en « — », avec la marche à suivre ; le reste de la page fonctionne
- Deux compteurs : `admin_statistiques_jour`, `admin_statistiques_intervalle`. **Recopier `Code.gs` et redéployer en « Nouvelle version »** (la réponse de la demande `statistiques` change ; l'API reste en v7)

## v2.36.6 — 2026-12-01
- **« Prépare les PDF avant import »** remplace « Nettoyage des fichiers du CCTP » (#147) : étape du tutoriel, bouton des pages de documents d'Aviso (« Prépare les PDF avant import Aviso ») et titre de la page de l'outil. Libellés seulement : l'outil, ses réglages et ses compteurs sont inchangés, rien à recopier dans `Code.gs`

## v2.36.5 — 2026-12-01
- **Nettoyage des fichiers du CCTP : bouton « Ouvrir le dossier créé »** sous le résumé, une fois la copie faite. Chrome ne donne pas le chemin complet d'un dossier et ne peut pas lancer l'Explorateur lui-même : le bouton ouvre l'**Explorateur Windows sur une recherche** du dossier créé dans `C:\Users\` (protocole `search-ms:`, comme le lien « C:\ » des liens d'affaire). Son nom horodaté est unique, il est donc le seul résultat. Chrome demande d'abord « Ouvrir Explorateur Windows ? ». Sur Mac, seul « Copier le nom du dossier » est proposé, à coller dans la recherche du Finder
- Deux compteurs : `nettoyage_ouvrir_dossier`, `nettoyage_copier_nom`. **Recopier `Code.gs` et enregistrer** (libellés seulement, sans redéploiement)

## v2.36.4 — 2026-12-01
- **Champ « Etendue mission » trois fois plus large**, sur l'onglet « Détail du Plan d'Affaire » d'une affaire (`/plans_affaires/edit/…`). Aviso le fige à environ 300 px : un texte de quelques lignes y devenait illisible. Il s'étend maintenant dans la moitié droite du panneau, vide à cet endroit, sans rien déplacer d'autre ; sur une fenêtre étroite, il s'arrête au bord droit (pas de défilement horizontal). Hauteur et contenu inchangés
- Retouche d'affichage seulement : aucun réglage, aucun compteur (pas d'action de l'utilisateur), rien à recopier dans `Code.gs`

## v2.36.3 — 2026-12-01
- Page « Documents provisoires » d'Aviso : le bouton « Nettoyage des fichiers du CCTP avant import Aviso » passe à droite de « Inclure les documents dans @VISO » (il était entre « Ajout multiple » et ce bouton), en haut et en bas de la liste

## v2.36.2 — 2026-12-01
- **Nettoyage des fichiers du CCTP : les fichiers OneDrive « en ligne seulement » sont pris en compte.** Sur un dossier OneDrive, une bonne partie des fichiers restaient de côté comme illisibles : l'API de choix de dossier de Chrome (File System Access) les liste mais refuse de les ouvrir, sans demander à OneDrive de les télécharger. Le dossier source se choisit maintenant par le champ « dossier » classique de Chrome, qui ouvre les fichiers comme toute application au moment de la copie : OneDrive les télécharge alors, comme pour le script PowerShell que l'outil remplace. Chrome demande de confirmer l'« importation » des fichiers : ils ne sont que lus, rien n'est envoyé
- Sans regroupement, les **noms des sous-dossiers** suivent les mêmes règles que ceux des fichiers (retrait de « reçu le », 50 caractères), comme dans le script ; deux dossiers frères devenus homonymes restent distincts (« (2) »)
- Le dossier de travail **peut être créé dans le dossier source**, comme le `_temp_touslesfichiers` du script : rien d'existant n'y est modifié, et un dossier « DatAviso nettoyage … » est ignoré si le dossier source est choisi à nouveau
- Un fichier qui ne se télécharge pas au moment de la copie est signalé dans le résumé, avec la marche à suivre (« Toujours conserver sur cet appareil »)

## v2.36.1 — 2026-12-01
- **Correctif du nettoyage des fichiers du CCTP : « Lecture impossible : A requested file or directory could not be found… »** sur un dossier réel. Un seul élément que Chrome liste sans pouvoir l'ouvrir (fichier en ligne seulement d'un dossier Google Drive ou OneDrive, raccourci ou alias cassé, fichier déplacé pendant la lecture) annulait la lecture de tout le dossier. Chaque fichier est maintenant ouvert dès la lecture : ceux qui échouent sont listés à part, avec leur chemin et la raison, ne sont pas copiés, et la lecture continue avec les autres
- **Le bouton du popup est retiré** : l'outil s'ouvre depuis les pages de documents d'Aviso seulement. Compteur `nettoyage_popup` retiré (`STATS_CLES` et `Code.gs`) : **recopier `Code.gs` et enregistrer**, sans redéploiement
- Tutoriel, README et CLAUDE.md mis à jour

## v2.36.0 — 2026-12-01
- **Nettoyage des fichiers du CCTP avant import Aviso** (#139). Nouveau bouton dans le popup (section « Fichiers du CCTP ») et, sur les pages de documents d'Aviso (adresses en `/revision_documents/` et `/documents_provisoires`), le même bouton dans la barre d'outils d'Aviso, à ses couleurs : sur la révision de documents, après « Copie Docs autre Plan d'affaire » ; sur les documents provisoires, après « Ajout multiple », en haut et en bas de la liste. Si Aviso change et que ces boutons disparaissent, il flotte en bas à droite. Les deux ouvrent la même page de l'extension :
  1. **Dossier source** : choisi dans une fenêtre de Chrome, ouvert **en lecture seule**, sous-dossiers compris. Les fichiers système (`.DS_Store`, `Thumbs.db`, `desktop.ini`, verrous `~$` d'Office) sont ignorés
  2. **Modifications proposées**, chacune décochable, avec l'aperçu de chaque nom avant/après : retrait de la mention « reçu le AAAA-MM-JJ » (aussi `recu_le_…`, entre parenthèses, ou date JJ-MM-AAAA), **noms limités à 50 caractères extension comprise** (l'extension est gardée, le nom est coupé), **regroupement de tous les sous-dossiers** dans un seul dossier. Deux fichiers qui prendraient le même nom deviennent « nom.pdf » et « nom (2).pdf », sans distinction de casse comme Windows et macOS
  3. **Dossier de travail** : un dossier neuf « DatAviso nettoyage AAAA-MM-JJ HHhMM » est créé dans le dossier choisi, puis les fichiers y sont **copiés**. Un dossier choisi à l'intérieur du dossier source est refusé. Le résumé donne le dossier créé, le nombre de fichiers copiés et de noms modifiés, et les erreurs éventuelles
- **Aucun fichier source n'est modifié**, rien ne quitte l'ordinateur, et aucune permission n'est ajoutée : le choix de dossier (API File System Access) est accordé par l'utilisateur à chaque fois, dans la fenêtre de Chrome. Le navigateur ne donne jamais le chemin complet d'un dossier : le résumé nomme le dossier choisi et le dossier créé
- Sept compteurs (invariant 9, nature de l'usage seulement) : ouverture depuis le popup ou depuis Aviso, dossier source choisi, dossier de travail créé, et les trois options utilisées lors d'une copie. Colonne « Nettoyage CCTP » en tête de synthèse. **Recopier `Code.gs` dans l'éditeur Apps Script et enregistrer** (libellés seulement : pas de redéploiement, l'API ne change pas)
- Tutoriel (partie 2), README et politique de confidentialité mis à jour

## v2.35.6 — 2026-12-01
- **Refonte de la page Paramètres**, dans la suite de celle du popup :
  - **L'état du Clausier Commun en tête** : nombre de snippets, date de la dernière actualisation et fréquence automatique, au-dessus de « Consulter le Clausier Commun » et « Actualiser maintenant ». La date était reléguée au pied de page. Le long paragraphe de présentation devient deux lignes et un lien vers le **Tutoriel**
  - **Les réglages d'Aviso sortent des Paramètres avancés** dans une carte « Dans Aviso », toujours visible : avis et conformité, liens réglementaires, liens vers l'affaire. Ce sont les choix courants d'un contrôleur ; restent repliés la temporisation, la fréquence, la participation anonyme, le tableau de référence et le mode administrateur
  - **Liens réglementaires en grille** : une ligne par trame, une colonne par source (avec leurs logos), un tiret là où la source ne publie pas le texte. Les cases étaient en vrac au bout de chaque ligne
  - **Cases et boutons radio à gauche de leur libellé**, à la taille du texte courant ; ils étaient renvoyés au bord droit, à 700 px du libellé
  - **Les couleurs des sources**, comme dans Aviso et le popup : « Ajouter au Clausier Personnel » en jaune, import DatAviso AI en vert, liseré vert sur sa carte ; export et import du Clausier Personnel en boutons neutres. Les vraies icônes d'Aviso remplacent les emojis des titres
  - **L'export à côté de l'avertissement qui le demande** (« Ils ne vivent que dans ce navigateur »), dans un encart jaune ; la zone de test passe après les deux clausiers
  - Le bloc « Mise à jour de l'extension » est retiré : la version reste en pied de page
- Finitions : dates d'import en français, cases et barres de défilement natives sombres en mode sombre, unités des champs numériques alignées
- README, tutoriel et politique de confidentialité mis à jour avec les nouveaux emplacements des réglages. Aucune action nouvelle (le lien Tutoriel est compté à l'ouverture du tutoriel, comme depuis le popup), donc aucun compteur ; `Code.gs` ne change pas

## v2.35.5 — 2026-12-01
- **Refonte du popup**, suite à la critique d'interface du 1er décembre (24/40) :
  - **Une ligne d'état en tête** : nombre de snippets communs et personnels, et date de la dernière synchro du Clausier Commun. Elle répond sans ouvrir les Paramètres à « pourquoi je ne vois pas d'icônes dans Aviso ? ». Si la synchro a échoué (tableau revenu vide), la ligne passe en alerte, contour rouge, avec un lien vers les Paramètres. Elle se met à jour si une synchro se termine popup ouvert
  - **Les clausiers dans la couleur de leur source**, comme dans Aviso et le tutoriel : « Modifier le Clausier Personnel » en jaune (il était en bleu, la couleur du Commun), « Consulter le Clausier Commun » en sarcelle, la couleur du tableau, DatAviso AI en vert. Les vraies icônes d'Aviso remplacent les emojis (📄 désignait à la fois le Clausier Commun et l'import)
  - **Les gestes quotidiens en haut, les actions rares en pied** : partage, avis et Paramètres tiennent chacun sur une ligne au lieu d'occuper 40 % de la hauteur. L'administration passe sous DatAviso AI
  - **DatAviso AI dit d'où vient le fichier** quand rien n'est chargé, et **annonce le remplacement avant le clic** (« Remplacer par un autre fichier .txt ») ; le message de réussite dit ce qui a été remplacé
  - En administration, quand le tableau ne répond pas, les compteurs sont signalés comme « chiffres du dernier relevé »
- **Correctif : texte invisible au survol** de « Copier le lien » et « Statistiques d'utilisation » (texte de la couleur du fond, 1:1). La règle `button:hover` l'emportait sur la classe du bouton ; le popup ne stylise plus l'élément `button` lui-même
- Finitions : cibles d'au moins 24 px (Tutoriel, Vu, Tableau), dates en français quelle que soit la langue du navigateur, liens vers le Google Sheets valides dès l'ouverture (ils valaient `#` le temps de lire les réglages). Jetons `--jaune-ink` et `--vert-ink` ajoutés à `jetons.css`
- Tutoriel et README mis à jour avec les nouveaux libellés. Aucune action nouvelle, donc aucun compteur ; `Code.gs` ne change pas

## v2.35.4 — 2026-12-01
- **Accessibilité des Paramètres et du popup**, suite à l'audit d'interface du 1er décembre :
  - **L'import de fichier se fait au clavier** (DatAviso AI dans le popup et les Paramètres, Clausier Personnel). Le bouton était une étiquette liée à un champ masqué : ni l'un ni l'autre n'entraient dans l'ordre de tabulation, la touche Tab sautait par-dessus. C'est désormais un vrai bouton qui ouvre le choix du fichier
  - **Focus visible sur les cases à cocher et les boutons radio.** La règle des champs de saisie leur retirait le contour et le remplaçait par un halo invisible sur fond blanc. Un contour commun (`:focus-visible`, 2 px bleu) est posé dans `jetons.css` pour les quatre pages ; les champs de saisie gardent leur halo, doublé d'un trait bleu plein
  - **Contrastes au niveau AA** : texte du bandeau « Pensez à épingler » (3,6:1 → encre), boutons sarcelle (4,1:1 → 5,6:1, jeton `--info-plein`), contour des champs (1,6:1 → 3,5:1, jeton `--border-champ`), numéro de version et « Crédits » du pied de page
  - Champs de recherche, zone de test, code administrateur et zone d'édition d'un snippet nommés pour les lecteurs d'écran ; messages d'état (`role="status"`) et alerte de synchro (`role="alert"`) annoncés ; « Paramètres avancés » indique s'il est ouvert ; « Modifier » et « Supprimer » disent de quel déclencheur il s'agit
  - Après Enregistrer, Annuler ou Supprimer dans le tableau du Clausier Personnel, le focus revient sur la ligne au lieu de repartir en haut de la page
- **La suppression d'un article DatAviso AI demande confirmation**, comme celle d'un snippet : un clic de travers le retirait sans retour
- **Paramètres lisibles en fenêtre étroite** (moins de 640 px, ou zoom fort) : les tableaux s'empilent, déclencheur au-dessus du contenu, et la fenêtre de conflit d'import passe sur une colonne. La colonne « Contenu » tombait auparavant à une soixantaine de pixels
- Finitions : l'en-tête des Paramètres s'aligne sur la colonne des cartes, les boutons secondaires réagissent au survol, le champ du code administrateur prend le style des autres champs, le bandeau d'alerte de synchro lit ses couleurs dans les jetons (`--danger-ink` ajouté), et le popup ne garde plus de ligne vide sous chaque section
- Aucune action nouvelle, donc aucun compteur ; `Code.gs` et le tutoriel ne changent pas

## v2.35.3 — 2026-12-01
- **Tutoriel : finitions visuelles, sans changement de contenu.** Les arrondis reprennent l'échelle de `DESIGN.md` (4, 8, 12 px) au lieu de valeurs isolées (5, 6, 14, 16 px), et le liseré des cartes des clausiers passe à 4 px comme dans les Paramètres. En mode sombre, l'ombre des maquettes était une lueur marine sur fond marine : elle passe au noir et détache enfin les maquettes du fond
- Le bouton « C'est parti ! » et « Fermer le tutoriel » montrent le halo de focus au clavier, la sélection de texte prend le voile bleu, et le curseur de la démonstration ne clignote plus quand le système demande moins d'animations
- La maquette du message « Numéro d'affaire … copié » reprend les dimensions réelles de celui de content.js ; les libellés SGO, ShP et C:\ de la barre bleue passent de 10 à 11 px. Les couleurs propres à Aviso des maquettes deviennent des jetons nommés dans `tutoriel.css`
- Aucune action nouvelle, donc aucun compteur ; `Code.gs` ne change pas

## v2.35.2 — 2026-12-01
- **Jetons de couleur et de police regroupés dans `jetons.css`**, chargé par le popup, les Paramètres, les statistiques et le tutoriel avant leur propre feuille. Chaque feuille en recopiait la liste à la main, et une couleur changée à un endroit pouvait diverger ailleurs. Les quatre pages ont été comparées avant et après, capture contre capture, en clair et en sombre : rendu identique, sauf l'ombre des cartes des statistiques en mode sombre, qui prend enfin celle des Paramètres (elle gardait l'ombre du mode clair)
- La carte du Clausier Personnel lit son jaune dans le jeton `--jaune` au lieu d'une valeur écrite en dur
- Ajout de `PRODUCT.md` (contexte produit) et `DESIGN.md` (système visuel), références pour les prochains travaux d'interface ; ils ne font pas partie du paquet
- Aucune action nouvelle, donc aucun compteur ; `Code.gs` et le tutoriel ne changent pas

## v2.35.1 — 2026-11-28
- **Sécurité : une page ne peut plus faire développer un déclencheur pour lire le snippet** (#124, audit H1). Le script tourne sur tous les sites : une page pouvait écrire `/GN4` dans un champ caché, simuler la saisie, puis relire le champ, et obtenir ainsi le texte du snippet, y compris la version personnelle d'un déclencheur commun. L'expansion exige maintenant une saisie réelle : un évènement de confiance, précédé d'une vraie touche sur le même champ. Le seul test `isTrusted` ne suffisait pas : `document.execCommand('insertText')` produit une saisie « de confiance » sans aucune touche
- Effet visible : un déclencheur **collé à la souris** ou **dicté** ne se développe plus. La frappe, Ctrl/Cmd+V et les claviers à composition (accents, IME) fonctionnent comme avant
- Aucune action nouvelle, donc aucun compteur ; `Code.gs` et le tutoriel ne changent pas

## v2.35.0 — 2026-11-27
- **Mode administrateur, réservé au garant du Clausier Commun** (#119). Le code administrateur se définit dans le tableau, avec le menu **Clausier > Définir le code administrateur** (12 caractères au moins), puis s'active dans **Paramètres avancés > Mode administrateur**. Le code n'est pas dans l'extension, dont le code est public : le script n'en garde qu'une empreinte et vérifie chaque demande. Après 10 essais ratés en un quart d'heure, le mode est suspendu un quart d'heure. Un code changé dans le tableau désactive le mode sur les postes qui avaient l'ancien. Il ne s'active que sur le poste où il est saisi
- **Clic droit sur un champ de saisie ou un texte sélectionné, sur tout site** (mode administrateur seulement) : « DatAviso : créer un snippet personnel… » ou « DatAviso : proposer au Clausier Commun… ». La fenêtre reprend le texte sélectionné, à défaut le contenu du champ, et demande un déclencheur. Une proposition **n'écrit jamais dans le Clausier Commun** : elle arrive dans la prochaine revue, en tête et marquée 🛡️ *proposé par le garant*, et ne s'applique qu'avec « Appliquer les décisions ». Elle peut aussi s'ajouter au Clausier Personnel (case cochée par défaut), pour s'en servir aussitôt
- **Le champ est retenu** : après une création ou une proposition au clic droit, le champ est mémorisé, avec l'adresse de la page sans paramètres et l'emplacement du champ. À chaque retour sur cette page, les **icônes d'Aviso** flottent au coin haut droit du champ, pour chaque déclencheur :
  - le « + » gris tant qu'il n'y a pas de snippet personnel : il ouvre la création, avec le déclencheur prérempli ;
  - sinon l'icône jaune du Clausier Personnel ;
  - puis l'icône bleue dès qu'un snippet commun du même déclencheur existe, par exemple après l'adoption de la proposition.

  Un clic **ajoute** le snippet à la fin du champ, sans rien remplacer : une espace dans un champ d'une ligne, un saut de ligne ailleurs. Le ✕, visible au survol, oublie le champ, et les snippets restent dans les clausiers. Les icônes flottent au-dessus de la page sans entrer dans sa mise en page, et n'apparaissent qu'en mode administrateur. Les cellules « Dispositions réalisées » d'Aviso ont déjà leurs icônes et ne sont pas retenues. Au plus 200 champs, les plus anciens oubliés d'abord
- **Compteurs sur l'icône** (mode administrateur) : le badge additionne les **nouvelles installations** et les **propositions à revoir**. Il est rouge s'il y a une nouvelle installation, jaune s'il n'y a que des propositions, car Chrome n'affiche qu'un badge d'une seule couleur. L'infobulle et le popup détaillent les deux. Le bouton « Vu » du popup remet les installations à zéro ; les propositions retombent quand la revue est préparée. Une installation est comptée au premier envoi de ses statistiques : celles qui les ont désactivées n'apparaissent pas. Le compteur s'actualise avec la synchro (toutes les heures par défaut) et à l'ouverture du popup
- **Page de statistiques** (bouton « 📊 Statistiques d'utilisation » du popup) : postes en service, utilisateurs actifs, nouvelles installations, utilisations sur 7 jours, 30 jours, 90 jours ou 12 mois, puis des graphiques (utilisations par jour, utilisateurs actifs et installations par semaine, fonctions principales, versions en service) et le détail par fonction. Seuls des totaux quittent le tableau, jamais une ligne d'utilisateur
- **Nouvelle permission `contextMenus`**, pour le seul menu du clic droit, qui n'est créé qu'en mode administrateur : une installation ordinaire n'a aucune entrée nouvelle. La justification du Store et PRIVACY.md sont mis à jour
- **API v7** : nouvelle action `admin`, sondée par `?probe=admin`. Un script resté en v6 ne reçoit jamais le code et le mode reste inactif. L'action ne lit que `Statistiques`, `Local_Snippets_Backup`, `Revue`, `Revue_Traités` et `Snippets`. Sa seule écriture est la proposition, une ligne de `Local_Snippets_Backup` au nom `GARANT-ADMIN`, nom que la sauvegarde publique refuse
- **Statistiques** : 11 compteurs (activation et désactivation du mode, installations marquées vues, tableau ouvert depuis le compteur, page de statistiques, clic droit personnel et commun, « + », icône jaune et icône bleue d'un champ retenu, champ oublié). Même nature d'usage : PRIVACY.md ne change que pour la permission
- Aucun changement pour les utilisateurs hors mode administrateur, donc pas de mise à jour du tutoriel
- ⚠️ **`Code.gs` est à recopier dans l'éditeur Apps Script, puis à redéployer en « Nouvelle version »** (API v7), et le code administrateur à définir par le menu Clausier

## v2.34.1 — 2026-11-27
- **Tutoriel simplifié, sur une seule page** (#120). Plus d'étapes à faire défiler : une page en deux parties, qui se lit d'un trait.
  - **Les clausiers** : une maquette d'Aviso, puis pour chacun des deux clausiers comment **créer**, **insérer le texte** et **modifier** (« + », icône jaune et crayon pour le Clausier Personnel ; tableau partagé et icône bleue pour le Clausier Commun), les **boutons Réglementation**, et en bonus la frappe d'un déclencheur, avec son exemple animé ;
  - **Améliorations ergonomiques Aviso** : les liens SGO, SharePoint et Explorateur, qui ouvrent les dossiers relatifs à l'affaire, et le clic sur le titre de l'affaire, qui copie son numéro et le rend sélectionnable.
- Retirés du tutoriel : la bienvenue (épingler l'extension), DatAviso AI, le popup, le partage, la corbeille et les boutons d'avis. Ces fonctions ne changent pas
- Aucune action nouvelle, donc aucun compteur (l'ouverture du tutoriel reste comptée) ; `Code.gs` ne change pas

## v2.34.0 — 2026-11-25
- **Liens Légifrance pour toutes les parties de la trame HAND** (#109). La trame HAND d'Aviso réunit plusieurs textes, une partie par texte ; chaque ligne « Art. N » ouvre maintenant l'article du texte de sa partie :
  - « Accessibilité des ERP et des IOP … neufs » : arrêté du 20 avril 2017, comme avant ;
  - « Accessibilité … des bâtiments d'habitation collectifs et des maisons individuelles » : **arrêté du 24 décembre 2015**, articles 1 à 17 (`Art. 6.1 Escaliers` ouvre l'article 6) ;
  - « Accessibilité … des logements destinés à l'occupation temporaire ou saisonnière » : **arrêté du 14 mars 2014**, articles 1 à 5 (`Art. 3.2` ouvre l'article 3) ;
  - « Accessibilité des constructions … - Code du travail » : **arrêté du 27 juin 1994** (lieux de travail), articles 2 à 8 (`Art. 3.II-1 et 2` ouvre l'article 3).
- **Paramètres avancés > Liens réglementaires** : deux nouvelles cases, Légifrance seul et cochées par défaut, « Accessibilité habitation neuve » (les deux parties logements) et « Accessibilité lieux de travail ». La case HAND existante règle la partie ERP
- **Correctif : un « Art. N » de la trame HAND n'ouvre plus l'article N de l'arrêté ERP hors de la partie ERP.** Tout « Art. N » de la trame renvoyait à l'arrêté du 20 avril 2017 : dans la partie logements, « Art. 11. Caractéristiques de base pour tous les logements » ouvrait l'article 11 des ERP, et dans la partie code du travail, « Art. 2 - Cheminement praticable » l'article 2 des ERP. Chaque ligne suit désormais le texte de sa partie, reconnue à sa ligne de titre ; une partie au titre inconnu n'a aucun lien
- Identifiants Légifrance (version en vigueur) relevés le 2026-11-25, l'objet de chaque article contrôlé contre le titre de la rubrique Aviso de même numéro. Aucune permission nouvelle
- **Statistiques** : chaque nouvelle case est comptée dans ses deux sens (« accessibilité habitation / lieux de travail, lien Légifrance désactivé / réactivé »). Même nature d'usage : PRIVACY.md ne change pas
- Tutoriel : la légende des liens réglementaires cite la trame HAND
- ⚠️ **`Code.gs` est à recopier dans l'éditeur Apps Script et à enregistrer** (libellés des quatre compteurs). Aucun déploiement en « Nouvelle version » n'est nécessaire
## v2.33.3 — 2026-11-25
- **Correctif : les boutons d'avis ne passent plus sous « Choix du Plan d'affaire » et « Clausier »** (#115). Même sur grand écran, les deux liens de la cellule Remarques recouvraient « À préc. » et « S.O. » sur les lignes où un avis venait d'être posé : Aviso les fait apparaître à ce moment-là, après le passage de l'extension, et le replacement de la v2.32.1 ne se relançait pas. Il ne faisait rien non plus sur une ligne sans bouton « Descendre l'avis »
- Le replacement mesuré est remplacé par une mise en page qui ne peut plus se chevaucher : la zone des boutons s'élargit à leur largeur réelle, et les deux liens ne prennent plus que leur propre place. Ils se rangent à droite des boutons quand la cellule le permet, et passent sinon à la ligne du dessous, d'eux-mêmes, quel que soit le moment où Aviso les affiche. Avec le menu d'origine (Paramètres avancés > Boutons d'avis), la cellule reste telle qu'Aviso la dessine
- Aucune action nouvelle, donc aucun compteur ; `Code.gs` ne change pas

## v2.33.2 — 2026-11-25
- **Correctif : plus de boutons d'avis sur la page de validation de plan** (#110). Sur les pages dont l'adresse commence par `https://aviso2.bureauveritas.com/verifications/edit/`, les menus déroulants restent ceux d'Aviso, quel que soit le réglage « Boutons d'avis » : l'extension y reconnaissait des menus aux options d'avis et les masquait derrière ses boutons. Ailleurs sur Aviso, rien ne change. Si Aviso arrive sur cette page sans la recharger, les boutons déjà posés sont retirés et les menus réaffichés
- Aucune action nouvelle, donc aucun compteur ; `Code.gs` ne change pas

## v2.33.1 — 2026-11-25
- **Le lien Légifrance de la trame HAND se désactive** : Paramètres avancés > Liens réglementaires, case « Accessibilité ERP neufs, trame HAND », cochée par défaut. Elle s'applique aussitôt aux onglets Aviso ouverts. HAND n'a que la source Légifrance (l'arrêté du 20 avril 2017)
- **Statistiques** : la case est comptée dans ses deux sens (« HAND, lien Légifrance désactivé / réactivé »)
- ⚠️ **`Code.gs` est à recopier dans l'éditeur Apps Script et à enregistrer** (libellés des deux compteurs). Aucun déploiement en « Nouvelle version » n'est nécessaire

## v2.33.0 — 2026-11-25
- **Deux sources réglementaires par ligne : sitesecurite.com et Légifrance** (#106). Sur Aviso, l'icône réglementaire devient deux icônes côte à côte, chacune ouvrant l'article de la ligne dans un nouvel onglet. Trames couvertes :
  - **ERP** : le lien sitesecurite existant, plus Légifrance (règlement de sécurité du 25 juin 1980, 1 189 articles en vigueur) ;
  - **Habitation** (SH-IN, SH-EL, SH-TB) : arrêté du 31 janvier 1986, lignes « Art. N », sur les deux sites ;
  - **BUP incendie** : code du travail, lignes R.4216 et R.4227, sur les deux sites. Les renvois à l'arrêté du 5 août 1992 ouvrent l'article R. de la ligne. Les coquilles « R.4727-33, 37, 38 » du référentiel Aviso sont lues R.4227 ;
  - **BUP accessibilité** : code du travail, R.4214-26 à R.4214-28, sur les deux sites.
- **Paramètres avancés > Liens réglementaires** : une case sitesecurite et une case Légifrance par trame, toutes cochées par défaut. Le changement s'applique aussitôt aux onglets Aviso ouverts. La trame HAND garde son lien Légifrance vers l'arrêté du 20 avril 2017, sans réglage
- Aucune permission nouvelle : ce sont de simples liens, l'extension ne contacte ni Légifrance ni sitesecurite. Les identifiants Légifrance ont été relevés le 2026-11-25 et contrôlés par empreinte (voir l'en-tête de `legifrance-articles.js`)
- À savoir : R.4214-26 et 27 sont abrogés depuis le 1er octobre 2026 (décret n° 2026-531), et les R.4216 le sont par le décret n° 2025-1100 (encore en vigueur au 25 novembre 2026). Légifrance affiche ces articles avec leur statut
- **Statistiques** : chaque case est comptée dans ses deux sens (16 compteurs, « Paramètres : ERP, lien Légifrance désactivé »…). Les clics restent comptés par source (« lien sitesecurite », « lien Légifrance »). Même nature d'usage : PRIVACY.md ne change pas
- Tutoriel : la maquette Aviso montre les deux icônes, et la légende cite les trames couvertes
- ⚠️ **`Code.gs` est à recopier dans l'éditeur Apps Script et à enregistrer** (libellés des 16 compteurs). Aucun déploiement en « Nouvelle version » n'est nécessaire

## v2.32.3 — 2026-11-24
- **Rangement interne des boutons d'avis, sans aucun changement visible.** Couleur et libellé abrégé d'un avis tenaient dans deux tables séparées, qu'il fallait penser à modifier ensemble : elles n'en font plus qu'une (`AVIS_STYLES`). La famille d'un menu — avis ou conformité — est désormais retenue par menu au lieu d'être recalculée pour chaque liste déroulante de la page à chaque scan, la signature de ses options servant de clé pour qu'un menu encore vide ne reste pas classé définitivement. La plage de signes diacritiques de `cleAvis` est écrite en points de code (`\u0300-\u036f`) et non en caractères combinants, qu'un outil normalisant l'Unicode pouvait altérer sans que rien ne le signale
- Équivalence vérifiée sur du code extrait du fichier : normalisation identique sur 18 libellés, table unique fidèle sur les 8 avis, et classement inchangé — y compris le reclassement d'un menu dont les options arrivent après le premier scan

## v2.32.2 — 2026-11-24
- **Correctif : un menu d'avis pouvait être masqué sans aucun bouton pour le remplacer**, laissant la ligne sans aucun moyen de choisir l'avis. Un menu reconnu à son nom mais dont les options n'étaient pas encore chargées (Aviso les remplit parfois par AJAX après le premier scan) recevait une rangée vide, et celle-ci, étant bien présente dans la page, n'était jamais reconstruite quand les options arrivaient. Sans option utilisable, le menu d'origine reste désormais visible, et la rangée est liée au jeu d'options sur lequel elle a été construite : elle est reconstruite dès qu'il change
- **Un menu n'est plus écouté qu'une fois.** L'écouteur `change` qui tient les boutons à jour était posé à chaque construction de rangée, alors que le menu, lui, survit : chaque bascule du réglage en ajoutait un, et les anciens repeignaient des boutons retirés de la page en les maintenant en mémoire. L'écouteur unique retrouve la rangée en cours au moment de l'évènement
- **Le replacement des liens de la cellule Remarques ne force plus un recalcul de mise en page par ligne.** Mesures et déplacements étaient entrelacés cellule par cellule : chaque déplacement invalidant la mise en page, la mesure suivante obligeait le navigateur à la recalculer entièrement. Groupés en passes de lecture puis d'écriture, sur une page de 50 lignes les recalculs forcés passent de 49 à 0, à résultat identique. C'était sensible au redimensionnement de la fenêtre, qui relance le scan en continu
- **Correctif : un clic pouvait colorer le bouton sans enregistrer l'avis.** Chaque bouton retenait la référence de son option ; si Aviso remplaçait les options d'un menu sans remplacer le menu lui-même, cette référence pointait sur une option détachée de la page. Le bouton se colorait et le compteur partait, mais Aviso conservait l'avis précédent. Un bouton retient maintenant la seule **valeur** de son option et la retrouve au moment du clic ; une valeur disparue ne déclenche rien, plutôt que de vider le menu

## v2.32.1 — 2026-11-24
- **Correctif : sur un écran étroit, les boutons d'avis ne recouvrent plus « Choix du Plan d'affaire » et « Clausier »** (#94). Quand la rangée de boutons atteint ces deux liens de la cellule Remarques, ils descendent à la ligne du dessous, à droite du bouton « Descendre l'avis ». Ils reprennent leur place dès que la fenêtre est assez large, ou quand le menu d'origine est rétabli dans les Paramètres
- Les boutons d'avis gardent leur largeur au lieu de se comprimer, ce qui faisait déborder leur texte hors de leur cadre
- Sans bouton « Descendre l'avis » sur la ligne, rien n'est déplacé

## v2.32.0 — 2026-11-24
- **Boutons d'avis : un choix exclusif au lieu de deux cases** (#94). Paramètres avancés > Boutons d'avis propose désormais deux options, dont une seule est cochée : « Remplacer le menu déroulant par des boutons » (**par défaut**) ou « Utiliser le menu déroulant d'origine (sans bouton) ». L'état intermédiaire, boutons et menu affichés ensemble, disparaît
- **Changement visible pour tous** : par défaut, les menus d'avis et de conformité sont désormais **masqués** sous leurs boutons. Le menu reste dans la page, avec sa valeur, et Aviso enregistre l'avis comme avant ; le choix « menu d'origine » le fait réapparaître aussitôt, sans recharger Aviso
- Les réglages précédents sont repris : qui avait décoché « Afficher les boutons d'avis » se retrouve sur « menu d'origine ». Le réglage est désormais une seule clé, `modeAvis`
- **Statistiques** : chaque choix a son compteur (« avis par boutons », « avis par menu d'origine »), qui remplacent ceux des deux anciennes cases (leurs libellés restent dans `Code.gs` pour les lignes déjà reçues)
- ⚠️ **`Code.gs` est à recopier dans l'éditeur Apps Script et à enregistrer** (libellés des deux compteurs). Aucun déploiement en « Nouvelle version » n'est nécessaire

## v2.31.0 — 2026-11-24
- **Option pour masquer les menus déroulants doublés par les boutons** (#94) : Paramètres avancés > Boutons d'avis, case « Masquer les menus déroulants remplacés par les boutons », **décochée par défaut**. Elle masque les menus d'avis et de conformité qui portent une rangée de boutons, et eux seuls
- Le menu masqué reste dans la page avec sa valeur : un bouton le pilote et Aviso l'enregistre comme avant. Il réapparaît aussitôt, sans recharger Aviso, si la case est décochée ou si les boutons sont désactivés : un menu n'est jamais masqué sans remplaçant. Sans les boutons, la case est grisée
- **Statistiques** : la case est comptée dans ses deux sens (« menus d'avis masqués », « réaffichés »)
- ⚠️ **`Code.gs` est à recopier dans l'éditeur Apps Script et à enregistrer** (libellés des deux compteurs). Aucun déploiement en « Nouvelle version » n'est nécessaire

## v2.30.0 — 2026-11-24
- **Boutons colorés aussi sur le menu de conformité** (#94). Les menus « Aucun, Conforme, Non conforme, Hors mission, Sans objet » reçoivent la même rangée de boutons que le menu d'avis, sur une ligne : Conf. en vert, Non conf. en orange, Aucun, H.M. et S.O. en gris, libellé complet au survol. Le menu est reconnu à ses options « Conforme » et « Non conforme », et le menu d'avis reste reconnu comme avant
- La case « Afficher les boutons d'avis » des Paramètres avancés couvre les deux menus
- **Statistiques** : les clics sur les boutons de conformité ont leur compteur, « bouton de conformité », regroupé avec les boutons d'avis en tête de synthèse. Seul l'usage part, jamais la valeur choisie : PRIVACY.md ne change pas
- ⚠️ **`Code.gs` est à recopier dans l'éditeur Apps Script et à enregistrer** (libellé et regroupement du nouveau compteur). Aucun déploiement en « Nouvelle version » n'est nécessaire

## v2.29.1 — 2026-11-24
- **Statistiques : toutes les cases des Paramètres avancés sont comptées**, dans chaque sens et séparément (« … désactivé », « … réactivé ») : sauvegarde anonyme, liens SGO, SharePoint et Explorateur, boutons d'avis. Les statistiques elles-mêmes ne comptent que leur réactivation : leur désactivation est un refus d'être compté, et efface déjà les compteurs en attente
- **La case « Afficher les boutons d'avis »** (#94) est comptée, dans les deux sens et séparément (« boutons d'avis désactivés », « réactivés ») : le nombre d'utilisateurs qui les retirent dit s'ils gênent. Seul le sens du changement part, comme pour tout compteur : même nature d'usage qu'un clic, PRIVACY.md ne change pas. Les clics sur les boutons eux-mêmes sont comptés depuis la v2.28.0
- ⚠️ **`Code.gs` est à recopier dans l'éditeur Apps Script et à enregistrer** (libellés des nouveaux compteurs dans la synthèse). Aucun déploiement en « Nouvelle version » n'est nécessaire, l'API n'a pas changé

## v2.29.0 — 2026-11-24
- **Les boutons d'avis se désactivent** (#94) : Paramètres avancés > Boutons d'avis, case « Afficher les boutons d'avis », cochée par défaut. Le changement s'applique aussitôt sur les onglets Aviso ouverts, sans les recharger ; le menu déroulant d'Aviso reste utilisable dans tous les cas

## v2.28.1 — 2026-11-24
- **Correctif : les boutons d'avis s'affichent sur Aviso** (#94). Ils n'apparaissaient sur aucune ligne : la v2.28.0 reconnaissait le menu à deux options écrites exactement « Favorable » et « Observation », alors qu'Aviso écrit « Observations », au pluriel. Le menu est désormais reconnu à son nom (`verification[…][avis_id]`), relevé sur Aviso, et à défaut à ses options, comparées sans accents, ponctuation ni pluriel final
- **Libellés abrégés, sur une seule ligne** : Aucun, Fav., Obs., H.M., À préc., S.O. Entiers, les six boutons tenaient sur trois lignes dans la colonne Remarques, étroite. Le libellé complet reste dans l'infobulle, et un avis inconnu garde celui d'Aviso

## v2.28.0 — 2026-11-24
- **Boutons d'avis au-dessus du menu déroulant d'Aviso** (#94). Une rangée de boutons colorés reprend les choix du menu (Aucun, Favorable, Observation, Hors mission, À préciser, Sans objet) : un clic choisit l'avis, sans ouvrir le menu. Favorable en vert, Observation en orange, Aucun, Hors mission et Sans objet en gris, À préciser en bleu (couleur non demandée, choisie pour le distinguer). Le bouton de l'avis en cours est plein, les autres au trait
- Le menu reste en place et fait foi : les boutons le pilotent (mêmes évènements qu'un choix à la main, donc même enregistrement par Aviso) et suivent son état, y compris quand Aviso le change lui-même. Il est reconnu au texte de ses options, « Favorable » et « Observation », et non à sa position : une option ajoutée par Aviso apparaît aussi, en gris. Un menu désactivé laisse les boutons inactifs
- **Statistiques** : les clics sur ces boutons sont comptés sous « Boutons d'avis », sans l'avis choisi (une donnée d'Aviso). Même nature d'usage qu'un clic sur une icône : PRIVACY.md ne change pas
- ⚠️ **`Code.gs` est à recopier dans l'éditeur Apps Script et à enregistrer** (libellé et regroupement du nouveau compteur dans la synthèse). Aucun déploiement en « Nouvelle version » n'est nécessaire, l'API n'a pas changé

## v2.27.1 — 2026-11-22
- **Correctif : le clic sur le titre de l'affaire copie bien le numéro** (#87). Dans Aviso, le titre est lui-même un lien ; le clic était pris pour un clic sur un lien du titre, et rien ne se passait. Seul un lien contenu dans le titre laisse désormais le clic passer, et le titre n'ouvre plus rien au clic

## v2.27.0 — 2026-11-22
- **Un clic sur le titre de l'affaire copie son numéro** (#87). Dans la barre bleue d'Aviso, le titre copie le numéro d'affaire dans le presse-papiers, et un message discret, « Numéro d'affaire … copié », apparaît sous le titre puis disparaît seul. Pendant une sélection à la souris (un double-clic sur le numéro, par exemple), le clic ne copie rien et ne remplace pas le presse-papiers : la sélection se copie comme d'habitude. Un clic sur un lien du titre suit ce lien

## v2.26.0 — 2026-11-22
- **Lien Légifrance sur la trame HAND (accessibilité PMR)** (#72). Chaque rubrique de la trame HAND se rattache à un article de l'arrêté du 20 avril 2017 (accessibilité des ERP neufs) : l'icône qui ouvre sitesecurite.com sur les ERP ouvre désormais, sur cette trame, l'article correspondant sur Légifrance, dans un nouvel onglet. Seules les lignes « Art. N » portent l'icône : le numéro est lu dans leur libellé (« Art. 7.1 » mène à l'article 7-1), et les sous-rubriques qui suivent n'en ont pas. L'icône apparaît aussi sur les lignes sans snippet
- Les liens Légifrance pointent sur la version publiée au Journal officiel : la table `legifrance-articles.js` la désigne article par article. Une modification ultérieure de l'arrêté demandera de régénérer la table
- **Statistiques** : l'usage du lien Légifrance est compté à part, dans une colonne « Lien Légifrance » de la synthèse. Il s'agit du même type d'usage que le lien sitesecurite (clic sur un lien externe), donc PRIVACY.md ne change pas
- ⚠️ **`Code.gs` est à recopier dans l'éditeur Apps Script et à enregistrer** (libellé et regroupement du nouveau lien dans la synthèse). Le menu s'exécute avec le code enregistré : aucun déploiement en « Nouvelle version » n'est nécessaire, l'API n'a pas changé

## v2.25.0 — 2026-11-22
- **À la revue, « Texte final » cumule le texte commun actuel et toutes les variantes proposées** (#78). Il ne reprenait que la variante la plus partagée : adopter remplaçait le texte commun au lieu de l'enrichir, et les autres remarques restaient dans leur colonne, à recopier à la main. Le garant élague désormais ce qu'il ne retient pas — retirer est plus sûr que de deviner ce qui manque. Les variantes suivent l'ordre de la revue (la plus partagée d'abord), séparées par un saut de ligne, et un texte commun absent ne laisse pas de ligne vide en tête
- **La détection des retouches suit le nouveau pré-remplissage.** Elle comparait « Texte final » à la proposition seule : avec le cumul, toute ligne laissée intacte serait passée pour retouchée — marquée comme telle, et figée sur un cumul périmé au lieu de suivre les nouvelles variantes à la régénération suivante. Le pré-remplissage est reconstruit depuis la colonne `Variantes (JSON)`, seul endroit où les variantes subsistent intégralement, « Autres variantes » les mêlant à leur nombre d'utilisateurs
- Une revue préparée avant cette version, ou dont la colonne JSON a été retouchée à la main, sera vue comme retouchée, une fois. C'est le sens prudent retenu — son texte est conservé et marqué pour relecture. Accepter aussi la proposition seule aurait effacé en silence la retouche du garant qui écarte sciemment le texte commun, et ce travail ne doit jamais se perdre sans confirmation
- ⚠️ **`Code.gs` est à recopier dans l'éditeur Apps Script et à enregistrer.** Le menu Clausier s'exécute avec le code enregistré : aucun déploiement en « Nouvelle version » n'est nécessaire ici, contrairement aux changements de l'API appelée par l'extension. Aucun fichier de l'extension ne change dans cette version

## v2.24.0 — 2026-11-22
- **L'extension s'appelle désormais DatAviso** (#71). Le nom change partout où il est visible : manifeste, popup, page Paramètres, tutoriel, pied de page, et le courriel de recommandation du bouton de partage
- **La fonctionnalité d'import garde son nom « DatAviso AI »** : l'extension est la marque, l'import en est le module d'analyse. Le chevauchement est voulu
- **Les identifiants internes ne changent pas** : classes CSS des icônes Aviso (`snippet-expander-aviso-*`), identifiant de la fenêtre d'édition, clés de `chrome.storage`, noms des onglets du Sheets. Les renommer aurait cassé les installations existantes et les sauvegardes déjà en place, sans rien apporter — ils ne sont jamais montrés à l'utilisateur
- **Le dépôt devient `yakamatt/DatAviso`.** GitHub conserve une redirection depuis l'ancienne adresse ; le lien « Code source » des Paramètres et l'URL de la politique de confidentialité pointent sur la nouvelle
- ⚠️ **La fiche du Chrome Web Store reste à renommer** : elle se modifie depuis le Developer Dashboard, pas depuis le dépôt, et tout changement de nom passe par une revue Google. L'URL d'installation (`STORE_URL` dans `partage.js`) continuera de fonctionner, son segment `snippet-expander` n'étant qu'un libellé — l'identifiant seul résout l'extension

## v2.23.2 — 2026-11-22
- **Le titre de l'affaire se sélectionne à la souris dans Aviso** (#81). La barre bleue est traitée comme un menu et porte un `user-select: none` : son titre, numéro et intitulé compris, ne pouvait pas être copié, alors que c'est le texte le plus souvent repris de la page — vers un courriel, une recherche ou un nom de fichier. Seul le titre change, le reste de la barre demeure insélectionnable. Les liens qu'il contient ne se glissent plus : un cliqué-glissé y démarrait un glisser-déposer au lieu d'une sélection

## v2.23.1 — 2026-11-07
- **Sécurité : plus aucun ajout de ligne public dans le Clausier Commun** (`Code.gs`, API v6). Le script acceptait encore l'action « append », héritée de l'ancien bouton « + » qui ne s'en sert plus depuis la v2.18.0. Le script étant ouvert à tous et son adresse publique, n'importe qui pouvait ajouter un snippet chez tous les utilisateurs : un déclencheur `e` aurait remplacé chaque « e » tapé, sur tous les sites. L'action et sa sonde `?probe=append` sont retirées du script, et le code de l'extension qui les appelait (sans appelant depuis la v2.18.0) est supprimé
- **Les textes commençant par « = » ne deviennent plus des formules cassées dans le tableau.** Google Sheets lisait « => voir plan » comme une formule invalide : la sauvegarde et la revue affichaient `#ERROR!` et le texte était perdu ; adopté dans la revue, `#ERROR!` partait dans le Clausier Commun. Il transformait aussi « 0612 » en nombre et « 12/03 » en date. Tout texte d'utilisateur est désormais écrit précédé d'une apostrophe, invisible et absente à la relecture : sauvegarde, revue, application des décisions, historique. Les lignes déjà abîmées dans `Local_Snippets_Backup` ne se réparent pas : elles se rectifient au prochain envoi d'un snippet modifié
- ⚠️ **Le script Apps Script doit être redéployé** (« Nouvelle version »). L'extension n'a pas besoin de ce redéploiement pour fonctionner : elle ne se servait plus de l'ajout de ligne

## v2.23.0 — 2026-11-07
- **Retrait de la mise à jour en mode développeur.** Le bloc « Mise à jour de l'extension (mode développeur) » des Paramètres avancés (vérification de la version publiée sur GitHub, deux fois par jour ou à la demande, lien de téléchargement du zip, dossier local), le bandeau « Nouvelle version disponible » et le badge « ⬆ » de l'icône disparaissent. Ils ne servaient qu'à une extension chargée non empaquetée : depuis le Chrome Web Store, Chrome installe les mises à jour tout seul
  - Le bloc « Mise à jour de l'extension » reste, toujours affiché : il indique la version installée
  - **Une permission de moins** : `raw.githubusercontent.com` quitte `host_permissions`, l'extension ne contacte plus que le script Google Sheets. Réduire des permissions ne demande rien aux utilisateurs
  - À la mise à jour, l'alarme de vérification, le badge et les réglages devenus inutiles sont effacés

## Script Google Sheets — 2026-11-07 (synthèses)
*`Code.gs` seul, sans nouvelle version de l'extension : à recoller dans l'éditeur Apps Script.*
- **Synthèse des statistiques hebdomadaire et mensuelle.** Le menu « Clausier » propose deux entrées au lieu d'une : *Synthèse hebdomadaire* (onglet `Synthèse_Hebdo`, semaines ISO du lundi au dimanche, par exemple « 2026 S45 (02/11 au 08/11) ») et *Synthèse mensuelle* (onglet `Synthèse_Mensuelle`)
- **En tête, en jaune** : les utilisations du Clausier Personnel (clavier + icône jaune) et du Clausier Commun (clavier + icône bleue), les clics sur l'icône verte DatAviso AI, puis les clics sur chaque lien externe, une colonne par lien (SGO, SharePoint, sitesecurite, Explorateur). Le détail des autres usages de chaque usage suit, puis les versions en service
- L'ancien onglet `Statistiques_Synthèse` n'est plus mis à jour : il peut être supprimé

## v2.22.0 — 2026-11-07
- **Statistiques d'utilisation anonymes**, pour mesurer l'adoption de l'extension et savoir quelles fonctions servent vraiment. L'extension compte combien de fois chaque fonction a servi, par jour : expansion au clavier (Clausier Commun ou Personnel, et hors Aviso), chaque icône d'Aviso (bleue, jaune, crayon, « + », verte, sitesecurite, corbeille, annulation), liens SGO, SharePoint et Explorateur, imports DatAviso AI, imports et exports du Clausier Personnel, ouvertures du popup, des Paramètres et du tutoriel
  - Les totaux partent avec l'actualisation du Clausier Commun (toutes les heures par défaut) dans un nouvel onglet masqué `Statistiques` du tableau : une ligne par utilisateur (le même `Ref_User` aléatoire que la sauvegarde) et par jour, avec la version, le nombre de snippets personnels et d'articles DatAviso AI. La ligne du jour est remplacée à chaque envoi, jamais additionnée : un envoi retenté ne compte rien deux fois
  - Jamais le texte tapé ou inséré, les pages visitées, les déclencheurs ni les données d'Aviso. Les jours envoyés sont oubliés par le navigateur ; le tableau les garde 24 mois
  - Activées par défaut, désactivables dans Paramètres avancés > Statistiques d'utilisation anonymes (les compteurs pas encore envoyés sont alors effacés). La politique de confidentialité le décrit
  - Côté Google Sheets : **menu « Clausier > Synthèse des statistiques »**, un mois par ligne (installations actives, utilisateurs actifs, versions en service, total de chaque usage), dans l'onglet `Statistiques_Synthèse`
  - ⚠️ **Le script Apps Script doit être redéployé** (API v5) : tant qu'il ne l'est pas, rien n'est envoyé (sonde `?probe=stats`) et les compteurs attendent dans le navigateur
- **Côté Google Sheets : relancer « Préparer la revue » garde le travail en cours.** Les décisions pas encore appliquées et les « Texte final » retouchés à la main étaient effacés : la revue repartait de la proposition, et l'avertissement ne comptait que les décisions, si bien qu'une retouche sans décision se perdait sans prévenir. Ils sont désormais repris par déclencheur, même si la proposition a changé, avec une marque dans la colonne Type (« ✍️ retouche conservée », « 🔄 proposition changée » à relire). Une ligne travaillée qui ne revient pas dans la nouvelle revue est listée avant d'être effacée, sur confirmation
- **Tutoriel : l'étape des icônes Aviso est réécrite.** Les numéros posés sur des icônes de 16 px et la légende à part obligeaient à faire des allers-retours. Les icônes sont plus grandes, sans numéros, et la légende les range par usage (insérer un texte, gérer vos snippets, et aussi), chacune avec son icône ; survoler une ligne la désigne dans la maquette
- Aucune permission ajoutée : le tableau du Clausier Commun était déjà autorisé. À déclarer dans l'onglet « Privacy practices » du Store comme « activité de l'utilisateur » (README, section 6 d)

## v2.21.1 — 2026-11-07
- **Paramètres : la page ne saute plus à la fin de « 🔄 Forcer l'actualisation du Clausier Commun ».** Ouverte depuis le lien « Modifier le Clausier Personnel » du popup (`options.html#clausier`), elle redescendait jusqu'au Clausier Personnel à chaque actualisation : le rechargement des données refaisait le défilement prévu pour l'ouverture. Il n'a plus lieu qu'à l'ouverture de la page, et l'on reste en haut, sur le résultat de l'actualisation
- **Paramètres : la liste « Afficher les snippets » du Clausier Personnel est ouverte par défaut**, au lieu d'être repliée à chaque ouverture de la page. Elle se replie toujours d'un clic
- **Tutoriel** : le titre d'accueil devient « Rédigez vos rapports AVISO beaucoup plus vite »

## Script Google Sheets — 2026-11-07
*`Code.gs` seul, sans nouvelle version de l'extension : à recoller dans l'éditeur Apps Script.*
- **Plus de colonne « folder » dans l'onglet `Snippets`.** L'extension ne s'en servait plus depuis la v2.18.0 (plus d'affichage par dossier dans les Paramètres). Le script ne la lit plus, ne l'écrit plus, et un tableau neuf ne la crée plus ; elle peut être supprimée du tableau sans effet. La colonne « Dossier » de l'onglet `Revue` disparaît aussi
- Une revue préparée avec l'ancien script (11 colonnes) est refusée à l'application, avec un message invitant à la préparer de nouveau : ses colonnes ne correspondent plus

## v2.21.0 — 2026-11-06
- **Tutoriel visuel en 8 étapes**, ouvert dans un onglet à l'installation initiale seulement (jamais à une mise à jour). Il présente l'expansion au clavier (avec une démonstration animée), les deux clausiers, les icônes d'Aviso, DatAviso AI, les liens d'affaire et le popup. Les visuels sont des maquettes HTML avec les vraies icônes de l'extension. La dernière étape invite à partager le lien d'installation. Il remplace l'ouverture des Paramètres à l'installation
- **Lien « 🎓 Tutoriel » en haut du popup** pour le revoir à tout moment
- **Sauvegarde anonyme du Clausier Personnel** dans un nouvel onglet `Local_Snippets_Backup` du tableau du Clausier Commun (`trigger | content | Ref_User | Date`), pour repérer les formulations utiles à intégrer au Clausier Commun. Elle part à chaque actualisation du Clausier Commun (toutes les heures par défaut), avec uniquement les snippets ajoutés ou modifiés depuis l'envoi précédent ; les snippets existants partent à l'installation de cette version
  - `Ref_User` est un identifiant aléatoire, créé à l'installation et identique sur tous les postes du même compte Chrome. Aucun nom ni adresse n'est envoyé
  - Une seule ligne par utilisateur et par déclencheur : la version modifiée remplace la précédente. Le même déclencheur peut exister chez plusieurs utilisateurs. Supprimer un snippet ne le retire pas de la sauvegarde
  - Ce n'est pas une restauration : l'extension ne relit jamais cet onglet, l'export reste la copie personnelle de l'utilisateur, et les Paramètres y incitent
  - Désactivable dans Paramètres avancés > Sauvegarde anonyme du Clausier Personnel
  - Le bouton « 🔄 Forcer l'actualisation du Clausier Commun » lance aussi la sauvegarde et en affiche le résultat : nombre de snippets envoyés, « déjà sauvegardé », ou la raison d'une sauvegarde en attente (script pas encore redéployé, par exemple)
  - ⚠️ **Le script Apps Script doit être redéployé** (API v4) : tant qu'il ne l'est pas, rien n'est envoyé (sonde `?probe=backup`) et l'envoi est retenté à chaque actualisation. L'onglet `Snippets` n'est pas modifié : il reste en ajout seul
- **Les snippets fonctionnent dans le champ « Remarque » d'Aviso.** C'est un éditeur TinyMCE, logé dans une iframe sans adresse où Chrome n'injecte pas l'extension : la frappe n'y était pas vue. La page parente écoute désormais ce type d'éditeur, sur Aviso
- **Infobulle des icônes snippet : plus de ligne vide** entre le titre et le texte du snippet
- **Nouveau déploiement du script Apps Script** (API v4) : l'adresse par défaut change. Les installations existantes qui utilisaient l'ancienne adresse par défaut basculent sur la nouvelle à la mise à jour ; une adresse saisie à la main dans Paramètres avancés est conservée
- **Côté Google Sheets : menu « Clausier » de revue pour le garant du Clausier Commun** (`Code.gs`). *Préparer la revue* liste dans un onglet `Revue` les nouveaux déclencheurs et les variantes de snippets communs trouvés dans les sauvegardes, les plus partagés en premier. On décide ligne par ligne d'adopter (texte retouchable) ou d'ignorer ; *Appliquer les décisions* ajoute ou met à jour `Snippets`, garde l'ancien texte dans `Historique` et ne repropose pas ce qui a été traité. Les onglets de travail sont masqués
- Aucune permission ajoutée

## v2.20.4 — 2026-11-04
- **Liste Plans Affaires : libellés des boutons empilés plus grands.** « SGO » et « ShP » s'écrivent en vrai texte de 11 px, au lieu d'un dessin d'environ 7 px
- **L'icône de l'Explorateur devient « C:\ »** au lieu d'un dossier, en texte comme « SGO » et « ShP » : elle dit à la fois l'outil et où il cherche. Dans la barre bleue, elle prend le même petit cadre que les deux autres
- **La pile ne fait plus grandir la ligne d'affaire.** Les boutons sont resserrés (13 px de haut, collés comme un groupe de boutons) : la pile passe de 52 à 39 px. Elle est posée hors du flux (position absolue) à droite de la loupe, et ne compte donc plus dans la hauteur de la ligne. Si une ligne est trop basse pour l'empiler, les boutons s'y rangent côte à côte ; la disposition est recalculée quand la fenêtre change de taille
- ⚠️ **Limite connue** : la colonne de la loupe s'élargit de 33 px (de 33 à 66 px) pour accueillir la pile de 31 × 39 px, collée à 2 px de la loupe. Le tableau occupant toute la largeur, ce sont les autres colonnes qui rétrécissent, et une ligne peut alors gagner une ligne de texte : mesuré sur la liste enregistrée, aucune ligne sur 10 à 1 920 et 1 280 px de large, une sur 10 à 1 400 px. Afficher les boutons seulement au survol aurait évité cet effet, mais ils doivent rester visibles en permanence

## v2.20.3 — 2026-11-04
- **L'Explorateur cherche dans `C:\Users\`** au lieu de tout le disque `C:`. Ce dossier contient les profils Windows, donc le dossier « Bureau Veritas » de l'utilisateur : la recherche est plus rapide et ne remonte plus de fichiers système. Le chemin est écrit en dur, sans variable d'environnement, comme le demande un lien `search-ms:` (voir v2.20.2)
- **Sur la liste Plans Affaires, les icônes empilées prennent le style de la loupe voisine** : blanc sur fond bleu, au lieu de gris sur fond blanc. Elles reprennent ses classes Bootstrap (`btn btn-primary`), donc les mêmes couleurs, la même bordure et le même survol, qui suivront si Aviso change son thème. Gabarit resserré, de même largeur pour les trois : la pile mesure 52 px de haut. Sur ces boutons, « SGO » et « ShP » perdent leur petit cadre, le fond bleu suffisant à délimiter l'icône ; il reste dans la barre bleue, où l'icône n'a pas de fond

## v2.20.2 — 2026-11-04
- **Correctif : l'icône de l'Explorateur n'ouvrait plus rien depuis la v2.20.1.** La recherche visait `%USERPROFILE%\Bureau Veritas`, mais l'Explorateur ne développe pas cette variable dans un lien `search-ms:` : le dossier était invalide. Une page web ne pouvant pas connaître l'identifiant Windows, la recherche porte de nouveau sur tout le disque `C:`, comme en v2.20.0
- **L'icône SharePoint affiche « ShP »** au lieu de « SP », dans le même cadre que « SGO »

## v2.20.1 — 2026-11-04
- **L'Explorateur cherche dans le dossier « Bureau Veritas » du profil Windows** (`C:\Users\<identifiant>\Bureau Veritas`), où sont synchronisés les documents, au lieu de tout le disque `C:`, ce qui est plus rapide et plus pertinent. Une page web ne pouvant pas connaître l'identifiant Windows, le lien désigne le dossier par `%USERPROFILE%`, que l'Explorateur remplace lui-même par le profil de l'utilisateur connecté
- **Sur la liste Plans Affaires, les trois icônes sont empilées et resserrées** à droite de la loupe : la colonne est étroite. Les marges haute et basse de chaque dessin sont recadrées pour que la pile tienne en 40 px de haut, moins qu'une ligne d'affaire
- **Dans la barre bleue, les icônes sont agrandies** (22 px au lieu de 16) et plus opaques, pour mieux se voir sur le fond bleu

## v2.20.0 — 2026-11-04
- **Liens vers l'affaire sur Aviso** : à partir du numéro d'affaire, trois petites icônes monochromes ouvrent la fiche de l'affaire dans **SGO**, une recherche du numéro dans **SharePoint**, et une recherche des fichiers et dossiers du disque `C:` dans l'**Explorateur Windows**. Elles sont posées à deux endroits :
  - sur la liste **Plans Affaires**, à droite de la loupe « Consulter » de chaque ligne ;
  - dans la **barre bleue** d'une affaire ouverte, à gauche du sélecteur « BTS ». Cette zone d'Aviso étant affichée en ordre inversé, le placement suit le sens réel d'affichage. Sur un en-tête sans sélecteur de métier, les liens se placent après le titre de l'affaire
- Le numéro est pris tel quel, 8 chiffres en général, 7 pour les affaires les plus anciennes (`9012405`)
- **L'Explorateur passe par le protocole `search-ms:` de Windows** : un navigateur ne peut pas lancer l'Explorateur lui-même. Chrome demande d'abord l'autorisation d'ouvrir l'application, que l'on peut donner une fois pour toutes. L'icône n'est pas posée hors de Windows
- **Une case par lien** dans Paramètres avancés > Liens vers l'affaire, toutes cochées par défaut. Le changement s'applique aussitôt dans les onglets Aviso ouverts
- Aucune permission ajoutée : ce sont de simples liens dans la page

## v2.19.0 — 2026-11-03
- **Partager l'extension depuis le popup** : nouvelle rubrique « 🤝 Partager avec mes collègues », en bas. « Copier le lien » place l'adresse de la fiche du Chrome Web Store dans le presse-papiers, « Par e-mail » ouvre un message prérempli qui la contient. Le collègue installe en un clic et reçoit ensuite les mises à jour automatiquement
- **Paramètres, « Consulter le Clausier Commun » devient un bouton**, au même gabarit que « Forcer l'actualisation du Clausier Commun » mais en bleu-vert, pour ne pas confondre l'ouverture du tableau avec l'actualisation
- **Paramètres, Clausier Personnel** : le formulaire d'ajout est toujours visible, et c'est la liste des snippets qui se replie désormais (« Afficher les snippets »). Elle s'ouvre d'elle-même dès qu'une recherche est saisie. Nouveau bouton **« Supprimer tout le Clausier Personnel »**, en bas de la liste, précédé d'un message d'alerte : la suppression est définitive, et le message invite à exporter d'abord
- **Paramètres, DatAviso AI** : les boutons « Importer un fichier .txt » et « Effacer les données DatAviso AI » du popup sont aussi disponibles ici, et remplacent le lien « Tout supprimer ». La date du dernier import se met à jour aussitôt, y compris après un import fait depuis le popup

## v2.18.1 — 2026-11-03
Permissions réduites au strict nécessaire, après un refus du Chrome Web Store (« Purple Potassium », permission demandée mais non utilisée). L'audit complet demandé par le Store a porté sur toutes les permissions, pour éviter un second cycle de revue :
- **`activeTab` retirée**, c'était celle visée par le refus. Aucune fonction ne s'en servait : les onglets ouverts par l'extension passent par `chrome.tabs.create`, qui n'exige aucune permission, et les scripts de contenu tiennent leur accès aux pages de leur déclaration `matches`
- **`notifications` retirée.** Elle ne servait qu'à la vérification de mise à jour GitHub, réservée au mode développeur : une installation depuis le Store ne l'utilisait jamais. La mise à jour disponible reste signalée par le badge de l'icône et le bandeau de la page Paramètres
- **`host_permissions` réduites de `<all_urls>` aux trois hôtes réellement contactés** : `script.google.com` (lecture du Clausier Commun), `script.googleusercontent.com` (où Apps Script redirige sa réponse) et `raw.githubusercontent.com` (vérification de mise à jour). L'expansion de texte et l'intégration Aviso n'en dépendent pas, elles passent par les scripts de contenu. L'adresse de l'application Web saisie dans Paramètres avancés doit désormais commencer par `https://script.google.com/`
- Réduire des permissions ne déclenche aucune demande d'accord chez les utilisateurs déjà installés

## v2.18.0 — 2026-11-02
- **Nouveau : le Clausier Personnel**, des snippets propres à chaque utilisateur, enregistrés dans le navigateur (`chrome.storage.local`, clé `localSnippets`, permission `unlimitedStorage`). Il coexiste avec le Google Sheets, rebaptisé **Clausier Commun**. Au clavier, à déclencheur égal, **le snippet personnel l'emporte**
- **Sur Aviso, deux boutons jaunes en tête de rangée.** L'icône jaune insère le snippet personnel, avec le même aperçu au survol que l'icône bleue. Le crayon jaune ouvre une fenêtre d'édition par-dessus la page, sans quitter Aviso : modifier, supprimer, Ctrl+Entrée pour enregistrer, Échap pour annuler. L'ordre devient : jaune (ou « + »), crayon, bleu, sitesecurite, vert. Chaque icône se place désormais d'après une liste d'ordre unique (`AVISO_ORDER`), toujours après la précédente déjà posée
- **Le bouton « + » crée le snippet dans le Clausier Personnel**, et non plus dans le Google Sheets. Il prend la place de l'icône jaune, ouvre la fenêtre d'édition préremplie avec le texte de « Dispositions réalisées », et n'apparaît que sur les lignes sans snippet personnel, y compris celles qui ont déjà un snippet commun. Plus aucune écriture vers le Sheets n'est émise. `createSnippetRow` et ses garde-fous restent dans `background.js`, inutilisés
- **Un snippet créé par le « + » s'ajoute aussitôt à la cellule Aviso**, sans doublon. La fenêtre étant préremplie avec le texte de la cellule, seul ce qui manque est ajouté : tout le snippet si la cellule était vide, la seule suite si le snippet prolonge le texte de la cellule, rien si le texte a été réécrit (la cellule n'est jamais remplacée). Une modification au crayon ne touche pas le rapport
- **Le champ « Dispositions réalisées » s'agrandit après une insertion** pour montrer tout le texte, jusqu'à 60 % de la hauteur de la fenêtre, avec une barre de défilement au-delà. Il ne rapetisse jamais sous sa taille d'origine. Un champ masqué au moment de l'insertion (mode lecture) prend la bonne hauteur quand on le rouvre pour l'éditer
- **Corbeille au bord droit de chaque cellule** pour en effacer le contenu d'un clic, sur toutes les lignes, même sans code de Référentiel. Elle n'apparaît que si la cellule contient du texte. Pas de confirmation : elle devient aussitôt un bouton « Annuler l'effacement », qui remet le texte et reste disponible tant que la cellule est vide. C'est le seul effacement possible dans Aviso, toujours à l'initiative de l'utilisateur
- **Import et export du Clausier Personnel en .xlsx et .csv**, depuis la page Paramètres, avec un modèle vierge dans les deux formats. Il n'y a aucune bibliothèque : le .xlsx est écrit et lu directement (archive zip, décompression native de Chrome). Le .csv utilise `;` et l'UTF-8 avec BOM pour Excel en français, et un CSV enregistré en Windows-1252 se lit correctement. Le `.xls` (Excel 97-2003) est refusé avec la marche à suivre
- **Un import ne remplace rien sans accord.** Pour chaque déclencheur déjà présent avec un contenu différent, une fenêtre montre les deux contenus et propose Remplacer, Ignorer, Remplacer tout, Ignorer tout ou Annuler l'import. Rien n'est écrit avant la fin
- **Popup refondu.** Il propose désormais « Modifier le Clausier Personnel », qui ouvre les Paramètres sur cette section, et « Consulter le Clausier Commun ». Pour DatAviso AI, il reste l'import de fichier .txt et « Effacer les données DatAviso AI ». S'y ajoutent un lien vers un formulaire de retour, où laisser ses coordonnées si l'on souhaite être recontacté, et le lien Paramètres. Le bouton « Actualiser les données » et le champ de texte collé sont retirés : la synchro automatique continue, et la page Paramètres garde un bouton d'actualisation forcée
- **Le réglage « Intégration Aviso » est supprimé** (popup et Paramètres avancés) : l'intégration est toujours active sur Aviso, et reste sans effet ailleurs
- **Page Paramètres.** L'en-tête présente désormais un résumé des fonctions. La liste « Mes snippets » (Clausier Commun) n'est plus affichée et la section Clausier Personnel prend sa place. « DatAviso » devient « DatAviso AI », et son tableau d'articles est replié par défaut ; il s'ouvre au clic, ou de lui-même dès qu'une recherche est saisie
- ⚠️ **Les snippets du Clausier Personnel ne quittent pas le navigateur** : ils survivent aux mises à jour, mais une désinstallation les efface. La page Paramètres le signale et invite à exporter

## v2.17.0 — 2026-09-05
- **L'import DatAviso accepte les référentiels sans code d'article.** Les trames solidité d'Aviso (LP, ouvrages et éléments d'équipement, et LE, existants) listent des rubriques nommées — « Reconnaissance des sols », « Fondations profondes » — là où la trame sécurité incendie ERP donne des codes d'article. Côté Aviso, `extractRefCode` savait déjà les traiter : faute de `" - "` dans la cellule, il prend le libellé entier. Côté import, aucun en-tête ne pouvait produire un tel code, et ces trames restaient inutilisables
- **Un en-tête peut désormais être un libellé seul**, reconnu à sa position : colonne 0, quand les champs sont indentés. Deux garde-fous, une ligne de champ n'est jamais un en-tête, une ligne commençant par un caractère de séparation ou de puce non plus. Le code est calculé exactement comme dans `content.js`, pour que les deux côtés se recoupent sans conversion
- **Correctif : les codes à suffixe étaient tronqués.** `CH 12-1`, `M 50-1` et `T 38-1` étaient lus `CH12`, `M50` et `T38`, entrant en collision avec l'article de base du même numéro. Le second bloc écrasait le premier à l'affichage et l'icône verte pointait sur le mauvais texte. `(\d+)` devient `(\d+(?:-\d+)?)`
- ⚠️ **Un fichier d'import ne doit contenir que des blocs**, sans bandeau, titre de section ni tableau de synthèse : depuis que la colonne 0 signale un en-tête, une ligne de titre y serait prise pour un article. Un rapport complet se génère donc en deux fichiers, l'un pour la lecture, l'autre pour l'import
- **Correctif : deux rubriques d'un même groupe se confondaient.** Le code d'un référentiel sans code d'article était coupé au premier `" - "`, si bien que « Dallage - données relatives au sol support » et « Dallage - Exigences d'utilisation et conception » donnaient tous deux `DALLAGE`. Le premier bloc importé s'insérait alors dans les deux lignes Aviso. La coupure n'a désormais lieu que si le texte qui précède est bien un code d'article (`CO 24`, `CH 12-1`) ; sinon le libellé entier fait le code. Même règle des deux côtés, `extractRefCode` dans `content.js` et `importedHeader` dans `imported-data.js`. Sur la trame LP complète (175 rubriques), les collisions passent de 6 à 2, les deux restantes étant de vrais homonymes de la trame Aviso (« Alimentation en eau » sous Réseaux divers et sous Plomberie sanitaire, « Portails » à la fois groupe et rubrique), qu'aucun code calculé depuis la seule cellule Référentiel ne peut distinguer
- Compatibilité ascendante vérifiée : les blocs à en-tête `GN 12 — Titre` de l'ancien format sont analysés comme avant

## v2.16.0 — 2026-09-02
- **Le bouton "+" reprend le texte déjà saisi dans "Dispositions réalisées"** pour remplir la colonne `content` du tableau Google Sheets. C'est le geste courant : la disposition est rédigée une fois dans Aviso, puis capitalisée en snippet réutilisable d'un clic, sans copier-coller. La cellule vide donne, comme avant, une ligne au contenu à saisir
- **L'infobulle de l'icône bleue affiche le contenu qui sera inséré**, sous le libellé « Ajouter le contenu du snippet "…" » — de quoi le relire avant de cliquer, comme le fait déjà l'icône verte DatAviso. Recalculée au survol, les `{date}` et `{time}` du contenu étant résolus à l'instant présent ; tronquée à 700 caractères, les infobulles natives ne défilant pas (le texte inséré, lui, n'est jamais tronqué)
- Le texte est lu **au moment du clic**, pas à l'affichage de l'icône : la saisie en cours est bien celle qui part dans le tableau. L'infobulle du "+" indique laquelle des deux situations s'applique
- **Un contenu déjà présent dans le tableau n'est jamais remplacé** : si le déclencheur existe déjà avec un contenu, la ligne est renvoyée telle quelle. Le pré-remplissage ne s'applique qu'à une cellule `content` vide
- ⚠️ **Le script Apps Script doit être redéployé en "Nouvelle version"** (API v3) pour que le pré-remplissage fonctionne. Un script resté en v2 crée la ligne sans contenu — dégradé, mais sans perte : le tableau s'ouvre de toute façon sur la cellule à saisir

## v2.15.1 — 2026-08-25
- **Correctif critique : le bouton "+" pouvait effacer tout le tableau Google Sheets.** Si le script Apps Script n'avait pas encore été redéployé, le POST atteignait l'ancienne version, qui commençait par `sheet.clearContents()` avant d'échouer sur le nouveau format de requête. Le tableau était vidé et aucun snippet n'était créé
- **L'extension vérifie désormais le script AVANT d'écrire** : une requête de contrôle (`?probe=append`) confirme que la version déployée gère l'ajout de ligne. Sans cette confirmation, **aucun POST n'est émis** et l'utilisateur est invité à redéployer. La consigne de redéploiement, en v2.15.0, ne reposait que sur la documentation — elle est maintenant appliquée par le code
- **Une synchro ne peut plus remplacer des snippets par un tableau vide** : si le tableau distant revient vide alors que des snippets sont enregistrés localement, la synchro est refusée, la copie locale conservée, et un bandeau d'alerte s'affiche dans la page Paramètres. Un tableau accidentellement vidé ne se propage donc plus à l'extension, qui garde la dernière copie utilisable

## v2.15.0 — 2026-08-25
- **Nouveau bloc "Tableau de référence"** dans Paramètres avancés : deux champs pour pointer l'extension vers un autre tableau Google Sheets (adresse du tableau, et adresse de l'application Web Apps Script qui sert les données). Les adresses sont validées avant enregistrement ; les liens "Ouvrir le tableau" du popup et de la page Paramètres suivent désormais ce réglage au lieu d'être figés
- **Nouvelle icône "+" sur Aviso**, sur les lignes dont le Référentiel n'a **pas** encore de snippet : elle crée la ligne correspondante dans le tableau Google Sheets (déclencheur `/GN13` par exemple, contenu laissé vide), actualise les données de l'extension, puis ouvre le tableau directement sur la cellule à saisir. Une fois le snippet créé, le "+" s'efface au profit de l'icône bleue habituelle
- **`google-apps-script/Code.gs` : le `doPost` destructif est remplacé par un ajout de ligne.** L'ancienne version vidait tout le tableau avant de le réécrire — un héritage d'avant le passage en lecture seule de l'extension, qui ne l'appelait plus. Un appel inattendu aurait effacé tous les snippets. Le nouveau `doPost` n'ajoute qu'une ligne, et renvoie la ligne existante si le déclencheur est déjà présent plutôt que de créer un doublon
- ⚠️ **Le script Apps Script doit être redéployé en "Nouvelle version"** pour que le bouton "+" fonctionne. Sans cela, l'extension signale un script obsolète au lieu d'ouvrir le tableau à tort

## v2.14.1 — 2026-08-24
- **Corrige des lignes perdues à l'import DatAviso.** Le libellé d'un champ était limité à 29 caractères : une ligne comme `Travaux prévus dans le cadre du projet : …` (38 caractères) n'était pas reconnue comme un champ et, s'agissant de la première ligne du bloc, elle n'était rattachée à rien — elle disparaissait purement et simplement. La limite passe à 80 caractères
- **Plus aucune ligne ne peut être perdue** : une ligne située sous un en-tête d'article et non reconnue comme "Libellé : valeur" est désormais conservée telle quelle, sans libellé, au lieu d'être écartée. C'est le vrai correctif — le plafond de longueur n'était que le déclencheur
- Un libellé contenant un point n'est plus traité comme un champ : c'est ce qui distingue un vrai libellé d'une phrase qui se poursuit et comporte un `:`

## v2.14.0 — 2026-08-24
- **Les zones d'import de données s'appellent désormais "DatAviso"** (popup et page Paramètres)
- **L'infobulle de l'icône verte sur Aviso affiche le texte qui sera inséré**, au lieu de "Ajouter les données importées pour…" — de quoi le relire avant de cliquer. Tronquée à 700 caractères, les infobulles natives ne défilant pas ; le texte inséré, lui, n'est jamais tronqué
- **Nouveau bouton "🗑️ Effacer les données DatAviso"** dans le popup, sous "Ou choisir un fichier .txt". Masqué tant qu'il n'y a rien à effacer, et confirmé avant suppression

## v2.13.0 — 2026-08-24
- **Import de données de dossier par article** : depuis le popup de l'icône, collez un texte (ou choisissez un fichier `.txt`) décrivant les articles sous la forme `GN 12 — Titre` suivie de lignes `Libellé : valeur`. Les libellés ne sont pas figés : toute rubrique est reconnue
- **Nouvelle carte "Données de dossier importées"** dans la page Paramètres : aperçu ligne par ligne (un champ par ligne), recherche, suppression article par article ou en bloc
- **Troisième icône sur Aviso** (verte) sur les lignes dont le Référentiel correspond à un article importé : un clic **ajoute** tous ses champs dans "Dispositions réalisées", à la suite du texte existant et **sans le titre de l'article**
- Chaque import **remplace entièrement** les données précédentes, pour éviter que des articles d'un dossier antérieur ne réapparaissent dans Aviso
- Les trois icônes Aviso (snippet, texte réglementaire, données importées) restent commandées par le même réglage "Intégration Aviso"

## v2.12.0 — 2026-08-21
- **L'icône "texte réglementaire" s'affiche désormais même sans snippet correspondant** : elle ne dépend plus que du Référentiel de la ligne. Une ligne "AM 13", sans snippet `/AM13` défini, propose donc quand même le lien vers l'article — consulter le texte reste utile quand il n'y a rien à insérer. L'icône d'insertion, elle, continue de n'apparaître que si un snippet correspond

## v2.11.0 — 2026-08-21
- **Nouveau bouton "texte réglementaire" sur Aviso** : à côté de l'icône d'insertion, une seconde icône (la favicon de sitesecurite.com, même taille de 16 px) ouvre dans un nouvel onglet l'article du règlement de sécurité ERP correspondant au Référentiel de la ligne — par exemple `GN 4` renvoie vers `sitesecurite.com/contenu/_erp/erpgn/gn04a10.php?id=GN4`, ancré directement sur l'article
- Le bouton n'apparaît que si le code correspond à un article ERP connu : un Référentiel hors règlement ERP n'affiche aucun lien, plutôt qu'un lien menant à une page inexistante
- **Renomme le réglage "Afficher l'icône de suggestion" en "Intégration Aviso"** (il commande désormais les deux icônes)
- **Ce réglage est aussi accessible depuis le popup de l'icône** de la barre d'outils, pour l'activer/désactiver en un clic sans ouvrir la page Paramètres

## v2.10.0 — 2026-08-17
- **Les dossiers de "Mes snippets" démarrent désormais fermés par défaut** (auparavant tous ouverts)
- **Ajoute deux boutons discrets "▾ Tout ouvrir" / "▸ Tout fermer"** au-dessus du tableau, pour déplier/replier tous les dossiers en un clic
- **Corrige le contenu ajouté en double** au clic sur l'icône de suggestion Aviso : l'évènement `input` émis après l'insertion réveillait l'expansion automatique de l'extension (qui réécrivait le snippet), et le `<div>` d'affichage, déjà resynchronisé par Aviso, recevait une seconde copie de notre côté

## v2.9.0 — 2026-08-16
- **Agrandit l'icône de suggestion Aviso** : 8px → 16px
- **La case "Afficher l'icône de suggestion" (Intégration Aviso) est de nouveau cochée par défaut**

## v2.8.3 — 2026-08-14
- **Corrige l'icône de suggestion Aviso qui ne s'affichait pas** (carré gris à la place) : `icons/icon16.png` n'était pas déclarée comme ressource accessible aux pages web (`web_accessible_resources`), une exigence de Manifest V3 pour qu'un script de contenu puisse injecter une image de l'extension dans une page. Ajoutée, restreinte à l'application Aviso uniquement

## v2.8.2 — 2026-08-14
- **Retire l'affichage du domaine** dans Paramètres avancés > Intégration Aviso (texte reformulé en "l'application Aviso")
- **Réduit de moitié la taille de l'icône de suggestion** affichée sur Aviso (16px → 8px)

## v2.8.1 — 2026-08-14
- **Supprime toute mention de l'entreprise** dans les titres/commentaires (le domaine technique nécessaire au fonctionnement est conservé)
- **La case "Afficher l'icône de suggestion" (Intégration Aviso) est désormais décochée par défaut** : il faut l'activer explicitement dans Paramètres avancés pour voir apparaître les icônes sur l'application Aviso

## v2.8.0 — 2026-08-14
- **Inverse l'ordre** des liens/boutons en haut de la page Options : "📄 Ouvrir le tableau Google Sheets" apparaît maintenant avant "🔄 Forcer l'actualisation..."
- **Ajoute une case à cocher "Afficher l'icône de suggestion"** (Paramètres avancés > Intégration Aviso), pour activer/désactiver l'icône de suggestion de snippet sur l'application Aviso sans avoir à désinstaller l'extension. Désactivée par défaut ; il faut l'activer explicitement pour voir apparaître les icônes

## v2.7.0 — 2026-08-14
- **Intégration Aviso** : sur `l'application Aviso`, quand le code du "Référentiel" d'une ligne (ex: "GN 4" dans "GN 4 - Procédure d'adaptation...") correspond au déclencheur d'un snippet, une icône apparaît à côté de "Dispositions réalisées". Un clic **ajoute** le contenu du snippet à la suite du texte déjà présent, sans jamais l'écraser. N'a aucun effet en dehors de ce site

## v2.6.1 — 2026-08-04
- **Corrige `Uncaught (in promise) TypeError: Failed to fetch`** dans `background.js` : les alarmes périodiques (`snippet-sync`, `snippet-update-check`) appelaient `pullFromSheet()`/`checkForUpdates()` sans intercepter les rejets, transformant toute erreur réseau normale (hors ligne, Web App ou GitHub temporairement injoignable) en promesse rejetée non gérée. Ces échecs sont désormais interceptés et simplement journalisés dans la console

## v2.6.0 — 2026-08-04
- **Ajoute un bouton "✏️ Modifier les données"** dans le popup de l'icône, juste au-dessus de "🔄 Actualiser les données" : lien direct vers le tableau Google Sheets, pour éditer les snippets sans passer par la page Options

## v2.5.0 — 2026-08-04
- **Nouveau logo** : remplace les icônes de l'extension (16/32/48/128px) par le nouveau logo fourni (croix + flèche blanches sur fond bleu)
- **Nouvelle palette de couleurs**, dérivée du bleu du logo (`#2d51b2`), appliquée à `options.css` et `popup.css` en clair comme en sombre — remplace la palette teal introduite au rebranding précédent

## v2.4.0 — 2026-08-04
- **Ajoute une section "Crédits"** en bas de la page Options, avec un lien vers le dépôt GitHub
- **Ajoute un champ "Dossier local de l'extension"** (Paramètres avancés, optionnel) : une fois renseigné, l'étape "remplacez les fichiers" de la marche à suivre pour la mise à jour manuelle affiche un lien cliquable direct vers ce dossier (`file://...`) au lieu d'un simple rappel textuel — Chrome ne permettant pas à une extension de connaître automatiquement son propre chemin sur le disque, ce champ doit être renseigné une fois par l'utilisateur
- **Ajoute une "Zone de test"** : un champ de texte libre dans lequel taper un déclencheur existant pour voir l'expansion se produire en direct, avec une explication pensée pour les débutants — pratique pour vérifier que tout fonctionne sans quitter la page

## v2.3.0 — 2026-08-04
- **Nouveau logo** : remplace les icônes de l'extension (16/32/48/128px) par le nouveau logo fourni, et l'affiche dans l'en-tête de la page Options et du popup (à la place de l'emoji ⚡)
- **Nouvelle palette de couleurs**, dérivée du logo (teinte sarcelle/teal), appliquée à `options.css` et `popup.css` : accent, fond, bordures et ombres repensés en conséquence, pour un rendu plus cohérent avec l'identité visuelle, en clair comme en sombre
- Petites retouches "modernes" : coins plus arrondis sur les cartes/boutons/champs, transitions douces sur les boutons et champs
- **Supprime toute mention de "Blaze.Today"** (`manifest.json`, `README.md`) : l'extension ne se présente plus comme une alternative à un produit tiers

## v2.2.0 — 2026-08-02
- **Ajoute une marche à suivre détaillée pour la mise à jour manuelle** (mode développeur) : quand une nouvelle version est disponible, une liste numérotée avec des liens cliquables apparaît (téléchargement direct du zip, ouverture de `chrome://extensions`) au lieu d'une simple ligne de texte
- **Supprime le champ modifiable "URL du dépôt GitHub"** : l'URL est désormais fixée dans le code (`DEFAULT_GITHUB_URL`), plus besoin de la configurer ni de l'enregistrer
- **Supprime le bouton "Enregistrer" de la section mise à jour** : la case "Vérifier automatiquement les mises à jour" s'enregistre désormais automatiquement au clic, comme les autres réglages de Paramètres avancés
- Le bouton de la bannière "Nouvelle version disponible" ouvre maintenant directement la marche à suivre détaillée (au lieu de lancer le téléchargement sans context)

## v2.1.0 — 2026-08-02
- **Ajoute un popup à l'icône de la barre d'outils** (`popup.html`) : le clic sur l'icône ouvre désormais un menu avec un bouton "🔄 Actualiser les données" et un lien vers les Paramètres, au lieu d'ouvrir directement la page complète
- **Supprime la section "Partage & synchro via Google Sheets"** des Paramètres avancés (URL, synchro auto, récupération manuelle) : l'URL du Sheet n'est plus configurable depuis l'interface (voir README pour la modifier dans le code)
- **Ajoute un champ "Fréquence d'actualisation des données"** dans Paramètres avancés (en minutes, 60 par défaut), qui remplace l'ancien menu déroulant de synchro automatique
- **Renomme le bouton principal** "Mise à jour des données..." en **"Forcer l'actualisation des données depuis le tableau Google Sheets"**, avec un texte précisant que la mise à jour est déjà automatique et que ce bouton ne fait que la forcer immédiatement
- **Corrige l'erreur "Impossible de lire manifest.json sur GitHub (404)"** lors de la vérification de mise à jour : causée par la visibilité privée du dépôt GitHub (`raw.githubusercontent.com` est inaccessible sans authentification sur un dépôt privé) — le dépôt est repassé en public

## v2.0.0 — 2026-07-24
- **Simplification majeure : l'extension devient un lecteur en lecture seule.** Les snippets ne se gèrent plus que dans le tableau Google Sheets partagé ; toute la gestion locale est supprimée :
  - Suppression de l'ajout, l'édition directe, la suppression, la duplication et le changement de dossier d'un snippet dans l'extension
  - Suppression du renommage/de la suppression de dossier
  - Suppression complète du concept Partagé/Privé (plus de propriété `shared`, plus d'interrupteur)
  - Suppression de l'import/export XLSX (retrait de la bibliothèque SheetJS, `lib/xlsx.full.min.js`)
  - Suppression des sections "Zone à risque" (envoi manuel, priorité de synchronisation) et "Temporisation avant synchronisation" : il n'y a plus rien à envoyer vers Google Sheets
- **Ajoute un bouton "🔄 Mise à jour des données depuis le tableau Google Sheets"** tout en haut de la page, pour récupérer en un clic les dernières données du Sheet
- **Ajoute un lien direct vers le tableau Google Sheets partagé**, pour modifier les snippets directement à la source
- La récupération remplace désormais entièrement les snippets locaux par le contenu du Sheet (plus de fusion : il n'y a plus d'édition locale à préserver)
- Bump v1.9.1 → v2.0.0 (changement de fonctionnement majeur)

## v1.9.1 — 2026-07-24
- **Corrige la distinction visuelle Partagé/Privé, quasi invisible** : le seul changement de couleur de texte passait inaperçu sur fond blanc. Une ligne "Privé" a maintenant un fond distinctement teinté (en plus du texte atténué), rendant le changement d'état évident au premier coup d'œil

## v1.9.0 — 2026-07-24
- **Ajoute un interrupteur Partagé/Privé dans le formulaire "Ajouter un snippet"**, réglé sur **Privé** par défaut : le choix se fait désormais à la création plutôt que systématiquement en tant que "Partagé" puis à re-régler après coup
- Vérifié que l'apparence de chaque snippet créé correspond bien à son état Partagé/Privé dès son premier rendu

## v1.8.0 — 2026-07-24
- **Met en avant (scroll + focus) le snippet créé, dupliqué ou déplacé de dossier**, juste après le rendu qui suit l'action — son dossier est déplié automatiquement si besoin pour que sa ligne soit visible
- **L'apparence d'une ligne suit maintenant son état Partagé/Privé** : un snippet "Privé" a un texte atténué ; dès qu'il redevient "Partagé" (ou inversement), son apparence est recalculée pour correspondre aux autres lignes du même état
- **Ajoute une temporisation avant synchronisation** (nouveau "Paramètre avancé", 5s par défaut, réglable) : les modifications rapprochées (plusieurs éditions à la suite) sont regroupées en un seul envoi vers Google Sheets au lieu d'un envoi immédiat à chaque changement. Un filet de sécurité envoie immédiatement si l'onglet Options est masqué avant la fin du délai

## v1.7.0 — 2026-07-24
- **Renomme les labels de l'interrupteur "Shared"/"Local" en "Partagé"/"Privé"**
- **Change à nouveau le comportement de l'interrupteur**, qui redevient asymétrique : passer un snippet de **Privé à Partagé** le modifie sur place (il rejoint immédiatement la synchro Google Sheets) ; passer de **Partagé à Privé** ne modifie plus l'original mais crée une **copie indépendante** marquée "Privé", jamais envoyée à Google Sheets — une confirmation détaille l'action dans les deux sens
- **Unifie ce comportement avec le bouton "Dupliquer en local"** des snippets synchronisés, renommé "Dupliquer en privé" : il effectue désormais exactement la même action que le passage Partagé → Privé de l'interrupteur
- Renomme la case à cocher "Local uniquement" en "Privé uniquement"

## v1.6.0 — 2026-07-24
- **Supprime le dossier réservé "Local"** : ce n'est plus un dossier qui détermine si un snippet est synchronisé, mais une propriété explicite `shared` portée par chaque snippet (une migration automatique convertit les anciens snippets du dossier "Local" à l'ouverture)
- **Renomme le label de l'interrupteur "Synced" en "Shared"** (labels désormais "Shared"/"Local")
- **Change le comportement de l'interrupteur** : dans les deux sens, il modifie maintenant le snippet **sur place** (plus de duplication ni de changement de dossier automatique) ; passer sur "Local" retire immédiatement le snippet du Google Sheet partagé, passer sur "Shared" l'y envoie immédiatement — une confirmation rappelle la conséquence dans les deux cas
- **Couleur neutre pour la position "Local"** de l'interrupteur (plus de vert vif)
- **Ajoute une case à cocher "Local uniquement"** en haut de la liste des snippets, pour n'afficher que ceux qui ne sont pas partagés

## v1.5.0 — 2026-07-24
- **Remplace le tag "synced"/"local" par un interrupteur à bascule** sur chaque ligne (fusionne l'ancien tag de provenance et l'indicateur de synchro en un seul contrôle interactif, basé sur le dossier plutôt que l'origine — c'est le dossier qui gouverne réellement la synchro)
  - Passer de **Synced à Local** : duplique le snippet dans le dossier "Local" (jamais synchronisé), sans modifier l'original synchronisé
  - Passer de **Local à Synced** : sort simplement ce snippet du dossier "Local" (pas de copie), il rejoint immédiatement la synchro Google Sheets
  - Une confirmation explique l'action avant de la valider, dans les deux sens

## v1.4.4 — 2026-07-24
- **Rend visibles les erreurs de synchronisation automatique**, jusqu'ici affichées uniquement dans "Paramètres avancés" (masqué par défaut) : un échec (URL non configurée, erreur réseau, erreur du script Google) restait invisible pour qui crée un snippet depuis le formulaire principal, donnant l'impression que la synchro "ne marche pas" sans jamais montrer pourquoi. Le statut apparaît désormais aussi juste sous "Mes snippets", et les erreurs sont loguées dans la console pour diagnostic
- Distingue maintenant explicitement le cas "aucune URL Google Sheets configurée" (le snippet reste local, avertissement clair) d'une véritable erreur réseau/serveur (`chrome.runtime.lastError` détecté séparément)

## v1.4.3 — 2026-07-24
- **Supprime le délai de 10s avant synchro automatique** : toute modification (ajout, édition, changement de dossier, suppression) envoie désormais immédiatement vers Google Sheets, sans debounce. Rend inutile le filet de sécurité `visibilitychange` de la v1.4.2 (plus de délai à couvrir), qui est retiré

## v1.4.2 — 2026-07-24
- **Corrige une perte silencieuse de synchro automatique** : créer un snippet (ou toute autre modification) puis fermer l'onglet Options avant la fin des ~10s de délai faisait disparaître la synchro vers Google Sheets — le snippet restait bien enregistré localement, dans le bon dossier, mais ne partait jamais en ligne. Un filet de sécurité déclenche maintenant l'envoi immédiatement dès que la page devient masquée (`visibilitychange`), au lieu d'attendre la fin du délai

## v1.4.1 — 2026-07-24
- **Annule le glisser-déposer** introduit en v1.4.0 pour changer un snippet de dossier
- Remplacé par une **icône 📁 dédiée**, juste à côté de "Dupliquer en local"/"Supprimer" : au clic, elle se transforme temporairement en sélecteur de dossier (même liste que le formulaire d'ajout, "Nouveau dossier..." inclus), qui redevient une icône une fois le choix fait — pas de `<select>` toujours visible sur chaque ligne, et aucune interférence avec l'édition directe du déclencheur/contenu

## v1.4.0 — 2026-07-24
- **Changement de dossier par glisser-déposer**, à la place du menu déroulant par ligne : une poignée ⠿ dédiée est seule "draggable" (jamais les cellules éditables), pour ne jamais perturber l'édition directe du déclencheur/contenu. On peut lâcher sur l'en-tête d'un dossier ou directement sur une autre ligne de ce dossier
- **Colonne "Contenu" nettement élargie** : `table-layout: fixed` avec largeurs fixes pour Déclencheur/Actions, le reste revenant au Contenu
- Corrige un bug de rendu découvert au passage : `display:flex` posé directement sur le `<td colspan="3">` de l'en-tête de groupe cassait le calcul de largeur de `table-layout:fixed` (Chrome le réduisait à la largeur de la 1re colonne au lieu de sommer les 3 colonnes couvertes) — le flex est maintenant posé sur un wrapper interne, le `<td>` reste un élément de tableau normal

## v1.3.3 — 2026-07-24
- **Corrige l'import automatique à l'installation**, qui n'affichait jamais les snippets importés au premier lancement de la page Options : `chrome.runtime.openOptionsPage()` était appelé sans attendre la fin de `pullFromSheet()` (fetch réseau), donc la page se chargeait et lisait le storage avant que l'import ne soit terminé. Toute la séquence d'installation (réglages par défaut, import, ouverture des paramètres) est maintenant strictement enchaînée avec `await`
- Supprime une condition de course annexe : l'initialisation de `snippets: []` et l'écriture de `pullFromSheet()` visaient la même clé de storage depuis deux chaînes asynchrones indépendantes, sans garantie d'ordre
- La page Options se rafraîchit désormais automatiquement si les snippets changent en arrière-plan (import différé, synchro auto horaire, autre onglet...), au lieu de rester figée jusqu'au prochain rechargement manuel

## v1.3.2 — 2026-07-24
- **Export XLSX : les sauts de ligne sont désormais visibles à l'ouverture.** La bibliothèque XLSX gratuite (SheetJS Community) ne peut pas écrire de style de cellule (wrap text, gras...) — silencieusement ignoré à l'export, vérifié en inspectant le fichier généré. Les sauts de ligne réels étaient déjà conservés dans la donnée, mais restaient invisibles faute de hauteur de ligne suffisante. Correction : largeur de colonnes + hauteur de ligne calculée selon le nombre de lignes de chaque snippet (propriétés de feuille, pas des styles de cellule, donc bien écrites par la version gratuite)

## v1.3.1 — 2026-07-24
- **Refonte visuelle complète** de la page Options : palette chaude (fond parchemin, accent ambre au lieu de l'indigo générique), typographie monospace pour les titres/labels/déclencheurs (en écho au caractère "code" des snippets) associée à une police système soignée pour le corps de texte
- Prise en charge du **mode sombre** (`prefers-color-scheme`), y compris pour les couleurs de dossier générées dynamiquement (posées en style inline, donc gérées explicitement en JS)
- Palette de couleurs de dossier resserrée à un jeu de teintes choisies (au lieu d'un arc-en-ciel de teinte aléatoire), plus harmonieuse avec le reste de l'interface
- Note de synchronisation par ligne remplacée par une puce compacte avec infobulle, moins envahissante visuellement que le paragraphe précédent

## v1.3.0 — 2026-07-24
- **Export/Import remplacés par du XLSX natif** (via SheetJS, incluse localement dans `lib/`) au lieu du CSV
- **Dossier "Local" réservé** : les snippets qu'il contient ne sont jamais envoyés à Google Sheets, quoi qu'il arrive ; tous les autres dossiers sont synchronisés. Toujours proposé dans les listes de dossiers, marqué 🔒
- **Synchro automatique après modification** : tout ajout/édition/suppression/changement de dossier programme un envoi vers Google Sheets ~10s plus tard (debounce), sans confirmation, sauf pour le dossier "Local" qui en reste exclu — remplace l'ancienne confirmation systématique sur les snippets synchronisés
- **Bouton "+" sur chaque en-tête de dossier** pour ajouter rapidement un snippet dans ce dossier précis
- **Changement de dossier d'un snippet existant** : un petit sélecteur de dossier apparaît maintenant sur chaque ligne du tableau
- **Vérification d'unicité à la création** : si le déclencheur existe déjà côté synchronisé, une confirmation prévient que la version locale sera prioritaire sur la version en ligne
- `content.js` : à longueur de déclencheur égale, un snippet local gagne désormais toujours face à un snippet synchronisé (résout une ambiguïté d'ordre lors de doublons)
- **Bannière d'incitation à épingler l'extension** dans la barre d'outils, affichée à la première installation (page Options ouverte automatiquement)

## v1.2.4 — 2026-07-24
- Suppression de la section "Dossiers" (chips) devenue redondante
- Renommer/supprimer un dossier se fait maintenant directement depuis l'en-tête de groupe du tableau des snippets, via deux icônes (✏️ renommer, 🗑️ supprimer) alignées à droite

## v1.2.3 — 2026-07-24
- URL Google Sheets par défaut remplacée par un nouveau déploiement à jour (structure `trigger`/`content`/`folder`, sans `description`) — corrige l'ancien déploiement qui ne renvoyait jamais de dossier et réécrivait une colonne "description" vide à chaque envoi

## v1.2.2 — 2026-07-24
- La synchro automatique "Toutes les heures" est désormais forcée à l'activation si elle est encore sur "Désactivée" — s'applique aussi bien aux nouvelles installations qu'aux installations existantes dont ce réglage datait d'avant l'introduction de ce défaut (recalculé à chaque installation/mise à jour de l'extension)

## v1.2.1 — 2026-07-24
- Les snippets synchronisés (🔒) sont désormais **modifiables directement** dans le tableau (déclencheur et contenu), au lieu d'être en lecture seule
- Toute modification d'un snippet synchronisé déclenche une confirmation explicite ("action non annulable, appliquée à tous les utilisateurs") puis renvoie immédiatement l'ensemble de vos snippets locaux vers le Google Sheet partagé (même mécanisme que "Envoyer vers Google Sheets")
- Le texte d'aide associé a été mis à jour en conséquence (page Options + README)

## v1.2.0 — 2026-07-24
- **Préparation pour la publication sur le Chrome Web Store** (voir README section 7)
- Système de mise à jour adaptatif : la page Options détecte via `chrome.management.getSelf()` si l'extension tourne en mode développeur ou a été installée normalement (Store) — le bloc GitHub/zip manuel n'est affiché qu'en mode développeur ; en mode normal, un message indique que les mises à jour sont automatiques (gérées par Chrome), et l'alarme de vérification GitHub en arrière-plan est également désactivée dans ce cas
- **Champ "description" supprimé partout** (formulaire d'ajout, tableau, CSV, Google Sheets/`Code.gs`) : les snippets n'ont plus que déclencheur + contenu + dossier
  - ⚠️ Changement de structure du Google Sheet partagé : la colonne "folder" passe de la colonne D à la colonne C. Après avoir redéployé `Code.gs`, pensez à supprimer la colonne "description" de votre Sheet (ou faites un "Envoyer vers Google Sheets" depuis l'extension pour reconstruire automatiquement la bonne structure à partir de vos données locales)
- À la première installation, l'extension importe désormais automatiquement les snippets partagés par défaut depuis une URL Google Sheets pré-configurée, avec synchro auto activée toutes les heures

## v1.1.3 — 2026-07-23
- "Vérifier automatiquement les mises à jour" est désormais coché par défaut (nouvelles installations)
- Temporisation avant expansion : 500 ms par défaut (au lieu de 1000 ms)
- Synchro automatique : la première fois que vous renseignez l'URL Google Sheets et enregistrez, l'intervalle passe automatiquement à "Toutes les heures" au lieu de "Désactivée"

## v1.1.2 — 2026-07-23
- Bouton "⬇️ Télécharger la mise à jour" ajouté (bannière + Paramètres avancés) quand une nouvelle version est détectée sur GitHub : télécharge directement le zip du dépôt (via codeload.github.com) pour appliquer la mise à jour manuelle

## v1.1.1 — 2026-07-23
- Correctif : la section "Paramètres avancés" restait visible par défaut (le CSS `display:flex` écrasait l'attribut `hidden`) — elle est maintenant bien repliée au chargement
- Gestion des dossiers repensée graphiquement : chips colorés (couleur déterministe par nom), compteur de snippets par dossier, renommage et dissociation directement depuis les chips
- Le tableau des snippets est désormais groupé par dossier avec des en-têtes de groupe repliables (clic pour plier/déplier)
- La création d'un snippet utilise un menu déroulant de dossiers existants (+ option "Nouveau dossier") au lieu d'un champ texte libre
- Un seul zip fourni par livraison (le zip protégé par mot de passe n'est généré que sur demande, pour contourner un blocage Gmail)

## v1.1.0 — 2026-07-23
- Fusion intelligente lors de la synchro : les snippets locaux ne sont plus jamais effacés par une récupération Google Sheets (fusion par déclencheur, priorité configurable)
- Édition inline directement dans le tableau des snippets (enregistrement automatique au blur)
- Numéro de version + date de build + date de dernière synchro affichés en bas de la page Options
- Dossiers de snippets optionnels (champ "folder" + filtre dans la liste)
- Clic sur l'icône de la barre d'outils → ouvre directement les paramètres (le popup de recherche a été retiré)
- Respect des sauts de ligne et de la mise en forme lors de l'expansion dans les champs contenteditable (Gmail, éditeurs riches, etc.) via insertion de `<br>`
- Les snippets importés depuis Google Sheets sont verrouillés en lecture seule (🔒), avec une note et un bouton "Dupliquer en local" pour les personnaliser
- Nouvelle zone "Paramètres avancés" (masquée par défaut) :
  - Temporisation réglable avant expansion (par défaut 1000 ms)
  - Choix du sens de priorité de synchronisation (Google Sheets vs local)
  - Bouton "Envoyer vers Google Sheets" déplacé ici, avec confirmation obligatoire (action destructive)
  - Vérification de mise à jour depuis un dépôt GitHub (comparaison de version + notification)

## v1.0.0 — 2026-07-23
- Version initiale : expansion de texte, gestion des snippets, import/export CSV, synchro Google Sheets basique (écrasement), popup de recherche rapide
