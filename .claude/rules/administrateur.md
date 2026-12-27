---
paths:
  - "content.js"
  - "aviso.js"
  - "background.js"
  - "regles.js"
  - "popup.*"
  - "options.*"
  - "statistiques.*"
  - "google-apps-script/**"
---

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
