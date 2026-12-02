/* Forge des Résonances — v0.2.0, géométrie de continuité. Zéro réseau, zéro donnée privée. */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ContinuumCore = api;
}(typeof window !== 'undefined' ? window : {}, function () {
  'use strict';
  const MAX_NODES = 8;
  const cle = (a,b) => [a,b].sort((x,y)=>x-y).join('-');
  const clamp = (x,min,max) => Math.max(min,Math.min(max,x));
  function valide(ids,ancre,detours) {
    if (!Array.isArray(ids) || ids.length<2 || ids.length>MAX_NODES || new Set(ids).size!==ids.length ||
        ids.some(id=>!Number.isInteger(id)||id<0||id>=MAX_NODES) ||
        !Array.isArray(ancre)||ancre.length!==2||ancre[0]===ancre[1]||ancre.some(id=>!ids.includes(id)) ||
        !Number.isInteger(detours)||detours<0||detours>3) throw new RangeError('matières ou détours invalides');
  }
  function construire(ids,ancre,detours,position) {
    valide(ids,ancre,detours);
    if(typeof position!=='function') throw new TypeError('position indisponible');
    const nodes=[...ids].sort((a,b)=>a-b);
    const parent=new Map(nodes.map(id=>[id,id]));
    function find(i) {while(parent.get(i)!==i)i=parent.get(i);return i;}
    function unite(a,b) {const u=find(a),v=find(b);if(u===v)return false;parent.set(v,u);return true;}
    const edges=[{a:Math.min(...ancre),b:Math.max(...ancre),initial:true,boucle:false}];
    unite(ancre[0],ancre[1]);
    const tous=[];
    for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){
      const a=nodes[i],b=nodes[j]; if(cle(a,b)===cle(...ancre))continue;
      const p=position(a),q=position(b);
      tous.push({a,b,d:Math.hypot(p.x-q.x,p.y-q.y)});
    }
    tous.sort((x,y)=>x.d-y.d||x.a-y.a||x.b-y.b);
    for(const e of tous) if(unite(e.a,e.b))edges.push({a:e.a,b:e.b,initial:false,boucle:false});
    const uses=new Set(edges.map(e=>cle(e.a,e.b)));
    let n=0;
    for(const e of tous) if(n<detours&&!uses.has(cle(e.a,e.b))){edges.push({a:e.a,b:e.b,initial:false,boucle:true});uses.add(cle(e.a,e.b));n++;}
    return {ids:nodes,edges,branches:nodes.length-1,cycles:n};
  }
  function courbe(p,q,tension) {
    if(!p||!q||!Number.isFinite(tension))throw new TypeError('courbe invalide');
    const dx=q.x-p.x,dy=q.y-p.y,len=Math.hypot(dx,dy);
    if(len<0.00001)throw new RangeError('points confondus');
    const force=(1-clamp(tension,0,100)/100)*90+3;
    const midX=(p.x+q.x)/2-dy/len*force,midY=(p.y+q.y)/2+dx/len*force;
    const fmt=n=>n.toFixed(2);
    return `M ${fmt(p.x)} ${fmt(p.y)} Q ${fmt(midX)} ${fmt(midY)} ${fmt(q.x)} ${fmt(q.y)}`;
  }
  function passagesCumules(historique,pas) {
    if(!Array.isArray(historique)||!Number.isInteger(pas)||pas<0||pas>=historique.length)throw new RangeError('historique invalide');
    const traces={};
    for(let n=1;n<=pas;n++) for(const p of historique[n].passages){const k=cle(p.de,p.vers);traces[k]=(traces[k]||0)+p.intensite;}
    return traces;
  }
  // Déploie immédiatement une constellation équilibrée après le premier fil.
  // Choix déterministe : chaque nouvelle matière maximise sa distance au groupe.
  function bourgeonner(ids,ancre,ajouts,position) {
    valide(ids,ancre,0);
    if (!Number.isInteger(ajouts)||ajouts<0||ajouts>6||typeof position!=='function')
      throw new RangeError('croissance invalide');
    const choisis=[...ids];
    while (choisis.length<MAX_NODES && choisis.length<ids.length+ajouts) {
      let meilleur=-1,portee=-Infinity;
      for(let candidat=0;candidat<MAX_NODES;candidat++){
        if(choisis.includes(candidat))continue;
        const p=position(candidat);
        const rayon=Math.min(...choisis.map(id=>{
          const q=position(id);return Math.hypot(p.x-q.x,p.y-q.y);
        }));
        if(rayon>portee+1e-8){meilleur=candidat;portee=rayon;}
      }
      if(meilleur<0)break;
      choisis.push(meilleur);
    }
    return choisis;
  }
  return Object.freeze({construire,courbe,passagesCumules,bourgeonner,cle});
}));
