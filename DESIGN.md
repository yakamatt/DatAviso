---
name: DatAviso
description: Textes types, liens réglementaires et données de dossier insérés d'un clic dans Aviso
colors:
  encre-marine: "#16213d"
  encre-ardoise: "#5b6a8f"
  encre-brume: "#97a3c2"
  papier-bleute: "#f2f4fb"
  surface-blanche: "#ffffff"
  trait-clair: "#dde3f3"
  trait-appuye: "#c3cdea"
  bleu-commun: "#2d51b2"
  bleu-commun-profond: "#1f3d8f"
  voile-bleu: "#e6ebfa"
  sarcelle-tableau: "#1c8a92"
  voile-sarcelle: "#e2f4f5"
  jaune-personnel: "#f2b705"
  jaune-personnel-encre: "#3d2e00"
  voile-jaune: "#fdf3d0"
  vert-dossier: "#0f8a5f"
  rouge-effacer: "#b3261e"
  voile-rouge: "#fbeceb"
  trait-rouge: "#eccbc8"
  avis-favorable: "#2e7d32"
  avis-observation: "#e67e22"
  avis-a-preciser: "#1f6fb2"
  avis-neutre: "#6b6b6b"
typography:
  display:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(26px, 3.2vw, 36px)"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "ui-monospace, SF Mono, JetBrains Mono, Menlo, Consolas, Liberation Mono, monospace"
    fontSize: "21px"
    fontWeight: 700
    letterSpacing: "-0.01em"
  title:
    fontFamily: "ui-monospace, SF Mono, JetBrains Mono, Menlo, Consolas, Liberation Mono, monospace"
    fontSize: "15.5px"
    fontWeight: 700
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, Helvetica Neue, Arial, sans-serif"
    fontSize: "13.5px"
    fontWeight: 400
    lineHeight: 1.5
  hint:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, Helvetica Neue, Arial, sans-serif"
    fontSize: "12.5px"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "ui-monospace, SF Mono, JetBrains Mono, Menlo, Consolas, Liberation Mono, monospace"
    fontSize: "11px"
    fontWeight: 700
    letterSpacing: "0.05em"
rounded:
  code: "4px"
  control: "8px"
  panel: "10px"
  card: "12px"
  pill: "999px"
spacing:
  xs: "6px"
  sm: "10px"
  md: "14px"
  lg: "20px"
  card-x: "24px"
  card-y: "22px"
components:
  button-primary:
    backgroundColor: "{colors.bleu-commun}"
    textColor: "{colors.surface-blanche}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "9px 16px"
  button-primary-hover:
    backgroundColor: "{colors.bleu-commun-profond}"
  button-secondary:
    backgroundColor: "{colors.voile-bleu}"
    textColor: "{colors.bleu-commun-profond}"
    rounded: "{rounded.control}"
    padding: "9px 16px"
  button-tableau:
    backgroundColor: "{colors.sarcelle-tableau}"
    textColor: "{colors.surface-blanche}"
    rounded: "{rounded.control}"
    padding: "9px 16px"
  button-danger:
    backgroundColor: "transparent"
    textColor: "{colors.rouge-effacer}"
    rounded: "{rounded.control}"
    padding: "9px 16px"
  button-personnel:
    backgroundColor: "{colors.jaune-personnel}"
    textColor: "{colors.jaune-personnel-encre}"
    rounded: "{rounded.control}"
    padding: "8px 14px"
  input:
    backgroundColor: "{colors.surface-blanche}"
    textColor: "{colors.encre-marine}"
    rounded: "{rounded.control}"
    padding: "9px 12px"
  card:
    backgroundColor: "{colors.surface-blanche}"
    rounded: "{rounded.card}"
    padding: "22px 24px"
  code-trigger:
    backgroundColor: "{colors.voile-bleu}"
    textColor: "{colors.bleu-commun-profond}"
    rounded: "{rounded.code}"
    padding: "1px 6px"
  pastille-avis:
    textColor: "{colors.avis-favorable}"
    rounded: "{rounded.panel}"
    padding: "1px 5px"
  lien-tutoriel:
    backgroundColor: "{colors.voile-bleu}"
    textColor: "{colors.bleu-commun-profond}"
    rounded: "{rounded.pill}"
    padding: "4px 9px"
---

# Design System: DatAviso

## Overview

**Creative North Star: « Le carnet du contrôleur »**

DatAviso ressemble à un carnet de travail bien tenu : un papier légèrement bleuté, des fiches blanches posées dessus, des titres tapés à la machine (police à chasse fixe) et un code couleur appris une fois pour toutes. Chaque couleur vive désigne une source de texte, jamais une humeur. L'interface est dense et calme, faite pour un professionnel qui revient vingt fois par jour au même geste.

Le système vit sur deux terrains. Dans les pages de l'extension (popup, Paramètres, statistiques, tutoriel), il a sa propre identité. Dans Aviso, il se fait invité : des icônes de 16 px et des pastilles d'avis qui se glissent dans la mise en page de l'application sans la redessiner, et une fenêtre d'édition isolée dans un Shadow DOM qui reprend les jetons des Paramètres.

Le tutoriel est la seule surface qui s'autorise un peu d'ambiance (deux halos radiaux bleu et jaune sur le fond, titre en grand corps) ; il reste du même monde.

**Key Characteristics:**
- Bleu marine et papier bleuté, en clair comme en sombre (`prefers-color-scheme`).
- Titres et libellés en police à chasse fixe, texte courant en police système.
- Code couleur fonctionnel : jaune = Clausier Personnel, bleu = Clausier Commun, vert = DatAviso AI, gris = création, sarcelle = le tableau Google Sheets.
- Fiches blanches à coins doux (12 px), ombre ambiante légère.
- Aucune police web, aucune image décorative : polices système et SVG écrits à la main.

## Colors

Une base froide et neutre, bleu marine sur papier bleuté, où chaque teinte vive porte un sens précis.

### Primary
- **Bleu Commun** (#2d51b2) : actions principales, liens, focus, titres de colonnes actives. C'est aussi la couleur du logo et de l'icône du Clausier Commun dans Aviso. En sombre : #6a8ce0.
- **Bleu Commun profond** (#1f3d8f) : survol des boutons, texte des boutons secondaires, déclencheurs dans les tableaux, liens en texte. En sombre : #8aa6ea.
- **Voile bleu** (#e6ebfa) : fond des boutons secondaires, des `code` de déclencheur, halo de focus. En sombre : #1c2647.

### Secondary
- **Jaune Personnel** (#f2b705) : tout ce qui touche au Clausier Personnel. Liseré supérieur de sa carte (4 px) et de la fenêtre d'édition (5 px), fond des icônes jaune et crayon, bouton « Enregistrer » de la fenêtre. Toujours avec l'**encre jaune** (#3d2e00) par-dessus, jamais du blanc. Voile associé : #fdf3d0 (fond de `code` et halo de focus dans la fenêtre).
- **Sarcelle Tableau** (#1c8a92) : ce qui mène au Google Sheets (bouton « Consulter le Clausier Commun ») et les bandeaux d'information (épingler l'extension). Voile : #e2f4f5. En sombre : #4fc2c9 sur #123033. Sous un texte blanc, un bouton plein prend la sarcelle foncée `--info-plein` (#15737b, 5,6:1) ; le texte d'un bandeau sur le voile reste en encre, la sarcelle n'y sert qu'au contour.

### Tertiary
- **Vert Dossier** (#0f8a5f) : l'icône DatAviso AI dans Aviso. Le tutoriel utilise une variante proche (#1f8a4c) pour ses repères verts.

### Neutral
- **Encre marine** (#16213d) : texte principal. En sombre : #e8ecf7.
- **Encre ardoise** (#5b6a8f) : texte secondaire, aides, libellés de champs, et le trait de l'icône « + ». En sombre : #8f9ac0.
- **Encre brume** (#97a3c2) : pied de page, version, crédits.
- **Papier bleuté** (#f2f4fb) : fond de page et des encarts internes (formulaire d'ajout). En sombre : #0d1220.
- **Surface blanche** (#ffffff) : cartes, champs, fenêtres. En sombre : #161d33.
- **Trait clair** (#dde3f3) et **trait appuyé** (#c3cdea) : bordures de cartes et séparateurs, puis bordures de champs.

### États et avis
- **Rouge Effacer** (#b3261e), voile #fbeceb, trait #eccbc8 : actions destructrices et alertes de synchronisation, toujours en contour, jamais en aplat.
- **Pastilles d'avis dans Aviso** : Favorable / Conforme #2e7d32, Observation / Non conforme #e67e22, À préciser #1f6fb2, Aucun / Sans objet / Hors mission #6b6b6b. Elles parlent la langue d'Aviso, pas celle de l'extension.

### Named Rules
**La règle de la source.** Une couleur vive désigne une source de texte, et une seule : jaune = Personnel, bleu = Commun, vert = DatAviso AI, sarcelle = le tableau partagé. On n'emprunte jamais l'une de ces teintes pour décorer, ni pour un état (succès, alerte).

**La règle de l'encre foncée sur jaune.** Sur le jaune, le tracé et le texte sont toujours #3d2e00 : le blanc ne se lit pas à 16 px.

## Typography

**Display / texte courant :** pile système (-apple-system, Segoe UI, Helvetica Neue, Arial)
**Titres / libellés :** pile à chasse fixe (ui-monospace, SF Mono, JetBrains Mono, Menlo, Consolas)

**Character:** la chasse fixe donne aux titres l'allure d'un relevé ou d'une fiche technique et rappelle les déclencheurs (`/GN4`) ; la police système garde la lecture du texte courant familière sous Windows comme sur Mac.

### Hierarchy
- **Display** (700, clamp(26px, 3.2vw, 36px), 1.15) : titres de partie du tutoriel uniquement, en police système.
- **Headline** (700, 21px, chasse fixe) : nom « DatAviso » en tête des Paramètres (18 px dans les statistiques, 15 px dans le popup).
- **Title** (700, 15.5px, chasse fixe) : titres de cartes. 12.5 px pour les sections du popup.
- **Body** (400, 13.5px, 1.5) : texte, champs, cellules de tableau, boutons. 15.5px / 1.6 dans le tutoriel.
- **Hint** (400, 12.5px, 1.55, encre ardoise) : aides sous les champs et explications.
- **Label** (700, 11px, chasse fixe, capitales, +0.05em) : en-têtes de tableau, sous-titres des paramètres avancés, sur-titres numérotés du tutoriel (« 1 · LES CLAUSIERS »).

### Named Rules
**La règle de la machine à écrire.** La chasse fixe est réservée aux titres, aux libellés en capitales et aux déclencheurs. Jamais pour un paragraphe.

## Layout

- **Paramètres** : colonne unique centrée, `max-width` 900 px, cartes empilées avec 20 px d'écart, marges de page 32 × 40 px. L'en-tête (logo, « DatAviso / Paramètres », lien Tutoriel, ligne d'état et actions du Clausier Commun) reste hors carte, sur le fond. Ordre des cartes : les deux sources de texte (Clausier Personnel, DatAviso AI), la zone de test, les réglages « Modifications des pages web » en rubriques repliables (`details`, une ligne chacune avec son état), puis les Paramètres avancés repliés. Une case ou un bouton radio se pose à gauche de son libellé ; un choix croisé (trame × source) se range en grille.
- **Popup** : largeur fixe 300 px, 16 px de marge, sections séparées par un filet (1 px) et 10 px d'espace, boutons pleine largeur.
- **Statistiques** : `max-width` 1100 px, 16 px d'écart, en-tête qui passe à la ligne.
- **Tutoriel** : parties espacées de 56 px, texte d'introduction limité à 760 px, maquettes d'Aviso en HTML avec les vraies icônes ; une colonne sous 820 px.
- **Dans Aviso** : les icônes se rangent en ligne dans « Dispositions réalisées », dans l'ordre fixe de `AVISO_ORDER` ; les pastilles d'avis tiennent sur une ligne (3 px d'écart) ; les liens d'affaire sont posés hors flux pour ne pas grandir la ligne.
- Rythme d'espacement observé : 6, 10, 14, 20 px, avec 22 × 24 px à l'intérieur des cartes.

## Elevation & Depth

Hybride, très discret. Les cartes et fenêtres flottent à peine au-dessus du papier par une ombre ambiante double ; la hiérarchie vient surtout du contraste papier bleuté / fiche blanche et des liserés de couleur.

### Shadow Vocabulary
- **Fiche** (`box-shadow: 0 1px 2px rgba(15,25,55,0.06), 0 4px 14px rgba(15,25,55,0.06)`) : cartes des Paramètres et des statistiques, fenêtre de conflit d'import. En sombre : `0 1px 2px rgba(0,0,0,0.35), 0 4px 16px rgba(0,0,0,0.3)`.
- **Fenêtre posée sur Aviso** (`box-shadow: 0 10px 40px rgba(0,0,0,0.3)`) : fenêtre d'édition du Clausier Personnel, au-dessus d'un voile `rgba(15,20,35,0.45)`.
- **Halo de focus** (`box-shadow: 0 0 0 3px` voile bleu, ou voile jaune dans la fenêtre d'édition) : seul « relief » interactif.

### Named Rules
**La règle de l'ombre ambiante.** Une seule ombre de fiche pour tout ce qui est carte. Pas d'ombre au survol, pas de soulèvement : l'état se dit par la couleur.

## Shapes

Coins doux et réguliers, jamais tranchants ni bulles : 4 px pour un `code`, 8 px pour un champ ou un bouton, 10 px pour un encart ou une pastille d'avis, 12 px pour une carte ou une fenêtre, arrondi complet pour le seul lien « Tutoriel » du popup. Les icônes de 16 px sont des carrés à 2.5 px de rayon. Les bordures font 1 px ; un liseré supérieur coloré de 4 à 5 px marque l'appartenance d'une carte à une source.

## Components

### Buttons
- **Shape :** coins doux (8 px), sans bordure, 600, 13.5 px.
- **Primary :** bleu commun sur blanc, 9 × 16 px ; survol en bleu profond, transition de fond 0.15 s.
- **Focus :** contour 2 px de la couleur du bouton, décalé de 2 px (`:focus-visible`). Règle commune dans `jetons.css` (bleu Commun) pour tout élément qui n'en définit pas d'autre, cases à cocher et boutons radio compris : ne jamais retirer le contour d'un `input` sans le remplacer.
- **Secondary :** voile bleu, texte bleu profond ; survol par `brightness(0.95)`.
- **Tableau :** sarcelle, pour le lien vers le Google Sheets, à côté d'un bouton principal de même gabarit.
- **Danger :** fond transparent, texte rouge, contour rouge pâle ; survol en voile rouge.
- **Personnel :** jaune et encre jaune (`--jaune-ink`), dans la fenêtre d'édition d'Aviso, le popup et l'ajout d'un snippet des Paramètres.
- **Dossier :** voile vert et encre verte (`--vert-ink`), pour l'import DatAviso AI.
- **Neutre :** surface blanche, contour trait appuyé, encre marine ; pour les fichiers (import, export), qui n'appartiennent à aucune source.
- **Lien-bouton :** texte bleu profond sans fond, souligné au survol, pour les actions de ligne (Modifier, Supprimer).

### Cards / Containers
- **Corner Style :** 12 px.
- **Background :** surface blanche sur papier bleuté.
- **Shadow Strategy :** ombre de fiche (voir Elevation).
- **Border :** 1 px trait clair ; liseré supérieur 4 px de la couleur de la source : jaune pour le Clausier Personnel, vert pour DatAviso AI.
- **Internal Padding :** 22 × 24 px. Encarts internes (formulaire d'ajout) : papier bleuté, 10 px de rayon, 12 × 14 px.

### Inputs / Fields
- **Style :** surface blanche, bordure 1 px `--border-champ` (#7d89b0, 3:1 au moins sur fiche et papier ; #66739e en sombre), 8 px, 9 × 12 px, 14 px. Au focus : bordure bleue, trait intérieur bleu de 1 px et halo voile bleu de 3 px.
- **Focus :** bordure bleu commun et halo voile bleu de 3 px, sans contour natif. Dans la fenêtre d'édition d'Aviso : bordure jaune foncé (#c99700) et halo voile jaune.
- **Error :** message rouge 12.5 px sous le champ.

### Tables
- En-têtes en libellé capitales à chasse fixe, encre ardoise ; cellules 13.5 px séparées par un filet clair. Le déclencheur est en chasse fixe, bleu profond, tronqué ; le contenu garde ses retours à la ligne.

### Icônes Aviso (signature)
Carrés de 16 px dessinés en SVG : jaune « +→ » (Personnel), crayon jaune (modifier), logo bleu « +→ » (Commun), cercle « + » au trait ardoise (créer), feuille verte à trois lignes (DatAviso AI), puis les logos sitesecurite et Légifrance. Survol : infobulle native avec le texte à insérer, tronqué à 700 caractères.

### Pastilles d'avis (signature)
Boutons de 16 px de haut, coins 10 px, 600 11px Arial, contour 1 px de la couleur de l'avis ; l'avis en cours est plein. Libellés abrégés (Fav., Obs., À préc., S.O.) pour tenir sur une ligne, libellé complet en infobulle.

## Do's and Don'ts

### Do:
- **Do** charger `jetons.css` avant la feuille propre de toute nouvelle page de l'extension, et y ajouter un jeton partagé plutôt que de le recopier. La fenêtre d'édition d'Aviso (content.js) garde ses valeurs en dur, à tenir alignées.
- **Do** donner à toute nouvelle source de texte dans Aviso sa propre couleur et l'ajouter à la règle de la source, plutôt que réutiliser une teinte existante.
- **Do** dessiner les icônes en SVG à 16 px, encre foncée sur fond clair ou jaune.
- **Do** écrire un nouvel élément injecté dans Aviso dans un Shadow DOM, ou en styles en ligne avec `all:unset`, pour ne pas hériter des styles de l'application.
- **Do** garder les titres et libellés en chasse fixe, le texte courant en police système.

### Don't:
- **Don't** utiliser jaune, bleu commun, vert ou sarcelle pour autre chose que leur source.
- **Don't** mettre du blanc sur le jaune.
- **Don't** charger une police web ou une image distante : aucune dépendance, aucune requête hors des hôtes déclarés.
- **Don't** reprendre le logo ni l'identité visuelle de Bureau Veritas sans accord confirmé.
- **Don't** redessiner Aviso : dans l'application, l'extension ajoute des repères, elle ne change ni la mise en page ni la typographie d'Aviso.
- **Don't** signaler une action destructrice par un aplat rouge : contour seulement.
