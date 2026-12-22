// aviso.js — intégration sur Aviso : icônes, avis, liens, compteurs, boutons. Chargé après content.js,
// sur aviso2.bureauveritas.com seulement (manifest.json), et dans la même portée : il se sert de ses
// clausiers, de sa fenêtre d'édition et de son listener de saisie.

const AVISO_ICON_CLASS = 'snippet-expander-aviso-icon';
// Liens réglementaires : deux icônes, une par source, côte à côte.
const AVISO_SITESECURITE_CLASS = 'snippet-expander-aviso-sitesecurite';
const AVISO_LEGIFRANCE_CLASS = 'snippet-expander-aviso-legifrance';
const AVISO_IMPORT_CLASS = 'snippet-expander-aviso-import';
const AVISO_ADD_CLASS = 'snippet-expander-aviso-add';
const AVISO_LOCAL_CLASS = 'snippet-expander-aviso-local';
const AVISO_EDIT_CLASS = 'snippet-expander-aviso-edit';
// Crayon bleu, mode administrateur seulement : propose une nouvelle version du snippet commun.
const AVISO_EDIT_COMMUN_CLASS = 'snippet-expander-aviso-edit-commun';
// « + » bleu, mode administrateur seulement, à la place de l'icône bleue : ajoute le snippet commun.
const AVISO_ADD_COMMUN_CLASS = 'snippet-expander-aviso-add-commun';
// Hors de AVISO_ORDER : la corbeille flotte au bord droit de la cellule, à l'écart de la rangée.
const AVISO_CLEAR_CLASS = 'snippet-expander-aviso-clear';
// Groupe de liens SGO / SharePoint / Explorateur d'une affaire (liste Plans Affaires, barre bleue).
const AVISO_LIENS_CLASS = 'snippet-expander-liens-affaire';
// Rangée de boutons d'avis, au-dessus du menu déroulant d'avis (hors de AVISO_ORDER).
const AVISO_AVIS_CLASS = 'snippet-expander-aviso-avis';

// Ordre d'affichage des icônes, de gauche à droite. Le "+" et l'icône jaune occupent la même
// place et ne coexistent jamais : le "+" n'apparaît que sur une ligne sans snippet local.
const AVISO_ORDER = [
  AVISO_ADD_CLASS, AVISO_LOCAL_CLASS, AVISO_EDIT_CLASS,
  AVISO_ADD_COMMUN_CLASS, AVISO_ICON_CLASS, AVISO_EDIT_COMMUN_CLASS, AVISO_SITESECURITE_CLASS, AVISO_LEGIFRANCE_CLASS, AVISO_IMPORT_CLASS
];

// Code de Référentiel -> article DatAviso AI (premier trouvé).
let ARTICLES_PAR_CODE = new Map();
// Liens SGO / SharePoint / Explorateur posés sur les affaires dans Aviso, un réglage par lien
// (Paramètres, carte « Modifications des pages web »). Actifs par défaut : un réglage absent vaut "activé".
let LIENS_AFFAIRE = { sgo: true, sharepoint: true, explorateur: true };
// Menus d'avis et de conformité d'Aviso (Paramètres, Avis et conformité) : remplacés par des
// boutons, le menu étant alors masqué (par défaut), ou laissés d'origine, sans bouton. Deux choix
// exclusifs : un menu n'est jamais masqué sans boutons pour le remplacer.
let BOUTONS_AVIS = true;
// Sources réglementaires (Paramètres) : clés source<Trame><Source>, lues par
// sourcesReglementaires() (regles.js, partagé avec options.js).
let SOURCES_REGLEMENTAIRES = sourcesReglementaires({});
// Filtre de la liste Plans Affaires (Paramètres, #201) : null tant que les
// réglages ne sont pas lus, pour ne pas cocher le défaut avant de connaître le choix.
let FILTRE_PLANS_AFFAIRE = null;

// Applique les réglages ; renvoie les classes des éléments Aviso dont le réglage a changé, pour
// que l'appelant retire ceux déjà affichés (le scan suivant repose ce qui reste activé).
function appliquerReglages(s) {
  const aRetirer = [];
  const avant = JSON.stringify(LIENS_AFFAIRE);
  LIENS_AFFAIRE = {
    sgo: s.lienSgo !== false,
    sharepoint: s.lienSharepoint !== false,
    explorateur: s.lienExplorateur !== false
  };
  if (JSON.stringify(LIENS_AFFAIRE) !== avant) aRetirer.push(AVISO_LIENS_CLASS);
  const avantSources = JSON.stringify(SOURCES_REGLEMENTAIRES);
  SOURCES_REGLEMENTAIRES = sourcesReglementaires(s);
  if (JSON.stringify(SOURCES_REGLEMENTAIRES) !== avantSources) {
    aRetirer.push(AVISO_SITESECURITE_CLASS, AVISO_LEGIFRANCE_CLASS);
  }
  const boutonsAvis = modeAvis(s) === 'boutons';
  if (boutonsAvis !== BOUTONS_AVIS) aRetirer.push(AVISO_AVIS_CLASS);
  BOUTONS_AVIS = boutonsAvis;
  FILTRE_PLANS_AFFAIRE = filtrePlansAffaire(s);
  appliquerFiltrePlansAffaire();
  return aRetirer;
}

function reglagesModifies(s) {
  const aRetirer = appliquerReglages(s || {});
  scheduleAvisoScan(); // applique MODIFS, que content.js vient de lire
  if (!aRetirer.length) return;
  // Les menus masqués réapparaissent d'abord ; le scan qui suit remasque ceux qui doivent l'être.
  if (aRetirer.includes(AVISO_AVIS_CLASS)) {
    reafficherMenusAvis();
  }
  retirerIconesAviso(aRetirer);
}

// Les icônes Aviso capturent leur snippet au moment de leur pose : quand une source change, les
// icônes qui en dépendent sont retirées, puis le scan les repose d'après les nouvelles données.
function retirerIconesAviso(classes) {
  document.querySelectorAll(classes.map(c => '.' + c).join(', ')).forEach(el => el.remove());
  scheduleAvisoScan();
}

function majArticles(articles) {
  ARTICLES_PAR_CODE = indexParCode(articles || [], a => a.code);
  retirerIconesAviso([AVISO_IMPORT_CLASS]);
}

// Clausiers et mode administrateur : content.js les lit, puis prévient ici. Le « + », l'icône
// jaune et le crayon dépendent tous trois de l'existence du snippet personnel.
surMajSource = (source) => retirerIconesAviso({
  snippets: [AVISO_ICON_CLASS, AVISO_EDIT_COMMUN_CLASS, AVISO_ADD_COMMUN_CLASS],
  localSnippets: [AVISO_ADD_CLASS, AVISO_LOCAL_CLASS, AVISO_EDIT_CLASS],
  admin: [AVISO_EDIT_COMMUN_CLASS, AVISO_ADD_COMMUN_CLASS]
}[source]);

chrome.storage.sync.get(['syncSettings'], (res) => reglagesModifies(res.syncSettings));
chrome.storage.local.get(['importedArticles'], (res) => majArticles(res.importedArticles));
chrome.storage.onChanged.addListener((changes, area) => {
  // Un import depuis le popup doit se voir tout de suite sur l'onglet Aviso déjà ouvert.
  if (area === 'local' && changes.importedArticles) majArticles(changes.importedArticles.newValue);
  if (area === 'sync' && changes.syncSettings) reglagesModifies(changes.syncSettings.newValue);
});

// ---------- Éditeurs riches dans une iframe vide (TinyMCE) ----------
// Le champ « Remarque » d'Aviso est un éditeur TinyMCE : un <body contenteditable> dans une
// iframe sans src (about:blank). Chrome n'y injecte pas ce script (pas de match_about_blank),
// la frappe n'y atteint donc pas le listener de content.js. La page parente, de même origine, peut
// en revanche écouter ce document : on y branche le même listener.
//
// Plutôt que match_about_blank : TinyMCE remplit son iframe par document.write, qui efface les
// listeners du document : on retient le <body> vu au branchement (une réécriture le remplace) et
// le branchement est refait à chaque occasion : scan Aviso, survol de l'iframe, focus qui y entre.
// L'ancien listener est retiré avant d'en poser un nouveau, pour ne jamais en avoir deux.
// Les iframes à src, où ce script tourne déjà (all_frames), sont ignorées : sinon double expansion.
// (srcdoc non plus n'est pas injecté : l'attribut src est alors absent, l'iframe est donc liée.)
const editeursLies = new WeakMap(); // document de l'iframe -> { body, ecouteur, ecouteurFrappe }

function lierEditeurRiche(iframe) {
  // Sans src (ou about:, javascript:), Chrome n'injecte pas ce script dans l'iframe. On teste
  // l'attribut et non l'URL du document : après document.write, celle-ci devient celle de la
  // page parente.
  const src = (iframe.getAttribute('src') || '').trim();
  if (src && !/^(about|javascript):/i.test(src)) return;
  let doc;
  try {
    doc = iframe.contentDocument; // null si l'iframe est d'une autre origine
  } catch {
    return;
  }
  if (!doc || !doc.body) return;
  const lie = editeursLies.get(doc);
  if (lie && lie.body === doc.body) return;
  if (lie) {
    doc.removeEventListener('input', lie.ecouteur, true);
    doc.removeEventListener('keydown', lie.ecouteurFrappe, true);
  }
  const ecouteur = (e) => surSaisie(e, doc);
  const ecouteurFrappe = (e) => noterFrappe(e, doc);
  doc.addEventListener('keydown', ecouteurFrappe, true);
  doc.addEventListener('input', ecouteur, true);
  editeursLies.set(doc, { body: doc.body, ecouteur, ecouteurFrappe });
}

function lierEditeursRiches(racine = document) {
  racine.querySelectorAll('iframe').forEach(lierEditeurRiche);
}

document.addEventListener('mouseover', (e) => {
  if (e.target && e.target.tagName === 'IFRAME') lierEditeurRiche(e.target);
}, true);
// Le focus qui passe dans une iframe fait perdre le focus à la fenêtre parente ; l'iframe est
// alors l'élément actif (navigation au clavier, focus posé par Aviso à l'ouverture).
window.addEventListener('blur', () => {
  setTimeout(() => {
    const actif = document.activeElement;
    if (actif && actif.tagName === 'IFRAME') lierEditeurRiche(actif);
  }, 0);
});

// ---------- Intégration Aviso ----------
// Sur les tableaux de saisie de rapport (colonnes "Référentiel" / "Dispositions réalisées"),
// affiche une icône à côté de "Dispositions réalisées" quand le code du Référentiel (la partie
// avant le premier " - ", ex: "GN 4" dans "GN 4 - Procédure d'adaptation...") correspond au
// déclencheur d'un snippet. Un clic AJOUTE le contenu du snippet à la suite du texte déjà
// présent (jamais d'écrasement). Limité à ce site : aucun effet sur les autres pages visitées.

// normalizeRefCode, extractRefCode, triggerToRefCode : regles.js (partagés avec imported-data.js).

function escapeHtmlAviso(str) {
  const div = document.createElement('div');
  div.textContent = str ?? '';
  return div.innerHTML;
}

function appendAvisoSnippet(dispoCell, snippet) {
  appendAvisoText(dispoCell, resolveContent(snippet.content));
}

// Ajout à la suite du contenu existant, jamais d'écrasement. Partagé par le bouton snippet et
// par celui des données DatAviso : c'est la même écriture dans la cellule Aviso.
function appendAvisoText(dispoCell, addition) {
  const textarea = dispoCell.querySelector('textarea.verification');
  if (!textarea || !addition) return;

  const hasExisting = textarea.value.trim().length > 0;
  const separator = hasExisting && !textarea.value.endsWith('\n') ? '\n' : '';
  ecrireAvisoValeur(dispoCell, textarea.value + separator + addition);
}

// Seule écriture dans une cellule Aviso, partagée par l'ajout ci-dessus et par la corbeille
// (effacement puis annulation de l'effacement).
function ecrireAvisoValeur(dispoCell, valeur) {
  const textarea = dispoCell.querySelector('textarea.verification');
  const displayDiv = dispoCell.querySelector('div.verification');
  if (!textarea) return;

  setNativeValue(textarea, valeur);
  textarea.dispatchEvent(new Event('change', { bubbles: true }));

  // Le <div> d'affichage et le <textarea> partagent le même id/name (bascule "lecture" <->
  // "édition" au clic) : on recopie la valeur complète du textarea, plutôt que d'y ajouter le
  // snippet. Aviso resynchronise déjà ce <div> depuis le textarea sur l'évènement 'change'
  // ci-dessus (dispatchEvent est synchrone, son handler a donc fini de s'exécuter ici) : un
  // ajout de notre côté afficherait le snippet en double. Recopier reste correct dans tous les
  // cas, y compris si Aviso ne resynchronise rien.
  if (displayDiv) {
    displayDiv.innerHTML = escapeHtmlAviso(textarea.value).replace(/\n/g, '<br>');
  }

  ajusterHauteurAviso(textarea);
  ajusterHauteurAviso(displayDiv);
}

// Un long snippet inséré dans un champ de quelques lignes resterait caché derrière une barre de
// défilement : le champ s'agrandit pour tout montrer, jusqu'à 60 % de la hauteur de la fenêtre
// (au-delà, il défile, pour ne pas repousser les lignes suivantes hors de la vue). Il ne
// rapetisse jamais sous la taille que lui donne Aviso.
const AVISO_HAUTEUR_MAX = 0.6;

function ajusterHauteurAviso(el) {
  // Masqué (le <div> de lecture et le <textarea> d'édition alternent) : rien à mesurer. Le
  // <textarea> est réajusté quand il reprend le focus, voir l'écouteur ci-dessous.
  if (!MODIFS?.modifHauteurChamps || !el || !el.offsetParent) return;
  if (el.scrollHeight <= el.clientHeight) return;
  // Plancher de 200 px : une fenêtre très basse (ou un cadre encore en cours de mise en page)
  // donnerait sinon un plafond dérisoire.
  const max = Math.max(200, Math.round(window.innerHeight * AVISO_HAUTEUR_MAX));
  const style = getComputedStyle(el);
  // scrollHeight compte le padding mais pas la bordure : la hauteur à poser en dépend.
  const bordureEtPadding = style.boxSizing === 'border-box'
    ? el.offsetHeight - el.clientHeight
    : -(parseFloat(style.paddingTop) + parseFloat(style.paddingBottom));
  const actuelle = parseFloat(style.height) || 0;
  el.style.height = Math.max(actuelle, Math.min(el.scrollHeight + bordureEtPadding, max)) + 'px';
  el.style.maxHeight = Math.max(actuelle, max) + 'px';
  el.style.overflowY = 'auto';
}

// Le <textarea> était masqué quand un snippet a été inséré en mode lecture : il prend la bonne
// hauteur au moment où on le rouvre pour l'éditer.
document.addEventListener('focus', (e) => {
  if (e.target.matches?.('td.dispositions textarea.verification')) ajusterHauteurAviso(e.target);
}, true);

const AVISO_BTN_STYLE = 'all:unset;cursor:pointer;display:inline-flex;vertical-align:middle;margin:0 6px 4px 0;';
const AVISO_IMG_STYLE = 'width:16px;height:16px;display:block;';

// Place une icône à son rang dans AVISO_ORDER : juste après la plus proche des icônes qui la
// précèdent et sont déjà posées, sinon en tête du conteneur. Jamais de position absolue — les
// données arrivent dans un ordre quelconque (synchro, import, scan suivant), l'ordre affiché
// doit pourtant rester le même.
function placerIcone(container, el) {
  const rang = AVISO_ORDER.indexOf(el.className);
  for (let i = rang - 1; i >= 0; i--) {
    const precedente = container.querySelector('.' + AVISO_ORDER[i]);
    if (precedente) {
      precedente.insertAdjacentElement('afterend', el);
      return;
    }
  }
  container.insertBefore(el, container.firstChild);
}

function creerBoutonAviso(className, iconPath, alt) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = className;
  btn.style.cssText = AVISO_BTN_STYLE;
  const img = document.createElement('img');
  img.src = chrome.runtime.getURL(iconPath);
  img.alt = alt;
  img.style.cssText = AVISO_IMG_STYLE;
  btn.appendChild(img);
  return btn;
}

// Bouton d'insertion d'un snippet, commun au bleu (Clausier Commun) et au jaune (Clausier
// Personnel) : seuls l'icône et le libellé de l'infobulle changent.
function insertAvisoSnippetButton(container, dispoCell, snippet, className, iconPath, libelle) {
  if (container.querySelector('.' + className)) return;

  const btn = creerBoutonAviso(className, iconPath, libelle);

  // L'infobulle montre le texte qui sera réellement inséré, pour pouvoir le relire avant de
  // cliquer. Recalculé au survol et non une fois pour toutes : le contenu peut porter des
  // {date}/{time}, que resolveContent remplace par l'instant présent.
  const majTitre = () => {
    const texte = resolveContent(snippet.content);
    btn.title = `${libelle} "${snippet.trigger}" :\n${tronquerPourInfobulle(texte)}`;
  };
  majTitre();
  btn.addEventListener('mouseenter', majTitre);

  btn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    appendAvisoSnippet(dispoCell, snippet);
    compterUsage(className === AVISO_LOCAL_CLASS ? 'aviso_perso' : 'aviso_commun');
  });

  placerIcone(container, btn);
}

function insertAvisoIcon(container, dispoCell, snippet) {
  insertAvisoSnippetButton(container, dispoCell, snippet, AVISO_ICON_CLASS, 'icons/icon16.png',
    'Ajouter le contenu du snippet du Clausier Commun');
}

function insertAvisoLocalIcon(container, dispoCell, snippet) {
  insertAvisoSnippetButton(container, dispoCell, snippet, AVISO_LOCAL_CLASS, 'icons/local16.svg',
    'Ajouter le contenu du snippet du Clausier Personnel');
}

// Crayon jaune, à droite de l'icône jaune : modifie le snippet local sans quitter Aviso.
function insertAvisoEditIcon(container, snippet) {
  if (container.querySelector('.' + AVISO_EDIT_CLASS)) return;

  const btn = creerBoutonAviso(AVISO_EDIT_CLASS, 'icons/edit16.svg', `Modifier ${snippet.trigger}`);
  btn.title = `Modifier le snippet "${snippet.trigger}" du Clausier Personnel`;
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    ouvrirFenetreSnippet({ mode: 'corriger', trigger: snippet.trigger, contenu: snippet.content, fige: true });
    compterUsage('aviso_crayon');
  });

  placerIcone(container, btn);
}

// Crayon bleu, à droite de l'icône bleue, en mode administrateur : modifie le texte commun
// directement, sans revue (demande « modifier », voir modifierClausierCommun_ dans Code.gs).
// Comme le « + » d'un champ retenu, un clic simulé par la page (isTrusted faux) n'obtient pas
// de jeton.
function insertAvisoEditCommunIcon(container, snippet) {
  if (container.querySelector('.' + AVISO_EDIT_COMMUN_CLASS)) return;

  const btn = creerBoutonAviso(AVISO_EDIT_COMMUN_CLASS, 'icons/edit-commun16.svg', `Modifier ${snippet.trigger}`);
  // Texte brut, tel qu'il s'ouvrira dans la fenêtre ({date}… non résolus).
  btn.title = `Modifier le snippet "${snippet.trigger}" du Clausier Commun :\n${tronquerPourInfobulle(snippet.content)}`;
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    compterUsage('aviso_crayon_commun');
    if (e.isTrusted) ouvrirEcritureCommun('modifier', snippet.content, snippet.trigger);
  });

  placerIcone(container, btn);
}

// « + » bleu, à la place de l'icône bleue sur une ligne sans snippet commun, en mode
// administrateur : ajoute "/<code>" au Clausier Commun (demande « ajouter »), prérempli comme
// le « + » gris avec le texte de la cellule.
function insertAvisoAddCommunIcon(container, dispoCell, refCode) {
  if (container.querySelector('.' + AVISO_ADD_COMMUN_CLASS)) return;

  const trigger = '/' + refCode;
  const btn = creerBoutonAviso(AVISO_ADD_COMMUN_CLASS, 'icons/add-commun16.svg', `Ajouter ${trigger}`);
  btn.title = `Ajouter le snippet "${trigger}" au Clausier Commun`;
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    compterUsage('aviso_plus_commun');
    const textarea = dispoCell.querySelector('textarea.verification');
    if (e.isTrusted) ouvrirEcritureCommun('ajouter', textarea ? textarea.value.trim() : '', trigger);
  });

  placerIcone(container, btn);
}

// Lien vers un texte réglementaire, ouvert dans un nouvel onglet : sitesecurite.com ou
// Légifrance, une icône par source (AVISO_SITESECURITE_CLASS, AVISO_LEGIFRANCE_CLASS), côte à
// côte. Indépendant du bouton d'insertion : il ne dépend que de la ligne, et s'affiche donc aussi
// sur les lignes sans snippet (consulter l'article reste utile même quand il n'y a rien à
// insérer). Un vrai <a> (plutôt qu'un window.open au clic) pour conserver les usages du
// navigateur : clic milieu, Ctrl+clic, "ouvrir dans un nouvel onglet".
// lien = { classe, url, titre, icone, statistique }
function insertAvisoLawLink(container, lien) {
  if (container.querySelector('.' + lien.classe)) return;

  const link = document.createElement('a');
  link.className = lien.classe;
  link.href = lien.url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.title = lien.titre;
  link.style.cssText = AVISO_BTN_STYLE;

  const img = document.createElement('img');
  img.src = chrome.runtime.getURL(lien.icone);
  img.alt = lien.titre;
  img.style.cssText = AVISO_IMG_STYLE;
  link.appendChild(img);

  // Seulement stopPropagation : sans preventDefault, la navigation par défaut du lien a bien
  // lieu — on empêche juste Aviso de réagir au clic (bascule lecture/édition de la cellule).
  link.addEventListener('click', (e) => {
    e.stopPropagation();
    compterUsage(lien.statistique);
  });

  placerIcone(container, link);
}

const SOURCE_SITESECURITE = {
  classe: AVISO_SITESECURITE_CLASS, site: 'sitesecurite.com',
  icone: 'icons/sitesecurite32.png', statistique: 'aviso_sitesecurite'
};
const SOURCE_LEGIFRANCE = {
  classe: AVISO_LEGIFRANCE_CLASS, site: 'Légifrance',
  icone: 'icons/legifrance32.png', statistique: 'aviso_legifrance'
};

// Liens réglementaires d'une ligne, selon sa trame et les sources activées pour elle (issue #106).
// Renvoie [{ classe, url, titre, icone, statistique }], vide si la ligne ne désigne aucun article.
//   - BUP (code du travail) : reconnu au numéro lui-même, « R.4216-24 », « R.4227-6 », quelle que
//     soit la trame. R4214-26 à 28 relèvent de l'accessibilité, R4216 et R4227 de l'incendie.
//     Seul le premier article de la ligne compte (« R.4216-6 et R.4227-4 » -> R4216-6), et une
//     ligne qui cite aussi l'arrêté du 5 août 1992 renvoie à l'article R. du code.
//   - ERP : code d'article du règlement de sécurité (GN4, CO24…).
//   - Habitation : numéro « Art. N » relevé par articlesHabParLigne (trames SH-…).
function liensReglementairesLigne(refText, refCode, articleHab) {
  let trame = null, libelle = '', urlSitesecurite = null, urlLegifrance = null;

  // « R.4727-33 », « R.4727-37 » : coquilles du référentiel Aviso pour R4227 (le code du travail
  // n'a pas d'article R4727-3x), corrigées ici plutôt que de laisser ces lignes sans lien.
  // « R.144-n » : code de la construction, BUP à compter du 1er janvier 2027 (décret 2025-1100).
  const cdt = /^\s*R\s*\.?\s*(4214|4216|4227|4727|144)\s*-\s*(\d+(?:-\d+)?)/.exec(refText);
  const erp = /^([A-Z]+)(\d+(?:-\d+)?)$/.exec(refCode);
  if (cdt) {
    const chapitre = cdt[1] === '4727' ? '4227' : cdt[1];
    const numero = cdt[2];
    if (chapitre === '4214') {
      const n = parseInt(numero, 10);
      if (n < 26 || n > 28) return [];
      trame = 'BupAcces';
    } else {
      trame = 'BupIncendie';
    }
    libelle = `l'article R. ${chapitre}-${numero} du code ${chapitre === '144' ? 'de la construction et de l\'habitation' : 'du travail'}`;
    urlSitesecurite = sitesecuriteUrlForArticleCdt(chapitre, numero);
    urlLegifrance = legifranceUrlForArticleCdt(chapitre, numero);
  } else if (articleHab) {
    trame = 'Hab';
    const affiche = articleHab.replace(/b$/, ' bis');
    libelle = `l'article ${affiche} de l'arrêté du 31 janvier 1986 (habitation)`;
    urlSitesecurite = sitesecuriteUrlForArticleHab(articleHab);
    urlLegifrance = legifranceUrlForArticleHab(articleHab);
  } else if (erp) {
    trame = 'Erp';
    libelle = `l'article ${erp[1]} ${erp[2]} du règlement de sécurité ERP`;
    urlSitesecurite = sitesecuriteUrlForCode(refCode);
    urlLegifrance = legifranceUrlForCodeErp(refCode);
  } else {
    return [];
  }

  const liens = [];
  if (urlSitesecurite && SOURCES_REGLEMENTAIRES[trame + 'Sitesecurite']) {
    liens.push({ ...SOURCE_SITESECURITE, url: urlSitesecurite, titre: `Consulter ${libelle} sur sitesecurite.com` });
  }
  if (urlLegifrance && SOURCES_REGLEMENTAIRES[trame + 'Legifrance']) {
    liens.push({ ...SOURCE_LEGIFRANCE, url: urlLegifrance, titre: `Consulter ${libelle} sur Légifrance` });
  }
  return liens;
}

// Trames Habitation (RICT b - SH-IN, SH-EL, SH-TB…) : leurs lignes « Art. N » reprennent les
// articles de l'arrêté du 31 janvier 1986. Renvoie une Map ligne -> clé d'article ("27", "29b",
// "78-1"), vide hors de ces trames. « Art. 12 A » -> 12, « Art. 44-45 » et « Art. 89.2 » -> 44 et
// 89 (pas d'article 44-45 ni 89-2), « Art. 78-1 » -> 78-1.
// Les deux dernières parties de SH-IN (« TRAVAUX EXECUTES DANS LES BATIMENTS D'HABITATION
// EXISTANTS », « TRAVAUX DE MODIFICATION - RENOVATION DES FACADES… ») relèvent d'autres textes :
// leur « Art 2 » n'est pas l'article 2 de l'arrêté. Plus aucun lien après un titre « TRAVAUX ».
function articlesHabParLigne() {
  const parLigne = new Map();
  const titreTrame = [...document.querySelectorAll('fieldset')].some(f => /\bSH-[A-Z]+\b/.test(f.textContent));
  if (!titreTrame) return parLigne;

  for (const cellule of document.querySelectorAll('td.referentiel.content')) {
    const texte = cellule.textContent.trim();
    if (/^TRAVAUX\b/.test(texte)) break;
    const m = /^Art\.?\s*(\d+)(?:\s*(bis)\b|\s*-\s*(\d+))?/i.exec(texte);
    const tr = cellule.closest('tr');
    if (!m || !tr) continue;
    let cle = m[1];
    if (m[2]) cle = m[1] + 'b';
    else if (m[3] && LEGIFRANCE_ARTICLES_HAB[`${m[1]}-${m[3]}`]) cle = `${m[1]}-${m[3]}`;
    parLigne.set(tr, cle);
  }
  return parLigne;
}

// Trame HAND (RICT b, accessibilité des personnes handicapées) : elle réunit plusieurs textes,
// une partie par texte, chacune ouverte par une ligne de titre de niveau 1 (data-level="1") :
// ERP neufs (arrêté du 20 avril 2017), logements neufs (arrêté du 24 décembre 2015), logements à
// occupation temporaire ou saisonnière (arrêté du 14 mars 2014), lieux de travail (arrêté du
// 27 juin 1994, partie « CODE DU TRAVAIL »). Une ligne
// désigne sa partie par data-level1 (l'id de la ligne de titre). Seules les lignes « Art. N »
// portent un lien, vers l'article N du texte de LEUR partie : jusqu'à la v2.33.1, tout « Art. N »
// de la trame renvoyait à l'arrêté de 2017, y compris dans les parties logements et code du
// travail (« Art. 11. CARACTERISTIQUES DE BASE POUR TOUS LES LOGEMENTS » ouvrait l'article 11 des
// ERP). Une partie non reconnue (titre inconnu, partie ajoutée plus tard) n'a aucun lien.
// Renvoie une Map ligne -> { partie, numero }, vide hors de la trame HAND.
const PARTIES_HAND = [
  { partie: 'Erp', titre: /\bERP\b.*\bNEUFS?\b/ },
  { partie: 'Logements', titre: /HABITATION COLLECTIFS/ },
  { partie: 'Saisonniers', titre: /OCCUPATION TEMPORAIRE/ },
  { partie: 'Travail', titre: /CODE DU TRAVAIL/ },
];
function articlesHandParLigne() {
  const parLigne = new Map();
  // Le titre du référentiel (« RICT b - HAND - Accessibilité... ») est dans un fieldset.
  const titreTrame = [...document.querySelectorAll('fieldset')].some(f => /\bHAND\b/.test(f.textContent));
  if (!titreTrame) return parLigne;

  const partieDe = new Map(); // id de la ligne de titre -> partie (ou null)
  document.querySelectorAll('#report_builder tbody tr[data-ref-id][data-level="1"]').forEach(tr => {
    const libelle = tr.querySelector('td.referentiel.content');
    const texte = libelle ? libelle.textContent.toUpperCase() : '';
    const trouvee = PARTIES_HAND.find(p => p.titre.test(texte));
    partieDe.set(tr.dataset.refId, trouvee ? trouvee.partie : null);
  });

  document.querySelectorAll('#report_builder tbody tr[data-ref-id]').forEach(tr => {
    const partie = partieDe.get(tr.dataset.level === '1' ? tr.dataset.refId : tr.dataset.level1);
    if (!partie) return;
    const libelle = tr.querySelector('td.referentiel.content');
    const m = libelle && /^\s*Art\.\s*(\d+)(?:\.(\d))?/.exec(libelle.textContent);
    if (!m) return;
    // ERP : « Art. 7.1 » -> article 7-1, « Art.7.2.II » -> 7-2. Logements : « Art. 6.1 Escaliers »
    // et « Art. 5.2 » sont des parties des articles 6 et 5, qui n'ont pas d'article 6-1 ni 5-2.
    const numero = partie === 'Erp' && m[2] ? `${m[1]}-${m[2]}` : m[1];
    parLigne.set(tr, { partie, numero });
  });
  return parLigne;
}

// Lien Légifrance d'une ligne de la trame HAND, ou null. Une case par source dans les Paramètres :
// sourceHandLegifrance (ERP neufs), sourceHandHabLegifrance (les deux parties logements),
// sourceHandTravailLegifrance (lieux de travail).
function lienLegifranceHand(article) {
  if (!article) return null;
  const { partie, numero } = article;
  let url = null, texte = null, actif = false;
  if (partie === 'Erp') {
    url = legifranceUrlForArticlePmr(numero);
    texte = LEGIFRANCE_ARRETE_PMR_TITRE;
    actif = SOURCES_REGLEMENTAIRES.HandLegifrance;
  } else if (partie === 'Logements') {
    url = legifranceUrlForArticleLogements(numero);
    texte = LEGIFRANCE_ARRETE_LOGEMENTS_TITRE;
    actif = SOURCES_REGLEMENTAIRES.HandHabLegifrance;
  } else if (partie === 'Saisonniers') {
    url = legifranceUrlForArticleSaisonniers(numero);
    texte = LEGIFRANCE_ARRETE_SAISONNIERS_TITRE;
    actif = SOURCES_REGLEMENTAIRES.HandHabLegifrance;
  } else if (partie === 'Travail') {
    url = legifranceUrlForArticleTravail(numero);
    texte = LEGIFRANCE_ARRETE_TRAVAIL_TITRE;
    actif = SOURCES_REGLEMENTAIRES.HandTravailLegifrance;
  }
  if (!url || !actif) return null;
  return { ...SOURCE_LEGIFRANCE, url, titre: `Consulter l'article ${numero} de l'${texte} sur Légifrance` };
}

// Icône verte : ajoute les données DatAviso de cet article (tous ses champs, sans la ligne de
// titre). Même comportement d'ajout que le bouton snippet — rien n'est écrasé. Dernière icône
// de la rangée (voir AVISO_ORDER).
function insertAvisoImportIcon(container, dispoCell, article) {
  if (container.querySelector('.' + AVISO_IMPORT_CLASS)) return;

  const texte = importedArticleToText(article);

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = AVISO_IMPORT_CLASS;
  // L'infobulle montre le texte qui sera réellement inséré, pour pouvoir le relire avant de
  // cliquer plutôt que de découvrir le contenu une fois dans la cellule. Calculé une fois : les
  // données DatAviso sont figées entre deux imports, contrairement au contenu d'un snippet.
  btn.title = tronquerPourInfobulle(texte);
  btn.style.cssText = AVISO_BTN_STYLE;

  const img = document.createElement('img');
  img.src = chrome.runtime.getURL('icons/imported16.svg');
  img.alt = `Données DatAviso ${article.code}`;
  img.style.cssText = AVISO_IMG_STYLE;
  btn.appendChild(img);

  btn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    appendAvisoText(dispoCell, texte);
    compterUsage('aviso_dataviso');
  });

  placerIcone(container, btn);
}

// Bouton "+" : crée dans le Clausier Personnel un snippet dont le déclencheur reprend le
// Référentiel et dont le contenu reprend le texte déjà saisi dans "Dispositions réalisées" —
// c'est le cas courant : on rédige une fois la disposition, puis on la capitalise en snippet.
// Ouvre la fenêtre d'édition pour relire avant d'enregistrer. N'apparaît que sur les lignes sans
// snippet local : deux snippets locaux au même déclencheur rendraient l'expansion imprévisible.
// Aucune écriture dans le Google Sheets depuis Aviso : l'ajout public de ligne a été retiré du
// script (API v6), il permettait à n'importe qui d'injecter un snippet chez tous.
function insertAvisoAddIcon(container, dispoCell, refCode) {
  if (container.querySelector('.' + AVISO_ADD_CLASS)) return;

  const trigger = '/' + refCode;

  // Contenu déjà saisi dans "Dispositions réalisées" : il sert de contenu au snippet créé. Lu au
  // clic et non à la pose de l'icône — la cellule est éditable, sa valeur au moment du scan
  // n'est pas celle que l'utilisateur a sous les yeux quand il clique.
  const lireDispositions = () => {
    const textarea = dispoCell.querySelector('textarea.verification');
    return textarea ? textarea.value.trim() : '';
  };

  const btn = creerBoutonAviso(AVISO_ADD_CLASS, 'icons/add16.svg', `Créer le snippet ${trigger}`);
  // Le libellé dépend de ce que contient la cellule : il est recalculé au survol, la saisie
  // pouvant avoir changé depuis la pose de l'icône.
  const majTitre = () => {
    btn.title = lireDispositions()
      ? `Créer le snippet "${trigger}" dans le Clausier Personnel, à partir du texte saisi dans cette cellule`
      : `Créer le snippet "${trigger}" dans le Clausier Personnel`;
  };
  majTitre();
  btn.addEventListener('mouseenter', majTitre);

  btn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    const texteCellule = lireDispositions();
    ouvrirFenetreSnippet({ mode: 'creer', trigger, contenu: texteCellule, fige: true,
      apres: (contenu) => reporterCreationDansAviso(dispoCell, texteCellule, contenu) });
    compterUsage('aviso_plus');
  });

  placerIcone(container, btn);
}

// Après la création d'un snippet par le "+", reporte dans la cellule ce qu'elle ne contient pas
// encore. La fenêtre s'ouvre préremplie avec le texte de la cellule : l'ajouter tel quel le
// doublerait. Cellule vide : tout le snippet. Snippet qui prolonge le texte de la cellule : la
// seule suite. Texte réécrit : rien, la cellule n'étant jamais remplacée (rien n'est écrasé).
function reporterCreationDansAviso(dispoCell, texteCellule, contenu) {
  const debut = texteCellule.trim();
  let ajout = '';
  if (!debut) ajout = contenu;
  else if (contenu.startsWith(debut)) ajout = contenu.slice(debut.length).replace(/^\s+/, '');
  if (ajout.trim()) appendAvisoText(dispoCell, resolveContent(ajout));
}

// ---------- Corbeille : vider la cellule d'un clic, et pouvoir revenir en arrière ----------
// Seul effacement de texte dans Aviso, et uniquement sur ce clic explicite. Pas de demande de
// confirmation : la corbeille se change aussitôt en bouton "Annuler l'effacement", qui remet le
// texte effacé. L'annulation reste offerte tant que la cellule est vide ; dès qu'on y écrit à
// nouveau, elle disparaît (restaurer écraserait alors la nouvelle saisie) et la corbeille revient.

const AVISO_SVG_CORBEILLE = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" ' +
  'stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">' +
  '<path d="M2.5 4.5h11M6.5 4.5V3a1 1 0 0 1 1-1h1a1 1 0 0 1 1 1v1.5M4 4.5l.7 8.6a1 1 0 0 0 1 .9h4.6a1 1 0 0 0 1-.9l.7-8.6M6.75 7v4.5M9.25 7v4.5"/></svg>';
const AVISO_SVG_ANNULER = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" ' +
  'stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' +
  '<path d="M5.5 3 2.5 6l3 3"/><path d="M2.5 6h7a4 4 0 0 1 0 8H7"/></svg>';

const AVISO_COULEUR_CORBEILLE = '#5b6a8f';
const AVISO_COULEUR_CORBEILLE_SURVOL = '#b3261e';
const AVISO_COULEUR_ANNULER = '#1f3d8f';
// Marque une corbeille qui garde un texte effacé : la désactiver alors le perdrait.
const AVISO_ANNULATION_ATTR = 'data-dataviso-annulation';

function insertAvisoClearButton(container, dispoCell) {
  if (container.querySelector('.' + AVISO_CLEAR_CLASS)) return;
  const textarea = dispoCell.querySelector('textarea.verification');
  if (!textarea) return;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = AVISO_CLEAR_CLASS;
  // Flottant à droite : collé au bord droit de la cellule, sur la ligne des icônes.
  btn.style.cssText = AVISO_BTN_STYLE + 'float:right;margin:0 0 4px 6px;';

  // Texte effacé, en attente d'une éventuelle annulation ; null hors de ce mode.
  let texteEfface = null;

  // L'icône n'est réécrite que lorsqu'elle change : réécrite à chaque frappe, elle relançait le
  // scan complet de la page (MutationObserver) à chaque pause de saisie.
  let modeAffiche = null;
  const majAffichage = () => {
    const enAnnulation = texteEfface !== null;
    if (modeAffiche !== enAnnulation) {
      btn.innerHTML = enAnnulation ? AVISO_SVG_ANNULER : AVISO_SVG_CORBEILLE;
      modeAffiche = enAnnulation;
      btn.toggleAttribute(AVISO_ANNULATION_ATTR, enAnnulation);
    }
    btn.style.color = enAnnulation ? AVISO_COULEUR_ANNULER : AVISO_COULEUR_CORBEILLE;
    btn.title = enAnnulation ? "Annuler l'effacement : remettre le texte effacé" : 'Effacer le contenu de ce champ';
    btn.style.display = enAnnulation || textarea.value.trim() ? 'inline-flex' : 'none';
  };

  btn.addEventListener('mouseenter', () => {
    if (texteEfface === null) btn.style.color = AVISO_COULEUR_CORBEILLE_SURVOL;
  });
  btn.addEventListener('mouseleave', majAffichage);

  btn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (texteEfface === null) {
      texteEfface = textarea.value;
      ecrireAvisoValeur(dispoCell, '');
      compterUsage('aviso_corbeille');
    } else {
      const aRemettre = texteEfface;
      texteEfface = null; // avant l'écriture : son évènement 'change' ne doit plus voir le mode annulation
      ecrireAvisoValeur(dispoCell, aRemettre);
      compterUsage('aviso_annuler');
    }
    majAffichage();
  });

  // La corbeille suit la saisie : visible dès qu'il y a du texte (frappe, insertion d'un
  // snippet), masquée sinon. Une nouvelle saisie après effacement abandonne l'annulation.
  const surModification = () => {
    if (texteEfface !== null && textarea.value.trim()) texteEfface = null;
    majAffichage();
  };
  textarea.addEventListener('input', surModification);
  textarea.addEventListener('change', surModification);

  majAffichage();
  container.insertBefore(btn, container.firstChild);
}

// ---------- Boutons d'avis et de conformité : Favorable, Observation, Conforme… ----------
// Au-dessus du menu déroulant d'avis d'Aviso, une rangée de boutons colorés : un clic choisit
// l'avis, au lieu d'ouvrir le menu puis de viser la bonne ligne (#94). Le menu reste en place et
// fait foi : les boutons ne font que le piloter, et suivent son état.
// Le menu est reconnu à son nom (`verification[<id>][avis_id]`, relevé sur Aviso), ou à défaut au
// texte de ses options, comparé souplement (cleAvis) : Aviso écrit « Observations » au pluriel
// et « [Aucun] » entre crochets. La v2.28.0 attendait « Observation » à l'identique et ne
// reconnaissait aucun menu.
const AVIS_NOM_RE = /\[avis_id\]$/;
// Deux familles de menus portent des boutons, reconnues chacune à deux options qui lui sont
// propres : l'avis (Favorable, Observations…) et la conformité (Conforme, Non conforme…). Chacune
// a son compteur, pour savoir laquelle sert.
const MENUS_AVIS = [
  { requis: ['favorable', 'observation'], statistique: 'aviso_avis' },
  { requis: ['conforme', 'non conforme'], statistique: 'aviso_conformite' }
];
// Couleur et libellé abrégé par avis (texte d'option normalisé par cleAvis). Les deux vont par
// paire, dans une seule table : séparés, ajouter un avis demandait de penser aux deux, et en
// oublier un passait inaperçu. Un avis absent d'ici s'affiche en gris avec le libellé d'Aviso —
// une option ajoutée par Aviso apparaît donc quand même, sans couleur trompeuse.
//
// Abrégés parce que la colonne Remarques est étroite : les six libellés entiers y tenaient sur
// trois lignes, abrégés ils tiennent sur une seule. Le libellé entier reste dans l'infobulle.
const AVIS_GRIS = '#6b6b6b';
const AVIS_STYLES = {
  'aucun':        { couleur: AVIS_GRIS,  abrege: 'Aucun' },
  'favorable':    { couleur: '#2e7d32', abrege: 'Fav.' },
  'observation':  { couleur: '#e67e22', abrege: 'Obs.' },
  'conforme':     { couleur: '#2e7d32', abrege: 'Conf.' },
  'non conforme': { couleur: '#e67e22', abrege: 'Non conf.' },
  // Attestations HAND (#158) : menu `[avis_id]` à « Réglementaire » / « Non Réglementaire ».
  'reglementaire':     { couleur: '#2e7d32', abrege: 'Régl.' },
  'non reglementaire': { couleur: '#e67e22', abrege: 'Non régl.' },
  'a preciser':   { couleur: '#1f6fb2', abrege: 'À préc.' },
  'sans objet':   { couleur: AVIS_GRIS,  abrege: 'S.O.' },
  'hors mission': { couleur: AVIS_GRIS,  abrege: 'H.M.' }
};
// Les rangées déjà posées, pour les remettre à jour au scan : Aviso peut changer l'avis sans
// émettre d'évènement (rechargement AJAX de la valeur), que l'écoute de 'change' ne verrait pas.
const rangeesAvis = new WeakMap();
// Les menus déjà écoutés. Un menu survit à sa rangée — reconstruite à chaque changement de
// réglage (`retirerIconesAviso` retire les rangées, pas les menus) ou d'options — donc un
// écouteur posé par rangée s'accumulerait sur le menu : après dix bascules du réglage, dix
// écouteurs, dont neuf repeignant des boutons retirés de la page et les maintenant en mémoire.
// L'écouteur unique retrouve la rangée en cours au moment de l'évènement.
const menusEcoutes = new WeakSet();

function ecouterMenuAvis(select) {
  if (menusEcoutes.has(select)) return;
  menusEcoutes.add(select);
  select.addEventListener('change', () => {
    const rangee = rangeesAvis.get(select);
    if (rangee && rangee.isConnected) rangee.majAvis();
  });
}

// "[Aucun]" -> "aucun", "Observations" -> "observation", "A préciser" -> "a preciser" : sans
// accents, ponctuation ni pluriel final, pour comparer quelle que soit l'écriture d'Aviso.
function cleAvis(texte) {
  return texte.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/s$/, '');
}

// Libellé du bouton : celui d'Aviso, sans les crochets de « [Aucun] ».
function libelleAvis(texte) {
  return texte.trim().replace(/^\[(.*)\]$/, '$1').trim();
}

// Ce que les boutons reflètent : la valeur et le libellé de chaque option. Sert de clé à la
// famille retenue comme à la rangée posée — ni l'une ni l'autre ne valent pour un autre jeu
// d'options. Aviso remplit parfois ces menus par AJAX après le premier scan, ou en remplace les
// options sans remplacer le menu.
function signatureOptions(select) {
  return [...select.options].map(o => `${o.value}\u0000${o.textContent}`).join('\u0001');
}

// Famille du menu (MENUS_AVIS), ou null s'il n'en est pas un. Un menu nommé `[avis_id]` dont les
// options ne disent pas la famille est un menu d'avis.
function classerMenuAvis(select) {
  const cles = [...select.options].map(o => cleAvis(o.textContent));
  const famille = MENUS_AVIS.find(m => m.requis.every(r => cles.includes(r)));
  if (famille) return famille;
  return AVIS_NOM_RE.test(select.name || '') ? MENUS_AVIS[0] : null;
}

// La famille ne change pas tant que les options ne changent pas : elle est retenue par menu,
// pour ne pas normaliser par cleAvis toutes les options de tous les `<select>` de la page à
// chaque scan — et le scan se relance à chaque modification du DOM comme à chaque
// redimensionnement. La clé est la signature et non le menu seul : sinon un menu encore vide
// resterait classé « pas un menu d'avis » pour toujours.
const famillesMenus = new WeakMap();

function familleMenuAvis(select, signature) {
  const retenu = famillesMenus.get(select);
  if (retenu && retenu.signature === signature) return retenu.famille;
  const famille = classerMenuAvis(select);
  famillesMenus.set(select, { signature, famille });
  return famille;
}

// Choisit l'avis comme le ferait l'utilisateur dans le menu : 'input' puis 'change', qui
// remontent jusqu'aux écouteurs d'Aviso (jQuery compris) pour l'enregistrement.
//
// L'option est retrouvée par sa valeur au moment du clic, et non retenue à la pose des boutons :
// Aviso peut remplacer les options d'un menu sans remplacer le menu lui-même, et une référence
// gardée pointerait alors sur une option détachée — le bouton se colorait, Aviso conservait
// l'avis précédent. Valeur inconnue : on ne touche à rien, plutôt que de vider le menu.
function choisirAvis(select, valeur) {
  const option = [...select.options].find(o => o.value === valeur);
  if (!option || option.selected) return false;
  option.selected = true;
  select.dispatchEvent(new Event('input', { bubbles: true }));
  select.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
}

// Un menu masqué par l'extension porte cet attribut : c'est ce qui permet de le réafficher, et de
// ne jamais toucher à un menu qu'Aviso aurait masqué lui-même. Le menu reste dans la page, avec
// sa valeur : les boutons continuent de le piloter, et Aviso de l'enregistrer.
const AVIS_MENU_MASQUE_ATTR = 'data-dataviso-menu-masque';

// Le conteneur du menu (`#show_avis` dans la cellule Remarques) ne fait que 50 % de la cellule, à
// côté des liens « Choix du Plan d'affaire » et « Clausier » (`#rmq_buttons_tpl`, 28 %). Une
// rangée de boutons plus large que ces 50 % en débordait et passait sous les liens (#94, #115).
// Le conteneur s'élargit donc à la rangée (`min-width: max-content`, jamais en dessous des 50 %
// d'Aviso) : les liens, en ligne comme lui, se placent à sa suite s'il reste la place, ou passent
// d'eux-mêmes à la ligne du dessous. C'est la mise en page qui les écarte, sans mesure ni
// déplacement : rien à rattraper quand Aviso les affiche après le scan (simple changement de
// style, que le MutationObserver ne voit pas) ni quand la ligne n'a pas de « Descendre l'avis ».
// Le bloc des liens perd en même temps sa largeur fixe de 28 % pour ne prendre que celle de ses
// deux liens : sur un grand écran, ils tiennent ainsi à droite des boutons au lieu de descendre.
// L'élargissement suit le masquage du menu : l'un ne va jamais sans l'autre. L'attribut marque ce
// que l'extension a modifié, seul critère pour le rendre à Aviso.
const AVIS_CONTENEUR_ELARGI_ATTR = 'data-dataviso-avis-elargi';

function elargirConteneurAvis(conteneur, elargir) {
  if (!conteneur) return;
  // Bloc des liens : frère du conteneur dans la cellule (ids répétés à chaque ligne).
  const liens = conteneur.parentElement && conteneur.parentElement.querySelector(':scope > #rmq_buttons_tpl');
  [[conteneur, 'minWidth', 'max-content'], [liens, 'width', 'auto']].forEach(([el, prop, valeur]) => {
    if (!el || el.hasAttribute(AVIS_CONTENEUR_ELARGI_ATTR) === elargir) return;
    el.toggleAttribute(AVIS_CONTENEUR_ELARGI_ATTR, elargir);
    el.style[prop] = elargir ? valeur : '';
  });
}

function masquerMenuAvis(select) {
  if (select.hasAttribute(AVIS_MENU_MASQUE_ATTR)) return;
  select.setAttribute(AVIS_MENU_MASQUE_ATTR, '');
  select.style.display = 'none';
  elargirConteneurAvis(select.parentElement, true);
}

function demasquerMenuAvis(select) {
  if (!select.hasAttribute(AVIS_MENU_MASQUE_ATTR)) return;
  select.removeAttribute(AVIS_MENU_MASQUE_ATTR);
  select.style.display = '';
  elargirConteneurAvis(select.parentElement, false);
}

function reafficherMenusAvis() {
  document.querySelectorAll(`select[${AVIS_MENU_MASQUE_ATTR}]`).forEach(demasquerMenuAvis);
}

function insertAvisoBoutonsAvis(select, famille, signature) {
  const existante = rangeesAvis.get(select);
  // La rangée en place ne vaut que pour les options sur lesquelles elle a été construite : sinon
  // on retombe plus bas sur une reconstruction complète.
  if (existante && existante.isConnected && existante.signatureAvis === signature) {
    existante.majAvis();
    masquerMenuAvis(select);
    return;
  }

  const rangee = document.createElement('div');
  rangee.className = AVISO_AVIS_CLASS;
  rangee.setAttribute('role', 'group');
  rangee.setAttribute('aria-label', "Choisir l'avis");
  rangee.style.cssText = 'display:flex;flex-wrap:nowrap;gap:3px;margin:0 0 4px 0;';

  const boutons = [];
  [...select.options].forEach(option => {
    const libelle = libelleAvis(option.textContent);
    // Ligne vide ou de remplissage du menu (« -- », « --- ») : rien à choisir.
    if (!/\p{L}/u.test(libelle) || option.disabled) return;
    const style = AVIS_STYLES[cleAvis(libelle)] || {};
    const couleur = style.couleur || AVIS_GRIS;
    const valeur = option.value;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = style.abrege || libelle;
    btn.title = `Avis : ${libelle}`;
    btn.style.cssText = 'all:unset;cursor:pointer;box-sizing:border-box;padding:1px 5px;flex:none;'
      + 'border-radius:10px;font:600 11px/16px Arial,sans-serif;white-space:nowrap;'
      + `border:1px solid ${couleur};`;
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (select.disabled) return;
      if (choisirAvis(select, valeur)) compterUsage(famille.statistique);
      majAvis();
    });
    boutons.push({ btn, valeur, couleur });
    rangee.appendChild(btn);
  });

  // Aucune option utilisable : le menu n'est pas encore rempli (Aviso les charge parfois par AJAX
  // après le premier scan), ou il vient d'être vidé. Le masquer priverait la ligne de tout moyen
  // de choisir l'avis, et une rangée vide, étant connectée, ne serait jamais reconstruite. On
  // laisse donc le menu d'origine, et le scan suivant reconstruit dès que les options arrivent.
  if (!boutons.length) {
    if (existante) {
      existante.remove();
      rangeesAvis.delete(select);
    }
    demasquerMenuAvis(select);
    return;
  }

  // Le bouton de l'avis en cours est plein, les autres au trait : l'état se lit d'un coup d'œil.
  function majAvis() {
    const courant = select.value;
    boutons.forEach(({ btn, valeur, couleur }) => {
      const actif = valeur === courant;
      btn.style.background = actif ? couleur : '#fff';
      btn.style.color = actif ? '#fff' : couleur;
      btn.style.opacity = select.disabled ? '0.5' : '1';
      btn.style.cursor = select.disabled ? 'default' : 'pointer';
      btn.setAttribute('aria-pressed', String(actif));
    });
  }
  rangee.majAvis = majAvis;
  rangee.signatureAvis = signature;
  ecouterMenuAvis(select);
  majAvis();

  // Un menu remplacé par Aviso (rechargement AJAX) peut laisser derrière lui la rangée de
  // l'ancien : on la retire, sinon la ligne porterait deux rangées.
  const orpheline = select.previousElementSibling;
  if (orpheline && orpheline.classList.contains(AVISO_AVIS_CLASS)) orpheline.remove();
  select.insertAdjacentElement('beforebegin', rangee);
  rangeesAvis.set(select, rangee);
  masquerMenuAvis(select);
}

// Pages où aucun menu n'est remplacé par des boutons, quel que soit le réglage (#110). La
// validation de plan (/verifications/edit/…) porte des menus que `familleMenuAvis` reconnaît,
// mais qui n'y sont pas des avis de ligne de rapport : les remplacer y gênait la saisie. Préfixes
// de chemin comparés sans casse ; l'hôte est déjà celui d'Aviso (manifest.json).
const PAGES_SANS_BOUTONS_AVIS = ['/verifications/edit/'];

function pageSansBoutonsAvis() {
  const chemin = location.pathname.toLowerCase();
  return PAGES_SANS_BOUTONS_AVIS.some(prefixe => chemin.startsWith(prefixe));
}

function scanSelecteursAvis() {
  if (!BOUTONS_AVIS) return;
  if (pageSansBoutonsAvis()) {
    // Arrivé ici sans rechargement (navigation AJAX) : rien ne doit rester des boutons posés
    // avant, ni menu masqué sans bouton.
    if (document.querySelector('.' + AVISO_AVIS_CLASS) || document.querySelector(`select[${AVIS_MENU_MASQUE_ATTR}]`)) {
      reafficherMenusAvis();
      document.querySelectorAll('.' + AVISO_AVIS_CLASS).forEach(el => el.remove());
    }
    return;
  }
  document.querySelectorAll('select').forEach(select => {
    const signature = signatureOptions(select);
    const famille = familleMenuAvis(select, signature);
    if (famille) insertAvisoBoutonsAvis(select, famille, signature);
  });
}

// ---------- Compteur de relecture d'un rapport (#171) ----------
// Pastille flottante en bas à gauche : « 42 sans avis · 7 à compléter » (etatsRelecture,
// regles.js). Un clic fait défiler jusqu'à la ligne suivante concernée, en boucle. Lecture
// seule : rien n'est écrit dans Aviso (invariant 5). Recomptée à chaque scan, et au 'change'
// d'un menu ou d'un champ (écouteur posé avec le MutationObserver), qu'aucune mutation ne signale.
const RELECTURE_HOTE_ID = 'dataviso-relecture';
const RELECTURE_LIBELLES = { sansAvis: 'sans avis', aCompleter: 'à compléter' };
let relectureLignes = { sansAvis: [], aCompleter: [], vues: 0, avis: [] };
let relectureDerniere = null;

function lignesARelire() {
  const lignes = { sansAvis: [], aCompleter: [], vues: 0, avis: [] };
  if (window.top !== window || pageSansBoutonsAvis()) return lignes;
  const trs = [];
  const donnees = [];
  document.querySelectorAll('td.referentiel.content').forEach(refCell => {
    const tr = refCell.closest('tr');
    const menu = tr && [...tr.querySelectorAll('select')].find(s => AVIS_NOM_RE.test(s.name || ''));
    if (!menu) return;
    const option = menu.options[menu.selectedIndex];
    const dispo = tr.querySelector('textarea.verification');
    // Rattachement relevé sur Aviso : data-ref-id, et data-level1…3 pour les titres au-dessus.
    const id = tr.dataset.refId || '';
    trs.push(tr);
    donnees.push({
      id,
      ancetres: [tr.dataset.level1, tr.dataset.level2, tr.dataset.level3].filter(a => a && a !== id),
      valeur: menu.value,
      libelle: option ? option.textContent : '',
      disposition: dispo ? dispo.value : ''
    });
  });
  lignes.vues = trs.length;
  etatsRelecture(donnees).forEach((etat, i) => { if (etat) lignes[etat].push(trs[i]); });
  // Pour le filtre par avis : un menu sur « [Aucun] » a une valeur vide.
  const parents = new Set(donnees.flatMap(d => d.ancetres));
  lignes.avis = trs.map((tr, i) => ({
    tr,
    cle: donnees[i].valeur ? cleAvis(donnees[i].libelle) : 'aucun',
    libelle: donnees[i].valeur ? libelleAvis(donnees[i].libelle) : 'Aucun',
    parent: parents.has(donnees[i].id),
    menu: [...trs[i].querySelectorAll('select')].find(m => AVIS_NOM_RE.test(m.name || ''))
  }));
  return lignes;
}

// Une ligne d'un chapitre replié (display:none) ne se montre pas : on mène au titre visible
// qui la précède.
function ligneVisible(tr) {
  let l = tr;
  while (l && !l.getClientRects().length) l = l.previousElementSibling;
  return l || tr;
}

function allerALigneSuivante(etat) {
  compterUsage('aviso_relecture');
  const cibles = [...new Set(relectureLignes[etat].filter(tr => tr.isConnected).map(ligneVisible))];
  if (!cibles.length) return;
  // Après la ligne montrée au clic précédent si elle est encore à l'écran, sinon depuis le haut
  // de la fenêtre : l'utilisateur a pu défiler entre deux clics.
  const repere = relectureDerniere && relectureDerniere.isConnected ? relectureDerniere.getBoundingClientRect() : null;
  const seuil = repere && repere.bottom > 0 && repere.top < innerHeight ? repere.top + 1 : 0;
  const cible = cibles.find(tr => tr.getBoundingClientRect().top >= seuil) || cibles[0];
  relectureDerniere = cible;
  cible.scrollIntoView({ block: 'center', behavior: 'smooth' });
  // Repère passager (Web Animations) : aucun style n'est laissé sur la ligne.
  [...cible.cells].forEach(td => td.animate(
    [{ backgroundColor: '#fff3b0' }, { backgroundColor: 'transparent' }], { duration: 1600 }));
}

function scanRelecture() {
  relectureLignes = lignesARelire();
  let hote = document.getElementById(RELECTURE_HOTE_ID);
  const total = relectureLignes.sansAvis.length + relectureLignes.aCompleter.length;
  if (!relectureLignes.vues || !MODIFS.modifRelecture) {
    if (hote) hote.remove();
    return;
  }
  if (!hote) {
    hote = document.createElement('div');
    hote.id = RELECTURE_HOTE_ID;
    hote.style.cssText = 'all:initial;position:fixed;left:16px;bottom:16px;z-index:2147483000;';
    const ombre = hote.attachShadow({ mode: 'open' });
    ombre.innerHTML = `<style>
      div { display:inline-flex; align-items:center; gap:4px; padding:4px; border-radius:999px; background:#ffffff;
        box-shadow:0 2px 8px rgba(15,25,55,0.25); font:600 12px -apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif; }
      img { width:16px; height:16px; margin:0 2px 0 4px; }
      button { border:none; border-radius:999px; padding:5px 10px; background:#2d51b2; color:#ffffff; font:inherit; cursor:pointer; }
      button:hover { background:#1f3d8f; }
      button:focus-visible { outline:2px solid #1f3d8f; outline-offset:2px; }
      button[hidden], span[hidden] { display:none; }
      span { color:#2e7d32; padding:0 8px 0 2px; }
    </style><div><img alt="" /><button type="button" data-etat="sansAvis"></button><button type="button" data-etat="aCompleter"></button><span>Rapport relu</span></div>`;
    ombre.querySelector('img').src = chrome.runtime.getURL('icons/icon16.png');
    ombre.querySelectorAll('button').forEach(b => b.addEventListener('click', () => allerALigneSuivante(b.dataset.etat)));
    document.body.appendChild(hote);
  }
  hote.shadowRoot.querySelectorAll('button').forEach(b => {
    const n = relectureLignes[b.dataset.etat].length;
    b.hidden = !n;
    b.textContent = `${n} ${RELECTURE_LIBELLES[b.dataset.etat]} ›`;
    b.title = `Aller à la ligne suivante ${RELECTURE_LIBELLES[b.dataset.etat]}`;
  });
  hote.shadowRoot.querySelector('span').hidden = total > 0;
}

// ---------- Filtre des lignes par avis (#176) ----------
// Dans la barre fixe du rapport, après « Tous / Avec Avis / mode synthèse » : un bouton par avis
// présent (« Fav. 12 »), aux couleurs d'AVIS_STYLES. Un clic n'affiche que les lignes de cet avis ;
// plusieurs boutons s'additionnent, et sans bouton enfoncé tout s'affiche. Pendant le filtre, les
// titres de chapitre sans avis et les lignes sans menu d'avis sont masqués aussi, et une ligne retenue
// s'affiche même dans un chapitre replié, dont le titre masqué ne permettrait plus de la déplier.
// Rien n'est écrit dans Aviso : la ligne ne reçoit qu'un attribut, que la feuille injectée traduit ;
// le retirer rend la ligne à l'affichage d'Aviso (chapitre replié, « Avec Avis »), qu'un display
// réécrit écraserait.
// Barre en Shadow DOM : la mettre à jour ne mute pas la page, sinon chaque scan en relancerait un.
// Le filtre ne survit pas au rechargement de la page.
const FILTRE_AVIS_HOTE_ID = 'dataviso-filtre-avis';
const FILTRE_AVIS_ATTR = 'data-dataviso-filtre';
const avisAffiches = new Set();

// Aligne la barre sur les boutons d'avis des lignes quand la largeur le permet : si le décalage la
// fait passer à la ligne de la barre d'Aviso, elle reste à sa place, juste après les boutons radio.
function alignerFiltreAvis(hote) {
  hote.style.marginLeft = '8px';
  const repere = [...document.querySelectorAll('.' + AVISO_AVIS_CLASS)].find(r => r.getClientRects().length)
    || document.querySelector('th.remarques');
  if (!repere) return;
  const avant = hote.getBoundingClientRect();
  const decalage = repere.getBoundingClientRect().left - avant.left;
  if (decalage <= 0) return;
  hote.style.marginLeft = `${8 + decalage}px`;
  if (hote.getBoundingClientRect().top !== avant.top) hote.style.marginLeft = '8px';
}

function scanFiltreAvis() {
  let hote = document.getElementById(FILTRE_AVIS_HOTE_ID);
  const ancre = document.getElementById('radio3');
  const ancreLabel = ancre && ancre.closest('label');
  if (!relectureLignes.vues || !ancreLabel || !MODIFS.modifFiltreAvis) {
    if (hote) hote.remove();
    if (!MODIFS.modifFiltreAvis) avisAffiches.clear();
    document.querySelectorAll(`[${FILTRE_AVIS_ATTR}]`).forEach(tr => tr.removeAttribute(FILTRE_AVIS_ATTR));
    return;
  }
  if (!document.getElementById(FILTRE_AVIS_HOTE_ID + '-style')) {
    const feuille = document.createElement('style');
    feuille.id = FILTRE_AVIS_HOTE_ID + '-style';
    feuille.textContent = `tr[${FILTRE_AVIS_ATTR}="masque"] { display: none !important; }`
      + ` tr[${FILTRE_AVIS_ATTR}="affiche"] { display: table-row !important; }`;
    document.head.appendChild(feuille);
  }
  if (!hote) {
    hote = document.createElement('span');
    hote.id = FILTRE_AVIS_HOTE_ID;
    hote.style.cssText = 'display:inline-block;vertical-align:middle;margin-left:8px;';
    const ombre = hote.attachShadow({ mode: 'open' });
    ombre.innerHTML = `<style>
      div { display:inline-flex; flex-wrap:wrap; gap:3px; align-items:center; }
      button { all:unset; cursor:pointer; box-sizing:border-box; padding:1px 6px; border-radius:10px;
        font:600 11px/16px Arial,sans-serif; white-space:nowrap; background:#ffffff; }
      button[aria-pressed="true"] { color:#ffffff !important; }
      button:focus-visible { outline:2px solid #1f3d8f; outline-offset:1px; }
    </style><div role="group" aria-label="N'afficher que les lignes de ces avis"></div>`;
    ombre.querySelector('div').addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      e.stopPropagation();
      compterUsage('aviso_filtre_avis');
      if (!avisAffiches.delete(btn.dataset.cle)) avisAffiches.add(btn.dataset.cle);
      scanFiltreAvis();
    });
    ancreLabel.after(hote);
  }

  const actif = avisAffiches.size > 0;
  const parLigne = new Map(relectureLignes.avis.map(a => [a.tr, a]));
  // Les options des menus d'avis donnent l'ordre des boutons, celui des boutons de chaque ligne ;
  // un avis à zéro ligne n'a pas de bouton.
  const comptes = new Map();
  relectureLignes.avis.forEach(({ menu }) => [...menu.options].forEach(o => {
    const libelle = libelleAvis(o.textContent);
    if (/\p{L}/u.test(libelle) && !o.disabled && !comptes.has(cleAvis(libelle))) comptes.set(cleAvis(libelle), { libelle, n: 0 });
  }));
  // Un titre n'est écarté que sans avis : sur une attestation HAND, l'avis se donne souvent sur
  // l'article (« Art. 2 §I »), titre de ses points élémentaires.
  const compte = a => !(a.parent && a.cle === 'aucun');
  relectureLignes.avis.forEach(a => {
    if (compte(a)) comptes.set(a.cle, { libelle: a.libelle, n: ((comptes.get(a.cle) || {}).n || 0) + 1 });
  });
  document.querySelectorAll('td.referentiel.content').forEach(td => {
    const tr = td.closest('tr');
    const a = parLigne.get(tr);
    if (!tr) return;
    if (!actif) tr.removeAttribute(FILTRE_AVIS_ATTR);
    else tr.setAttribute(FILTRE_AVIS_ATTR, a && compte(a) && avisAffiches.has(a.cle) ? 'affiche' : 'masque');
  });
  // Un avis retenu garde son bouton même disparu des menus, sinon on ne pourrait plus le relâcher.
  avisAffiches.forEach(cle => { if (!comptes.has(cle)) comptes.set(cle, { libelle: cle, n: 0 }); });
  const groupe = hote.shadowRoot.querySelector('div');
  groupe.replaceChildren(...[...comptes].filter(([cle, { n }]) => n || avisAffiches.has(cle)).map(([cle, { libelle, n }]) => {
    const style = AVIS_STYLES[cle] || {};
    const couleur = style.couleur || AVIS_GRIS;
    const enfonce = avisAffiches.has(cle);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.cle = cle;
    btn.textContent = `${style.abrege || libelle} ${n}`;
    btn.setAttribute('aria-pressed', String(enfonce));
    btn.title = enfonce ? `Ne plus filtrer sur « ${libelle} »` : `N'afficher que les lignes « ${libelle} »`;
    btn.style.cssText = `color:${couleur};border:1px solid ${couleur};${enfonce ? `background:${couleur};` : ''}`;
    return btn;
  }));
  alignerFiltreAvis(hote);
}

// ---------- Liens d'affaire : SGO, SharePoint, Explorateur Windows ----------
// À partir du numéro d'affaire (8 chiffres en général, parfois 7 : utilisé tel quel), trois
// liens discrets, monochromes, chacun désactivable dans les Paramètres :
// - sur la liste Plans Affaires, à côté de la loupe "Consulter" de chaque ligne ;
// - dans la barre bleue d'une affaire ouverte, à gauche du sélecteur de métier "BTS".
// De simples liens dans la page : aucune permission supplémentaire n'est nécessaire.

const SGO_URL = 'https://sgo.bureauveritas.com/SGO-Client/servlet/com.bv.sgo.modele.affaire.j2ee.AramisSGOCtrl';
const SHAREPOINT_RECHERCHE_URL = 'https://bureauveritas.sharepoint.com/_layouts/15/sharepoint.aspx/search';
// Un navigateur ne peut pas lancer l'Explorateur lui-même : le protocole search-ms:, propre à
// Windows, ouvre une recherche dans l'Explorateur (Chrome demande d'abord l'autorisation
// d'ouvrir l'application). Sans objet ailleurs : le lien n'est posé que sous Windows.
// Recherche dans C:\Users\ : les profils Windows, donc le dossier "Bureau Veritas" de
// l'utilisateur, sans parcourir tout le disque. Viser directement ce dossier a été essayé
// (v2.20.1) et abandonné : l'Explorateur ne développe pas %USERPROFILE% dans un lien search-ms:
// (rien ne s'ouvre), et une page web ne peut pas connaître l'identifiant Windows.
const EXPLORATEUR_DOSSIER = 'C:\\Users\\';
const EXPLORATEUR_LIBELLE = 'C:\\Users';
const EST_WINDOWS = /Windows/i.test(navigator.userAgent);

// "29462057 / 1" (liste) ou "33846357 / 1 - CTC - PROJET…" (barre bleue) -> "29462057"
const NUMERO_AFFAIRE_RE = /^\s*(\d{5,})\s*\//;

function numeroAffaire(texte) {
  const m = NUMERO_AFFAIRE_RE.exec(String(texte || ''));
  return m ? m[1] : null;
}

const SVG_ATTRS = 'height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"';
const LIENS_AFFAIRE_DEFS = [
  {
    cle: 'sgo',
    libelle: 'SGO',
    titre: (n) => `Ouvrir l'affaire ${n} dans SGO`,
    url: (n) => `${SGO_URL}?identifiant=${encodeURIComponent(n)}&action=accesDirect`,
    svg: `<svg viewBox="0 0 22 16" width="22" ${SVG_ATTRS}><rect x="0.75" y="2.75" width="20.5" height="10.5" rx="2.5"/>` +
      '<text x="11" y="10.9" text-anchor="middle" fill="currentColor" stroke="none" font-family="Arial, sans-serif" font-size="7.4" font-weight="700" letter-spacing="0.3">SGO</text></svg>'
  },
  {
    cle: 'sharepoint',
    libelle: 'ShP',
    titre: (n) => `Rechercher l'affaire ${n} dans SharePoint`,
    url: (n) => `${SHAREPOINT_RECHERCHE_URL}?q=${encodeURIComponent(n)}`,
    // Même cadre que SGO : trois lettres aussi.
    svg: `<svg viewBox="0 0 22 16" width="22" ${SVG_ATTRS}><rect x="0.75" y="2.75" width="20.5" height="10.5" rx="2.5"/>` +
      '<text x="11" y="10.9" text-anchor="middle" fill="currentColor" stroke="none" font-family="Arial, sans-serif" font-size="7.4" font-weight="700" letter-spacing="0.3">ShP</text></svg>'
  },
  {
    cle: 'explorateur',
    libelle: 'C:\\',
    windowsSeulement: true,
    titre: (n) => `Rechercher "${n}" dans l'Explorateur Windows (${EXPLORATEUR_LIBELLE})`,
    url: (n) => `search-ms:displayname=${encodeURIComponent('Affaire ' + n)}` +
      `&crumb=location:${encodeURIComponent(EXPLORATEUR_DOSSIER)}&query=${encodeURIComponent(n)}`,
    // « C:\ » plutôt qu'un dossier : dit à la fois l'outil (l'Explorateur) et où il cherche.
    svg: `<svg viewBox="0 0 20 16" width="20" ${SVG_ATTRS}><rect x="0.75" y="2.75" width="18.5" height="10.5" rx="2.5"/>` +
      '<text x="10" y="10.9" text-anchor="middle" fill="currentColor" stroke="none" font-family="Arial, sans-serif" font-size="7.4" font-weight="700" letter-spacing="0.3">C:\\</text></svg>'
  }
];

// Bande verticale qui contient toutes les icônes, trait de 1,4 compris (voir LIENS_AFFAIRE_DEFS).
const ICONE_RECADRAGE = { y: 2.0, hauteur: 12.5 };

// Boutons de la liste Plans Affaires : libellé en vrai texte (plus lisible qu'un dessin de 7 px),
// hauteur au plus juste pour que les trois tiennent empilés dans une ligne de deux lignes de texte.
const BOUTON_TEXTE = 11;   // px
const BOUTON_HAUTEUR = 13; // px, bordure comprise

// couleur : celle de l'environnement (blanc sur la barre bleue, gris sur la liste) ;
// survol : plus contrasté, sans changer de teinte, pour rester discret.
// taille : hauteur des icônes en px (les SVG sont dessinés sur une hauteur de 16).
// empile : icônes les unes sous les autres, pour tenir dans une colonne étroite.
// classeBouton : classes d'un bouton d'Aviso à reprendre telles quelles (couleurs, bordure,
// survol) ; couleur, couleurSurvol et opacite sont alors sans effet.
function creerLiensAffaire(numero, { couleur, couleurSurvol, espacement, taille = 16, opacite = 0.75, empile = false, classeBouton = null }) {
  const defs = LIENS_AFFAIRE_DEFS.filter(d => LIENS_AFFAIRE[d.cle] && (!d.windowsSeulement || EST_WINDOWS));
  if (!defs.length) return null;

  const groupe = document.createElement('span');
  groupe.className = AVISO_LIENS_CLASS;
  // En boutons empilés, tous prennent la largeur du plus large, comme une colonne de boutons.
  groupe.style.cssText = `display:inline-flex;flex-direction:${empile ? 'column' : 'row'};` +
    `align-items:${classeBouton && empile ? 'stretch' : 'center'};` +
    `gap:${espacement}px;vertical-align:middle;`;
  defs.forEach(d => {
    const a = document.createElement('a');
    a.href = d.url(numero);
    // search-ms: n'ouvre pas d'onglet mais l'Explorateur : target="_blank" laisserait un onglet vide.
    if (!d.url(numero).startsWith('search-ms:')) {
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    }
    a.title = d.titre(numero);
    a.setAttribute('aria-label', d.titre(numero));
    if (classeBouton) {
      a.className = classeBouton;
      // Gabarit resserré : le bouton d'Aviso, avec sa hauteur de ligne de texte, ferait plus du
      // double de la hauteur du libellé.
      a.style.cssText = `display:flex;align-items:center;justify-content:center;box-sizing:border-box;` +
        `height:${BOUTON_HAUTEUR}px;padding:0 2px;margin:0;font-family:Arial,sans-serif;` +
        `font-size:${BOUTON_TEXTE}px;font-weight:700;line-height:1;letter-spacing:0.2px;`;
    } else {
      a.style.cssText = `all:unset;cursor:pointer;display:inline-flex;color:${couleur};opacity:${opacite};transition:opacity .15s;`;
    }
    if (classeBouton && d.libelle) {
      // Sur un bouton, le fond bleu délimite déjà l'icône : SGO et ShP s'écrivent en texte, sans
      // le cadre de leur dessin, utile seulement sur un fond nu.
      a.textContent = d.libelle;
    } else {
      a.innerHTML = d.svg;
      const svg = a.firstElementChild;
      const vb = svg.viewBox.baseVal;
      // Empilées, les marges haute et basse du dessin (le cadre SGO/SP va de 2,75 à 13,25 sur 16,
      // le dossier de 3,25 à 13,75) s'additionneraient d'une icône à l'autre : on recadre au plus
      // près, trait compris.
      if (empile || classeBouton) svg.setAttribute('viewBox', `${vb.x} ${ICONE_RECADRAGE.y} ${vb.width} ${ICONE_RECADRAGE.hauteur}`);
      // Sur un bouton, le dessin prend la hauteur du texte des boutons voisins.
      const hauteur = classeBouton ? BOUTON_TEXTE
        : (empile ? ICONE_RECADRAGE.hauteur : 16) * taille / 16;
      const hauteurVue = (empile || classeBouton) ? ICONE_RECADRAGE.hauteur : 16;
      svg.setAttribute('height', hauteur);
      svg.setAttribute('width', vb.width * hauteur / hauteurVue);
    }
    if (!classeBouton) {
      a.addEventListener('mouseenter', () => { a.style.opacity = '1'; a.style.color = couleurSurvol; });
      a.addEventListener('mouseleave', () => { a.style.opacity = String(opacite); a.style.color = couleur; });
    }
    // Ni la ligne du tableau ni la barre ne doivent réagir au clic (ouverture de l'affaire, menu).
    a.addEventListener('click', (e) => {
      e.stopPropagation();
      compterUsage('lien_' + d.cle);
    });
    groupe.appendChild(a);
  });
  return groupe;
}

// La ligne d'affaire ne doit pas grandir à cause des liens : ils sont posés hors du flux
// (position absolue), à droite de la loupe, et la cellule ne leur réserve que la largeur.
// Empilés si la hauteur de la ligne le permet, sinon côte à côte (ligne d'une seule ligne de
// texte). Recalculé au redimensionnement de la fenêtre, qui change le nombre de lignes du libellé.
function disposerLiensListe(actions, liens) {
  if (!actions.dataset.snippetExpanderPadding) {
    actions.dataset.snippetExpanderPadding = getComputedStyle(actions).paddingRight;
  }
  const paddingDroit = parseFloat(actions.dataset.snippetExpanderPadding) || 0;
  const cs = getComputedStyle(actions);
  actions.style.position = 'relative';
  liens.style.position = 'absolute';
  liens.style.top = cs.paddingTop;
  liens.style.right = paddingDroit + 'px';

  // Hauteur disponible : celle de la ligne telle qu'Aviso la dessine, les liens étant hors du flux.
  const disponible = actions.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  const nb = liens.children.length;
  const empile = nb * BOUTON_HAUTEUR <= disponible;
  liens.style.flexDirection = empile ? 'column' : 'row';
  liens.style.gap = empile ? '0px' : '2px';
  actions.style.paddingRight = (paddingDroit + liens.offsetWidth + 2) + 'px';
}

let liensListeResizeId = null;
window.addEventListener('resize', () => {
  clearTimeout(liensListeResizeId);
  liensListeResizeId = setTimeout(() => {
    document.querySelectorAll('td.std_links > .' + AVISO_LIENS_CLASS)
      .forEach(liens => disposerLiensListe(liens.parentNode, liens));
  }, 200);
});

// Le titre de l'affaire n'est pas sélectionnable à la souris, alors que c'est le texte le plus
// souvent recopié de la page — numéro et intitulé partent dans un courriel, une recherche ou un
// nom de fichier. Deux causes possibles, traitées toutes les deux ici : un `user-select: none`
// hérité de la barre, qu'Aviso dessine comme un menu, et le glisser-déposer d'un lien. Si la
// sélection résiste encore, chercher un handler `selectstart` annulé côté Aviso.
// Le même titre copie aussi le numéro d'affaire au clic (#87).
function preparerTitreAffaire(titre) {
  if (!MODIFS.modifTitreAffaire || titre.dataset.seSelectionnable) return;
  titre.dataset.seSelectionnable = '1';

  // `user-select` s'hérite, mais un descendant peut imposer sa propre valeur : le reste de la
  // barre reste insélectionnable, seul le titre change. `!important` parce que la règle d'Aviso
  // en porte un, qui l'emporterait sinon sur un style en ligne.
  titre.style.setProperty('user-select', 'text', 'important');
  titre.style.setProperty('-webkit-user-select', 'text', 'important');

  // Un lien se glisse au lieu de se sélectionner : sans cela, un cliqué-glissé sur le titre
  // démarre un glisser-déposer du lien et aucune sélection n'a lieu.
  const liens = (titre.matches('a') ? [titre] : []).concat([...titre.querySelectorAll('a')]);
  liens.forEach(a => { a.draggable = false; });

  // Curseur de texte seulement si rien n'est cliquable : sur un lien, il masquerait l'affordance.
  if (!liens.length) titre.style.setProperty('cursor', 'copy');

  // Un clic sur le titre copie le numéro d'affaire (#87). Pas pendant une sélection : un
  // double-clic sur le numéro reste une sélection, et ne doit pas remplacer le presse-papiers
  // par le seul numéro sans que l'utilisateur l'ait demandé.
  titre.addEventListener('click', (e) => {
    if (!MODIFS.modifTitreAffaire) return;
    // Le titre est lui-même un <a> dans Aviso : seul un lien contenu dans le titre laisse le clic
    // passer. Un `closest('a')` seul renverrait le titre et bloquerait la copie.
    const lien = e.target.closest('a');
    if (lien && lien !== titre) return;
    const selection = window.getSelection();
    if (selection && !selection.isCollapsed) return;
    const numero = numeroAffaire(titre.textContent);
    if (!numero) return;
    e.preventDefault();
    navigator.clipboard.writeText(numero).then(
      () => afficherConfirmationCopie(`Numéro d'affaire ${numero} copié`, titre),
      () => afficherConfirmationCopie('Copie impossible', titre)
    );
  });
}

// Message discret posé sous le titre, qui disparaît seul. Un seul à la fois : le suivant
// remplace celui qui reste.
function afficherConfirmationCopie(message, ancre) {
  document.getElementById('snippet-expander-copie')?.remove();
  const toast = document.createElement('div');
  toast.id = 'snippet-expander-copie';
  toast.textContent = message;
  const rect = ancre.getBoundingClientRect();
  Object.assign(toast.style, {
    position: 'fixed',
    top: `${rect.bottom + 6}px`,
    left: `${rect.left}px`,
    zIndex: '2147483647',
    padding: '4px 8px',
    borderRadius: '4px',
    background: 'rgba(0, 0, 0, 0.75)',
    color: '#fff',
    font: '12px system-ui, sans-serif',
    pointerEvents: 'none',
  });
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 1500);
}

// Liste Plans Affaires (#201) : coche le filtre choisi dans les Paramètres à l'arrivée sur la page
// et après « Effacer », par un clic comme à la main (Aviso relance la recherche sur ce clic).
// À l'arrivée une seule fois par page : un filtre choisi ensuite à la main n'est jamais défait.
// « Derniers consultés » est le défaut d'Aviso : rien n'est touché.
let filtrePlansAffairePose = false;
// Le « change » d'un radio.click() est marqué isTrusted par Chrome : ce drapeau seul distingue
// nos clics de ceux de l'utilisateur, pour ne lancer la recherche qu'une fois.
let filtreCocheParDataviso = false;
function cocherFiltrePlansAffaire() {
  if (FILTRE_PLANS_AFFAIRE === FILTRES_PLANS_AFFAIRE[0]) return true;
  const radio = document.getElementById(FILTRE_PLANS_AFFAIRE);
  if (!radio) return false;
  // « Mes favoris » est un bouton radio masqué, piloté par l'icône #btn_favourites : on clique
  // l'icône d'abord, pour qu'Aviso en mette l'état à jour, le bouton radio à défaut.
  if (radio.checked) return true;
  filtreCocheParDataviso = true;
  try {
    document.getElementById(FILTRE_PLANS_AFFAIRE.replace('radio_', 'btn_'))?.click();
    if (!radio.checked) radio.click();
  } finally {
    filtreCocheParDataviso = false;
  }
  lancerFiltrePlansAffaire();
  return true;
}

// Aviso ne relance pas la recherche quand un filtre change : on clique « Filtrer » à sa place.
function lancerFiltrePlansAffaire() {
  document.getElementById('filter_bar_filtrer_form_submit')?.click();
}

const ICONE_ROUE_CRANTEE = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#333"><path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.48.48 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.48.48 0 0 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/></svg>';

// Bouton « Paramètres » à gauche de « Filtrer » : ouvre les Paramètres sur la carte « Modifications des
// pages web ».
function poserBoutonParametresPlans() {
  const filtrer = document.getElementById('filter_bar_filtrer_form_submit');
  const present = document.getElementById('dataviso-parametres-plans');
  if (present && !MODIFS.modifRoueParametres) present.remove();
  if (!filtrer || present || !MODIFS.modifRoueParametres) return;
  const bouton = document.createElement('input');
  bouton.type = 'button'; // jamais « submit » : il est dans le formulaire de filtre
  bouton.id = 'dataviso-parametres-plans';
  // Sans la classe « submit » de « Filtrer » : Aviso remet « Filtrer » dans la valeur de tout
  // .submit après une recherche (« lt » apparu dans la roue). Le style vient du navigateur, comme
  // pour « Filtrer ».
  // Roue crantée pleine (Material « settings »), dessinée en fond : un <input> ne contient pas de
  // SVG, et un <button> n'aurait pas l'apparence de « Filtrer ».
  bouton.value = '\u00a0';
  Object.assign(bouton.style, {
    backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(ICONE_ROUE_CRANTEE)}")`,
    backgroundRepeat: 'no-repeat', backgroundPosition: 'center', backgroundSize: '16px', width: '30px'
  });
  bouton.title = 'Paramètres DatAviso : filtre coché par défaut, réglages dans Aviso';
  bouton.setAttribute('aria-label', 'Paramètres DatAviso');
  bouton.style.marginRight = '4px';
  bouton.addEventListener('click', (e) => {
    if (!e.isTrusted) return;
    compterUsage('parametres_plans_affaires');
    try {
      chrome.runtime.sendMessage({ type: 'OUVRIR_PARAMETRES_AVISO' }, () => void chrome.runtime.lastError);
    } catch { /* extension mise à jour : la page doit être rechargée */ }
  });
  filtrer.before(bouton);
}

function appliquerFiltrePlansAffaire() {
  if (!MODIFS || !document.getElementById('plans_affaires_filter_form')) return;
  poserBoutonParametresPlans();
  const form = document.getElementById('plans_affaires_filter_form');
  if (!form.dataset.datavisoFiltreAuto) {
    form.dataset.datavisoFiltreAuto = '1';
    // Filtre choisi à la main (bouton radio, ou icône « Mes favoris » / « Derniers consultés ») :
    // la recherche part aussitôt. Nos propres clics la lancent déjà (cocherFiltrePlansAffaire).
    form.addEventListener('change', (e) => {
      if (MODIFS.modifRechercheAuto && !filtreCocheParDataviso && e.target.name === 'radioGroupplans_affaire') lancerFiltrePlansAffaire();
    });
    form.addEventListener('click', (e) => {
      if (MODIFS.modifRechercheAuto && e.isTrusted && e.target.closest('.focus_btn')) setTimeout(lancerFiltrePlansAffaire, 0);
    });
  }
  if (!FILTRE_PLANS_AFFAIRE) return;
  const effacer = document.getElementById('clear_filters');
  if (effacer && !effacer.dataset.datavisoFiltre) {
    effacer.dataset.datavisoFiltre = '1';
    // Bouton reset : le formulaire recoche « Derniers consultés » après le clic, d'où le délai.
    effacer.addEventListener('click', () => setTimeout(cocherFiltrePlansAffaire, 0));
  }
  if (filtrePlansAffairePose) return;
  // Si « Filtrer » rechargeait la page au lieu de passer par AJAX, l'arrivée suivante recocherait
  // et relancerait sans fin : une seule fois par 10 s dans l'onglet.
  const dernier = Number(sessionStorage.getItem('datavisoFiltrePlans')) || 0;
  if (Date.now() - dernier < 10000) { filtrePlansAffairePose = true; return; }
  filtrePlansAffairePose = cocherFiltrePlansAffaire();
  if (filtrePlansAffairePose) sessionStorage.setItem('datavisoFiltrePlans', String(Date.now()));
}

// « Nombre par page » des listes d'Aviso (select#per_page, nom « <liste>_per_page ») : Aviso l'oublie
// d'une session à l'autre. Le dernier choix fait à la main est retenu par liste (storage.local,
// clé parPageAviso), puis remis comme à la main (évènement change, qu'Aviso traite en AJAX).
// La liste rechargée remplace le menu : il est repris s'il revient à une autre valeur, au plus
// 3 fois par page, pour qu'un Aviso qui ne la garderait pas ne relance pas la liste sans fin.
let PAR_PAGE_AVISO = {};
const parPageRemis = new Map();
function retenirParPage(e) {
  const select = e.target;
  if (!MODIFS?.modifParPage || !e.isTrusted || !select.matches?.('select[name$="_per_page"]')) return;
  PAR_PAGE_AVISO = { ...PAR_PAGE_AVISO, [select.name]: select.value };
  chrome.storage.local.set({ parPageAviso: PAR_PAGE_AVISO });
}
function appliquerParPage() {
  if (!MODIFS.modifParPage) return;
  document.querySelectorAll('select[name$="_per_page"]').forEach(select => {
    const voulu = PAR_PAGE_AVISO[select.name];
    const fois = parPageRemis.get(select.name) || 0;
    if (!voulu || select.value === voulu || fois >= 3) return;
    if (![...select.options].some(o => o.value === voulu)) return;
    parPageRemis.set(select.name, fois + 1);
    if (!fois) compterUsage('aviso_par_page_remis');
    select.value = voulu;
    select.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

function scanLiensAffaire() {
  // Liste Plans Affaires : une affaire par ligne, numéro dans la colonne "N° plan affaire".
  document.querySelectorAll('td[headers="plans_affaires_n_degrees_plan_affaire_th"]').forEach(td => {
    const tr = td.closest('tr');
    const actions = tr && tr.querySelector('td.std_links');
    if (!actions || actions.querySelector('.' + AVISO_LIENS_CLASS)) return;
    const numero = numeroAffaire(td.textContent);
    if (!numero) return;
    // Mêmes classes que la loupe voisine (btn btn-primary) : blanc sur fond bleu, survol
    // compris, identiques par construction. Empilées sans espace, comme un groupe de boutons.
    const liens = creerLiensAffaire(numero, { espacement: 0, empile: true, classeBouton: 'btn btn-primary' });
    if (!liens) return;
    actions.style.whiteSpace = 'nowrap';
    actions.appendChild(liens);
    disposerLiensListe(actions, liens);
  });

  // Barre bleue : le titre de l'affaire ouverte, vide sur les pages sans affaire (la liste).
  const titre = document.getElementById('cur_plan_aff');
  const bar = document.getElementById('main_bar');
  // Hors du bloc des liens, qui n'opère qu'à partir d'un numéro d'affaire : le titre se
  // sélectionne même quand ce numéro est illisible.
  if (titre) preparerTitreAffaire(titre);
  if (titre && bar) {
    const numero = numeroAffaire(titre.textContent);
    const existant = bar.querySelector('.' + AVISO_LIENS_CLASS);
    // Une autre affaire ouverte sans rechargement complet : les liens suivent le nouveau numéro.
    if (existant && existant.dataset.numero !== numero) existant.remove();
    else if (existant) return;
    if (!numero) return;
    // Plus grandes et plus opaques que sur la liste : elles doivent se voir sur le fond bleu, à
    // côté de textes de menu en 14 px.
    const liens = creerLiensAffaire(numero, { couleur: '#ffffff', couleurSurvol: '#ffffff', espacement: 12, taille: 22, opacite: 0.9 });
    if (!liens) return;
    liens.dataset.numero = numero;
    const metier = document.getElementById('metier_header_selector');
    if (metier) {
      // En-tête actuel d'Aviso : à gauche du sélecteur de métier "BTS". Les menus de cette zone
      // sont rangés en flex "row-reverse" (l'ordre affiché est l'inverse de celui de la page) :
      // le côté d'insertion suit le sens réel d'affichage, pour rester à gauche dans les deux cas.
      liens.style.margin = '0 6px 0 14px';
      liens.style.alignSelf = 'center';
      const inverse = getComputedStyle(metier.parentNode).flexDirection === 'row-reverse';
      metier.insertAdjacentElement(inverse ? 'afterend' : 'beforebegin', liens);
    } else {
      // Repli, pour un en-tête sans sélecteur de métier (pages d'avant son apparition) : juste
      // après le titre de l'affaire, qui flotte à gauche dans la barre.
      liens.style.float = 'left';
      liens.style.height = titre.offsetHeight + 'px';
      liens.style.marginLeft = '-1em';
      titre.insertAdjacentElement('afterend', liens);
    }
  }
}

// ---------- Bouton « Nettoyage des fichiers du CCTP avant import Aviso » (#139) ----------
// Sur les pages de documents d'Aviso, là où l'on importe les fichiers. Le nettoyage lui-même vit
// dans une page de l'extension (nettoyage.html) : le choix d'un dossier n'y est accordé qu'à
// l'extension, jamais au site d'Aviso.
//
// Place relevée sur Aviso (pages enregistrées du 1er décembre 2026) :
// - Révision de documents : barre d'outils fixe (Doc, Rev, … Documents provisoires), sur sa
//   deuxième ligne, après « Copie Docs autre Plan d'affaire » (`add_docs_from_pa`), dans un
//   `div.btn-group` comme ses voisins ; à défaut, après « Documents provisoires ».
// - Documents provisoires : après « Inclure les documents dans @VISO » (`#import_to_aviso_btn_prov`,
//   id répété en haut et en bas de la liste), à défaut après « Ajout multiple ».
// Le bouton prend les classes d'Aviso (`btn btn-primary`) : mêmes couleurs par construction.
// Aviso répète certaines barres dans un bloc masqué : un bouton y reste masqué avec elle.
// Si aucune de ces ancres n'existe (Aviso modifié), un bouton flotte au coin bas droit, dans un
// Shadow DOM fermé ; il disparaît dès qu'une ancre apparaît (barre chargée après le scan).
const PAGES_NETTOYAGE = [
  { chemin: '/revision_documents/', ancres: ['a[href*="/revision_documents/add_docs_from_pa"]', 'button.btn-documents-provisoires'], groupe: true },
  { chemin: '/documents_provisoires', ancres: ['button#import_to_aviso_btn_prov', 'button[data-target="#multi_upload_documents_provisoires"]'], groupe: false }
];
const NETTOYAGE_LIBELLE = 'Prépare les PDF avant import Aviso';
const NETTOYAGE_INFOBULLE = 'Copie les fichiers reçus dans un dossier de travail, noms nettoyés, sans toucher aux originaux';
const NETTOYAGE_CLASS = 'dataviso-nettoyage-cctp';
const NETTOYAGE_HOTE_ID = 'dataviso-nettoyage-cctp';

function pageNettoyage() {
  if (window.top !== window) return null;
  return PAGES_NETTOYAGE.find(p => location.pathname.startsWith(p.chemin)) || null;
}

function ouvrirNettoyage(e) {
  if (!e.isTrusted) return;
  e.preventDefault();
  e.stopPropagation();
  compterUsage('nettoyage_aviso');
  try {
    chrome.runtime.sendMessage({ type: 'OUVRIR_NETTOYAGE' }, () => void chrome.runtime.lastError);
  } catch { /* extension mise à jour : la page doit être rechargée */ }
}

function creerBoutonNettoyage() {
  const bouton = document.createElement('button');
  bouton.type = 'button'; // jamais « submit » : certaines barres d'Aviso sont faites de formulaires
  bouton.className = 'btn btn-primary ' + NETTOYAGE_CLASS;
  bouton.title = NETTOYAGE_INFOBULLE;
  const icone = document.createElement('img');
  icone.src = chrome.runtime.getURL('icons/icon16.png');
  icone.alt = '';
  icone.style.cssText = 'width:16px;height:16px;vertical-align:-3px;margin-right:6px;border-radius:3px;background:#ffffff;';
  bouton.append(icone, NETTOYAGE_LIBELLE);
  bouton.addEventListener('click', ouvrirNettoyage);
  return bouton;
}

function scanBoutonNettoyage() {
  const page = pageNettoyage();
  if (!page || !document.body) return;
  if (!MODIFS.modifNettoyage) {
    document.querySelectorAll(`.${NETTOYAGE_CLASS}, #${NETTOYAGE_HOTE_ID}`).forEach(el => el.remove());
    return;
  }
  let ancres = [];
  for (const selecteur of page.ancres) {
    ancres = [...document.querySelectorAll(selecteur)];
    if (ancres.length) break;
  }
  const flottant = document.getElementById(NETTOYAGE_HOTE_ID);
  if (ancres.length) {
    if (flottant) flottant.remove();
    for (const ancre of ancres) {
      // Les liens de la barre de révision vivent chacun dans un div.btn-group : le bouton aussi.
      const voisin = page.groupe ? (ancre.closest('.btn-group') || ancre) : ancre;
      const suivant = voisin.nextElementSibling;
      if (suivant && (suivant.classList.contains(NETTOYAGE_CLASS) || suivant.querySelector(':scope > .' + NETTOYAGE_CLASS))) continue;
      const bouton = creerBoutonNettoyage();
      if (page.groupe && voisin !== ancre) {
        const groupe = document.createElement('div');
        groupe.className = 'btn-group no-print';
        bouton.style.marginLeft = '1vw';
        groupe.appendChild(bouton);
        voisin.after(groupe);
      } else {
        bouton.style.marginLeft = '4px';
        voisin.after(bouton);
      }
    }
    return;
  }
  if (flottant) return;
  const hote = document.createElement('div');
  hote.id = NETTOYAGE_HOTE_ID;
  hote.style.cssText = 'all:initial;position:fixed;right:16px;bottom:16px;z-index:2147483000;';
  const ombre = hote.attachShadow({ mode: 'closed' });
  ombre.innerHTML = `<style>
    button { display:inline-flex; align-items:center; gap:8px; padding:9px 14px; border:none; border-radius:999px;
      background:#2d51b2; color:#ffffff; font:600 13px -apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif;
      box-shadow:0 2px 8px rgba(15,25,55,0.25); cursor:pointer; }
    button:hover { background:#1f3d8f; }
    button:focus-visible { outline:2px solid #1f3d8f; outline-offset:2px; }
    img { width:16px; height:16px; display:block; border-radius:3px; background:#ffffff; }
  </style><button type="button"><img alt="" /> ${NETTOYAGE_LIBELLE}</button>`;
  ombre.querySelector('button').title = NETTOYAGE_INFOBULLE;
  ombre.querySelector('img').src = chrome.runtime.getURL('icons/icon16.png');
  ombre.querySelector('button').addEventListener('click', ouvrirNettoyage);
  document.body.appendChild(hote);
}

// ---------- Bouton « Supprimer tous les documents » des documents provisoires (#183) ----------
// Aviso ne supprime qu'un document à la fois (bouton rouge de chaque ligne, confirmation à chaque
// fois). Relevé sur la page enregistrée du 8 décembre 2026 : chaque ligne porte
// `a[data-action="destroy"][data-method="delete"]` vers `/documents_provisoires/destroy/<id>`,
// lien rails-ujs qui envoie un POST `_method=delete` avec le jeton `meta[name="csrf-token"]`.
// Le bouton refait exactement cette requête, ligne après ligne, après une seule confirmation, et
// seulement pour les liens affichés dans le tableau (une autre page de la liste n'est pas touchée).
// Aucune annulation possible (invariant 5) : d'où la confirmation qui donne le nombre, l'arrêt à
// la première erreur et le rechargement, qui montre à l'utilisateur ce qui reste.
const SUPPRESSION_PROVISOIRES_CLASS = 'dataviso-suppression-provisoires';

function liensSuppressionProvisoires() {
  return [...document.querySelectorAll('#documents_provisoires_table a[data-action="destroy"][data-method="delete"]')]
    .filter(a => a.origin === location.origin && a.pathname.startsWith('/documents_provisoires/destroy/'));
}

async function supprimerDocumentsProvisoires(e) {
  if (!e.isTrusted) return;
  e.preventDefault();
  e.stopPropagation();
  const liens = liensSuppressionProvisoires();
  const jeton = document.querySelector('meta[name="csrf-token"]')?.content;
  if (!liens.length || !jeton) return;
  const n = liens.length;
  if (!confirm(`Supprimer définitivement ${n === 1 ? 'le document provisoire affiché' : `les ${n} documents provisoires affichés`} ?\n\nAviso ne permet pas de les récupérer.`)) return;
  compterUsage('provisoires_tout_supprimer');
  document.querySelectorAll('.' + SUPPRESSION_PROVISOIRES_CLASS).forEach(b => { b.disabled = true; });
  let faits = 0;
  for (const lien of liens) {
    document.querySelectorAll('.' + SUPPRESSION_PROVISOIRES_CLASS).forEach(b => { b.textContent = `Suppression ${faits + 1} / ${n}…`; });
    try {
      const reponse = await fetch(lien.href, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'X-CSRF-Token': jeton },
        body: new URLSearchParams({ _method: 'delete', authenticity_token: jeton })
      });
      if (!reponse.ok) throw new Error('HTTP ' + reponse.status);
      faits++;
    } catch (err) {
      alert(`Suppression interrompue : ${faits} sur ${n} supprimé(s) (${err.message}). La liste va être rechargée.`);
      break;
    }
  }
  location.reload();
}

function scanBoutonSuppressionProvisoires() {
  if (window.top !== window || !location.pathname.startsWith('/documents_provisoires')) return;
  const avecDocuments = MODIFS.modifSuppression && liensSuppressionProvisoires().length > 0;
  document.querySelectorAll('button#import_to_aviso_btn_prov').forEach(ancre => {
    const barre = ancre.parentElement;
    const present = barre.querySelector(':scope > .' + SUPPRESSION_PROVISOIRES_CLASS);
    if (!avecDocuments) { if (present && !present.disabled) present.remove(); return; }
    if (present) return;
    const bouton = document.createElement('button');
    bouton.type = 'button';
    bouton.className = 'btn btn-danger ' + SUPPRESSION_PROVISOIRES_CLASS;
    bouton.style.marginLeft = '4px';
    bouton.textContent = 'Supprimer tous les documents';
    bouton.title = 'Supprime en une fois tous les documents provisoires affichés, après confirmation';
    bouton.addEventListener('click', supprimerDocumentsProvisoires);
    barre.appendChild(bouton); // après « Inclure… » et « Prépare les PDF… »
  });
}

// Champ « Etendue mission » de la fiche Plan d'affaire (/plans_affaires/edit/…) : Aviso fige son
// bloc à 22em (`.plan_affaire_container_1 .input-group`), soit ~300 px pour un texte de plusieurs
// lignes, illisible. Sa largeur est triplée : il déborde dans la moitié droite du panneau, vide
// sur cette fiche, sans rien déplacer. La largeur d'origine est lue une fois dans le style calculé
// et retenue dans l'attribut, pour ne jamais tripler deux fois.
// Plafond : le bord droit de la fenêtre, pour ne pas créer de défilement horizontal. Il ne se
// mesure que champ visible : la fiche est un onglet, que l'on ouvre sans que le DOM change
// (invisible au MutationObserver). Un IntersectionObserver reprend donc la mesure à l'affichage,
// et le redimensionnement de la fenêtre aussi.
// Le même champ revient dans l'onglet « Renseignements Généraux » d'un acte d'informations émis
// (/acte_dinformations_emis/edit/…, #154), nommé `acte_dinformations_emi[…][plans_affaire][…]
// [etendue_mission]` et figé à 350 px : d'où un sélecteur sur la fin du nom seulement.
// Partout dans Aviso, modifiable ou non : le bloc est aussi trouvé par son libellé « Etendue
// mission: » (élément qui le suit), seule forme commune à un champ en lecture seule, qu'Aviso peut
// afficher sans textarea. Ancré sur le texte entier, pour ne pas prendre l'alerte « … compléter
// le champ Etendue de la mission … » de l'acte.
const ETENDUE_MISSION_SELECTEUR = 'textarea[name$="[etendue_mission]"], input[name$="[etendue_mission]"]';
const ETENDUE_MISSION_LIBELLE = /^\s*etendue\s+(de\s+la\s+)?mission\s*:?\s*$/i;
const ETENDUE_MISSION_ATTR = 'data-dataviso-largeur-origine';
const ETENDUE_MISSION_FACTEUR = 3;
const champsEtendueSuivis = new WeakSet();
let etendueObservateur = null;

function blocsEtendueMission() {
  const blocs = new Set();
  document.querySelectorAll(ETENDUE_MISSION_SELECTEUR).forEach(champ => {
    blocs.add(champ.parentElement && champ.parentElement.classList.contains('input-group') ? champ.parentElement : champ);
  });
  document.querySelectorAll('label').forEach(libelle => {
    const suivant = libelle.nextElementSibling;
    if (suivant && ETENDUE_MISSION_LIBELLE.test(libelle.textContent)) blocs.add(suivant);
  });
  return blocs;
}

function ajusterEtendueMission(bloc) {
  if (!MODIFS.modifEtendueMission) return;
  // Le texte : le champ de saisie, ou en lecture seule le `.form-control` d'Aviso, sinon le bloc.
  const champ = bloc.matches('textarea, input') ? bloc : (bloc.querySelector('textarea, .form-control') || bloc);
  let origine = parseFloat(bloc.getAttribute(ETENDUE_MISSION_ATTR));
  if (!origine) {
    origine = parseFloat(getComputedStyle(bloc).width);
    if (!origine) return;
    bloc.setAttribute(ETENDUE_MISSION_ATTR, String(origine));
  }
  const ligne = bloc.closest('.form-group');
  const libelle = ligne && ligne.querySelector(':scope > label');
  const repere = (libelle || bloc).getBoundingClientRect();
  if (!repere.width) return; // onglet masqué : mesure à l'affichage
  const depart = libelle ? repere.right : repere.left;
  const disponible = document.documentElement.clientWidth - depart - 24;
  const largeur = Math.max(origine, Math.min(Math.round(origine * ETENDUE_MISSION_FACTEUR), Math.floor(disponible)));
  bloc.style.width = `${largeur}px`;
  // La ligne (`.form-group`) reçoit une marge négative de ce qui dépasse : elle s'étend d'autant
  // vers la droite et le bloc reste à côté du libellé flottant. Sans elle, trop large pour la
  // colonne, il passe sous le libellé (une marge sur le bloc lui-même n'y suffit pas). Le bord
  // d'origine de la ligne se déduit de sa marge actuelle, pour que la mesure ne s'emballe pas.
  if (ligne) {
    const bordLigne = ligne.getBoundingClientRect().right + (parseFloat(ligne.style.marginRight) || 0);
    const depassement = Math.ceil(depart + largeur - bordLigne);
    ligne.style.marginRight = depassement > 0 ? `${-depassement}px` : '';
  }
  // Hauteur (#154) : un texte déjà saisi se lit en entier, sans barre de défilement. Mesurée
  // après l'élargissement, qui réduit le nombre de lignes. Jamais rapetissé (la hauteur d'Aviso
  // ou celle que l'utilisateur a tirée à la poignée reste un plancher) et sans plafond, à la
  // différence d'ajusterHauteurAviso : c'est l'intégralité du texte qui est demandée.
  if (champ.scrollHeight > champ.clientHeight) {
    const style = getComputedStyle(champ);
    const bordureEtPadding = style.boxSizing === 'border-box'
      ? champ.offsetHeight - champ.clientHeight
      : -(parseFloat(style.paddingTop) + parseFloat(style.paddingBottom));
    champ.style.height = `${Math.ceil(champ.scrollHeight + bordureEtPadding)}px`;
  }
}

function elargirEtendueMission() {
  blocsEtendueMission().forEach(bloc => {
    if (!champsEtendueSuivis.has(bloc)) {
      champsEtendueSuivis.add(bloc);
      if (!etendueObservateur) {
        etendueObservateur = new IntersectionObserver(entrees => entrees.forEach(entree => {
          if (entree.isIntersecting) ajusterEtendueMission(entree.target);
        }));
        window.addEventListener('resize', () => blocsEtendueMission().forEach(ajusterEtendueMission));
      }
      etendueObservateur.observe(bloc);
    }
    ajusterEtendueMission(bloc);
  });
}

// Fenêtre « Reformulation de la remarque » (acte d'informations émis) : Aviso l'ouvre sur la moitié
// de l'écran, avec une saisie figée à 350 × 100 px, pour des textes souvent longs. Elle prend
// l'espace libre à droite du menu fixe d'Aviso (qui passe par-dessus, z-index 1000) et sous sa
// barre, plafonnée en largeur pour garder des lignes lisibles ; la saisie remplit le reste.
// Une fois par ouverture (iframe neuve) et au redimensionnement : la fenêtre reste déplaçable.
const REFORMULATION_SELECTEUR = 'iframe[id$="_reformulation_ifr"]';
const REFORMULATION_MARGE = 16;
const REFORMULATION_LARGEUR_MAX = 1400;
const reformulationsAjustees = new WeakSet();

function ajusterReformulation(iframe) {
  if (!MODIFS?.modifReformulation) return false;
  const boite = iframe.closest('.ui-dialog');
  if (!boite || !boite.offsetWidth) return false;
  const menu = document.getElementById('main-menu');
  const barre = document.getElementById('main_bar');
  const gauche = (menu ? menu.getBoundingClientRect().right : 0) + REFORMULATION_MARGE;
  const haut = (barre ? barre.getBoundingClientRect().bottom : 0) + REFORMULATION_MARGE;
  const disponible = document.documentElement.clientWidth - gauche - REFORMULATION_MARGE;
  const largeur = Math.min(REFORMULATION_LARGEUR_MAX, disponible);
  Object.assign(boite.style, {
    width: `${largeur}px`,
    left: `${window.scrollX + gauche + (disponible - largeur) / 2}px`,
    top: `${window.scrollY + haut}px`,
    marginTop: '0px',
    zIndex: '111' // au-dessus du bouton fixe « Enregistrer » de la page (110), qui masquait la croix
  });
  const contenu = boite.querySelector('.ui-dialog-content');
  if (contenu) contenu.style.maxHeight = 'none'; // jQuery UI la plafonne, d'où un défilement
  // Texte original et reformulation : le bloc `.input-group` (350 px par Aviso) prend la ligne.
  boite.querySelectorAll('.form-group').forEach(ligne => {
    const bloc = ligne.querySelector(':scope > .input-group');
    const libelle = ligne.querySelector(':scope > label');
    if (bloc) bloc.style.width = `${ligne.clientWidth - (libelle ? libelle.offsetWidth : 0) - 4}px`;
  });
  // La saisie prend la hauteur qui reste, boutons compris, pour que tout tienne dans l'écran.
  const reste = boite.offsetHeight - iframe.offsetHeight;
  iframe.style.height = `${Math.max(150, window.innerHeight - haut - REFORMULATION_MARGE - reste)}px`;
  return true;
}

function agrandirReformulation() {
  document.querySelectorAll(REFORMULATION_SELECTEUR).forEach(iframe => {
    if (!reformulationsAjustees.has(iframe) && ajusterReformulation(iframe)) reformulationsAjustees.add(iframe);
  });
}

window.addEventListener('resize', () => document.querySelectorAll(REFORMULATION_SELECTEUR).forEach(ajusterReformulation));

// Icônes de la cellule « Dispositions réalisées » dont la modification est désactivée.
function retirerIconesDesactivees() {
  const classes = Object.entries({
    modifIconesPerso: [AVISO_ADD_CLASS, AVISO_LOCAL_CLASS, AVISO_EDIT_CLASS],
    modifIconesCommun: [AVISO_ICON_CLASS, AVISO_EDIT_COMMUN_CLASS, AVISO_ADD_COMMUN_CLASS],
    modifIconesDataviso: [AVISO_IMPORT_CLASS],
    modifCorbeille: [`${AVISO_CLEAR_CLASS}:not([${AVISO_ANNULATION_ATTR}])`]
  }).flatMap(([modif, liste]) => MODIFS[modif] ? [] : liste);
  if (classes.length) document.querySelectorAll(classes.map(c => '.' + c).join(', ')).forEach(el => el.remove());
}

function scanAvisoTable() {
  if (!MODIFS) return; // réglages pas encore lus : reglagesModifies relancera le scan
  lierEditeursRiches();
  retirerIconesDesactivees();
  scanBoutonNettoyage();
  scanBoutonSuppressionProvisoires();
  scanSelecteursAvis();
  const articlesHand = articlesHandParLigne();
  const articlesHab = articlesHabParLigne();
  document.querySelectorAll('td.referentiel.content').forEach(refCell => {
    const tr = refCell.closest('tr');
    const dispoCell = tr && tr.querySelector('td.dispositions');
    if (!dispoCell || !dispoCell.querySelector('textarea.verification')) return;

    const container = dispoCell.querySelector('.dispositions.verif');
    if (!container) return;

    // Sur toutes les lignes, y compris celles dont le Référentiel n'a pas de code.
    if (MODIFS.modifCorbeille) insertAvisoClearButton(container, dispoCell);

    const refCode = extractRefCode(refCell.textContent);
    if (!refCode) return;

    if (MODIFS.modifIconesPerso) {
      const local = LOCAUX_PAR_CODE.get(refCode);
      if (local) {
        insertAvisoLocalIcon(container, dispoCell, local);
        insertAvisoEditIcon(container, local);
      } else {
        insertAvisoAddIcon(container, dispoCell, refCode);
      }
    }

    if (MODIFS.modifIconesCommun) {
      const match = SNIPPETS_PAR_CODE.get(refCode);
      if (match) insertAvisoIcon(container, dispoCell, match);
      if (match && MODE_ADMIN) insertAvisoEditCommunIcon(container, match);
      if (!match && MODE_ADMIN) insertAvisoAddCommunIcon(container, dispoCell, refCode);
    }

    liensReglementairesLigne(refCell.textContent, refCode, articlesHab.get(tr))
      .forEach(lien => insertAvisoLawLink(container, lien));
    // Trame HAND : l'arrêté de la partie de la ligne, sur Légifrance seulement.
    const lienHand = lienLegifranceHand(articlesHand.get(tr));
    if (lienHand) insertAvisoLawLink(container, lienHand);

    const article = ARTICLES_PAR_CODE.get(refCode);
    if (article && MODIFS.modifIconesDataviso) insertAvisoImportIcon(container, dispoCell, article);
  });

  scanLiensAffaire();
  appliquerFiltrePlansAffaire();
  appliquerParPage();
  elargirEtendueMission();
  agrandirReformulation();
  scanRelecture();
  scanFiltreAvis();
}

let avisoScanTimeoutId = null;
function scheduleAvisoScan() {
  if (avisoScanTimeoutId) clearTimeout(avisoScanTimeoutId);
  avisoScanTimeoutId = setTimeout(scanAvisoTable, 150);
}

// L'intégration est toujours active sur Aviso (le réglage "Intégration Aviso" a été retiré en
// v2.18.0).
// Les lignes se chargent/déplient dynamiquement (boutons d'expansion, AJAX) : on réagit à
// toute modification du DOM plutôt qu'à un seul passage au chargement de la page.
new MutationObserver(scheduleAvisoScan).observe(document.body, { childList: true, subtree: true });
// Un avis choisi ou une disposition saisie ne mutent pas le DOM : le compteur de relecture suit le 'change'.
document.addEventListener('change', scheduleAvisoScan, true);
document.addEventListener('change', retenirParPage, true);
chrome.storage.local.get(['parPageAviso'], (r) => { PAR_PAGE_AVISO = r.parPageAviso || {}; scheduleAvisoScan(); });
// La place des liens de la cellule Remarques dépend de la largeur de la fenêtre.
window.addEventListener('resize', scheduleAvisoScan);
scheduleAvisoScan();
