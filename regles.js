// regles.js — règles partagées par le script de contenu, la page Paramètres, le popup et le service worker
//
// Chargé avant les autres scripts partout où ces règles servent (manifest.json, options.html,
// popup.html). Une seule copie : jusqu'à la v2.36.8, les Paramètres en avaient leur propre
// version, qui dérivait déjà (délai par défaut de la zone de test). Pur JavaScript, sans
// chrome.* : tests/regles.test.js le charge tel quel sous Node.

// ---------- Codes de Référentiel (invariant 6) ----------
// extractRefCode (lignes d'Aviso) et importedHeader (imported-data.js, fichiers DatAviso AI)
// passent tous deux par normalizeRefCode : les désaccorder casserait toute reconnaissance.

// "GN 4" et "GN4" désignent le même code ; "Reconnaissance des sols" -> "RECONNAISSANCEDESSOLS".
function normalizeRefCode(str) {
  return String(str || '').replace(/\s+/g, '').toUpperCase();
}

// Un code d'article : une à quatre lettres, un numéro, éventuellement un suffixe ("CO 24",
// "CH 12-1"). Ce qui n'y ressemble pas est un libellé de rubrique, pas un code.
const REF_CODE_RE = /^[A-Za-z]{1,4}\s*\d+(?:-\d+)?$/;

// "GN 4 - Procédure d'adaptation..." -> "GN4"
// "Dallage - Exigences d'utilisation et conception" -> le libellé entier : les référentiels
// solidité n'ont pas de code, et deux rubriques d'un même groupe ("Dallage - données relatives
// au sol support") se confondraient si l'on coupait au premier " - ".
function extractRefCode(referentielText) {
  const text = String(referentielText || '').trim();
  const sepIndex = text.indexOf(' - ');
  if (sepIndex < 0) return normalizeRefCode(text);
  const prefixe = text.slice(0, sepIndex).trim();
  return normalizeRefCode(REF_CODE_RE.test(prefixe) ? prefixe : text);
}

// "/GN4", "/gn 4", "GN4" -> "GN4" : préfixe usuel de déclencheur retiré, casse et espaces
// ignorés. Même rapprochement que cleDeclencheur_ dans Code.gs.
function triggerToRefCode(trigger) {
  return normalizeRefCode(String(trigger || '').replace(/^[/;:!]+/, ''));
}

// ---------- Réglages « Modifications des pages web » ----------

// Une case par modification apportée aux pages (#225) : même nom pour la clé de syncSettings et
// l'id de la case (options.html). Actives par défaut : un réglage absent vaut "activé". Les liens,
// les avis et le filtre de la liste Plans Affaires, plus anciens, gardent leurs propres clés.
const MODIFICATIONS = ['modifExpansion', 'modifChampsDesignes',
  'modifIconesPerso', 'modifIconesCommun', 'modifIconesDataviso', 'modifCorbeille', 'modifHauteurChamps',
  'modifRelecture', 'modifFiltreAvis', 'modifTitreAffaire', 'modifRechercheAuto', 'modifRoueParametres',
  'modifParPage', 'modifNettoyage', 'modifSuppression', 'modifEtendueMission', 'modifReformulation',
  'modifCommentaireSgo'];

function modificationsActives(s) {
  return Object.fromEntries(MODIFICATIONS.map(m => [m, !s || s[m] !== false]));
}

// Sources réglementaires : pour chaque trame, sitesecurite.com et Légifrance se règlent
// séparément, tous actifs par défaut (HAND : Légifrance seul — l'arrêté du 20 avril 2017 n'est
// pas sur sitesecurite, de même que les logements neufs et les lieux de travail).
const SOURCES_PAR_TRAME = {
  Erp: ['Sitesecurite', 'Legifrance'],
  Hab: ['Sitesecurite', 'Legifrance'],
  BupIncendie: ['Sitesecurite', 'Legifrance'],
  BupAcces: ['Sitesecurite', 'Legifrance'],
  Hand: ['Legifrance'],
  HandHab: ['Legifrance'],
  HandTravail: ['Legifrance'],
};

// { ErpSitesecurite: true, ErpLegifrance: true, … } : un réglage absent vaut "activé".
function sourcesReglementaires(s) {
  const sources = {};
  for (const [trame, noms] of Object.entries(SOURCES_PAR_TRAME)) {
    for (const source of noms) {
      sources[trame + source] = s['source' + trame + source] !== false;
    }
  }
  return sources;
}

// 'boutons' (par défaut) ou 'menu'. Avant la v2.32.0, deux cases : qui avait décoché « Afficher
// les boutons d'avis » (boutonsAvis: false) retrouve le menu d'origine.
function modeAvis(s) {
  if (s.modeAvis === 'boutons' || s.modeAvis === 'menu') return s.modeAvis;
  return s.boutonsAvis === false ? 'menu' : 'boutons';
}

// Filtre coché d'office sur la liste Plans Affaires (#201) : id du bouton radio d'Aviso, relevé
// sur /plans_affaires/list. « Derniers consultés » est le choix d'Aviso : l'extension n'y touche pas.
const FILTRES_PLANS_AFFAIRE = ['radio_last_edited', 'radio_concern_collab', 'radio_is_ca',
  'radio_cb_in', 'radio_cb_manages', 'radio_accompagnant', 'radio_favourites'];

function filtrePlansAffaire(s) {
  return FILTRES_PLANS_AFFAIRE.includes(s && s.filtrePlansAffaire) ? s.filtrePlansAffaire : FILTRES_PLANS_AFFAIRE[0];
}

// Délai avant expansion quand le réglage manque (background.js l'enregistre à l'installation).
const EXPANSION_DELAI_DEFAUT_MS = 500;

function delaiExpansion(s) {
  return Number.isFinite(s && s.expansionDelayMs) ? s.expansionDelayMs : EXPANSION_DELAI_DEFAUT_MS;
}

// ---------- Expansion d'un snippet ----------

function resolveContent(text) {
  const now = new Date();
  return text
    .replace(/\{date\}/gi, now.toLocaleDateString())
    .replace(/\{time\}/gi, now.toLocaleTimeString())
    .replace(/\{cursor\}/gi, '');
}

// Position du curseur dans le texte inséré (après resolveContent), ou -1 sans {cursor}. Le
// texte qui précède {cursor} est résolu lui aussi : un {date} placé avant change sa longueur.
function positionCurseur(contenu) {
  const marqueur = contenu.search(/\{cursor\}/i);
  return marqueur < 0 ? -1 : resolveContent(contenu.substring(0, marqueur)).length;
}

// Le snippet personnel masque, pour l'expansion au clavier, le snippet commun de même
// déclencheur. Triés du plus long déclencheur au plus court, une fois pour toutes : à
// déclencheurs emboîtés ("/gn4" et "/gn41"), le plus long l'emporte.
function snippetsActifs(locaux, communs) {
  const masques = new Set(locaux.map(s => s.trigger));
  return locaux.concat(communs.filter(s => !masques.has(s.trigger)))
    .sort((a, b) => b.trigger.length - a.trigger.length);
}

// actifs : la liste de snippetsActifs (déjà triée).
function trouverSnippet(actifs, avant) {
  return actifs.find(s => avant.endsWith(s.trigger));
}

// ---------- Page d'un champ désigné (#199) ----------

// motif : la page de l'onglet "Champs" (origine + chemin, sans paramètres). Une « * » y vaut
// n'importe quelle suite de caractères, « / » compris : ".../diffusions/*new*" couvre
// ".../diffusions/4293306/new". Sans étoile, comparaison exacte, comme avant.
function pageCorrespond(motif, page) {
  if (!String(motif).includes('*')) return motif === page;
  const corps = String(motif).split('*').map(m => m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*');
  return new RegExp('^' + corps + '$').test(page);
}

// ---------- Compteur de relecture d'un rapport Aviso (#171) ----------

// « Sans objet » et « Hors mission » se passent de dispositions, et couvrent les lignes filles.
function avisSansSuite(libelle) {
  return /^(sans objet|hors mission)$/i.test(String(libelle || '').trim());
}

// États des lignes d'un rapport, dans l'ordre reçu : 'sansAvis', 'aCompleter' ou null.
// ligne : { id, ancetres: [id…], valeur ('' pour [Aucun]), libelle, disposition }.
// - sansAvis : menu sur [Aucun], ligne sans fille (un titre de chapitre se passe d'avis quand
//   ses lignes en ont un), et aucun ancêtre en Sans objet / Hors mission ;
// - aCompleter : avis donné, autre que Sans objet / Hors mission, dispositions vides.
function etatsRelecture(lignes) {
  const parId = new Map(lignes.map(l => [l.id, l]));
  const parents = new Set(lignes.flatMap(l => l.ancetres));
  return lignes.map(l => {
    if (!l.valeur) {
      const couverte = l.ancetres.some(a => parId.has(a) && parId.get(a).valeur && avisSansSuite(parId.get(a).libelle));
      return parents.has(l.id) || couverte ? null : 'sansAvis';
    }
    if (avisSansSuite(l.libelle)) return null;
    return String(l.disposition || '').trim() ? null : 'aCompleter';
  });
}

// ---------- Issue GitHub depuis le clic droit (mode administrateur) ----------
// Formulaire « New issue » prérempli, rattaché au Project : c'est le garant qui relit et envoie,
// avec son compte GitHub. Aucun jeton GitHub dans l'extension, dont le code est public.
// Le dépôt aussi est public : adresse sans paramètres, et jamais le contenu d'un champ.
function adresseSansParametres(adresse) {
  try {
    const u = new URL(adresse);
    // Le chemin d'un fichier local contient le nom de l'utilisateur du poste.
    if (u.protocol === 'file:') return 'fichier local';
    return u.host ? `${u.protocol}//${u.host}${u.pathname}` : ''; // about:blank d'un éditeur riche
  } catch { return ''; }
}

// references : [[libellé, valeur]…], une valeur vide est omise.
function urlNouvelleIssue(references) {
  const code = (v) => '`' + String(v).replace(/[`\s]+/g, ' ').trim().slice(0, 300) + '`';
  const body = [
    '## Modification souhaitée', '', '', '',
    '## Où', '',
    ...references.filter(([, v]) => v).map(([libelle, v]) => `- ${libelle} : ${code(v)}`), '',
    '<!-- Dépôt public : ni numéro d\'affaire, ni nom, ni capture d\'une affaire réelle. -->'
  ].join('\n');
  return 'https://github.com/yakamatt/DatAviso/issues/new?' + new URLSearchParams({ projects: 'yakamatt/1', body });
}

// ---------- Nouveautés (#91) ----------
// Version de la première section de nouveautes.html : à remonter en même temps qu'on y ajoute une
// version qui change quelque chose pour l'utilisateur (tests/regles.test.js vérifie qu'elle n'est
// pas plus ancienne). Une version sans nouveauté visible ne la touche pas : la mise à jour
// n'allume alors rien. Exception : 2.55.0 apporte la page elle-même, sans y figurer.
const VERSION_NOUVEAUTES = '2.55.0';

// Une mise à jour depuis `precedente` apporte-t-elle des nouveautés non encore montrées ?
function nouveautesAMontrer(precedente) {
  const a = String(VERSION_NOUVEAUTES).split('.').map(Number);
  const b = String(precedente || '').split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0);
  }
  return false;
}

// ---------- Dates ----------

// Date locale (et non UTC) : une journée de travail ne doit pas se couper à 1 h du matin.
function jourLocal(d = new Date()) {
  const n = (x) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${n(d.getMonth() + 1)}-${n(d.getDate())}`;
}

// « il y a 5 min », pour une date ISO ou un horodatage ; vide si elle est illisible.
function depuis(iso) {
  const t = typeof iso === 'number' ? iso : Date.parse(iso);
  if (!t) return '';
  const min = Math.round((Date.now() - t) / 60000);
  if (min < 1) return "à l'instant";
  if (min < 60) return `il y a ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `il y a ${h} h`;
  return `le ${new Date(t).toLocaleDateString('fr-FR')}`;
}
