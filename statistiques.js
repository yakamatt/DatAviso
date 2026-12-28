// statistiques.js — page de statistiques du mode administrateur (#119)
//
// Les données viennent du script Apps Script (demande « statistiques » du mode administrateur,
// relayée par background.js qui y joint le code) : des totaux par jour et par semaine, jamais les
// lignes d'un utilisateur. Graphiques en SVG écrits à la main : l'extension n'a aucune dépendance.
// Trois onglets sur les mêmes données : Pilotage (adoption), Fonctions (ce qui sert), Mon tableau
// (blocs au choix, retenus dans `statsTableau`). Deux mesures d'échelles différentes vont dans
// deux graphiques, jamais sur deux axes ; plusieurs couleurs seulement pour des familles d'une
// même mesure (aires empilées, Commun/Personnel).

const SVG_NS = 'http://www.w3.org/2000/svg';
let donnees = null;
// Période affichée : les N derniers jours (7, 30, 90, 365), un jour choisi (#148), ou deux dates
// choisies. Les deux derniers modes lisent `jour`, `debut` et `fin` (« AAAA-MM-JJ »).
let mode = 'jours';
let periode = 30;
let jourChoisi = '', debutChoisi = '', finChoisie = '';
// Numéro de la dernière lecture lancée : une réponse plus ancienne, arrivée après, est ignorée.
let lecture = 0;
// Date de lecture des données affichées : la dernière réponse est gardée (`statsCache`) et montrée
// dès l'ouverture, le temps que le tableau, lent quand il grossit, soit relu.
let lueLe = '';

function compterUsage(cle) {
  chrome.runtime.sendMessage({ type: 'STAT', cle }, () => void chrome.runtime.lastError);
}
compterUsage('admin_statistiques');

const nf = new Intl.NumberFormat('fr-FR');
const fmt = (n) => nf.format(n);

function el(nom, attributs = {}, parent) {
  const e = document.createElementNS(SVG_NS, nom);
  Object.entries(attributs).forEach(([k, v]) => e.setAttribute(k, v));
  if (parent) parent.appendChild(e);
  return e;
}

// Date locale « AAAA-MM-JJ », comme jourLocal() de regles.js.
function jourLocal(d) {
  const n = (x) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${n(d.getMonth() + 1)}-${n(d.getDate())}`;
}
function decaler(iso, n) {
  return jourLocal(new Date(new Date(iso + 'T12:00:00').getTime() + n * 86400000));
}
function ecartJours(debut, fin) {
  return Math.round((new Date(fin + 'T12:00:00') - new Date(debut + 'T12:00:00')) / 86400000);
}
const dateValide = (iso) => /^\d{4}-\d{2}-\d{2}$/.test(iso || '');
function dateLongue(iso) {
  return new Date(iso + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
}
function jourCourt(iso) {
  const [, m, j] = iso.split('-');
  return `${j}/${m}`;
}

// Graduation « ronde » : 1, 2 ou 5 × 10^n, pour 4 lignes de grille environ.
function pasGraduation(max) {
  if (max <= 4) return 1;
  const brut = max / 4;
  const p = Math.pow(10, Math.floor(Math.log10(brut)));
  return [1, 2, 5, 10].map(k => k * p).find(k => k >= brut);
}

// ---------- Infobulle ----------
const infobulle = document.getElementById('infobulle');
function montrerInfobulle(evt, texte) {
  infobulle.textContent = texte;
  infobulle.hidden = false;
  const marge = 12;
  const largeur = infobulle.offsetWidth, hauteur = infobulle.offsetHeight;
  let x = evt.clientX + marge, y = evt.clientY - hauteur - marge;
  if (x + largeur > window.innerWidth - 8) x = evt.clientX - largeur - marge;
  if (y < 8) y = evt.clientY + marge;
  infobulle.style.left = `${x}px`;
  infobulle.style.top = `${y}px`;
}
function cacherInfobulle() { infobulle.hidden = true; }

// Hauteur d'un graphique : la sienne par défaut ; celle que laisse son bloc quand on l'a
// agrandi au coin (le bloc passe en colonne souple et .graphe prend la place restante).
function hauteurGraphe(conteneur, defaut) {
  const bloc = conteneur.closest('.carte');
  return bloc && bloc.style.height ? Math.max(120, Math.floor(conteneur.clientHeight)) : defaut;
}

// Barres verticales ancrées à zéro, extrémité haute arrondie (4 px), 2 px d'écart entre barres.
// La zone de survol couvre toute la hauteur de la colonne : une barre basse reste facile à viser.
// `extras` (facultatif) : `moyenne` et `precedente`, une valeur par barre, tracées en ligne
// (pleine, pointillée) ; `reperes`, [{ i, libelle }], lignes verticales étiquetées.
function barresVerticales(conteneur, points, unite, extras = {}) {
  conteneur.textContent = '';
  if (!points.length || points.every(p => !p.valeur)) {
    conteneur.innerHTML = '<div class="vide">Aucune donnée sur la période.</div>';
    return;
  }
  const L = Math.max(conteneur.clientWidth, 280), H = hauteurGraphe(conteneur, 200);
  const m = { haut: 16, droite: 4, bas: 24, gauche: 36 };
  const l = L - m.gauche - m.droite, h = H - m.haut - m.bas;
  const max = Math.max(...points.map(p => p.valeur), 1);
  const maxTout = Math.max(max, ...(extras.moyenne || []), ...(extras.precedente || []));
  const pas = pasGraduation(maxTout);
  const plafond = Math.ceil(maxTout / pas) * pas;
  const svg = el('svg', { viewBox: `0 0 ${L} ${H}`, role: 'img' }, conteneur);
  for (let v = 0; v <= plafond; v += pas) {
    const y = m.haut + h - (v / plafond) * h;
    el('line', { x1: m.gauche, x2: L - m.droite, y1: y, y2: y, class: v ? 'grille' : 'axe' }, svg);
    el('text', { x: m.gauche - 6, y: y + 4, 'text-anchor': 'end' }, svg).textContent = fmt(v);
  }
  const auMoinsUnChoisi = points.some(p => p.choisi);
  const col = l / points.length;
  const ecart = Math.min(2, col * 0.2);
  const largeur = Math.max(col - ecart, 1);
  // Une étiquette d'abscisse sur n, pour qu'elles ne se chevauchent pas (≈ 44 px chacune).
  const tous = Math.max(1, Math.ceil(44 / col));
  points.forEach((p, i) => {
    const x = m.gauche + i * col + ecart / 2;
    const hb = (p.valeur / plafond) * h;
    const g = el('g', {}, svg);
    const cible = el('rect', { x: m.gauche + i * col, y: m.haut, width: col, height: h, class: 'cible' }, g);
    if (hb > 0) {
      const r = Math.min(4, largeur / 2, hb);
      const y0 = m.haut + h, y1 = y0 - hb;
      el('path', {
        // Un jour choisi parmi ses voisins : les voisins sont estompés, la série garde sa couleur.
        class: auMoinsUnChoisi && !p.choisi ? 'barre attenue' : 'barre',
        d: `M${x},${y0} V${y1 + r} Q${x},${y1} ${x + r},${y1} H${x + largeur - r} Q${x + largeur},${y1} ${x + largeur},${y1 + r} V${y0} Z`
      }, g);
    }
    if (i % tous === 0) {
      el('text', { x: m.gauche + i * col + col / 2, y: H - 6, 'text-anchor': 'middle' }, svg).textContent = p.court;
    }
    cible.addEventListener('mousemove', (e) => { g.classList.add('survol'); montrerInfobulle(e, `${p.libelle} : ${fmt(p.valeur)} ${unite}${p.detail || ''}`); });
    cible.addEventListener('mouseleave', () => { g.classList.remove('survol'); cacherInfobulle(); });
  });
  const xc = (i) => m.gauche + i * col + col / 2, yv = (v) => m.haut + h - (v / plafond) * h;
  const trace = (vals, classe) => el('path', { class: classe, d: vals.map((v, i) => `${i ? 'L' : 'M'}${xc(i).toFixed(1)},${yv(v).toFixed(1)}`).join(' ') }, svg);
  if (extras.precedente) trace(extras.precedente, 'ligne precedente');
  if (extras.moyenne) trace(extras.moyenne, 'ligne');
  let dernierRepere = -Infinity;
  (extras.reperes || []).forEach(r => {
    // Deux repères trop proches se chevaucheraient : le second est omis.
    if (xc(r.i) - dernierRepere < 56) return;
    dernierRepere = xc(r.i);
    el('line', { x1: xc(r.i), x2: xc(r.i), y1: m.haut - 4, y2: m.haut + h, class: 'repere' }, svg);
    el('text', { x: xc(r.i) + 3, y: m.haut - 6, class: 'repere-texte' }, svg).textContent = r.libelle;
  });
  // Le maximum seul est étiqueté sur la barre : le reste se lit au survol.
  const iMax = points.findIndex(p => p.valeur === max);
  if (iMax >= 0) {
    el('text', {
      x: m.gauche + iMax * col + col / 2, y: m.haut + h - (max / plafond) * h - 4,
      'text-anchor': 'middle', class: 'valeur-barre'
    }, svg).textContent = fmt(max);
  }
}

// Barres horizontales triées, libellé à gauche et valeur en bout de barre.
function barresHorizontales(conteneur, items, unite) {
  conteneur.textContent = '';
  const visibles = items.filter(i => i.valeur > 0);
  if (!visibles.length) {
    conteneur.innerHTML = '<div class="vide">Aucune donnée.</div>';
    return;
  }
  const L = Math.max(conteneur.clientWidth, 280);
  const ligne = 26, epaisseur = 14;
  const gauche = Math.min(240, L * 0.45), droite = items.some(i => i.note) ? 110 : 48;
  const H = visibles.length * ligne + 4;
  const max = Math.max(...visibles.map(i => i.valeur));
  const svg = el('svg', { viewBox: `0 0 ${L} ${H}`, role: 'img' }, conteneur);
  visibles.forEach((it, k) => {
    const y = k * ligne + (ligne - epaisseur) / 2;
    const w = Math.max((it.valeur / max) * (L - gauche - droite), 2);
    const g = el('g', {}, svg);
    const cible = el('rect', { x: 0, y: k * ligne, width: L, height: ligne, class: 'cible' }, g);
    const r = Math.min(4, w / 2);
    el('path', {
      class: 'barre',
      d: `M${gauche},${y} H${gauche + w - r} Q${gauche + w},${y} ${gauche + w},${y + r} V${y + epaisseur - r} Q${gauche + w},${y + epaisseur} ${gauche + w - r},${y + epaisseur} H${gauche} Z`
    }, g);
    const lib = el('text', { x: gauche - 8, y: y + epaisseur - 3, 'text-anchor': 'end' }, svg);
    // Coupé à la place disponible (≈ 6 px par caractère en 11 px) ; l'infobulle donne le libellé entier.
    const maxCar = Math.max(8, Math.floor((gauche - 10) / 6));
    lib.textContent = it.libelle.length > maxCar ? it.libelle.slice(0, maxCar - 1) + '…' : it.libelle;
    el('text', { x: gauche + w + 6, y: y + epaisseur - 3, class: 'valeur-barre' }, svg).textContent = fmt(it.valeur) + (it.note || '');
    cible.addEventListener('mousemove', (e) => { g.classList.add('survol'); montrerInfobulle(e, `${it.libelle} : ${fmt(it.valeur)} ${unite}`); });
    cible.addEventListener('mouseleave', () => { g.classList.remove('survol'); cacherInfobulle(); });
  });
}

// Barres verticales empilées : une couche par série (`couleur` : une valeur CSS), même axe que
// barresVerticales, et mêmes `extras.moyenne` / `extras.precedente` (ligne pleine, pointillée).
// Le survol d'une colonne donne le total et le détail.
function barresEmpilees(conteneur, points, series, unite, extras = {}) {
  conteneur.textContent = '';
  const totaux = points.map((_, i) => series.reduce((t, s) => t + s.valeurs[i], 0));
  if (!points.length || totaux.every(t => !t)) {
    conteneur.innerHTML = '<div class="vide">Aucune donnée sur la période.</div>';
    return;
  }
  const L = Math.max(conteneur.clientWidth, 280), H = hauteurGraphe(conteneur, 200);
  const m = { haut: 16, droite: 4, bas: 24, gauche: 36 };
  const l = L - m.gauche - m.droite, h = H - m.haut - m.bas;
  const max = Math.max(...totaux, 1, ...(extras.moyenne || []), ...(extras.precedente || []));
  const pas = pasGraduation(max), plafond = Math.ceil(max / pas) * pas;
  const svg = el('svg', { viewBox: `0 0 ${L} ${H}`, role: 'img' }, conteneur);
  for (let v = 0; v <= plafond; v += pas) {
    const y = m.haut + h - (v / plafond) * h;
    el('line', { x1: m.gauche, x2: L - m.droite, y1: y, y2: y, class: v ? 'grille' : 'axe' }, svg);
    el('text', { x: m.gauche - 6, y: y + 4, 'text-anchor': 'end' }, svg).textContent = fmt(v);
  }
  const col = l / points.length, ecart = Math.min(2, col * 0.2), largeur = Math.max(col - ecart, 1);
  const tous = Math.max(1, Math.ceil(44 / col));
  points.forEach((p, i) => {
    const x = m.gauche + i * col + ecart / 2;
    let base = m.haut + h;
    series.forEach(s => {
      const hb = s.valeurs[i] / plafond * h;
      if (hb > 0) el('rect', { x, y: base - hb, width: largeur, height: hb, class: 'couche', style: `fill:${s.couleur}` }, svg);
      base -= hb;
    });
    if (i % tous === 0) el('text', { x: m.gauche + i * col + col / 2, y: H - 6, 'text-anchor': 'middle' }, svg).textContent = p.court;
    const cible = el('rect', { x: m.gauche + i * col, y: m.haut, width: col, height: h, class: 'cible' }, svg);
    cible.addEventListener('mousemove', (e) => montrerInfobulle(e, `${p.libelle} : ${fmt(totaux[i])} ${unite}${p.detail || ''}\n` + series.slice().reverse()
      .filter(s => s.valeurs[i]).map(s => `${s.libelle} : ${fmt(s.valeurs[i])}`).join('\n')));
    cible.addEventListener('mouseleave', cacherInfobulle);
  });
  const xc = (i) => m.gauche + i * col + col / 2, yv = (v) => m.haut + h - (v / plafond) * h;
  const trace = (vals, classe) => el('path', { class: classe, d: vals.map((v, i) => `${i ? 'L' : 'M'}${xc(i).toFixed(1)},${yv(v).toFixed(1)}`).join(' ') }, svg);
  if (extras.precedente) trace(extras.precedente, 'ligne precedente');
  if (extras.moyenne) trace(extras.moyenne, 'ligne');
}

// Versions groupées par x.y (les correctifs d'une même version ne font qu'une couche) : les 4
// plus récentes vues, le reste en « plus anciennes ». `parPoint` : un { version: postes } par point.
function seriesVersions(parPoint) {
  const parMineure = parPoint.map(v => {
    const m = {};
    Object.entries(v || {}).forEach(([version, n]) => { m[mineure(version)] = (m[mineure(version)] || 0) + n; });
    return m;
  });
  const toutes = [...new Set(parMineure.flatMap(m => Object.keys(m)))].sort(compareVersions);
  const recentes = toutes.slice(-4), anciennes = toutes.slice(0, -4);
  return (anciennes.length ? [{ libelle: 'plus anciennes', couleur: 'var(--version-0)', valeurs: parMineure.map(m => anciennes.reduce((t, v) => t + (m[v] || 0), 0)) }] : [])
    .concat(recentes.map((v, i) => ({ libelle: `v${v}`, couleur: `var(--version-${5 - recentes.length + i})`, valeurs: parMineure.map(m => m[v] || 0) })));
}

function legende(zone, series) {
  zone.textContent = '';
  series.slice().reverse().forEach(s => {
    const span = document.createElement('span');
    span.innerHTML = '<i class="pastille"></i>';
    span.firstChild.style.background = s.couleur;
    span.append(s.libelle);
    zone.appendChild(span);
  });
}

// Courbe sans axe, pour une tuile.
function sparkline(valeurs, largeur = 96, hauteur = 28) {
  const svg = el('svg', { viewBox: `0 0 ${largeur} ${hauteur}`, width: largeur, height: hauteur, 'aria-hidden': 'true', class: 'spark' });
  if (valeurs.length < 2) return svg;
  const min = Math.min(...valeurs), max = Math.max(...valeurs), e = max - min || 1;
  el('path', {
    d: valeurs.map((v, i) => `${i ? 'L' : 'M'}${(i * (largeur - 2) / (valeurs.length - 1) + 1).toFixed(1)},${(hauteur - 2 - (v - min) / e * (hauteur - 4)).toFixed(1)}`).join(' ')
  }, svg);
  return svg;
}

// Aires empilées, une couleur par série (`couleur` : une valeur CSS). `pourcent` ramène chaque
// colonne à 100 %. Le survol d'une colonne donne le détail de toutes les séries.
function airesEmpilees(conteneur, series, abscisses, unite, pourcent = false) {
  conteneur.textContent = '';
  const n = abscisses.length;
  const totaux = abscisses.map((_, i) => series.reduce((t, s) => t + s.valeurs[i], 0));
  if (n < 2 || totaux.every(t => !t)) {
    conteneur.innerHTML = '<div class="vide">Aucune donnée sur la période.</div>';
    return;
  }
  const L = Math.max(conteneur.clientWidth, 280), H = hauteurGraphe(conteneur, 220);
  const m = { haut: 12, droite: 8, bas: 24, gauche: 40 };
  const l = L - m.gauche - m.droite, h = H - m.haut - m.bas;
  const val = (s, i) => (pourcent ? (totaux[i] ? s.valeurs[i] / totaux[i] * 100 : 0) : s.valeurs[i]);
  const max = pourcent ? 100 : Math.max(...totaux, 1);
  const pas = pourcent ? 25 : pasGraduation(max);
  const plafond = Math.ceil(max / pas) * pas;
  const x = (i) => m.gauche + i * l / (n - 1), y = (v) => m.haut + h - v / plafond * h;
  const svg = el('svg', { viewBox: `0 0 ${L} ${H}`, role: 'img' }, conteneur);
  for (let v = 0; v <= plafond; v += pas) {
    el('line', { x1: m.gauche, x2: L - m.droite, y1: y(v), y2: y(v), class: v ? 'grille' : 'axe' }, svg);
    el('text', { x: m.gauche - 6, y: y(v) + 4, 'text-anchor': 'end' }, svg).textContent = pourcent ? `${v} %` : fmt(v);
  }
  let bas = abscisses.map(() => 0);
  series.forEach(s => {
    const haut = bas.map((b, i) => b + val(s, i));
    const d = haut.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ') + ' ' +
      bas.map((v, i) => `L${x(n - 1 - i).toFixed(1)},${y(bas[n - 1 - i]).toFixed(1)}`).join(' ') + ' Z';
    el('path', { d, class: 'aire', style: `fill:${s.couleur}` }, svg);
    bas = haut;
  });
  const tous = Math.max(1, Math.ceil(56 / (l / (n - 1))));
  abscisses.forEach((a, i) => {
    if (i % tous === 0) el('text', { x: x(i), y: H - 6, 'text-anchor': 'middle' }, svg).textContent = a.court;
    const largeur = l / (n - 1);
    const cible = el('rect', { x: x(i) - largeur / 2, y: m.haut, width: largeur, height: h, class: 'cible' }, svg);
    cible.addEventListener('mousemove', (e) => montrerInfobulle(e, `${a.libelle}\n` + series.slice().reverse()
      .map(s => `${s.libelle} : ${pourcent ? Math.round(val(s, i)) + ' %' : fmt(s.valeurs[i]) + ' ' + unite}`).join('\n')));
    cible.addEventListener('mouseleave', cacherInfobulle);
  });
}

// ---------- Familles de fonctions ----------
// Regroupement des clés de STATS_CLES pour l'onglet Fonctions ; la première règle qui convient
// l'emporte, la dernière prend tout le reste.
const FAMILLES = [
  ['clausiers', 'Clausiers', (c) => /^(clavier_|clausier_|aviso_(commun|perso|crayon|plus))/.test(c)],
  ['reglementaires', 'Liens réglementaires', (c) => c === 'aviso_sitesecurite' || c === 'aviso_legifrance'],
  ['affaire', 'Liens d\'affaire', (c) => c.startsWith('lien_') || c === 'parametres_plans_affaires'],
  ['avis', 'Avis et relecture', (c) => /^aviso_(avis|conformite|relecture|filtre_avis|corbeille|annuler)$/.test(c)],
  ['ai', 'DatAviso AI', (c) => c === 'aviso_dataviso' || c === 'import_dataviso'],
  ['cctp', 'Nettoyage CCTP', (c) => c.startsWith('nettoyage_') || c === 'provisoires_tout_supprimer'],
  ['reglages', 'Réglages', (c) => c.startsWith('reglage_')],
  ['autres', 'Pages et administration', () => true]
];
const familleDe = (cle) => FAMILLES.find(f => f[2](cle))[0];
const couleurFamille = (k) => `var(--fam-${k})`;
const CLES_COMMUN = ['clavier_commun', 'aviso_commun'], CLES_PERSO = ['clavier_perso', 'aviso_perso'];

// ---------- Réglages de « Mon tableau » (storage.local, ce poste seulement) ----------
const BLOCS = [
  ['indicateurs', 'Indicateurs clés'], ['alertes', 'À surveiller'], ['objectifs', 'Objectifs'],
  ['migration', 'Migration des versions'], ['cohortes', 'Fidélité par cohorte'],
  ['versions', 'Versions en service'], ['principales', 'Fonctions principales']
];
const DISPOSITIONS = {
  matin: ['indicateurs', 'alertes', 'principales'],
  mois: ['indicateurs', 'objectifs', 'migration', 'cohortes', 'principales'],
  tout: BLOCS.map(b => b[0])
};
const OBJECTIFS = [
  ['commun', 'Part du Clausier Commun', 60], ['activite', 'Taux d\'activité', 80],
  ['aJour', 'Postes à la dernière version', 90], ['perso', 'Clausier Personnel commencé', 70]
];
let tableau = { blocs: Object.fromEntries(BLOCS.map(b => [b[0], true])), objectifs: Object.fromEntries(OBJECTIFS.map(o => [o[0], o[2]])) };
let onglet = 'pilotage', famille = 'toutes', tri = 'total';
let comparer = true;
// « Masquer les administrateurs » : retenu sur ce poste (storage.local), appliqué par le script.
let sansAdmin = false;

// ---------- Rendu ----------
// Bornes de la période affichée, quel que soit le mode.
function bornes(aujourdhui) {
  if (mode === 'jour' && dateValide(jourChoisi)) return { debut: jourChoisi, fin: jourChoisi };
  if (mode === 'intervalle' && dateValide(debutChoisi) && dateValide(finChoisie)) {
    return debutChoisi <= finChoisie ? { debut: debutChoisi, fin: finChoisie } : { debut: finChoisie, fin: debutChoisi };
  }
  return { debut: decaler(aujourdhui, -(periode - 1)), fin: aujourdhui };
}

// Postes et utilisateurs DISTINCTS : la somme des jours compterait un même poste autant de fois
// qu'il a servi. Le tableau les calcule (périodes fixes, jour ou intervalle demandés), avec ceux
// de l'entonnoir et de la période précédente (`precedente`). Face à un script resté à la version
// précédente, ce qui manque s'affiche « — », et un seul jour se lit encore sur sa ligne.
function tuilesPeriode(d, jours, debut, fin) {
  if (mode === 'jours') return (d.periodes || {})[periode] || { installes: 0, actifs: 0, nouveaux: 0 };
  const i = d.intervalle;
  if (i && i.debut === debut && i.fin === fin) return i;
  if (debut === fin) {
    const j = jours[0] || {};
    return { installes: j.installes || 0, actifs: j.actifs || 0, nouveaux: j.nouveaux || 0 };
  }
  // Réponse pas encore arrivée (null) ou script resté à la version précédente (undefined).
  const absent = d.intervalle === null ? '…' : '—';
  return { installes: absent, actifs: absent, nouveaux: jours.reduce((t, j) => t + (j.nouveaux || 0), 0) };
}

// Totaux par clé entre deux dates incluses.
function totauxEntre(d, debut, fin) {
  const t = {};
  (d.jours || []).forEach(j => {
    if (j.date < debut || j.date > fin) return;
    Object.entries(j.totaux || {}).forEach(([k, n]) => { t[k] = (t[k] || 0) + n; });
  });
  return t;
}
const somme = (t, cles) => cles.reduce((s, c) => s + (t[c] || 0), 0);
const total = (t) => Object.values(t).reduce((a, b) => a + b, 0);
const pourcent = (a, b) => (b ? Math.round(a / b * 100) : 0);

// Écart affiché sous un chiffre : en valeur, en % ou en points.
function ecart(actuel, avant, unite = '') {
  if (typeof actuel !== 'number' || typeof avant !== 'number') return null;
  let n = actuel - avant;
  if (unite === '%') { if (!avant) return null; n = Math.round(n / avant * 100); }
  const texte = (n > 0 ? '+' : n < 0 ? '−' : '±') + fmt(Math.abs(n)) + (unite === '%' ? ' %' : unite === 'pts' ? ' pts' : '');
  return { texte, sens: n > 0 ? 'hausse' : n < 0 ? 'baisse' : 'stable' };
}

// Semaines (lundi, clé « AAAA-MM-JJ ») qui finissent avec `fin`, et le total de clés de chacune.
function semainesJusqua(d, fin, nb) {
  return (d.semaines || []).filter(s => s.cle <= fin).slice(-nb).map(s => ({
    ...s, court: jourCourt(s.cle), totaux: totauxEntre(d, s.cle, decaler(s.cle, 6))
  }));
}

function tuile(zone, valeur, libelle, aide, delta, spark) {
  const t = document.createElement('div');
  t.className = 'tuile';
  t.title = valeur === '—'
    ? `${aide}. Ce nombre est calculé par le script du tableau : recopier Code.gs et le redéployer en « Nouvelle version ».`
    : aide;
  t.innerHTML = '<div class="libelle"></div><div class="ligne-valeur"><div class="valeur"></div></div><div class="ecart"></div>';
  t.querySelector('.libelle').textContent = libelle;
  t.querySelector('.valeur').textContent = typeof valeur === 'number' ? fmt(valeur) : valeur;
  if (spark && spark.length > 1) t.querySelector('.ligne-valeur').appendChild(sparkline(spark));
  if (delta) {
    t.querySelector('.ecart').textContent = `${delta.texte} vs période préc.`;
    t.querySelector('.ecart').classList.add(delta.sens);
  }
  zone.appendChild(t);
}

// Tout ce que les onglets partagent : période, totaux, postes distincts, période précédente.
function contexte() {
  const d = donnees;
  const aujourdhui = d.aujourdhui || jourLocal(new Date());
  const { debut, fin } = bornes(aujourdhui);
  const nbJours = ecartJours(debut, fin) + 1;
  const jours = (d.jours || []).filter(j => j.date >= debut && j.date <= fin);
  const prec = { debut: decaler(debut, -nbJours), fin: decaler(debut, -1) };
  const totaux = totauxEntre(d, debut, fin), totauxPrec = totauxEntre(d, prec.debut, prec.fin);
  const p = tuilesPeriode(d, jours, debut, fin);
  const pp = p.precedente || (debut === fin ? (d.jours || []).find(j => j.date === prec.fin) || {} : {});
  return { d, aujourdhui, debut, fin, nbJours, jours, prec, totaux, totauxPrec, p, pp };
}

function rendre() {
  if (!donnees) return;
  const c = contexte();
  document.getElementById('periode-affichee').textContent = c.debut === c.fin
    ? `Le ${dateLongue(c.debut)}`
    : `Du ${dateLongue(c.debut)} au ${dateLongue(c.fin)} (${fmt(c.nbJours)} jours)`;
  if (onglet === 'pilotage') rendrePilotage(c);
  else if (onglet === 'fonctions') rendreFonctions(c);
  else rendreTableau(c);
}

// ---------- Onglet Pilotage ----------
function rendrePilotage(c) {
  const { d, aujourdhui, debut, fin, nbJours, p, pp, totaux, totauxPrec } = c;
  const usages = total(totaux);
  const semaines = semainesJusqua(d, fin, 12);
  const taux = typeof p.actifs === 'number' && p.installes ? pourcent(p.actifs, p.installes) : '—';
  const tauxPrec = typeof pp.actifs === 'number' && pp.installes ? pourcent(pp.actifs, pp.installes) : null;
  const zone = document.getElementById('tuiles');
  zone.textContent = '';
  tuile(zone, p.installes, 'postes en service', 'Extension ouverte au moins un jour de la période', ecart(p.installes, pp.installes), semaines.map(s => s.installes));
  tuile(zone, p.actifs, 'utilisateurs actifs', 'Au moins une fonction utilisée dans la période', ecart(p.actifs, pp.actifs), semaines.map(s => s.actifs));
  tuile(zone, typeof taux === 'number' ? `${taux} %` : taux, 'taux d\'activité', 'Utilisateurs actifs parmi les postes en service',
    ecart(taux, tauxPrec, 'pts'), semaines.map(s => pourcent(s.actifs, s.installes)));
  tuile(zone, p.nouveaux, 'nouvelles installations', 'Premier envoi de statistiques dans la période', ecart(p.nouveaux, pp.nouveaux), semaines.map(s => s.nouveaux));
  tuile(zone, usages, 'utilisations', 'Total des fonctions comptées', ecart(usages, total(totauxPrec), '%'), semaines.map(s => total(s.totaux)));

  // Utilisations : par jour jusqu'à 90 jours, par semaine au-delà (365 barres seraient illisibles).
  // Un jour seul ferait une barre unique : il est montré parmi les 13 jours qui le précèdent.
  // Moyenne glissante sur 7 jours (4 semaines) ; la période précédente est décalée d'autant.
  const parJour = {};
  (d.jours || []).forEach(j => { parJour[j.date] = total(j.totaux || {}); });
  const titre = document.getElementById('titre-usage');
  let points, moyenne, precedente;
  if (nbJours <= 90) {
    const premier = debut === fin ? decaler(fin, -13) : debut;
    const n = ecartJours(premier, fin) + 1;
    const moy = (iso) => { let t = 0; for (let k = 0; k < 7; k++) t += parJour[decaler(iso, -k)] || 0; return t / 7; };
    points = [];
    for (let iso = premier; iso <= fin; iso = decaler(iso, 1)) {
      const date = new Date(iso + 'T12:00:00');
      points.push({
        iso, court: jourCourt(iso), choisi: debut === fin && iso === fin, valeur: parJour[iso] || 0,
        libelle: date.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }),
        detail: ` (moyenne 7 j : ${fmt(Math.round(moy(iso)))})`
      });
    }
    moyenne = points.map(pt => moy(pt.iso));
    precedente = points.map(pt => moy(decaler(pt.iso, -n)));
    titre.textContent = debut === fin ? 'Utilisations par jour, le jour choisi et les 13 précédents' : 'Utilisations par jour';
  } else {
    // Semaines touchées par la période ; seuls les jours de la période y sont comptés.
    const semainesP = (d.semaines || []).filter(s => s.cle >= decaler(debut, -6) && s.cle <= fin);
    const semaineEntiere = (cle) => { let t = 0; for (let k = 0; k < 7; k++) t += parJour[decaler(cle, k)] || 0; return t; };
    const moy = (cle) => { let t = 0; for (let k = 0; k < 4; k++) t += semaineEntiere(decaler(cle, -7 * k)); return t / 4; };
    points = semainesP.map(s => {
      const finSemaine = decaler(s.cle, 6);
      const v = Object.keys(parJour).filter(k => k >= s.cle && k <= finSemaine && k >= debut && k <= fin)
        .reduce((t, k) => t + parJour[k], 0);
      return { iso: s.cle, court: jourCourt(s.cle), libelle: s.libelle, valeur: v };
    });
    moyenne = points.map(pt => moy(pt.iso));
    precedente = points.map(pt => moy(decaler(pt.iso, -7 * points.length)));
    titre.textContent = 'Utilisations par semaine';
  }
  // Repères : première apparition des versions x.y.0, dans la fenêtre affichée.
  const pas = nbJours <= 90 ? 1 : 7;
  const reperes = Object.entries(d.apparition || {})
    .filter(([v, iso]) => /^\d+\.\d+\.0$/.test(v) && iso >= points[0].iso && iso <= decaler(points[points.length - 1].iso, pas - 1))
    .sort((a, b) => a[1].localeCompare(b[1]))
    .map(([v, iso]) => ({ i: Math.floor(ecartJours(points[0].iso, iso) / pas), libelle: `v${v.replace(/\.0$/, '')}` }));
  barresVerticales(document.getElementById('graphe-usage'), points, 'utilisations',
    { moyenne, precedente: comparer ? precedente : null, reperes });

  // Postes en service, mêmes colonnes que les utilisations, découpés par version. Par semaine,
  // les postes distincts de la semaine (le script les compte), pas la somme des jours.
  // Même principe pour les utilisateurs actifs (au moins une fonction utilisée).
  const unite = nbJours <= 90 ? 'jour' : 'semaine';
  [['versions', 'postes', 'Postes en service'], ['versionsActifs', 'actifs', 'Utilisateurs actifs']].forEach(([champ, id, titreBloc]) => {
    const parDate = {};
    (nbJours <= 90 ? (d.jours || []).map(j => [j.date, j[champ]]) : (d.semaines || []).map(s => [s.cle, s[champ]]))
      .forEach(([date, v]) => { parDate[date] = v; });
    document.getElementById(`titre-${id}`).textContent = `${titreBloc} par version, par ${unite}`;
    const zone = document.getElementById(`graphe-${id}`);
    if (!(d.jours || []).some(j => j[champ])) {
      zone.innerHTML = '<div class="vide">Calculé par le script du tableau : recopier Code.gs et le redéployer en « Nouvelle version ».</div>';
      document.getElementById(`legende-${id}`).textContent = '';
      return;
    }
    const series = seriesVersions(points.map(pt => parDate[pt.iso]));
    // Comme pour les utilisations : moyenne glissante sur 7 jours (4 semaines), et la période
    // précédente décalée d'autant de colonnes.
    const tot = (date) => Object.values(parDate[date] || {}).reduce((a, b) => a + b, 0);
    const [n, pasCol, libMoy] = nbJours <= 90 ? [7, 1, '7 j'] : [4, 7, '4 sem.'];
    const moy = (iso) => { let t = 0; for (let k = 0; k < n; k++) t += tot(decaler(iso, -pasCol * k)); return t / n; };
    const pts = points.map(pt => ({ ...pt, detail: ` (moyenne ${libMoy} : ${fmt(Math.round(moy(pt.iso)))})` }));
    barresEmpilees(zone, pts, series, id === 'postes' ? 'postes' : 'utilisateurs actifs', {
      moyenne: pts.map(pt => moy(pt.iso)),
      precedente: comparer ? pts.map(pt => moy(decaler(pt.iso, -pasCol * pts.length))) : null
    });
    legende(document.getElementById(`legende-${id}`), series);
  });

  // Clausier Commun : état au dernier jour de chaque colonne (dernier point de d.clausier à
  // cette date ; le premier, jour '', est l'état d'avant tout évènement historisé).
  const zoneClausier = document.getElementById('graphe-clausier');
  if (!Array.isArray(d.clausier)) {
    zoneClausier.innerHTML = '<div class="vide">Calculé par le script du tableau : recopier Code.gs et le redéployer en « Nouvelle version ».</div>';
    document.getElementById('legende-clausier').textContent = '';
  } else {
    const etat = (iso) => d.clausier.filter(c => c[0] <= iso).pop() || [iso, 0, 0];
    const etats = points.map(pt => etat(nbJours <= 90 ? pt.iso : [decaler(pt.iso, 6), aujourdhui].sort()[0]));
    // Aires empilées : modifiés en bas, jamais modifiés au-dessus ; le haut de la pile est le total.
    const seriesClausier = [
      { libelle: 'Modifiés au moins une fois', couleur: 'var(--fam-avis)', valeurs: etats.map(e => e[2]) },
      { libelle: 'Jamais modifiés', couleur: 'var(--accent)', valeurs: etats.map(e => e[1] - e[2]) }
    ];
    airesEmpilees(zoneClausier, seriesClausier, points, 'snippets');
    legende(document.getElementById('legende-clausier'), seriesClausier);
  }

  // Revues : décisions par jour, ou par semaine au-delà de 90 jours (jours de la période seulement),
  // sur les mêmes colonnes que les utilisations.
  document.getElementById('titre-revues').textContent = `Revues du Clausier Commun, par ${unite}`;
  const zoneRevues = document.getElementById('graphe-revues');
  if (!d.revues) {
    zoneRevues.innerHTML = '<div class="vide">Calculé par le script du tableau : recopier Code.gs et le redéployer en « Nouvelle version ».</div>';
    document.getElementById('legende-revues').textContent = '';
  } else {
    const decisions = (decision) => points.map(pt => Object.entries(d.revues)
      .filter(([jour]) => jour >= pt.iso && jour <= decaler(pt.iso, nbJours <= 90 ? 0 : 6) && (nbJours <= 90 || (jour >= debut && jour <= fin)))
      .reduce((t, [, r]) => t + (r[decision] || 0), 0));
    const seriesRevues = [
      { libelle: 'Adoptées', couleur: 'var(--accent)', valeurs: decisions('Adopter') },
      { libelle: 'Ignorées', couleur: 'var(--fam-reglages)', valeurs: decisions('Ignorer') }
    ];
    barresEmpilees(zoneRevues, points, seriesRevues, 'décisions');
    legende(document.getElementById('legende-revues'), seriesRevues);
  }

  // Commun ou Personnel, sur 12 semaines, et la part du Commun sur la période.
  const commun = somme(totaux, CLES_COMMUN), perso = somme(totaux, CLES_PERSO);
  const part = pourcent(commun, commun + perso);
  const partPrec = pourcent(somme(totauxPrec, CLES_COMMUN), somme(totauxPrec, CLES_COMMUN) + somme(totauxPrec, CLES_PERSO));
  const delta = commun + perso && somme(totauxPrec, CLES_COMMUN) + somme(totauxPrec, CLES_PERSO) ? ecart(part, partPrec, 'pts') : null;
  const zonePart = document.getElementById('part-commun');
  zonePart.innerHTML = '<b></b> <span></span>';
  zonePart.firstChild.textContent = commun + perso ? `${part} %` : '—';
  zonePart.lastChild.textContent = commun + perso ? `du Commun sur la période${delta ? `, ${delta.texte} vs période préc.` : ''}` : 'aucune insertion sur la période';
  partageCommun(document.getElementById('graphe-partage'), semaines, tableau.objectifs.commun);

  // Entonnoir : le script le calcule pour la période ; absent d'un script plus ancien.
  const ent = document.getElementById('entonnoir');
  ent.textContent = '';
  if (typeof p.commun !== 'number') {
    ent.innerHTML = '<div class="vide"></div>';
    ent.firstChild.textContent = p.installes === '…' ? 'Lecture…'
      : 'Calculé par le script du tableau : recopier Code.gs et le redéployer en « Nouvelle version ».';
  } else {
    const etapes = [['Postes en service', p.installes, 'commun'], ['Actifs sur la période', p.actifs, 'commun'],
      ['Clausier Commun utilisé', p.commun, 'commun'], ['Clausier Personnel commencé', p.perso, 'perso'], ['DatAviso AI utilisé', p.ai, 'ai']];
    etapes.forEach(([libelle, v, classe], k) => {
      const ligne = document.createElement('div');
      ligne.className = 'marche';
      ligne.innerHTML = '<span class="nom"></span><span class="jauge"><span></span></span><span class="nombre"></span>';
      ligne.querySelector('.nom').textContent = libelle;
      ligne.querySelector('.jauge span').style.width = `${pourcent(v, p.installes)}%`;
      ligne.querySelector('.jauge span').className = classe;
      ligne.querySelector('.nombre').textContent = fmt(v);
      ent.appendChild(ligne);
      // Les trois dernières étapes ne s'enchaînent pas : seule la perte des actifs a un sens.
      if (k === 0 && v) {
        const perte = document.createElement('div');
        perte.className = 'perte';
        perte.textContent = `${100 - pourcent(p.actifs, v)} % des postes n'ont rien utilisé`;
        ent.appendChild(perte);
      }
    });
  }
  calendrier(document.getElementById('graphe-calendrier'), d, fin);
}

function partageCommun(conteneur, semaines, objectif) {
  conteneur.textContent = '';
  const pts = semaines.map(s => ({ s, c: somme(s.totaux, CLES_COMMUN), p: somme(s.totaux, CLES_PERSO) }));
  if (pts.every(x => !x.c && !x.p)) {
    conteneur.innerHTML = '<div class="vide">Aucune insertion sur ces semaines.</div>';
    return;
  }
  const L = Math.max(conteneur.clientWidth, 280), H = hauteurGraphe(conteneur, 170), m = { haut: 6, bas: 22, gauche: 36 };
  const h = H - m.haut - m.bas, col = (L - m.gauche) / pts.length, largeur = Math.max(col - 6, 2);
  const svg = el('svg', { viewBox: `0 0 ${L} ${H}`, role: 'img' }, conteneur);
  const y = (pc) => m.haut + h - pc / 100 * h;
  [0, 50, 100].forEach(v => { el('text', { x: m.gauche - 6, y: y(v) + 4, 'text-anchor': 'end' }, svg).textContent = `${v} %`; });
  pts.forEach((x, i) => {
    const t = x.c + x.p, X = m.gauche + i * col + 3;
    const g = el('g', {}, svg);
    if (t) {
      const pc = x.c / t * 100;
      el('rect', { x: X, y: m.haut, width: largeur, height: Math.max(h - pc / 100 * h - 1, 0), rx: 3, class: 'perso' }, g);
      el('rect', { x: X, y: y(pc), width: largeur, height: pc / 100 * h, rx: 3, class: 'commun' }, g);
    }
    if (i % Math.max(1, Math.ceil(44 / col)) === 0) el('text', { x: X + largeur / 2, y: H - 6, 'text-anchor': 'middle' }, svg).textContent = x.s.court;
    const cible = el('rect', { x: m.gauche + i * col, y: 0, width: col, height: H, class: 'cible' }, g);
    cible.addEventListener('mousemove', (e) => montrerInfobulle(e, t
      ? `${x.s.libelle}\nCommun : ${fmt(x.c)} (${pourcent(x.c, t)} %)\nPersonnel : ${fmt(x.p)}`
      : `${x.s.libelle} : aucune insertion`));
    cible.addEventListener('mouseleave', cacherInfobulle);
  });
  el('line', { x1: m.gauche, x2: L, y1: y(objectif), y2: y(objectif), class: 'objectif' }, svg);
}

// 13 semaines (lundi → dimanche) qui finissent avec la semaine de `fin` ; teinte selon le nombre
// d'utilisateurs actifs du jour.
function calendrier(conteneur, d, fin) {
  conteneur.textContent = '';
  const actifs = {};
  (d.jours || []).forEach(j => { actifs[j.date] = j.actifs || 0; });
  const lundi = decaler(fin, -((new Date(fin + 'T12:00:00').getDay() + 6) % 7));
  const premier = decaler(lundi, -7 * 12);
  let max = 1;
  for (let k = 0; k < 91; k++) max = Math.max(max, actifs[decaler(premier, k)] || 0);
  const L = Math.max(conteneur.clientWidth, 280), gauche = 34;
  // Hauteur des cases : 18 px au plus, ou ce que permet un bloc agrandi.
  const libre = hauteurGraphe(conteneur, 0);
  const cote = libre ? Math.max(8, (libre - 20) / 7 - 3) : Math.min(18, ((L - gauche) / 13) - 4);
  const col = (L - gauche) / 13, H = 7 * (cote + 3) + 20;
  const svg = el('svg', { viewBox: `0 0 ${L} ${H}`, role: 'img', 'aria-label': 'Utilisateurs actifs par jour' }, conteneur);
  ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].forEach((j, k) => {
    if (k % 2 === 0) el('text', { x: gauche - 6, y: k * (cote + 3) + cote / 2 + 4, 'text-anchor': 'end' }, svg).textContent = j;
  });
  for (let s = 0; s < 13; s++) {
    const debutSemaine = decaler(premier, 7 * s);
    if (s % 2 === 0) el('text', { x: gauche + s * col, y: H - 4 }, svg).textContent = jourCourt(debutSemaine);
    for (let k = 0; k < 7; k++) {
      const iso = decaler(debutSemaine, k);
      if (iso > fin) continue;
      const v = actifs[iso] || 0;
      const r = el('rect', {
        x: gauche + s * col, y: k * (cote + 3), width: col - 4, height: cote, rx: 3,
        class: `case niveau-${v ? Math.ceil(v / max * 4) : 0}`
      }, svg);
      r.addEventListener('mousemove', (e) => montrerInfobulle(e,
        `${new Date(iso + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })} : ${fmt(v)} utilisateur${v > 1 ? 's' : ''} actif${v > 1 ? 's' : ''}`));
      r.addEventListener('mouseleave', cacherInfobulle);
    }
  }
}

// ---------- Onglet Fonctions ----------
function rendreFonctions(c) {
  const { d, fin, nbJours, totaux, totauxPrec } = c;
  const libelles = d.libelles || {};
  const retenue = (cle) => famille === 'toutes' || familleDe(cle) === famille;

  const zoneFamilles = document.getElementById('familles');
  if (!zoneFamilles.childElementCount) {
    [['toutes', 'Toutes']].concat(FAMILLES).forEach(([k, libelle]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.famille = k;
      b.innerHTML = '<i class="pastille"></i>';
      b.firstChild.style.background = k === 'toutes' ? 'var(--ink-faint)' : couleurFamille(k);
      b.append(libelle);
      b.addEventListener('click', () => { famille = k; compterUsage('admin_statistiques_famille'); rendre(); });
      zoneFamilles.appendChild(b);
    });
  }
  zoneFamilles.querySelectorAll('button').forEach(b => b.classList.toggle('actif', b.dataset.famille === famille));

  // Aires par famille, sur les semaines de la période (8 au moins, comme ailleurs).
  const semaines = semainesJusqua(d, fin, Math.max(8, Math.ceil(nbJours / 7) + 1));
  const familles = FAMILLES.filter(f => famille === 'toutes' || f[0] === famille);
  airesEmpilees(document.getElementById('graphe-familles'),
    familles.map(([k, libelle]) => ({
      libelle, couleur: couleurFamille(k),
      valeurs: semaines.map(s => Object.entries(s.totaux).filter(([cle]) => familleDe(cle) === k).reduce((t, [, n]) => t + n, 0))
    })),
    semaines.map(s => ({ court: s.court, libelle: s.libelle })), 'utilisations');

  // Détail : chaque fonction utilisée sur la période ou la précédente (une chute à zéro se voit).
  const seize = semainesJusqua(d, fin, 16);
  const totalRetenu = Object.entries(totaux).filter(([k]) => retenue(k)).reduce((t, [, n]) => t + n, 0);
  const lignes = [...new Set(Object.keys(totaux).concat(Object.keys(totauxPrec)))]
    .filter(k => retenue(k) && ((totaux[k] || 0) + (totauxPrec[k] || 0)))
    .map(k => ({ cle: k, n: totaux[k] || 0, avant: totauxPrec[k] || 0 }))
    .map(l => ({ ...l, evol: l.avant ? (l.n - l.avant) / l.avant : Infinity }))
    .sort((a, b) => (tri === 'total' ? b.n - a.n : b.evol - a.evol) || b.n - a.n);
  const corps = document.getElementById('detail');
  corps.textContent = '';
  if (!lignes.length) corps.innerHTML = '<tr><td colspan="5" class="hint">Aucune utilisation sur la période.</td></tr>';
  lignes.forEach(l => {
    const tr = document.createElement('tr');
    tr.innerHTML = '<td><span class="fonction"><i class="pastille"></i><span></span></span></td><td class="nombre"></td><td class="nombre evol"></td><td></td><td><span class="part"><span class="jauge"><span></span></span><span></span></span></td>';
    tr.querySelector('.pastille').style.background = couleurFamille(familleDe(l.cle));
    tr.querySelector('.fonction span').textContent = libelles[l.cle] || l.cle;
    tr.cells[0].title = l.cle;
    tr.cells[1].textContent = fmt(l.n);
    const e = l.avant ? ecart(l.n, l.avant, '%') : { texte: 'nouveau', sens: 'hausse' };
    tr.cells[2].textContent = e.texte;
    tr.cells[2].classList.add(e.sens);
    const spark = sparkline(seize.map(s => s.totaux[l.cle] || 0), 120, 24);
    spark.style.color = couleurFamille(familleDe(l.cle));
    tr.cells[3].appendChild(spark);
    const pc = pourcent(l.n, totalRetenu);
    tr.querySelector('.part .jauge span').style.width = `${pc}%`;
    tr.querySelector('.part .jauge span').style.background = couleurFamille(familleDe(l.cle));
    tr.querySelector('.part > span:last-child').textContent = `${pc} %`;
    corps.appendChild(tr);
  });
  document.querySelectorAll('[data-tri]').forEach(b => b.classList.toggle('actif', b.dataset.tri === tri));

  // Liens réglementaires : une barre partagée.
  const site = totaux.aviso_sitesecurite || 0, legi = totaux.aviso_legifrance || 0;
  const sources = document.getElementById('sources');
  sources.innerHTML = site + legi
    ? '<div class="partage"><span class="site"></span><span class="legi"></span></div><div class="legende"><span><i class="pastille site"></i>sitesecurite</span><span><i class="pastille legi"></i>Légifrance</span></div>'
    : '<div class="vide">Aucun clic sur la période.</div>';
  if (site + legi) {
    const [a, b] = sources.querySelectorAll('.partage span');
    a.style.flexGrow = site; b.style.flexGrow = legi;
    a.textContent = site ? `${fmt(site)} (${pourcent(site, site + legi)} %)` : '';
    b.textContent = legi ? `${fmt(legi)} (${pourcent(legi, site + legi)} %)` : '';
  }

  // Réglages coupés : chaque clé « …_off » moins sa « …_on », sur toute la durée conservée.
  const tout = totauxEntre(d, '0000-00-00', '9999-12-31');
  const coupes = Object.keys(tout).filter(k => k.endsWith('_off'))
    .map(k => ({ libelle: (libelles[k] || k).replace(/^Paramètres : /, ''), valeur: tout[k] - (tout[k.replace(/_off$/, '_on')] || 0) }))
    .filter(x => x.valeur > 0).sort((a, b) => b.valeur - a.valeur).slice(0, 8);
  barresHorizontales(document.getElementById('reglages-coupes'), coupes, 'postes, net');

  // Jamais utilisées : fonctions libellées, hors réglages et administration.
  const jamais = Object.keys(libelles).filter(k => !/^(reglage_|admin_)/.test(k) && k !== 'clavier_hors_aviso' && retenue(k) && !totaux[k]);
  const zoneJamais = document.getElementById('jamais');
  zoneJamais.textContent = '';
  if (!jamais.length) zoneJamais.innerHTML = '<div class="vide">Toutes ont servi.</div>';
  jamais.forEach(k => {
    const puce = document.createElement('span');
    puce.textContent = libelles[k];
    zoneJamais.appendChild(puce);
  });
}

// ---------- Onglet Mon tableau ----------
// Version « 2.45.3 » → [2, 45, 3], pour comparer sans se tromper sur 2.9 / 2.10.
const numeros = (v) => String(v).split('.').map(Number);
const compareVersions = (a, b) => { const x = numeros(a), y = numeros(b); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); return 0; };
const mineure = (v) => numeros(v).slice(0, 2).join('.');

function rendreTableau(c) {
  const { d, fin, p, totaux, totauxPrec } = c;
  document.querySelectorAll('.bloc').forEach(b => { b.hidden = !tableau.blocs[b.dataset.bloc]; });
  document.querySelectorAll('#cases-blocs input').forEach(i => { i.checked = !!tableau.blocs[i.value]; });
  const visible = (k) => tableau.blocs[k];

  const versions = Object.entries(d.versions || {});
  const derniere = versions.map(v => v[0]).sort(compareVersions).pop();
  const postes = versions.reduce((t, v) => t + v[1], 0);
  const aJour = versions.filter(([v]) => derniere && mineure(v) === mineure(derniere)).reduce((t, v) => t + v[1], 0);
  const commun = somme(totaux, CLES_COMMUN), perso = somme(totaux, CLES_PERSO);
  const valeurs = {
    commun: commun + perso ? pourcent(commun, commun + perso) : null,
    activite: typeof p.actifs === 'number' && p.installes ? pourcent(p.actifs, p.installes) : null,
    aJour: postes ? pourcent(aJour, postes) : null,
    perso: typeof p.perso === 'number' && p.actifs ? pourcent(p.perso, p.actifs) : null
  };

  if (visible('indicateurs')) {
    const zone = document.getElementById('bloc-indicateurs');
    zone.textContent = '';
    tuile(zone, p.actifs, 'utilisateurs actifs', 'Au moins une fonction utilisée dans la période', ecart(p.actifs, (p.precedente || {}).actifs));
    tuile(zone, total(totaux), 'utilisations', 'Total des fonctions comptées', ecart(total(totaux), total(totauxPrec), '%'));
    tuile(zone, valeurs.commun === null ? '—' : `${valeurs.commun} %`, 'part du Commun', 'Insertions venues du Clausier Commun');
    tuile(zone, valeurs.aJour === null ? '—' : `${valeurs.aJour} %`, `postes en v${derniere ? mineure(derniere) : '…'}`, 'Postes dont la dernière version vue est la plus récente');
  }

  if (visible('alertes')) {
    const alertes = [];
    if (postes && aJour < postes) alertes.push(['attention', `${fmt(postes - aJour)} poste${postes - aJour > 1 ? 's' : ''} sur ${fmt(postes)} pas en v${mineure(derniere)}.`, 'Dernière version vue de chaque poste.']);
    if (d.silencieux) alertes.push(['attention', `${fmt(d.silencieux)} poste${d.silencieux > 1 ? 's' : ''} muet${d.silencieux > 1 ? 's' : ''} depuis 7 jours ou plus.`, 'Vus dans les 30 derniers jours : statistiques coupées, poste inutilisé ou extension retirée ?']);
    // Une famille qui perd 30 % ou plus sur 4 semaines, à partir de 20 utilisations.
    const recent = totauxEntre(d, decaler(fin, -27), fin), avant = totauxEntre(d, decaler(fin, -55), decaler(fin, -28));
    FAMILLES.filter(f => !['reglages', 'autres'].includes(f[0])).forEach(([k, libelle]) => {
      const n = (t) => Object.entries(t).filter(([cle]) => familleDe(cle) === k).reduce((s, [, v]) => s + v, 0);
      const a = n(avant), r = n(recent);
      if (a >= 20 && r <= a * 0.7) alertes.push(['baisse', `${libelle} : −${100 - pourcent(r, a)} % sur 4 semaines.`, `${fmt(r)} utilisations, contre ${fmt(a)} les 4 semaines d'avant.`]);
    });
    const nouveaux = ((d.periodes || {})[7] || {}).nouveaux;
    if (nouveaux) alertes.push(['info', `${fmt(nouveaux)} nouvelle${nouveaux > 1 ? 's' : ''} installation${nouveaux > 1 ? 's' : ''} sur 7 jours.`, '']);
    const liste = document.getElementById('bloc-alertes');
    liste.textContent = '';
    if (!alertes.length) alertes.push(['ok', 'Rien à signaler.', '']);
    alertes.forEach(([niveau, titre, detail]) => {
      const li = document.createElement('li');
      li.className = niveau;
      li.innerHTML = '<i></i><span><b></b> <span class="hint"></span></span>';
      li.querySelector('b').textContent = titre;
      li.querySelector('.hint').textContent = detail;
      liste.appendChild(li);
    });
  }

  if (visible('objectifs')) {
    const zone = document.getElementById('bloc-objectifs');
    zone.textContent = '';
    OBJECTIFS.forEach(([k, libelle]) => {
      const v = valeurs[k], cible = tableau.objectifs[k];
      const o = document.createElement('div');
      o.className = 'objectif-ligne';
      o.innerHTML = '<div class="tete"><span></span><span><b></b> / <input type="number" min="0" max="100" step="5" /> %</span></div><div class="jauge"><span></span><i></i></div>';
      o.querySelector('.tete > span').textContent = libelle;
      o.querySelector('b').textContent = v === null ? '—' : `${v} %`;
      const champ = o.querySelector('input');
      champ.value = cible;
      champ.setAttribute('aria-label', `Objectif : ${libelle}, en %`);
      champ.addEventListener('change', () => {
        const n = Math.max(0, Math.min(100, Math.round(Number(champ.value) || 0)));
        tableau.objectifs[k] = n;
        chrome.storage.local.set({ statsTableau: tableau });
        compterUsage('admin_statistiques_objectif');
        rendre();
      });
      o.querySelector('.jauge span').style.width = `${v || 0}%`;
      o.querySelector('.jauge span').classList.toggle('atteint', v !== null && v >= cible);
      o.querySelector('.jauge i').style.left = `${cible}%`;
      zone.appendChild(o);
    });
  }

  if (visible('migration')) {
    // Versions groupées par x.y : les correctifs d'une même version ne font qu'une couche. Les 4
    // plus récentes vues sur ces semaines, le reste en « plus anciennes ».
    const semaines = semainesJusqua(d, fin, 12);
    const series = seriesVersions(semaines.map(s => s.versions));
    const zone = document.getElementById('bloc-migration');
    if (!semaines.some(s => s.versions)) {
      zone.innerHTML = '<div class="vide">Calculé par le script du tableau : recopier Code.gs et le redéployer en « Nouvelle version ».</div>';
    } else {
      airesEmpilees(zone, series, semaines.map(s => ({ court: s.court, libelle: s.libelle })), 'postes', true);
      legende(document.getElementById('legende-migration'), series);
    }
  }

  if (visible('cohortes')) {
    const zone = document.getElementById('bloc-cohortes');
    const cohortes = (d.cohortes || []).filter(x => x.taille);
    zone.textContent = '';
    if (!d.cohortes) zone.innerHTML = '<div class="vide">Calculé par le script du tableau : recopier Code.gs et le redéployer en « Nouvelle version ».</div>';
    else if (!cohortes.length) zone.innerHTML = '<div class="vide">Aucune installation sur les 6 derniers mois.</div>';
    else {
      const n = Math.max(...cohortes.map(x => x.actifs.length));
      const table = document.createElement('table');
      table.className = 'cohortes';
      table.innerHTML = `<thead><tr><th>Mois</th><th class="nombre">Postes</th>${Array.from({ length: n }, (_, k) => `<th>M+${k}</th>`).join('')}</tr></thead><tbody></tbody>`;
      cohortes.forEach(x => {
        const tr = document.createElement('tr');
        const mois = new Date(x.mois + '-15T12:00:00').toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' });
        tr.innerHTML = '<th></th><td class="nombre"></td>' + Array.from({ length: n }, () => '<td></td>').join('');
        tr.cells[0].textContent = mois;
        tr.cells[1].textContent = fmt(x.taille);
        x.actifs.forEach((a, k) => {
          const pc = pourcent(a, x.taille);
          const td = tr.cells[k + 2];
          td.textContent = `${pc} %`;
          td.className = `niveau-${Math.ceil(pc / 25)}`;
          td.title = `${fmt(a)} poste${a > 1 ? 's' : ''} actif${a > 1 ? 's' : ''} sur ${fmt(x.taille)}`;
        });
        table.tBodies[0].appendChild(tr);
      });
      zone.appendChild(table);
    }
  }

  if (visible('versions')) {
    barresHorizontales(document.getElementById('bloc-versions'),
      versions.map(([v, n]) => ({ libelle: `v${v}`, valeur: n, v })).sort((a, b) => compareVersions(b.v, a.v)), 'postes');
  }

  if (visible('principales')) {
    // Les regroupements de la synthèse du tableau (STATS_REGROUPEMENTS).
    barresHorizontales(document.getElementById('bloc-principales'), (d.regroupements || []).map(([libelle, cles]) => {
      const v = somme(totaux, cles), e = ecart(v, somme(totauxPrec, cles), '%');
      return { libelle, valeur: v, note: e ? `  ${e.texte}` : '' };
    }).sort((a, b) => b.valeur - a.valeur), 'utilisations');
  }
}

// Bornes des champs de date : des premières données conservées à aujourd'hui.
function bornerChamps() {
  const d = donnees || {};
  const aujourdhui = d.aujourdhui || jourLocal(new Date());
  const premier = (d.jours || [])[0];
  ['jour', 'debut', 'fin'].forEach(id => {
    const champ = document.getElementById(id);
    champ.max = aujourdhui;
    if (premier) champ.min = premier.date;
  });
}

function charger() {
  const statut = document.getElementById('statut');
  statut.textContent = lueLe ? `Données lues le ${lueLe}. ⏳ Actualisation…` : '⏳ Lecture du tableau…';
  const numero = ++lecture;
  // Sur un jour ou deux dates, le script calcule aussi les postes distincts de cette période. Un
  // script resté à la version précédente ignore ces deux champs : la page s'affiche, ces tuiles en « — ».
  const { debut, fin } = bornes(donnees && donnees.aujourdhui || jourLocal(new Date()));
  const params = { ...(mode !== 'jours' ? { debut, fin } : {}), sansAdmin };
  chrome.runtime.sendMessage({ type: 'ADMIN', demande: 'statistiques', params }, (rep) => {
    if (numero !== lecture) return;
    if (chrome.runtime.lastError || !rep || !rep.ok) {
      statut.textContent = `❌ ${(rep && rep.error) || 'Pas de réponse de l\'extension'}. Le mode administrateur doit être actif (Paramètres avancés).`
        + (lueLe ? ` Données affichées : lues le ${lueLe}.` : '');
      // Lecture de l'intervalle échouée : « — » plutôt qu'un « … » qui semblerait encore attendre.
      if (donnees && donnees.intervalle === null) { donnees.intervalle = undefined; rendre(); }
      return;
    }
    donnees = rep;
    lueLe = new Date().toLocaleString('fr-FR');
    chrome.storage.local.set({ statsCache: { sansAdmin: params.sansAdmin, lueLe, rep } });
    const jours = rep.jours || [];
    statut.textContent = jours.length
      ? `Données du ${new Date(jours[0].date + 'T12:00:00').toLocaleDateString('fr-FR')} au ${new Date(jours[jours.length - 1].date + 'T12:00:00').toLocaleDateString('fr-FR')}, conservées ${rep.conservationMois || 24} mois. Lues le ${lueLe}.`
      : 'Aucune statistique reçue pour l\'instant.';
    if (sansAdmin && rep.administrateursMasques === undefined) {
      statut.textContent += ' « Masquer les administrateurs » : le script du tableau est à mettre à jour (recopier Code.gs, puis redéployer en « Nouvelle version »).';
    } else if (sansAdmin) {
      statut.textContent += ` ${fmt(rep.administrateursMasques)} poste${rep.administrateursMasques > 1 ? 's' : ''} administrateur${rep.administrateursMasques > 1 ? 's' : ''} masqué${rep.administrateursMasques > 1 ? 's' : ''}.`;
    }
    if (params.debut && rep.intervalle === undefined) {
      statut.textContent += ' Postes et utilisateurs distincts de la période choisie : le script du tableau est à mettre à jour (recopier Code.gs, puis redéployer en « Nouvelle version »).';
    }
    bornerChamps();
    rendre();
  });
}

// Choix de la période. « 1 jour » et « Entre deux dates » partent de la période affichée, à
// ajuster ensuite ; un choix fait reste retenu jusqu'à la fermeture de la page.
function choisirMode(bouton) {
  const aujourdhui = (donnees && donnees.aujourdhui) || jourLocal(new Date());
  const actuelle = bornes(aujourdhui);
  if (bouton.dataset.periode) {
    mode = 'jours';
    periode = Number(bouton.dataset.periode);
  } else {
    mode = bouton.dataset.mode;
    if (mode === 'jour') {
      jourChoisi = jourChoisi || actuelle.fin;
      compterUsage('admin_statistiques_jour');
    } else {
      // Depuis « 1 jour », la semaine qui finit ce jour-là : un intervalle d'un jour n'en est pas un.
      if (!debutChoisi || !finChoisie) {
        finChoisie = actuelle.fin;
        debutChoisi = actuelle.debut === actuelle.fin ? decaler(actuelle.fin, -6) : actuelle.debut;
      }
      compterUsage('admin_statistiques_intervalle');
    }
  }
  document.querySelectorAll('[data-periode], [data-mode]').forEach(x => x.classList.toggle('actif', x === bouton));
  document.getElementById('choix-jour').hidden = mode !== 'jour';
  document.getElementById('choix-intervalle').hidden = mode !== 'intervalle';
  document.getElementById('jour').value = jourChoisi;
  document.getElementById('debut').value = debutChoisi;
  document.getElementById('fin').value = finChoisie;
  if (mode === 'jours') rendre();
  else intervalleChange();
}

// Un jour ou un intervalle demande ses postes distincts au tableau : les tuiles attendent (« … »)
// le temps de la lecture, le reste s'affiche aussitôt.
function intervalleChange() {
  if (!donnees) return;
  const { debut, fin } = bornes(donnees.aujourdhui || jourLocal(new Date()));
  const i = donnees.intervalle;
  if (!(i && i.debut === debut && i.fin === fin)) {
    donnees.intervalle = null;
    charger();
  }
  rendre();
}

document.querySelectorAll('[data-periode], [data-mode]').forEach(b => b.addEventListener('click', () => choisirMode(b)));
// Saisie au clavier : Chrome émet un `change` à chaque année valide tapée (0002, 0020, 0202, 2026),
// chacun relirait tout le tableau. Seule la dernière date, après une courte pause, est lue.
let attenteDate;
['jour', 'debut', 'fin'].forEach(id => document.getElementById(id).addEventListener('change', (e) => {
  if (!dateValide(e.target.value)) return;
  if (id === 'jour') jourChoisi = e.target.value;
  else if (id === 'debut') debutChoisi = e.target.value; else finChoisie = e.target.value;
  clearTimeout(attenteDate);
  attenteDate = setTimeout(intervalleChange, 400);
}));
document.getElementById('actualiser').addEventListener('click', charger);

// Onglets : seul l'onglet affiché est dessiné (un graphique caché n'a pas de largeur à mesurer).
document.querySelectorAll('[data-onglet]').forEach(b => b.addEventListener('click', () => {
  onglet = b.dataset.onglet;
  document.querySelectorAll('[data-onglet]').forEach(x => x.setAttribute('aria-selected', String(x === b)));
  document.querySelectorAll('.onglet').forEach(o => { o.hidden = o.id !== `onglet-${onglet}`; });
  compterUsage(`admin_statistiques_${onglet}`);
  rendre();
}));
document.getElementById('sans-admin').addEventListener('change', (e) => {
  sansAdmin = e.target.checked;
  chrome.storage.local.set({ statsSansAdmin: sansAdmin });
  compterUsage(sansAdmin ? 'admin_statistiques_sans_admin_on' : 'admin_statistiques_sans_admin_off');
  charger();
});
document.getElementById('comparer').addEventListener('change', (e) => {
  comparer = e.target.checked;
  compterUsage(comparer ? 'admin_statistiques_comparer_on' : 'admin_statistiques_comparer_off');
  rendre();
});
document.querySelectorAll('[data-tri]').forEach(b => b.addEventListener('click', () => {
  tri = b.dataset.tri;
  compterUsage('admin_statistiques_tri');
  rendre();
}));
const casesBlocs = document.getElementById('cases-blocs');
BLOCS.forEach(([k, libelle]) => {
  const label = document.createElement('label');
  label.className = 'case';
  label.innerHTML = '<input type="checkbox" />';
  label.firstChild.value = k;
  label.append(libelle);
  label.firstChild.addEventListener('change', (e) => {
    tableau.blocs[k] = e.target.checked;
    chrome.storage.local.set({ statsTableau: tableau });
    compterUsage(e.target.checked ? 'admin_statistiques_bloc_on' : 'admin_statistiques_bloc_off');
    rendre();
  });
  casesBlocs.appendChild(label);
});
document.querySelectorAll('[data-dispo]').forEach(b => b.addEventListener('click', () => {
  const cles = DISPOSITIONS[b.dataset.dispo];
  BLOCS.forEach(([k]) => { tableau.blocs[k] = cles.includes(k); });
  chrome.storage.local.set({ statsTableau: tableau });
  compterUsage(`admin_statistiques_dispo_${b.dataset.dispo}`);
  rendre();
}));
let attenteResize;
window.addEventListener('resize', () => { clearTimeout(attenteResize); attenteResize = setTimeout(rendre, 150); });

// ---------- Disposition des blocs (storage.local `statsDisposition`, ce poste seulement) ----------
// Chaque bloc (.paves > [data-pave]) se déplace par sa poignée (glisser, ou flèches au clavier) dans
// son onglet, se met en demi-largeur (deux par ligne) ou en pleine largeur par son bouton, et se
// redimensionne par le coin natif (CSS resize). Ordre, largeurs et tailles sont retenus ;
// « Disposition d'origine » les oublie.
let disposition = { ordres: {}, tailles: {}, moities: {} };
const conteneurs = [...document.querySelectorAll('.paves')];
const ordreOrigine = new Map(conteneurs.map(c => [c, [...c.children]]));
const enregistrerDisposition = () => chrome.storage.local.set({ statsDisposition: disposition });
function retenirOrdre(c) {
  disposition.ordres[c.id] = [...c.children].map(p => p.dataset.pave).filter(Boolean);
  enregistrerDisposition();
  compterUsage('admin_statistiques_deplacer');
  rendre();
}
function appliquerDisposition() {
  conteneurs.forEach(c => (disposition.ordres[c.id] || []).forEach(id => {
    const p = c.querySelector(`:scope > [data-pave="${CSS.escape(id)}"]`);
    if (p) c.appendChild(p);
  }));
  Object.entries(disposition.moities).forEach(([id, moitie]) => {
    const p = document.querySelector(`[data-pave="${CSS.escape(id)}"]`);
    if (p) p.classList.toggle('moitie', moitie === true);
  });
  Object.entries(disposition.tailles).forEach(([id, t]) => {
    const p = document.querySelector(`[data-pave="${CSS.escape(id)}"]`);
    if (!p) return;
    if (t.w) p.style.width = `${t.w}px`;
    if (t.h) p.style.height = `${t.h}px`;
  });
}
let glisse = null;
const effacerMarques = () => document.querySelectorAll('.depot-avant, .depot-apres').forEach(x => x.classList.remove('depot-avant', 'depot-apres'));
// Avant ou après la cible : selon la moitié (en diagonale) du bloc survolé, qu'il soit sur une ligne ou une colonne.
const deposerApres = (p, e) => { const r = p.getBoundingClientRect(); return (e.clientX - r.left) / r.width + (e.clientY - r.top) / r.height > 1; };
let attenteTaille, attenteRendu;
const observateur = new ResizeObserver(entrees => {
  clearTimeout(attenteRendu);
  attenteRendu = setTimeout(rendre, 150);
  // Seule une taille posée au coin (style en ligne) est retenue, pas celle que suit la fenêtre.
  const retenues = entrees.map(e => e.target).filter(p => p.style.width || p.style.height);
  if (!retenues.length) return;
  clearTimeout(attenteTaille);
  attenteTaille = setTimeout(() => {
    retenues.forEach(p => { disposition.tailles[p.dataset.pave] = { w: parseInt(p.style.width, 10) || 0, h: parseInt(p.style.height, 10) || 0 }; });
    enregistrerDisposition();
    compterUsage('admin_statistiques_redimensionner');
  }, 500);
});
document.querySelectorAll('.paves > [data-pave]').forEach(p => {
  const poignee = document.createElement('button');
  poignee.type = 'button';
  poignee.className = 'poignee';
  poignee.textContent = '⠿⠿';
  poignee.title = 'Glisser pour déplacer ce bloc (ou flèches du clavier)';
  poignee.setAttribute('aria-label', `Déplacer le bloc « ${(p.querySelector('h2') || {}).textContent || ''} »`);
  // Seule la poignée est glissable : ailleurs dans le bloc, on sélectionne du texte ou on règle un champ.
  poignee.draggable = true;
  poignee.addEventListener('keydown', (e) => {
    const avant = ['ArrowUp', 'ArrowLeft'].includes(e.key), apres = ['ArrowDown', 'ArrowRight'].includes(e.key);
    if (!avant && !apres) return;
    e.preventDefault();
    const voisin = avant ? p.previousElementSibling : p.nextElementSibling;
    if (!voisin) return;
    p.parentNode.insertBefore(p, avant ? voisin : voisin.nextElementSibling);
    poignee.focus();
    retenirOrdre(p.parentNode);
  });
  p.prepend(poignee);
  p.dataset.moitieOrigine = p.classList.contains('moitie');
  const largeur = document.createElement('button');
  largeur.type = 'button';
  largeur.className = 'bouton-largeur';
  const majLargeur = () => {
    const moitie = p.classList.contains('moitie');
    largeur.textContent = moitie ? '▭' : '◫';
    largeur.title = moitie ? 'Pleine largeur' : 'Demi-largeur : deux blocs par ligne';
    largeur.setAttribute('aria-label', `${largeur.title} pour ce bloc`);
  };
  largeur.addEventListener('click', () => {
    p.classList.toggle('moitie');
    // Une largeur posée au coin l'emporterait sur la demi-largeur : on l'oublie.
    p.style.removeProperty('width');
    if (disposition.tailles[p.dataset.pave]) disposition.tailles[p.dataset.pave].w = 0;
    disposition.moities[p.dataset.pave] = p.classList.contains('moitie');
    majLargeur();
    enregistrerDisposition();
    compterUsage('admin_statistiques_largeur');
    rendre();
  });
  p.majLargeur = majLargeur;
  poignee.after(largeur);
  poignee.addEventListener('dragstart', (e) => {
    glisse = p;
    p.classList.add('glisse');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', p.dataset.pave);
    e.dataTransfer.setDragImage(p, 20, 10);
  });
  poignee.addEventListener('dragend', () => { p.classList.remove('glisse'); glisse = null; effacerMarques(); });
  p.addEventListener('dragover', (e) => {
    if (!glisse || glisse === p || glisse.parentNode !== p.parentNode) return;
    e.preventDefault();
    effacerMarques();
    p.classList.add(deposerApres(p, e) ? 'depot-apres' : 'depot-avant');
  });
  p.addEventListener('dragleave', () => p.classList.remove('depot-avant', 'depot-apres'));
  p.addEventListener('drop', (e) => {
    if (!glisse || glisse === p || glisse.parentNode !== p.parentNode) return;
    e.preventDefault();
    p.parentNode.insertBefore(glisse, deposerApres(p, e) ? p.nextElementSibling : p);
    effacerMarques();
    retenirOrdre(p.parentNode);
  });
  observateur.observe(p);
});
document.getElementById('disposition-origine').addEventListener('click', () => {
  conteneurs.forEach(c => ordreOrigine.get(c).forEach(p => {
    c.appendChild(p);
    p.style.removeProperty('width');
    p.style.removeProperty('height');
    p.classList.toggle('moitie', p.dataset.moitieOrigine === 'true');
    p.majLargeur();
  }));
  disposition = { ordres: {}, tailles: {}, moities: {} };
  enregistrerDisposition();
  compterUsage('admin_statistiques_disposition_origine');
  rendre();
});

// Blocs et objectifs retenus : une clé inconnue est ignorée, une clé absente garde sa valeur par défaut.
chrome.storage.local.get(['statsTableau', 'statsSansAdmin', 'statsDisposition', 'statsCache', 'adminCode'], ({ statsTableau, statsSansAdmin, statsDisposition, statsCache, adminCode }) => {
  const dispo = statsDisposition || {};
  disposition = {
    ordres: dispo.ordres && typeof dispo.ordres === 'object' ? dispo.ordres : {},
    tailles: dispo.tailles && typeof dispo.tailles === 'object' ? dispo.tailles : {},
    moities: dispo.moities && typeof dispo.moities === 'object' ? dispo.moities : {}
  };
  appliquerDisposition();
  document.querySelectorAll('.paves > [data-pave]').forEach(p => p.majLargeur());
  sansAdmin = statsSansAdmin === true;
  document.getElementById('sans-admin').checked = sansAdmin;
  if (adminCode && statsCache && statsCache.sansAdmin === sansAdmin) {
    ({ rep: donnees, lueLe } = statsCache);
    bornerChamps();
  }
  charger();
  const r = statsTableau || {};
  BLOCS.forEach(([k]) => { if (typeof (r.blocs || {})[k] === 'boolean') tableau.blocs[k] = r.blocs[k]; });
  OBJECTIFS.forEach(([k]) => { if (Number.isFinite((r.objectifs || {})[k])) tableau.objectifs[k] = r.objectifs[k]; });
  rendre();
});
