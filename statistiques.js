// statistiques.js — page de statistiques du mode administrateur (#119)
//
// Les données viennent du script Apps Script (demande « statistiques » du mode administrateur,
// relayée par background.js qui y joint le code) : des totaux par jour et par semaine, jamais les
// lignes d'un utilisateur. Graphiques en SVG écrits à la main : l'extension n'a aucune dépendance.
// Une seule série par graphique, donc une seule couleur (l'accent de l'extension) ; deux mesures
// d'échelles différentes vont dans deux graphiques, jamais sur deux axes.

const SVG_NS = 'http://www.w3.org/2000/svg';
let donnees = null;
// Période affichée : les N derniers jours (7, 30, 90, 365), un jour choisi (#148), ou deux dates
// choisies. Les deux derniers modes lisent `jour`, `debut` et `fin` (« AAAA-MM-JJ »).
let mode = 'jours';
let periode = 30;
let jourChoisi = '', debutChoisi = '', finChoisie = '';
// Numéro de la dernière lecture lancée : une réponse plus ancienne, arrivée après, est ignorée.
let lecture = 0;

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

// Date locale « AAAA-MM-JJ », comme jourLocal() de background.js.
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

// Barres verticales ancrées à zéro, extrémité haute arrondie (4 px), 2 px d'écart entre barres.
// La zone de survol couvre toute la hauteur de la colonne : une barre basse reste facile à viser.
function barresVerticales(conteneur, points, unite) {
  conteneur.textContent = '';
  if (!points.length || points.every(p => !p.valeur)) {
    conteneur.innerHTML = '<div class="vide">Aucune donnée sur la période.</div>';
    return;
  }
  const L = Math.max(conteneur.clientWidth, 280), H = 200;
  const m = { haut: 16, droite: 4, bas: 24, gauche: 36 };
  const l = L - m.gauche - m.droite, h = H - m.haut - m.bas;
  const max = Math.max(...points.map(p => p.valeur), 1);
  const pas = pasGraduation(max);
  const plafond = Math.ceil(max / pas) * pas;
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
    cible.addEventListener('mousemove', (e) => { g.classList.add('survol'); montrerInfobulle(e, `${p.libelle} : ${fmt(p.valeur)} ${unite}`); });
    cible.addEventListener('mouseleave', () => { g.classList.remove('survol'); cacherInfobulle(); });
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
  const gauche = Math.min(240, L * 0.45), droite = 48;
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
    el('text', { x: gauche + w + 6, y: y + epaisseur - 3, class: 'valeur-barre' }, svg).textContent = fmt(it.valeur);
    cible.addEventListener('mousemove', (e) => { g.classList.add('survol'); montrerInfobulle(e, `${it.libelle} : ${fmt(it.valeur)} ${unite}`); });
    cible.addEventListener('mouseleave', () => { g.classList.remove('survol'); cacherInfobulle(); });
  });
}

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
// qu'il a servi. Le tableau les calcule (périodes fixes, intervalle demandé) ; un seul jour se lit
// directement, le tableau n'ayant qu'une ligne par poste et par jour. Les nouvelles installations
// se somment sans risque : chaque poste n'a qu'un premier jour.
function tuilesPeriode(d, jours, debut, fin) {
  const nouveaux = jours.reduce((t, j) => t + (j.nouveaux || 0), 0);
  if (mode === 'jours') return (d.periodes || {})[periode] || { installes: 0, actifs: 0, nouveaux: 0 };
  if (debut === fin) {
    const j = jours[0] || {};
    return { installes: j.installes || 0, actifs: j.actifs || 0, nouveaux: j.nouveaux || 0 };
  }
  const i = d.intervalle;
  if (i && i.debut === debut && i.fin === fin) return i;
  // Réponse pas encore arrivée (null) ou script resté à la version précédente (undefined).
  const absent = d.intervalle === null ? '…' : '—';
  return { installes: absent, actifs: absent, nouveaux };
}

function rendre() {
  if (!donnees) return;
  const d = donnees;
  const aujourdhui = d.aujourdhui || jourLocal(new Date());
  const { debut, fin } = bornes(aujourdhui);
  const nbJours = ecartJours(debut, fin) + 1;
  const jours = (d.jours || []).filter(j => j.date >= debut && j.date <= fin);
  const totaux = {};
  jours.forEach(j => Object.entries(j.totaux || {}).forEach(([k, n]) => { totaux[k] = (totaux[k] || 0) + n; }));
  const usages = Object.values(totaux).reduce((a, b) => a + b, 0);
  const p = tuilesPeriode(d, jours, debut, fin);

  document.getElementById('periode-affichee').textContent = debut === fin
    ? `Le ${dateLongue(debut)}`
    : `Du ${dateLongue(debut)} au ${dateLongue(fin)} (${fmt(nbJours)} jours)`;

  const tuiles = [
    [p.installes, 'postes en service', 'Extension ouverte au moins un jour de la période'],
    [p.actifs, 'utilisateurs actifs', 'Au moins une fonction utilisée dans la période'],
    [p.nouveaux, 'nouvelles installations', 'Premier envoi de statistiques dans la période'],
    [usages, 'utilisations', 'Total des fonctions comptées']
  ];
  const zone = document.getElementById('tuiles');
  zone.textContent = '';
  tuiles.forEach(([v, libelle, aide]) => {
    const t = document.createElement('div');
    t.className = 'tuile';
    t.title = v === '—'
      ? `${aide}. Sur deux dates, ce nombre est calculé par le script du tableau : recopier Code.gs et le redéployer en « Nouvelle version ».`
      : aide;
    t.innerHTML = '<div class="valeur"></div><div class="libelle"></div>';
    t.querySelector('.valeur').textContent = typeof v === 'number' ? fmt(v) : v;
    t.querySelector('.libelle').textContent = libelle;
    zone.appendChild(t);
  });

  // Utilisations : par jour jusqu'à 90 jours, par semaine au-delà (365 barres seraient illisibles).
  // Un jour seul ferait une barre unique : il est montré parmi les 13 jours qui le précèdent.
  const parJour = {};
  (d.jours || []).forEach(j => { parJour[j.date] = Object.values(j.totaux || {}).reduce((a, b) => a + b, 0); });
  let points;
  const titre = document.getElementById('titre-usage');
  if (nbJours <= 90) {
    const premier = debut === fin ? decaler(fin, -13) : debut;
    points = [];
    for (let iso = premier; iso <= fin; iso = decaler(iso, 1)) {
      const date = new Date(iso + 'T12:00:00');
      points.push({
        court: jourCourt(iso), choisi: debut === fin && iso === fin,
        libelle: date.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }),
        valeur: parJour[iso] || 0
      });
    }
    titre.textContent = debut === fin ? 'Utilisations par jour, le jour choisi et les 13 précédents' : 'Utilisations par jour';
  } else {
    // Semaines touchées par la période ; seuls les jours de la période y sont comptés.
    const semaines = (d.semaines || []).filter(s => s.cle >= decaler(debut, -6) && s.cle <= fin);
    points = semaines.map(s => {
      const finSemaine = decaler(s.cle, 6);
      const v = Object.keys(parJour).filter(k => k >= s.cle && k <= finSemaine && k >= debut && k <= fin)
        .reduce((t, k) => t + parJour[k], 0);
      return { court: jourCourt(s.cle), libelle: s.libelle, valeur: v };
    });
    titre.textContent = 'Utilisations par semaine';
  }
  barresVerticales(document.getElementById('graphe-usage'), points, 'utilisations');

  // Semaines : celles de la période, et au moins les 8 qui finissent avec elle, pour qu'une
  // tendance se lise même sur un jour ou une semaine.
  const nbSemaines = Math.max(8, Math.ceil(nbJours / 7) + 1);
  const semaines = (d.semaines || []).filter(s => s.cle <= fin).slice(-nbSemaines);
  barresVerticales(document.getElementById('graphe-actifs'),
    semaines.map(s => ({ court: jourCourt(s.cle), libelle: s.libelle, valeur: s.actifs })), 'utilisateurs actifs');
  barresVerticales(document.getElementById('graphe-nouveaux'),
    semaines.map(s => ({ court: jourCourt(s.cle), libelle: s.libelle, valeur: s.nouveaux })), 'nouvelles installations');

  // Fonctions principales : les regroupements de la synthèse du tableau (STATS_REGROUPEMENTS).
  const regroupements = (d.regroupements || []).map(([libelle, cles]) => ({
    libelle, valeur: cles.reduce((t, c) => t + (totaux[c] || 0), 0)
  })).sort((a, b) => b.valeur - a.valeur);
  barresHorizontales(document.getElementById('graphe-fonctions'), regroupements, 'utilisations');

  const versions = Object.entries(d.versions || {}).map(([v, n]) => ({ libelle: `v${v}`, valeur: n, v }))
    .sort((a, b) => b.v.localeCompare(a.v, 'fr', { numeric: true }));
  barresHorizontales(document.getElementById('graphe-versions'), versions, 'postes');

  const libelles = d.libelles || {};
  const corps = document.getElementById('detail');
  corps.textContent = '';
  const lignes = Object.entries(totaux).filter(([, n]) => n).sort((a, b) => b[1] - a[1]);
  if (!lignes.length) {
    corps.innerHTML = '<tr><td colspan="2" class="hint">Aucune utilisation sur la période.</td></tr>';
  }
  lignes.forEach(([cle, n]) => {
    const tr = document.createElement('tr');
    tr.innerHTML = '<td></td><td class="nombre"></td>';
    tr.cells[0].textContent = libelles[cle] || cle;
    tr.cells[0].title = cle;
    tr.cells[1].textContent = fmt(n);
    corps.appendChild(tr);
  });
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
  statut.textContent = '⏳ Lecture du tableau…';
  const numero = ++lecture;
  // Sur deux dates, le script calcule aussi les postes distincts de l'intervalle. Un script resté
  // à la version précédente ignore ces deux champs : la page s'affiche, ces deux tuiles en « — ».
  const { debut, fin } = bornes(donnees && donnees.aujourdhui || jourLocal(new Date()));
  const params = mode === 'intervalle' && debut !== fin ? { debut, fin } : undefined;
  chrome.runtime.sendMessage({ type: 'ADMIN', demande: 'statistiques', params }, (rep) => {
    if (numero !== lecture) return;
    if (chrome.runtime.lastError || !rep || !rep.ok) {
      statut.textContent = `❌ ${(rep && rep.error) || 'Pas de réponse de l\'extension'}. Le mode administrateur doit être actif (Paramètres avancés).`;
      // Lecture de l'intervalle échouée : « — » plutôt qu'un « … » qui semblerait encore attendre.
      if (donnees && donnees.intervalle === null) { donnees.intervalle = undefined; rendre(); }
      return;
    }
    donnees = rep;
    const jours = rep.jours || [];
    statut.textContent = jours.length
      ? `Données du ${new Date(jours[0].date + 'T12:00:00').toLocaleDateString('fr-FR')} au ${new Date(jours[jours.length - 1].date + 'T12:00:00').toLocaleDateString('fr-FR')}, conservées ${rep.conservationMois || 24} mois. Lues le ${new Date().toLocaleString('fr-FR')}.`
      : 'Aucune statistique reçue pour l\'instant.';
    if (params && rep.intervalle === undefined) {
      statut.textContent += ' Postes et utilisateurs distincts entre deux dates : le script du tableau est à mettre à jour (recopier Code.gs, puis redéployer en « Nouvelle version »).';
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
  if (mode === 'intervalle') intervalleChange();
  else rendre();
}

// Un intervalle de plusieurs jours demande ses postes distincts au tableau : les tuiles
// attendent (« … ») le temps de la lecture, le reste s'affiche aussitôt.
function intervalleChange() {
  if (!donnees) return;
  const { debut, fin } = bornes(donnees.aujourdhui || jourLocal(new Date()));
  const i = donnees.intervalle;
  if (debut !== fin && !(i && i.debut === debut && i.fin === fin)) {
    donnees.intervalle = null;
    charger();
  }
  rendre();
}

document.querySelectorAll('[data-periode], [data-mode]').forEach(b => b.addEventListener('click', () => choisirMode(b)));
document.getElementById('jour').addEventListener('change', (e) => {
  if (dateValide(e.target.value)) { jourChoisi = e.target.value; rendre(); }
});
// Saisie au clavier : Chrome émet un `change` à chaque année valide tapée (0002, 0020, 0202, 2026),
// chacun relirait tout le tableau. Seule la dernière date, après une courte pause, est lue.
let attenteDate;
['debut', 'fin'].forEach(id => document.getElementById(id).addEventListener('change', (e) => {
  if (!dateValide(e.target.value)) return;
  if (id === 'debut') debutChoisi = e.target.value; else finChoisie = e.target.value;
  clearTimeout(attenteDate);
  attenteDate = setTimeout(intervalleChange, 400);
}));
document.getElementById('actualiser').addEventListener('click', charger);
let attenteResize;
window.addEventListener('resize', () => { clearTimeout(attenteResize); attenteResize = setTimeout(rendre, 150); });

charger();
