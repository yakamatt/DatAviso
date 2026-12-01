# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

(Extension Chrome Manifest V3 : pages d'extension — popup, Paramètres, statistiques, tutoriel — et interface injectée dans les pages d'Aviso.)

## Users

- **Contrôleurs techniques de Bureau Veritas** qui rédigent leurs rapports dans **Aviso**, l'application de contrôle technique bâtiment de BV : sécurité incendie ERP, habitation, accessibilité (HAND), BUP code du travail, missions solidité (LP, LE). Ils travaillent au bureau, surtout sous Windows, ligne par ligne dans la cellule « Dispositions réalisées » de chaque rubrique du Référentiel.
- **Le garant du Clausier Commun** (Matthieu) : tient le Google Sheets partagé, arbitre les propositions issues des clausiers personnels (menu Clausier > revue), suit l'adoption par le mode administrateur.
- **Cible : tout Bureau Veritas.** La diffusion passe par le Chrome Web Store et le bouche-à-oreille entre collègues (bouton « Partager avec mes collègues »).

## Product Purpose

DatAviso réduit le temps de rédaction des rapports dans Aviso. Il insère d'un clic ou d'un déclencheur clavier des textes types, ouvre le texte réglementaire de la rubrique, réinjecte les données d'un dossier analysé (DatAviso AI) et raccourcit les gestes répétitifs d'Aviso (avis en boutons, liens vers l'affaire).

Réussite, par ordre d'importance confirmé :
1. **Moins de temps passé à rédiger** un rapport.
2. **Un bon Clausier Commun** : complet, juste, enrichi par ce que les utilisateurs écrivent dans leur Clausier Personnel.

## Positioning

Un expanseur de texte générique ne connaît ni le Référentiel d'Aviso ni la réglementation. DatAviso reconnaît le code de chaque ligne (`GN 4`, `Art. 29 bis`, `R.4216-…`) et y pose, au bon endroit, le snippet personnel, le snippet commun, le lien vers l'article (sitesecurite.com, Légifrance) et les données du dossier. Le Clausier Commun est la base partagée du métier, entretenue par un garant et alimentée par l'usage réel.

## Operating Context

- **Aviso** (`aviso2.bureauveritas.com`) : pages chargées en AJAX, cellules textarea, menus d'avis, éditeur TinyMCE du champ « Remarque ». L'extension s'y greffe sans en changer le fonctionnement.
- **Clausier Commun** : Google Sheets partagé, lu par l'extension via un Apps Script ; seul le garant y écrit.
- **Clausier Personnel** : dans le navigateur de chaque utilisateur, importable et exportable en `.xlsx` / `.csv`.
- **DatAviso AI** : fichier `.txt` par article produit par l'analyse d'un dossier (CCTP, notice de sécurité, RICT), importé dans l'extension.
- Outils voisins de l'affaire : SGO, SharePoint, Explorateur Windows.
- Le tutoriel s'ouvre à l'installation ; il n'y a pas de page de notes de version.

## Capabilities and Constraints

- JavaScript natif, aucune dépendance, aucune étape de build ; vérification manuelle dans Chrome.
- **Rien n'est écrasé ni effacé dans Aviso sans un clic explicite** ; toute insertion s'ajoute à la suite.
- Aucune permission ou hôte que l'extension n'utilise pas (refus Store déjà subi).
- Statistiques anonymes : la nature d'un usage, jamais un texte, une adresse ni une donnée d'Aviso.
- Toute action nouvelle de l'utilisateur est comptée dès sa création.
- Les invariants détaillés et leur origine sont dans `CLAUDE.md`.

## Brand Commitments

- Nom : **DatAviso** (ex Snippets-Expander). Vocabulaire du produit : Clausier Commun, Clausier Personnel, DatAviso AI, déclencheur, snippet, garant.
- Démarche **soutenue par la hiérarchie de Bureau Veritas**, sans être l'application officielle : l'usage d'un nom ou d'une identité visuelle BV reste à confirmer au cas par cas, il n'est pas acquis.
- Langue : français, ton clair et professionnel.
- Dans Aviso, les codes couleur des icônes sont fonctionnels et appris par les utilisateurs : jaune = Clausier Personnel, bleu = Clausier Commun, vert = DatAviso AI, gris = création.

## Evidence on Hand

- Statistiques d'utilisation réelles (onglet `Statistiques` du Sheets, page Statistiques du mode administrateur).
- Exemples d'analyses de dossiers réels dans le dossier partagé du projet (`Agent DatAviso/Exemple analyse/`).
- Aucun témoignage, chiffre de gain de temps ni nombre d'utilisateurs publié : ne pas en inventer.

## Product Principles

1. **Le temps du contrôleur d'abord** : chaque fonction se juge au geste qu'elle épargne dans Aviso.
2. **Ne jamais trahir le rapport** : ajouter, jamais remplacer ; un effacement s'annule.
3. **Aviso reste Aviso** : l'extension s'intègre à ses conventions au lieu d'en imposer de nouvelles.
4. **Le Clausier Commun est un bien partagé** : une seule source d'autorité, enrichie par l'usage, sous le contrôle du garant.
5. **Mesurer sans surveiller** : compter les usages pour décider, sans jamais collecter de contenu.

## Accessibility & Inclusion

Aucune exigence particulière confirmée (question ouverte : public, écrans, besoins d'accessibilité).
