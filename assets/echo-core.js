/* Étude 03 : circulation abstraite dans un graphe. Ce n'est PAS une simulation acoustique. */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.EchosDuFilCore = api;
}(typeof window !== 'undefined' ? window : {}, function () {
  'use strict';
  const MAX_PAS = 10;
  function calculer(reseau, origine, retenue, pas = 8) {
    if (!reseau || !Array.isArray(reseau.ids) || !Array.isArray(reseau.edges)) throw new TypeError('réseau invalide');
    if (!Number.isInteger(origine) || !reseau.ids.includes(origine)) throw new RangeError('origine absente du réseau');
    if (!Number.isFinite(retenue) || retenue < 0 || retenue > 1) throw new RangeError('retenue hors limites');
    if (!Number.isInteger(pas) || pas < 0 || pas > MAX_PAS) throw new RangeError('pas hors limites');
    const ids = [...reseau.ids];
    if (new Set(ids).size !== ids.length || ids.some(id => !Number.isInteger(id))) throw new RangeError('identifiants invalides');
    const voisins = new Map(ids.map(id => [id, []]));
    const seen = new Set();
    for (const e of reseau.edges) {
      if (!e || !voisins.has(e.a) || !voisins.has(e.b) || e.a === e.b) throw new RangeError('arête invalide');
      const key = [e.a,e.b].sort((a,b)=>a-b).join('-');
      if (seen.has(key)) throw new RangeError('arête dupliquée');
      seen.add(key);
      voisins.get(e.a).push(e.b);
      voisins.get(e.b).push(e.a);
    }
    voisins.forEach(list => list.sort((a,b) => a-b));
    const historique = [];
    let courant = new Map(ids.map(id => [id, id === origine ? 1 : 0]));
    let passagesEntrants = [];
    for (let t = 0; t <= pas; ++t) {
      const niveaux = Object.fromEntries(ids.map(id => [id, courant.get(id)]));
      const total = ids.reduce((acc,id) => acc + niveaux[id], 0);
      historique.push({pas: t, niveaux, total, passages: passagesEntrants});
      if (t === pas) break;
      const suivant = new Map(ids.map(id => [id, 0]));
      const passages = [];
      for (const id of ids) {
        const v = voisins.get(id), signal = courant.get(id);
        if (!v.length || signal === 0) continue;
        const part = signal * retenue / v.length;
        for (const dest of v) {
          suivant.set(dest, suivant.get(dest) + part);
          passages.push({de: id, vers: dest, intensite: part});
        }
      }
      passagesEntrants = passages;
      courant = suivant;
    }
    return {origine, retenue, historique};
  }
  return Object.freeze({calculer, MAX_PAS});
}));
