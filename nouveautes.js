// nouveautes.js — page des nouveautés (#91), ouverte par le popup : d'office après une mise à jour
// qui en apporte (pastille rouge, voir nouveautesAMontrer), sinon par le lien « Nouveautés ».

// Fermer l'onglet : même raison que tutoriel.js (window.close() refusé sur un onglet ouvert à la main).
function fermer() {
  chrome.tabs.getCurrent((tab) => {
    if (tab) chrome.tabs.remove(tab.id);
    else window.close();
  });
}
document.getElementById('fermer').addEventListener('click', fermer);
document.getElementById('terminer').addEventListener('click', fermer);

// Statistiques d'utilisation : seule la nature de l'usage part (voir STATS_CLES, background.js).
chrome.runtime.sendMessage({ type: 'STAT', cle: 'nouveautes' }, () => void chrome.runtime.lastError);
