// content.js — sur toutes les pages : détecte et remplace les snippets au clavier, ouvre la fenêtre
// d'édition d'un snippet et affiche les champs désignés par le garant. Tout ce qui ne concerne
// qu'Aviso vit dans aviso.js, chargé après ce fichier sur ce site seulement (manifest.json).

// Deux sources coexistent : le Clausier Commun (snippets du Google Sheets, en lecture seule) et
// le Clausier Personnel (snippets locaux, propres à ce navigateur). ACTIVE_SNIPPETS est la
// fusion utilisée par l'expansion au clavier, où le snippet local l'emporte à déclencheur égal.
let SNIPPETS = [];
let LOCAL_SNIPPETS = [];
let ACTIVE_SNIPPETS = [];
let MAX_TRIGGER_LEN = 1;
let EXPANSION_DELAY_MS = EXPANSION_DELAI_DEFAUT_MS;
// Code de Référentiel -> snippet (premier trouvé), pour le scan d'Aviso : chercher dans la liste à
// chaque ligne coûtait lignes × snippets à chaque modification de la page (~200 ms pour 600
// lignes et 1 500 snippets). Reconstruits quand une source change.
let SNIPPETS_PAR_CODE = new Map();
let LOCAUX_PAR_CODE = new Map();
let pendingTimeoutId = null;
// Modifications des pages activées dans les Paramètres (regles.js). null tant que les réglages ne
// sont pas lus : rien n'est modifié d'ici là, sinon une modification désactivée apparaîtrait.
let MODIFS = null;

// Remplacé par aviso.js sur Aviso : prévenu quand une source des icônes change ('snippets',
// 'localSnippets' ou 'admin'). Sans effet sur tout autre site.
let surMajSource = () => {};
const AVISO_HOSTNAME = 'aviso2.bureauveritas.com';

function isAvisoSite() {
  return location.hostname === AVISO_HOSTNAME;
}

// Le snippet local masque, pour l'expansion au clavier, le snippet du Google Sheets de même
// déclencheur. Sans ce filtre, findMatch départagerait deux déclencheurs identiques à la
// longueur, donc arbitrairement.
function rebuildActiveSnippets() {
  ACTIVE_SNIPPETS = snippetsActifs(LOCAL_SNIPPETS, SNIPPETS);
  MAX_TRIGGER_LEN = ACTIVE_SNIPPETS.reduce((m, s) => Math.max(m, s.trigger.length), 1);
  SNIPPETS_PAR_CODE = indexParCode(SNIPPETS, s => triggerToRefCode(s.trigger));
  LOCAUX_PAR_CODE = indexParCode(LOCAL_SNIPPETS, s => triggerToRefCode(s.trigger));
}

// Le premier élément de chaque code l'emporte, comme le find() d'avant.
function indexParCode(liste, code) {
  const index = new Map();
  liste.forEach(x => { const c = code(x); if (!index.has(c)) index.set(c, x); });
  return index;
}

function loadSnippets() {
  chrome.storage.local.get(['snippets', 'localSnippets'], (res) => {
    SNIPPETS = res.snippets || [];
    LOCAL_SNIPPETS = res.localSnippets || [];
    rebuildActiveSnippets();
    surMajSource('snippets');
    surMajSource('localSnippets');
    // Les icônes des champs retenus n'affichent que des snippets personnels existants : le premier
    // scan a pu passer avant cette lecture.
    scheduleScanChamps();
  });
}
function loadSettings() {
  chrome.storage.sync.get(['syncSettings'], (res) => appliquerReglagesPage(res && res.syncSettings));
}
function appliquerReglagesPage(s) {
  EXPANSION_DELAY_MS = delaiExpansion(s);
  MODIFS = modificationsActives(s);
  if (document.body) majSuiviChamps();
}
loadSnippets();
loadSettings();

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.snippets) {
    SNIPPETS = changes.snippets.newValue || [];
    rebuildActiveSnippets();
    surMajSource('snippets');
  }
  if (area === 'local' && changes.localSnippets) {
    LOCAL_SNIPPETS = changes.localSnippets.newValue || [];
    rebuildActiveSnippets();
    surMajSource('localSnippets');
  }
  if (area === 'sync' && changes.syncSettings) {
    appliquerReglagesPage(changes.syncSettings.newValue);
  }
});

// Statistiques d'utilisation : signale au service worker qu'une fonction a servi. Seule la nature
// de l'usage part (voir STATS_CLES dans background.js), jamais le texte, la page ni le snippet.
// Après une mise à jour de l'extension, l'ancien script de contenu n'a plus de service worker à
// qui parler : l'appel échoue, on l'ignore.
function compterUsage(cle) {
  try {
    chrome.runtime.sendMessage({ type: 'STAT', cle }, () => void chrome.runtime.lastError);
  } catch { /* contexte de l'extension invalidé */ }
}

function compterExpansion(match) {
  compterUsage(LOCAL_SNIPPETS.includes(match) ? 'clavier_perso' : 'clavier_commun');
  if (!isAvisoSite()) compterUsage('clavier_hors_aviso');
}

// resolveContent, positionCurseur, snippetsActifs, trouverSnippet : regles.js.
function findMatch(before) {
  return trouverSnippet(ACTIVE_SNIPPETS, before);
}

function setNativeValue(element, value) {
  const proto = Object.getPrototypeOf(element);
  const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
  if (descriptor && descriptor.set) descriptor.set.call(element, value);
  else element.value = value;
}

// ---------- INPUT / TEXTAREA ----------

function doExpandInInput(el, match) {
  const start = el.selectionStart;
  if (start == null) return;
  const value = el.value;
  const before = value.substring(Math.max(0, start - MAX_TRIGGER_LEN), start);
  if (!before.endsWith(match.trigger)) return; // le contexte a changé entre-temps, on annule

  const curseur = positionCurseur(match.content);
  const replacement = resolveContent(match.content); // \n est préservé nativement dans <textarea>
  const triggerStart = start - match.trigger.length;
  const newValue = value.substring(0, triggerStart) + replacement + value.substring(start);

  setNativeValue(el, newValue);

  const newPos = triggerStart + (curseur >= 0 ? curseur : replacement.length);
  el.setSelectionRange(newPos, newPos);
  el.dispatchEvent(new Event('input', { bubbles: true }));
  compterExpansion(match);
}

function tryExpandInInput(el) {
  const start = el.selectionStart;
  if (start == null || start === 0) return;
  const value = el.value;
  const windowStart = Math.max(0, start - MAX_TRIGGER_LEN);
  const before = value.substring(windowStart, start);
  const match = findMatch(before);
  if (!match) return;
  scheduleExpansion(() => doExpandInInput(el, match));
}

// ---------- CONTENTEDITABLE (respecte les sauts de ligne avec <br>) ----------

// doc : le document du champ. Celui de la page, ou celui de l'iframe d'un éditeur riche
// (TinyMCE sur Aviso), dans laquelle ce script ne tourne pas (voir lierEditeursRiches, aviso.js).
function doExpandInContentEditable(match, doc = document) {
  const sel = doc.getSelection();
  if (!sel || !sel.rangeCount) return;
  const range = sel.getRangeAt(0);
  const node = range.startContainer;
  if (node.nodeType !== Node.TEXT_NODE) return;

  const offset = range.startOffset;
  const text = node.textContent;
  const windowStart = Math.max(0, offset - MAX_TRIGGER_LEN);
  const before = text.substring(windowStart, offset);
  if (!before.endsWith(match.trigger)) return; // contexte changé, on annule

  // Position dans le texte résolu : un {date} placé avant {cursor} change sa longueur, et la
  // compter dans le texte brut posait le curseur au milieu de la date.
  const cursorMarker = positionCurseur(match.content);
  const replacement = resolveContent(match.content);
  const triggerStart = offset - match.trigger.length;

  const afterText = text.substring(offset);
  const beforeText = text.substring(0, triggerStart);

  const frag = doc.createDocumentFragment();
  const lines = replacement.split('\n');
  let cursorNode = null, cursorOffsetInNode = 0;
  let consumed = 0;
  lines.forEach((line, idx) => {
    const textNode = doc.createTextNode(line);
    frag.appendChild(textNode);
    if (cursorMarker >= 0 && cursorNode === null) {
      const lineEndInResolved = consumed + line.length;
      if (cursorMarker <= lineEndInResolved + idx) {
        cursorNode = textNode;
        cursorOffsetInNode = Math.max(0, Math.min(line.length, cursorMarker - consumed - idx));
      }
    }
    consumed += line.length;
    if (idx < lines.length - 1) {
      frag.appendChild(doc.createElement('br'));
    }
  });

  node.textContent = beforeText;
  const afterNode = doc.createTextNode(afterText);
  const parent = node.parentNode;
  const nextSibling = node.nextSibling;
  parent.insertBefore(frag, nextSibling);
  parent.insertBefore(afterNode, nextSibling);

  const newRange = doc.createRange();
  if (cursorNode) {
    newRange.setStart(cursorNode, cursorOffsetInNode);
  } else {
    newRange.setStartBefore(afterNode);
  }
  newRange.collapse(true);
  sel.removeAllRanges();
  sel.addRange(newRange);
  // Prévient l'éditeur (TinyMCE, etc.) que le contenu a changé, comme pour un champ texte.
  const racine = parent.nodeType === Node.ELEMENT_NODE ? parent.closest('[contenteditable]') || parent : null;
  if (racine) racine.dispatchEvent(new Event('input', { bubbles: true }));
  compterExpansion(match);
}

function tryExpandInContentEditable(doc = document) {
  const sel = doc.getSelection();
  if (!sel || !sel.rangeCount) return;
  const range = sel.getRangeAt(0);
  const node = range.startContainer;
  if (node.nodeType !== Node.TEXT_NODE) return;

  const offset = range.startOffset;
  const text = node.textContent;
  const windowStart = Math.max(0, offset - MAX_TRIGGER_LEN);
  const before = text.substring(windowStart, offset);
  const match = findMatch(before);
  if (!match) return;
  scheduleExpansion(() => doExpandInContentEditable(match, doc));
}

// ---------- Temporisation ----------
// Attend que l'utilisateur arrête de taper pendant EXPANSION_DELAY_MS avant de déclencher
// l'expansion. Si la frappe continue et invalide le match entre-temps, l'expansion est
// automatiquement annulée (doExpand* revérifie le contexte juste avant d'agir).

function scheduleExpansion(fn) {
  if (pendingTimeoutId) clearTimeout(pendingTimeoutId);
  if (EXPANSION_DELAY_MS <= 0) {
    fn();
    return;
  }
  pendingTimeoutId = setTimeout(() => {
    pendingTimeoutId = null;
    fn();
  }, EXPANSION_DELAY_MS);
}

// ---------- Saisie réelle seulement (#124) ----------
// Ce script tourne sur toutes les pages : une page qui ferait écrire un déclencheur dans un
// champ caché, puis relirait ce champ après l'expansion, obtiendrait le texte du snippet, y
// compris la version personnelle d'un déclencheur commun. On ne développe donc qu'une saisie de
// l'utilisateur :
// - e.isTrusted écarte un `new Event('input')` émis par la page ;
// - mais document.execCommand('insertText') produit un évènement `input` *de confiance*, sans
//   aucune touche (vérifié dans Chromium). On exige donc aussi une touche réelle (keydown de
//   confiance), sur le même élément, juste avant. Une page ne peut pas simuler de keydown de
//   confiance. Le délai couvre la composition (IME, touches mortes), où l'input suit la touche.
// Effet assumé : un déclencheur collé à la souris ou dicté ne se développe plus. Coller au
// clavier (Ctrl/Cmd+V) reste une touche, comme avant. Les insertions de l'extension elle-même
// (dispatchEvent, execCommand d'ajouterAuChamp) ne relancent plus d'expansion.
const FRAPPE_VALIDITE_MS = 1000;
const dernieresFrappes = new WeakMap(); // document -> { cible, instant }

function noterFrappe(e, doc) {
  if (!e.isTrusted) return;
  dernieresFrappes.set(doc, { cible: e.target, instant: performance.now() });
}

function saisieAuClavier(e, doc) {
  if (!e.isTrusted) return false;
  const frappe = dernieresFrappes.get(doc);
  return !!frappe && frappe.cible === e.target && performance.now() - frappe.instant < FRAPPE_VALIDITE_MS;
}

function surSaisie(e, doc) {
  if (!MODIFS?.modifExpansion || !ACTIVE_SNIPPETS.length) return;
  if (!saisieAuClavier(e, doc)) return;
  const el = e.target;

  if (el && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && /^(text|search|email|url)$/i.test(el.type)))) {
    tryExpandInInput(el);
  } else if (el && el.isContentEditable) {
    tryExpandInContentEditable(doc);
  }
}

document.addEventListener('keydown', (e) => noterFrappe(e, document), true);
document.addEventListener('input', (e) => surSaisie(e, document), true);

// Longueur maximale de l'infobulle de prévisualisation. Les infobulles natives ne défilent pas :
// au-delà, le texte déborderait de l'écran et deviendrait illisible. Le contenu inséré, lui,
// n'est jamais tronqué. Partagée par les icônes snippet et DatAviso.
const AVISO_TOOLTIP_MAX = 700;

function tronquerPourInfobulle(texte) {
  return texte.length > AVISO_TOOLTIP_MAX
    ? texte.slice(0, AVISO_TOOLTIP_MAX).trimEnd() + '…'
    : texte;
}

// ---------- Clausier Personnel : écriture ----------
// Les snippets locaux vivent dans chrome.storage.local (clé localSnippets), accessible
// directement depuis le script de contenu. Lecture puis réécriture de la liste entière : les
// modifications concurrentes (deux onglets Aviso) sont assez improbables pour ne pas justifier
// de verrou, et chrome.storage.onChanged resynchronise ensuite tous les onglets.

async function enregistrerSnippetLocal(trigger, content) {
  const { localSnippets } = await chrome.storage.local.get(['localSnippets']);
  const liste = (localSnippets || []).slice();
  const i = liste.findIndex(s => s.trigger === trigger);
  if (i >= 0) liste[i] = { ...liste[i], content };
  else liste.push({ trigger, content });
  await chrome.storage.local.set({ localSnippets: liste });
}

async function supprimerSnippetLocal(trigger) {
  const { localSnippets } = await chrome.storage.local.get(['localSnippets']);
  const liste = (localSnippets || []).filter(s => s.trigger !== trigger);
  await chrome.storage.local.set({ localSnippets: liste });
}

// ---------- Fenêtre d'édition d'un snippet ----------
// Superposée à la page, sans la quitter. Montée dans un Shadow DOM : les styles d'Aviso ne
// l'atteignent pas, et les siens ne débordent pas sur le rapport.

const AVISO_EDITOR_ID = 'snippet-expander-editeur-local';

// :host remet à zéro ce que la page transmet par héritage (color-scheme sombre, qui noircissait
// le fond des champs sous un texte foncé, tailles et interlignes du site).
const AVISO_EDITOR_CSS = `
  :host { all: initial; }
  .fond { position: fixed; inset: 0; z-index: 2147483647; background: rgba(15, 20, 35, 0.45);
    display: flex; align-items: center; justify-content: center;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Helvetica Neue", Arial, sans-serif; }
  .fenetre { background: #ffffff; color: #16213d; width: min(680px, 92vw); max-height: 90vh;
    display: flex; flex-direction: column; gap: 10px; padding: 18px 20px; border-radius: 12px;
    border-top: 5px solid #f2b705; box-shadow: 0 10px 40px rgba(0, 0, 0, 0.3); box-sizing: border-box; }
  h2 { margin: 0; font-size: 15px; font-weight: 700; }
  .aide { margin: 0; color: #5b6a8f; font-size: 12px; line-height: 1.5; }
  textarea { width: 100%; min-height: 260px; box-sizing: border-box; padding: 10px 12px; resize: vertical;
    border: 1px solid #c3cdea; border-radius: 8px; font-family: inherit; font-size: 14px;
    line-height: 1.5; color: inherit; background: #ffffff; }
  textarea:focus { outline: none; border-color: #c99700; box-shadow: 0 0 0 3px #fdf3d0; }
  .erreur { margin: 0; color: #b3261e; font-size: 12.5px; }
  .erreur[hidden] { display: none; }
  .actions { display: flex; gap: 8px; align-items: center; }
  .espace { flex: 1; }
  button { border: none; border-radius: 8px; padding: 8px 14px; font-family: inherit;
    font-size: 13px; font-weight: 600; cursor: pointer; }
  button:disabled { opacity: 0.6; cursor: default; }
  .enregistrer { background: #f2b705; color: #3d2e00; }
  .enregistrer:hover { background: #dba500; }
  .annuler { background: #e6ebfa; color: #1f3d8f; }
  .supprimer { background: none; color: #b3261e; border: 1px solid #eccbc8; }
  .supprimer:hover { background: #fbeceb; }
  .supprimer[hidden] { display: none; }
  .fenetre.commun { border-top-color: #2d51b2; }
  .commun .enregistrer { background: #2d51b2; color: #ffffff; }
  .commun .enregistrer:hover { background: #1f3d8f; }
  label { font-size: 13px; font-weight: 600; }
  input[type="text"] { width: 100%; box-sizing: border-box; padding: 8px 12px; border: 1px solid #c3cdea;
    border-radius: 8px; font-family: ui-monospace, "SF Mono", Menlo, Consolas, monospace; font-size: 14px;
    color: #16213d; background: #ffffff; }
  input[readonly] { background: #f3f5fb; }
  .case { display: flex; align-items: center; gap: 6px; font-weight: 400; }
  .case[hidden] { display: none; }
`;

const FENETRE_AIDE_PERSO = `Clausier Personnel : ce snippet est enregistré dans ce navigateur uniquement. Il s'insère avec
  l'icône jaune et, au clavier sur toute page, l'emporte sur un snippet du Clausier Commun de même déclencheur.`;
const FENETRE_AIDE_DIRECTE = `tout de suite dans le tableau, sans revue (trace dans « Historique »), et chez chaque
  utilisateur à sa prochaine actualisation.`;
// Un mode par usage. 'creer' (« + » gris, clic droit) et 'corriger' (crayon jaune) écrivent dans
// le Clausier Personnel ; 'commun' (clic droit) propose à la revue ; 'ajouter' (« + » bleu) et
// 'modifier' (crayon bleu) écrivent directement dans le Clausier Commun, sans revue.
const FENETRE_MODES = {
  creer: { titre: 'Créer un snippet personnel', aide: FENETRE_AIDE_PERSO },
  corriger: { titre: 'Modifier un snippet personnel', aide: FENETRE_AIDE_PERSO },
  commun: { titre: 'Proposer au Clausier Commun', commun: true,
    aide: 'La proposition arrive dans la revue du tableau, en tête et marquée « proposé par le garant ». Elle n\'entre dans le Clausier Commun qu\'avec « Appliquer les décisions ».' },
  ajouter: { titre: 'Ajouter au Clausier Commun', commun: true, direct: true, aide: `Le snippet est ajouté ${FENETRE_AIDE_DIRECTE}` },
  modifier: { titre: 'Modifier le Clausier Commun', commun: true, direct: true, aide: `Le snippet est remplacé ${FENETRE_AIDE_DIRECTE}` }
};

// Demande admin au service worker, avec le jeton du clic qui a ouvert la fenêtre.
async function demandeAdminFenetre(params) {
  const rep = await new Promise((resolve) => {
    chrome.runtime.sendMessage({ type: 'ADMIN', ...params },
      (r) => resolve(chrome.runtime.lastError ? { ok: false, error: chrome.runtime.lastError.message } : r));
  });
  if (!rep || !rep.ok) throw new Error((rep && rep.error) || 'pas de réponse');
}

// Seule fenêtre d'édition d'un snippet, dans Aviso comme ailleurs.
// - fige : le déclencheur n'est pas modifiable (ligne d'Aviso, snippet existant) ;
// - champ : champ de saisie à désigner après l'enregistrement (voir « Champs désignés ») ;
// - apres(contenu) : suite donnée à un enregistrement réussi (report dans la cellule d'Aviso).
function ouvrirFenetreSnippet({ mode, trigger: triggerInitial = '', contenu: contenuInitial = '', jeton = null,
  fige = false, champ = null, apres = null }) {
  if (document.getElementById(AVISO_EDITOR_ID)) return; // une seule fenêtre à la fois
  const { titre, aide, commun = false, direct = false } = FENETRE_MODES[mode];
  const propose = commun && !direct;
  const supprimable = mode === 'corriger' || mode === 'modifier';

  const host = document.createElement('div');
  host.id = AVISO_EDITOR_ID;
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>${AVISO_EDITOR_CSS}</style>
    <div class="fond">
      <div class="fenetre${commun ? ' commun' : ''}" role="dialog" aria-modal="true" aria-labelledby="titre">
        <h2 id="titre">${titre}</h2>
        <p class="aide">${aide} Ctrl+Entrée pour enregistrer, Échap pour annuler.</p>
        <label for="declencheur">Déclencheur</label>
        <input type="text" id="declencheur" placeholder="/exemple" spellcheck="false" autocomplete="off" ${fige ? 'readonly' : ''} />
        <label for="contenu">Texte</label>
        <textarea id="contenu" spellcheck="true"></textarea>
        <label class="case" ${propose ? '' : 'hidden'}><input type="checkbox" id="aussi-perso" /> L'ajouter aussi à mon Clausier Personnel, pour m'en servir dès maintenant</label>
        <p class="erreur" hidden></p>
        <div class="actions">
          <button type="button" class="supprimer" ${supprimable ? '' : 'hidden'}>🗑️ Supprimer</button>
          <span class="espace"></span>
          <button type="button" class="annuler">Annuler</button>
          <button type="button" class="enregistrer">${propose ? 'Proposer' : 'Enregistrer'}</button>
        </div>
      </div>
    </div>`;

  const champTrigger = root.getElementById('declencheur');
  const textarea = root.getElementById('contenu');
  const aussiPerso = root.getElementById('aussi-perso');
  const erreurEl = root.querySelector('.erreur');
  const btnEnregistrer = root.querySelector('.enregistrer');
  const btnSupprimer = root.querySelector('.supprimer');
  // Déjà dans le Clausier Commun : une copie personnelle masquerait ensuite au clavier la version
  // adoptée par la revue. Décochée d'office, elle reste possible.
  aussiPerso.checked = propose && !SNIPPETS_PAR_CODE.get(triggerToRefCode(triggerInitial));
  textarea.value = contenuInitial;
  champTrigger.value = triggerInitial;
  // Figé : le déclencheur d'origine, qu'un import a pu laisser avec des espaces.
  const lireTrigger = () => fige ? triggerInitial : champTrigger.value.trim();

  // Les évènements de la fenêtre ne doivent pas atteindre la page : les raccourcis clavier
  // d'Aviso et sa bascule lecture/édition des cellules réagiraient à une frappe ou un clic
  // destinés ici.
  ['keydown', 'keyup', 'keypress', 'input', 'click', 'mousedown', 'mouseup'].forEach(type => {
    host.addEventListener(type, (e) => e.stopPropagation());
  });

  const fermer = () => host.remove();
  const afficherErreur = (message) => { erreurEl.textContent = message; erreurEl.hidden = false; };
  const annuler = () => {
    if ((textarea.value !== contenuInitial || lireTrigger() !== triggerInitial) &&
        !confirm('Abandonner les modifications de ce snippet ?')) return;
    fermer();
  };
  // Lance l'écriture, boutons bloqués ; un échec les rend et garde la fenêtre ouverte. Après un
  // rechargement de l'extension, l'ancien script de contenu reste dans la page mais perd l'accès
  // à chrome.storage : seul un rechargement de la page le rétablit.
  const ecrire = async (quoi, action) => {
    btnEnregistrer.disabled = btnSupprimer.disabled = true;
    try {
      await action();
      fermer();
    } catch (err) {
      btnEnregistrer.disabled = btnSupprimer.disabled = false;
      afficherErreur(/context invalidated/i.test(err && err.message)
        ? "L'extension a été mise à jour : rechargez la page, puis recommencez."
        : `${quoi} impossible : ${err && err.message}`);
    }
  };

  const enregistrer = () => {
    if (btnEnregistrer.disabled) return; // Ctrl+Entrée répété pendant l'écriture
    const trigger = lireTrigger();
    const contenu = textarea.value;
    if (!trigger) { afficherErreur('Saisissez un déclencheur, par exemple /gn4.'); champTrigger.focus(); return; }
    if (!fige && /\s/.test(trigger)) { afficherErreur('Le déclencheur ne doit pas contenir d\'espace.'); champTrigger.focus(); return; }
    if (!contenu.trim()) {
      afficherErreur(supprimable ? 'Le texte est vide. Pour retirer ce snippet, utilisez « Supprimer ».' : 'Le texte est vide.');
      textarea.focus();
      return;
    }
    const enPerso = !commun || aussiPerso.checked;
    if (enPerso && mode !== 'corriger') {
      // Un snippet personnel existant n'est jamais remplacé sans accord.
      const existant = LOCAL_SNIPPETS.find(s => s.trigger === trigger);
      if (existant && existant.content !== contenu &&
          !confirm(`Le snippet "${trigger}" existe déjà dans votre Clausier Personnel. Le remplacer ?`)) return;
    }
    ecrire(propose ? 'Proposition' : 'Enregistrement', async () => {
      if (commun) {
        await demandeAdminFenetre({ demande: direct ? mode : 'proposer', jeton, trigger, content: contenu, ancien: contenuInitial });
      }
      if (enPerso) await enregistrerSnippetLocal(trigger, contenu);
      // Le champ cliqué est retenu : à chaque retour sur cette page, il portera les icônes du
      // déclencheur (voir « Champs désignés » plus bas), le « + » tant qu'il n'y a pas de snippet
      // personnel, et l'icône bleue dès que la proposition est adoptée dans le Clausier Commun.
      // Ouverte depuis le « + » d'un champ, un déclencheur changé remplace l'ancien sur ce champ.
      if (champ) {
        await retenirChamp(champ, trigger, triggerInitial)
          .catch(e => alert(`DatAviso : snippet enregistré, mais champ non désigné dans le Google Sheets (${e.message}).`));
      }
      if (apres) apres(contenu);
    });
  };

  const supprimer = () => {
    if (!confirm(commun
      ? `Supprimer le snippet "${triggerInitial}" du Clausier Commun, chez tous les utilisateurs ?\n(Son texte est gardé dans l'onglet « Historique ».)`
      : `Supprimer le snippet "${triggerInitial}" du Clausier Personnel ?`)) return;
    if (commun) compterUsage('admin_supprimer_commun');
    ecrire('Suppression', () => commun
      ? demandeAdminFenetre({ demande: 'supprimer', jeton, trigger: triggerInitial, ancien: contenuInitial })
      : supprimerSnippetLocal(triggerInitial));
  };

  btnEnregistrer.addEventListener('click', enregistrer);
  btnSupprimer.addEventListener('click', supprimer);
  root.querySelector('.annuler').addEventListener('click', annuler);
  root.querySelector('.fenetre').addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); annuler(); }
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); enregistrer(); }
  });

  document.documentElement.appendChild(host);
  if (triggerInitial) {
    textarea.focus();
    textarea.setSelectionRange(textarea.value.length, textarea.value.length);
  } else champTrigger.focus();
}

// Fenêtre d'écriture directe dans le Clausier Commun, avec un jeton à usage unique.
function ouvrirEcritureCommun(mode, contenu, trigger) {
  chrome.runtime.sendMessage({ type: 'JETON_PROPOSITION' }, (r) => {
    if (chrome.runtime.lastError || !r || !r.ok) return;
    ouvrirFenetreSnippet({ mode, trigger, contenu, jeton: r.jeton, fige: true });
  });
}

// ---------- Mode administrateur : clic droit sur un champ de saisie (#119) ----------
// Le menu contextuel n'existe qu'en mode administrateur (background.js, majMenusAdmin). Sur
// n'importe quel site, il ouvre une fenêtre de création : snippet du Clausier Personnel, ou
// proposition au Clausier Commun. Une proposition ne va jamais directement dans le Clausier
// Commun : elle arrive dans la revue du tableau, marquée « proposé par le garant », et n'est
// appliquée que par « Appliquer les décisions » (invariant 1).
//
// Contenu proposé : le texte sélectionné, sinon ce que contient le champ cliqué. Rien n'est
// écrit dans le champ : la fenêtre ne fait que lire la page.

let champClicDroit = null;
let elementClicDroit = null; // élément exact, champ ou non (issue GitHub)
document.addEventListener('contextmenu', (e) => {
  const cible = e.target instanceof Element ? e.target : null;
  elementClicDroit = cible;
  champClicDroit = cible && cible.closest('textarea, input, [contenteditable]:not([contenteditable="false"])');
}, true);

// Éditeur riche dans un cadre de même origine (TinyMCE d'Aviso…), vu de la page qui le contient.
function corpsEditeurCadre(cadre) {
  try {
    const doc = cadre && cadre.tagName === 'IFRAME' && cadre.contentDocument;
    return doc && doc.body && (doc.body.isContentEditable || doc.designMode === 'on') ? doc.body : null;
  } catch { return null; } // cadre d'une autre origine
}

function texteDuChamp(champ) {
  if (!champ) return '';
  if (champ.tagName === 'IFRAME') return (corpsEditeurCadre(champ) || {}).innerText || '';
  if (champ.matches('textarea, input')) return champ.value || '';
  return champ.innerText || '';
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || msg.type !== 'DATAVISO_CLIC_DROIT' || sender.id !== chrome.runtime.id) return;
  if (msg.cadre) {
    // Le clic droit a eu lieu dans un cadre : c'est lui qui a le focus dans cette page.
    if (!corpsEditeurCadre(document.activeElement)) { sendResponse({ ok: false }); return; }
    champClicDroit = elementClicDroit = document.activeElement;
  }
  if (msg.mode === 'issue') { sendResponse({ ok: true, references: referencesClicDroit() }); return; }
  if (msg.mode === 'champ') activerClausierChamp();
  else {
    ouvrirFenetreSnippet({ mode: msg.mode === 'commun' ? 'commun' : 'creer', jeton: msg.jeton, champ: champClicDroit,
      contenu: (msg.selection || '').trim() ? msg.selection : texteDuChamp(champClicDroit) });
  }
  sendResponse({ ok: true });
});


// ---------- Champs désignés par le garant (#119, #193) ----------
// Un champ où le garant a créé un snippet au clic droit, ou activé le clausier, est désigné dans
// l'onglet "Champs" du Google Sheets (page, sélecteur du champ, déclencheurs), relu par tous à la
// synchro (clé champsCommuns). Sur ce champ, chez chaque utilisateur, une petite rangée flotte au
// coin haut droit, avec les icônes d'Aviso pour chaque déclencheur : « + » gris ou jaune
// (Clausier Personnel), puis bleue (Clausier Commun). Un clic AJOUTE le snippet à la fin du champ,
// sans rien remplacer (même règle que dans Aviso). Le ✕, au survol et pour le garant seulement,
// retire le champ. Les champs retenus sur ce poste avant la v2.43.0 (clé champsRetenus) restent
// affichés au garant seul, jusqu'à leur ✕.
//
// La rangée vit dans un Shadow DOM posé sur <body>, en position absolue, et non dans la page à
// côté du champ : insérée dans la mise en page d'un site inconnu, elle la décalerait ou serait
// rognée par un conteneur. Elle suit le champ (défilement, redimensionnement, contrôle régulier)
// et disparaît quand il n'est plus visible.

const CHAMP_HOTE_ATTR = 'data-dataviso-champ-retenu';
let CHAMPS_RETENUS = [];
let MODE_ADMIN = false;
const hotesChamps = new Map(); // champ -> { hote, triggers }
// Cadre de même origine (éditeur riche) : son adresse est celle de la page et son champ « body »,
// donc tous ses frères s'y reconnaîtraient. Ses champs se retiennent depuis la page (le cadre).
const CADRE_MEME_ORIGINE = (() => { try { return window !== window.top && !!window.frameElement; } catch { return false; } })();

function cleDePage() {
  return location.origin + location.pathname;
}

// Page sous laquelle le champ est désigné : le motif à étoile qui l'a fait apparaître, s'il y en a
// un (#199), sinon l'adresse exacte. Le « + » d'un champ et son ✕ réécrivent ainsi la même ligne.
function pageDuChamp(selecteur) {
  const entree = CHAMPS_RETENUS.find(c => c.selecteur === selecteur && pageCorrespond(c.page, cleDePage()));
  return entree ? entree.page : cleDePage();
}

function echapperCss(v) {
  return window.CSS && CSS.escape ? CSS.escape(v) : String(v).replace(/["\\]/g, '\\$&');
}

// Sélecteur stable du champ : son id, sinon son name, sinon un chemin de :nth-of-type depuis le
// plus proche ancêtre à id (ou <body>). Retenu seulement s'il désigne ce champ et lui seul.
function selecteurDuChamp(champ) {
  const unique = (sel) => {
    try { const r = document.querySelectorAll(sel); return r.length === 1 && r[0] === champ; } catch { return false; }
  };
  if (champ.id && unique('#' + echapperCss(champ.id))) return '#' + echapperCss(champ.id);
  const nom = champ.getAttribute('name');
  const tag = champ.tagName.toLowerCase();
  if (nom && unique(`${tag}[name="${echapperCss(nom)}"]`)) return `${tag}[name="${echapperCss(nom)}"]`;
  const etapes = [];
  let el = champ;
  while (el && el !== document.body && el.nodeType === 1) {
    if (el !== champ && el.id) { etapes.unshift('#' + echapperCss(el.id)); break; }
    const t = el.tagName.toLowerCase();
    const freres = el.parentElement ? [...el.parentElement.children].filter(x => x.tagName === el.tagName) : [];
    etapes.unshift(freres.length > 1 ? `${t}:nth-of-type(${freres.indexOf(el) + 1})` : t);
    el = el.parentElement;
  }
  if (!etapes[0] || !etapes[0].startsWith('#')) etapes.unshift('body');
  const sel = etapes.join(' > ');
  return unique(sel) ? sel : null;
}

// Ce qui situe l'élément cliqué dans une issue GitHub (dépôt public) : jamais sa valeur ni son texte.
function referencesClicDroit() {
  const el = champClicDroit || elementClicDroit;
  if (!el || !el.isConnected) return [];
  const { width, height } = el.getBoundingClientRect();
  const type = el.tagName === 'INPUT' ? ` type="${el.type}"` : '';
  // Un <label> qui entoure le champ aurait la saisie d'origine d'un <textarea> dans son texte.
  const etiquette = [...(el.labels || [])].find(l => !l.contains(el));
  const libelle = champClicDroit && ((etiquette && etiquette.textContent) ||
    el.getAttribute('aria-label') || el.getAttribute('placeholder'));
  return [
    [champClicDroit ? 'Champ' : 'Élément', selecteurDuChamp(el)],
    ['Balise', `<${el.tagName.toLowerCase()}${type}>`],
    ['Libellé', libelle],
    ['Taille', `${Math.round(width)} × ${Math.round(height)} px`]
  ];
}

// Demande admin du script de contenu : toujours avec un jeton (voir background.js).
function demandeChamp(demande, params) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ type: 'JETON_PROPOSITION' }, (r) => {
      if (chrome.runtime.lastError || !r || !r.ok) return resolve({ ok: false, error: 'Mode administrateur inactif' });
      chrome.runtime.sendMessage({ type: 'ADMIN', demande, jeton: r.jeton, page: cleDePage(), ...params },
        (rep) => resolve(chrome.runtime.lastError ? { ok: false, error: chrome.runtime.lastError.message } : rep || { ok: false }));
    });
  });
}

// Désigne le champ pour tous (onglet "Champs"), garant seulement : un utilisateur qui crée sa
// phrase sur un champ désigné n'a rien à retenir.
async function retenirChamp(champ, trigger, ancien = '', siNouveau = false) {
  if (!MODE_ADMIN) return 'ok';
  // Une cellule « Dispositions réalisées » d'Aviso a déjà ses icônes.
  if (isAvisoSite() && champ.matches('textarea.verification')) return 'aviso';
  if (CADRE_MEME_ORIGINE) return 'introuvable';
  const selecteur = selecteurDuChamp(champ);
  if (!selecteur) return 'introuvable';
  const rep = await demandeChamp('champ', { page: pageDuChamp(selecteur), selecteur, trigger, ancien, siNouveau });
  if (!rep.ok) throw new Error(rep.error || 'pas de réponse');
  return rep.etat || 'ok';
}

// Déclencheur proposé quand le garant active le clausier sur un champ sans créer de snippet (#165) :
// site + nom du champ, "/exemple-commentaire". Modifiable dans la fenêtre du « + ».
function declencheurAuto(champ) {
  const propre = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  const site = propre(location.hostname.replace(/^www\./, '').split('.')[0]);
  const nom = propre(champ.getAttribute('aria-label') || champ.getAttribute('name') || champ.id ||
    champ.getAttribute('placeholder')) || 'champ';
  return ('/' + [site, nom].filter(Boolean).join('-')).slice(0, 40).replace(/-+$/, '');
}

// Clic droit « activer le clausier sur ce champ » : le champ est retenu sans créer de snippet, ses
// icônes apparaissent aussitôt (« + » pour créer la phrase, puis jaune et bleue).
async function activerClausierChamp() {
  const champ = champClicDroit;
  if (!champ) return;
  const etat = await retenirChamp(champ, declencheurAuto(champ), '', true).catch(e => e);
  if (etat === 'aviso') alert('DatAviso : cette cellule d\'Aviso a déjà ses icônes.');
  else if (etat === 'introuvable') alert('DatAviso : ce champ ne peut pas être retrouvé au retour sur la page (il change à chaque affichage).');
  else if (etat instanceof Error) alert(`DatAviso : champ non enregistré dans le Google Sheets (${etat.message}).`);
}

async function oublierChamp(selecteur) {
  const page = pageDuChamp(selecteur);
  const { champsRetenus } = await chrome.storage.local.get(['champsRetenus']);
  if ((champsRetenus || []).some(c => c.page === page && c.selecteur === selecteur)) {
    await chrome.storage.local.set({
      champsRetenus: champsRetenus.filter(c => !(c.page === page && c.selecteur === selecteur))
    });
  }
  const rep = await demandeChamp('oublier-champ', { page, selecteur });
  if (!rep.ok) alert(`DatAviso : champ non retiré du Google Sheets (${rep.error}).`);
}

// Ajoute le texte à la fin du champ, séparé de l'existant par un saut de ligne (une espace dans
// un <input>), puis signale la saisie comme une frappe pour que le site l'enregistre.
function ajouterAuChamp(champ, texte) {
  if (champ.matches('textarea, input')) {
    const avant = champ.value || '';
    const sep = !avant ? '' : champ.tagName === 'INPUT' ? (/\s$/.test(avant) ? '' : ' ') : (avant.endsWith('\n') ? '' : '\n');
    const ajout = champ.tagName === 'INPUT' ? texte.replace(/\s*\n\s*/g, ' ') : texte;
    setNativeValue(champ, avant + sep + ajout);
    champ.dispatchEvent(new Event('input', { bubbles: true }));
    champ.dispatchEvent(new Event('change', { bubbles: true }));
    champ.focus();
    const fin = champ.value.length;
    try { champ.setSelectionRange(fin, fin); } catch { /* type sans sélection */ }
  } else {
    // Un cadre (éditeur riche) : on écrit dans son corps, avec son document.
    const cible = champ.tagName === 'IFRAME' ? corpsEditeurCadre(champ) : champ;
    if (!cible) return;
    const doc = cible.ownerDocument;
    cible.focus();
    const sel = doc.defaultView.getSelection();
    const plage = doc.createRange();
    plage.selectNodeContents(cible);
    plage.collapse(false);
    sel.removeAllRanges();
    sel.addRange(plage);
    const avant = cible.innerText || '';
    const texteFinal = (avant.trim() && !avant.endsWith('\n') ? '\n' : '') + texte;
    // insertText garde l'historique d'annulation et prévient les éditeurs riches ; repli DOM sinon.
    if (!doc.execCommand('insertText', false, texteFinal)) {
      cible.appendChild(doc.createTextNode(texteFinal));
      cible.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }
}

// Mêmes icônes que dans Aviso (icons/add16.svg, icons/local16.svg, et le logo bleu de
// icons/icon16.png redessiné en SVG), écrites ici plutôt que chargées : un fichier de l'extension
// ne s'affiche sur un site que s'il est déclaré « web accessible » pour ce site, et l'ouvrir à
// tous les sites laisserait n'importe quelle page détecter l'extension. Tout changement d'une
// icône se reporte ici.
const ICONE_CHAMP_PLUS = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">' +
  '<circle cx="8" cy="8" r="7" fill="#ffffff" stroke="#5b6a8f" stroke-width="1.5"/>' +
  '<path d="M8 4.75v6.5M4.75 8h6.5" stroke="#5b6a8f" stroke-width="1.5" stroke-linecap="round"/></svg>';
const iconeChampLogo = (fond, trait) => '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">' +
  `<rect x="0.5" y="0.5" width="15" height="15" rx="2.5" fill="${fond}"/>` +
  `<path d="M4.5 5v6M1.75 8h5.5" stroke="${trait}" stroke-width="1.6" stroke-linecap="round"/>` +
  `<path d="M9.25 8h4.5M11.75 5.75 13.9 8l-2.15 2.25" fill="none" stroke="${trait}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const ICONE_CHAMP_PERSO = iconeChampLogo('#f2b705', '#3d2e00');
const ICONE_CHAMP_COMMUN = iconeChampLogo('#2d51b2', '#ffffff');
const iconeChampCrayon = (fond, trait) => '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">' +
  `<rect x="0.5" y="0.5" width="15" height="15" rx="2.5" fill="${fond}"/>` +
  `<path d="M4 12l.6-2.6 5.9-5.9a1.2 1.2 0 0 1 1.7 0l.3.3a1.2 1.2 0 0 1 0 1.7l-5.9 5.9z" fill="none" stroke="${trait}" stroke-width="1.4" stroke-linejoin="round"/>` +
  `<path d="M9.6 4.4l2 2" stroke="${trait}" stroke-width="1.4" stroke-linecap="round"/></svg>`;
const ICONE_CHAMP_CRAYON = iconeChampCrayon('#f2b705', '#3d2e00');
const ICONE_CHAMP_CRAYON_COMMUN = iconeChampCrayon('#2d51b2', '#ffffff');
const ICONE_CHAMP_PLUS_COMMUN = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">' +
  '<rect x="0.5" y="0.5" width="15" height="15" rx="2.5" fill="#2d51b2"/>' +
  '<path d="M8 4.25v7.5M4.25 8h7.5" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round"/></svg>';

const CHAMP_CSS = `
  :host { all: initial; }
  .rangee { position: absolute; display: flex; gap: 5px; align-items: center; z-index: 2147483646;
    padding: 3px 4px; background: #ffffff; border: 1px solid #c3cdea; border-radius: 6px;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.22); }
  .groupe { display: flex; gap: 3px; }
  .groupe + .groupe { padding-left: 4px; border-left: 1px solid #dde3f3; }
  button { all: unset; cursor: pointer; display: inline-flex; }
  button svg { display: block; width: 20px; height: 20px; }
  .oublier { color: #5b6a8f; font: 600 11px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif;
    line-height: 16px; padding: 0 2px; display: none; }
  .rangee:hover .oublier { display: inline-flex; }
  .oublier:hover { color: #b3261e; }
`;

function construireRangee(champ, entree) {
  // Pour chaque déclencheur, comme dans Aviso : le « + » gris OU l'icône jaune (jamais les deux),
  // puis l'icône bleue s'il existe un snippet commun de même déclencheur, sinon, pour le garant,
  // le « + » bleu qui l'ajoute au Clausier Commun.
  const groupes = entree.triggers.map(trigger => ({
    trigger,
    perso: LOCAL_SNIPPETS.find(x => x.trigger === trigger),
    commun: SNIPPETS_PAR_CODE.get(triggerToRefCode(trigger))
  }));
  const signature = groupes.map(g => `${g.trigger}:${g.perso ? 1 : 0}${g.commun ? 1 : 0}`).join('|') + (MODE_ADMIN ? '+admin' : '');
  const existant = hotesChamps.get(champ);
  if (existant && existant.signature === signature) return;
  if (existant) existant.hote.remove();
  hotesChamps.delete(champ);
  if (!groupes.length) return;

  const hote = document.createElement('div');
  hote.setAttribute(CHAMP_HOTE_ATTR, '');
  const root = hote.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>${CHAMP_CSS}</style><div class="rangee"></div>`;
  const rangee = root.querySelector('.rangee');

  const bouton = (svg, titre, action) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = svg;
    b.addEventListener('mouseenter', () => { b.title = titre(); });
    b.addEventListener('mousedown', (e) => e.preventDefault()); // garde le focus du champ
    b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); action(e); });
    return b;
  };
  // Le snippet est relu au clic (et l'infobulle au survol) : il a pu changer depuis la pose.
  const inserer = (trouver, cle) => () => {
    const snippet = trouver();
    if (!snippet) return;
    ajouterAuChamp(champ, resolveContent(snippet.content));
    compterUsage(cle);
  };
  const apercu = (libelle, trouver, trigger) => () => {
    const snippet = trouver();
    return snippet ? `${libelle} "${trigger}" :\n${tronquerPourInfobulle(resolveContent(snippet.content))}` : '';
  };

  groupes.forEach(g => {
    const groupe = document.createElement('span');
    groupe.className = 'groupe';
    const trouverPerso = () => LOCAL_SNIPPETS.find(x => x.trigger === g.trigger);
    const trouverCommun = () => SNIPPETS_PAR_CODE.get(triggerToRefCode(g.trigger));
    if (g.perso) {
      groupe.appendChild(bouton(ICONE_CHAMP_PERSO,
        apercu('Ajouter le contenu du snippet du Clausier Personnel', trouverPerso, g.trigger),
        inserer(trouverPerso, 'admin_champ_perso')));
      // Crayon jaune, comme dans Aviso : modifier le snippet personnel.
      groupe.appendChild(bouton(ICONE_CHAMP_CRAYON,
        () => `Modifier le snippet "${g.trigger}" du Clausier Personnel`,
        () => {
          const snippet = trouverPerso();
          if (!snippet) return;
          compterUsage('admin_champ_crayon');
          ouvrirFenetreSnippet({ mode: 'corriger', trigger: snippet.trigger, contenu: snippet.content, fige: true });
        }));
    } else {
      // Le « + » gris crée la phrase dans le Clausier Personnel, chez tous, garant compris (#193).
      groupe.appendChild(bouton(ICONE_CHAMP_PLUS,
        () => `Créer la phrase "${g.trigger}" de ce champ dans votre Clausier Personnel`,
        (e) => {
          compterUsage('admin_champ_plus');
          if (e.isTrusted) ouvrirFenetreSnippet({ mode: 'creer', trigger: g.trigger, contenu: texteDuChamp(champ), champ });
        }));
    }
    if (g.commun) {
      groupe.appendChild(bouton(ICONE_CHAMP_COMMUN,
        apercu('Ajouter le contenu du snippet du Clausier Commun', trouverCommun, g.trigger),
        inserer(trouverCommun, 'admin_champ_commun')));
      // Crayon bleu du garant, comme dans Aviso : modification directe (demande « modifier », jeton).
      if (MODE_ADMIN) {
        groupe.appendChild(bouton(ICONE_CHAMP_CRAYON_COMMUN,
          () => `Modifier le snippet "${g.trigger}" du Clausier Commun`,
          (e) => {
            const snippet = trouverCommun();
            compterUsage('admin_champ_crayon_commun');
            if (snippet && e.isTrusted) ouvrirEcritureCommun('modifier', snippet.content, snippet.trigger);
          }));
      }
    } else if (MODE_ADMIN) {
      // « + » bleu, comme dans Aviso : ajout direct dans Snippets (demande « ajouter », jeton).
      groupe.appendChild(bouton(ICONE_CHAMP_PLUS_COMMUN,
        () => `Ajouter le snippet "${g.trigger}" au Clausier Commun`,
        (e) => {
          compterUsage('admin_champ_plus_commun');
          if (e.isTrusted) ouvrirEcritureCommun('ajouter', texteDuChamp(champ), g.trigger);
        }));
    }
    rangee.appendChild(groupe);
  });

  const oublier = document.createElement('button');
  oublier.type = 'button';
  oublier.className = 'oublier';
  oublier.textContent = '✕';
  oublier.title = 'Ne plus proposer de snippet sur ce champ (les snippets restent dans les clausiers)';
  oublier.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    oublierChamp(entree.selecteur).catch(() => {});
    compterUsage('admin_champ_oubli');
  });
  if (MODE_ADMIN) rangee.appendChild(oublier);
  ['keydown', 'keyup', 'keypress', 'input', 'click', 'mousedown', 'mouseup'].forEach(type => {
    hote.addEventListener(type, (e) => e.stopPropagation());
  });
  document.documentElement.appendChild(hote); // hors du <body> : son zoom la rapetissait
  hotesChamps.set(champ, { hote, rangee, signature });
  placerRangee(champ);
}

function placerRangee(champ) {
  const h = hotesChamps.get(champ);
  if (!h) return;
  const r = champ.getBoundingClientRect();
  const visible = champ.isConnected && r.width > 0 && r.height > 0 && getComputedStyle(champ).visibility !== 'hidden';
  h.rangee.style.display = visible ? 'flex' : 'none';
  if (!visible) return;
  const largeur = h.rangee.offsetWidth;
  // À droite du champ, hors de lui ; faute de place, au-dessus de son coin haut droit.
  const dehors = r.right + 6 + largeur <= document.documentElement.clientWidth;
  const x = dehors ? window.scrollX + r.right + 6 : Math.max(window.scrollX + 2, window.scrollX + r.right - largeur);
  const y = dehors ? window.scrollY + r.top : Math.max(window.scrollY + 2, window.scrollY + r.top - h.rangee.offsetHeight);
  h.rangee.style.left = `${x}px`;
  h.rangee.style.top = `${y}px`;
}

function placerRangees() {
  hotesChamps.forEach((h, champ) => {
    if (!champ.isConnected) { h.hote.remove(); hotesChamps.delete(champ); return; }
    placerRangee(champ);
  });
}

function scanChampsRetenus() {
  const page = cleDePage();
  const entrees = MODIFS?.modifChampsDesignes && !CADRE_MEME_ORIGINE ? CHAMPS_RETENUS.filter(c => pageCorrespond(c.page, page)) : [];
  const vus = new Set();
  entrees.forEach(entree => {
    let champ = null;
    try { champ = document.querySelector(entree.selecteur); } catch { /* sélecteur devenu invalide */ }
    if (!champ) return;
    vus.add(champ);
    construireRangee(champ, entree);
  });
  hotesChamps.forEach((h, champ) => {
    if (!vus.has(champ)) { h.hote.remove(); hotesChamps.delete(champ); }
  });
  placerRangees();
}

let champsObservateur = null;
let champsMinuterie = null;
let champsAttente = null;
function scheduleScanChamps() {
  clearTimeout(champsAttente);
  champsAttente = setTimeout(scanChampsRetenus, 300);
}

// N'observe la page (MutationObserver, contrôle régulier de la position) que si elle a des champs
// désignés : sur toute autre page, rien ne tourne.
function majSuiviChamps() {
  const actif = !!MODIFS?.modifChampsDesignes && CHAMPS_RETENUS.some(c => pageCorrespond(c.page, cleDePage()));
  if (actif && !champsObservateur) {
    champsObservateur = new MutationObserver((mutations) => {
      // Nos propres rangées ne relancent pas le scan.
      if (mutations.every(m => [...m.addedNodes, ...m.removedNodes].every(n => n.nodeType === 1 && n.hasAttribute && n.hasAttribute(CHAMP_HOTE_ATTR)))) return;
      scheduleScanChamps();
    });
    champsObservateur.observe(document.body, { childList: true, subtree: true });
    window.addEventListener('scroll', placerRangees, true);
    window.addEventListener('resize', placerRangees);
    champsMinuterie = setInterval(placerRangees, 1000);
  } else if (!actif && champsObservateur) {
    champsObservateur.disconnect();
    champsObservateur = null;
    window.removeEventListener('scroll', placerRangees, true);
    window.removeEventListener('resize', placerRangees);
    clearInterval(champsMinuterie);
  }
  scanChampsRetenus();
}

function chargerChampsRetenus() {
  chrome.storage.local.get(['champsCommuns', 'champsRetenus', 'adminCode'], (r) => {
    MODE_ADMIN = !!r.adminCode;
    // Un même champ désigné et retenu localement : ses déclencheurs sont réunis en une rangée.
    const parCle = new Map();
    [...(r.champsCommuns || []), ...(MODE_ADMIN ? r.champsRetenus || [] : [])].forEach(c => {
      const cle = c.page + '\u0000' + c.selecteur;
      const deja = parCle.get(cle);
      if (deja) deja.triggers = [...new Set([...deja.triggers, ...c.triggers])];
      else parCle.set(cle, { page: c.page, selecteur: c.selecteur, triggers: [...c.triggers] });
    });
    CHAMPS_RETENUS = [...parCle.values()];
    majSuiviChamps();
    surMajSource('admin');
  });
}
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return;
  if (changes.champsCommuns || changes.champsRetenus || changes.adminCode) chargerChampsRetenus();
  // Les deux clausiers sont relus par le listener du haut : on reconstruit à la passe suivante.
  else if (changes.localSnippets || changes.snippets) scheduleScanChamps();
});
if (document.body) chargerChampsRetenus();
else document.addEventListener('DOMContentLoaded', chargerChampsRetenus);
