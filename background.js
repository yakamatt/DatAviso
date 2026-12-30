// background.js — récupération du Clausier Commun, sauvegarde du Clausier Personnel, statistiques
// d'utilisation, tutoriel

importScripts('regles.js'); // VERSION_NOUVEAUTES, nouveautesAMontrer, jourLocal, urlNouvelleIssue

const SYNC_ALARM = 'snippet-sync';
// Alarme de l'ancienne vérification de mise à jour GitHub (mode développeur), retirée en v2.23.0 :
// gardée ici pour être effacée chez ceux qui l'avaient (les alarmes survivent aux mises à jour).
const ANCIENNE_ALARME_MAJ = 'snippet-update-check';
const DEFAULT_WEBAPP_URL = 'https://script.google.com/macros/s/AKfycbzEAXT4ew2XasiZ_e7m9wtalf5f-duBVVI7Apw5z28iPLGjbJU-tujy5dTDYlEvFgDe/exec';
// Anciennes adresses par défaut du script. Le réglage webAppUrl est enregistré à l'installation et
// survit aux mises à jour : sans cette liste, les utilisateurs existants resteraient sur l'ancien
// déploiement, qui sert l'ancien code (pas de sauvegarde du Clausier Personnel avant l'API v4).
// Une adresse saisie à la main dans Paramètres avancés n'est jamais remplacée.
const ANCIENNES_WEBAPP_URLS = [
  'https://script.google.com/macros/s/AKfycbwlew8sAl_APmmZS5bpedGnSf6Ukn0Tvs3S93BGGwt6pwUMzg1uwfOWq91zEhTUVJG9/exec'
];
const DEFAULT_SHEET_URL = 'https://docs.google.com/spreadsheets/d/1H2rBzMQzZk74Bk2Z_Mo8lXAdYea7Mi7WfzVruBahd_I/edit';

chrome.runtime.onInstalled.addListener((details) => {
  // Tout est enchaîné séquentiellement (await) dans une seule chaîne asynchrone : sur une
  // installation fraîche, on ne doit ouvrir les paramètres qu'une fois l'import terminé, sans
  // quoi la page Options se charge (et lit le storage) avant la fin du fetch réseau de
  // pullFromSheet(), et affiche "Mes snippets (0)" même si l'import réussit juste après.
  (async () => {
    const { syncSettings } = await chrome.storage.sync.get(['syncSettings']);
    const isFreshInstall = details.reason === 'install' && !syncSettings;

    const defaults = {
      webAppUrl: DEFAULT_WEBAPP_URL,
      sheetUrl: DEFAULT_SHEET_URL,
      autoSyncMinutes: 60,
      expansionDelayMs: 500,
      sauvegardeClausier: true,
      statistiquesUtilisation: true
    };
    const merged = { ...defaults, ...(syncSettings || {}) };
    // La synchro auto toutes les heures est active par défaut : si elle est encore désactivée
    // (valeur héritée d'avant l'introduction de ce défaut), on la (ré)active à chaque installation/mise à jour.
    if (!merged.autoSyncMinutes) merged.autoSyncMinutes = 60;
    if (ANCIENNES_WEBAPP_URLS.includes(merged.webAppUrl)) merged.webAppUrl = DEFAULT_WEBAPP_URL;
    // Réglages de la mise à jour en mode développeur, retirée en v2.23.0.
    delete merged.autoCheckUpdates;
    delete merged.localFolderPath;
    await chrome.storage.sync.set({ syncSettings: merged });
    await chrome.storage.local.remove(['updateCheck']);
    chrome.alarms.clear(ANCIENNE_ALARME_MAJ);
    chrome.action.setBadgeText({ text: '' }); // le badge « ⬆ » d'une mise à jour signalée

    const { snippets } = await chrome.storage.local.get(['snippets']);
    if (!snippets) await chrome.storage.local.set({ snippets: [] });

    if (isFreshInstall) {
      // Première installation : importe les snippets partagés AVANT d'ouvrir les paramètres
      // (pour inciter à épingler l'extension), afin que la page affiche déjà les snippets dès son ouverture.
      await pullFromSheet().catch(() => {});
    }

    // Tutoriel : à l'installation initiale seulement, jamais à une mise à jour (il reste
    // accessible depuis le popup). Il remplace l'ouverture des Paramètres et invite lui-même à
    // épingler l'extension.
    if (details.reason === 'install') {
      chrome.tabs.create({ url: chrome.runtime.getURL('tutoriel.html') });
    }
    // Nouveautés (#91) : pastille rouge jusqu'à l'ouverture du popup, qui ouvre alors la page.
    // Jamais à l'installation (le tutoriel s'ouvre), ni pour une version sans nouveauté visible.
    if (details.reason === 'update' && nouveautesAMontrer(details.previousVersion)) {
      await chrome.storage.local.set({ nouveautesNonVues: true });
    }

    // Première sauvegarde du Clausier Personnel dès l'installation de la mise à jour, sans
    // attendre l'alarme : c'est elle qui récupère les snippets locaux déjà existants.
    await sauvegarderClausierPersonnel()
      .catch(e => console.error('[DatAviso] Sauvegarde du Clausier Personnel :', e.message));

    scheduleAlarms();
    majMenusAdmin().catch(e => console.error('[DatAviso] Menu du mode administrateur :', e.message));
    actualiserBadgeAdmin().catch(e => console.error('[DatAviso] Mode administrateur :', e.message));
  })();
});

chrome.runtime.onStartup.addListener(() => {
  scheduleAlarms();
  majMenusAdmin().catch(e => console.error('[DatAviso] Menu du mode administrateur :', e.message));
  // Le badge ne survit pas à un redémarrage du navigateur.
  actualiserBadgeAdmin().catch(e => console.error('[DatAviso] Mode administrateur :', e.message));
});

// Note : pas de listener chrome.action.onClicked ici — un "default_popup" est déclaré dans le
// manifest (popup.html), donc Chrome affiche directement le popup au clic sur l'icône et
// n'émet jamais cet événement.

// Recréer l'alarme la repousse d'une période entière : appelée au démarrage de Chrome, à chaque
// mise à jour et à chaque réglage modifié, elle ne se déclenchait jamais sur un poste où Chrome
// reste ouvert moins d'une heure. La première synchro part donc une minute après, puis à la
// fréquence réglée ; une alarme déjà à la bonne fréquence est laissée telle quelle.
function scheduleAlarms() {
  chrome.storage.sync.get(['syncSettings'], (res) => {
    const minutes = (res.syncSettings || {}).autoSyncMinutes;
    chrome.alarms.get(SYNC_ALARM, (alarme) => {
      if (!(minutes > 0)) { chrome.alarms.clear(SYNC_ALARM); return; }
      if (alarme && alarme.periodInMinutes === minutes) return;
      chrome.alarms.create(SYNC_ALARM, { delayInMinutes: 1, periodInMinutes: minutes });
    });
  });
}

// Les erreurs (réseau hors ligne, Web App inaccessible...) sont
// attendues de temps en temps sur un déclenchement en arrière-plan : sans .catch() ici, un
// simple "Failed to fetch" devenait une promesse rejetée non gérée ("Uncaught (in promise)").
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === SYNC_ALARM) {
    synchroniser().catch(e => console.error('[DatAviso] Échec de la synchro automatique :', e.message));
  }
});

// ---------- Récupération en lecture seule depuis Google Sheets ----------
// L'extension ne modifie jamais le Sheet : les données affichées remplacent entièrement les
// snippets locaux à chaque récupération (rien à fusionner, il n'y a plus d'édition locale à préserver).

async function pullFromSheet() {
  const { syncSettings } = await chrome.storage.sync.get(['syncSettings']);
  if (!syncSettings || !syncSettings.webAppUrl) throw new Error('URL du Web App non configurée');

  const res = await fetch(syncSettings.webAppUrl);
  const remoteRaw = await res.json();
  if (!Array.isArray(remoteRaw)) throw new Error('Réponse invalide du Web App');

  const snippets = remoteRaw.map(s => ({
    trigger: s.trigger,
    content: s.content
  }));

  // Garde-fou : un tableau distant vide n'écrase jamais une liste locale non vide. Sans cela, un
  // tableau accidentellement vidé se propage à l'extension à la synchro suivante, et la dernière
  // copie des snippets disparaît avec. La copie locale est conservée et l'anomalie signalée dans
  // la page Paramètres ; vider délibérément le tableau reste possible en supprimant d'abord les
  // snippets locaux, ou en réinstallant l'extension.
  const { snippets: locaux } = await chrome.storage.local.get(['snippets']);
  if (!snippets.length && locaux && locaux.length) {
    await chrome.storage.local.set({
      syncWarning: {
        at: new Date().toISOString(),
        kept: locaux.length,
        message: `Le tableau Google Sheets est revenu vide alors que ${locaux.length} snippets étaient enregistrés. ` +
                 `Ils ont été conservés et n'ont pas été écrasés : vérifiez le tableau (Fichier > Historique des versions).`
      }
    });
    throw new Error('Tableau distant vide : synchro ignorée pour ne pas perdre les snippets locaux');
  }

  await chrome.storage.local.set({ snippets, lastSync: new Date().toISOString(), syncWarning: null });
  await lireChampsCommuns(syncSettings.webAppUrl)
    .catch(e => console.error('[DatAviso] Champs désignés :', e.message));
  return snippets;
}

// Champs de saisie désignés par le garant (onglet "Champs", #193) : chacun y voit les icônes des
// clausiers. Un script antérieur à l'API 8 renvoie le tableau des snippets : on n'y touche pas.
async function lireChampsCommuns(webAppUrl) {
  const url = webAppUrl + (webAppUrl.includes('?') ? '&' : '?') + 'champs=1';
  const data = await (await fetch(url, { cache: 'no-store' })).json();
  if (!data || data.api !== 'champs' || !Array.isArray(data.champs)) return;
  await chrome.storage.local.set({ champsCommuns: data.champs });
}

// Synchro complète : récupération du Clausier Commun, puis sauvegarde du Clausier Personnel, à
// la même fréquence. La sauvegarde a lieu même si la récupération échoue (et inversement) : les
// deux sont indépendantes, seule l'erreur de récupération est renvoyée à l'appelant.
async function synchroniser() {
  try {
    return await pullFromSheet();
  } finally {
    await sauvegarderClausierPersonnel()
      .catch(e => console.error('[DatAviso] Sauvegarde du Clausier Personnel :', e.message));
    await envoyerStatistiques()
      .catch(e => console.error('[DatAviso] Statistiques d\'utilisation :', e.message));
    await actualiserBadgeAdmin()
      .catch(e => console.error('[DatAviso] Mode administrateur :', e.message));
  }
}

// ---------- Sauvegarde du Clausier Personnel ----------
// Copie anonyme des snippets locaux dans l'onglet "Local_Snippets_Backup" du Google Sheets, pour
// enrichir le Clausier Commun. Ce n'est pas une sauvegarde restaurable : l'extension ne relit
// jamais cet onglet, l'export reste la copie personnelle de l'utilisateur.
//
// Seuls les snippets ajoutés ou modifiés depuis la dernière sauvegarde réussie partent : on garde
// une empreinte du contenu envoyé par déclencheur (backupEmpreintes). Comparer à l'état stocké
// plutôt que d'intercepter chaque écriture couvre d'un coup l'édition sur Aviso, les Paramètres,
// l'import, et les snippets antérieurs à cette fonction (aucune empreinte : tout part la première
// fois). Un échec ne met pas les empreintes à jour : l'envoi est retenté à la synchro suivante.
const SAUVEGARDE_LOT = 200;

function empreinte(texte) {
  // FNV-1a 32 bits : il ne s'agit que de détecter un changement, pas de sécurité.
  let h = 0x811c9dc5;
  for (let i = 0; i < texte.length; i++) {
    h ^= texte.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16);
}

async function refUtilisateur() {
  // Identifiant aléatoire, sans lien avec le compte : stocké dans storage.sync pour rester le
  // même sur tous les postes de l'utilisateur.
  const { refUser } = await chrome.storage.sync.get(['refUser']);
  if (refUser) return refUser;
  const nouveau = crypto.randomUUID();
  await chrome.storage.sync.set({ refUser: nouveau });
  return nouveau;
}

async function sauvegarderClausierPersonnel() {
  const { syncSettings } = await chrome.storage.sync.get(['syncSettings']);
  const settings = syncSettings || {};
  if (settings.sauvegardeClausier === false) return { statut: 'desactivee', envoyes: 0 };
  if (!settings.webAppUrl) return { statut: 'sans-tableau', envoyes: 0 };

  const { localSnippets, backupEmpreintes } = await chrome.storage.local.get(['localSnippets', 'backupEmpreintes']);
  const liste = (localSnippets || []).filter(s => s && s.trigger);
  const empreintes = {};
  // Les déclencheurs supprimés sont oubliés : recréés plus tard, ils repartiront.
  liste.forEach(s => {
    if (backupEmpreintes && backupEmpreintes[s.trigger]) empreintes[s.trigger] = backupEmpreintes[s.trigger];
  });
  const aEnvoyer = liste.filter(s => empreintes[s.trigger] !== empreinte(String(s.content || '')));
  if (!aEnvoyer.length) {
    await chrome.storage.local.set({ backupEmpreintes: empreintes });
    return { statut: liste.length ? 'a-jour' : 'vide', envoyes: 0 };
  }

  // Rien n'est posté à un script qui ne se déclare pas compatible : une version ancienne de
  // Code.gs vidait tout le tableau sur n'importe quel POST.
  const sonde = settings.webAppUrl + (settings.webAppUrl.includes('?') ? '&' : '?') + 'probe=backup';
  let signature;
  try {
    signature = await (await fetch(sonde, { cache: 'no-store' })).json();
  } catch {
    throw new Error('Script Google Sheets injoignable ou réponse illisible');
  }
  if (Array.isArray(signature) || !signature || signature.api !== 'backup') {
    throw new Error('Script Google Sheets sans sauvegarde (à redéployer en "Nouvelle version") : envoi reporté');
  }

  const refUser = await refUtilisateur();
  for (let i = 0; i < aEnvoyer.length; i += SAUVEGARDE_LOT) {
    const lot = aEnvoyer.slice(i, i + SAUVEGARDE_LOT)
      .map(s => ({ trigger: s.trigger, content: String(s.content || '') }));
    const res = await fetch(settings.webAppUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'backup', refUser, snippets: lot })
    });
    const data = res.ok ? await res.json().catch(() => null) : null;
    if (!data || !data.ok) throw new Error((data && data.error) || `Sauvegarde refusée (${res.status})`);
    // Enregistré lot par lot : un échec au milieu ne renvoie pas ce qui est déjà passé.
    lot.forEach(s => { empreintes[s.trigger] = empreinte(s.content); });
    await chrome.storage.local.set({ backupEmpreintes: empreintes, lastBackup: new Date().toISOString() });
  }
  return { statut: 'envoyee', envoyes: aEnvoyer.length };
}

// ---------- Statistiques d'utilisation ----------
// Compteurs anonymes, pour mesurer l'adoption et savoir quelles fonctions servent : combien de
// fois chaque fonction a servi, par jour. Jamais le texte tapé ou inséré, ni l'adresse d'une page,
// ni un déclencheur, ni une donnée d'Aviso. Les pages et le script de contenu signalent un usage
// par un message STAT ; tout est compté ici, à la file (fileStats), pour que deux onglets qui
// comptent en même temps ne s'écrasent pas.
//
// Envoi avec la synchro, dans l'onglet "Statistiques" du Google Sheets : une ligne par
// utilisateur et par jour, que le script remplace à chaque envoi. On envoie donc les totaux du
// jour, jamais un écart : un envoi répété ou retenté ne compte rien deux fois. Le jour courant
// part même sans aucun usage (la ligne dit alors seulement que l'extension est installée et
// active), puis à nouveau dès qu'un compteur bouge. Une fois envoyés, les jours passés sont
// oubliés : rien ne s'accumule dans le navigateur.
const STATS_CLES = [
  'clavier_commun', 'clavier_perso', 'clavier_hors_aviso',
  'aviso_commun', 'aviso_perso', 'aviso_crayon', 'aviso_crayon_commun', 'aviso_plus', 'aviso_plus_commun', 'aviso_dataviso',
  'aviso_sitesecurite', 'aviso_legifrance', 'aviso_corbeille', 'aviso_annuler', 'aviso_avis', 'aviso_conformite', 'aviso_relecture', 'aviso_filtre_avis',
  'reglage_sauvegarde_off', 'reglage_sauvegarde_on',
  'reglage_lien_sgo_off', 'reglage_lien_sgo_on',
  'reglage_lien_sharepoint_off', 'reglage_lien_sharepoint_on',
  'reglage_lien_explorateur_off', 'reglage_lien_explorateur_on',
  'reglage_statistiques_on',
  'reglage_mode_avis_boutons', 'reglage_mode_avis_menu',
  'reglage_filtre_plans_last_edited', 'reglage_filtre_plans_concern_collab', 'reglage_filtre_plans_is_ca',
  'reglage_filtre_plans_cb_in', 'reglage_filtre_plans_cb_manages', 'reglage_filtre_plans_accompagnant',
  'reglage_source_erp_sitesecurite_off', 'reglage_source_erp_sitesecurite_on', 'reglage_source_erp_legifrance_off', 'reglage_source_erp_legifrance_on',
  'reglage_source_hab_sitesecurite_off', 'reglage_source_hab_sitesecurite_on', 'reglage_source_hab_legifrance_off', 'reglage_source_hab_legifrance_on',
  'reglage_source_bup_incendie_sitesecurite_off', 'reglage_source_bup_incendie_sitesecurite_on', 'reglage_source_bup_incendie_legifrance_off', 'reglage_source_bup_incendie_legifrance_on',
  'reglage_source_bup_acces_sitesecurite_off', 'reglage_source_bup_acces_sitesecurite_on', 'reglage_source_bup_acces_legifrance_off', 'reglage_source_bup_acces_legifrance_on',
  'reglage_source_hand_legifrance_off', 'reglage_source_hand_legifrance_on',
  'reglage_source_hand_hab_legifrance_off', 'reglage_source_hand_hab_legifrance_on',
  'reglage_source_hand_travail_legifrance_off', 'reglage_source_hand_travail_legifrance_on',
  'reglage_modif_expansion_off', 'reglage_modif_expansion_on',
  'reglage_modif_champs_designes_off', 'reglage_modif_champs_designes_on',
  'reglage_modif_icones_perso_off', 'reglage_modif_icones_perso_on',
  'reglage_modif_icones_commun_off', 'reglage_modif_icones_commun_on',
  'reglage_modif_icones_dataviso_off', 'reglage_modif_icones_dataviso_on',
  'reglage_modif_corbeille_off', 'reglage_modif_corbeille_on',
  'reglage_modif_hauteur_champs_off', 'reglage_modif_hauteur_champs_on',
  'reglage_modif_relecture_off', 'reglage_modif_relecture_on',
  'reglage_modif_filtre_avis_off', 'reglage_modif_filtre_avis_on',
  'reglage_modif_titre_affaire_off', 'reglage_modif_titre_affaire_on',
  'reglage_modif_recherche_auto_off', 'reglage_modif_recherche_auto_on',
  'reglage_modif_roue_parametres_off', 'reglage_modif_roue_parametres_on',
  'reglage_modif_par_page_off', 'reglage_modif_par_page_on',
  'reglage_modif_nettoyage_off', 'reglage_modif_nettoyage_on',
  'reglage_modif_suppression_off', 'reglage_modif_suppression_on',
  'reglage_modif_etendue_mission_off', 'reglage_modif_etendue_mission_on',
  'reglage_modif_reformulation_off', 'reglage_modif_reformulation_on',
  'reglage_modif_commentaire_sgo_off', 'reglage_modif_commentaire_sgo_on',
  'lien_sgo', 'lien_sharepoint', 'lien_explorateur',
  'import_dataviso', 'clausier_import', 'clausier_export',
  'popup', 'parametres', 'tutoriel', 'nouveautes',
  'nettoyage_aviso', 'nettoyage_source', 'nettoyage_copie',
  'nettoyage_opt_recu', 'nettoyage_opt_longueur', 'nettoyage_opt_regrouper',
  'nettoyage_copier_nom', 'provisoires_tout_supprimer',
  'parametres_plans_affaires', 'reglage_filtre_plans_favourites', 'aviso_par_page_choisi',
  'admin_activation', 'admin_desactivation', 'admin_installations_vues', 'admin_revue_tableau', 'admin_reforme_verifier', 'admin_reforme_vue', 'admin_actualiser', 'admin_statistiques',
  'admin_statistiques_jour', 'admin_statistiques_intervalle',
  'admin_statistiques_pilotage', 'admin_statistiques_fonctions', 'admin_statistiques_tableau',
  'admin_statistiques_comparer_on', 'admin_statistiques_comparer_off', 'admin_statistiques_famille', 'admin_statistiques_tri',
  'admin_statistiques_bloc_on', 'admin_statistiques_bloc_off', 'admin_statistiques_dispo_matin', 'admin_statistiques_dispo_mois',
  'admin_statistiques_dispo_tout', 'admin_statistiques_objectif', 'admin_statistiques_sans_admin_on', 'admin_statistiques_sans_admin_off',
  'admin_statistiques_deplacer', 'admin_statistiques_redimensionner', 'admin_statistiques_largeur', 'admin_statistiques_disposition_origine',
  'admin_clic_droit_perso', 'admin_clic_droit_commun', 'admin_clic_droit_champ', 'admin_clic_droit_issue', 'admin_champ_plus', 'admin_champ_plus_commun', 'admin_champ_crayon', 'admin_champ_crayon_commun', 'admin_supprimer_commun', 'admin_champ_perso', 'admin_champ_commun', 'admin_champ_oubli'
];
let fileStats = Promise.resolve();

function aLaFileStats(tache) {
  const suite = fileStats.then(tache);
  fileStats = suite.catch(() => {});
  return suite;
}

async function statistiquesActives() {
  const { syncSettings } = await chrome.storage.sync.get(['syncSettings']);
  return (syncSettings || {}).statistiquesUtilisation !== false;
}

function compterUsage(cle) {
  if (!STATS_CLES.includes(cle)) return Promise.resolve();
  return aLaFileStats(async () => {
    if (!(await statistiquesActives())) return;
    const jour = jourLocal();
    const { statsJours } = await chrome.storage.local.get(['statsJours']);
    const jours = statsJours || {};
    const compteurs = jours[jour] = jours[jour] || {};
    compteurs[cle] = (compteurs[cle] || 0) + 1;
    await chrome.storage.local.set({ statsJours: jours });
  });
}

async function envoyerStatistiques() {
  const { syncSettings } = await chrome.storage.sync.get(['syncSettings']);
  const settings = syncSettings || {};
  if (settings.statistiquesUtilisation === false) {
    // Désactivé : ce qui n'est pas encore parti ne partira jamais.
    await aLaFileStats(() => chrome.storage.local.remove(['statsJours', 'statsEnvoyes']));
    return { statut: 'desactivee', envoyes: 0 };
  }
  if (!settings.webAppUrl) return { statut: 'sans-tableau', envoyes: 0 };

  const aujourdhui = jourLocal();
  const { statsJours, statsEnvoyes, localSnippets, importedArticles } = await chrome.storage.local.get(
    ['statsJours', 'statsEnvoyes', 'localSnippets', 'importedArticles']);
  const envoyes = statsEnvoyes || {};
  const jours = { ...(statsJours || {}) };
  jours[aujourdhui] = jours[aujourdhui] || {};
  // État de l'installation, joint au jour courant seulement : il dit l'adoption (version déployée,
  // Clausier Personnel commencé, DatAviso AI utilisé), pas un usage.
  const etat = {
    version: chrome.runtime.getManifest().version,
    snippetsPerso: (localSnippets || []).length,
    articlesDataviso: (importedArticles || []).length
  };
  // Le jour courant repart quand ses compteurs ou l'état changent. Un jour passé repart une
  // dernière fois avec ses totaux définitifs, sans l'état (le script garde celui déjà reçu), puis
  // il est oublié.
  const marque = (date) => empreinte(JSON.stringify(jours[date]) + (date === aujourdhui ? JSON.stringify(etat) : ''));
  const lot = Object.keys(jours).sort()
    .filter(date => envoyes[date] !== marque(date))
    .map(date => ({ date, ...(date === aujourdhui ? etat : {}), compteurs: jours[date] }));
  if (!lot.length) return { statut: 'a-jour', envoyes: 0 };

  const sonde = settings.webAppUrl + (settings.webAppUrl.includes('?') ? '&' : '?') + 'probe=stats';
  let signature;
  try {
    signature = await (await fetch(sonde, { cache: 'no-store' })).json();
  } catch {
    throw new Error('Script Google Sheets injoignable ou réponse illisible');
  }
  if (Array.isArray(signature) || !signature || signature.api !== 'stats') {
    throw new Error('Script Google Sheets sans statistiques (à redéployer en "Nouvelle version") : envoi reporté');
  }

  const refUser = await refUtilisateur();
  const res = await fetch(settings.webAppUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action: 'stats', refUser, jours: lot })
  });
  const data = res.ok ? await res.json().catch(() => null) : null;
  if (!data || !data.ok) throw new Error((data && data.error) || `Statistiques refusées (${res.status})`);

  // Relu dans la file : un usage compté pendant l'envoi ne doit pas être effacé. Le jour courant
  // reste (il continue de compter) ; les jours passés envoyés sont oubliés.
  await aLaFileStats(async () => {
    const etatActuel = await chrome.storage.local.get(['statsJours', 'statsEnvoyes']);
    const restants = etatActuel.statsJours || {};
    const memo = etatActuel.statsEnvoyes || {};
    lot.forEach(j => {
      if (j.date === aujourdhui) memo[j.date] = empreinte(JSON.stringify(j.compteurs) + JSON.stringify(etat));
      else { delete restants[j.date]; delete memo[j.date]; }
    });
    // Un jour passé qui n'a plus rien à envoyer n'a plus besoin de son empreinte.
    Object.keys(memo).forEach(d => { if (d < aujourdhui && !restants[d]) delete memo[d]; });
    await chrome.storage.local.set({ statsJours: restants, statsEnvoyes: memo });
  });
  return { statut: 'envoyee', envoyes: lot.length };
}

// Un import DatAviso AI peut partir du popup comme des Paramètres : on le compte à sa source
// commune, la date d'import qu'ils écrivent tous deux. Supprimer un article ne la change pas.
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local' || !changes.importedMeta) return;
  const avant = changes.importedMeta.oldValue, apres = changes.importedMeta.newValue;
  if (apres && apres.importedAt && (!avant || avant.importedAt !== apres.importedAt)) {
    compterUsage('import_dataviso');
  }
});

// ---------- Mode administrateur (#119) ----------
// Page de statistiques : seules deux dates « AAAA-MM-JJ » passent au script (#148), qui en tire
// les postes distincts de l'intervalle, et `sansAdmin` (écarter les postes administrateurs).
function bornesStatistiques(params) {
  const date = (v) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '');
  const debut = date(params && params.debut), fin = date(params && params.fin);
  return { ...(debut && fin ? { debut, fin } : {}), ...(params && params.sansAdmin === true ? { sansAdmin: true } : {}) };
}

// Réservé au garant du Clausier Commun. Le code administrateur n'est jamais dans l'extension
// (son code est public) : il est vérifié par le script Apps Script, qui n'en garde qu'une
// empreinte. Saisi dans les Paramètres, il est retenu dans storage.local (ce poste seulement,
// jamais synchronisé) et présenté à chaque demande, dans le corps du POST.
//
// Le script sert le mode administrateur en lecture, sauf « proposer » (une ligne de
// sauvegarde), « modifier » et « ajouter » (Clausier Commun, crayon et « + » bleus d'Aviso).
// Un script resté en API 6 ne connaît pas ?probe=admin et renvoie le Clausier Commun :
// on ne lui envoie alors pas le code.
async function demandeAdmin(demande, { code, params } = {}) {
  const { syncSettings } = await chrome.storage.sync.get(['syncSettings']);
  const settings = syncSettings || {};
  if (!settings.webAppUrl) throw new Error('Adresse de l\'application Web non configurée');
  const codeAdmin = code !== undefined ? code : (await chrome.storage.local.get(['adminCode'])).adminCode;
  if (!codeAdmin) throw new Error('Mode administrateur inactif');

  const sonde = settings.webAppUrl + (settings.webAppUrl.includes('?') ? '&' : '?') + 'probe=admin';
  let signature;
  try {
    signature = await (await fetch(sonde, { cache: 'no-store' })).json();
  } catch {
    throw new Error('Script Google Sheets injoignable ou réponse illisible');
  }
  if (Array.isArray(signature) || !signature || signature.api !== 'admin') {
    throw new Error('Script Google Sheets sans mode administrateur (à redéployer en "Nouvelle version")');
  }

  const res = await fetch(settings.webAppUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ ...(params || {}), action: 'admin', code: codeAdmin, demande })
  });
  const data = res.ok ? await res.json().catch(() => null) : null;
  if (!data) throw new Error(`Réponse illisible du script (${res.status})`);
  // Code changé dans le tableau depuis l'activation : le mode se désactive sur ce poste plutôt
  // que de réessayer à chaque synchro et d'épuiser les essais autorisés.
  if (data.refuse && code === undefined) await chrome.storage.local.remove(['adminCode']);
  if (!data.ok) throw new Error(data.error || 'Demande refusée');
  return data;
}

// Compteurs de l'icône, en mode administrateur : nouvelles installations et propositions à
// revoir. Chrome n'affiche qu'un badge, d'une seule couleur : il montre le total, en rouge s'il y
// a une installation nouvelle, sinon en jaune ; l'infobulle et le popup détaillent les deux.
// Une installation est « vue » quand l'administrateur la marque dans le popup (adminDepuis : date
// de ce geste ; adminInstallationsVues : celles du jour même, que la date seule ne distingue pas).
// Les propositions ne se marquent pas : leur nombre retombe quand la revue est préparée.
const BADGE_ROUGE = '#d93025';

// Changements de réglementation à vérifier le jour venu (liens réglementaires, tables, trames
// Aviso) : alerte rouge du mode administrateur dès la date d'effet, jusqu'au clic sur « Vu ».
const REFORMES = [
  { id: 'bup-2027', date: '2027-01-01', titre: 'Réforme BUP en vigueur (R. 144 du CCH)',
    url: 'https://www.legifrance.gouv.fr/codes/id/LEGISCTA000052644991/' }
];

async function reformesAVerifier() {
  const { adminReformesVues } = await chrome.storage.local.get(['adminReformesVues']);
  return REFORMES.filter(r => r.date <= jourLocal() && !(adminReformesVues || []).includes(r.id));
}
const BADGE_JAUNE = '#f9ab00';

async function actualiserBadgeAdmin() {
  const { adminCode, adminDepuis, adminInstallationsVues } = await chrome.storage.local.get(
    ['adminCode', 'adminDepuis', 'adminInstallationsVues']);
  if (!adminCode) {
    await chrome.storage.local.remove(['adminEtat', 'statsCache']);
    await afficherBadgeAdmin(null);
    return null;
  }
  const data = await demandeAdmin('etat', { params: { depuis: adminDepuis || jourLocal() } });
  const vues = adminInstallationsVues || [];
  const nouvelles = (data.installations || []).filter(i => i && !vues.includes(i.ref));
  const etat = {
    installations: nouvelles.length,
    refsInstallations: (data.installations || []).map(i => i.ref),
    revue: Number(data.revue) || 0,
    reformes: await reformesAVerifier(),
    at: new Date().toISOString()
  };
  await chrome.storage.local.set({ adminEtat: etat });
  await afficherBadgeAdmin(etat);
  return etat;
}

// Badge unique de Chrome : compteurs du mode administrateur et nouveautés d'une mise à jour (#91),
// pour tous les utilisateurs.
async function afficherBadgeAdmin(etat) {
  const inst = etat ? etat.installations : 0;
  const revue = etat ? etat.revue : 0;
  const reformes = (etat && etat.reformes) || [];
  const { nouveautesNonVues } = await chrome.storage.local.get(['nouveautesNonVues']);
  const nouveautes = nouveautesNonVues ? 1 : 0;
  const total = inst + revue + reformes.length + nouveautes;
  await chrome.action.setBadgeText({ text: total ? (total > 99 ? '99+' : String(total)) : '' });
  if (total) {
    const rouge = inst || reformes.length || nouveautes;
    await chrome.action.setBadgeBackgroundColor({ color: rouge ? BADGE_ROUGE : BADGE_JAUNE });
    // Chiffres noirs sur le jaune, blancs sur le rouge (setBadgeTextColor : Chrome 110 et plus).
    if (chrome.action.setBadgeTextColor) await chrome.action.setBadgeTextColor({ color: rouge ? '#ffffff' : '#000000' });
  }
  const details = [];
  if (inst) details.push(`${inst} nouvelle${inst > 1 ? 's' : ''} installation${inst > 1 ? 's' : ''}`);
  if (revue) details.push(`${revue} proposition${revue > 1 ? 's' : ''} à revoir`);
  for (const r of reformes) details.push(`${r.titre}, à vérifier`);
  if (nouveautes) details.push('nouveautés de la mise à jour');
  await chrome.action.setTitle({ title: details.length ? `DatAviso — ${details.join(', ')}` : 'DatAviso' });
}

// Marque les installations actuelles comme vues (bouton du popup).
async function marquerInstallationsVues() {
  const { adminEtat } = await chrome.storage.local.get(['adminEtat']);
  const etat = { ...(adminEtat || {}), installations: 0 };
  await chrome.storage.local.set({
    adminDepuis: jourLocal(),
    adminInstallationsVues: (adminEtat && adminEtat.refsInstallations) || [],
    adminEtat: etat
  });
  await afficherBadgeAdmin(etat);
}

// Marque une réforme comme vérifiée (bouton « Vu » du popup).
async function marquerReformeVue(id) {
  const { adminReformesVues, adminEtat } = await chrome.storage.local.get(['adminReformesVues', 'adminEtat']);
  const etat = { ...(adminEtat || {}), reformes: ((adminEtat && adminEtat.reformes) || []).filter(r => r.id !== id) };
  await chrome.storage.local.set({ adminReformesVues: [...(adminReformesVues || []), id], adminEtat: etat });
  await afficherBadgeAdmin(etat);
}

// ---------- Mode administrateur : clic droit sur un champ de saisie ----------
// Le menu n'existe qu'en mode administrateur : une installation ordinaire n'a aucune entrée dans
// le clic droit (la permission contextMenus est déclarée pour tous, elle ne sert qu'à ce menu).
// Le clic ouvre la fenêtre de création dans le cadre cliqué (content.js). Pour une proposition au
// Clausier Commun, la fenêtre renvoie un jeton à usage unique remis ici au clic : le script de
// contenu ne peut demander une écriture du mode administrateur qu'à la suite de ce geste.
const MENU_ADMIN_PERSO = 'dataviso-admin-perso';
const MENU_ADMIN_COMMUN = 'dataviso-admin-commun';
const MENU_ADMIN_CHAMP = 'dataviso-admin-champ';
const MENU_ADMIN_ISSUE = 'dataviso-admin-issue';
const JETON_DUREE_MS = 30 * 60 * 1000;

async function majMenusAdmin() {
  const { adminCode } = await chrome.storage.local.get(['adminCode']);
  await chrome.contextMenus.removeAll();
  if (!adminCode) return;
  chrome.contextMenus.create({ id: MENU_ADMIN_PERSO, title: 'DatAviso : créer un snippet personnel…', contexts: ['editable', 'selection'] });
  chrome.contextMenus.create({ id: MENU_ADMIN_COMMUN, title: 'DatAviso : proposer au Clausier Commun…', contexts: ['editable', 'selection'] });
  chrome.contextMenus.create({ id: MENU_ADMIN_CHAMP, title: 'DatAviso : activer le clausier sur ce champ', contexts: ['editable'] });
  chrome.contextMenus.create({ id: MENU_ADMIN_ISSUE, title: 'DatAviso : créer une issue GitHub…', contexts: ['page', 'frame', 'editable', 'selection', 'link', 'image'] });
}

// Jeton de proposition : remis au clic droit « proposer », ou au clic (réel, vérifié par le script
// de contenu) sur le « + » d'un champ retenu, seule autre porte vers une proposition.
async function nouveauJeton() {
  const jeton = crypto.randomUUID();
  // storage.session : le service worker peut s'arrêter pendant que la fenêtre est ouverte.
  await chrome.storage.session.set({ jetonProposition: { jeton, expire: Date.now() + JETON_DUREE_MS } });
  return jeton;
}

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  const mode = { [MENU_ADMIN_PERSO]: 'perso', [MENU_ADMIN_COMMUN]: 'commun', [MENU_ADMIN_CHAMP]: 'champ', [MENU_ADMIN_ISSUE]: 'issue' }[info.menuItemId];
  if (!tab || !mode) return;
  compterUsage('admin_clic_droit_' + mode);
  const jeton = mode === 'commun' ? await nouveauJeton() : null;
  const msg = { type: 'DATAVISO_CLIC_DROIT', mode, selection: info.selectionText || '', jeton };
  // Pas de script de contenu (page chrome://, onglet ouvert avant l'installation) : rien à faire.
  const envoyer = (frameId, m, suite) => chrome.tabs.sendMessage(tab.id, m, { frameId },
    (r) => { void chrome.runtime.lastError; if (suite) suite(r); });
  // Sans réponse du script de contenu, l'issue s'ouvre quand même, avec la page seule.
  const suite = mode !== 'issue' ? undefined : (r) => chrome.tabs.create({ index: tab.index + 1, url: urlNouvelleIssue([
    ['Page', adresseSansParametres(info.pageUrl)],
    ['Cadre', adresseSansParametres(info.frameUrl)],
    ...((r && r.references) || []),
    ['Version', 'DatAviso v' + chrome.runtime.getManifest().version]
  ]) });
  if (!info.frameId) return envoyer(0, msg, suite);
  // Champ dans un cadre (éditeur riche TinyMCE…) : la page principale le prend en charge, pour
  // que fenêtre et icônes s'affichent hors du cadre ; sinon (cadre d'une autre origine), le cadre.
  envoyer(0, { ...msg, cadre: true }, (r) => {
    if (!r || !r.ok) envoyer(info.frameId, msg, suite);
    else if (suite) suite(r);
  });
});

// Rend le jeton consommé, à remettre par rendreJeton si la demande échoue, ou null s'il n'est pas valable.
async function consommerJeton(jeton) {
  const { jetonProposition } = await chrome.storage.session.get(['jetonProposition']);
  const valide = !!jeton && !!jetonProposition && jetonProposition.jeton === jeton && jetonProposition.expire > Date.now();
  if (!valide) return null;
  await chrome.storage.session.remove(['jetonProposition']);
  return jetonProposition;
}

// Demande échouée (réseau coupé, verrou du tableau occupé) : la fenêtre reste ouverte, le clic
// suivant doit pouvoir aboutir. Sauf si une autre fenêtre a reçu son jeton entre-temps.
async function rendreJeton(jeton) {
  const { jetonProposition } = await chrome.storage.session.get(['jetonProposition']);
  if (!jetonProposition) await chrome.storage.session.set({ jetonProposition: jeton });
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local' || !changes.adminCode) return;
  majMenusAdmin().catch(e => console.error('[DatAviso] Menu du mode administrateur :', e.message));
  // Nouvelle activation : seules les installations à venir sont « nouvelles ».
  const suite = changes.adminCode.newValue
    ? chrome.storage.local.set({ adminDepuis: jourLocal(), adminInstallationsVues: [] })
    : chrome.storage.local.remove(['adminDepuis', 'adminInstallationsVues']);
  suite.then(actualiserBadgeAdmin)
    .catch(e => console.error('[DatAviso] Mode administrateur :', e.message));
});

// ---------- Messages des pages de l'extension et du script de contenu ----------

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  // Bouton « Forcer l'actualisation » des Paramètres : même enchaînement que synchroniser(), mais
  // le résultat de la sauvegarde est renvoyé à part, pour être affiché sous le bouton (c'est là
  // qu'on voit si le script Apps Script a bien été redéployé).
  if (msg.type === 'PULL_FROM_SHEET') {
    (async () => {
      const reponse = {};
      try {
        reponse.merged = await pullFromSheet();
        reponse.ok = true;
      } catch (e) {
        reponse.ok = false;
        reponse.error = e.message;
      }
      try {
        reponse.sauvegarde = { ok: true, ...(await sauvegarderClausierPersonnel()) };
      } catch (e) {
        reponse.sauvegarde = { ok: false, error: e.message };
      }
      try {
        reponse.statistiques = { ok: true, ...(await envoyerStatistiques()) };
      } catch (e) {
        reponse.statistiques = { ok: false, error: e.message };
      }
      sendResponse(reponse);
    })();
    return true;
  }
  // Pages de l'extension seulement (Paramètres) : le script de contenu tourne sur toute page web
  // et n'a pas à déclencher de demande portant le code administrateur.
  if (msg.type === 'ADMIN') {
    const pageExtension = sender.id === chrome.runtime.id && !!sender.url && sender.url.startsWith(chrome.runtime.getURL(''));
    if (['proposer', 'modifier', 'ajouter', 'supprimer', 'champ', 'oublier-champ'].includes(msg.demande)) {
      // Seules demandes ouvertes au script de contenu, et seulement avec le jeton d'un vrai clic
      // (clic droit, « + » d'un champ retenu, crayon bleu d'Aviso).
      (sender.id === chrome.runtime.id ? consommerJeton(msg.jeton) : Promise.resolve(null))
        .then(jeton => {
          if (!jeton) throw new Error('Demande expirée : recommencez');
          return demandeAdmin(msg.demande, { params: {
            trigger: String(msg.trigger || ''), content: String(msg.content || ''), ancien: String(msg.ancien || ''),
            page: String(msg.page || ''), selecteur: String(msg.selecteur || ''), siNouveau: !!msg.siNouveau } })
            .catch(async e => { await rendreJeton(jeton); throw e; });
        })
        // Écriture directe : le Clausier Commun de ce poste suit tout de suite.
        .then(data => msg.demande !== 'proposer' ? pullFromSheet().catch(() => {}).then(() => data) : data)
        .then(data => sendResponse(data))
        .catch(e => sendResponse({ ok: false, error: e.message }));
      return true;
    }
    if (!pageExtension) {
      sendResponse({ ok: false, error: 'Origine refusée' });
      return false;
    }
    const action = msg.demande === 'etat' ? actualiserBadgeAdmin().then(etat => ({ ok: true, etat }))
      : msg.demande === 'installations-vues' ? marquerInstallationsVues().then(() => ({ ok: true }))
      : msg.demande === 'reforme-vue' ? marquerReformeVue(String(msg.id)).then(() => ({ ok: true }))
      : msg.demande === 'statistiques' ? demandeAdmin('statistiques', { params: bornesStatistiques(msg.params) })
      : demandeAdmin(msg.demande, msg.code !== undefined ? { code: msg.code } : {});
    action.then(data => sendResponse(data))
      .catch(e => sendResponse({ ok: false, error: e.message }));
    return true;
  }
  if (msg.type === 'JETON_PROPOSITION') {
    chrome.storage.local.get(['adminCode']).then(({ adminCode }) => {
      if (sender.id !== chrome.runtime.id || !sender.tab || !adminCode) return { ok: false };
      return nouveauJeton().then(jeton => ({ ok: true, jeton }));
    }).then(sendResponse, () => sendResponse({ ok: false }));
    return true;
  }
  if (msg.type === 'NOUVEAUTES_VUES') {
    chrome.storage.local.remove(['nouveautesNonVues'])
      .then(() => chrome.storage.local.get(['adminEtat']))
      .then(({ adminEtat }) => afficherBadgeAdmin(adminEtat || null))
      .catch(e => console.error('[DatAviso] Nouveautés :', e.message));
    return;
  }
  if (msg.type === 'STAT') {
    compterUsage(msg.cle);
    sendResponse({ ok: true });
    return false;
  }
  // Boutons posés dans Aviso : « Nettoyage des fichiers du CCTP » (#139) et « Paramètres » de la
  // liste Plans Affaires (#201). Un script de contenu n'a pas chrome.tabs. L'onglet s'ouvre à côté
  // de celui d'Aviso.
  const PAGES_OUVERTES = { OUVRIR_NETTOYAGE: 'nettoyage.html', OUVRIR_PARAMETRES_AVISO: 'options.html#reglages-aviso' };
  if (PAGES_OUVERTES[msg.type]) {
    if (sender.id !== chrome.runtime.id) return false;
    const onglet = { url: chrome.runtime.getURL(PAGES_OUVERTES[msg.type]) };
    if (sender.tab) { onglet.index = sender.tab.index + 1; onglet.openerTabId = sender.tab.id; }
    chrome.tabs.create(onglet);
    sendResponse({ ok: true });
    return false;
  }
  if (msg.type === 'RESCHEDULE_ALARM') {
    scheduleAlarms();
    sendResponse({ ok: true });
    return true;
  }
});
