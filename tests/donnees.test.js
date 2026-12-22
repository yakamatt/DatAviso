// Tests des écritures qui peuvent faire perdre des données : Code.gs (revue, sauvegarde,
// statistiques), jeton administrateur, fichiers du Clausier Personnel, noms du nettoyage du CCTP.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const lire = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const copie = (v) => JSON.parse(JSON.stringify(v)); // objets d'un autre contexte : deepEqual les refuse

// Onglet Google Sheets réduit à ce que Code.gs utilise, limite de 50 000 caractères comprise.
// `lues` compte les cellules lues.
class Onglet {
  constructor(lignes) { this.lignes = lignes; this.lues = 0; }
  getLastRow() { return this.lignes.length; }
  getLastColumn() { return Math.max(0, ...this.lignes.map(l => l.length)); }
  getMaxRows() { return 1000; }
  getMaxColumns() { return 26; }
  getDataRange() { return this.getRange(1, 1, this.getLastRow(), this.getLastColumn()); }
  getRange(l, c, nl = 1, nc = 1) {
    const plage = new Proxy({}, { get: (_, nom) => {
      if (nom === 'getValues') return () => {
        this.lues += nl * nc;
        return Array.from({ length: nl }, (_, i) => Array.from({ length: nc }, (_, j) => (this.lignes[l - 1 + i] || [])[c - 1 + j] ?? ''));
      };
      if (nom === 'setValues') return (valeurs) => {
        if (valeurs.some(r => r.some(v => String(v).length > 50000))) throw new Error('plus de 50000 caractères dans une cellule');
        valeurs.forEach((r, i) => r.forEach((v, j) => {
          (this.lignes[l - 1 + i] = this.lignes[l - 1 + i] || [])[c - 1 + j] = typeof v === 'string' ? v.replace(/^'/, '') : v;
        }));
        return plage;
      };
      if (nom === 'setValue') return (v) => plage.setValues([[v]]);
      return () => plage; // mise en forme : sans effet
    } });
    return plage;
  }
  appendRow(r) { this.getRange(this.lignes.length + 1, 1, 1, r.length).setValues([r]); }
  deleteRow(n) { this.lignes.splice(n - 1, 1); }
  clear() { this.lignes = []; }
  isSheetHidden() { return true; }
}
['setFrozenRows', 'hideSheet', 'showSheet', 'showColumns', 'hideColumns', 'setColumnWidth'].forEach(n => { Onglet.prototype[n] = () => {}; });

function script(onglets) {
  const alertes = [];
  const regle = new Proxy({}, { get: () => () => regle });
  const contexte = vm.createContext({
    SpreadsheetApp: {
      getActiveSpreadsheet: () => ({
        getSheetByName: (n) => onglets[n] || null, insertSheet: (n) => (onglets[n] = new Onglet([])), setActiveSheet() {}
      }),
      getUi: () => ({ alert: (...a) => { alertes.push(a.join('\n')); return 'YES'; }, Button: { YES: 'YES' }, ButtonSet: {} }),
      newDataValidation: () => regle
    },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => null, setProperty() {} }) },
    Utilities: { formatDate: (d) => d.toISOString().slice(0, 10) },
    Session: { getScriptTimeZone: () => 'UTC' }
  });
  vm.runInContext(lire('google-apps-script/Code.gs'), contexte);
  const ex = (code) => vm.runInContext(code, contexte);
  return { ex, alertes, appel: (f, b) => copie(ex(`${f}(${JSON.stringify(b)})`)) };
}

const jour = (decalage = 0) => new Date(Date.now() + decalage * 86400000).toISOString().slice(0, 10);

test('preparerRevue : des variantes trop longues ne vident pas la revue en cours', () => {
  const onglets = { Snippets: new Onglet([['trigger', 'content'], ['/GN4', 'commun']]) };
  const { ex, alertes, appel } = script(onglets);
  appel('sauvegarderClausier_', { refUser: 'user-0001', snippets: [{ trigger: '/GN4', content: 'v1' }, { trigger: '/CO1', content: '\u0001'.repeat(20000) }] });
  ex('preparerRevue()');
  const revue = () => onglets.Revue.lignes.find(l => l[1] === '/GN4');
  revue()[6] = 'Adopter';
  revue()[7] = 'ma retouche';
  for (const lettre of 'abc') {
    appel('sauvegarderClausier_', { refUser: `inconnu-${lettre}`, snippets: [{ trigger: '/GN4', content: lettre.repeat(19000) }] });
  }
  ex('preparerRevue()');
  assert.deepEqual(revue().slice(6, 8), ['Adopter', 'ma retouche']);
  assert.equal(JSON.parse(revue()[9]).length, 3); // deux longues et « v1 » : la troisième longue ne tient pas
  assert.match(alertes.at(-1), /Variantes trop longues.*\/GN4 \(1\)/);
  assert.match(alertes.at(-1), /\/CO1 \(1\)/); // 6 caractères JSON par caractère : ne tient pas seule
  // Appliquée, la revue ne traite que ce qu'elle a montré : la variante écartée revient ensuite.
  ex('appliquerDecisions()');
  assert.equal(onglets.Snippets.lignes[1][1], 'ma retouche');
  assert.equal(onglets.Historique.lignes.at(-1)[2], 'commun');
  ex('preparerRevue()');
  assert.equal(JSON.parse(revue()[9]).length, 1);
});

test('appliquerDecisions : une colonne JSON abîmée n\'arrête pas les autres lignes', () => {
  const onglets = { Snippets: new Onglet([['trigger', 'content']]) };
  const { ex, appel } = script(onglets);
  appel('sauvegarderClausier_', { refUser: 'user-0001', snippets: [{ trigger: '/A1', content: 'a' }, { trigger: '/B1', content: 'b' }] });
  ex('preparerRevue()');
  onglets.Revue.lignes.slice(1).forEach(l => { l[6] = 'Adopter'; });
  onglets.Revue.lignes[1][9] = '[abîmé';
  ex('appliquerDecisions()');
  assert.deepEqual(onglets.Snippets.lignes.slice(1), [['/A1', 'a'], ['/B1', 'b']]);
  assert.equal(onglets.Revue.lignes.length, 1);
});

test('statistiques : chaque compteur de l\'extension est libellé et enregistré', () => {
  const onglets = {};
  const { ex, appel } = script(onglets);
  const cles = [...lire('background.js').match(/STATS_CLES = \[([\s\S]*?)\];/)[1].matchAll(/'(\w+)'/g)].map(m => m[1]);
  assert.ok(cles.length > 100);
  assert.deepEqual(cles.filter(c => !ex('Object.keys(STATS_LIBELLES)').includes(c)), []);
  appel('enregistrerStatistiques_', { refUser: 'user-0001', jours: [{ date: jour(), version: '1.0', compteurs: Object.fromEntries(cles.map(c => [c, 1])) }] });
  assert.deepEqual(cles.filter(c => !onglets.Statistiques.lignes[0].includes(c)), []);
});

test('statistiques : le renvoi d\'un jour remplace sa ligne, sans relire tout l\'onglet', () => {
  const onglets = {};
  const { appel } = script(onglets);
  const envoi = (refUser, j) => appel('enregistrerStatistiques_', { refUser, jours: [j] });
  envoi('user-0001', { date: jour(), version: '1.0', snippetsPerso: 4, compteurs: { popup: 1, tutoriel: 2 } });
  for (let i = 0; i < 50; i++) envoi(`autre-${1000 + i}`, { date: jour(), compteurs: { popup: 1 } });
  onglets.Statistiques.lues = 0;
  assert.equal(envoi('user-0001', { date: jour(), compteurs: { popup: 3 } }).updated, 1);
  assert.equal(onglets.Statistiques.lignes.length, 52);
  const [entete, ligne] = onglets.Statistiques.lignes;
  const v = (c) => ligne[entete.indexOf(c)];
  assert.deepEqual([v('popup'), v('tutoriel'), v('Version'), v('Snippets personnels')], [3, 2, '1.0', 4]);
  assert.ok(onglets.Statistiques.lues < 52 * entete.length, `${onglets.Statistiques.lues} cellules lues`);
});

test('statistiques : colonnes inventées et lignes plafonnées, dates impossibles refusées', () => {
  const onglets = {};
  const { ex, appel } = script(onglets);
  const jours = Array.from({ length: 400 }, (_, i) => ({ date: jour(-i), compteurs: Object.fromEntries(Array.from({ length: 60 }, (_, k) => [`x${i}_${k}`, 1])) }));
  appel('enregistrerStatistiques_', { refUser: 'inconnu-1', jours });
  assert.equal(onglets.Statistiques.lignes[0].length, 5 + 40);
  // Une fonction réelle garde sa colonne, même une fois le plafond des inconnues atteint.
  appel('enregistrerStatistiques_', { refUser: 'user-0001', jours: [{ date: jour(), compteurs: { popup: 1 } }] });
  assert.ok(onglets.Statistiques.lignes[0].includes('popup'));
  const avant = onglets.Statistiques.lignes.length;
  appel('enregistrerStatistiques_', { refUser: 'user-0001', jours: [{ date: '9999-12-31' }, { date: '1999-01-01' }] });
  assert.equal(onglets.Statistiques.lignes.length, avant);
  // Onglet plein : refus sans erreur, et les lignes existantes se mettent encore à jour.
  onglets.Statistiques.getLastRow = () => Math.ceil(ex('STATS_CELLULES_MAX') / 46);
  const plein = appel('enregistrerStatistiques_', { refUser: 'user-0001', jours: [{ date: jour(), compteurs: { popup: 2 } }, { date: jour(-1) }] });
  assert.deepEqual([plein.ok, plein.updated, plein.added, plein.refused], [true, 1, 0, 1]);
});

test('jeton administrateur : un échec permet un second essai, un succès non', async () => {
  let session = { jetonProposition: { jeton: 'J', expire: Date.now() + 60000 } };
  const contexte = vm.createContext({ Date, chrome: { storage: { session: {
    get: async () => ({ ...session }), set: async (v) => { session = { ...session, ...v }; }, remove: async () => { session = {}; } } } } });
  const source = lire('background.js');
  vm.runInContext(source.match(/async function consommerJeton[\s\S]*?\n}/)[0] + source.match(/async function rendreJeton[\s\S]*?\n}/)[0], contexte);
  assert.equal(await contexte.consommerJeton('autre'), null);
  const pris = await contexte.consommerJeton('J');
  assert.equal(await contexte.consommerJeton('J'), null);
  await contexte.rendreJeton(pris);
  assert.ok(await contexte.consommerJeton('J'));
  session = { jetonProposition: { jeton: 'K', expire: Date.now() + 60000 } };
  await contexte.rendreJeton(pris); // une autre fenêtre a reçu son jeton entre-temps
  assert.equal(session.jetonProposition.jeton, 'K');
});

test('Clausier Personnel : l\'export .csv se relit à l\'identique, l\'archive .xlsx aussi', async () => {
  const contexte = vm.createContext({ Blob, TextDecoder, TextEncoder, DecompressionStream, Response, DataView, Uint8Array, Uint32Array });
  vm.runInContext(lire('clausier-fichiers.js'), contexte);
  const snippets = [
    { trigger: '/GN4', content: 'Ligne 1\nLigne "2" ; suite, fin' },
    { trigger: '/co 24', content: 'é à œ € => voir plan' }
  ];
  const csv = contexte.clausierVersCsv(snippets);
  const relu = await contexte.lireFichierClausier({ name: 'a.csv', arrayBuffer: () => csv.arrayBuffer() });
  assert.deepEqual(copie(relu.snippets), snippets);
  // Le XML de la feuille demande DOMParser, absent de Node : seule l'archive est relue ici.
  const buffer = await contexte.clausierVersXlsx(snippets).arrayBuffer();
  const entrees = contexte.lireRepertoireZip(buffer);
  const feuille = new TextDecoder().decode(await contexte.extraireDuZip(buffer, entrees.get('xl/worksheets/sheet1.xml')));
  assert.match(feuille, /Ligne &quot;2&quot; ; suite|Ligne "2" ; suite/);
});

test('nettoyage du CCTP : noms raccourcis, uniques, extension gardée', () => {
  const contexte = vm.createContext({});
  vm.runInContext(lire('nettoyage.js').split('// ---------- Page ----------')[0], contexte);
  const long = 'Cahier des clauses techniques particulières du lot 12';
  const fichiers = ['CCTP - reçu le 2024-03-12 - lot 2.pdf', 'cctp - lot 2.PDF', `${long} A.pdf`, `${long} B.pdf`, 'reçu le 12-03-2024.pdf']
    .map((nom, i) => ({ nom, dossiers: [`d${i}`] }));
  const noms = [...contexte.attribuerNoms(fichiers, { recu: true, longueur: true, regrouper: true })].map(f => f.nomDest);
  assert.equal(noms[0], 'CCTP - lot 2.pdf');
  assert.equal(noms[1], 'cctp - lot 2 (2).PDF');
  assert.equal(new Set(noms.map(n => n.toLowerCase())).size, fichiers.length);
  noms.forEach(n => { assert.ok(n.length <= 50, n); assert.match(n, /\.pdf$/i); });
});
