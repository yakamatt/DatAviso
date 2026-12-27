---
paths:
  - "google-apps-script/**"
  - "background.js"
  - "tests/donnees.test.js"
---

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
