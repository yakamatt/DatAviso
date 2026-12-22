// sgo.js — sur la revue de mise en place (RMP) de SGO seulement (manifest.json) : le champ
// « Commentaire » fait 150 px de haut au moins et grandit avec son texte, sans jamais en masquer (#224).

const champCommentaire = document.querySelector('textarea[name="commentaireProv"]');

// Attend que le champ soit affiché : masqué, sa largeur ne se mesure pas.
const agrandirCommentaire = () => new ResizeObserver((_, observateur) => {
  const largeur = champCommentaire.offsetWidth;
  if (!largeur) return;
  observateur.disconnect();
  // field-sizing plutôt qu'une hauteur recalculée à la frappe : suit aussi un texte posé par SGO.
  Object.assign(champCommentaire.style, { fieldSizing: 'content', height: 'auto', minHeight: '150px', maxHeight: 'none' });
  // field-sizing ignore aussi l'attribut cols : si la largeur en venait, on la rend au champ.
  if (champCommentaire.offsetWidth !== largeur) {
    Object.assign(champCommentaire.style, { boxSizing: 'border-box', width: largeur + 'px' });
  }
}).observe(champCommentaire);

if (champCommentaire) chrome.storage.sync.get(['syncSettings'], (r) => {
  if (modificationsActives(r && r.syncSettings).modifCommentaireSgo) agrandirCommentaire();
});
