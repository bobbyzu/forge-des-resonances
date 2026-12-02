/* RC2 — géométries déterministes, indépendantes du moteur de résonance.
   « Relief » remplace l'ancien mode « Fractale » : il ne déplace pas des fils, il change de matière (voir relief-core.js). */
(function(root){
'use strict';
const modes=['organique','relief','radiale','constellation'];
function position(id,mode,original){
 if(mode==='organique')return original(id);
 if(mode==='relief'){
  const a=-Math.PI/2+id*Math.PI/4;
  return {x:450+300*Math.cos(a),y:300+196*Math.sin(a)};
 }
 if(mode==='radiale'){
  const a=-Math.PI/2+id*Math.PI/4,r=id%2? .58:1;
  return {x:450+320*r*Math.cos(a),y:300+205*r*Math.sin(a)};
 }
 const points=[[145,145],[362,100],[680,135],[760,320],[620,485],[350,485],[135,385],[440,290]];
 return {x:points[id][0],y:points[id][1]};
}
function path(points){return points.map((p,i)=>`${i?'L':'M'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(' ');}
const api={modes,position,path};if(typeof module==='object')module.exports=api;else root.Geometries=api;
})(typeof window==='undefined'?{}:window);
