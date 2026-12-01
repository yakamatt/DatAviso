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
const PREFIXE_DOSSIER_TRAVAIL = 'DatAviso nettoyage ';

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
// Sans regroupement, les sous-dossiers sont recréés, et leurs noms suivent les mêmes règles que
// ceux des fichiers (comme le script PowerShell d'origine) : un chemin trop long gêne autant
// qu'un nom trop long sous Windows. Deux dossiers frères qui deviendraient homonymes restent
// distincts (« (2) »), sans quoi leurs fichiers se mélangeraient.
function nettoyerNomDossier(nom, { recu, longueur }) {
  let base = nom.normalize('NFC');
  if (recu) base = base.replace(RECU_RE, ' ').replace(/\s{2,}/g, ' ').replace(BORDS_RE, '');
  if (!base) base = 'dossier';
  if (longueur && Array.from(base).length > LONGUEUR_MAX) base = couper(base, LONGUEUR_MAX);
  return base;
}

function cheminsDossiers(fichiers, options) {
  const dest = new Map([['', []]]); // chemin d'origine -> segments de destination
  const pris = new Map();           // chemin de destination du parent -> Set des noms pris
  for (const f of fichiers) {
    for (let i = 1; i <= f.dossiers.length; i++) {
      const cle = f.dossiers.slice(0, i).join('/');
      if (dest.has(cle)) continue;
      const parent = dest.get(f.dossiers.slice(0, i - 1).join('/'));
      const cleParent = parent.join('/');
      if (!pris.has(cleParent)) pris.set(cleParent, new Set());
      const noms = pris.get(cleParent);
      const base = nettoyerNomDossier(f.dossiers[i - 1], options);
      let nom = base;
      for (let n = 2; noms.has(nom.toLowerCase()); n++) {
        const suffixe = ` (${n})`;
        nom = (options.longueur ? couper(base, LONGUEUR_MAX - suffixe.length) : base) + suffixe;
      }
      noms.add(nom.toLowerCase());
      dest.set(cle, [...parent, nom]);
    }
  }
  return dest;
}

function attribuerNoms(fichiers, options) {
  const pris = new Map(); // dossier de destination -> Set des noms en minuscules
  const dossiers = options.regrouper ? null : cheminsDossiers(fichiers, options);
  return fichiers.map(f => {
    const dossier = options.regrouper ? [] : dossiers.get(f.dossiers.join('/'));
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
//
// Par le champ « dossier » classique de Chrome (`<input type="file" webkitdirectory>`), pas par
// showDirectoryPicker. Sur un dossier OneDrive ou Google Drive, une bonne partie des fichiers
// sont « en ligne seulement » : l'API File System Access de Chrome les liste mais refuse de les
// ouvrir (NotFoundError), sans demander au service de les télécharger (v2.36.0 et v2.36.1). Le
// champ classique ouvre les fichiers comme n'importe quelle application, au moment de les lire :
// le système les fait alors télécharger, comme pour le Copy-Item du script PowerShell que
// l'outil remplace. Il ne donne qu'une liste de fichiers en lecture : la source ne peut pas être
// modifiée.
//
// webkitRelativePath vaut « Dossier choisi/sous-dossier/fichier.pdf ».
function lireSelection(liste) {
  const resultat = { racine: '', fichiers: [], ignores: 0 };
  for (const fichier of liste) {
    const segments = (fichier.webkitRelativePath || fichier.name).split('/');
    resultat.racine = resultat.racine || segments[0];
    const dossiers = segments.slice(1, -1);
    const nom = segments[segments.length - 1];
    // Fichiers système, et dossiers de travail d'un nettoyage précédent créés dans la source :
    // les reprendre ferait des doublons à chaque passage.
    if ([...dossiers, nom].some(fichierIgnore) || dossiers.some(d => d.startsWith(PREFIXE_DOSSIER_TRAVAIL))) {
      resultat.ignores++;
      continue;
    }
    resultat.fichiers.push({ fichier, dossiers, nom });
  }
  return resultat;
}

function raisonLisible(e) {
  if (e && e.name === 'NotFoundError') return 'introuvable (fichier en ligne seulement non téléchargé, raccourci, ou déplacé depuis le choix du dossier)';
  if (e && e.name === 'NotReadableError') return 'illisible (fichier en ligne seulement non téléchargé, ou ouvert par une autre application)';
  if (e && e.name === 'SecurityError') return 'refusé par Chrome';
  return (e && e.message) || String(e);
}

// Ordre stable et lisible : par dossier, puis par nom, comme dans l'Explorateur ou le Finder.
function trierFichiers(fichiers) {
  const cle = f => [...f.dossiers, f.nom].join('/');
  return fichiers.sort((a, b) => cle(a).localeCompare(cle(b), 'fr', { numeric: true, sensitivity: 'base' }));
}

// ---------- Page ----------

const etat = { racine: '', fichiers: [], ignores: 0, plan: [] };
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

function choisirSource() {
  const champ = $('source-champ');
  champ.value = ''; // choisir deux fois le même dossier relance la lecture
  champ.click();
}

function sourceChoisie() {
  const liste = $('source-champ').files;
  if (!liste || !liste.length) {
    $('source-etat').textContent = 'Aucun fichier dans ce dossier.';
    return;
  }
  compterUsage('nettoyage_source');
  const { racine, fichiers, ignores } = lireSelection(liste);
  etat.racine = racine;
  etat.fichiers = trierFichiers(fichiers);
  etat.ignores = ignores;
  $('source-etat').textContent = `« ${racine} » : ${pluriel(etat.fichiers.length, 'fichier')}`;
  $('carte-options').hidden = false;
  $('carte-copie').hidden = false;
  $('resultat').hidden = true;
  afficherApercu();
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
  const base = `${PREFIXE_DOSSIER_TRAVAIL}${horodatage()}`;
  let nom = base;
  for (let n = 2; await existe(parent, nom); n++) nom = `${base} (${n})`;
  return parent.getDirectoryHandle(nom, { create: true });
}

async function copierFichier(f, racine) {
  let dossier = racine;
  for (const nom of f.dossierDest) dossier = await dossier.getDirectoryHandle(nom, { create: true });
  const cible = await dossier.getFileHandle(f.nomDest, { create: true });
  const ecriture = await cible.createWritable();
  try {
    await ecriture.write(f.fichier); // lecture à ce moment : OneDrive télécharge le fichier s'il le faut
    await ecriture.close();
  } catch (e) {
    await ecriture.abort().catch(() => {});
    throw e;
  }
}

async function copier() {
  if (!etat.fichiers.length) return;
  let parent;
  try {
    parent = await window.showDirectoryPicker({ id: 'dataviso-cctp-travail', mode: 'readwrite', startIn: 'downloads' });
  } catch (e) {
    if (e.name !== 'AbortError') afficherResultat([`Dossier refusé : ${e.message}`], true);
    return;
  }
  // Le dossier de travail peut être créé dans le dossier source, comme le faisait le script
  // PowerShell (_temp_touslesfichiers) : rien d'existant n'y est modifié, seul un dossier neuf
  // s'ajoute, et lireSelection l'ignore si le dossier source est choisi à nouveau.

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
        erreurs.push(`${[...f.dossiers, f.nom].join(' / ')} : ${raisonLisible(e)}`);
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
    `Aucun fichier du dossier source « ${echapper(etat.racine)} » n'a été modifié.`
  ];
  if (erreurs.length) lignes.push('Ces fichiers n\'ont pas été copiés. Dans OneDrive ou Google Drive, rendez le dossier disponible hors connexion (clic droit > « Toujours conserver sur cet appareil »), puis relancez.');
  afficherResultat(lignes.concat(erreurs.map(e => `⚠️ ${echapper(e)}`)), erreurs.length > 0, true);
  afficherActionsDossier(racine.name);
}

// ---------- Ouvrir le dossier créé ----------
// Une page web, même d'extension, ne connaît pas le chemin complet du dossier (File System Access
// ne donne que son nom) et ne peut pas lancer l'Explorateur. Sous Windows, le protocole search-ms:
// l'ouvre sur une recherche, comme le lien « C:\ » des liens d'affaire (content.js) : le nom du
// dossier de travail est horodaté, donc unique, et la recherche sous C:\Users\ (qui contient
// OneDrive, Téléchargements, Documents…) le trouve. Chrome demande d'abord « Ouvrir Explorateur
// Windows ? ». Ailleurs (macOS), le nom se copie, à coller dans la recherche du Finder.
const EST_WINDOWS = /Windows/i.test(navigator.userAgent);
const DOSSIER_RECHERCHE = 'C:\\Users\\';

function urlRechercheDossier(nom) {
  return `search-ms:displayname=${encodeURIComponent(nom)}` +
    `&crumb=location:${encodeURIComponent(DOSSIER_RECHERCHE)}&query=${encodeURIComponent('"' + nom + '"')}`;
}

function afficherActionsDossier(nom) {
  const ligne = document.createElement('div');
  ligne.className = 'actions-dossier';
  if (EST_WINDOWS) {
    const ouvrir = document.createElement('a');
    ouvrir.className = 'btn btn-principal';
    ouvrir.href = urlRechercheDossier(nom); // pas de target : search-ms ouvre l'Explorateur, pas un onglet
    ouvrir.textContent = 'Ouvrir le dossier créé';
    ouvrir.title = 'Ouvre l\'Explorateur Windows sur une recherche du dossier dans C:\\Users';
    ouvrir.addEventListener('click', () => compterUsage('nettoyage_ouvrir_dossier'));
    ligne.appendChild(ouvrir);
  }
  const copier = document.createElement('button');
  copier.type = 'button';
  copier.className = 'btn btn-secondaire';
  copier.textContent = 'Copier le nom du dossier';
  const etatCopie = document.createElement('span');
  etatCopie.className = 'hint';
  etatCopie.setAttribute('role', 'status');
  copier.addEventListener('click', async () => {
    compterUsage('nettoyage_copier_nom');
    try {
      await navigator.clipboard.writeText(nom);
      etatCopie.textContent = EST_WINDOWS ? 'Copié.' : 'Copié : collez-le dans la recherche du Finder (⌘F).';
    } catch {
      etatCopie.textContent = 'Copie refusée par le navigateur.';
    }
  });
  ligne.append(copier, etatCopie);
  if (EST_WINDOWS) {
    const note = document.createElement('p');
    note.className = 'hint';
    note.textContent = 'Chrome demande d\'abord « Ouvrir Explorateur Windows ? ». La recherche peut prendre quelques secondes à trouver un dossier tout juste créé.';
    $('resultat').append(ligne, note);
  } else {
    $('resultat').appendChild(ligne);
  }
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
$('source-champ').addEventListener('change', sourceChoisie);
$('longueur-max').textContent = LONGUEUR_MAX;
$('choisir-source').addEventListener('click', choisirSource);
$('copier').addEventListener('click', copier);
['opt-recu', 'opt-longueur', 'opt-regrouper'].forEach(id => $(id).addEventListener('change', afficherApercu));
