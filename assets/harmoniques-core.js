/* v0.2.4 — Une seule horloge, une mémoire locale. Aucune API réseau. */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.HarmoniquesCore=api;
})(typeof window==='undefined'?{}:window,function(){
 'use strict';
 // Sept INTERVALLES réellement joués : le premier écho apparaît au geste.
 const INTERVALLES=Object.freeze([870,510,1000,620,930,700,1250]);
 const borner=(x,min=0,max=1)=>Math.max(min,Math.min(max,x));
 const doux=x=>{const t=borner(x);return t*t*(3-2*t);};
 function enveloppe(instant,dernierBattement,prochainBattement,automatique,fin=false){
   const age=Math.max(0,instant-dernierBattement);
   const relachement=Math.exp(-age/370);
   const approche=automatique&&Number.isFinite(prochainBattement)&&!fin
     ?doux((420-(prochainBattement-instant))/420):0;
   // Après le dernier battement, seule la mémoire peut encore frémir.
   return {relachement:fin?0:relachement,approche,
     energie:fin?0.16:borner(.14+.72*relachement+.65*approche),
     progression:borner(age/650)};
 }
 function memoires(traces,ids){
   const accum=Array(8).fill(0);
   for(const [cle,val] of Object.entries(traces)){
     const m=/^([0-7])-([0-7])$/.exec(cle);
     if(!m||!Number.isFinite(val)||val<=0)continue;
     const a=Number(m[1]),b=Number(m[2]);
     if(a===b)continue;
     accum[a]+=val;accum[b]+=val;
   }
   const max=Math.max(0,...(ids||[]).map(id=>accum[id]||0));
   return accum.map(v=>max>0?Math.sqrt(borner(v/max)):0);
 }
 function derive(id,instant,phase,intensite,memoire){
   const e=borner(intensite),m=borner(memoire);
   if(e===0)return {x:0,y:0,rayon:0};
   // Les nœuds marqués portent un souffle plus ample mais plus lent.
   const coefficient=phase==='fil'?1.5:phase==='reseau'?3.2:1.9+5.4*m;
   const vitesse=(.00065-.00025*m);
   return {
     x:(Math.sin(instant*vitesse+id*1.13)+.29*Math.cos(instant*.00029+id*.53))*coefficient*e,
     y:(Math.cos(instant*vitesse*.89+id*.91)+.23*Math.sin(instant*.00033+id*.37))*coefficient*.85*e,
     rayon:Math.sin(instant*vitesse*.83+id*.57)*(phase==='fil'?.8:1+1.6*m)*e
   };
 }
 return Object.freeze({INTERVALLES,enveloppe,memoires,derive});
});
