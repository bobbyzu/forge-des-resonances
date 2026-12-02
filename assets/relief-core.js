/* RC2 — Relief : la séance devient un terrain gravé en courbes de niveau.
   Fonctions pures et déterministes : mêmes entrées, mêmes tracés. Aucun aléatoire, aucun réseau. */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ReliefCore = api;
}(typeof window !== 'undefined' ? window : {}, function () {
  'use strict';
  const L = 900, H = 600;
  const borner = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

  // Les huit matières deviennent des lieux sur une feuille plus large que l'orbite.
  function position(id) {
    if (!Number.isInteger(id) || id < 0 || id > 7) throw new RangeError('matière inconnue');
    const a = -Math.PI / 2 + id * Math.PI / 4;
    return { x: L / 2 + 300 * Math.cos(a), y: H / 2 + 196 * Math.sin(a) };
  }

  // Une crête suit une courbe douce entre deux lieux ; la souplesse du fil la creuse ou la tend.
  function crete(p, q, pli, sens) {
    const dx = q.x - p.x, dy = q.y - p.y, len = Math.hypot(dx, dy) || 1;
    const cx = (p.x + q.x) / 2 - dy / len * pli * sens, cy = (p.y + q.y) / 2 + dx / len * pli * sens;
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10, u = 1 - t;
      pts.push({ x: u * u * p.x + 2 * u * t * cx + t * t * q.x, y: u * u * p.y + 2 * u * t * cy + t * t * q.y });
    }
    return pts;
  }

  function distanceSegment(x, y, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy || 1;
    const t = borner(((x - a.x) * dx + (y - a.y) * dy) / l2);
    const px = a.x + t * dx - x, py = a.y + t * dy - y;
    return px * px + py * py;
  }

  function grille(pas) {
    if (!Number.isFinite(pas) || pas < 6 || pas > 30) throw new RangeError('pas de grille invalide');
    const nx = Math.floor(L / pas) + 1, ny = Math.floor(H / pas) + 1;
    return { nx, ny, pas, v: new Float32Array(nx * ny) };
  }

  // Terrain de fond : quelques plis lents, pour que la feuille ait déjà une matière.
  function fond(x, y) {
    return .055 * (Math.sin(x * .0105 + y * .0041) + Math.cos(y * .0127 - x * .0063) + .6 * Math.sin((x + y) * .0071));
  }

  // spec = { sommets:[{x,y,h,s}], cretes:[{pts,h,s}] } ; hauteurs gaussiennes additionnées.
  function terrain(spec, pas) {
    const g = grille(pas);
    const sommets = spec.sommets || [], cretes = spec.cretes || [];
    for (let j = 0; j < g.ny; j++) {
      const y = j * pas;
      for (let i = 0; i < g.nx; i++) {
        const x = i * pas;
        let h = fond(x, y);
        for (const s of sommets) {
          const d2 = (x - s.x) ** 2 + (y - s.y) ** 2;
          h += s.h * Math.exp(-d2 / (2 * s.s * s.s));
        }
        for (const c of cretes) {
          let m = Infinity;
          for (let k = 0; k < c.pts.length - 1; k++) m = Math.min(m, distanceSegment(x, y, c.pts[k], c.pts[k + 1]));
          h += c.h * Math.exp(-m / (2 * c.s * c.s));
        }
        g.v[j * g.nx + i] = h;
      }
    }
    return g;
  }

  // Ondes : anneaux qui partent des lieux touchés par l'impulsion et s'additionnent (interférences).
  function onduler(base, ondes) {
    if (!ondes || !ondes.length) return base;
    const g = { nx: base.nx, ny: base.ny, pas: base.pas, v: new Float32Array(base.v) };
    for (const o of ondes) {
      if (!(o.amp > 0)) continue;
      const portee = o.rayon + 3 * o.largeur;
      const i0 = Math.max(0, Math.floor((o.x - portee) / g.pas)), i1 = Math.min(g.nx - 1, Math.ceil((o.x + portee) / g.pas));
      const j0 = Math.max(0, Math.floor((o.y - portee) / g.pas)), j1 = Math.min(g.ny - 1, Math.ceil((o.y + portee) / g.pas));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const d = Math.hypot(i * g.pas - o.x, j * g.pas - o.y), e = d - o.rayon;
        g.v[j * g.nx + i] += o.amp * Math.cos(e * o.k) * Math.exp(-(e * e) / (2 * o.largeur * o.largeur));
      }
    }
    return g;
  }

  // Marching squares : une chaîne de segments par niveau, coordonnées arrondies au dixième.
  function isolignes(g, niveaux) {
    const { nx, ny, pas, v } = g, out = [];
    const f = n => (Math.round(n * 10) / 10).toString();
    for (const n of niveaux) {
      const seg = [];
      for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
        const a = v[j * nx + i], b = v[j * nx + i + 1], c = v[(j + 1) * nx + i + 1], d = v[(j + 1) * nx + i];
        const cas = (a > n ? 8 : 0) | (b > n ? 4 : 0) | (c > n ? 2 : 0) | (d > n ? 1 : 0);
        if (cas === 0 || cas === 15) continue;
        const x = i * pas, y = j * pas;
        const haut = () => [x + pas * (n - a) / (b - a), y];
        const droite = () => [x + pas, y + pas * (n - b) / (c - b)];
        const bas = () => [x + pas * (n - d) / (c - d), y + pas];
        const gauche = () => [x, y + pas * (n - a) / (d - a)];
        const centre = (a + b + c + d) / 4 > n;
        const paires = {
          1: [[gauche, bas]], 2: [[bas, droite]], 3: [[gauche, droite]], 4: [[haut, droite]],
          5: centre ? [[gauche, haut], [bas, droite]] : [[gauche, bas], [haut, droite]],
          6: [[haut, bas]], 7: [[gauche, haut]], 8: [[gauche, haut]], 9: [[haut, bas]],
          10: centre ? [[haut, droite], [gauche, bas]] : [[gauche, haut], [bas, droite]],
          11: [[haut, droite]], 12: [[gauche, droite]], 13: [[bas, droite]], 14: [[gauche, bas]]
        }[cas];
        for (const [p, q] of paires) { const P = p(), Q = q(); seg.push('M' + f(P[0]) + ' ' + f(P[1]) + 'L' + f(Q[0]) + ' ' + f(Q[1])); }
      }
      out.push(seg.join(''));
    }
    return out;
  }

  function hauteur(g, x, y) {
    const i = borner(Math.round(x / g.pas), 0, g.nx - 1), j = borner(Math.round(y / g.pas), 0, g.ny - 1);
    return g.v[j * g.nx + i];
  }

  return Object.freeze({ L, H, position, crete, terrain, onduler, isolignes, hauteur });
}));
