// Nettoyage des fichiers du CCTP avant import dans Aviso (#139).
//
// Aviso refuse ou tronque mal les noms longs, et les fichiers reçus arrivent rangés dans des
// sous-dossiers, avec une mention « reçu le AAAA-MM-JJ » qui n'apporte rien une fois importés.
// Cette page prépare une copie propre, prête à glisser dans Aviso.
//
// Règle d'or : AUCUN fichier source n'est modifié. Le dossier source est ouvert en lecture seule
// (sélecteur en mode 'read' : le navigateur lui-même refuserait une écriture), et tout est copié
// dans un dossier neuf, créé dans un dossier choisi à part, jamais à l'intérieur du dossier source.
//
// L'API File System Access ne donne jamais le chemin complet d'un dossier, seulement son nom :
// le résumé nomme donc « dossier choisi / dossier créé ». Rien ne sort de l'ordinateur.

const LONGUEUR_MAX = 50;

// « reçu le 2024-03-12 », « recu_le_2024_03_12 », « (Reçu le 12-03-2024) »… avec les séparateurs
// qui la précèdent, pour que « CCTP - reçu le 2024-03-12 - lot 2 » donne « CCTP - lot 2 ».
// Les noms sont d'abord mis en NFC : macOS les rend décomposés (« c » + cédille combinante), que
// [çc] ne reconnaîtrait pas, et qui compteraient deux caractères dans la limite de longueur.
const RECU_RE = /[\s_\-–—]*[(\[]?\s*re[çc]u[\s_\-]*le[\s_\-]*(?:\d{4}[\s_\-.]\d{1,2}[\s_\-.]\d{1,2}|\d{1,2}[\s_\-.]\d{1,2}[\s_\-.]\d{4})\s*[)\]]?/giu;

// Séparateurs laissés en bord de nom après une suppression ou une coupe.
const BORDS_RE = /^[\s_\-–—.]+|[\s_\-–—.]+$/gu;

// Fichiers système ou de verrou, jamais utiles dans Aviso : .DS_Store, Thumbs.db, ~$doc.docx…
function fichierIgnore(nom) {
  return nom.startsWith('.') || nom.startsWith('~$') || /^(thumbs\.db|desktop\.ini)$/i.test(nom);
}

function compterUsage(cle) {
  chrome.runtime.sendMessage({ type: 'STAT', cle }, () => void chrome.runtime.lastError);
}

// « Plan RDC.v2.pdf » -> ['Plan RDC.v2', '.pdf']. Une extension longue ou avec espaces n'en est
// pas une (« Note du 12.03 lot 2 ») : elle reste dans le nom et peut être coupée.
function separerExtension(nom) {
  const i = nom.lastIndexOf('.');
  if (i <= 0) return [nom, ''];
  const ext = nom.slice(i);
  return /^\.[A-Za-z0-9]{1,8}$/.test(ext) ? [nom.slice(0, i), ext] : [nom, ''];
}

// Nom nettoyé d'un fichier, sans tenir compte des doublons (voir attribuerNoms).
function nettoyerNom(nom, { recu, longueur }) {
  let [base, ext] = separerExtension(nom.normalize('NFC'));
  const avant = base;
  const modifs = [];
  if (recu) {
    base = base.replace(RECU_RE, ' ').replace(/\s{2,}/g, ' ').replace(BORDS_RE, '');
    if (base !== avant) modifs.push('recu');
  }
  if (!base) base = 'fichier';
  if (longueur && base.length + ext.length > LONGUEUR_MAX) {
    base = couper(base, LONGUEUR_MAX - ext.length);
    modifs.push('longueur');
  }
  return { base, ext, modifs };
}

// Coupe à n caractères (au moins un), sans laisser de séparateur en fin de nom.
function couper(base, n) {
  const coupe = Array.from(base).slice(0, Math.max(1, n)).join('').replace(BORDS_RE, '');
  return coupe || Array.from(base)[0];
}

// Attribue à chaque fichier son nom final, unique dans son dossier de destination. La comparaison
// ignore la casse : Windows et macOS confondent « Plan.pdf » et « plan.pdf ». Un doublon reçoit
// « (2) », « (3) »… avant l'extension, en raccourcissant le nom si la limite l'exige.
function attribuerNoms(fichiers, options) {
  const pris = new Map(); // dossier de destination -> Set des noms en minuscules
  return fichiers.map(f => {
    const dossier = options.regrouper ? [] : f.dossiers;
    const cle = dossier.join('/');
    if (!pris.has(cle)) pris.set(cle, new Set());
    const noms = pris.get(cle);
    const { base, ext, modifs } = nettoyerNom(f.nom, options);
    let nom = base + ext;
    for (let n = 2; noms.has(nom.toLowerCase()); n++) {
      const suffixe = ` (${n})`;
      const b = options.longueur && base.length + suffixe.length + ext.length > LONGUEUR_MAX
        ? couper(base, LONGUEUR_MAX - suffixe.length - ext.length) : base;
      nom = b + suffixe + ext;
    }
    if (nom !== base + ext) modifs.push('doublon');
    noms.add(nom.toLowerCase());
    return { ...f, dossierDest: dossier, nomDest: nom, modifs };
  });
}

// ---------- Lecture du dossier source ----------

// Un élément illisible ne doit pas arrêter tout le parcours. Chrome lève « NotFoundError » sur
// un fichier qu'il liste mais ne peut pas ouvrir : fichier en ligne seulement d'un dossier
// synchronisé (Google Drive, OneDrive), raccourci ou alias cassé, fichier déplacé pendant la
// lecture… Jusqu'à la v2.36.0, une seule de ces erreurs annulait la lecture du dossier entier.
// Chaque fichier est donc ouvert dès la lecture (getFile ne lit que ses métadonnées) : ce qui
// échoue est mis de côté avec son chemin et sa raison, affiché, et ne sera pas copié.
async function listerFichiers(dossier, chemin = [], resultat = { fichiers: [], ignores: 0, illisibles: [] }) {
  const iterateur = dossier.values();
  for (;;) {
    let pas;
    try {
      pas = await iterateur.next();
    } catch (e) {
      // L'itérateur ne repart pas après une erreur : le reste de ce dossier est perdu, pas les autres.
      resultat.illisibles.push({ chemin: [...chemin, '(contenu du dossier)'], raison: raisonLisible(e) });
      break;
    }
    if (pas.done) break;
    const entree = pas.value;
    if (fichierIgnore(entree.name)) { resultat.ignores++; continue; }
    if (entree.kind === 'directory') {
      await listerFichiers(entree, [...chemin, entree.name], resultat);
      continue;
    }
    try {
      await entree.getFile();
      resultat.fichiers.push({ handle: entree, dossiers: chemin, nom: entree.name });
    } catch (e) {
      resultat.illisibles.push({ chemin: [...chemin, entree.name], raison: raisonLisible(e) });
    }
  }
  return resultat;
}

function raisonLisible(e) {
  if (e && e.name === 'NotFoundError') return 'introuvable pour Chrome (fichier en ligne seulement, raccourci, ou déplacé)';
  if (e && e.name === 'NotReadableError') return 'illisible (fichier ouvert ou verrouillé par une autre application ?)';
  if (e && e.name === 'SecurityError') return 'refusé par Chrome';
  return (e && e.message) || String(e);
}

// Ordre stable et lisible : par dossier, puis par nom, comme dans l'Explorateur ou le Finder.
function trierFichiers(fichiers) {
  const cle = f => [...f.dossiers, f.nom].join('/');
  return fichiers.sort((a, b) => cle(a).localeCompare(cle(b), 'fr', { numeric: true, sensitivity: 'base' }));
}

// ---------- Page ----------

const etat = { source: null, fichiers: [], ignores: 0, illisibles: [], plan: [] };
const $ = (id) => document.getElementById(id);

function options() {
  return {
    recu: $('opt-recu').checked,
    longueur: $('opt-longueur').checked,
    regrouper: $('opt-regrouper').checked
  };
}

function pluriel(n, mot, mots = mot + 's') {
  return `${n} ${n > 1 ? mots : mot}`;
}

function cellule(texte, classe) {
  const td = document.createElement('td');
  if (classe) td.className = classe;
  td.textContent = texte;
  return td;
}

const LIBELLES_MODIFS = { recu: 'mention « reçu le » retirée', longueur: `coupé à ${LONGUEUR_MAX} caractères`, doublon: 'doublon renuméroté' };

function afficherApercu() {
  const opts = options();
  etat.plan = attribuerNoms(etat.fichiers, opts);
  const corps = $('apercu');
  corps.textContent = '';
  for (const f of etat.plan) {
    const tr = document.createElement('tr');
    tr.appendChild(cellule([...f.dossiers, f.nom].join(' / '), 'origine'));
    const dest = cellule([...f.dossierDest, f.nomDest].join(' / '), f.modifs.length ? 'dest modifie' : 'dest');
    if (f.modifs.length) {
      const detail = document.createElement('span');
      detail.className = 'detail';
      detail.textContent = f.modifs.map(m => LIBELLES_MODIFS[m]).join(', ');
      dest.appendChild(detail);
    }
    tr.appendChild(dest);
    corps.appendChild(tr);
  }
  const compte = (m) => etat.plan.filter(f => f.modifs.includes(m)).length;
  const sousDossiers = etat.plan.filter(f => f.dossiers.length).length;
  const morceaux = [
    pluriel(etat.plan.length, 'fichier'),
    `${compte('recu')} sans « reçu le »`,
    pluriel(compte('longueur'), 'raccourci'),
    pluriel(compte('doublon'), 'doublon renuméroté', 'doublons renumérotés')
  ];
  if (opts.regrouper && sousDossiers) morceaux.push(`${sousDossiers} sortis de leur sous-dossier`);
  if (etat.ignores) morceaux.push(`${pluriel(etat.ignores, 'fichier système ignoré', 'fichiers système ignorés')}`);
  $('apercu-resume').textContent = morceaux.join(' · ');
  $('copier').disabled = !etat.plan.length;
}

async function choisirSource() {
  let dossier;
  try {
    dossier = await window.showDirectoryPicker({ id: 'dataviso-cctp-source', mode: 'read' });
  } catch (e) {
    if (e.name !== 'AbortError') $('source-etat').textContent = `Dossier refusé : ${e.message}`;
    return;
  }
  compterUsage('nettoyage_source');
  $('source-etat').textContent = 'Lecture du dossier…';
  try {
    const { fichiers, ignores, illisibles } = await listerFichiers(dossier);
    etat.source = dossier;
    etat.fichiers = trierFichiers(fichiers);
    etat.ignores = ignores;
    etat.illisibles = illisibles;
  } catch (e) {
    $('source-etat').textContent = `Lecture impossible : ${e.message}`;
    return;
  }
  $('source-etat').textContent = `« ${dossier.name} » : ${pluriel(etat.fichiers.length, 'fichier')}` +
    (etat.illisibles.length ? `, ${pluriel(etat.illisibles.length, 'élément illisible', 'éléments illisibles')} (voir ci-dessous)` : '');
  afficherIllisibles();
  $('carte-options').hidden = false;
  $('carte-copie').hidden = false;
  $('resultat').hidden = true;
  afficherApercu();
}

// Liste des éléments mis de côté, pour que l'utilisateur sache quoi rendre disponible hors ligne
// ou copier à la main.
function afficherIllisibles() {
  const zone = $('illisibles');
  zone.textContent = '';
  zone.hidden = !etat.illisibles.length;
  if (!etat.illisibles.length) return;
  const titre = document.createElement('p');
  titre.textContent = `${pluriel(etat.illisibles.length, 'élément n\'a pas pu être lu', 'éléments n\'ont pas pu être lus')} et ne ${etat.illisibles.length > 1 ? 'seront' : 'sera'} pas copié${etat.illisibles.length > 1 ? 's' : ''}. Dans un dossier Google Drive ou OneDrive, rendez-les disponibles hors connexion, puis choisissez à nouveau le dossier.`;
  const liste = document.createElement('ul');
  for (const i of etat.illisibles) {
    const li = document.createElement('li');
    li.textContent = `${i.chemin.join(' / ')} : ${i.raison}`;
    liste.appendChild(li);
  }
  zone.append(titre, liste);
}

function horodatage(d = new Date()) {
  const n = (x) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${n(d.getMonth() + 1)}-${n(d.getDate())} ${n(d.getHours())}h${n(d.getMinutes())}`;
}

async function existe(dossier, nom) {
  try { await dossier.getDirectoryHandle(nom); return true; } catch { /* absent */ }
  try { await dossier.getFileHandle(nom); return true; } catch { return false; }
}

// Dossier neuf, jamais un dossier existant : un second nettoyage dans la même minute prend « (2) ».
async function creerDossierTravail(parent) {
  const base = `DatAviso nettoyage ${horodatage()}`;
  let nom = base;
  for (let n = 2; await existe(parent, nom); n++) nom = `${base} (${n})`;
  return parent.getDirectoryHandle(nom, { create: true });
}

async function copierFichier(f, racine) {
  let dossier = racine;
  for (const nom of f.dossierDest) dossier = await dossier.getDirectoryHandle(nom, { create: true });
  const fichier = await f.handle.getFile();
  const cible = await dossier.getFileHandle(f.nomDest, { create: true });
  const ecriture = await cible.createWritable();
  try {
    await ecriture.write(fichier);
    await ecriture.close();
  } catch (e) {
    await ecriture.abort().catch(() => {});
    throw e;
  }
}

async function copier() {
  if (!etat.source || !etat.plan.length) return;
  let parent;
  try {
    parent = await window.showDirectoryPicker({ id: 'dataviso-cctp-travail', mode: 'readwrite', startIn: 'downloads' });
  } catch (e) {
    if (e.name !== 'AbortError') afficherResultat([`Dossier refusé : ${e.message}`], true);
    return;
  }
  // resolve() rend un chemin (éventuellement vide) si le dossier choisi est le dossier source ou
  // l'un de ses sous-dossiers : y écrire ajouterait des fichiers dans la source.
  if (await etat.source.resolve(parent) !== null) {
    afficherResultat(['Ce dossier est le dossier source ou l\'un de ses sous-dossiers. Choisissez un dossier en dehors : la source n\'est jamais modifiée.'], true);
    return;
  }

  const opts = options();
  const plan = attribuerNoms(etat.fichiers, opts); // l'aperçu affiché, recalculé à l'identique
  $('copier').disabled = true;
  $('choisir-source').disabled = true;
  const barre = $('progression');
  barre.max = plan.length;
  barre.value = 0;
  barre.hidden = false;
  $('resultat').hidden = true;

  let racine;
  const erreurs = [];
  try {
    racine = await creerDossierTravail(parent);
    for (const f of plan) {
      try {
        await copierFichier(f, racine);
      } catch (e) {
        erreurs.push(`${[...f.dossiers, f.nom].join(' / ')} : ${e.message}`);
      }
      barre.value++;
    }
  } catch (e) {
    erreurs.push(`Création du dossier de travail impossible : ${e.message}`);
  } finally {
    barre.hidden = true;
    $('copier').disabled = false;
    $('choisir-source').disabled = false;
  }

  if (!racine) { afficherResultat(erreurs, true); return; }
  compterUsage('nettoyage_copie');
  if (opts.recu) compterUsage('nettoyage_opt_recu');
  if (opts.longueur) compterUsage('nettoyage_opt_longueur');
  if (opts.regrouper) compterUsage('nettoyage_opt_regrouper');

  const compte = (m) => plan.filter(f => f.modifs.includes(m)).length;
  const copies = plan.length - erreurs.length;
  const lignes = [
    `<strong>Dossier de travail créé : ${echapper(parent.name)} / ${echapper(racine.name)}</strong>`,
    `${pluriel(copies, 'fichier copié', 'fichiers copiés')} sur ${plan.length}.`,
    `${compte('recu')} sans la mention « reçu le », ${pluriel(compte('longueur'), 'raccourci')} à ${LONGUEUR_MAX} caractères, ${pluriel(compte('doublon'), 'doublon renuméroté', 'doublons renumérotés')}.`,
    opts.regrouper ? 'Tous les fichiers sont réunis dans ce seul dossier.' : 'Les sous-dossiers d\'origine sont conservés.',
    `Le dossier source « ${echapper(etat.source.name)} » n'a pas été modifié.`
  ];
  afficherResultat(lignes.concat(erreurs.map(e => `⚠️ ${echapper(e)}`)), erreurs.length > 0, true);
}

function echapper(texte) {
  return String(texte).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

// Les lignes sont déjà échappées quand html est vrai (noms de fichiers compris).
function afficherResultat(lignes, alerte, html = false) {
  const zone = $('resultat');
  zone.textContent = '';
  for (const l of lignes) {
    const p = document.createElement('p');
    if (html) p.innerHTML = l; else p.textContent = l;
    zone.appendChild(p);
  }
  zone.classList.toggle('alerte', !!alerte);
  zone.hidden = false;
}

if (typeof window.showDirectoryPicker !== 'function') {
  $('non-pris-en-charge').hidden = false;
  $('choisir-source').disabled = true;
}
$('longueur-max').textContent = LONGUEUR_MAX;
$('choisir-source').addEventListener('click', choisirSource);
$('copier').addEventListener('click', copier);
['opt-recu', 'opt-longueur', 'opt-regrouper'].forEach(id => $(id).addEventListener('change', afficherApercu));
