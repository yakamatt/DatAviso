const DEFAULT_SHEET_URL = 'https://docs.google.com/spreadsheets/d/1H2rBzMQzZk74Bk2Z_Mo8lXAdYea7Mi7WfzVruBahd_I/edit';

// Clausier Commun (Google Sheets) : plus affiché sur cette page depuis la v2.18.0, mais
// toujours chargé pour la zone de test.
let snippets = [];
// Clausier Personnel (snippets locaux).
let localSnippets = [];

// ouverture : true au premier chargement de la page seulement. Le bouton d'actualisation recharge
// aussi les données, et ne doit pas faire défiler la page.
function load(ouverture = false) {
  chrome.storage.local.get(['snippets', 'localSnippets', 'lastSync', 'pinBannerDismissed', 'syncWarning'], (res) => {
    snippets = res.snippets || [];
    localSnippets = res.localSnippets || [];
    renderLocal();
    // Ancre d'ouverture : #clausier (popup, « Modifier le Clausier Personnel »), #reglages-aviso
    // (bouton « Paramètres » de la liste Plans Affaires).
    const ancre = ouverture && location.hash && document.getElementById(location.hash.slice(1));
    if (ancre) ancre.scrollIntoView({ block: 'start' });
    etatCommun.nombre = snippets.length;
    etatCommun.lastSync = res.lastSync;
    renderEtatCommun();
    renderVersionFooter();
    renderSyncWarning(res.syncWarning);
    document.getElementById('pin-banner').hidden = !!res.pinBannerDismissed;
  });
  chrome.storage.sync.get(['syncSettings'], (res) => {
    const s = res.syncSettings || {};
    document.getElementById('autosync-minutes').value = s.autoSyncMinutes ?? 60;
    document.getElementById('expansion-delay').value = delaiExpansion(s);
    document.getElementById('lien-sgo').checked = s.lienSgo !== false;
    document.getElementById('lien-sharepoint').checked = s.lienSharepoint !== false;
    document.getElementById('lien-explorateur').checked = s.lienExplorateur !== false;
    document.getElementById(`mode-avis-${modeAvis(s)}`).checked = true;
    document.getElementById('filtre-plans-affaire').value = filtrePlansAffaire(s);
    Object.entries(modificationsActives(s)).forEach(([nom, actif]) => {
      document.getElementById(nom).checked = actif;
    });
    Object.entries(sourcesReglementaires(s)).forEach(([nom, actif]) => {
      document.getElementById('source' + nom).checked = actif;
    });
    majEtatsGroupes();
    document.getElementById('sauvegarde-clausier').checked = s.sauvegardeClausier !== false;
    document.getElementById('statistiques-utilisation').checked = s.statistiquesUtilisation !== false;
    document.getElementById('sheet-url').value = s.sheetUrl || '';
    document.getElementById('webapp-url').value = s.webAppUrl || '';
    document.getElementById('open-sheet-link').href = s.sheetUrl || DEFAULT_SHEET_URL;
    etatCommun.minutes = s.autoSyncMinutes ?? 60;
    renderEtatCommun();
  });
  loadImported();
}

// Suit les changements faits ailleurs : synchro du Clausier Commun en arrière-plan, snippet local
// créé ou modifié depuis Aviso pendant que cette page est ouverte.
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return;
  if (changes.snippets) {
    snippets = changes.snippets.newValue || [];
    etatCommun.nombre = snippets.length;
  }
  if (changes.lastSync) etatCommun.lastSync = changes.lastSync.newValue;
  if (changes.snippets || changes.lastSync) renderEtatCommun();
  if (changes.localSnippets) {
    localSnippets = changes.localSnippets.newValue || [];
    renderLocal();
  }
});

document.getElementById('pin-banner-dismiss').addEventListener('click', () => {
  document.getElementById('pin-banner').hidden = true;
  chrome.storage.local.set({ pinBannerDismissed: true });
});

// ---------- Mise à jour des données depuis Google Sheets (bouton principal, en haut de page) ----------

document.getElementById('refresh-btn').addEventListener('click', () => {
  const btn = document.getElementById('refresh-btn');
  const statusEl = document.getElementById('refresh-status');
  btn.disabled = true;
  statusEl.textContent = '⏳ Actualisation en cours...';
  chrome.runtime.sendMessage({ type: 'PULL_FROM_SHEET' }, (resp) => {
    btn.disabled = false;
    if (chrome.runtime.lastError) {
      statusEl.textContent = '❌ Erreur : ' + chrome.runtime.lastError.message;
      return;
    }
    const commun = resp && resp.ok
      ? '✅ Clausier Commun actualisé.'
      : '❌ Clausier Commun : ' + (resp && resp.error);
    if (resp && resp.ok) load();
    const sauvegarde = texteSauvegarde(resp && resp.sauvegarde);
    statusEl.textContent = sauvegarde ? `${commun}  ${sauvegarde}` : commun;
  });
});

// Résultat de la sauvegarde anonyme du Clausier Personnel, lancée par le même bouton.
function texteSauvegarde(s) {
  if (!s) return '';
  if (!s.ok) return '⚠️ Sauvegarde du Clausier Personnel en attente : ' + s.error;
  const n = s.envoyes;
  switch (s.statut) {
    case 'envoyee': return `🛟 ${n} snippet${n > 1 ? 's' : ''} personnel${n > 1 ? 's' : ''} sauvegardé${n > 1 ? 's' : ''}.`;
    case 'a-jour': return '🛟 Clausier Personnel déjà sauvegardé, rien de nouveau à envoyer.';
    case 'desactivee': return '🛟 Sauvegarde du Clausier Personnel désactivée (Paramètres avancés).';
    default: return '';
  }
}

// ---------- Clausier Personnel (snippets locaux) ----------
// Stocké dans chrome.storage.local (clé localSnippets), comme les autres données de
// l'extension : il survit aux mises à jour, mais pas à une désinstallation, d'où l'export.
// Les fichiers (.xlsx, .csv) sont lus et écrits par clausier-fichiers.js.

const localBodyEl = document.getElementById('local-body');
const localSearchEl = document.getElementById('local-search');
const localStatusEl = document.getElementById('local-status');
// Déclencheur en cours de modification dans le tableau : la ligne s'affiche alors en édition, et
// le reste jusqu'à Enregistrer ou Annuler, même si la liste est redessinée entre-temps.
let localEnEdition = null;
// La ligne elle-même, reprise telle quelle à chaque rendu : la recréer perdrait le texte tapé.
let localLigneEdition = null;

// Déclencheur dont le bouton « Modifier » reprend le focus au prochain rendu. Le tableau est
// reconstruit à chaque changement : sans cela, après Enregistrer, Annuler ou Supprimer, le
// focus retombait en haut de la page et il fallait tout retraverser au clavier.
let localFocusApresRendu = null;

function sauverLocal(liste) {
  return chrome.storage.local.set({ localSnippets: liste });
}

function renderLocal() {
  const filtre = (localSearchEl.value || '').toLowerCase();
  document.getElementById('local-count').textContent = localSnippets.length;
  document.getElementById('local-count-list').textContent = localSnippets.length;
  document.getElementById('local-clear').hidden = !localSnippets.length;
  // Lu avant de vider le tableau : retirée du document, la ligne en édition perd le focus.
  const focus = localLigneEdition && localLigneEdition.contains(document.activeElement) ? document.activeElement : null;
  localBodyEl.innerHTML = '';

  // Le snippet en cours d'édition reste affiché, même hors du filtre ou supprimé ailleurs.
  const orphelin = localEnEdition !== null && !localSnippets.some(s => s.trigger === localEnEdition);
  const lignes = localSnippets.concat(orphelin ? { trigger: localEnEdition, content: '' } : [])
    .filter(s => s.trigger === localEnEdition || !filtre || s.trigger.toLowerCase().includes(filtre) || s.content.toLowerCase().includes(filtre))
    .sort((a, b) => a.trigger.localeCompare(b.trigger, 'fr', { numeric: true }));

  if (!lignes.length) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 2;
    td.className = 'hint';
    td.textContent = localSnippets.length
      ? 'Aucun snippet ne correspond à cette recherche.'
      : 'Aucun snippet personnel pour le moment. Ajoutez-en un ci-dessus, importez un fichier, ou utilisez le bouton "+" sur Aviso.';
    tr.appendChild(td);
    localBodyEl.appendChild(tr);
    return;
  }

  if (localEnEdition === null) localLigneEdition = null;
  lignes.forEach(s => localBodyEl.appendChild(s.trigger === localEnEdition
    ? localLigneEdition || (localLigneEdition = ligneEdition(s)) : ligneLecture(s)));
  if (focus) focus.focus();

  if (localFocusApresRendu !== null && localEnEdition === null) {
    const boutons = [...localBodyEl.querySelectorAll('button[data-modifier]')];
    const cible = boutons.find(b => b.dataset.modifier === localFocusApresRendu) || boutons[0];
    localFocusApresRendu = null;
    if (cible) cible.focus();
    else document.getElementById('local-new-trigger').focus();
  }
}

function ligneLecture(s) {
  const tr = document.createElement('tr');
  const triggerTd = document.createElement('td');
  triggerTd.className = 'trigger';
  const code = document.createElement('div');
  code.textContent = s.trigger;
  code.title = s.trigger;

  const modifier = document.createElement('button');
  modifier.className = 'link-btn row-action';
  modifier.textContent = 'Modifier';
  modifier.dataset.modifier = s.trigger;
  modifier.setAttribute('aria-label', `Modifier ${s.trigger}`);
  modifier.addEventListener('click', () => {
    localEnEdition = s.trigger;
    localLigneEdition = null;
    renderLocal();
  });

  const supprimer = document.createElement('button');
  supprimer.className = 'link-btn row-action';
  supprimer.textContent = 'Supprimer';
  supprimer.setAttribute('aria-label', `Supprimer ${s.trigger}`);
  supprimer.addEventListener('click', () => {
    if (!confirm(`Supprimer le snippet "${s.trigger}" du Clausier Personnel ?`)) return;
    // Le focus passe à la ligne suivante (ou à la première s'il n'y en a plus après).
    const suivant = tr.nextElementSibling && tr.nextElementSibling.querySelector('button[data-modifier]');
    localFocusApresRendu = suivant ? suivant.dataset.modifier : '';
    sauverLocal(localSnippets.filter(x => x.trigger !== s.trigger));
  });
  triggerTd.append(code, modifier, supprimer);

  const contentTd = document.createElement('td');
  contentTd.className = 'content';
  contentTd.textContent = s.content;

  tr.append(triggerTd, contentTd);
  return tr;
}

function ligneEdition(s) {
  const tr = document.createElement('tr');
  const triggerTd = document.createElement('td');
  triggerTd.className = 'trigger';
  triggerTd.textContent = s.trigger;

  const contentTd = document.createElement('td');
  const textarea = document.createElement('textarea');
  textarea.className = 'local-edit';
  textarea.value = s.content;
  textarea.setAttribute('aria-label', `Contenu de ${s.trigger}`);
  const actions = document.createElement('div');
  actions.className = 'button-row';
  const enregistrer = document.createElement('button');
  enregistrer.className = 'btn btn-perso';
  enregistrer.textContent = 'Enregistrer';
  enregistrer.addEventListener('click', () => {
    if (!textarea.value.trim()) {
      alert('Le contenu est vide. Pour retirer ce snippet, utilisez "Supprimer".');
      return;
    }
    localEnEdition = null;
    localFocusApresRendu = s.trigger;
    const content = normaliserContenu(textarea.value);
    const actuel = localSnippets.find(x => x.trigger === s.trigger);
    if (actuel && actuel.content === content) return renderLocal(); // rien à écrire, donc aucun onChanged
    sauverLocal(actuel ? localSnippets.map(x => x === actuel ? { ...x, content } : x) : [...localSnippets, { trigger: s.trigger, content }]);
  });
  const annuler = document.createElement('button');
  annuler.className = 'btn btn-secondaire';
  annuler.textContent = 'Annuler';
  annuler.addEventListener('click', () => {
    localEnEdition = null;
    localFocusApresRendu = s.trigger;
    renderLocal();
  });
  actions.append(enregistrer, annuler);
  contentTd.append(textarea, actions);

  tr.append(triggerTd, contentTd);
  setTimeout(() => textarea.focus(), 0);
  return tr;
}

// La liste est repliée par défaut (le formulaire d'ajout, lui, reste visible) : elle s'ouvre
// d'elle-même dès qu'une recherche est saisie, sans quoi le filtre agirait sur une liste cachée.
localSearchEl.addEventListener('input', () => {
  if (localSearchEl.value) document.getElementById('local-details').open = true;
  renderLocal();
});

// Effacement complet, irréversible : le Clausier Personnel n'existe que dans ce navigateur. Le
// message le dit et rappelle l'export, seule sauvegarde possible.
document.getElementById('local-clear').addEventListener('click', () => {
  const nb = localSnippets.length;
  if (!nb) return;
  if (!confirm(`⚠️ Supprimer ${nb > 1 ? `les ${nb} snippets` : 'le snippet'} du Clausier Personnel ?\n\n` +
    "Cette suppression est définitive : l'extension ne peut pas les restaurer. " +
    'Pensez à les exporter (.xlsx ou .csv) avant, si vous voulez pouvoir les retrouver.')) return;
  localEnEdition = null;
  sauverLocal([]).then(() => {
    localStatusEl.textContent = `🗑️ ${nb} snippet${nb > 1 ? 's' : ''} supprimé${nb > 1 ? 's' : ''} du Clausier Personnel.`;
  });
});

document.getElementById('local-add-btn').addEventListener('click', () => {
  const triggerEl = document.getElementById('local-new-trigger');
  const contentEl = document.getElementById('local-new-content');
  const trigger = normaliserDeclencheur(triggerEl.value);
  const content = normaliserContenu(contentEl.value);
  if (!trigger || !content.trim()) {
    localStatusEl.textContent = '❌ Renseignez un déclencheur et un contenu.';
    return;
  }
  const existant = localSnippets.find(s => s.trigger === trigger);
  if (existant && !confirm(`Le snippet "${trigger}" existe déjà dans le Clausier Personnel. Remplacer son contenu ?`)) return;
  const liste = existant
    ? localSnippets.map(s => s.trigger === trigger ? { ...s, content } : s)
    : [...localSnippets, { trigger, content }];
  sauverLocal(liste).then(() => {
    localStatusEl.textContent = `✅ Snippet "${trigger}" ${existant ? 'modifié' : 'ajouté'}.`;
    triggerEl.value = '';
    contentEl.value = '';
  });
});

// --- Import ---
// Rien n'est remplacé sans accord : à chaque déclencheur déjà présent avec un contenu différent,
// une fenêtre propose de remplacer ou d'ignorer, pour ce snippet seul ou pour tous les suivants.
// "Annuler l'import" (ou Échap) n'écrit rien du tout : l'enregistrement n'a lieu qu'à la fin.

const conflitDialog = document.getElementById('conflit-dialog');

function demanderConflit(trigger, actuel, nouveau, restantes) {
  return new Promise(resolve => {
    conflitDialog.returnValue = '';
    document.getElementById('conflit-trigger').textContent = trigger;
    document.getElementById('conflit-actuel').textContent = actuel;
    document.getElementById('conflit-nouveau').textContent = nouveau;
    document.getElementById('conflit-reste').textContent = restantes
      ? `Encore ${restantes} ligne${restantes > 1 ? 's' : ''} du fichier à traiter après celle-ci.`
      : 'Dernière ligne du fichier.';
    conflitDialog.addEventListener('close', () => resolve(conflitDialog.returnValue || 'annuler'), { once: true });
    conflitDialog.showModal();
  });
}

async function importerClausier(file) {
  localStatusEl.textContent = '⏳ Lecture du fichier...';
  let resultat;
  try {
    resultat = await lireFichierClausier(file);
  } catch (e) {
    localStatusEl.textContent = `❌ Import impossible : ${e.message}`;
    return;
  }
  const { snippets: entrants, ignorees } = resultat;
  if (!entrants.length) {
    localStatusEl.textContent = '❌ Aucun snippet trouvé. Le fichier doit avoir une colonne "declencheur" et une colonne "contenu" (voir le modèle vierge).';
    return;
  }

  const { localSnippets: actuels } = await chrome.storage.local.get(['localSnippets']);
  const liste = (actuels || []).slice();
  const index = new Map(liste.map((s, i) => [s.trigger, i]));
  let ajoutes = 0, remplaces = 0, conserves = 0, identiques = 0;
  let choixPourTous = null;
  const remplacements = new Map(); // déclencheur existant -> contenu importé retenu

  for (let n = 0; n < entrants.length; n++) {
    const s = entrants[n];
    const i = index.get(s.trigger);
    if (i === undefined) {
      index.set(s.trigger, liste.length);
      liste.push(s);
      ajoutes++;
      continue;
    }
    if (liste[i].content === s.content) {
      identiques++;
      continue;
    }
    let choix = choixPourTous;
    if (!choix) {
      const reponse = await demanderConflit(s.trigger, liste[i].content, s.content, entrants.length - n - 1);
      if (reponse === 'annuler') {
        localStatusEl.textContent = 'Import annulé : le Clausier Personnel n\'a pas été modifié.';
        return;
      }
      choix = reponse.replace('-tout', '');
      if (reponse.endsWith('-tout')) choixPourTous = choix;
    }
    if (choix === 'remplacer') {
      liste[i] = { ...liste[i], content: s.content };
      remplacements.set(s.trigger, s.content);
      remplaces++;
    } else {
      conserves++;
    }
  }

  // Les questions ont pu attendre longtemps : un snippet créé entre-temps (« + » dans Aviso,
  // autre onglet) serait effacé par la liste lue au début. On repart donc de la liste actuelle,
  // et on n'y applique que ce que l'import a décidé.
  const { localSnippets: aJour } = await chrome.storage.local.get(['localSnippets']);
  const finale = (aJour || []).map(s => remplacements.has(s.trigger) ? { ...s, content: remplacements.get(s.trigger) } : s);
  const presents = new Set(finale.map(s => s.trigger));
  liste.slice((actuels || []).length).forEach(s => { if (!presents.has(s.trigger)) finale.push(s); });
  await sauverLocal(finale);
  const parties = [`${ajoutes} ajouté${ajoutes > 1 ? 's' : ''}`];
  if (remplaces) parties.push(`${remplaces} remplacé${remplaces > 1 ? 's' : ''}`);
  if (conserves) parties.push(`${conserves} conservé${conserves > 1 ? 's' : ''} tel${conserves > 1 ? 's' : ''} quel${conserves > 1 ? 's' : ''}`);
  if (identiques) parties.push(`${identiques} déjà identique${identiques > 1 ? 's' : ''}`);
  if (ignorees) parties.push(`${ignorees} ligne${ignorees > 1 ? 's' : ''} sans déclencheur ou sans contenu ignorée${ignorees > 1 ? 's' : ''}`);
  localStatusEl.textContent = `✅ Import de ${file.name} : ${parties.join(', ')}.`;
  compterUsage('clausier_import');
}

document.getElementById('local-import-file').addEventListener('change', (e) => {
  const file = e.target.files && e.target.files[0];
  e.target.value = ''; // permet de réimporter le même fichier après correction
  if (file) importerClausier(file);
});

// --- Export ---

function nomFichierExport(extension) {
  return `clausier-personnel-${jourLocal()}.${extension}`;
}

function exporterClausier(format) {
  if (!localSnippets.length) {
    localStatusEl.textContent = 'Le Clausier Personnel est vide : rien à exporter. Le modèle vierge sert à préparer un import.';
    return;
  }
  const liste = localSnippets.slice().sort((a, b) => a.trigger.localeCompare(b.trigger, 'fr', { numeric: true }));
  telechargerFichier(format === 'xlsx' ? clausierVersXlsx(liste) : clausierVersCsv(liste), nomFichierExport(format));
  localStatusEl.textContent = `📤 ${liste.length} snippet${liste.length > 1 ? 's' : ''} exporté${liste.length > 1 ? 's' : ''} en .${format}.`;
  compterUsage('clausier_export');
}

document.getElementById('local-export-xlsx').addEventListener('click', () => exporterClausier('xlsx'));
document.getElementById('local-export-csv').addEventListener('click', () => exporterClausier('csv'));
document.getElementById('local-template-xlsx').addEventListener('click', () =>
  telechargerFichier(clausierVersXlsx([]), 'clausier-personnel-modele.xlsx'));
document.getElementById('local-template-csv').addEventListener('click', () =>
  telechargerFichier(clausierVersCsv([]), 'clausier-personnel-modele.csv'));

// ---------- DatAviso AI (données de dossier importées) ----------
// Aperçu ligne par ligne (un champ = une ligne) des données importées depuis le popup.
// Suppression article par article, ou en bloc. Le tableau est replié par défaut (il peut
// compter des centaines de lignes) et s'ouvre de lui-même dès qu'une recherche est saisie.

let importedArticles = [];

const importedBodyEl = document.getElementById('imported-body');
const importedCountEl = document.getElementById('imported-count');
const importedSearchEl = document.getElementById('imported-search');

function loadImported() {
  chrome.storage.local.get(['importedArticles', 'importedMeta'], (res) => {
    importedArticles = res.importedArticles || [];
    renderImported();
    renderImportedMeta(res.importedMeta);
  });
}

const importedMetaEl = document.getElementById('imported-meta');
const IMPORTED_META_DEFAUT = importedMetaEl.textContent; // texte d'aide d'avant tout import

function renderImportedMeta(meta) {
  const quand = meta && meta.importedAt && importedArticles.length ? new Date(meta.importedAt).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : null;
  importedMetaEl.textContent = quand
    ? `Dernier import DatAviso AI : ${quand}${meta.source ? ` (${meta.source})` : ''}. ` +
      `Sur Aviso, une icône verte apparaît sur les lignes dont le Référentiel figure ci-dessous et ajoute ces champs dans « Dispositions réalisées », sans le titre de l'article.`
    : IMPORTED_META_DEFAUT;
}

function renderImported() {
  const filter = (importedSearchEl.value || '').toLowerCase();
  importedCountEl.textContent = importedArticles.length;
  document.getElementById('imported-clear').hidden = !importedArticles.length;
  importedBodyEl.innerHTML = '';

  const rows = importedArticles.filter(a => {
    if (!filter) return true;
    return a.code.toLowerCase().includes(filter) ||
           (a.titre || '').toLowerCase().includes(filter) ||
           a.champs.some(c => (c.label + ' ' + c.valeur).toLowerCase().includes(filter));
  });

  if (!rows.length) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 2;
    td.className = 'hint';
    td.textContent = importedArticles.length
      ? 'Aucun article ne correspond à cette recherche.'
      : 'Aucune donnée DatAviso AI. Utilisez le popup de l\'icône pour importer un fichier .txt.';
    tr.appendChild(td);
    importedBodyEl.appendChild(tr);
    return;
  }

  rows.forEach(article => {
    const tr = document.createElement('tr');

    const codeTd = document.createElement('td');
    codeTd.className = 'trigger';
    const codeLine = document.createElement('div');
    codeLine.textContent = article.code;
    const delBtn = document.createElement('button');
    delBtn.className = 'link-btn imported-del';
    delBtn.textContent = 'Supprimer';
    delBtn.setAttribute('aria-label', `Supprimer l'article ${article.code}`);
    delBtn.addEventListener('click', () => {
      // Confirmation, comme pour un snippet : un clic de travers retirait l'article sans retour.
      if (!confirm(`Supprimer l'article ${article.code} des données DatAviso AI ?`)) return;
      importedArticles = importedArticles.filter(a => a !== article);
      chrome.storage.local.set({ importedArticles }, renderImported);
    });
    codeTd.append(codeLine, delBtn);

    // Le titre de l'article est affiché ici pour se repérer, mais jamais inséré dans Aviso.
    const champsTd = document.createElement('td');
    champsTd.className = 'content';
    if (article.titre) {
      const titre = document.createElement('div');
      titre.className = 'imported-titre';
      titre.textContent = article.titre;
      champsTd.appendChild(titre);
    }
    article.champs.forEach(c => {
      const line = document.createElement('div');
      line.className = 'imported-champ';
      // Une ligne conservée sans libellé (non reconnue comme "Libellé : valeur") s'affiche telle
      // quelle, sans deux-points orphelins.
      if (c.label) {
        const label = document.createElement('span');
        label.className = 'imported-label';
        label.textContent = c.label + ' : ';
        line.appendChild(label);
      }
      line.appendChild(document.createTextNode(c.valeur));
      champsTd.appendChild(line);
    });

    tr.append(codeTd, champsTd);
    importedBodyEl.appendChild(tr);
  });
}

importedSearchEl.addEventListener('input', () => {
  if (importedSearchEl.value) document.getElementById('imported-details').open = true;
  renderImported();
});

// Même import que dans le popup : enregistrerImportDataviso (imported-data.js).
const importedStatusEl = document.getElementById('imported-status');

document.getElementById('imported-file').addEventListener('change', (e) => {
  const file = e.target.files && e.target.files[0];
  e.target.value = ''; // permet de réimporter le même fichier après correction
  if (!file) return;
  const reader = new FileReader();
  reader.onerror = () => { importedStatusEl.textContent = '❌ Lecture du fichier impossible.'; };
  reader.onload = () => {
    enregistrerImportDataviso(String(reader.result), file.name).then(resultat => {
      if (!resultat.articles.length) {
        importedStatusEl.textContent = '❌ Aucun article détecté. Chaque bloc doit commencer par une ligne d\'en-tête du type "GN 12 — Titre".';
        return;
      }
      importedArticles = resultat.articles;
      renderImported();
      renderImportedMeta(resultat.meta);
      importedStatusEl.textContent = bilanImportDataviso(resultat);
    });
  };
  reader.readAsText(file, 'utf-8');
});

document.getElementById('imported-clear').addEventListener('click', () => {
  const nb = importedArticles.length;
  if (!nb) return;
  if (!confirm(`Effacer ${nb > 1 ? `les ${nb} articles` : "l'article"} DatAviso AI ?`)) return;
  importedArticles = [];
  chrome.storage.local.set({ importedArticles: [], importedMeta: null }, () => {
    renderImported();
    renderImportedMeta(null);
    importedStatusEl.textContent = '🗑️ Données DatAviso AI effacées.';
  });
});

// Un import fait depuis le popup doit se voir immédiatement si cette page est déjà ouverte.
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.importedArticles) loadImported(); // relit aussi la date d'import
});

// --- Paramètres avancés ---

document.getElementById('autosync-minutes').addEventListener('change', (e) => {
  const saisi = parseInt(e.target.value, 10);
  const autoSyncMinutes = Number.isFinite(saisi) ? saisi : 60;
  updateSyncSettings({ autoSyncMinutes });
  etatCommun.minutes = autoSyncMinutes;
  renderEtatCommun();
});

document.getElementById('toggle-advanced').addEventListener('click', () => {
  const panel = document.getElementById('advanced-panel');
  panel.hidden = !panel.hidden;
  // Le chevron suit aria-expanded en CSS : le libellé ne change pas.
  const bouton = document.getElementById('toggle-advanced');
  bouton.setAttribute('aria-expanded', String(!panel.hidden));
});

// Les champs de fichier restent masqués : un vrai bouton les ouvre. Un <label for> prenait
// leur place à l'écran, mais ni lui ni le champ masqué n'entraient dans l'ordre de tabulation,
// et l'import était impossible au clavier.
document.querySelectorAll('[data-fichier]').forEach(bouton => {
  bouton.addEventListener('click', () => document.getElementById(bouton.dataset.fichier).click());
});

// Lu par background.js à la synchro suivante : décocher arrête les envois, recocher envoie ce
// qui a changé entre-temps.
document.getElementById('sauvegarde-clausier').addEventListener('change', (e) => {
  updateSyncSettings({ sauvegardeClausier: e.target.checked });
});

// Décocher efface aussi les compteurs pas encore envoyés : ils ne partiront jamais.
// Seule la réactivation est comptée, une fois le réglage enregistré : le service worker ignore
// tout compteur tant que les statistiques sont désactivées. La désactivation ne l'est jamais —
// l'utilisateur vient de refuser d'être compté, et ses compteurs en attente sont effacés.
document.getElementById('statistiques-utilisation').addEventListener('change', (e) => {
  if (e.target.checked) {
    updateSyncSettings({ statistiquesUtilisation: true }, () => compterUsage('reglage_statistiques_on'));
  } else {
    updateSyncSettings({ statistiquesUtilisation: false });
    chrome.storage.local.remove(['statsJours', 'statsEnvoyes']);
  }
});

// Mode administrateur (#119). Le code n'est retenu qu'une fois accepté par le script : un code
// faux ou un script non redéployé laisse le mode inactif, avec la raison sous le bouton.
function renderAdmin(actif) {
  document.getElementById('admin-inactif').hidden = actif;
  document.getElementById('admin-actif').hidden = !actif;
}
chrome.storage.local.get(['adminCode'], (r) => renderAdmin(!!r.adminCode));
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.adminCode) renderAdmin(!!changes.adminCode.newValue);
});
document.getElementById('admin-activer').addEventListener('click', () => {
  const champ = document.getElementById('admin-code');
  const statut = document.getElementById('admin-status');
  const code = champ.value.trim();
  if (!code) { statut.textContent = '❌ Saisissez le code administrateur.'; return; }
  statut.textContent = '⏳ Vérification auprès du tableau…';
  chrome.runtime.sendMessage({ type: 'ADMIN', demande: 'verifier', code }, (rep) => {
    if (!rep || !rep.ok) {
      statut.textContent = `❌ ${(rep && rep.error) || 'Pas de réponse'}`;
      return;
    }
    champ.value = '';
    chrome.storage.local.set({ adminCode: code }, () => {
      renderAdmin(true);
      statut.textContent = '✅ Mode administrateur activé.';
      compterUsage('admin_activation');
    });
  });
});
document.getElementById('admin-code').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') document.getElementById('admin-activer').click();
});
document.getElementById('admin-desactiver').addEventListener('click', () => {
  chrome.storage.local.remove(['adminCode'], () => {
    renderAdmin(false);
    document.getElementById('admin-status').textContent = 'Mode administrateur désactivé sur ce poste.';
    compterUsage('admin_desactivation');
  });
});

// Liens vers l'affaire (SGO, SharePoint, Explorateur) : aviso.js écoute syncSettings et pose
// ou retire les icônes aussitôt, sans recharger Aviso.
[['lien-sgo', 'lienSgo'], ['lien-sharepoint', 'lienSharepoint'], ['lien-explorateur', 'lienExplorateur']]
  .forEach(([id, cle]) => {
    document.getElementById(id).addEventListener('change', (e) => updateSyncSettings({ [cle]: e.target.checked }));
  });

// Sources réglementaires : pour chaque trame, sitesecurite.com et Légifrance, chacune sa case et
// sa clé (sourceErpLegifrance…), actives par défaut. Même lecture que aviso.js, qui retire et
// repose aussitôt les icônes des onglets Aviso ouverts. Chaque case est comptée dans ses deux
// sens (reglage_source_<trame>_<source>_off / _on, voir STATS_CLES) : seul le sens part.
// SOURCES_PAR_TRAME et sourcesReglementaires : regles.js.
// "BupIncendie" -> "bup_incendie"
const cleStatistique = (nom) => nom.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase();
Object.entries(SOURCES_PAR_TRAME).forEach(([trame, noms]) => noms.forEach(source => {
  const cle = 'source' + trame + source;
  document.getElementById(cle).addEventListener('change', (e) => {
    updateSyncSettings({ [cle]: e.target.checked });
    compterUsage(`reglage_source_${cleStatistique(trame)}_${cleStatistique(source)}_${e.target.checked ? 'on' : 'off'}`);
  });
}));

// Modifications des pages : une case par nom de MODIFICATIONS (regles.js), id et clé identiques,
// comptée dans ses deux sens (reglage_modif_corbeille_off / _on).
MODIFICATIONS.forEach(nom => {
  document.getElementById(nom).addEventListener('change', (e) => {
    updateSyncSettings({ [nom]: e.target.checked });
    compterUsage(`reglage_${cleStatistique(nom)}_${e.target.checked ? 'on' : 'off'}`);
  });
});

// État de chaque rubrique, lisible sans l'ouvrir. Le menu d'avis d'origine compte comme une
// modification désactivée.
function majEtatsGroupes() {
  document.querySelectorAll('#reglages-aviso .groupe').forEach(groupe => {
    const n = groupe.querySelectorAll('input[type=checkbox]:not(:checked), #mode-avis-menu:checked').length;
    const etat = groupe.querySelector('.groupe-etat');
    etat.textContent = n ? `${n} désactivé${n > 1 ? 's' : ''}` : 'Tout actif';
    etat.classList.toggle('modifie', n > 0);
  });
}
document.getElementById('reglages-aviso').addEventListener('change', majEtatsGroupes);

// Boutons d'avis : deux choix exclusifs (boutons radio), une seule clé. Même lecture que
// aviso.js, qui applique le choix aussitôt sur les onglets Aviso ouverts. Chaque choix a son
// compteur. modeAvis : regles.js.
document.querySelectorAll('input[name="mode-avis"]').forEach(radio => {
  radio.addEventListener('change', (e) => {
    if (!e.target.checked) return;
    updateSyncSettings({ modeAvis: e.target.value });
    compterUsage(`reglage_mode_avis_${e.target.value}`);
  });
});

// Filtre de la liste Plans Affaires (#201) : une clé par choix, comme le mode d'avis.
// filtrePlansAffaire : regles.js.
document.getElementById('filtre-plans-affaire').addEventListener('change', (e) => {
  updateSyncSettings({ filtrePlansAffaire: e.target.value });
  compterUsage(`reglage_filtre_plans_${e.target.value.replace('radio_', '')}`);
});

// Statistiques des cases de réglage : chaque sens a sa clé (…_off, …_on, voir STATS_CLES) —
// combien d'utilisateurs retirent une fonction est ce qui dit si elle gêne. Seul le sens part.
// Les statistiques elles-mêmes sont à part, plus haut.
[['sauvegarde-clausier', 'reglage_sauvegarde'], ['lien-sgo', 'reglage_lien_sgo'],
  ['lien-sharepoint', 'reglage_lien_sharepoint'], ['lien-explorateur', 'reglage_lien_explorateur']]
  .forEach(([id, base]) => {
    document.getElementById(id).addEventListener('change', (e) => {
      compterUsage(base + (e.target.checked ? '_on' : '_off'));
    });
  });

document.getElementById('expansion-delay').addEventListener('change', (e) => {
  updateSyncSettings({ expansionDelayMs: parseInt(e.target.value, 10) || 0 });
});

// Les deux adresses du tableau de référence. Enregistrées telles quelles après une validation
// de forme : une URL mal formée est signalée immédiatement plutôt que de faire échouer
// silencieusement la prochaine synchro.
function validerUrl(valeur, motAttendu) {
  const v = valeur.trim();
  if (!v) return null;
  let u;
  try { u = new URL(v); } catch { return 'adresse invalide'; }
  if (u.protocol !== 'https:') return 'l\'adresse doit commencer par https://';
  if (!u.hostname.endsWith('google.com')) return 'ce n\'est pas une adresse Google';
  // Seul hôte de script autorisé dans host_permissions (manifest.json) : une autre adresse
  // serait enregistrée, mais chaque synchro échouerait faute de permission.
  if (motAttendu === '/exec' && u.hostname !== 'script.google.com') return 'l\'adresse doit commencer par https://script.google.com/';
  if (motAttendu && !v.includes(motAttendu)) return `l'adresse devrait contenir "${motAttendu}"`;
  return null;
}

function brancherChampUrl(id, cle, motAttendu, apresEnregistrement) {
  document.getElementById(id).addEventListener('change', (e) => {
    const statusEl = document.getElementById('sheet-url-status');
    const valeur = e.target.value.trim();
    const erreur = validerUrl(valeur, motAttendu);
    if (erreur) {
      statusEl.textContent = `❌ ${erreur}`;
      return;
    }
    updateSyncSettings({ [cle]: valeur }, () => {
      statusEl.textContent = valeur ? '✅ Adresse enregistrée.' : '✅ Adresse effacée (valeur par défaut utilisée).';
      if (apresEnregistrement) apresEnregistrement(valeur);
    });
  });
}

brancherChampUrl('sheet-url', 'sheetUrl', '/spreadsheets/', (v) => {
  document.getElementById('open-sheet-link').href = v || DEFAULT_SHEET_URL;
});
brancherChampUrl('webapp-url', 'webAppUrl', '/exec');

function updateSyncSettings(patch, cb) {
  chrome.storage.sync.get(['syncSettings'], (res) => {
    const merged = { ...(res.syncSettings || {}), ...patch };
    chrome.storage.sync.set({ syncSettings: merged }, () => {
      chrome.runtime.sendMessage({ type: 'RESCHEDULE_ALARM' });
      if (cb) cb();
    });
  });
}

// Signale qu'une synchro a été refusée parce que le tableau distant était vide : les snippets
// locaux sont alors la dernière copie existante, il faut le dire clairement plutôt que de
// laisser croire à une simple erreur réseau.
function renderSyncWarning(warning) {
  const el = document.getElementById('sync-warning');
  if (!warning || !warning.message) {
    el.hidden = true;
    return;
  }
  el.hidden = false;
  el.textContent = `⚠️ ${warning.message}`;
}

function renderVersionFooter() {
  const version = chrome.runtime.getManifest().version;
  document.getElementById('version-footer').textContent = `DatAviso v${version}`;
}

// État du Clausier Commun en tête de page, comme la ligne d'état du popup : combien de snippets
// sont chargés et depuis quand. C'est la première chose à vérifier quand une icône manque dans
// Aviso. La date de synchro était auparavant reléguée au pied de page.
const etatCommun = { nombre: null, lastSync: null, minutes: null };

function renderEtatCommun() {
  const el = document.getElementById('etat-commun');
  if (etatCommun.nombre === null) return;
  el.textContent = '';
  const nombre = document.createElement('strong');
  const n = etatCommun.nombre;
  nombre.textContent = `${n} snippet${n > 1 ? 's' : ''}`;
  const quand = etatCommun.lastSync ? `actualisé ${depuis(etatCommun.lastSync)}` : 'jamais actualisé';
  const m = etatCommun.minutes;
  const auto = m === null ? '' : m > 0 ? `, puis automatiquement toutes les ${m} min` : ', actualisation automatique désactivée';
  el.append('Clausier Commun : ', nombre, `, ${quand}${auto}.`);
}

// ---------- Zone de test ----------
// Reproduit en simplifié l'expansion de content.js (déclencheur le plus long en cas de
// conflit, {date}/{time}/{cursor}, temporisation configurable) directement sur ce textarea.
// Nécessaire car les scripts de contenu ne s'exécutent jamais sur les pages de l'extension
// elle-même : ce n'est donc pas le vrai content.js qui tourne ici, mais un équivalent local
// testé contre les snippets réellement chargés, pour un aperçu fidèle — y compris la priorité du
// Clausier Personnel sur le Clausier Commun à déclencheur égal (rebuildActiveSnippets).
let testTimeoutId = null;

// Même expansion que content.js : snippetsActifs, trouverSnippet, resolveContent, positionCurseur
// (regles.js).
document.getElementById('test-area').addEventListener('input', (e) => {
  const el = e.target;
  const start = el.selectionStart;
  const actifs = snippetsActifs(localSnippets, snippets);
  if (start == null || start === 0 || !actifs.length) return;
  const maxTriggerLen = actifs.reduce((m, s) => Math.max(m, s.trigger.length), 1);
  const before = el.value.substring(Math.max(0, start - maxTriggerLen), start);
  const match = trouverSnippet(actifs, before);
  if (!match) return;

  if (testTimeoutId) clearTimeout(testTimeoutId);
  chrome.storage.sync.get(['syncSettings'], (res) => {
    const delay = delaiExpansion(res.syncSettings || {});
    testTimeoutId = setTimeout(() => {
      testTimeoutId = null;
      // Revérifie le contexte juste avant d'agir : la frappe a pu continuer entre-temps et invalider le match.
      const start2 = el.selectionStart;
      if (start2 == null) return;
      const before2 = el.value.substring(Math.max(0, start2 - maxTriggerLen), start2);
      if (!before2.endsWith(match.trigger)) return;

      const curseur = positionCurseur(match.content);
      const replacement = resolveContent(match.content);
      const triggerStart = start2 - match.trigger.length;
      el.value = el.value.substring(0, triggerStart) + replacement + el.value.substring(start2);

      const newPos = triggerStart + (curseur >= 0 ? curseur : replacement.length);
      el.setSelectionRange(newPos, newPos);
    }, delay);
  });
});

load(true);

// Statistiques d'utilisation : seule la nature de l'usage part (voir STATS_CLES, background.js).
function compterUsage(cle) {
  chrome.runtime.sendMessage({ type: 'STAT', cle }, () => void chrome.runtime.lastError);
}
compterUsage('parametres');
