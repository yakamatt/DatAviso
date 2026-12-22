// sgo.js — sur la revue de mise en place (RMP) de SGO seulement (manifest.json) : le champ
// « Commentaire » fait 150 px de haut au moins et grandit avec son texte, sans jamais en masquer (#224).

let champCommentaire = null;

function agrandirCommentaire() {
  const champ = document.querySelector('textarea[name="commentaireProv"]');
  if (!champ || champ === champCommentaire) return;
  champCommentaire = champ;
  // Attend que le champ soit affiché : masqué, sa largeur ne se mesure pas.
  new ResizeObserver((_, observateur) => {
    const largeur = champ.offsetWidth;
    if (!largeur) return;
    observateur.disconnect();
    // field-sizing plutôt qu'une hauteur recalculée à la frappe : suit aussi un texte posé par SGO.
    Object.assign(champ.style, { fieldSizing: 'content', height: 'auto', minHeight: '150px', maxHeight: 'none' });
    // field-sizing ignore aussi l'attribut cols : si la largeur en venait, on la rend au champ.
    if (champ.offsetWidth !== largeur) Object.assign(champ.style, { boxSizing: 'border-box', width: largeur + 'px' });
  }).observe(champ);
}

chrome.storage.sync.get(['syncSettings'], (r) => {
  if (!modificationsActives(r && r.syncSettings).modifCommentaireSgo) return;
  agrandirCommentaire();
  // SGO (AngularJS) construit le formulaire après le chargement de la page, et peut le reconstruire.
  new MutationObserver(agrandirCommentaire).observe(document.documentElement, { childList: true, subtree: true });
});
