/* Étude 02 : géométrie hypothétique. Aucune donnée des fiches, aucun aléatoire. */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ReseauPossibleCore = api;
}(typeof window !== 'undefined' ? window : {}, function () {
  'use strict';
  const MATIERES = Object.freeze([
    'Son', 'Géométrie', 'Logiciel libre', 'Observation',
    'Cuisine', 'Détour', 'Machines', 'Soin'
  ]);
  const SIZE = MATIERES.length;
  function position(id) {
    if (!Number.isInteger(id) || id < 0 || id >= SIZE) throw new RangeError('matière inconnue');
    const angle = -Math.PI / 2 + id * (2 * Math.PI / SIZE);
    return { x: 450 + 205 * Math.cos(angle), y: 300 + 205 * Math.sin(angle), angle };
  }
  function distance(a, b) {
    const x = position(a), y = position(b);
    return Math.hypot(x.x - y.x, x.y - y.y);
  }
  function reseau(selection, detours) {
    if (!Array.isArray(selection) || !Number.isInteger(detours) || detours < 0 || detours > 3) {
      throw new TypeError('paramètres invalides');
    }
    const ids = [...new Set(selection)].sort((a, b) => a - b);
    if (ids.length !== selection.length || ids.some(id => !Number.isInteger(id) || id < 0 || id >= SIZE)) {
      throw new RangeError('sélection invalide');
    }
    if (ids.length < 2) return { ids, edges: [], branches: 0, cycles: 0 };
    const candidates = [];
    for (let i = 0; i < ids.length; ++i) for (let j = i + 1; j < ids.length; ++j) {
      const a = ids[i], b = ids[j];
      candidates.push({ a, b, d: distance(a, b) });
    }
    candidates.sort((p, q) => p.d - q.d || p.a - q.a || p.b - q.b);
    const parent = new Map(ids.map(id => [id, id]));
    function find(id) { while (parent.get(id) !== id) id = parent.get(id); return id; }
    const arbre = [], supplement = [];
    for (const edge of candidates) {
      const a = find(edge.a), b = find(edge.b);
      if (a !== b) { parent.set(b, a); arbre.push(edge); }
      else supplement.push(edge);
    }
    // Les boucles rendent visible le coût du détour ; elles ne prédisent aucune relation réelle.
    const extras = supplement.slice(0, detours);
    return {
      ids,
      edges: [...arbre, ...extras].map(({a, b}, i) => ({ a, b, boucle: i >= arbre.length })),
      branches: arbre.length,
      cycles: extras.length
    };
  }
  return Object.freeze({ MATIERES, position, reseau });
}));
