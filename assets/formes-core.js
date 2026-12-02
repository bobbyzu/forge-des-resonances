/* RC2.2 — Géométries pures des formes Organique (cordage), Radiale (cernes) et Constellation (ciel).
   Mêmes entrées, mêmes tracés : aucun aléatoire réel, aucun réseau. */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.FormesCore = api;
}(typeof window !== 'undefined' ? window : {}, function () {
  'use strict';
  const CX = 450, CY = 300, TAU = Math.PI * 2;
  const f = n => (Math.round(n * 10) / 10).toString();
  const borner = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const verifierId = id => { if (!Number.isInteger(id) || id < 0 || id > 7) throw new RangeError('matière inconnue'); };

  // ——— Outils communs ———
  function quad(p, c, q, t) {
    const u = 1 - t;
    return { x: u * u * p.x + 2 * u * t * c.x + t * t * q.x, y: u * u * p.y + 2 * u * t * c.y + t * t * q.y };
  }
  function tangente(p, c, q, t) {
    const x = 2 * (1 - t) * (c.x - p.x) + 2 * t * (q.x - c.x), y = 2 * (1 - t) * (c.y - p.y) + 2 * t * (q.y - c.y);
    const l = Math.hypot(x, y) || 1;
    return { x: x / l, y: y / l };
  }
  function controle(p, q, decalage) {
    const dx = q.x - p.x, dy = q.y - p.y, l = Math.hypot(dx, dy) || 1;
    return { x: (p.x + q.x) / 2 - dy / l * decalage, y: (p.y + q.y) / 2 + dx / l * decalage };
  }
  function polyligne(pts) { return pts.map((p, i) => (i ? 'L' : 'M') + f(p.x) + ' ' + f(p.y)).join(''); }
  // Générateur congruentiel : le même germe donne toujours la même poussière.
  function germe(n) { let s = (n * 2654435761) >>> 0 || 1; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; }

  // ——— Organique : le fil devient cordage, ses brins se tordent et se multiplient avec l'usage ———
  function brin(p, c, q, k, n, amplitude, tours, phase) {
    const pts = [];
    for (let i = 0; i <= 28; i++) {
      const t = i / 28, b = quad(p, c, q, t), d = tangente(p, c, q, t);
      const enveloppe = Math.sin(Math.PI * t) ** .6; // les brins se rejoignent aux nœuds
      const o = amplitude * enveloppe * Math.sin(TAU * (tours * t + k / n) + phase);
      pts.push({ x: b.x - d.y * o, y: b.y + d.x * o });
    }
    return polyligne(pts);
  }

  // ——— Radiale : huit secteurs, des cordes posées sur des anneaux, des cernes de croissance ———
  const angle = id => { verifierId(id); return -Math.PI / 2 + id * Math.PI / 4; };
  const polaire = (a, r) => ({ x: CX + r * Math.cos(a), y: CY + r * Math.sin(a) });
  function secteur(id, r0, r1, ouverture = .82) {
    const a = angle(id), demi = Math.PI / 8 * ouverture;
    const A = polaire(a - demi, r1), B = polaire(a + demi, r1), C = polaire(a + demi, r0), D = polaire(a - demi, r0);
    return `M${f(A.x)} ${f(A.y)}A${f(r1)} ${f(r1)} 0 0 1 ${f(B.x)} ${f(B.y)}L${f(C.x)} ${f(C.y)}A${f(r0)} ${f(r0)} 0 0 0 ${f(D.x)} ${f(D.y)}Z`;
  }
  // Arc d'anneau entre deux matières, par le plus court chemin angulaire.
  function arcAnneau(a, b, r) {
    let a0 = angle(a), a1 = angle(b), d = a1 - a0;
    while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU;
    const P = polaire(a0, r), Q = polaire(a0 + d, r);
    return `M${f(P.x)} ${f(P.y)}A${f(r)} ${f(r)} 0 0 ${d > 0 ? 1 : 0} ${f(Q.x)} ${f(Q.y)}`;
  }
  // Cerne fermé : un rayon de base gonflé dans chaque secteur selon le niveau (Catmull-Rom fermé).
  function cerne(rayon, gonflements) {
    if (!Array.isArray(gonflements) || gonflements.length !== 8) throw new TypeError('huit gonflements attendus');
    const pts = [];
    for (let i = 0; i < 16; i++) {
      const id = i / 2, g = i % 2 ? (gonflements[Math.floor(id)] + gonflements[(Math.floor(id) + 1) % 8]) / 2 * .55 : gonflements[id];
      pts.push(polaire(-Math.PI / 2 + i * Math.PI / 8, rayon + g));
    }
    let d = `M${f(pts[0].x)} ${f(pts[0].y)}`;
    for (let i = 0; i < 16; i++) {
      const p0 = pts[(i + 15) % 16], p1 = pts[i], p2 = pts[(i + 1) % 16], p3 = pts[(i + 2) % 16];
      d += `C${f(p1.x + (p2.x - p0.x) / 6)} ${f(p1.y + (p2.y - p0.y) / 6)} ${f(p2.x - (p3.x - p1.x) / 6)} ${f(p2.y - (p3.y - p1.y) / 6)} ${f(p2.x)} ${f(p2.y)}`;
    }
    return d + 'Z';
  }
  function rayonsSecteurs(r0, r1) {
    let d = '';
    for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + Math.PI / 8 + i * Math.PI / 4, P = polaire(a, r0), Q = polaire(a, r1); d += `M${f(P.x)} ${f(P.y)}L${f(Q.x)} ${f(Q.y)}`; }
    return d;
  }

  // ——— Constellation : un ciel profond, des astérismes, des comètes, une poussière qui reste ———
  function champEtoiles(nombre = 120) {
    const r = germe(7), couches = [[], [], []];
    for (let i = 0; i < nombre; i++) {
      const x = r() * 900, y = r() * 600, c = r() < .62 ? 0 : r() < .7 ? 1 : 2;
      couches[c].push({ x, y });
    }
    return couches;
  }
  function points(liste, dx = 0, dy = 0) { return liste.map(p => 'M' + f(p.x + dx) + ' ' + f(p.y + dy) + 'h0').join(''); }
  function trajectoire(p, q, courbure) { return controle(p, q, courbure); }
  function sousCourbe(p, c, q, t0, t1) {
    const pts = []; t0 = borner(t0); t1 = borner(t1);
    if (t1 <= t0) return '';
    for (let i = 0; i <= 12; i++) pts.push(quad(p, c, q, t0 + (t1 - t0) * i / 12));
    return polyligne(pts);
  }
  // Poussière déposée le long d'une trajectoire : nombre et dispersion croissent avec la patine.
  function poussiere(p, c, q, nombre, dispersion, graine) {
    const r = germe(graine), out = [];
    for (let i = 0; i < nombre; i++) {
      const t = .04 + .92 * r(), b = quad(p, c, q, t), d = tangente(p, c, q, t);
      const o = (r() + r() + r() - 1.5) * dispersion * (.4 + Math.sin(Math.PI * t));
      out.push({ x: b.x - d.y * o, y: b.y + d.x * o });
    }
    return points(out);
  }
  function eclat(x, y, longueur) {
    const l = longueur, m = l * .45;
    return `M${f(x - l)} ${f(y)}L${f(x + l)} ${f(y)}M${f(x)} ${f(y - l)}L${f(x)} ${f(y + l)}M${f(x - m * .5)} ${f(y - m * .5)}L${f(x + m * .5)} ${f(y + m * .5)}M${f(x - m * .5)} ${f(y + m * .5)}L${f(x + m * .5)} ${f(y - m * .5)}`;
  }

  return Object.freeze({ CX, CY, quad, controle, polyligne, brin, angle, polaire, secteur, arcAnneau, cerne, rayonsSecteurs,
    champEtoiles, points, trajectoire, sousCourbe, poussiere, eclat });
}));
