// Code.gs — à coller dans Extensions > Apps Script du Google Sheet partagé
//
// Expose le Sheet "Snippets" comme mini-API gratuite :
//   GET                          -> renvoie tous les snippets (lecture, utilisée à chaque synchro)
//   POST {action:"backup", ...}  -> sauvegarde le Clausier Personnel d'un utilisateur dans
//                                   l'onglet "Local_Snippets_Backup" (jamais dans "Snippets")
//   POST {action:"stats", ...}   -> statistiques d'utilisation anonymes, dans l'onglet
//                                   "Statistiques" (une ligne par utilisateur et par jour)
//   POST {action:"admin", ...}   -> mode administrateur de l'extension : lecture seule, sur
//                                   présentation du code administrateur (voir plus bas)
//
// Et, dans le tableau lui-même, un menu « Clausier » pour le garant du Clausier Commun :
//   Préparer la revue        -> onglet "Revue" : nouveaux déclencheurs et variantes de snippets
//                               communs trouvés dans les sauvegardes, à adopter ou ignorer
//   Appliquer les décisions  -> reporte dans "Snippets" ce qui a été adopté (ancien texte copié
//                               dans "Historique"), et retient ce qui a été traité
//   Synthèse hebdomadaire / mensuelle -> onglets "Synthèse_Hebdo" / "Synthèse_Mensuelle" :
//                               utilisateurs et usage par semaine ou par mois
// Ce menu s'exécute avec le code enregistré dans l'éditeur, sans redéploiement.
//
// Aucun POST public n'écrit dans "Snippets" : le script est ouvert à tous (« N'importe quel
// utilisateur ») et son adresse est publique, une action d'ajout permettait à n'importe qui
// d'injecter un snippet chez tous les utilisateurs (retirée en API v6). Seuls le menu du garant
// et les demandes admin "modifier" et "ajouter" (code administrateur) y écrivent.
//
// ⚠️ Après toute modification de ce fichier : Déployer > Gérer les déploiements > (crayon) >
// Version : "Nouvelle version" > Déployer. Sans nouvelle version, l'URL /exec continue de
// servir l'ancien code.
//
// ============================================================================
// GUIDE DE DÉPLOIEMENT COMPLET
// ============================================================================
//
// Le script Apps Script doit être déployé en tant qu'application web, accessible via une URL
// /exec. Sans redéploiement après chaque modification, l'extension utilise l'ancienne version.
// L'extension sonde la version du script AVANT chaque envoi (?probe=backup, ?probe=stats) : si
// le script n'a pas été redéployé, elle n'envoie rien et réessaie à l'actualisation suivante.
//
// ÉTAPES POUR DÉPLOYER (première fois, ou après modification du code)
// ==================================================================
//
// 1. ACCÉDER À L'ÉDITEUR APPS SCRIPT
//    └─ Dans Google Sheets, ouvrir ton tableau de snippets
//    └─ Menu : Extensions > Apps Script
//    └─ L'éditeur s'ouvre dans un nouvel onglet
//
// 2. COPIER-COLLER LE CODE (première fois)
//    └─ Copier tout ce fichier (Code.gs)
//    └─ Dans l'éditeur Apps Script, effacer le contenu par défaut
//    └─ Coller le code de ce fichier
//    └─ Ctrl+S (ou Cmd+S) pour enregistrer
//
// 3. CRÉER UN PREMIER DÉPLOIEMENT
//    └─ Bouton "Déployer" (en haut à droite) > Nouveau déploiement
//    └─ Type : "Application web"
//    └─ Exécuter en tant que : [ton compte Google]
//    └─ Accès : "N'importe quel utilisateur"
//    └─ Cliquer "Déployer"
//    └─ Copier l'URL de l'application web (format : https://script.google.com/macros/s/[ID]/exec)
//    └─ Cette URL est celle à coller dans les Paramètres avancés de l'extension
//
// 4. APRÈS CHAQUE MODIFICATION DU CODE
//    └─ Enregistrer le code (Ctrl+S)
//    └─ Cliquer sur "Déployer" > "Gérer les déploiements"
//    └─ Un déploiement "Application web" est listé
//    └─ Cliquer sur l'icône crayon (modifier)
//    └─ Dans "Version", sélectionner "Nouvelle version" (pas "Version la plus récente")
//    └─ Cliquer "Déployer"
//    └─ La même URL /exec sert maintenant le nouveau code
//    └─ Recharger l'extension Chrome (chrome://extensions > Actualiser ⟳)
//
// ⚠️ ERREUR COURANTE : choisir "Version la plus récente" au lieu de "Nouvelle version"
//    └─ L'URL ne change pas, mais elle continue de servir l'ANCIEN code
//    └─ L'extension s'en protège : elle vérifie la version avant d'envoyer quoi que ce soit
//    └─ Si le script n'a pas été redéployé, la sauvegarde et les statistiques attendent
//
// ⚠️ UN SEUL DÉPLOIEMENT ACTIF : archiver tous les autres (Gérer les déploiements > Archiver)
//    └─ Chaque déploiement reste figé sur la version qu'il servait, et tous écrivent dans ce
//       même tableau. Un ancien déploiement oublié garde donc ses anciennes failles : celui
//       de l'API v3 (…AKfycbwlew…, dont l'adresse est publique dans background.js) acceptait
//       encore l'ajout public dans "Snippets" retiré en API v6 (#123)
//    └─ Après un nouveau déploiement sous une nouvelle adresse : archiver l'ancien dès que
//       l'extension a basculé (ANCIENNES_WEBAPP_URLS, background.js)
//
// DÉPANNAGE
// =========
//
// Q: Pourquoi « Forcer l'actualisation » dit "à redéployer en Nouvelle version" ?
// R: Le script n'a pas été redéployé en "Nouvelle version" après sa modification.
//    Suis les étapes 4 ci-dessus, puis recharge l'extension Chrome.
//
// Q: L'URL que j'ai collée dans les Paramètres a changé après le déploiement ?
// R: Non — l'URL reste la même (elle continue de finir par /exec).
//    Ce qui change, c'est la version du code qu'elle sert.
//
// Q: Comment savoir si mon script fonctionne correctement ?
// R: Ouvrir l'adresse /exec suivie de ?probe=stats dans le navigateur : elle doit répondre
//    {"ok":true,"api":"stats","version":...} avec la version de API_VERSION ci-dessous.
//    Une liste de snippets à la place veut dire qu'il faut redéployer.
//
// Q: Puis-je utiliser la même URL /exec pour plusieurs tableaux ?
// R: Non. Chaque tableau (chaque projet Apps Script) a sa propre URL.
//    Si tu crées un nouveau tableau, tu dois créer un nouveau script et en copier
//    la nouvelle URL dans les Paramètres avancés de l'extension.

const SHEET_NAME = 'Snippets';
const BACKUP_SHEET_NAME = 'Local_Snippets_Backup';
const BACKUP_HEADER = ['trigger', 'content', 'Ref_User', 'Date'];
const SAUVEGARDE_LOT_MAX = 500;
// Lignes de sauvegarde d'un même Ref_User : au-delà, ses nouveaux déclencheurs sont refusés.
const SAUVEGARDE_PAR_UTILISATEUR_MAX = 2000;
const SAUVEGARDE_TOTAL_MAX = 100000;

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(['trigger', 'content']);
  }
  return sheet;
}

function getBackupSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(BACKUP_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(BACKUP_SHEET_NAME);
    sheet.appendRow(BACKUP_HEADER);
    sheet.setFrozenRows(1);
    // Colonne Date en texte : la valeur reste telle qu'écrite ("2026-11-06 14:32"), sans
    // conversion selon les paramètres régionaux du tableau.
    sheet.getRange('D:D').setNumberFormat('@');
    // Masqué : les Clausiers Personnels n'ont pas à s'afficher à tous ceux qui ouvrent le
    // tableau. Masquer ne protège pas (une copie du tableau les montre) : cela évite seulement
    // de les avoir sous les yeux.
    sheet.hideSheet();
  }
  return sheet;
}

function json_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// Version de l'API exposée par ce script. L'extension la vérifie AVANT tout POST : une version
// antérieure de ce fichier réécrivait le tableau entier sur n'importe quel POST, et un client
// récent parlant à un script ancien effaçait donc tous les snippets. Le POST n'est plus émis
// tant que cette signature n'a pas été obtenue.
// Version 3 : le POST accepte un champ "content". Un script resté en version 2 crée la ligne
// sans contenu — l'extension continue de fonctionner, il faut juste ressaisir le texte dans le
// tableau. Redéployer en "Nouvelle version" suffit à récupérer le pré-remplissage.
// Version 4 : POST {action:"backup"} pour la sauvegarde du Clausier Personnel, sondée par
// ?probe=backup. Un script resté en version 3 renvoie le tableau des snippets à cette sonde :
// l'extension ne lui envoie alors rien et réessaie à la synchro suivante.
// Version 5 : POST {action:"stats"} pour les statistiques d'utilisation, sondée par ?probe=stats,
// avec le même repli : un script resté en version 4 ne reçoit rien.
// Version 6 : plus de POST {action:"append"} ni de ?probe=append (voir doPost). L'extension ne
// s'en servait plus depuis la v2.18.0.
// Version 7 : POST {action:"admin"} pour le mode administrateur, sondé par ?probe=admin. Lecture
// seule ; un script resté en version 6 répond « Action inconnue » et le mode reste inactif.
// Version 8 : onglet "Champs" (#193), champs de saisie désignés par le garant, lus par tous avec
// ?champs=1 et écrits par les demandes admin "champ" et "oublier-champ". Un script resté en
// version 7 renvoie le tableau des snippets à cette lecture : l'extension n'affiche alors aucun champ.
const API_VERSION = 8;

function doGet(e) {
  if (e && e.parameter && e.parameter.probe === 'backup') {
    return json_({ ok: true, api: 'backup', version: API_VERSION });
  }
  if (e && e.parameter && e.parameter.probe === 'stats') {
    return json_({ ok: true, api: 'stats', version: API_VERSION });
  }
  if (e && e.parameter && e.parameter.probe === 'admin') {
    return json_({ ok: true, api: 'admin', version: API_VERSION });
  }
  if (e && e.parameter && e.parameter.champs) {
    return json_({ ok: true, api: 'champs', champs: lireChamps_() });
  }

  const sheet = getSheet_();
  const data = sheet.getDataRange().getValues();
  data.shift(); // enlève l'en-tête
  const snippets = data
    .filter(row => row[0])
    .map(row => ({
      trigger: String(row[0]),
      content: String(row[1] || '')
    }));
  return json_(snippets);
}

// Les seules écritures ouvertes au public, toutes deux confinées à leur onglet. Aucune action
// n'écrit dans "Snippets" (voir l'en-tête) : une version ancienne de ce script vidait même tout le
// tableau sur n'importe quel POST. "admin" n'écrit dans aucun onglet.
function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    // Le Ref_User du garant n'est écrit que par le mode administrateur : sans ce refus, n'importe
    // qui ferait passer sa proposition en tête de la revue sous la marque du garant.
    if (body.action === 'backup' && String(body.refUser || '').trim() === REF_GARANT) {
      return json_({ ok: false, error: 'Ref_User réservé' });
    }
    if (body.action === 'backup') return json_(sauvegarderClausier_(body));
    if (body.action === 'stats') return json_(enregistrerStatistiques_(body));
    if (body.action === 'admin') return json_(administrer_(body));
    return json_({ ok: false, error: 'Action inconnue : ' + body.action });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}

// Texte d'un utilisateur à écrire dans une cellule. Sans l'apostrophe, Google Sheets interprète
// ce qu'il reconnaît : « => voir plan » devient une formule invalide (#ERROR!, texte perdu),
// « 0612 » un nombre, « 12/03 » une date. L'apostrophe force le texte tel quel ; elle ne
// s'affiche pas et getValues() ne la renvoie pas, la relecture rend donc le texte d'origine.
function texteBrut_(v) {
  const t = String(v ?? '');
  return t ? "'" + t : t;
}

// Sauvegarde anonyme des Clausiers Personnels, pour repérer les snippets utiles à intégrer au
// Clausier Commun. N'écrit QUE dans l'onglet "Local_Snippets_Backup" : l'onglet "Snippets"
// reste en ajout seul (voir doPost). Ici, une ligne par couple (Ref_User, trigger) : un snippet
// modifié remplace sa version précédente pour cet utilisateur ; le même déclencheur peut exister
// chez plusieurs utilisateurs. Un snippet supprimé dans l'extension reste dans la sauvegarde.
function sauvegarderClausier_(body) {
  const refUser = String(body.refUser || '').trim();
  // Identifiant aléatoire créé par l'extension : on refuse tout le reste plutôt que d'écrire
  // n'importe quoi dans la colonne qui sert de clé.
  if (!/^[A-Za-z0-9-]{8,64}$/.test(refUser)) return { ok: false, error: 'Ref_User invalide' };
  const recus = Array.isArray(body.snippets) ? body.snippets : [];
  // Le script est public : sans plafond, une boucle de POST (ou un client bogué) remplirait le
  // classeur, qui porte aussi "Snippets", jusqu'à la limite de cellules de Google Sheets.
  // L'extension envoie par lots de 200. Un snippet hors bornes (même bornes que
  // proposerAuClausierCommun_) est ignoré plutôt que de faire refuser son lot : refusé, le lot
  // serait renvoyé à chaque synchro, sans fin.
  if (recus.length > SAUVEGARDE_LOT_MAX) return { ok: false, error: 'Lot trop gros' };

  // Deux utilisateurs qui sauvegardent en même temps liraient le même état puis ajouteraient
  // chacun leurs lignes au même endroit.
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sheet = getBackupSheet_();
    const date = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm');
    const lignes = sheet.getDataRange().getValues();
    const index = {};
    for (let i = 1; i < lignes.length; i++) {
      index[String(lignes[i][2]) + '\u0000' + String(lignes[i][0]).trim()] = i + 1;
    }

    // Plafonds de lignes : par utilisateur, et pour tout l'onglet (un Ref_User aléatoire par
    // envoi contournerait le premier). Les mises à jour d'une ligne existante passent toujours.
    let lignesUtilisateur = 0;
    for (let i = 1; i < lignes.length; i++) if (String(lignes[i][2]) === refUser) lignesUtilisateur++;
    let placesLibres = Math.min(SAUVEGARDE_PAR_UTILISATEUR_MAX - lignesUtilisateur,
      SAUVEGARDE_TOTAL_MAX - (lignes.length - 1));

    const ajouts = [];
    let maj = 0, refuses = 0;
    recus.forEach(s => {
      const trigger = String((s && s.trigger) || '').trim();
      if (!trigger) return;
      if (trigger.length > 100 || String(s.content || '').length > 20000) { refuses++; return; }
      const ligne = [texteBrut_(trigger), texteBrut_(s.content), refUser, date];
      const existante = index[refUser + '\u0000' + trigger];
      if (existante) {
        sheet.getRange(existante, 1, 1, 4).setValues([ligne]);
        maj++;
      } else if (placesLibres > 0) {
        ajouts.push(ligne);
        placesLibres--;
      } else {
        refuses++;
      }
    });
    if (ajouts.length) {
      sheet.getRange(sheet.getLastRow() + 1, 1, ajouts.length, 4).setValues(ajouts);
    }
    return { ok: true, api: 'backup', updated: maj, added: ajouts.length, refused: refuses };
  } finally {
    lock.releaseLock();
  }
}

// ============================================================================
// REVUE DU CLAUSIER COMMUN (menu « Clausier », réservé au garant)
// ============================================================================
//
// La revue compare les sauvegardes des Clausiers Personnels à l'onglet "Snippets" :
//   🆕 un déclencheur qui n'existe pas dans le Clausier Commun ;
//   ✏️ un déclencheur commun dont des utilisateurs ont écrit un autre texte.
// Les déclencheurs sont rapprochés sans tenir compte de la casse, des espaces ni du préfixe
// ("/gn4", "/GN4" et "GN4" sont le même). Un texte identique au texte commun n'est pas proposé :
// c'est un utilisateur qui a recopié le snippet commun sans le changer.
//
// Seule exception à l'ajout seul de "Snippets" : « Appliquer les décisions » remplace le texte
// d'un snippet commun, sur décision explicite du garant, après en avoir copié l'ancien texte dans
// "Historique". L'extension n'y écrit que par les demandes admin "modifier" et "ajouter".

const REVUE_SHEET_NAME = 'Revue';
const HISTORIQUE_SHEET_NAME = 'Historique';
const TRAITES_SHEET_NAME = 'Revue_Traités';
// Colonnes lues par position dans appliquerDecisions : toute modification de cet en-tête s'y
// reporte (une revue préparée avec un autre en-tête est refusée, voir plus bas).
const REVUE_HEADER = ['Type', 'Déclencheur', 'Texte commun actuel', 'Proposition',
  'Utilisateurs', 'Autres variantes', 'Décision', 'Texte final', 'Clé', 'Variantes (JSON)'];
// Google Sheets refuse plus de 50 000 caractères par cellule ; marge pour l'apostrophe de texteBrut_.
const CELLULE_MAX = 49000;
const DECISION_ADOPTER = 'Adopter';
const DECISION_IGNORER = 'Ignorer';
// Ajoutées à la colonne Type quand « Préparer la revue » reporte le travail de la revue précédente.
const MARQUE_RETOUCHE = '✍️ retouche conservée';
const MARQUE_CHANGEE = '🔄 proposition changée';
// Proposition faite par le garant lui-même, depuis le clic droit de l'extension en mode
// administrateur (#119) : rangée sous ce Ref_User dans "Local_Snippets_Backup", elle suit le même
// chemin que les autres (revue, décision, Appliquer les décisions) et passe en tête de la revue.
const REF_GARANT = 'GARANT-ADMIN';
const MARQUE_GARANT = '🛡️ proposé par le garant';

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Clausier')
    .addItem('Préparer la revue', 'preparerRevue')
    .addItem('Appliquer les décisions', 'appliquerDecisions')
    .addSeparator()
    .addItem('Synthèse hebdomadaire des statistiques', 'syntheseHebdomadaire')
    .addItem('Synthèse mensuelle des statistiques', 'syntheseMensuelle')
    .addSeparator()
    .addItem('Définir le code administrateur', 'definirCodeAdministrateur')
    .addToUi();
}

// "/gn 4" -> "GN4" : même rapprochement que l'extension pour les codes de Référentiel.
function cleDeclencheur_(trigger) {
  return String(trigger || '').replace(/^[\/;:!]+/, '').replace(/\s+/g, '').toUpperCase();
}

// Deux textes qui ne diffèrent que par des fins de ligne ou des espaces en bout de ligne sont
// le même texte.
function texteNormalise_(texte) {
  return String(texte || '').replace(/\r\n?/g, '\n').split('\n')
    .map(l => l.replace(/\s+$/, '')).join('\n').trim();
}

// Pré-remplissage de « Texte final » : le texte commun actuel, puis chaque variante proposée,
// dans l'ordre d'affichage de la revue (la plus partagée d'abord). La revue sert à cumuler les
// remarques pour enrichir un texte commun : ne reprendre que la variante majoritaire remplaçait
// l'existant et laissait les autres remarques dans leur colonne, à recopier à la main. Le garant
// élague ensuite ce qu'il ne retient pas — retirer est plus sûr que de deviner ce qui manque.
//
// Une variante identique au texte commun n'arrive jamais ici : elle est écartée au groupement.
// Séparateur d'une insertion dans Aviso : un saut de ligne, aucun si le bloc précédent en finit
// déjà par un. Les blocs vides sont ignorés, un texte commun absent (snippet nouveau) ne laisse
// donc pas de ligne vide en tête.
function cumulTexteFinal_(commun, variantes) {
  return [String(commun || '')].concat((variantes || []).map(v => String(v || '')))
    .filter(bloc => texteNormalise_(bloc))
    .reduce((acc, bloc) => !acc ? bloc : acc + (acc.slice(-1) === '\n' ? '' : '\n') + bloc, '');
}

// Colonne « Autres variantes » : toutes sauf la première, déjà dans « Proposition ».
function autresVariantes_(variantes) {
  return variantes.slice(1)
    .map(v => `(${v.nb} utilisateur${v.nb > 1 ? 's' : ''})\n${v.texte}`).join('\n\n———\n\n');
}

// Les variantes qui tiennent ensemble dans les cellules d'une ligne de revue, les plus partagées
// d'abord. Une seule cellule trop longue ferait échouer toute l'écriture de la revue. Les autres
// ne sont pas perdues : absentes de la revue, elles ne sont pas traitées et reviennent à la suivante.
function variantesQuiTiennent_(commun, variantes) {
  const retenues = [];
  variantes.forEach(v => {
    const essai = retenues.concat(v);
    const textes = essai.map(x => x.texte);
    if ([cumulTexteFinal_(commun, textes), JSON.stringify(textes), autresVariantes_(essai)]
      .every(t => t.length <= CELLULE_MAX)) retenues.push(v);
  });
  return retenues;
}

// Les variantes d'une ligne de revue, telles que la préparation les a écrites dans sa colonne
// JSON (seul endroit où elles subsistent intégralement : « Autres variantes » les mêle à leur
// nombre d'utilisateurs). Repli sur la seule proposition si la colonne est illisible — retouchée
// à la main, ou revue d'une version antérieure : le pré-remplissage reconstruit est alors
// incomplet et la ligne passera pour retouchée, ce qui est le sens prudent.
function variantesLigne_(json, proposition) {
  try {
    const v = JSON.parse(String(json || ''));
    if (Array.isArray(v) && v.length) return v;
  } catch (e) { /* illisible : repli ci-dessous */ }
  return [proposition];
}

function feuille_(nom, entete) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(nom);
  if (!sheet) {
    sheet = ss.insertSheet(nom);
    if (entete) {
      sheet.appendRow(entete);
      sheet.setFrozenRows(1);
    }
  }
  return sheet;
}

// Onglets de travail du garant : masqués sauf "Revue" pendant qu'il s'en sert.
function masquerOngletsGarant_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  [BACKUP_SHEET_NAME, HISTORIQUE_SHEET_NAME, TRAITES_SHEET_NAME, STATS_SHEET_NAME].forEach(nom => {
    const sheet = ss.getSheetByName(nom);
    if (sheet && !sheet.isSheetHidden()) sheet.hideSheet();
  });
}

// Textes déjà adoptés ou ignorés, par déclencheur : ils ne reviennent pas à la revue suivante,
// sauf si un utilisateur les modifie (le texte change, il redevient une proposition).
function lireTraites_() {
  const traites = {};
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TRAITES_SHEET_NAME);
  if (!sheet) return traites;
  sheet.getDataRange().getValues().slice(1).forEach(r => {
    const cle = String(r[0]);
    (traites[cle] = traites[cle] || {})[texteNormalise_(r[1])] = true;
  });
  return traites;
}

function lireSnippetsCommuns_() {
  const communs = {};
  const lignes = getSheet_().getDataRange().getValues();
  for (let i = 1; i < lignes.length; i++) {
    const cle = cleDeclencheur_(lignes[i][0]);
    if (!cle || communs[cle]) continue; // un doublon dans le tableau : la première ligne compte
    communs[cle] = {
      ligne: i + 1,
      trigger: String(lignes[i][0]).trim(),
      content: String(lignes[i][1] || '')
    };
  }
  return communs;
}

// Ce que le garant a déjà fait dans l'onglet "Revue" (décisions non appliquées, Texte final
// retouché), par clé, pour le reporter dans la revue suivante. Les colonnes sont cherchées par
// nom : un onglet d'un format inconnu n'est pas reporté, ses lignes sont seulement comptées.
function lireRevueEnCours_(revue) {
  const resultat = { lignes: {}, illisibles: 0 };
  if (revue.getLastRow() < 2) return resultat;
  const valeurs = revue.getRange(1, 1, revue.getLastRow(), revue.getLastColumn()).getValues();
  const col = nom => valeurs[0].indexOf(nom);
  const c = { type: col('Type'), trigger: col('Déclencheur'), commun: col('Texte commun actuel'),
    proposition: col('Proposition'), decision: col('Décision'), texteFinal: col('Texte final'),
    cle: col('Clé'), variantes: col('Variantes (JSON)') };
  if (Object.values(c).some(i => i < 0)) {
    resultat.illisibles = valeurs.slice(1).filter(r => r.some(v => String(v).trim())).length;
    return resultat;
  }
  valeurs.slice(1).forEach(r => {
    const cle = String(r[c.cle]);
    if (!cle) return;
    const decision = String(r[c.decision]).trim();
    const texteFinal = String(r[c.texteFinal] || '');
    resultat.lignes[cle] = {
      trigger: String(r[c.trigger]).trim(),
      // Déjà signalée « proposition changée » : son Texte final diffère de la proposition sans
      // être une retouche, la marque doit rester.
      changee: String(r[c.type]).indexOf(MARQUE_CHANGEE) >= 0,
      proposition: String(r[c.proposition] || ''),
      decision: decision === DECISION_ADOPTER || decision === DECISION_IGNORER ? decision : '',
      texteFinal,
      // Un Texte final vidé n'est pas une retouche : la nouvelle proposition le remplit.
      // La comparaison porte sur le pré-remplissage (texte commun + proposition) et non sur la
      // proposition seule : sinon toute ligne laissée intacte passerait pour retouchée dès que le
      // texte commun n'est pas vide, serait marquée comme telle et figerait un cumul périmé au
      // lieu de suivre la nouvelle proposition.
      //
      // Une revue préparée avant l'arrivée du cumul porte la proposition seule : elle sera donc
      // vue comme retouchée, une fois. C'est volontairement le sens prudent — son texte est
      // conservé et marqué pour relecture. Accepter aussi la proposition seule effacerait en
      // silence la retouche du garant qui écarte sciemment le texte commun, et ce travail ne doit
      // jamais se perdre sans confirmation.
      retouche: !!texteNormalise_(texteFinal) &&
        texteNormalise_(texteFinal) !== texteNormalise_(
          cumulTexteFinal_(r[c.commun], variantesLigne_(r[c.variantes], r[c.proposition])))
    };
  });
  return resultat;
}

function preparerRevue() {
  const ui = SpreadsheetApp.getUi();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const revue = feuille_(REVUE_SHEET_NAME, REVUE_HEADER);
  const precedent = lireRevueEnCours_(revue);

  const communs = lireSnippetsCommuns_();
  const traites = lireTraites_();
  const sauvegardes = getBackupSheet_().getDataRange().getValues().slice(1);

  const bilan = { retouches: 0, decisions: 0, changees: 0, tropLongues: [] };

  // cle -> { trigger, variantes: { texteNormalise -> { texte, users:Set, date } } }
  const groupes = {};
  sauvegardes.forEach(r => {
    const cle = cleDeclencheur_(r[0]);
    const texte = texteNormalise_(r[1]);
    if (!cle || !texte) return;
    const commun = communs[cle];
    if (commun && texteNormalise_(commun.content) === texte) return;
    if (traites[cle] && traites[cle][texte]) return;
    const g = groupes[cle] = groupes[cle] || { trigger: String(r[0]).trim(), variantes: {} };
    const v = g.variantes[texte] = g.variantes[texte] || { texte, users: {}, date: '' };
    v.users[String(r[2])] = true;
    if (String(r[3]) > v.date) v.date = String(r[3]);
  });

  const lignes = Object.keys(groupes).map(cle => {
    const g = groupes[cle];
    const commun = communs[cle];
    const toutes = Object.values(g.variantes)
      .map(v => ({ texte: v.texte, nb: Object.keys(v.users).length, date: v.date }))
      .sort((a, b) => b.nb - a.nb || (b.date > a.date ? 1 : b.date < a.date ? -1 : 0));
    const variantes = variantesQuiTiennent_(commun ? commun.content : '', toutes);
    if (variantes.length < toutes.length) bilan.tropLongues.push(`${g.trigger} (${toutes.length - variantes.length})`);
    if (!variantes.length) return null;
    const total = {};
    Object.values(g.variantes).forEach(v => Object.keys(v.users).forEach(u => { total[u] = true; }));
    const nbTotal = Object.keys(total).length;
    let type = commun ? '✏️ Variante' : '🆕 Nouveau';
    if (Object.values(g.variantes).some(v => v.users[REF_GARANT])) type += '\n' + MARQUE_GARANT;
    let decision = '';
    let texteFinal = cumulTexteFinal_(commun ? commun.content : '', variantes.map(v => v.texte));
    // Ligne déjà travaillée dans la revue précédente : sa décision et son Texte final sont repris
    // tels quels, même si la proposition a changé depuis (le garant les a écrits, pas la revue).
    const avant = precedent.lignes[cle];
    if (avant) {
      delete precedent.lignes[cle];
      decision = avant.decision;
      if (avant.retouche || avant.decision) texteFinal = avant.texteFinal;
      const changee = (avant.retouche || avant.decision) &&
        (avant.changee || texteNormalise_(avant.proposition) !== texteNormalise_(variantes[0].texte));
      if (avant.retouche && !avant.changee) { type += '\n' + MARQUE_RETOUCHE; bilan.retouches++; }
      if (changee) { type += '\n' + MARQUE_CHANGEE; bilan.changees++; }
      if (avant.decision) bilan.decisions++;
    }
    return [
      type,
      commun ? commun.trigger : (g.trigger.charAt(0) === '/' ? g.trigger : '/' + g.trigger),
      commun ? commun.content : '',
      variantes[0].texte,
      variantes.length > 1 ? `${variantes[0].nb} sur ${nbTotal}` : String(nbTotal),
      autresVariantes_(variantes),
      decision,
      texteFinal,
      cle,
      JSON.stringify(variantes.map(v => v.texte))
    ];
  }).filter(Boolean).sort((a, b) => (String(b[0]).indexOf(MARQUE_GARANT) >= 0) - (String(a[0]).indexOf(MARQUE_GARANT) >= 0) ||
    parseInt(b[4], 10) - parseInt(a[4], 10) || String(a[1]).localeCompare(String(b[1])));

  // Ce qui ne se reporte pas serait perdu en silence : une ligne travaillée qui n'est plus à revoir
  // (texte commun modifié à la main, variante supprimée…), ou une revue d'un format inconnu.
  const perdues = Object.values(precedent.lignes).filter(l => l.retouche || l.decision);
  if (perdues.length || precedent.illisibles) {
    const detail = perdues.length
      ? `${perdues.length} ligne(s) retouchée(s) ou décidée(s) ne sont plus à revoir et seront effacées :\n- ` +
        perdues.map(l => l.trigger).join('\n- ')
      : `L'onglet « Revue » a été préparé par une version précédente du script : ses ${precedent.illisibles} ligne(s) ne peuvent pas être reportées.`;
    if (ui.alert('Revue en cours', `${detail}\n\nPréparer quand même la nouvelle revue ?`,
      ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  }

  revue.clear();
  // clear() garde les validations et les colonnes masquées : une revue préparée avec un autre
  // en-tête laisserait sa liste déroulante sur une colonne qui n'est plus « Décision ».
  revue.getRange(1, 1, revue.getMaxRows(), revue.getMaxColumns()).clearDataValidations();
  revue.showColumns(1, revue.getMaxColumns());
  revue.getRange(1, 1, 1, REVUE_HEADER.length).setValues([REVUE_HEADER]).setFontWeight('bold');
  revue.setFrozenRows(1);
  if (lignes.length) {
    revue.getRange(2, 1, lignes.length, REVUE_HEADER.length)
      .setValues(lignes.map(l => l.map(v => typeof v === 'string' ? texteBrut_(v) : v)));
    const regle = SpreadsheetApp.newDataValidation()
      .requireValueInList([DECISION_ADOPTER, DECISION_IGNORER], true).setAllowInvalid(false).build();
    revue.getRange(2, 7, lignes.length, 1).setDataValidation(regle);
    revue.getRange(2, 1, lignes.length, REVUE_HEADER.length).setVerticalAlignment('top').setWrap(true);
  }
  [110, 110, 320, 320, 90, 280, 100, 320].forEach((l, i) => revue.setColumnWidth(i + 1, l));
  revue.getRange('H:H').setBackground('#fff8e1'); // la colonne à retoucher
  revue.hideColumns(9, 2); // clé et variantes : à l'usage d'« Appliquer les décisions »

  masquerOngletsGarant_();
  revue.showSheet();
  ss.setActiveSheet(revue);
  ui.alert('Revue prête',
    (lignes.length
      ? `${lignes.length} proposition(s), les plus partagées en premier.\n\n` +
        (bilan.retouches || bilan.decisions || bilan.changees
          ? `Reprises de la revue précédente : ${bilan.retouches} retouche(s) du Texte final, ${bilan.decisions} décision(s).` +
            (bilan.changees ? ` ${bilan.changees} ligne(s) marquée(s) « ${MARQUE_CHANGEE} » : la proposition n'est plus celle sur laquelle vous aviez travaillé, relisez-les.` : '') +
            '\n\n'
          : '') +
        `Pour chacune, choisissez « ${DECISION_ADOPTER} » ou « ${DECISION_IGNORER} » dans la colonne Décision. ` +
        `« ${DECISION_ADOPTER} » enregistre la colonne Texte final, pré-remplie avec le texte commun actuel suivi de toutes les variantes proposées : élaguez ce que vous ne retenez pas.\n\nPuis : Clausier > Appliquer les décisions.`
      : 'Aucune nouvelle proposition dans les sauvegardes.') +
      (bilan.tropLongues.length
        ? `\n\nVariantes trop longues pour tenir dans la revue, laissées dans « ${BACKUP_SHEET_NAME} » : ${bilan.tropLongues.join(', ')}.`
        : ''),
    ui.ButtonSet.OK);
}

function appliquerDecisions() {
  const ui = SpreadsheetApp.getUi();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const revue = ss.getSheetByName(REVUE_SHEET_NAME);
  if (!revue || revue.getLastRow() < 2) {
    ui.alert('Rien à appliquer', 'Préparez d\'abord la revue : Clausier > Préparer la revue.', ui.ButtonSet.OK);
    return;
  }

  const entete = revue.getRange(1, 1, 1, REVUE_HEADER.length).getValues()[0];
  if (entete.join('|') !== REVUE_HEADER.join('|')) {
    ui.alert('Revue à refaire',
      'L\'onglet « Revue » a été préparé par une version précédente du script : ses colonnes ne ' +
      'correspondent plus. Préparez à nouveau la revue (Clausier > Préparer la revue).', ui.ButtonSet.OK);
    return;
  }

  // L'extension peut ajouter une ligne à "Snippets" pendant ce temps (bouton "+", s'il est
  // rebranché) : on travaille sous le même verrou que la sauvegarde.
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  const bilan = { ajoutes: 0, modifies: 0, ignores: 0, ecartes: [] };
  try {
    const sheet = getSheet_();
    const communs = lireSnippetsCommuns_();
    const historique = feuille_(HISTORIQUE_SHEET_NAME,
      ['Date', 'Déclencheur', 'Ancien texte', 'Nouveau texte']);
    const traites = feuille_(TRAITES_SHEET_NAME, ['Clé', 'Texte', 'Décision', 'Date']);
    const date = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm');

    const lignes = revue.getRange(2, 1, revue.getLastRow() - 1, REVUE_HEADER.length).getValues();
    const aSupprimer = [];
    const memoire = [];

    lignes.forEach((r, i) => {
      const decision = String(r[6]).trim();
      if (!decision) return;
      const trigger = String(r[1]).trim();
      const cle = String(r[8]);
      const variantes = variantesLigne_(r[9], r[3]);

      if (decision === DECISION_ADOPTER) {
        const texte = String(r[7] || '').trim();
        if (!texte) { bilan.ecartes.push(`${trigger} : Texte final vide`); return; }
        const commun = communs[cle];
        if (String(r[0]).indexOf('Nouveau') >= 0) {
          if (commun) { bilan.ecartes.push(`${trigger} : ajouté au Clausier Commun depuis la revue, à revoir`); return; }
          // Un ajout est historisé comme celui du « + » bleu (ancien texte vide) : la courbe du
          // Clausier Commun (evolutionClausier_) se reconstitue à partir d'« Historique ».
          historique.appendRow([date, texteBrut_(trigger), '', texteBrut_(texte)]);
          sheet.appendRow([texteBrut_(trigger), texteBrut_(texte)]);
          communs[cle] = { ligne: sheet.getLastRow(), trigger, content: texte };
          bilan.ajoutes++;
        } else {
          if (!commun) { bilan.ecartes.push(`${trigger} : n'existe plus dans le Clausier Commun`); return; }
          // Modifié dans "Snippets" depuis la préparation : on ne remplace pas un texte que la
          // revue n'a pas montré.
          if (texteNormalise_(commun.content) !== texteNormalise_(r[2])) {
            bilan.ecartes.push(`${trigger} : texte commun modifié depuis la préparation de la revue`);
            return;
          }
          historique.appendRow([date, texteBrut_(commun.trigger), texteBrut_(commun.content), texteBrut_(texte)]);
          sheet.getRange(commun.ligne, 2).setValue(texteBrut_(texte));
          commun.content = texte;
          bilan.modifies++;
        }
      } else if (decision === DECISION_IGNORER) {
        bilan.ignores++;
      } else {
        return;
      }
      // Adopter ou ignorer tranche pour toutes les variantes montrées : aucune ne revient.
      variantes.forEach(t => memoire.push([texteBrut_(cle), texteBrut_(t), decision, date]));
      aSupprimer.push(i + 2);
    });

    if (memoire.length) traites.getRange(traites.getLastRow() + 1, 1, memoire.length, 4).setValues(memoire);
    aSupprimer.reverse().forEach(n => revue.deleteRow(n));
  } finally {
    lock.releaseLock();
  }

  masquerOngletsGarant_();
  if (revue.getLastRow() < 2) revue.hideSheet(); // revue terminée : l'onglet se range avec les autres
  ui.alert('Décisions appliquées',
    `${bilan.ajoutes} snippet(s) ajouté(s), ${bilan.modifies} modifié(s) (ancien texte dans « ${HISTORIQUE_SHEET_NAME} »), ` +
    `${bilan.ignores} ignoré(s).` +
    (bilan.ecartes.length ? `\n\nNon appliqués, restés dans la revue :\n- ${bilan.ecartes.join('\n- ')}` : '') +
    '\n\nLes utilisateurs recevront les changements à leur prochaine actualisation.',
    ui.ButtonSet.OK);
}

// ============================================================================
// STATISTIQUES D'UTILISATION (anonymes)
// ============================================================================
//
// Onglet "Statistiques", masqué : une ligne par utilisateur (Ref_User aléatoire) et par jour. Les
// colonnes fixes disent l'installation (version, taille du Clausier Personnel, articles DatAviso
// AI importés), les suivantes comptent les usages, une colonne par fonction. L'extension envoie
// les totaux du jour, que la ligne reçoit en remplacement : un envoi répété ne compte rien deux
// fois. Une fonction ajoutée à l'extension crée sa colonne au premier envoi ; sans libellé dans
// STATS_LIBELLES, dans la limite de STATS_COLONNES_INCONNUES_MAX.
// Conservation : 24 mois, purgés au plus une fois par jour au fil des envois.

const STATS_SHEET_NAME = 'Statistiques';
const STATS_SYNTHESE_HEBDO_SHEET_NAME = 'Synthèse_Hebdo';
const STATS_SYNTHESE_MOIS_SHEET_NAME = 'Synthèse_Mensuelle';
// Colonnes mises en tête des synthèses : ce que le garant suit d'abord. Un total pour chaque
// clausier, l'icône verte DatAviso AI, et chaque lien externe à part. Le détail des autres usages suit dans les colonnes
// d'après (un usage déjà montré seul en tête n'y est pas répété).
const STATS_REGROUPEMENTS = [
  ['Clausier Personnel (clavier + icône jaune)', ['clavier_perso', 'aviso_perso']],
  ['Clausier Commun (clavier + icône bleue)', ['clavier_commun', 'aviso_commun']],
  ['DatAviso AI (icône verte)', ['aviso_dataviso']],
  ['Lien SGO', ['lien_sgo']],
  ['Lien SharePoint', ['lien_sharepoint']],
  ['Lien sitesecurite', ['aviso_sitesecurite']],
  ['Lien Légifrance', ['aviso_legifrance']],
  ['Lien Explorateur', ['lien_explorateur']],
  ['Boutons d\'avis', ['aviso_avis', 'aviso_conformite']],
  ['Nettoyage CCTP', ['nettoyage_copie']]
];
const STATS_COLONNES_FIXES = ['Ref_User', 'Date', 'Version', 'Snippets personnels', 'Articles DatAviso'];
const STATS_CONSERVATION_MOIS = 24;
// L'adresse du script est publique : sans plafonds, des envois inventés (Ref_User et compteurs au
// hasard) rempliraient le classeur, qui porte aussi "Snippets" (10 millions de cellules au plus).
const STATS_COLONNES_INCONNUES_MAX = 40;
const STATS_LIGNES_PAR_UTILISATEUR_MAX = 800; // 24 mois de jours, et une marge
const STATS_CELLULES_MAX = 8000000;
// Libellés de la synthèse ; une clé absente d'ici s'affiche telle quelle.
const STATS_LIBELLES = {
  clavier_commun: 'Expansions au clavier, Clausier Commun',
  clavier_perso: 'Expansions au clavier, Clausier Personnel',
  clavier_hors_aviso: '… dont hors Aviso',
  aviso_commun: 'Aviso : icône bleue (Clausier Commun)',
  aviso_perso: 'Aviso : icône jaune (Clausier Personnel)',
  aviso_crayon: 'Aviso : crayon (modifier un snippet)',
  aviso_crayon_commun: 'Aviso : crayon bleu (modifier le Clausier Commun, garant)',
  aviso_plus_commun: 'Aviso : « + » bleu (ajouter au Clausier Commun, garant)',
  aviso_plus: 'Aviso : « + » (créer un snippet)',
  aviso_dataviso: 'Aviso : icône verte (DatAviso AI)',
  aviso_sitesecurite: 'Aviso : lien sitesecurite',
  aviso_legifrance: 'Aviso : lien Légifrance',
  aviso_corbeille: 'Aviso : corbeille',
  aviso_annuler: 'Aviso : annuler l\'effacement',
  aviso_avis: 'Aviso : bouton d\'avis (Favorable, Observation…)',
  aviso_conformite: 'Aviso : bouton de conformité (Conforme, Non conforme…)',
  aviso_relecture: 'Aviso : compteur de relecture, aller à la ligne suivante',
  aviso_filtre_avis: 'Aviso : filtre des lignes par avis',
  reglage_boutons_avis_off: 'Paramètres : boutons d\'avis désactivés',
  reglage_boutons_avis_on: 'Paramètres : boutons d\'avis réactivés',
  reglage_sauvegarde_off: 'Paramètres : sauvegarde anonyme désactivée',
  reglage_sauvegarde_on: 'Paramètres : sauvegarde anonyme réactivée',
  reglage_lien_sgo_off: 'Paramètres : lien SGO désactivé',
  reglage_lien_sgo_on: 'Paramètres : lien SGO réactivé',
  reglage_lien_sharepoint_off: 'Paramètres : lien SharePoint désactivé',
  reglage_lien_sharepoint_on: 'Paramètres : lien SharePoint réactivé',
  reglage_lien_explorateur_off: 'Paramètres : lien Explorateur désactivé',
  reglage_lien_explorateur_on: 'Paramètres : lien Explorateur réactivé',
  reglage_statistiques_on: 'Paramètres : statistiques réactivées',
  reglage_masquer_menus_avis_off: 'Paramètres : menus d\'avis réaffichés',
  reglage_masquer_menus_avis_on: 'Paramètres : menus d\'avis masqués',
  // Remplacent les quatre précédents depuis la v2.32.0 (gardés pour les lignes déjà reçues).
  reglage_mode_avis_boutons: 'Paramètres : avis par boutons (menu masqué)',
  reglage_mode_avis_menu: 'Paramètres : avis par menu d\'origine',
  // Filtre coché sur la liste Plans Affaires (v2.45.0, #201).
  reglage_filtre_plans_last_edited: 'Paramètres : Plans Affaires, Derniers consultés',
  reglage_filtre_plans_concern_collab: 'Paramètres : Plans Affaires, Qui me concerne',
  reglage_filtre_plans_is_ca: 'Paramètres : Plans Affaires, Dont je suis Chargé d\'Affaire',
  reglage_filtre_plans_cb_in: 'Paramètres : Plans Affaires, Où mon CB intervient',
  reglage_filtre_plans_cb_manages: 'Paramètres : Plans Affaires, Que mon CB gère',
  reglage_filtre_plans_accompagnant: 'Paramètres : Plans Affaires, Dont je suis accompagnant',
  reglage_filtre_plans_favourites: 'Paramètres : Plans Affaires, Mes favoris',
  parametres_plans_affaires: 'Aviso : bouton Paramètres de la liste Plans Affaires',
  aviso_par_page_choisi: 'Aviso : « Nombre par page » changé',
  // Plus envoyé depuis la v2.60.4 (comptait chaque chargement) : libellé gardé pour l'historique.
  aviso_par_page_remis: 'Aviso : « Nombre par page » remis au chargement (ancien)',
  // Liens réglementaires, une case par trame et par source (v2.33.0).
  reglage_source_erp_sitesecurite_off: 'Paramètres : ERP, lien sitesecurite désactivé',
  reglage_source_erp_sitesecurite_on: 'Paramètres : ERP, lien sitesecurite réactivé',
  reglage_source_erp_legifrance_off: 'Paramètres : ERP, lien Légifrance désactivé',
  reglage_source_erp_legifrance_on: 'Paramètres : ERP, lien Légifrance réactivé',
  reglage_source_hab_sitesecurite_off: 'Paramètres : Habitation, lien sitesecurite désactivé',
  reglage_source_hab_sitesecurite_on: 'Paramètres : Habitation, lien sitesecurite réactivé',
  reglage_source_hab_legifrance_off: 'Paramètres : Habitation, lien Légifrance désactivé',
  reglage_source_hab_legifrance_on: 'Paramètres : Habitation, lien Légifrance réactivé',
  reglage_source_bup_incendie_sitesecurite_off: 'Paramètres : BUP incendie, lien sitesecurite désactivé',
  reglage_source_bup_incendie_sitesecurite_on: 'Paramètres : BUP incendie, lien sitesecurite réactivé',
  reglage_source_bup_incendie_legifrance_off: 'Paramètres : BUP incendie, lien Légifrance désactivé',
  reglage_source_bup_incendie_legifrance_on: 'Paramètres : BUP incendie, lien Légifrance réactivé',
  reglage_source_bup_acces_sitesecurite_off: 'Paramètres : BUP accessibilité, lien sitesecurite désactivé',
  reglage_source_bup_acces_sitesecurite_on: 'Paramètres : BUP accessibilité, lien sitesecurite réactivé',
  reglage_source_bup_acces_legifrance_off: 'Paramètres : BUP accessibilité, lien Légifrance désactivé',
  reglage_source_bup_acces_legifrance_on: 'Paramètres : BUP accessibilité, lien Légifrance réactivé',
  reglage_source_hand_legifrance_off: 'Paramètres : HAND, lien Légifrance désactivé',
  reglage_source_hand_legifrance_on: 'Paramètres : HAND, lien Légifrance réactivé',
  reglage_source_hand_hab_legifrance_off: 'Paramètres : accessibilité habitation, lien Légifrance désactivé',
  reglage_source_hand_hab_legifrance_on: 'Paramètres : accessibilité habitation, lien Légifrance réactivé',
  reglage_source_hand_travail_legifrance_off: 'Paramètres : accessibilité lieux de travail, lien Légifrance désactivé',
  reglage_source_hand_travail_legifrance_on: 'Paramètres : accessibilité lieux de travail, lien Légifrance réactivé',
  // Modifications des pages web, une case chacune (v2.58.0, #225).
  reglage_modif_expansion_off: 'Paramètres : désactivé, expansion au clavier',
  reglage_modif_expansion_on: 'Paramètres : réactivé, expansion au clavier',
  reglage_modif_champs_designes_off: 'Paramètres : désactivé, icônes des champs désignés',
  reglage_modif_champs_designes_on: 'Paramètres : réactivé, icônes des champs désignés',
  reglage_modif_icones_perso_off: 'Paramètres : désactivé, icônes du Clausier Personnel',
  reglage_modif_icones_perso_on: 'Paramètres : réactivé, icônes du Clausier Personnel',
  reglage_modif_icones_commun_off: 'Paramètres : désactivé, icône du Clausier Commun',
  reglage_modif_icones_commun_on: 'Paramètres : réactivé, icône du Clausier Commun',
  reglage_modif_icones_dataviso_off: 'Paramètres : désactivé, icône DatAviso AI',
  reglage_modif_icones_dataviso_on: 'Paramètres : réactivé, icône DatAviso AI',
  reglage_modif_corbeille_off: 'Paramètres : désactivé, corbeille',
  reglage_modif_corbeille_on: 'Paramètres : réactivé, corbeille',
  reglage_modif_hauteur_champs_off: 'Paramètres : désactivé, agrandissement des dispositions',
  reglage_modif_hauteur_champs_on: 'Paramètres : réactivé, agrandissement des dispositions',
  reglage_modif_relecture_off: 'Paramètres : désactivé, compteur de relecture',
  reglage_modif_relecture_on: 'Paramètres : réactivé, compteur de relecture',
  reglage_modif_filtre_avis_off: 'Paramètres : désactivé, filtre par avis',
  reglage_modif_filtre_avis_on: 'Paramètres : réactivé, filtre par avis',
  reglage_modif_titre_affaire_off: 'Paramètres : désactivé, titre de l\'affaire copiable',
  reglage_modif_titre_affaire_on: 'Paramètres : réactivé, titre de l\'affaire copiable',
  reglage_modif_recherche_auto_off: 'Paramètres : désactivé, recherche au choix du filtre',
  reglage_modif_recherche_auto_on: 'Paramètres : réactivé, recherche au choix du filtre',
  reglage_modif_roue_parametres_off: 'Paramètres : désactivé, roue crantée des Plans Affaires',
  reglage_modif_roue_parametres_on: 'Paramètres : réactivé, roue crantée des Plans Affaires',
  reglage_modif_par_page_off: 'Paramètres : désactivé, « Nombre par page » retenu',
  reglage_modif_par_page_on: 'Paramètres : réactivé, « Nombre par page » retenu',
  reglage_modif_nettoyage_off: 'Paramètres : désactivé, bouton de préparation des PDF',
  reglage_modif_nettoyage_on: 'Paramètres : réactivé, bouton de préparation des PDF',
  reglage_modif_suppression_off: 'Paramètres : désactivé, bouton de suppression des documents',
  reglage_modif_suppression_on: 'Paramètres : réactivé, bouton de suppression des documents',
  reglage_modif_etendue_mission_off: 'Paramètres : désactivé, « Etendue mission » agrandie',
  reglage_modif_etendue_mission_on: 'Paramètres : réactivé, « Etendue mission » agrandie',
  reglage_modif_reformulation_off: 'Paramètres : désactivé, « Reformulation » agrandie',
  reglage_modif_reformulation_on: 'Paramètres : réactivé, « Reformulation » agrandie',
  reglage_modif_commentaire_sgo_off: 'Paramètres : désactivé, « Commentaire » de SGO agrandi',
  reglage_modif_commentaire_sgo_on: 'Paramètres : réactivé, « Commentaire » de SGO agrandi',
  lien_sgo: 'Lien SGO',
  lien_sharepoint: 'Lien SharePoint',
  lien_explorateur: 'Lien Explorateur',
  import_dataviso: 'Imports DatAviso AI',
  clausier_import: 'Imports du Clausier Personnel',
  clausier_export: 'Exports du Clausier Personnel',
  popup: 'Ouvertures du popup',
  parametres: 'Ouvertures des Paramètres',
  tutoriel: 'Ouvertures du tutoriel',
  nouveautes: 'Ouvertures de la page Nouveautés',
  // Nettoyage des fichiers du CCTP avant import Aviso (v2.36.0, #139).
  nettoyage_aviso: 'Nettoyage CCTP : ouvert depuis Aviso',
  nettoyage_source: 'Nettoyage CCTP : dossier source choisi',
  nettoyage_copie: 'Nettoyage CCTP : dossier de travail créé',
  nettoyage_opt_recu: 'Nettoyage CCTP : … avec retrait de « reçu le »',
  nettoyage_opt_longueur: 'Nettoyage CCTP : … avec limite à 50 caractères',
  nettoyage_opt_regrouper: 'Nettoyage CCTP : … avec regroupement des sous-dossiers',
  nettoyage_copier_nom: 'Nettoyage CCTP : nom du dossier créé copié',
  // Documents provisoires d'Aviso (v2.40.0, #183).
  provisoires_tout_supprimer: 'Documents provisoires : tous supprimés en une fois',
  admin_activation: 'Mode administrateur activé',
  admin_desactivation: 'Mode administrateur désactivé',
  admin_installations_vues: 'Administration : nouvelles installations marquées vues',
  admin_revue_tableau: 'Administration : tableau ouvert depuis le compteur de revue',
  admin_reforme_verifier: 'Administration : réforme réglementaire ouverte pour vérification',
  admin_reforme_vue: 'Administration : réforme réglementaire marquée vérifiée',
  admin_actualiser: 'Administration : données actualisées depuis le popup',
  admin_statistiques: 'Administration : ouvertures de la page de statistiques',
  admin_statistiques_jour: 'Administration : statistiques d\'un seul jour',
  admin_statistiques_intervalle: 'Administration : statistiques entre deux dates',
  admin_statistiques_pilotage: 'Administration : statistiques, onglet Pilotage',
  admin_statistiques_fonctions: 'Administration : statistiques, onglet Fonctions',
  admin_statistiques_tableau: 'Administration : statistiques, onglet Mon tableau',
  admin_statistiques_comparer_on: 'Administration : statistiques, comparaison à la période précédente affichée',
  admin_statistiques_comparer_off: 'Administration : statistiques, comparaison à la période précédente masquée',
  admin_statistiques_famille: 'Administration : statistiques, filtre par famille de fonctions',
  admin_statistiques_tri: 'Administration : statistiques, tri du détail par fonction',
  admin_statistiques_bloc_on: 'Administration : statistiques, bloc affiché',
  admin_statistiques_bloc_off: 'Administration : statistiques, bloc masqué',
  admin_statistiques_dispo_matin: 'Administration : statistiques, disposition « Coup d\'œil du matin »',
  admin_statistiques_dispo_mois: 'Administration : statistiques, disposition « Revue mensuelle »',
  admin_statistiques_dispo_tout: 'Administration : statistiques, disposition « Tout afficher »',
  admin_statistiques_objectif: 'Administration : statistiques, objectif modifié',
  admin_statistiques_sans_admin_on: 'Administration : statistiques, postes administrateurs masqués',
  admin_statistiques_sans_admin_off: 'Administration : statistiques, postes administrateurs réaffichés',
  admin_statistiques_deplacer: 'Administration : statistiques, bloc déplacé',
  admin_statistiques_redimensionner: 'Administration : statistiques, bloc redimensionné',
  admin_statistiques_largeur: 'Administration : statistiques, bloc en demi ou pleine largeur',
  admin_statistiques_disposition_origine: 'Administration : statistiques, disposition d\'origine rétablie',
  admin_clic_droit_perso: 'Administration : clic droit, snippet personnel',
  admin_clic_droit_commun: 'Administration : clic droit, proposition au Clausier Commun',
  admin_clic_droit_champ: 'Administration : clic droit, clausier activé sur un champ',
  admin_clic_droit_issue: 'Administration : clic droit, issue GitHub',
  admin_champ_plus: 'Champ désigné : « + » gris (création personnelle)',
  admin_champ_plus_commun: 'Champ désigné : « + » bleu (ajout au Clausier Commun, garant)',
  admin_champ_crayon: 'Champ désigné : crayon jaune (modifier le Clausier Personnel)',
  admin_champ_crayon_commun: 'Champ désigné : crayon bleu (modifier le Clausier Commun, garant)',
  admin_supprimer_commun: 'Administration : snippet supprimé du Clausier Commun',
  admin_champ_perso: 'Champ désigné : icône jaune (Clausier Personnel)',
  admin_champ_commun: 'Champ désigné : icône bleue (Clausier Commun)',
  admin_champ_oubli: 'Administration : champ désigné retiré'
};

function getStatsSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(STATS_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(STATS_SHEET_NAME);
    sheet.appendRow(STATS_COLONNES_FIXES);
    sheet.setFrozenRows(1);
    sheet.getRange('B:C').setNumberFormat('@'); // date et version en texte, comme dans la sauvegarde
    sheet.hideSheet();
  }
  return sheet;
}

function entier_(v) {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.min(Math.floor(n), 1000000) : null;
}

function enregistrerStatistiques_(body) {
  const refUser = String(body.refUser || '').trim();
  if (!/^[A-Za-z0-9-]{8,64}$/.test(refUser)) return { ok: false, error: 'Ref_User invalide' };
  // Un jour hors de la période conservée (ou à venir, à un fuseau près) n'a rien à faire ici : la
  // purge effacerait le premier, et ne passerait jamais sur le second.
  const demain = decalerJour_(Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd'), 1);
  const seuil = seuilStatistiques_();
  const jours = (Array.isArray(body.jours) ? body.jours : []).slice(0, 400)
    .filter(j => j && /^\d{4}-\d{2}-\d{2}$/.test(String(j.date)) && String(j.date) >= seuil && String(j.date) <= demain);

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sheet = getStatsSheet_();
    // Deux colonnes suffisent à retrouver les lignes : l'onglet entier (une centaine de colonnes),
    // relu à chaque envoi sous le verrou commun, ferait attendre tous les autres postes.
    const largeur = sheet.getLastColumn();
    const entete = sheet.getRange(1, 1, 1, largeur).getValues()[0].map(String);
    const reperes = sheet.getRange(1, 1, sheet.getLastRow(), 2).getValues();

    const connue = cle => Object.prototype.hasOwnProperty.call(STATS_LIBELLES, cle);
    let inconnues = entete.slice(STATS_COLONNES_FIXES.length).filter(cle => !connue(cle)).length;
    jours.forEach(j => Object.keys(j.compteurs || {}).slice(0, 300).forEach(cle => {
      if (!/^[a-z0-9_]{1,60}$/.test(cle) || entier_(j.compteurs[cle]) === null || entete.indexOf(cle) >= 0) return;
      if (!connue(cle) && ++inconnues > STATS_COLONNES_INCONNUES_MAX) return;
      entete.push(cle);
    }));
    if (entete.length > largeur) {
      sheet.getRange(1, 1, 1, entete.length).setValues([entete]);
    }

    const index = {}; // date -> numéro de ligne, pour ce Ref_User
    for (let i = 1; i < reperes.length; i++) if (String(reperes[i][0]) === refUser) index[String(reperes[i][1])] = i + 1;
    let placesLibres = Math.min(STATS_LIGNES_PAR_UTILISATEUR_MAX - Object.keys(index).length,
      Math.floor(STATS_CELLULES_MAX / entete.length) - reperes.length);

    const ajouts = {}; // par date : un jour répété dans l'envoi ne fait qu'une ligne
    let maj = 0, refuses = 0;
    jours.forEach(j => {
      const date = String(j.date);
      const existante = index[date];
      if (!existante && !ajouts[date] && placesLibres-- <= 0) { refuses++; return; }
      // Une ligne existante garde ce que l'envoi ne redonne pas (l'état d'un jour passé, une
      // colonne qu'une version plus ancienne de l'extension ne connaît pas).
      const ligne = existante ? sheet.getRange(existante, 1, 1, entete.length).getValues()[0]
        : ajouts[date] || entete.map(() => '');
      ligne[0] = refUser;
      ligne[1] = date;
      if (j.version !== undefined) ligne[2] = String(j.version).slice(0, 20);
      if (entier_(j.snippetsPerso) !== null) ligne[3] = entier_(j.snippetsPerso);
      if (entier_(j.articlesDataviso) !== null) ligne[4] = entier_(j.articlesDataviso);
      Object.keys(j.compteurs || {}).forEach(cle => {
        const c = entete.indexOf(cle);
        const n = entier_(j.compteurs[cle]);
        if (c >= STATS_COLONNES_FIXES.length && n !== null) ligne[c] = n;
      });
      if (existante) {
        sheet.getRange(existante, 1, 1, entete.length).setValues([ligne]);
        maj++;
      } else {
        ajouts[date] = ligne;
      }
    });
    const nouvelles = Object.values(ajouts);
    if (nouvelles.length) {
      sheet.getRange(sheet.getLastRow() + 1, 1, nouvelles.length, entete.length).setValues(nouvelles);
    }
    purgerStatistiques_(sheet);
    // Comme pour la sauvegarde : un refus n'est pas une erreur, l'extension renverrait sans fin.
    return { ok: true, api: 'stats', updated: maj, added: nouvelles.length, refused: refuses };
  } finally {
    lock.releaseLock();
  }
}

// Plus ancien jour conservé, « AAAA-MM-JJ ».
function seuilStatistiques_() {
  const limite = new Date();
  limite.setMonth(limite.getMonth() - STATS_CONSERVATION_MOIS);
  return Utilities.formatDate(limite, Session.getScriptTimeZone(), 'yyyy-MM-dd');
}

// Supprime les lignes de plus de 24 mois, au plus une fois par jour (le premier envoi du jour).
function purgerStatistiques_(sheet) {
  const props = PropertiesService.getScriptProperties();
  const aujourdhui = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  if (props.getProperty('statsPurge') === aujourdhui) return;
  props.setProperty('statsPurge', aujourdhui);

  const seuil = seuilStatistiques_();
  // La colonne des dates d'abord : la plupart des jours, il n'y a rien à purger.
  if (sheet.getRange(1, 2, sheet.getLastRow(), 1).getValues().slice(1).every(r => String(r[0]) >= seuil)) return;
  const valeurs = sheet.getDataRange().getValues();
  const garder = valeurs.slice(1).filter(r => String(r[1]) >= seuil);
  if (garder.length === valeurs.length - 1) return;
  // Réécrit les lignes gardées en une fois : supprimer des milliers de lignes une à une dépasse
  // vite le temps d'exécution d'Apps Script.
  sheet.getRange(2, 1, valeurs.length - 1, valeurs[0].length).clearContent();
  if (garder.length) sheet.getRange(2, 1, garder.length, valeurs[0].length).setValues(garder);
}

// Menu « Clausier > Synthèse hebdomadaire / mensuelle » : une période par ligne, de la plus
// récente à la plus ancienne. Installations actives : extension ouverte au moins un jour de la
// période. Utilisateurs actifs : au moins une fonction utilisée. Puis les totaux de
// STATS_REGROUPEMENTS, et le détail de chaque usage.
function syntheseHebdomadaire() { syntheseStatistiques_('semaine'); }
function syntheseMensuelle() { syntheseStatistiques_('mois'); }

// "2026-11-07" -> semaine ISO (du lundi au dimanche). La clé est la date du lundi, ce qui trie
// les semaines dans l'ordre, y compris d'une année sur l'autre.
function semaineIso_(jour) {
  const p = jour.split('-').map(Number);
  const date = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
  const lundi = new Date(date.getTime() - ((date.getUTCDay() + 6) % 7) * 86400000);
  const dimanche = new Date(lundi.getTime() + 6 * 86400000);
  const jeudi = new Date(lundi.getTime() + 3 * 86400000); // l'année ISO est celle du jeudi
  const debutAnnee = new Date(Date.UTC(jeudi.getUTCFullYear(), 0, 1));
  const numero = Math.floor((jeudi - debutAnnee) / 86400000 / 7) + 1;
  const jm = d => `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
  return {
    cle: lundi.toISOString().slice(0, 10),
    libelle: `${jeudi.getUTCFullYear()} S${String(numero).padStart(2, '0')} (${jm(lundi)} au ${jm(dimanche)})`
  };
}

function syntheseStatistiques_(periode) {
  const ui = SpreadsheetApp.getUi();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const source = ss.getSheetByName(STATS_SHEET_NAME);
  if (!source || source.getLastRow() < 2) {
    ui.alert('Pas encore de statistiques',
      'Aucune statistique reçue pour l\'instant : elles arrivent avec les actualisations des utilisateurs ' +
      'dont l\'extension est en version 2.22.0 ou plus, une fois ce script redéployé.', ui.ButtonSet.OK);
    return;
  }
  const hebdo = periode === 'semaine';
  const valeurs = source.getDataRange().getValues();
  const entete = valeurs[0].map(String);
  const cles = entete.slice(STATS_COLONNES_FIXES.length);
  const seulsEnTete = STATS_REGROUPEMENTS.filter(([, cs]) => cs.length === 1).map(([, cs]) => cs[0]);
  const detail = cles.filter(c => seulsEnTete.indexOf(c) < 0);
  const groupes = {};
  valeurs.slice(1).forEach(r => {
    const jour = String(r[1]);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(jour)) return;
    const p = hebdo ? semaineIso_(jour) : { cle: jour.slice(0, 7), libelle: jour.slice(0, 7) };
    const g = groupes[p.cle] = groupes[p.cle] ||
      { libelle: p.libelle, installes: {}, actifs: {}, versions: {}, totaux: {} };
    g.installes[r[0]] = true;
    let usage = 0;
    cles.forEach((cle, i) => {
      const n = Number(r[STATS_COLONNES_FIXES.length + i]) || 0;
      g.totaux[cle] = (g.totaux[cle] || 0) + n;
      usage += n;
    });
    if (usage) g.actifs[r[0]] = true;
    // Dernière version vue pour cet utilisateur dans la période (les jours arrivent dans l'ordre
    // de leur envoi : on garde la plus récente par date).
    if (r[2] && (!g.versions[r[0]] || g.versions[r[0]].jour <= jour)) g.versions[r[0]] = { v: String(r[2]), jour };
  });

  const lignes = Object.keys(groupes).sort().reverse().map(cle => {
    const g = groupes[cle];
    const parVersion = {};
    Object.values(g.versions).forEach(x => { parVersion[x.v] = (parVersion[x.v] || 0) + 1; });
    const versions = Object.keys(parVersion).sort().reverse().map(v => `${v} : ${parVersion[v]}`).join(', ');
    return [g.libelle, Object.keys(g.installes).length, Object.keys(g.actifs).length]
      .concat(STATS_REGROUPEMENTS.map(([, cs]) => cs.reduce((t, c) => t + (g.totaux[c] || 0), 0)))
      .concat(detail.map(c => g.totaux[c] || 0))
      .concat([versions]);
  });

  const nom = hebdo ? STATS_SYNTHESE_HEBDO_SHEET_NAME : STATS_SYNTHESE_MOIS_SHEET_NAME;
  const synthese = feuille_(nom);
  synthese.clear();
  const titres = [hebdo ? 'Semaine' : 'Mois', 'Installations actives', 'Utilisateurs actifs']
    .concat(STATS_REGROUPEMENTS.map(([libelle]) => libelle))
    .concat(detail.map(c => STATS_LIBELLES[c] || c))
    .concat(['Versions (utilisateurs)']);
  synthese.getRange(1, 1, 1, titres.length).setValues([titres]).setFontWeight('bold').setWrap(true);
  synthese.setFrozenRows(1);
  synthese.setFrozenColumns(1);
  // En texte avant d'écrire : sinon le tableau lit « 2026-11 » comme une date.
  synthese.getRange('A:A').setNumberFormat('@');
  if (lignes.length) synthese.getRange(2, 1, lignes.length, titres.length).setValues(lignes);
  // Les totaux suivis d'abord, en évidence.
  synthese.getRange(1, 4, Math.max(lignes.length + 1, 1), STATS_REGROUPEMENTS.length).setBackground('#fff8e1');
  synthese.setColumnWidth(1, hebdo ? 190 : 90);
  synthese.showSheet();
  ss.setActiveSheet(synthese);
  ui.alert('Synthèse prête',
    `${lignes.length} ${hebdo ? 'semaine(s)' : 'mois'}, du plus récent au plus ancien. Les données détaillées restent dans ` +
    `l'onglet masqué « ${STATS_SHEET_NAME} », conservées ${STATS_CONSERVATION_MOIS} mois.`, ui.ButtonSet.OK);
}


// ============================================================================
// MODE ADMINISTRATEUR DE L'EXTENSION (#119)
// ============================================================================
//
// Le code source de l'extension est public (GitHub, paquet du Store) : un mot de passe écrit
// dedans se lirait en deux minutes. Le code administrateur vit donc ici seul, dans les propriétés
// du script, et seulement sous forme d'empreinte SHA-256 salée : ni l'éditeur ni une copie du
// projet ne le montrent en clair. L'extension le présente à chaque demande (POST, jamais dans
// l'adresse, qui finit dans les journaux), et le script ne répond qu'à ce code.
//
// Tout le monde peut appeler ce script : les essais ratés sont donc limités (ADMIN_ESSAIS_MAX par
// quart d'heure, tous appelants confondus). Au-delà, le mode administrateur est suspendu pour
// tous pendant ce quart d'heure, y compris le garant : c'est le prix de l'absence de comptes.
//
// Le mode administrateur ne crée dans "Snippets" que des déclencheurs en forme de code de
// Référentiel : un code qui fuit ne permet pas d'injecter un déclencheur « e ». Il peut en revanche
// réécrire ou supprimer une ligne ("modifier", "supprimer"), toujours copiée dans "Historique". Ses écritures : "proposer" ajoute une ligne dans "Local_Snippets_Backup"
// (elle n'atteint le Clausier Commun que par la revue), "modifier" remplace le texte d'un snippet
// commun existant, "ajouter" crée un snippet commun absent (voir modifierClausierCommun_ et
// ajouterClausierCommun_). Un code qui fuit permet donc d'écrire des textes communs : le
// remplacer (Clausier > Définir le code administrateur) et reprendre "Historique".

const ADMIN_PROPRIETE_EMPREINTE = 'adminEmpreinte';
const ADMIN_PROPRIETE_SEL = 'adminSel';
const ADMIN_CODE_LONGUEUR_MIN = 12;
const ADMIN_ESSAIS_MAX = 10;
const ADMIN_ESSAIS_DUREE_S = 15 * 60;

function empreinteCode_(sel, code) {
  const octets = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, sel + '\u0000' + code,
    Utilities.Charset.UTF_8);
  return octets.map(b => ('0' + (b & 0xff).toString(16)).slice(-2)).join('');
}

// Menu « Clausier > Définir le code administrateur ». Remplacer le code désactive le mode
// administrateur sur chaque poste où l'ancien était saisi.
function definirCodeAdministrateur() {
  const ui = SpreadsheetApp.getUi();
  const reponse = ui.prompt('Code administrateur',
    `Code à saisir dans l'extension (Paramètres avancés > Mode administrateur), ${ADMIN_CODE_LONGUEUR_MIN} caractères ` +
    'au moins. Il n\'est pas affiché ensuite : notez-le. Un nouveau code remplace l\'ancien sur tous les postes.',
    ui.ButtonSet.OK_CANCEL);
  if (reponse.getSelectedButton() !== ui.Button.OK) return;
  const code = reponse.getResponseText().trim();
  if (code.length < ADMIN_CODE_LONGUEUR_MIN) {
    ui.alert('Code trop court', `Le code doit faire ${ADMIN_CODE_LONGUEUR_MIN} caractères au moins. Rien n'a changé.`, ui.ButtonSet.OK);
    return;
  }
  const sel = Utilities.getUuid();
  PropertiesService.getScriptProperties().setProperties({
    [ADMIN_PROPRIETE_SEL]: sel,
    [ADMIN_PROPRIETE_EMPREINTE]: empreinteCode_(sel, code)
  });
  ui.alert('Code enregistré', 'Le mode administrateur s\'active dans l\'extension avec ce code, une fois le script ' +
    'redéployé en « Nouvelle version » (API 7 ou plus).', ui.ButtonSet.OK);
}

function codeAdminValide_(code) {
  const props = PropertiesService.getScriptProperties();
  const sel = props.getProperty(ADMIN_PROPRIETE_SEL);
  const attendue = props.getProperty(ADMIN_PROPRIETE_EMPREINTE);
  if (!sel || !attendue) return { ok: false, error: 'Aucun code administrateur défini dans le tableau (menu Clausier)' };

  const cache = CacheService.getScriptCache();
  const essais = Number(cache.get('adminEssais')) || 0;
  if (essais >= ADMIN_ESSAIS_MAX) return { ok: false, error: 'Trop d\'essais : réessayez dans un quart d\'heure' };
  if (typeof code === 'string' && code && empreinteCode_(sel, code) === attendue) return { ok: true };
  cache.put('adminEssais', String(essais + 1), ADMIN_ESSAIS_DUREE_S);
  // « refuse » : ce code-là est faux, l'extension l'oublie. Pas sur un blocage temporaire, qui
  // désactiverait aussi le poste du garant quand un tiers a épuisé les essais.
  return { ok: false, error: 'Code administrateur refusé', refuse: true };
}

// Une demande par fonction du mode administrateur. "verifier" sert à l'activation dans les
// Paramètres ; les suivantes arrivent avec leurs fonctions (#119).
function administrer_(body) {
  const acces = codeAdminValide_(body.code);
  if (!acces.ok) return { ...acces, api: 'admin' };
  if (body.demande === 'verifier') return { ok: true, api: 'admin', version: API_VERSION };
  if (body.demande === 'etat') return { ok: true, api: 'admin', ...etatAdmin_(body) };
  if (body.demande === 'statistiques') return { ok: true, api: 'admin', ...statistiquesAdmin_(body) };
  if (body.demande === 'proposer') return proposerAuClausierCommun_(body);
  if (body.demande === 'modifier') return modifierClausierCommun_(body);
  if (body.demande === 'ajouter') return ajouterClausierCommun_(body);
  if (body.demande === 'supprimer') return supprimerClausierCommun_(body);
  if (body.demande === 'champ') return retenirChamp_(body);
  if (body.demande === 'oublier-champ') return oublierChamp_(body);
  return { ok: false, api: 'admin', error: 'Demande inconnue : ' + body.demande };
}

// ---------- Champs désignés par le garant (#193) ----------
// Onglet "Champs" : une ligne par champ de saisie d'une page web (adresse sans paramètres +
// sélecteur CSS), avec ses déclencheurs séparés par des espaces. Tous les utilisateurs le lisent
// (?champs=1) et voient sur ce champ les icônes « + », jaune et bleue. Seul le garant écrit,
// sous le code administrateur, et seulement dans cet onglet : un code qui fuirait ne pourrait
// qu'afficher des icônes, jamais créer un snippet. Le garant peut aussi corriger l'onglet à la main.
const CHAMPS_SHEET_NAME = 'Champs';
const CHAMPS_HEADER = ['page', 'selecteur', 'triggers', 'Date'];
const CHAMPS_MAX = 500;

function lireChamps_() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CHAMPS_SHEET_NAME);
  if (!sheet) return [];
  return sheet.getDataRange().getValues().slice(1)
    .map(r => ({ page: String(r[0]).trim(), selecteur: String(r[1]).trim(),
      triggers: String(r[2]).split(/\s+/).filter(Boolean) }))
    .filter(c => c.page && c.selecteur && c.triggers.length);
}

// Page : http(s), sans paramètres ni ancre (l'extension compare origine + chemin). Déclencheur :
// sans espace, comme partout.
function champValide_(body) {
  const page = String(body.page || '').trim();
  const selecteur = String(body.selecteur || '').trim();
  if (!/^https?:\/\/[^\s?#]+$/.test(page) || page.length > 500) return null;
  if (!selecteur || selecteur.length > 500) return null;
  return { page, selecteur };
}

function ligneDuChamp_(sheet, champ) {
  const lignes = sheet.getDataRange().getValues();
  for (let i = 1; i < lignes.length; i++) {
    if (String(lignes[i][0]).trim() === champ.page && String(lignes[i][1]).trim() === champ.selecteur) {
      return { numero: i + 1, triggers: String(lignes[i][2]).split(/\s+/).filter(Boolean), total: lignes.length - 1 };
    }
  }
  return { numero: 0, triggers: [], total: lignes.length - 1 };
}

// Ajoute un déclencheur au champ (crée la ligne au besoin). « ancien » : déclencheur remplacé
// quand le garant l'a renommé dans la fenêtre du « + ». « siNouveau » : rien si le champ en a déjà.
function retenirChamp_(body) {
  const champ = champValide_(body);
  const trigger = String(body.trigger || '').trim();
  const ancien = String(body.ancien || '').trim();
  if (!champ) return { ok: false, api: 'admin', error: 'Page ou champ invalide' };
  if (!trigger || /\s/.test(trigger) || trigger.length > 100) return { ok: false, api: 'admin', error: 'Déclencheur invalide' };
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sheet = feuille_(CHAMPS_SHEET_NAME, CHAMPS_HEADER);
    const ligne = ligneDuChamp_(sheet, champ);
    if (body.siNouveau && ligne.triggers.length) return { ok: true, api: 'admin', etat: 'deja' };
    if (!ligne.numero && ligne.total >= CHAMPS_MAX) return { ok: false, api: 'admin', error: 'Trop de champs désignés' };
    const triggers = ligne.triggers.filter(t => t !== ancien);
    if (!triggers.includes(trigger)) triggers.push(trigger);
    const date = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm');
    const valeurs = [[texteBrut_(champ.page), texteBrut_(champ.selecteur), texteBrut_(triggers.join(' ')), date]];
    if (ligne.numero) sheet.getRange(ligne.numero, 1, 1, 4).setValues(valeurs);
    else sheet.appendRow(valeurs[0]);
    return { ok: true, api: 'admin', etat: 'ok' };
  } finally {
    lock.releaseLock();
  }
}

// Le ✕ du garant : la ligne du champ disparaît. Les snippets restent dans les clausiers.
function oublierChamp_(body) {
  const champ = champValide_(body);
  if (!champ) return { ok: false, api: 'admin', error: 'Page ou champ invalide' };
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CHAMPS_SHEET_NAME);
    const ligne = sheet ? ligneDuChamp_(sheet, champ) : { numero: 0 };
    if (ligne.numero) sheet.deleteRow(ligne.numero);
    return { ok: true, api: 'admin' };
  } finally {
    lock.releaseLock();
  }
}

// Clic droit « Proposer au Clausier Commun » : une ligne de sauvegarde au nom du garant, que la
// prochaine revue affiche en tête. Même écriture confinée que la sauvegarde (texteBrut_ compris).
function proposerAuClausierCommun_(body) {
  const trigger = String(body.trigger || '').trim();
  const content = String(body.content || '');
  if (!trigger || !content.trim()) return { ok: false, api: 'admin', error: 'Déclencheur ou texte vide' };
  if (trigger.length > 100 || content.length > 20000) return { ok: false, api: 'admin', error: 'Proposition trop longue' };
  const r = sauvegarderClausier_({ refUser: REF_GARANT, snippets: [{ trigger, content }] });
  return { ...r, api: 'admin' };
}

// Crayon bleu d'Aviso : le garant remplace le texte d'un snippet commun sans passer par la revue
// (choix du garant, v2.41.1). Seule écriture de l'extension dans "Snippets", et seulement sous le
// code administrateur : jamais de création de ligne ici (un code qui fuit ne peut pas ajouter
// un déclencheur « e »), l'ancien texte copié dans "Historique", et rien si le texte
// a changé depuis l'ouverture de la fenêtre (« ancien »), comme « Appliquer les décisions ».
function modifierClausierCommun_(body) {
  const content = String(body.content || '');
  if (!content.trim()) return { ok: false, api: 'admin', error: 'Texte vide' };
  if (content.length > 20000) return { ok: false, api: 'admin', error: 'Texte trop long' };
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const commun = lireSnippetsCommuns_()[cleDeclencheur_(body.trigger)];
    if (!commun) return { ok: false, api: 'admin', error: 'Déclencheur absent du Clausier Commun' };
    if (texteNormalise_(commun.content) !== texteNormalise_(body.ancien)) {
      return { ok: false, api: 'admin', error: 'Texte commun modifié entre-temps : actualisez, puis recommencez' };
    }
    const date = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm');
    feuille_(HISTORIQUE_SHEET_NAME, ['Date', 'Déclencheur', 'Ancien texte', 'Nouveau texte'])
      .appendRow([date, texteBrut_(commun.trigger), texteBrut_(commun.content), texteBrut_(content)]);
    getSheet_().getRange(commun.ligne, 2).setValue(texteBrut_(content));
    masquerOngletsGarant_();
    return { ok: true, api: 'admin' };
  } finally {
    lock.releaseLock();
  }
}

// « + » bleu d'Aviso : le garant ajoute un snippet commun sans revue (v2.42.0). Seule création
// de ligne hors du menu du garant : le déclencheur est « / » suivi du code de la ligne (« /GN4 »,
// « /R.4216-24 », libellé entier d'une rubrique de solidité), au moins deux caractères et sans
// espace, si bien qu'un code administrateur qui fuirait ne peut pas créer un déclencheur « e »
// qui remplacerait chaque « e » tapé. Jamais par-dessus un snippet existant ; la création est
// tracée dans "Historique" (ancien texte vide).
function ajouterClausierCommun_(body) {
  const trigger = String(body.trigger || '').trim();
  const content = String(body.content || '');
  if (!/^\/\S{2,99}$/.test(trigger)) return { ok: false, api: 'admin', error: 'Déclencheur invalide : « / » suivi du code de la ligne, par exemple /GN4' };
  if (!content.trim()) return { ok: false, api: 'admin', error: 'Texte vide' };
  if (content.length > 20000) return { ok: false, api: 'admin', error: 'Texte trop long' };
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (lireSnippetsCommuns_()[cleDeclencheur_(trigger)]) return { ok: false, api: 'admin', error: 'Ce déclencheur existe déjà dans le Clausier Commun : actualisez' };
    const date = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm');
    feuille_(HISTORIQUE_SHEET_NAME, ['Date', 'Déclencheur', 'Ancien texte', 'Nouveau texte'])
      .appendRow([date, texteBrut_(trigger), '', texteBrut_(content)]);
    getSheet_().appendRow([texteBrut_(trigger), texteBrut_(content)]);
    masquerOngletsGarant_();
    return { ok: true, api: 'admin' };
  } finally {
    lock.releaseLock();
  }
}

// « Supprimer » de la fenêtre du crayon bleu (choix du garant, #193) : la ligne quitte
// "Snippets", son texte est copié dans "Historique" (nouveau texte vide) pour pouvoir la
// recréer, et rien n'est supprimé si le texte a changé depuis l'ouverture de la fenêtre.
function supprimerClausierCommun_(body) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const commun = lireSnippetsCommuns_()[cleDeclencheur_(body.trigger)];
    if (!commun) return { ok: false, api: 'admin', error: 'Déclencheur absent du Clausier Commun' };
    if (texteNormalise_(commun.content) !== texteNormalise_(body.ancien)) {
      return { ok: false, api: 'admin', error: 'Texte commun modifié entre-temps : actualisez, puis recommencez' };
    }
    const date = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm');
    feuille_(HISTORIQUE_SHEET_NAME, ['Date', 'Déclencheur', 'Ancien texte', 'Nouveau texte'])
      .appendRow([date, texteBrut_(commun.trigger), texteBrut_(commun.content), '']);
    getSheet_().deleteRow(commun.ligne);
    masquerOngletsGarant_();
    return { ok: true, api: 'admin' };
  } finally {
    lock.releaseLock();
  }
}

// Premier jour où chaque installation a envoyé ses statistiques : c'est sa date d'arrivée. Une
// installation sans statistiques (case décochée) n'est jamais vue, et une installation revenue
// après plus de STATS_CONSERVATION_MOIS mois d'absence passe pour nouvelle (ses lignes ont été
// purgées). Le Ref_User reste dans storage.sync : une réinstallation sur le même compte Chrome
// n'est pas comptée deux fois.
// Fidélité par cohorte : les postes dont le premier envoi tombe le même mois, et combien d'entre
// eux ont utilisé au moins une fonction chacun des mois suivants (M+0, M+1…), pour les `n`
// derniers mois. Fonction pure, testée (tests/regles.test.js).
function cohortesStatistiques_(premiers, moisActifs, moisCourant, n) {
  const mois = (m, k) => {
    const [a, b] = m.split('-').map(Number), t = a * 12 + b - 1 + k;
    return `${Math.floor(t / 12)}-${String(t % 12 + 1).padStart(2, '0')}`;
  };
  const cohortes = [];
  for (let k = n - 1; k >= 0; k--) {
    const m = mois(moisCourant, -k);
    const refs = Object.keys(premiers).filter(ref => premiers[ref].slice(0, 7) === m);
    const actifs = [];
    for (let j = 0; j <= k; j++) actifs.push(refs.filter(ref => (moisActifs[ref] || {})[mois(m, j)]).length);
    cohortes.push({ mois: m, taille: refs.length, actifs });
  }
  return cohortes;
}

// Ref_User des postes qui ont au moins une fois ouvert la page de statistiques
// (admin_statistiques) : seul l'administrateur la regarde. Fonction pure, testée (tests/regles.test.js).
function postesAdministrateurs_(valeurs, nbFixes) {
  const colonnes = valeurs[0].map((c, i) => (i >= nbFixes && String(c) === 'admin_statistiques' ? i : -1)).filter(i => i >= 0);
  const admins = {};
  valeurs.slice(1).forEach(r => { if (colonnes.some(i => Number(r[i]) > 0)) admins[String(r[0])] = true; });
  return admins;
}

// Évolution du Clausier Commun, reconstituée depuis « Historique » (Date, Déclencheur, Ancien
// texte, Nouveau texte : ancien vide = ajout, nouveau vide = suppression, sinon modification) et
// les clés présentes aujourd'hui. On remonte le temps pour retrouver le clausier de départ, puis on
// rejoue les évènements : [[jour, snippets, snippets modifiés au moins une fois], …], le premier
// point (jour '') étant l'état avant tout évènement. Une retouche faite à la main dans le tableau
// n'est pas historisée et n'est donc pas vue. Fonction pure, testée (tests/regles.test.js).
function evolutionClausier_(historique, clesActuelles) {
  const evts = historique
    .map(r => ({ jour: String(r[0]).slice(0, 10), cle: cleDeclencheur_(r[1]), ancien: String(r[2] || ''), nouveau: String(r[3] || '') }))
    .filter(e => /^\d{4}-\d{2}-\d{2}$/.test(e.jour) && e.cle && (e.ancien || e.nouveau))
    .sort((a, b) => a.jour.localeCompare(b.jour));
  const presents = {};
  clesActuelles.forEach(c => { presents[c] = true; });
  evts.slice().reverse().forEach(e => {
    if (!e.ancien) delete presents[e.cle];
    else if (!e.nouveau) presents[e.cle] = true;
  });
  const modifies = {};
  const points = [['', Object.keys(presents).length, 0]];
  evts.forEach(e => {
    if (!e.ancien) presents[e.cle] = true;
    else if (!e.nouveau) { delete presents[e.cle]; delete modifies[e.cle]; }
    else if (presents[e.cle]) modifies[e.cle] = true;
    const point = [e.jour, Object.keys(presents).length, Object.keys(modifies).length];
    if (points[points.length - 1][0] === e.jour) points[points.length - 1] = point;
    else points.push(point);
  });
  return points;
}

// Décisions de revue par jour, depuis « Revue_Traités » (Clé, Texte, Décision, Date) : une ligne
// par variante tranchée, donc une décision = une clé par jour et par décision.
// { jour: { Adopter: n, Ignorer: n } }. Fonction pure, testée (tests/regles.test.js).
function revuesParJour_(lignes) {
  const vues = {}, parJour = {};
  lignes.forEach(r => {
    const jour = String(r[3]).slice(0, 10), decision = String(r[2]), cle = String(r[0]);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(jour) || !cle || (decision !== DECISION_ADOPTER && decision !== DECISION_IGNORER)) return;
    const id = [jour, decision, cle].join('|');
    if (vues[id]) return;
    vues[id] = true;
    const j = parJour[jour] = parJour[jour] || { [DECISION_ADOPTER]: 0, [DECISION_IGNORER]: 0 };
    j[decision]++;
  });
  return parJour;
}

function decalerJour_(iso, n) {
  const p = iso.split('-').map(Number);
  return new Date(Date.UTC(p[0], p[1] - 1, p[2]) + n * 86400000).toISOString().slice(0, 10);
}
function ecartJours_(debut, fin) {
  const t = (iso) => { const p = iso.split('-').map(Number); return Date.UTC(p[0], p[1] - 1, p[2]); };
  return Math.round((t(fin) - t(debut)) / 86400000);
}

function premiersJours_() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(STATS_SHEET_NAME);
  const premiers = {};
  if (!sheet || sheet.getLastRow() < 2) return premiers;
  sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).getValues().forEach(r => {
    const ref = String(r[0]), jour = String(r[1]);
    if (!ref || !/^\d{4}-\d{2}-\d{2}$/.test(jour)) return;
    if (!premiers[ref] || jour < premiers[ref]) premiers[ref] = jour;
  });
  return premiers;
}

// Propositions que le garant n'a pas encore sous les yeux : un texte de Clausier Personnel qui
// diffère du texte commun, n'a été ni adopté ni ignoré (Revue_Traités), et ne figure pas dans
// l'onglet "Revue" actuel. Même filtre que preparerRevue : quand ce nombre n'est pas nul, préparer
// la revue fera apparaître du nouveau.
function propositionsEnAttente_() {
  const communs = lireSnippetsCommuns_();
  const traites = lireTraites_();
  const dejaEnRevue = {};
  const revue = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(REVUE_SHEET_NAME);
  if (revue) {
    if (revue.getLastRow() >= 2) {
      const valeurs = revue.getRange(1, 1, revue.getLastRow(), revue.getLastColumn()).getValues();
      const cCle = valeurs[0].indexOf('Clé'), cProp = valeurs[0].indexOf('Proposition'),
        cVar = valeurs[0].indexOf('Variantes (JSON)');
      if (cCle >= 0 && cProp >= 0) {
        valeurs.slice(1).forEach(r => {
          const cle = String(r[cCle]);
          if (!cle) return;
          const textes = variantesLigne_(cVar >= 0 ? r[cVar] : '', r[cProp]);
          textes.forEach(t => { (dejaEnRevue[cle] = dejaEnRevue[cle] || {})[texteNormalise_(t)] = true; });
        });
      }
    }
  }
  const vues = {};
  let n = 0;
  // getSheetByName et non getBackupSheet_ : une demande du mode administrateur ne crée rien.
  const sauvegardes = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(BACKUP_SHEET_NAME);
  if (!sauvegardes) return 0;
  sauvegardes.getDataRange().getValues().slice(1).forEach(r => {
    const cle = cleDeclencheur_(r[0]);
    const texte = texteNormalise_(r[1]);
    if (!cle || !texte) return;
    const commun = communs[cle];
    if (commun && texteNormalise_(commun.content) === texte) return;
    if (traites[cle] && traites[cle][texte]) return;
    if (dejaEnRevue[cle] && dejaEnRevue[cle][texte]) return;
    const id = cle + '\u0000' + texte;
    if (vues[id]) return; // la même proposition chez plusieurs utilisateurs compte une fois
    vues[id] = true;
    n++;
  });
  return n;
}

// Pour les compteurs de l'icône : les installations arrivées depuis `depuis` (inclus, par leur
// Ref_User, que l'extension retient une fois vues) et le nombre de propositions à revoir.
function etatAdmin_(body) {
  const depuis = /^\d{4}-\d{2}-\d{2}$/.test(String(body.depuis)) ? String(body.depuis) : '0000-00-00';
  const premiers = premiersJours_();
  const installations = Object.keys(premiers).filter(ref => premiers[ref] >= depuis)
    .map(ref => ({ ref, jour: premiers[ref] }));
  return { installations, revue: propositionsEnAttente_() };
}

// Page de statistiques de l'extension : les totaux par jour, jamais les lignes par utilisateur.
// Les installations y restent anonymes et ne sont que comptées.
// `debut` et `fin` (« AAAA-MM-JJ », facultatifs, #148) : intervalle choisi sur la page, dont on
// rend aussi les postes distincts (`intervalle`). Une extension plus ancienne ne les envoie pas,
// et une page récente face à ce script resté à la version précédente n'a pas `intervalle` : elle
// affiche ces deux tuiles en « — », sans rien casser.
function statistiquesAdmin_(body) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(STATS_SHEET_NAME);
  const reponse = { jours: [], versions: {}, libelles: STATS_LIBELLES, regroupements: STATS_REGROUPEMENTS,
    conservationMois: STATS_CONSERVATION_MOIS };
  if (!sheet || sheet.getLastRow() < 2) return reponse;
  let valeurs = sheet.getDataRange().getValues();
  const premiers = premiersJours_();
  // « Masquer les administrateurs » : tout poste qui a au moins une fois ouvert la page de
  // statistiques (clé admin_statistiques) est écarté de tous les calculs, sur toute la durée conservée.
  if (body && body.sansAdmin === true) {
    const admins = postesAdministrateurs_(valeurs, STATS_COLONNES_FIXES.length);
    valeurs = valeurs.filter((r, i) => !i || !admins[String(r[0])]);
    Object.keys(admins).forEach(ref => { delete premiers[ref]; });
    reponse.administrateursMasques = Object.keys(admins).length;
  }
  const cles = valeurs[0].map(String).slice(STATS_COLONNES_FIXES.length);
  const parJour = {};
  const derniereVersion = {};
  // Premier jour où chaque version a été vue : repères des mises à jour sur les graphiques.
  const apparition = {};
  valeurs.slice(1).forEach(r => {
    const ref = String(r[0]), jour = String(r[1]);
    if (!ref || !/^\d{4}-\d{2}-\d{2}$/.test(jour)) return;
    const j = parJour[jour] = parJour[jour] || { date: jour, installes: 0, actifs: 0, nouveaux: 0, totaux: {}, versions: {}, versionsActifs: {} };
    j.installes++;
    if (r[2]) j.versions[r[2]] = (j.versions[r[2]] || 0) + 1;
    if (premiers[ref] === jour) j.nouveaux++;
    let usage = 0;
    cles.forEach((cle, i) => {
      const n = Number(r[STATS_COLONNES_FIXES.length + i]) || 0;
      if (n) { j.totaux[cle] = (j.totaux[cle] || 0) + n; usage += n; }
    });
    if (usage) j.actifs++;
    if (usage && r[2]) j.versionsActifs[r[2]] = (j.versionsActifs[r[2]] || 0) + 1;
    if (r[2] && (!derniereVersion[ref] || derniereVersion[ref].jour <= jour)) derniereVersion[ref] = { v: String(r[2]), jour };
    if (r[2] && (!apparition[r[2]] || jour < apparition[r[2]])) apparition[r[2]] = jour;
  });
  reponse.jours = Object.keys(parJour).sort().map(d => parJour[d]);

  // Installations et utilisateurs DISTINCTS par semaine et sur les périodes de la page : la
  // somme des jours compterait un même poste autant de fois qu'il a servi.
  const aujourdhui = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  const ilYa = n => Utilities.formatDate(new Date(Date.now() - (n - 1) * 86400000), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  const PERIODES = [7, 30, 90, 365];
  const seuils = PERIODES.map(ilYa);
  const date = v => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '');
  let debut = date(body && body.debut), fin = date(body && body.fin);
  if (debut && fin && debut > fin) [debut, fin] = [fin, debut];
  // Chaque fenêtre compte aussi les postes de l'entonnoir d'adoption (Clausier Commun utilisé,
  // Clausier Personnel commencé, DatAviso AI utilisé), et la même fenêtre juste avant, pour les écarts.
  const fenetre = (d, f) => ({ debut: d, fin: f, installes: {}, actifs: {}, commun: {}, perso: {}, ai: {} });
  const fenetres = [];
  const avant = (d, f) => { const n = ecartJours_(d, f) + 1; return fenetre(decalerJour_(d, -n), decalerJour_(d, -1)); };
  const parPeriode = PERIODES.map((n, k) => {
    const f = fenetre(seuils[k], aujourdhui), p = avant(seuils[k], aujourdhui);
    fenetres.push(f, p);
    return { f, p };
  });
  let intervalle = null;
  if (debut && fin) { intervalle = { f: fenetre(debut, fin), p: avant(debut, fin) }; fenetres.push(intervalle.f, intervalle.p); }
  const colonne = (nom) => { const i = cles.indexOf(nom); return i < 0 ? -1 : STATS_COLONNES_FIXES.length + i; };
  const somme = (r, noms) => noms.reduce((t, nom) => { const c = colonne(nom); return t + (c < 0 ? 0 : Number(r[c]) || 0); }, 0);
  const parSemaine = {};
  const moisActifs = {}, dernierJour = {};
  valeurs.slice(1).forEach(r => {
    const ref = String(r[0]), jour = String(r[1]);
    if (!ref || !/^\d{4}-\d{2}-\d{2}$/.test(jour) || jour > aujourdhui) return;
    const actif = cles.some((_, i) => Number(r[STATS_COLONNES_FIXES.length + i]) > 0);
    const etapes = {
      commun: somme(r, ['clavier_commun', 'aviso_commun']) > 0,
      perso: Number(r[3]) > 0 || somme(r, ['clavier_perso', 'aviso_perso']) > 0,
      ai: Number(r[4]) > 0 || somme(r, ['aviso_dataviso', 'import_dataviso']) > 0
    };
    const sem = semaineIso_(jour);
    const w = parSemaine[sem.cle] = parSemaine[sem.cle] || { cle: sem.cle, libelle: sem.libelle, installes: {}, actifs: {}, nouveaux: 0, versions: {} };
    w.installes[ref] = true;
    if (actif) w.actifs[ref] = true;
    if (premiers[ref] === jour) w.nouveaux++;
    if (r[2] && (!w.versions[ref] || w.versions[ref].jour <= jour)) w.versions[ref] = { v: String(r[2]), jour };
    if (actif) (moisActifs[ref] = moisActifs[ref] || {})[jour.slice(0, 7)] = true;
    if (!dernierJour[ref] || jour > dernierJour[ref]) dernierJour[ref] = jour;
    fenetres.forEach(f => {
      if (jour < f.debut || jour > f.fin) return;
      f.installes[ref] = true;
      if (actif) f.actifs[ref] = true;
      Object.keys(etapes).forEach(e => { if (etapes[e]) f[e][ref] = true; });
    });
  });
  const compte = (f) => ({ installes: Object.keys(f.installes).length, actifs: Object.keys(f.actifs).length,
    commun: Object.keys(f.commun).length, perso: Object.keys(f.perso).length, ai: Object.keys(f.ai).length,
    nouveaux: Object.keys(premiers).filter(ref => premiers[ref] >= f.debut && premiers[ref] <= f.fin).length });
  reponse.semaines = Object.keys(parSemaine).sort().map(k => {
    const w = parSemaine[k];
    const versions = {}, versionsActifs = {};
    Object.entries(w.versions).forEach(([ref, x]) => {
      versions[x.v] = (versions[x.v] || 0) + 1;
      if (w.actifs[ref]) versionsActifs[x.v] = (versionsActifs[x.v] || 0) + 1;
    });
    return { cle: w.cle, libelle: w.libelle, installes: Object.keys(w.installes).length,
      actifs: Object.keys(w.actifs).length, nouveaux: w.nouveaux, versions, versionsActifs };
  });
  reponse.periodes = {};
  PERIODES.forEach((n, k) => {
    reponse.periodes[n] = { depuis: seuils[k], ...compte(parPeriode[k].f), precedente: compte(parPeriode[k].p) };
  });
  if (intervalle) reponse.intervalle = { debut, fin, ...compte(intervalle.f), precedente: compte(intervalle.p) };
  reponse.aujourdhui = aujourdhui;
  reponse.apparition = apparition;
  reponse.cohortes = cohortesStatistiques_(premiers, moisActifs, aujourdhui.slice(0, 7), 6);
  // Postes vus dans les 30 derniers jours mais muets depuis 7 jours ou plus : statistiques
  // coupées, poste inutilisé ou extension retirée.
  reponse.silencieux = Object.values(dernierJour)
    .filter(j => j >= decalerJour_(aujourdhui, -30) && j <= decalerJour_(aujourdhui, -7)).length;
  Object.values(derniereVersion).forEach(x => { reponse.versions[x.v] = (reponse.versions[x.v] || 0) + 1; });
  // Sheets lit « 2026-12-16 10:05 » comme une date : on la remet au format du script.
  const historique = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(HISTORIQUE_SHEET_NAME);
  const lignesHisto = historique && historique.getLastRow() > 1
    ? historique.getRange(2, 1, historique.getLastRow() - 1, 4).getValues()
      .map(r => [r[0] instanceof Date ? Utilities.formatDate(r[0], Session.getScriptTimeZone(), 'yyyy-MM-dd') : r[0], r[1], r[2], r[3]])
    : [];
  reponse.clausier = evolutionClausier_(lignesHisto, Object.keys(lireSnippetsCommuns_()));
  const traites = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TRAITES_SHEET_NAME);
  reponse.revues = revuesParJour_(traites && traites.getLastRow() > 1
    ? traites.getRange(2, 1, traites.getLastRow() - 1, 4).getValues()
      .map(r => [r[0], r[1], r[2], r[3] instanceof Date ? Utilities.formatDate(r[3], Session.getScriptTimeZone(), 'yyyy-MM-dd') : r[3]])
    : []);
  return reponse;
}
