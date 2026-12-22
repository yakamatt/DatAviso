// Tests des règles pures partagées (node --test tests/*.test.js). Node n'est pas sur le poste de
// développement : ces tests tournent dans GitHub Actions (.github/workflows/tests.yml).
// Les fichiers de l'extension sont chargés tels quels, sans module ni build.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const racine = path.join(__dirname, '..');
const contexte = vm.createContext({ URL, URLSearchParams });
for (const f of ['regles.js', 'imported-data.js', 'legifrance-articles.js', 'google-apps-script/Code.gs']) {
  vm.runInContext(fs.readFileSync(path.join(racine, f), 'utf8'), contexte, { filename: f });
}
const ex = (code) => vm.runInContext(code, contexte);

// Invariant 6 : un libellé de Référentiel d'Aviso et l'en-tête du même article dans un fichier
// DatAviso AI donnent le même code. Paires relevées sur Aviso et dans les fichiers d'exemple.
const PAIRES = [
  ['GN 4 - Procédure d\'adaptation', 'GN 4 — Procédure d\'adaptation'],
  ['CO 24 - Parois et façades', 'CO 24 – Parois et façades'],
  ['CH 12-1 - Conduits', 'CH 12-1 - Conduits'],
  ['AM 8', 'AM 8 — Revêtements'],
  ['Reconnaissance des sols', 'Reconnaissance des sols'],
  ['Dallage - données relatives au sol support', 'Dallage - données relatives au sol support'],
  ['Données relatives à la structure', 'Données relatives à la structure'],
];

test('invariant 6 : extractRefCode et importedHeader calculent le même code', () => {
  for (const [aviso, fichier] of PAIRES) {
    const enTete = ex(`importedHeader(${JSON.stringify(fichier)})`);
    assert.ok(enTete, `en-tête non reconnu : ${fichier}`);
    assert.equal(ex(`extractRefCode(${JSON.stringify(aviso)})`), enTete.code, aviso);
  }
});

test('deux rubriques « Dallage - … » restent distinctes', () => {
  assert.notEqual(ex('extractRefCode("Dallage - données relatives au sol support")'),
    ex('extractRefCode("Dallage - Exigences d\'utilisation et conception")'));
});

test('triggerToRefCode (extension) = cleDeclencheur_ (Code.gs)', () => {
  for (const t of ['/GN4', '/gn 4', 'GN4', ';co24', '!/AM 8', '/Dallage - sol']) {
    assert.equal(ex(`triggerToRefCode(${JSON.stringify(t)})`), ex(`cleDeclencheur_(${JSON.stringify(t)})`), t);
  }
});

test('parseImportedData : champs, suites de valeur, lignes sans libellé, blocs vides écartés', () => {
  const texte = [
    'GN 12 — Classements',
    '  Exigence : réaction au feu',
    '  suite de l\'exigence',
    '  Source : CCTP p. 4',
    'Reconnaissance des sols',
    '  Sondages réalisés par Fondasol.',
    'CO 1 — Bloc sans champ',
  ].join('\n');
  const articles = JSON.parse(JSON.stringify(ex(`parseImportedData(${JSON.stringify(texte)})`)));
  assert.deepEqual(articles.map(a => a.code), ['GN12', 'RECONNAISSANCEDESSOLS']);
  assert.deepEqual(articles[0].champs, [
    { label: 'Exigence', valeur: 'réaction au feu suite de l\'exigence' },
    { label: 'Source', valeur: 'CCTP p. 4' },
  ]);
  assert.equal(ex(`importedArticleToText(${JSON.stringify(articles[1])})`), 'Sondages réalisés par Fondasol.');
});

test('import DatAviso AI : suite de phrase collée à gauche rattachée, titres sans contenu signalés', async () => {
  const texte = 'GN 4 — Titre\n  Exigence : début\nsuite collée à gauche\n  Source : p. 4\nPhrase orpheline\nCO 24 — T\n  A : fin\n';
  const articles = JSON.parse(JSON.stringify(ex(`parseImportedData(${JSON.stringify(texte)})`)));
  assert.deepEqual(articles.map(a => a.code), ['GN4', 'CO24']);
  assert.deepEqual(articles[0].champs, [{ label: 'Exigence', valeur: 'début suite collée à gauche' }, { label: 'Source', valeur: 'p. 4' }]);
  contexte.chrome = { storage: { local: { get: async () => ({}), set: async () => {} } } };
  const resultat = await ex(`enregistrerImportDataviso(${JSON.stringify(texte)}, 'x.txt')`);
  contexte.resultatTest = resultat;
  assert.match(ex('bilanImportDataviso(resultatTest)'), /2 articles importés.*1 titre sans contenu.*« Phrase orpheline »/);
});

test('positionCurseur compte {date} résolu, pas le texte brut', () => {
  const date = ex('new Date().toLocaleDateString()');
  assert.equal(ex('positionCurseur("Le {date}, {cursor}fin")'), `Le ${date}, `.length);
  assert.equal(ex('positionCurseur("a\\n{cursor}b")'), 2);
  assert.equal(ex('positionCurseur("sans curseur")'), -1);
});

test('snippetsActifs : le personnel masque le commun, le plus long déclencheur d\'abord', () => {
  const actifs = ex(`snippetsActifs(
    [{ trigger: '/gn4', content: 'perso' }],
    [{ trigger: '/gn4', content: 'commun' }, { trigger: '/gn41', content: 'long' }])`);
  assert.equal(ex(`trouverSnippet(${JSON.stringify(actifs)}, 'x /gn4')`).content, 'perso');
  assert.equal(ex(`trouverSnippet(${JSON.stringify(actifs)}, 'x /gn41')`).content, 'long');
});

test('Code.gs : le Texte final cumule commun et variantes sans ligne vide', () => {
  assert.equal(ex('cumulTexteFinal_("A", ["B\\n", "C"])'), 'A\nB\nC');
  assert.equal(ex('cumulTexteFinal_("", ["B"])'), 'B');
});

test('Code.gs : fidélité par cohorte, mois par mois, passage d\'année compris', () => {
  const premiers = { a: '2026-11-03', b: '2026-11-20', c: '2026-12-01', d: '2026-10-15' };
  const moisActifs = { a: { '2026-11': true, '2027-01': true }, b: { '2026-11': true, '2026-12': true }, c: {}, d: { '2026-10': true } };
  const cohortes = JSON.parse(ex(`JSON.stringify(cohortesStatistiques_(${JSON.stringify(premiers)}, ${JSON.stringify(moisActifs)}, '2027-01', 3))`));
  assert.deepEqual(cohortes, [
    { mois: '2026-11', taille: 2, actifs: [2, 1, 1] },
    { mois: '2026-12', taille: 1, actifs: [0, 0] },
    { mois: '2027-01', taille: 0, actifs: [0] }
  ]);
  assert.equal(ex("decalerJour_('2026-03-01', -1)"), '2026-02-28');
  assert.equal(ex("ecartJours_('2026-12-25', '2027-01-01')"), 7);
});

test('Code.gs : évolution du Clausier Commun reconstituée depuis Historique', () => {
  const histo = [
    ['2026-12-02 10:00', '/GN1', 'ancien', 'nouveau'],   // modification
    ['2026-12-01 09:00', '/GN9', '', 'ajouté'],          // ajout (ordre quelconque)
    ['2026-12-03 08:00', '/GN2', 'texte', ''],           // suppression
    ['2026-12-03 09:00', 'gn9', 'ajouté', 'retouché'],   // modification, même clé que /GN9
    ['Date', 'x', '', '']                                // ligne illisible : ignorée
  ];
  // Aujourd'hui : GN1, GN3, GN9 → au départ GN1, GN2, GN3.
  assert.deepEqual(JSON.parse(ex(`JSON.stringify(evolutionClausier_(${JSON.stringify(histo)}, ['GN1', 'GN3', 'GN9']))`)), [
    ['', 3, 0], ['2026-12-01', 4, 0], ['2026-12-02', 4, 1], ['2026-12-03', 3, 2]
  ]);
});

test('Code.gs : décisions de revue comptées une fois par clé, par jour et par décision', () => {
  const lignes = [
    ['GN1', 'variante a', 'Adopter', '2026-12-01 10:00'], ['GN1', 'variante b', 'Adopter', '2026-12-01 10:00'],
    ['GN2', 'x', 'Ignorer', '2026-12-01 10:00'], ['GN1', 'c', 'Adopter', '2026-12-02 09:00'], ['GN3', 'y', '', '2026-12-02 09:00']
  ];
  assert.deepEqual(JSON.parse(ex(`JSON.stringify(revuesParJour_(${JSON.stringify(lignes)}))`)),
    { '2026-12-01': { Adopter: 1, Ignorer: 1 }, '2026-12-02': { Adopter: 1, Ignorer: 0 } });
});

test('Code.gs : un poste est administrateur dès une ouverture de la page de statistiques', () => {
  const valeurs = [['Ref_User', 'Date', 'Version', 'Snippets personnels', 'Articles DatAviso', 'clavier_commun', 'admin_statistiques', 'admin_activation'],
    ['a', '2026-12-01', '2.46.0', 0, 0, 5, 0, 1], ['b', '2026-12-01', '2.46.0', 0, 0, 1, 0, 0], ['b', '2026-12-02', '2.46.0', 0, 0, 0, 2, 0]];
  assert.deepEqual(Object.keys(JSON.parse(ex(`JSON.stringify(postesAdministrateurs_(${JSON.stringify(valeurs)}, 5))`))), ['b']);
});

test('etatsRelecture : sans avis, à compléter, titres et chapitres sans objet', () => {
  const l = (id, ancetres, valeur, libelle, disposition = '') => ({ id, ancetres, valeur, libelle, disposition });
  const etats = ex(`etatsRelecture(${JSON.stringify([
    l('1', [], '', '[Aucun]'),                         // titre : ses lignes portent l'avis
    l('2', ['1'], '', '[Aucun]'),                      // sans avis
    l('3', ['1'], '1', 'Conforme', ' \n'),             // à compléter
    l('4', ['1'], '2', 'Non conforme', 'Voir plan'),   // relue
    l('5', ['1'], '29', 'Sans Objet'),                 // relue sans disposition
    l('6', [], '5', 'Hors mission'),                   // chapitre hors mission…
    l('7', ['6'], '', '[Aucun]'),                      // …qui couvre sa ligne
  ])})`);
  assert.deepEqual([...etats], [null, 'sansAvis', 'aCompleter', null, null, null, null]);
});

// Réforme ERP du 1er juin 2027 (arrêté du 19 février 2026) : bascule des articles modifiés et créés.
test('Légifrance ERP : bascule au 1er juin 2027', () => {
  const url = (code, date) => ex(`legifranceUrlForCodeErp(${JSON.stringify(code)}, new Date(${JSON.stringify(date)}))`);
  const base = 'https://www.legifrance.gouv.fr/loda/article_lc/LEGIARTI0000';
  assert.equal(url('CO12', '2027-05-31T12:00'), base + '20304195');
  assert.equal(url('CO12', '2027-06-01T00:00'), base + '53564589');
  assert.equal(url('AM1-1', '2027-05-31T12:00'), null);
  assert.equal(url('AM1-1', '2027-06-01T12:00'), base + '53559257');
  assert.equal(url('CO15', '2027-06-01T12:00'), base + '20304193'); // non modifié : table d'origine
  assert.equal(url('ZZ1', '2027-06-01T12:00'), null);
});

// Décret 2025-1100 : les BUP passent au CCH (R. 144-1 à 20) ; les R4216 gardent leurs liens.
test('Légifrance BUP : R. 144 du CCH et R4216 conservés', () => {
  const url = (chap, num) => ex(`legifranceUrlForArticleCdt(${JSON.stringify(chap)}, ${JSON.stringify(num)})`);
  const base = 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI0000';
  assert.equal(url('144', '14'), base + '52645007');
  assert.equal(url('144', '21'), null);
  assert.equal(url('4216', '10'), base + '18532420');
});

// Onglet "Champs" (#193) : désigner, renommer un déclencheur, ne pas doubler, retirer.
test('Champs désignés : retenirChamp_ / oublierChamp_ / lireChamps_', () => {
  ex(`(() => {
    const lignes = [];
    const feuille = {
      getDataRange: () => ({ getValues: () => lignes.map(l => l.map(v => String(v).replace(/^'/, ''))) }),
      appendRow: (r) => lignes.push(r.slice()), setFrozenRows() {},
      getRange: (n) => ({ setValues: (v) => { lignes[n - 1] = v[0].slice(); } }),
      deleteRow: (n) => lignes.splice(n - 1, 1)
    };
    let existe = false;
    globalThis.SpreadsheetApp = { getActiveSpreadsheet: () => ({
      getSheetByName: () => existe ? feuille : null,
      insertSheet: () => { existe = true; return feuille; } }) };
    globalThis.LockService = { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) };
    globalThis.Utilities = { formatDate: () => '2026-12-14 08:00' };
    globalThis.Session = { getScriptTimeZone: () => 'Europe/Paris' };
  })()`);
  const champ = { page: 'https://exemple.fr/form', selecteur: '#remarque' };
  const appel = (f, b) => ex(`${f}(${JSON.stringify(b)})`);
  assert.equal(appel('retenirChamp_', { ...champ, trigger: '/a', siNouveau: true }).etat, 'ok');
  assert.equal(appel('retenirChamp_', { ...champ, trigger: '/b', siNouveau: true }).etat, 'deja');
  appel('retenirChamp_', { ...champ, trigger: '/c' });
  appel('retenirChamp_', { ...champ, trigger: '/d', ancien: '/a' });
  assert.deepEqual(JSON.parse(JSON.stringify(ex('lireChamps_()'))), [{ ...champ, triggers: ['/c', '/d'] }]);
  assert.equal(appel('retenirChamp_', { page: 'javascript:alert(1)', selecteur: 'x', trigger: '/a' }).ok, false);
  appel('oublierChamp_', champ);
  assert.deepEqual(JSON.parse(JSON.stringify(ex('lireChamps_()'))), []);
});

// Crayon bleu > Supprimer (#193) : la ligne quitte Snippets, son texte passe dans Historique.
test('supprimerClausierCommun_ : trace dans Historique, refus si le texte a changé', () => {
  ex(`(() => {
    const onglets = {};
    const onglet = (lignes) => ({
      getDataRange: () => ({ getValues: () => lignes.map(l => l.map(v => String(v).replace(/^'/, ''))) }),
      appendRow: (r) => lignes.push(r.slice()), setFrozenRows() {}, deleteRow: (n) => lignes.splice(n - 1, 1),
      isSheetHidden: () => true, hideSheet() {}, lignes
    });
    onglets.Snippets = onglet([['trigger', 'content'], ['/GN4', 'Texte A'], ['/CO24', 'Texte B']]);
    globalThis.ONGLETS_TEST = onglets;
    globalThis.SpreadsheetApp = { getActiveSpreadsheet: () => ({
      getSheetByName: (n) => onglets[n] || null,
      insertSheet: (n) => (onglets[n] = onglet([])) }) };
    globalThis.LockService = { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) };
    globalThis.Utilities = { formatDate: () => '2026-12-14 09:00' };
    globalThis.Session = { getScriptTimeZone: () => 'Europe/Paris' };
  })()`);
  const appel = (b) => ex(`supprimerClausierCommun_(${JSON.stringify(b)})`);
  assert.equal(appel({ trigger: '/GN4', ancien: 'Autre texte' }).ok, false);
  assert.equal(appel({ trigger: '/GN4', ancien: 'Texte A' }).ok, true);
  assert.deepEqual(JSON.parse(ex('JSON.stringify(ONGLETS_TEST.Snippets.lignes.map(l => l[0]))')), ['trigger', '/CO24']);
  assert.deepEqual(JSON.parse(ex('JSON.stringify(ONGLETS_TEST.Historique.lignes.at(-1).slice(1))')), ["'/GN4", "'Texte A", '']);
  assert.equal(appel({ trigger: '/GN4', ancien: 'Texte A' }).ok, false);
});

// #199 : une « * » dans la page d'un champ désigné couvre plusieurs adresses.
test('pageCorrespond : étoile et comparaison exacte', () => {
  const ok = (m, p) => ex(`pageCorrespond(${JSON.stringify(m)}, ${JSON.stringify(p)})`);
  const motif = 'https://aviso2.bureauveritas.com/diffusions/*new*';
  assert.equal(ok(motif, 'https://aviso2.bureauveritas.com/diffusions/4293306/new'), true);
  assert.equal(ok(motif, 'https://aviso2.bureauveritas.com/diffusions/4206955/new'), true);
  assert.equal(ok(motif, 'https://aviso2.bureauveritas.com/diffusions/4206955/edit'), false);
  assert.equal(ok(motif, 'https://aviso2.bureauveritas.com/rapports/1/new'), false);
  // Le point du motif n'est pas un joker.
  assert.equal(ok('https://a.b/x*', 'https://aXb/x1'), false);
  assert.equal(ok('https://a.b/x', 'https://a.b/x'), true);
  assert.equal(ok('https://a.b/x', 'https://a.b/x/1'), false);
});

test('filtrePlansAffaire : défaut Aviso, valeur inconnue ignorée', () => {
  assert.equal(ex('filtrePlansAffaire({})'), 'radio_last_edited');
  assert.equal(ex('filtrePlansAffaire(undefined)'), 'radio_last_edited');
  assert.equal(ex("filtrePlansAffaire({ filtrePlansAffaire: 'radio_is_ca' })"), 'radio_is_ca');
  assert.equal(ex("filtrePlansAffaire({ filtrePlansAffaire: 'autre' })"), 'radio_last_edited');
});

// #91 : la pastille des nouveautés ne s'allume que si la mise à jour passe une version listée.
test('nouveautesAMontrer : comparaison numérique des versions', () => {
  const v = ex('VERSION_NOUVEAUTES');
  const [maj, min] = v.split('.').map(Number);
  const montrer = (p) => ex(`nouveautesAMontrer(${JSON.stringify(p)})`);
  assert.equal(montrer(v), false);
  assert.equal(montrer(`${maj}.${min - 1}.99`), true);   // 2.54.99 < 2.55.0 : pas d'ordre alphabétique
  assert.equal(montrer(`${maj}.${min}.1`), false);
  assert.equal(montrer(`${maj}.${min + 1}.0`), false);
  assert.equal(montrer(`${maj}.9.0`), true);             // 2.9.0 < 2.55.0
});

// Une section ajoutée sans remonter VERSION_NOUVEAUTES n'allumerait jamais la pastille.
test('VERSION_NOUVEAUTES couvre la première version de nouveautes.html', () => {
  const html = fs.readFileSync(path.join(racine, 'nouveautes.html'), 'utf8');
  const premiere = /data-version="([\d.]+)"/.exec(html);
  assert.ok(premiere, 'aucune section data-version dans nouveautes.html');
  assert.equal(ex(`nouveautesAMontrer(${JSON.stringify(premiere[1])})`) || ex('VERSION_NOUVEAUTES') === premiere[1], true);
});

test('issue GitHub : adresse sans paramètres, références neutralisées, valeurs vides omises', () => {
  assert.equal(ex('adresseSansParametres("https://x.fr/a/b?affaire=12#n")'), 'https://x.fr/a/b');
  assert.equal(ex('adresseSansParametres("file:///Users/nom/a.html")'), 'fichier local');
  assert.equal(ex('adresseSansParametres(undefined)'), '');
  assert.equal(ex('adresseSansParametres("about:blank")'), '');
  const u = new URL(ex('urlNouvelleIssue([["Page", "https://x.fr/a"], ["Champ", "#a`b\\n## c"], ["Libellé", null]])'));
  assert.equal(u.origin + u.pathname, 'https://github.com/yakamatt/DatAviso/issues/new');
  assert.equal(u.searchParams.get('projects'), 'yakamatt/1');
  const corps = u.searchParams.get('body');
  assert.match(corps, /- Page : `https:\/\/x\.fr\/a`\n- Champ : `#a b ## c`\n/);
  assert.doesNotMatch(corps, /Libellé/);
});

test('modifications des pages (#225) : actives par défaut, chacune a sa case et ses deux compteurs', () => {
  const lire = (f) => fs.readFileSync(path.join(racine, f), 'utf8');
  const html = lire('options.html');
  const fond = lire('background.js');
  const noms = ex('MODIFICATIONS.join()').split(',');
  assert.ok(noms.every(n => ex(`modificationsActives(undefined).${n} && modificationsActives({}).${n}`)));
  assert.equal(ex('modificationsActives({ modifCorbeille: false }).modifCorbeille'), false);
  for (const n of noms) {
    assert.ok(html.includes(`<input type="checkbox" id="${n}" `), n);
    const cle = 'reglage_' + n.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase();
    assert.ok(fond.includes(`'${cle}_off', '${cle}_on'`), cle);
  }
  assert.deepEqual([...html.matchAll(/id="(modif[A-Z]\w*)"/g)].map(m => m[1]).sort(), noms.sort());
});
