const DEFAULT_SHEET_URL = 'https://docs.google.com/spreadsheets/d/1H2rBzMQzZk74Bk2Z_Mo8lXAdYea7Mi7WfzVruBahd_I/edit';

// Statistiques d'utilisation : seule la nature de l'usage part (voir STATS_CLES, background.js).
function compterUsage(cle) {
  chrome.runtime.sendMessage({ type: 'STAT', cle }, () => void chrome.runtime.lastError);
}
compterUsage('popup');

// Version installée (#166) : la première question quand un collègue signale un problème.
document.getElementById('version').textContent = `Version ${chrome.runtime.getManifest().version}`;

// Clausier Commun : le tableau visé est configurable (Paramètres avancés), le lien suit ce réglage.
chrome.storage.sync.get(['syncSettings'], (res) => {
  const s = res.syncSettings || {};
  document.getElementById('open-sheet-link').href = s.sheetUrl || DEFAULT_SHEET_URL;
  document.getElementById('admin-revue-tableau').href = s.sheetUrl || DEFAULT_SHEET_URL;
});

// ---------- État des clausiers ----------
// Une ligne sous l'en-tête : combien de snippets sont chargés et quand le Clausier Commun a été
// synchronisé. Elle répond sans ouvrir les Paramètres à « pourquoi je ne vois pas d'icônes ? ».
// Une synchro qui a échoué (syncWarning, voir pullFromSheet) passe en alerte, avec un lien vers
// les Paramètres où le bandeau détaille le problème.
function depuis(iso) {
  const t = Date.parse(iso);
  if (!t) return '';
  const min = Math.round((Date.now() - t) / 60000);
  if (min < 1) return "à l'instant";
  if (min < 60) return `il y a ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `il y a ${h} h`;
  return `le ${new Date(t).toLocaleDateString('fr-FR')}`;
}

function pluriel(n, mot) { return `${n} ${mot}${n > 1 ? 's' : ''}`; }

function renderEtat() {
  chrome.storage.local.get(['snippets', 'localSnippets', 'lastSync', 'syncWarning'], (res) => {
    const el = document.getElementById('etat-clausiers');
    const nbCommun = (res.snippets || []).length;
    const nbPerso = (res.localSnippets || []).length;
    el.textContent = '';
    el.classList.toggle('alerte', !!res.syncWarning);
    if (res.syncWarning) {
      el.append('Synchro du Clausier Commun en échec, copie locale conservée. ');
      const a = document.createElement('a');
      a.href = '#';
      a.textContent = 'Voir les Paramètres';
      a.addEventListener('click', (e) => { e.preventDefault(); chrome.runtime.openOptionsPage(); window.close(); });
      el.append(a);
      return;
    }
    // Deux lignes courtes plutôt qu'une phrase coupée n'importe où à 300 px.
    const ligne = (...morceaux) => { const d = document.createElement('span'); d.append(...morceaux); el.append(d); };
    const gras = (t) => { const b = document.createElement('strong'); b.textContent = t; return b; };
    ligne('Snippets : ', gras(String(nbCommun)), ` commun${nbCommun > 1 ? 's' : ''} · `, gras(String(nbPerso)), ` personnel${nbPerso > 1 ? 's' : ''}`);
    ligne(res.lastSync ? `Clausier Commun synchronisé ${depuis(res.lastSync)}` : 'Clausier Commun pas encore synchronisé');
  });
}
renderEtat();

// ---------- Mode administrateur (#119) ----------
// Section affichée seulement quand le mode est actif sur ce poste. Les compteurs s'affichent
// d'abord tels que la dernière synchro les a laissés, puis sont redemandés au tableau.
function renderAdmin(etat) {
  const e = etat || { installations: 0, revue: 0 };
  const pastille = (id, n, couleur) => {
    const el = document.getElementById(id);
    el.textContent = n;
    el.className = `pastille ${n ? couleur : 'zero'}`;
  };
  pastille('admin-inst-n', e.installations, 'rouge');
  pastille('admin-revue-n', e.revue, 'jaune');
  document.getElementById('admin-inst-libelle').textContent =
    `nouvelle${e.installations > 1 ? 's' : ''} installation${e.installations > 1 ? 's' : ''}`;
  document.getElementById('admin-revue-libelle').textContent =
    `proposition${e.revue > 1 ? 's' : ''} à revoir`;
  document.getElementById('admin-inst-vu').hidden = !e.installations;
  document.getElementById('admin-revue-tableau').hidden = !e.revue;
  // Réformes réglementaires entrées en vigueur, à vérifier (REFORMES, background.js).
  const reformes = document.getElementById('admin-reformes');
  reformes.replaceChildren(...(e.reformes || []).map((r) => {
    const ligne = document.createElement('div');
    ligne.className = 'admin-ligne';
    const texte = document.createElement('span');
    const pastille = document.createElement('span');
    pastille.className = 'pastille rouge';
    pastille.textContent = '!';
    texte.append(pastille, ' ' + r.titre);
    const lien = document.createElement('a');
    Object.assign(lien, { href: r.url, target: '_blank', rel: 'noopener noreferrer', className: 'mini-btn', textContent: 'Vérifier' });
    lien.addEventListener('click', () => compterUsage('admin_reforme_verifier'));
    const vu = document.createElement('button');
    Object.assign(vu, { type: 'button', className: 'mini-btn', textContent: 'Vu' });
    vu.addEventListener('click', () => {
      chrome.runtime.sendMessage({ type: 'ADMIN', demande: 'reforme-vue', id: r.id }, () => {
        void chrome.runtime.lastError;
        chrome.storage.local.get(['adminEtat'], (res) => renderAdmin(res.adminEtat));
      });
      compterUsage('admin_reforme_vue');
    });
    const boutons = document.createElement('span');
    boutons.append(lien, vu);
    ligne.append(texte, boutons);
    return ligne;
  }));
}

function demanderEtatAdmin(apres) {
  const statut = document.getElementById('admin-status');
  chrome.runtime.sendMessage({ type: 'ADMIN', demande: 'etat' }, (rep) => {
    if (chrome.runtime.lastError) { apres && apres(); return; }
    if (rep && rep.ok) { renderAdmin(rep.etat); statut.textContent = ''; }
    else statut.textContent = `${(rep && rep.error) || 'Tableau injoignable'} : chiffres du dernier relevé.`;
    if (apres) apres(rep && rep.ok);
  });
}

chrome.storage.local.get(['adminCode', 'adminEtat'], (res) => {
  if (!res.adminCode) return;
  document.getElementById('admin').hidden = false;
  renderAdmin(res.adminEtat);
  demanderEtatAdmin();
});

// « Actualiser » : même synchro que « Forcer l'actualisation » des Paramètres (Clausier Commun,
// sauvegarde, statistiques), puis les compteurs, sans attendre la prochaine alarme.
document.getElementById('admin-actualiser').addEventListener('click', (ev) => {
  const bouton = ev.currentTarget;
  const statut = document.getElementById('admin-status');
  bouton.disabled = true;
  statut.textContent = 'Actualisation…';
  compterUsage('admin_actualiser');
  chrome.runtime.sendMessage({ type: 'PULL_FROM_SHEET' }, (resp) => {
    const erreurSynchro = chrome.runtime.lastError ? chrome.runtime.lastError.message
      : (resp && !resp.ok) ? (resp.error || 'synchro impossible') : '';
    renderEtat();
    demanderEtatAdmin((ok) => {
      bouton.disabled = false;
      if (erreurSynchro) statut.textContent = `Clausier Commun : ${erreurSynchro}`;
      else if (ok) statut.textContent = 'Données actualisées.';
    });
  });
});

document.getElementById('admin-inst-vu').addEventListener('click', () => {
  chrome.runtime.sendMessage({ type: 'ADMIN', demande: 'installations-vues' }, () => {
    void chrome.runtime.lastError;
    chrome.storage.local.get(['adminEtat'], (r) => renderAdmin(r.adminEtat));
  });
  compterUsage('admin_installations_vues');
});

document.getElementById('admin-revue-tableau').addEventListener('click', () => {
  compterUsage('admin_revue_tableau');
});

document.getElementById('admin-stats').addEventListener('click', () => {
  chrome.tabs.create({ url: chrome.runtime.getURL('statistiques.html') });
  window.close();
});

// Clausier Personnel : géré dans la page Paramètres, ouverte directement sur sa section.
// chrome.runtime.openOptionsPage() ne transmet pas d'ancre, d'où l'ouverture par URL.
document.getElementById('open-clausier').addEventListener('click', () => {
  chrome.tabs.create({ url: chrome.runtime.getURL('options.html#clausier') });
  window.close();
});

// ---------- DatAviso AI : import des données de dossier ----------
// Chaque import REMPLACE entièrement les données précédentes : le fichier importé fait foi, ce
// qui évite de laisser traîner des articles d'un dossier précédent qui réapparaîtraient dans Aviso.

const importStatusEl = document.getElementById('import-status');
const importCountEl = document.getElementById('import-count');

function renderImportCount() {
  chrome.storage.local.get(['importedArticles', 'importedMeta'], (res) => {
    const articles = res.importedArticles || [];
    const bouton = document.getElementById('import-bouton');
    document.getElementById('import-clear').hidden = !articles.length;
    if (!articles.length) {
      importCountEl.textContent = 'Chargez le fichier .txt produit par l\'analyse DatAviso AI du dossier : ses articles apparaîtront en vert dans Aviso.';
      bouton.textContent = 'Importer un fichier .txt';
      return;
    }
    const meta = res.importedMeta || {};
    const quand = meta.importedAt ? new Date(meta.importedAt).toLocaleDateString('fr-FR') : '';
    const source = meta.source ? ` depuis ${meta.source}` : '';
    importCountEl.textContent =
      `${articles.length} article${articles.length > 1 ? 's' : ''} importé${articles.length > 1 ? 's' : ''}` +
      (quand ? ` le ${quand}${source}` : '') + '.';
    // Un import remplace tout : le libellé le dit avant le clic, plutôt qu'après.
    bouton.textContent = 'Remplacer le fichier .txt';
  });
}

function runImport(text, source) {
  enregistrerImportDataviso(text, source).then(resultat => {
    if (!resultat.articles.length) {
      importStatusEl.textContent = '❌ Aucun article détecté. Chaque bloc doit commencer par une ligne du type "GN 12 — Titre".';
      return;
    }
    importStatusEl.textContent = bilanImportDataviso(resultat);
    renderImportCount();
  });
}

// Effacement complet, confirmé : les données DatAviso AI ne se retrouvent pas d'un clic, il faut
// réimporter le fichier source.
document.getElementById('import-clear').addEventListener('click', () => {
  chrome.storage.local.get(['importedArticles'], (res) => {
    const nb = (res.importedArticles || []).length;
    if (!nb) return;
    if (!confirm(`Effacer les ${nb} article${nb > 1 ? 's' : ''} DatAviso AI ?`)) return;
    chrome.storage.local.set({ importedArticles: [], importedMeta: null }, () => {
      importStatusEl.textContent = '🗑️ Données DatAviso AI effacées.';
      renderImportCount();
    });
  });
});

// Un vrai bouton ouvre le champ de fichier masqué : le <label for> d'avant n'entrait pas dans
// l'ordre de tabulation, et l'import était impossible au clavier.
document.querySelector('[data-fichier]').addEventListener('click', (e) => {
  document.getElementById(e.currentTarget.dataset.fichier).click();
});

document.getElementById('import-file').addEventListener('change', (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => runImport(String(reader.result), file.name);
  reader.onerror = () => { importStatusEl.textContent = '❌ Lecture du fichier impossible.'; };
  reader.readAsText(file, 'utf-8');
  e.target.value = ''; // permet de réimporter le même fichier après correction
});

renderImportCount();

// ---------- Partage ----------
// Lien de partage : partage.js.
brancherPartage(
  document.getElementById('share-copy'),
  document.getElementById('share-mail'),
  document.getElementById('share-status')
);

// Nouveautés (#91) : la pastille rouge d'une mise à jour s'éteint dès l'ouverture du popup, qui
// ouvre alors la page à sa place, une seule fois. Ensuite, le lien « Nouveautés » seul l'ouvre.
function ouvrirNouveautes() {
  chrome.tabs.create({ url: chrome.runtime.getURL('nouveautes.html') });
  window.close();
}
chrome.storage.local.get(['nouveautesNonVues'], ({ nouveautesNonVues }) => {
  if (!nouveautesNonVues) return;
  chrome.runtime.sendMessage({ type: 'NOUVEAUTES_VUES' }, () => {
    void chrome.runtime.lastError;
    ouvrirNouveautes();
  });
});
document.getElementById('open-nouveautes').addEventListener('click', (e) => {
  e.preventDefault();
  ouvrirNouveautes();
});

document.getElementById('open-tutoriel').addEventListener('click', (e) => {
  e.preventDefault();
  chrome.tabs.create({ url: chrome.runtime.getURL('tutoriel.html') });
  window.close();
});

document.getElementById('open-options').addEventListener('click', (e) => {
  e.preventDefault();
  chrome.runtime.openOptionsPage();
  window.close();
});

chrome.storage.onChanged.addListener((changes, zone) => {
  if (zone !== 'local') return;
  if (changes.snippets || changes.localSnippets || changes.lastSync || changes.syncWarning) renderEtat();
});
