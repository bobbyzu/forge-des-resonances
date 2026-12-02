/* La mémoire du souffle — édition publique candidate.
   R1 : la fin automatique ne déplace jamais le focus sur « Nouvelle feuille ».
   RC2 : « Relief » remplace « Fractale » ; la séance devient un terrain gravé (relief-core.js).
   RC2.2 : Organique devient cordage, Radiale un disque à cernes, Constellation un ciel (formes-core.js).
   Les quatre formes lisent le même état de séance ; aucune ne le modifie.
   Après une progression manuelle, le focus suit la commande devenue indisponible. */
'use strict';
(() => {
  const R=window.ReseauPossibleCore, E=window.EchosDuFilCore, C=window.ContinuumCore, H=window.HarmoniquesCore;
  if(!R||!E||!C||!H)throw new Error('Un moteur local est absent');
  const NS='http://www.w3.org/2000/svg';
  const $=id=>document.getElementById(id);
  const boutons=[...document.querySelectorAll('button[data-id]')];
  const mouvementReduit=window.matchMedia('(prefers-reduced-motion: reduce)');
  const attentes=H.INTERVALLES;
  let phase='fil',ids=[],ancre=[],pas=0,reseau=null,echo=null,lecture=null;
  let veille=null,horloge=0,dernierRendu=0;
  let dernierBattement=0,prochainBattement=null;
  let patineMemoire={},memoireNoeuds=Array(8).fill(0);
  // Recyclage SVG par identite semantique : roles distincts, ordre de peinture stable.
  // Un dessin anime sans changement de structure ne provoque aucun deplacement DOM.
  const elements=new Map();let precedents=new Map(),vus=new Set();
  const place=id=>R.position(id);
  const G=window.Geometries, RF=window.ReliefCore, F=window.FormesCore;
  if(!G||!RF||!F)throw new Error('Un moteur local est absent');
  const ciel=F.champEtoiles(120);
  const reliefPetit=window.matchMedia('(max-width: 560px)');
  let reliefCache={cle:'',base:null};
  let forme='organique';
  function svg(nom,at,parent,txt,role){
    if(!role)throw new Error('Element SVG sans identite semantique');
    const key=parent.id+'|'+role;
    if(vus.has(key))throw new Error('Identite SVG dupliquee : '+key);
    vus.add(key);
    let el=elements.get(key);
    if(el&&el.localName!==nom){el.remove();elements.delete(key);el=null;}
    if(!el){el=document.createElementNS(NS,nom);elements.set(key,el);}
    // L'ordre compte pour la peinture : texte toujours apres son cercle.
    const precedent=precedents.get(parent.id);
    const suivant=precedent?precedent.nextSibling:parent.firstChild;
    if(suivant!==el)parent.insertBefore(el,suivant);
    precedents.set(parent.id,el);
    for(const attr of el.getAttributeNames())if(!(attr in at))el.removeAttribute(attr);
    for(const [k,v] of Object.entries(at)){
      const valeur=String(v);
      if(el.getAttribute(k)!==valeur)el.setAttribute(k,valeur);
    }
    if(txt!==undefined&&el.textContent!==txt)el.textContent=txt;
    return el;
  }
  function finirImage(){
    for(const [key,el] of elements)if(!vus.has(key)){el.remove();elements.delete(key);}
  }
  function actualiserMemoire(){
    patineMemoire=phase==='echo'&&echo?C.passagesCumules(echo.historique,pas):{};
    memoireNoeuds=H.memoires(patineMemoire,reseau?reseau.ids:ids);
  }
  const nombre=val=>Math.round(val*100)+' %';
  const resumer=phrase=>{$('etat').textContent=phrase;};
  const setNote=(titre,texte)=>{$('note-titre').textContent=titre;$('note-texte').textContent=texte;};
  function stop(){if(lecture!==null){if(lecture!==true)clearTimeout(lecture);lecture=null;}prochainBattement=null;$('jouer').textContent='Laisser courir';}
  function stopVeille(){if(veille!==null){cancelAnimationFrame(veille);veille=null;dernierRendu=0;}}
  function energieScene(){
    if(mouvementReduit.matches)return 0;
    if(phase==='fil')return ids.length===2?.18:0;
    if(phase==='reseau')return .40;
    return H.enveloppe(temps(),dernierBattement,prochainBattement,lecture!==null,pas===8).energie;
  }
  function temps(){return horloge||performance.now();}
  function rythme(){
    if(phase!=='echo')return {relachement:0,approche:0,progression:1,energie:energieScene()};
    // RC2.2 : en mouvement réduit, l'image d'un battement ne dépend plus de l'instant de la capture.
    if(mouvementReduit.matches)return {relachement:0,approche:0,progression:1,energie:pas>=8?.16:.6};
    return H.enveloppe(temps(),dernierBattement,prochainBattement,lecture!==null,pas===8);
  }
  function pulseScene(){
    const e=energieScene();
    const t=temps();
    const tempo=rythme();
    return {e,tempo,marée:(Math.sin(t*.00051)+1)/2,
      x:Math.sin(t*.00047)*1.3*e,y:Math.cos(t*.00039)*1.2*e};
  }
  function vue(id){
    const base=G.position(id,forme,place);
    const e=energieScene();
    if(!e||!ids.length)return base;
    const m=H.derive(id,temps(),phase,e,memoireNoeuds[id]);
    const coeff=ids.includes(id)?1:.28;
    return {x:base.x+m.x*coeff,y:base.y+m.y*coeff};
  }
  function construire(){reseau=C.construire(ids,ancre,Number($('detours').value),place);}
  function origine(){return ancre[0];}
  function calculer(){construire();echo=E.calculer(reseau,origine(),Number($('retenue').value)/100,8);actualiserMemoire();}
  function chemin(edge){
    const p=vue(edge.a),q=vue(edge.b);
    if(edge.initial)return C.courbe(p,q,Number($('tension').value));
    const dx=q.x-p.x,dy=q.y-p.y,len=Math.hypot(dx,dy)||1;
    const pulse=rythme().energie;
    const decalage=(edge.boucle?48:19) + pulse*6*energieScene();
    const sens=(edge.a+edge.b)%2?1:-1;
    const mx=(p.x+q.x)/2+(-dy/len)*decalage*sens;
    const my=(p.y+q.y)/2+(dx/len)*decalage*sens;
    return `M ${p.x.toFixed(2)} ${p.y.toFixed(2)} Q ${mx.toFixed(2)} ${my.toFixed(2)} ${q.x.toFixed(2)} ${q.y.toFixed(2)}`;
  }
  // ——— Relief : la même séance, mais comme un terrain gravé. Pas de fils, pas de pastilles. ———
  function pasGrille(){return reliefPetit.matches||(navigator.hardwareConcurrency||4)<=2?12:8;}
  function specRelief(edges,tour,maximumNoeud,patine,maximumPatine){
    const sommets=[],cretes=[];
    const tension=Number($('tension').value);
    for(const id of ids){
      const p=RF.position(id),ancreId=ancre.includes(id);
      let h=phase==='fil'?.62:ancreId?.72:.48, s=ancreId?50:42;
      if(phase==='echo'){
        h+=.3*memoireNoeuds[id];
        const level=tour?(tour.niveaux[id]||0):0;
        if(level>1e-5){const v=Math.sqrt(level/maximumNoeud);h+=.42*v*(pas>=8?.45:1);s+=10*v;}
      }
      sommets.push({x:p.x,y:p.y,h,s});
    }
    for(const e of edges){
      const sens=(e.a+e.b)%2?1:-1;
      const pli=e.initial?(1-tension/100)*90+3:e.boucle?48:19;
      const pts=RF.crete(RF.position(e.a),RF.position(e.b),pli,e.initial?1:sens);
      let h=e.initial?.36:e.boucle?.14:.24, s=e.initial?21:e.boucle?11:16;
      const sum=patine[C.cle(e.a,e.b)]||0;
      if(sum>0){const v=Math.sqrt(Math.min(1,sum/maximumPatine));h+=.5*v;s+=12*v;}
      cretes.push({pts,h,s});
    }
    return {sommets,cretes};
  }
  function terrainRelief(edges,tour,maximumNoeud,patine,maximumPatine){
    const cle=[phase,ids.join(','),ancre.join(','),edges.map(e=>C.cle(e.a,e.b)+(e.boucle?'b':'')).join(','),pas,$('tension').value,$('retenue').value,pasGrille()].join('|');
    if(reliefCache.cle!==cle){
      reliefCache={cle,base:RF.terrain(specRelief(edges,tour,maximumNoeud,patine,maximumPatine),pasGrille())};
    }
    return reliefCache.base;
  }
  function dessinerRelief(edges,tour,maximumNoeud,patine,maximumPatine,scenePulse){
    const base=terrainRelief(edges,tour,maximumNoeud,patine,maximumPatine);
    const e=energieScene(),t=temps();
    // Ondes d'interférence : seulement pendant la résonance, jamais en mouvement réduit.
    const ondes=[];
    if(phase==='echo'&&pas<8&&tour&&e>0){
      const age=Math.max(0,t-dernierBattement);
      if(age<2600)for(const id of ids){
        const level=tour.niveaux[id]||0;if(level<=1e-5)continue;
        const p=RF.position(id),v=Math.sqrt(level/maximumNoeud);
        ondes.push({x:p.x,y:p.y,rayon:30+.12*age,largeur:36,k:2*Math.PI/46,amp:.2*v*Math.exp(-age/1150)});
      }
    }
    const g=RF.onduler(base,ondes);
    // Les niveaux respirent lentement : la gravure frémit sans que le terrain change.
    const pasNiveau=reliefPetit.matches?.16:.095, derive=e?.22*pasNiveau*Math.sin(t*.00045)*(phase==='echo'&&pas>=8?.8:1):0;
    const niveaux=[];for(let n=0,max=reliefPetit.matches?16:26;n<max;n++)niveaux.push(.05+n*pasNiveau+derive);
    const traits=RF.isolignes(g,niveaux);
    const groupe=$('relief');
    traits.forEach((d,n)=>{
      if(!d)return;
      const maitresse=n%4===3;
      svg('path',{d,class:'courbe'+(maitresse?' maitresse':'')+(n<2?' plaine':''),
        'stroke-width':(maitresse?1.55:.8)+(phase==='echo'?.25:0)},groupe,undefined,'courbe-'+n);
    });
    for(let id=0;id<8;id++){
      const p=RF.position(id),actif=ids.includes(id);
      if(!actif){svg('path',{d:`M${p.x-4} ${p.y}h8M${p.x} ${p.y-4}v8`,class:'repere-relief'},groupe,undefined,'repere-'+id);continue;}
      svg('circle',{cx:p.x,cy:p.y,r:ancre.includes(id)?3.4:2.6,class:'cote'+(ancre.includes(id)?' ancre':'')},groupe,undefined,'cote-'+id);
      const y=p.y<300?p.y-16:p.y+26;
      svg('text',{x:p.x,y,'text-anchor':'middle',class:'toponyme'+(ancre.includes(id)?' ancre':'')},groupe,R.MATIERES[id],'toponyme-'+id);
    }
  }
  function decrireRelief(edges,patine){
    if(!ids.length)return 'Relief : une plaine à peine plissée. Aucun sommet encore.';
    const base=reliefCache.base;
    const hauts=ids.map(id=>{const p=RF.position(id);return {id,h:base?RF.hauteur(base,p.x,p.y):0};}).sort((a,b)=>b.h-a.h||a.id-b.id);
    let txt=ids.length===1?`Relief : une seule colline, ${R.MATIERES[ids[0]]}.`:
      `Relief : ${ids.length} sommets. Le plus haut est ${R.MATIERES[hauts[0].id]}, le plus bas ${R.MATIERES[hauts[hauts.length-1].id]}.`;
    if(phase==='fil'&&ids.length===2)txt+=` Une crête relie ${R.MATIERES[ancre[0]]} et ${R.MATIERES[ancre[1]]}.`;
    if(phase==='reseau')txt+=` ${edges.length} crêtes, dont ${edges.filter(e=>e.boucle).length} plus basse(s) pour les détours.`;
    const creusees=Object.entries(patine).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
    if(phase==='echo'&&creusees.length){
      const [a,b]=creusees[0][0].split('-').map(Number);
      txt+=` La crête la plus marquée par les passages relie ${R.MATIERES[a]} et ${R.MATIERES[b]}.`;
      txt+=pas>=8?(mouvementReduit.matches?' Le terrain garde cette empreinte.':' Le terrain garde cette empreinte ; les courbes frémissent encore.'):(mouvementReduit.matches?' Les lieux traversés par l’impulsion sont soulevés.':' Des ondes partent des lieux que l’impulsion traverse.');
    }
    return txt;
  }
  function controleOrganique(edge,p,q){
    if(edge.initial)return F.controle(p,q,(1-Number($('tension').value)/100)*90+3);
    const decalage=(edge.boucle?48:19)+rythme().energie*6*energieScene();
    return F.controle(p,q,decalage*((edge.a+edge.b)%2?1:-1));
  }
  // ——— Radiale : disque à huit secteurs. Liens = arcs sur anneaux, battements = ondes centrifuges, mémoire = cernes. ———
  function dessinerRadiale(edges,tour,historique,intensites,maximumPassage,maximumNoeud,patine,maximumPatine){
    const g=$('radiale'),t=temps(),e=energieScene(),bouge=!mouvementReduit.matches;
    svg('path',{d:F.rayonsSecteurs(30,236),class:'rayon'},g,undefined,'rayons');
    svg('circle',{cx:450,cy:300,r:236,class:'anneau-cadre'},g,undefined,'cadre');
    svg('circle',{cx:450,cy:300,r:150,class:'anneau-cadre fin'},g,undefined,'cadre-interieur');
    const actifs=new Set(ids);
    for(let id=0;id<8;id++){
      const actif=actifs.has(id),ancreId=ancre.includes(id);
      if(!actif)continue;
      let rayon=ancreId?236:200;
      const level=tour?(tour.niveaux[id]||0):0;
      if(phase==='echo'){
        const v=Math.sqrt(level/maximumNoeud)*(pas>=8?.5:1);
        rayon=150+86*Math.max(v,.25*memoireNoeuds[id])+(bouge&&pas<8?6*v*e:0);
      }
      svg('path',{d:F.secteur(id,30,rayon),class:'secteur'+(ancreId?' ancre':'')},g,undefined,'secteur-'+id);
    }
    // Cernes : un par battement accompli, gonflé dans les secteurs que le signal a touchés.
    if(historique){
      let maxH=.001;for(let k=1;k<=pas;k++)for(const v of Object.values(historique[k].niveaux))maxH=Math.max(maxH,v);
      for(let k=1;k<=pas;k++){
        const gonfle=[];for(let id=0;id<8;id++)gonfle.push(9*Math.sqrt((historique[k].niveaux[id]||0)/maxH));
        const frisson=bouge&&pas>=8?Math.sin(t*.0009+k*.8)*.9:0;
        svg('path',{d:F.cerne(36+k*13+frisson,gonfle),class:'cerne'+(k===pas&&pas<8?' recent':''),
          'stroke-width':(k===pas&&pas<8?2.2:1.15).toFixed(2)},g,undefined,'cerne-'+k);
      }
    }
    // Liens : arcs concentriques dans la couronne extérieure ; la patine les épaissit.
    const tri=[...edges].sort((a,b)=>(b.initial-a.initial)||C.cle(a.a,a.b).localeCompare(C.cle(b.a,b.b)));
    const ecart=Math.min(16,70/Math.max(1,tri.length));
    tri.forEach((edge,i)=>{
      const key=C.cle(edge.a,edge.b),r=edge.initial&&phase==='fil'?160+.7*Number($('tension').value):222-i*ecart;
      const usure=patine[key]?Math.sqrt(Math.min(1,patine[key]/maximumPatine)):0;
      const courant=phase==='echo'&&pas<8?Math.sqrt((intensites[key]||0)/maximumPassage):0;
      const d=F.arcAnneau(edge.a,edge.b,r);
      svg('path',{d,class:'arc'+(edge.initial?' initial':'')+(edge.boucle?' boucle':''),'stroke-width':(1.6+7*usure+3*courant*(.5+.5*e)).toFixed(2)},g,undefined,'arc-'+key);
      for(const id of [edge.a,edge.b]){const P=F.polaire(F.angle(id),r);svg('circle',{cx:P.x.toFixed(1),cy:P.y.toFixed(1),r:2.4+2*usure,class:'attache'},g,undefined,'attache-'+key+'-'+id);}
    });
    // Onde centrifuge du battement en cours.
    if(phase==='echo'&&pas<8&&bouge){
      const tempo=rythme(),r=30+206*tempo.progression;
      svg('circle',{cx:450,cy:300,r:r.toFixed(1),class:'onde-radiale',opacity:(.7*(1-tempo.progression)*(.4+.6*tempo.energie)).toFixed(3)},g,undefined,'onde-centrifuge');
    }
    for(let id=0;id<8;id++){
      const a=F.angle(id),P=F.polaire(a,actifs.has(id)?258:246),c=Math.cos(a);
      if(!actifs.has(id)){svg('circle',{cx:P.x.toFixed(1),cy:P.y.toFixed(1),r:2.2,class:'repere-radial'},g,undefined,'repere-'+id);continue;}
      svg('text',{x:P.x.toFixed(1),y:(P.y+5).toFixed(1),'text-anchor':Math.abs(c)<.2?'middle':c>0?'start':'end',class:'nom-radial'+(ancre.includes(id)?' ancre':'')},g,R.MATIERES[id],'nom-'+id);
    }
  }
  // ——— Constellation : ciel nocturne, astérismes pointillés, comètes, poussière laissée par les passages. ———
  function dessinerConstellation(edges,tour,maximumNoeud,patine,maximumPatine){
    const g=$('ciel'),t=temps(),bouge=!mouvementReduit.matches&&ids.length>0;
    [2,5,9].forEach((k,c)=>{const dx=bouge?Math.sin(t*.00006)*k:0,dy=bouge?Math.cos(t*.00005)*k*.5:0;
      svg('path',{d:F.points(ciel[c],dx,dy),class:'etoiles couche-'+c},g,undefined,'champ-'+c);});
    const pos=id=>G.position(id,'constellation',place);
    const geo=edge=>{const p=pos(edge.a),q=pos(edge.b);return {p,q,c:F.trajectoire(p,q,(edge.boucle?34:14)*((edge.a+edge.b)%2?1:-1))};};
    for(const edge of edges){
      const key=C.cle(edge.a,edge.b),{p,q,c}=geo(edge),sum=patine[key]||0;
      if(sum>0){
        const v=Math.sqrt(Math.min(1,sum/maximumPatine));
        const scint=bouge&&pas>=8?.12*Math.sin(t*.0013+edge.a+edge.b*.7):0;
        svg('path',{d:F.poussiere(p,c,q,Math.round(18+90*v),3+12*v,edge.a*8+edge.b+1),class:'poussiere',
          'stroke-width':(1.3+.9*v).toFixed(2),opacity:(.35+.5*v+scint).toFixed(3)},g,undefined,'poussiere-'+key);
      }
      svg('path',{d:F.sousCourbe(p,c,q,0,1),class:'asterisme'+(edge.initial?' initial':'')+(edge.boucle?' boucle':'')},g,undefined,'asterisme-'+key);
    }
    // Comètes : chaque passage du battement en cours, dans son sens réel.
    if(phase==='echo'&&pas<8&&tour){
      const tempo=rythme(),prog=bouge?tempo.progression:1;
      const flux={};for(const ps of tour.passages){const k=ps.de+'-'+ps.vers;flux[k]=(flux[k]||0)+ps.intensite;}
      const maxF=Math.max(.001,...Object.values(flux));
      for(const [k,val] of Object.entries(flux).sort()){
        const [de,vers]=k.split('-').map(Number),edge=edges.find(e=>C.cle(e.a,e.b)===C.cle(de,vers));if(!edge)continue;
        let {p,q,c}=geo(edge);if(edge.a!==de){const tmp=p;p=q;q=tmp;}
        const v=Math.sqrt(val/maxF);
        svg('path',{d:F.sousCourbe(p,c,q,prog-.38,prog),class:'queue','stroke-width':(1.4+2.6*v).toFixed(2),opacity:(.35+.6*v).toFixed(3)},g,undefined,'queue-'+k);
        const h=F.quad(p,c,q,Math.min(1,prog));
        svg('circle',{cx:h.x.toFixed(1),cy:h.y.toFixed(1),r:(1.8+2.6*v).toFixed(2),class:'comete'},g,undefined,'comete-'+k);
      }
    }
    for(let id=0;id<8;id++){
      const p=pos(id),actif=ids.includes(id),ancreId=ancre.includes(id);
      if(!actif){svg('circle',{cx:p.x,cy:p.y,r:1.7,class:'astre-eteint'},g,undefined,'astre-'+id);continue;}
      const level=tour?(tour.niveaux[id]||0):0,v=phase==='echo'?Math.sqrt(level/maximumNoeud)*(pas>=8?.5:1):0;
      const eclat=(ancreId?11:8)+20*v+8*memoireNoeuds[id];
      svg('circle',{cx:p.x,cy:p.y,r:(14+38*v+16*memoireNoeuds[id]+(ancreId?6:0)).toFixed(1),class:'halo-astre',fill:'url(#halo-astre)'},g,undefined,'halo-'+id);
      svg('path',{d:F.eclat(p.x,p.y,eclat),class:'eclat'+(ancreId?' ancre':'')},g,undefined,'eclat-'+id);
      svg('circle',{cx:p.x,cy:p.y,r:ancreId?3.4:2.7,class:'astre'},g,undefined,'astre-'+id);
      const droite=p.x>640;svg('text',{x:p.x+(droite?-16:16),y:p.y-12,'text-anchor':droite?'end':'start',class:'nom-astre'+(ancreId?' ancre':'')},g,R.MATIERES[id],'nom-'+id);
    }
  }
  function decrireForme(edges,patine,historique){
    if(!ids.length)return '';
    const usee=Object.entries(patine).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))[0];
    const paire=usee?usee[0].split('-').map(Number).map(i=>R.MATIERES[i]):null;
    if(forme==='organique'){
      let t=`Organique : ${edges.length} cordage(s) de brins tordus.`;
      if(paire)t+=` Le plus épais, celui qui a gagné le plus de brins, relie ${paire[0]} et ${paire[1]}.`;
      return t;
    }
    if(forme==='radiale'){
      let t=`Radiale : ${ids.length} secteur(s) éclairé(s) sur huit, ${edges.length} arc(s) posé(s) sur les anneaux.`;
      if(historique&&pas){
        const somme=Array(8).fill(0);for(let k=1;k<=pas;k++)for(const [id,v] of Object.entries(historique[k].niveaux))somme[id]+=v;
        const top=somme.indexOf(Math.max(...somme));
        t+=` ${pas} cerne(s) de croissance ; ils gonflent surtout dans le secteur ${R.MATIERES[top]}.`;
      }
      return t;
    }
    let t=`Constellation : ${ids.length} astre(s) allumé(s), ${edges.length} astérisme(s).`;
    if(phase==='echo'){
      const top=[...ids].sort((a,b)=>memoireNoeuds[b]-memoireNoeuds[a]||a-b)[0];
      t+=` L’astre le plus marqué est ${R.MATIERES[top]}.`;
      if(paire)t+=` La poussière la plus dense suit le chemin entre ${paire[0]} et ${paire[1]}.`;
    }
    return t;
  }
  function dessiner(animationSeulement=false){
    precedents=new Map();vus=new Set();
    const scenePulse=pulseScene();
    $('dessin').style.setProperty('--souffle-x', scenePulse.x.toFixed(2)+'px');
    $('dessin').style.setProperty('--souffle-y', scenePulse.y.toFixed(2)+'px');

    const fils=$('liens'),noeuds=$('points'),traces=$('traces'),auras=$('auras');
    const actifs=new Set(ids);
    const historique=phase==='echo'&&echo?echo.historique:null;
    const tour=historique?historique[pas]:null;
    const patine=patineMemoire;
    const maximumPatine=Math.max(.08,...Object.values(patine));
    const intensites={};
    if(tour)for(const e of tour.passages){const k=C.cle(e.de,e.vers);intensites[k]=(intensites[k]||0)+e.intensite;}
    const maximumPassage=Math.max(.001,...Object.values(intensites));
    const maximumNoeud=tour?Math.max(.001,...Object.values(tour.niveaux)):1;
    const edges=phase==='fil'?(ids.length===2?[{a:ancre[0],b:ancre[1],initial:true,boucle:false}]:[]):(reseau?reseau.edges:[]);
    if(forme==='relief')dessinerRelief(edges,tour,maximumNoeud,patine,maximumPatine,scenePulse);
    else if(forme==='radiale')dessinerRadiale(edges,tour,historique,intensites,maximumPassage,maximumNoeud,patine,maximumPatine);
    else if(forme==='constellation')dessinerConstellation(edges,tour,maximumNoeud,patine,maximumPatine);
    else {
    for(const edge of edges){
      const path=chemin(edge),key=C.cle(edge.a,edge.b),sum=patine[key]||0;
      const marque=(memoireNoeuds[edge.a]+memoireNoeuds[edge.b])/2;
      const frisson=mouvementReduit.matches?.5:(Math.sin(temps()*(.00085-.00025*marque) + edge.a*.9 + edge.b*.33)+1)/2;
      if(sum>0){
        const visible=Math.sqrt(Math.min(1,sum/maximumPatine));
        svg('path',{d:path,class:'fil-patiné',
          'stroke-width':5+12*visible+scenePulse.tempo.energie*2*visible,opacity:(.19+.45*visible).toFixed(3)},traces,undefined,'patine-'+key);
        if(phase==='echo'&&pas>=8){
          svg('path',{d:path,class:'fil-residuel','stroke-width':(1.2+4.5*visible+frisson*1.4*marque).toFixed(2),opacity:(.08+.17*visible+.08*frisson*marque).toFixed(3)},traces,undefined,'residuel-'+key);
        }
      }
      svg('path',{d:path,class:edge.initial?'fil-souvenir':'fil-secondaire'+(edge.boucle?' fil-boucle':'')+(phase==='reseau'?' naissance':''),
        opacity:(edge.initial?1:Math.min(1,0.72+0.05*scenePulse.tempo.energie)).toFixed(3)},fils,undefined,'fil-'+key);
      {
        const p=vue(edge.a),q=vue(edge.b),c=controleOrganique(edge,p,q);
        const usure=sum>0?Math.sqrt(Math.min(1,sum/maximumPatine)):0;
        const courant=phase==='echo'&&pas<8?Math.sqrt((intensites[key]||0)/maximumPassage):0;
        const n=3+Math.round(3*usure),tours=Math.max(1.5,Math.hypot(q.x-p.x,q.y-p.y)/62);
        const torsion=mouvementReduit.matches?0:temps()*.0011*(.35+energieScene());
        for(let k=0;k<6;k++){
          if(k>=n)continue;
          svg('path',{d:F.brin(p,c,q,k,n,5.2+5*usure+4*courant,tours,torsion),class:'brin'+(k>=3?' brin-neuf':''),
            'stroke-width':(1.5+.6*usure+.9*courant).toFixed(2)},fils,undefined,'brin-'+key+'-'+k);
        }
      }
      const intensite=intensites[key]||0;
      if(phase==='echo'&&pas<8&&intensite>0.00001){
        const visible=Math.sqrt(intensite/maximumPassage);
        svg('path',{d:path,class:'fil-vivant',
          'stroke-width':(4+10*visible+scenePulse.tempo.energie*2.2*visible).toFixed(2),opacity:(.24+.69*visible*(.5+.5*scenePulse.tempo.energie)).toFixed(3)},fils,undefined,'vivant-'+key);
        svg('path',{d:path,class:'fil-etincelle',
          'stroke-width':(2+2.7*visible+scenePulse.tempo.energie*.8).toFixed(2),opacity:(.10+.76*visible*scenePulse.tempo.energie).toFixed(3),'stroke-dashoffset':(-102*scenePulse.tempo.progression).toFixed(2)},fils,undefined,'etincelle-'+key);
      }
    }
    for(let id=0;id<8;id++){
      const p=vue(id),isActive=actifs.has(id),isAnchor=ancre.includes(id),level=tour?(tour.niveaux[id]||0):0;
      const baseRadius=isActive?(isAnchor?22:18):6;
      const respiration=isActive?H.derive(id,temps(),phase,energieScene(),memoireNoeuds[id]).rayon:0;
      if(phase==='echo'&&level>0.00001){
        const visible=Math.sqrt(level/maximumNoeud);
        const persistent=pas>=8?.55:1;
        svg('circle',{cx:p.x,cy:p.y,r:(34+22*visible+scenePulse.tempo.energie*4*visible*persistent).toFixed(2),class:'aura',opacity:(.15+.33*visible*persistent).toFixed(3)},auras,undefined,'aura-'+id);
        svg('circle',{cx:p.x,cy:p.y,r:(24+14*visible+scenePulse.tempo.energie*3.5*visible).toFixed(2),class:'onde',opacity:(.24+.36*visible*persistent).toFixed(3)},auras,undefined,'onde-'+id);
      }
      svg('circle',{cx:p.x,cy:p.y,r:(baseRadius+respiration).toFixed(2),
        class:isActive?'noeud'+(isAnchor?' ancre':phase==='reseau'?' bourgeon':''):'repere',
        fill:isActive?'':'#bcadb3',opacity:isActive?1:.4},noeuds,undefined,'cercle-'+id);
      if(isActive){
        svg('text',{x:p.x,y:(p.y+4+respiration*0.18).toFixed(2),'text-anchor':'middle',class:'index'},noeuds,String(id+1).padStart(2,'0'),'index-'+id);
        const y=(p.y<300?p.y-38:p.y+48) + respiration*0.3;
        svg('text',{x:p.x,y:y.toFixed(2),'text-anchor':'middle',class:'nom'},noeuds,R.MATIERES[id],'nom-'+id);
      }
    }
    }
    finirImage();
    if(animationSeulement)return;
    $('dessin').dataset.phase=phase;
    $('dessin').dataset.forme=forme;
    for(const b of document.querySelectorAll('[data-forme]'))b.setAttribute('aria-pressed',String(b.dataset.forme===forme));
    document.querySelector('.scene').dataset.phase=phase;
    $('tension-val').textContent=$('tension').value+' %';
    $('detours-val').textContent=$('detours').value;
    const retention=Number($('retenue').value);
    $('retenue-val').textContent=retention<45?'fugace':retention<75?'douce':'longue';
    for(const b of boutons){const id=Number(b.dataset.id);b.setAttribute('aria-pressed',String(actifs.has(id)));b.disabled=phase==='echo'||phase==='reseau'&&ancre.includes(id);}
    $('reglage-tension').hidden=phase==='echo';
    $('reglage-detours').hidden=phase!=='reseau';
    $('reglage-retenue').hidden=phase!=='echo';
    $('avancer').hidden=phase!=='echo';
    $('jouer').hidden=phase!=='echo'||mouvementReduit.matches;
    $('continuer').hidden=phase==='echo';
    $('continuer').disabled=phase==='fil'?ids.length!==2:ids.length<3;
    $('continuer').textContent=phase==='fil'?'Faire naître le réseau →':'Faire résonner →';
    $('avancer').disabled=phase==='echo'&&pas>=8;
    $('jouer').disabled=phase==='echo'&&pas>=8;
    $('jouer').textContent=lecture===null?'Laisser courir':'Suspendre';
    $('etape-visuelle').textContent=phase==='fil'?'I — TENDRE':phase==='reseau'?'II — RELIER':'III — RÉSONNER';
    $('panneau-titre').textContent=phase==='fil'?'D’abord, un fil.':phase==='reseau'?'Le réseau prend souffle.':'Regarde ce qui persiste.';
    $('consigne').textContent=phase==='fil'?'Choisis deux matières. Leur lien restera visible.':phase==='reseau'?'Trois autres matières ont rejoint le fil. Modifie-les librement, ou fais résonner.':'Une impulsion circule déjà. Tu peux la suspendre ou avancer à ton rythme.';
    $('mot-central').textContent=phase==='fil'?'à venir':phase==='reseau'?'respire':'ce qui reste';
    $('phrase').textContent=phase==='fil'?(ids.length===2?'Le fil commence à tenir.':'Deux matières. Un fil possible.'):
      phase==='reseau'?({relief:'Le terrain prend forme.',radiale:'Les anneaux se partagent la feuille.',constellation:'Le ciel dessine ses figures.'}[forme]||'Le réseau prend son souffle.'):pas===8?'Et pourtant, quelque chose vibre encore.':({relief:'Une impulsion soulève le terrain.',radiale:'Une onde part du centre.',constellation:'Une comète traverse le ciel.'}[forme]||'Une impulsion traverse les fils.');
    if(phase==='fil')setNote('Un point appelle l’autre.','Une courbe peut commencer avant de savoir ce qu’elle reliera.');
    else if(phase==='reseau')setNote('Le réseau respire.','Le premier fil demeure. Les autres chemins se déplacent autour de lui.');
    else setNote('Le papier résonne encore.','Après le dernier passage, la patine garde un frémissement discret jusqu’à une nouvelle feuille.');
    const dots=$('battements');dots.hidden=phase!=='echo';
    [...dots.children].forEach((el,i)=>{el.className=i<pas?'accompli':'';if(i===pas-1&&pas<8)el.className+=' courant';});
    const list=$('transcription');list.replaceChildren();
    if(phase==='fil'){
      $('explication').textContent=ids.length===0?'Aucune matière choisie.':ids.length===1?'Première matière : '+R.MATIERES[ids[0]]+'.':'Le fil relie '+R.MATIERES[ancre[0]]+' et '+R.MATIERES[ancre[1]]+'. Sa souplesse est de '+$('tension').value+' %.';
    }else if(phase==='reseau'){
      $('explication').textContent=`${ids.length} matières reliées, ${reseau.edges.length} liens dont ${reseau.cycles} détour(s). Le premier fil relie toujours ${R.MATIERES[ancre[0]]} à ${R.MATIERES[ancre[1]]}.`;
    }else{
      $('explication').textContent=`Battement ${pas} sur 8. Signal restant : ${nombre(tour.total)}. ${pas===8?'La trace demeure et continue à vibrer doucement.':''}`;
      for(const id of reseau.ids){const li=document.createElement('li');li.textContent=R.MATIERES[id]+' : '+nombre(tour.niveaux[id]);list.append(li);}
    }
    const rt=$('relief-texte');rt.hidden=forme!=='relief';rt.textContent=forme==='relief'?decrireRelief(edges,patine):'';
    const ft=$('forme-texte'),txtForme=forme==='relief'?'':decrireForme(edges,patine,historique);ft.hidden=!txtForme;ft.textContent=txtForme;
    $('description-scene').textContent=forme==='relief'
      ?'Vue en relief : la feuille est un terrain gravé de courbes de niveau. Les matières choisies sont des sommets, les liens des crêtes ; chaque passage soulève les lieux touchés et creuse durablement les chemins parcourus. La transcription décrit le relief.'
      :forme==='radiale'?'Vue radiale : un disque partagé en huit secteurs. Les matières choisies éclairent leur secteur, chaque lien est un arc posé sur un anneau. À chaque battement, une onde part du centre et un cerne de croissance s’ajoute, gonflé là où le signal est passé.'
      :forme==='constellation'?'Vue constellation : un ciel de nuit. Les matières choisies sont des astres, les liens des astérismes pointillés. Les impulsions passent comme des comètes ; les chemins parcourus gardent une poussière lumineuse.'
      :'Vue organique : chaque lien est un cordage de brins tordus tendu entre des matières. Plus un chemin est parcouru, plus il gagne de brins. Les commandes et la transcription donnent une alternative textuelle.';
  }
  function choix(id){
    if(phase==='echo')return;
    if(phase==='fil'){
      if(ids.includes(id))ids=ids.filter(x=>x!==id);
      else ids=[...ids,id].slice(-2);
      ancre=ids.length===2?[...ids]:[];
      resumer(ids.length===2?'Le fil est tendu.':'Choisis deux matières.');
    } else {
      if(ancre.includes(id))return;
      if(ids.includes(id))ids=ids.filter(x=>x!==id);
      else ids.push(id);
      construire();resumer(ids.length+' matières sur la même feuille.');
    }
    dessiner();majVeille();
  }
  function phaseSuivante(){
    if(phase==='fil'&&ids.length===2){
      ids=C.bourgeonner(ids,ancre,3,place);
      phase='reseau';construire();
      resumer('Le fil devient réseau : cinq matières reliées. Tu peux modifier les choix.');
    }else if(phase==='reseau'&&ids.length>=3){
      phase='echo';pas=1;calculer();dernierBattement=performance.now();
      prochainBattement=null;
      if(!mouvementReduit.matches)lecture=true;
      resumer('La résonance commence. Le premier passage est visible.');
    }
    dessiner();
    majVeille();
    if(phase==='echo')$('avancer').focus();
    if(phase==='echo'&&lecture!==null)programmer();
  }
  function avancer(){
    if(phase!=='echo'||pas>=8){stop();return;}
    pas++;dernierBattement=performance.now();prochainBattement=null;actualiserMemoire();dessiner();majVeille();
    resumer(pas===8?'Huitième battement. La patine reste.':'Battement '+pas+' sur huit.');
    if(pas===8){stop();document.querySelector('.transcription summary').focus();}
  }
  function programmer(){
    if(lecture===null||pas>=8)return;
    // Le premier battement est joué à l'entrée ; index 0 mène de 1 à 2.
    const delai=attentes[pas-1];
    prochainBattement=performance.now()+delai;
    lecture=setTimeout(()=>{
      if(lecture===null)return;
      dernierBattement=performance.now();
      prochainBattement=null;
      pas++;
      actualiserMemoire();
      if(pas>=8)lecture=null;
      dessiner();majVeille();
      if(pas>=8)resumer('La résonance s’achève. La patine demeure.');
      else programmer();
    },delai);
  }
  function animer(now){
    veille=requestAnimationFrame(animer);
    horloge=now;
    if(now-dernierRendu<55)return;
    dernierRendu=now;
    dessiner(true);
  }
  function doitVeiller(){return !mouvementReduit.matches && !document.hidden && ((phase==='fil'&&ids.length===2)||phase==='reseau'||phase==='echo');}
  function majVeille(){
    if(doitVeiller()){
      if(veille===null){dernierRendu=0;veille=requestAnimationFrame(animer);} 
    } else stopVeille();
  }
  for(const b of document.querySelectorAll('[data-forme]'))b.addEventListener('click',()=>{forme=b.dataset.forme;dessiner();majVeille();resumer('Représentation : '+b.textContent+'. Le fil demeure.');});
  for(const b of boutons)b.addEventListener('click',()=>choix(Number(b.dataset.id)));
  $('continuer').addEventListener('click',phaseSuivante);
  $('tension').addEventListener('input',()=>{dessiner();majVeille();});
  $('detours').addEventListener('input',()=>{if(phase==='reseau'){construire();dessiner();majVeille();}});
  $('retenue').addEventListener('input',()=>{
    if(phase==='echo'){stop();pas=1;calculer();dernierBattement=performance.now();dessiner();majVeille();resumer('La persistance a changé. Première impulsion visible.');}
  });
  $('avancer').addEventListener('click',()=>{stop();avancer();});
  $('jouer').addEventListener('click',()=>{
    if(lecture!==null){stop();dessiner();resumer('Lecture suspendue.');return;}
    if(phase!=='echo'||pas>=8||mouvementReduit.matches)return;
    lecture=true;programmer();dessiner();
  });
  $('nouvelle').addEventListener('click',()=>{
    stop();phase='fil';ids=[];ancre=[];pas=0;echo=null;reseau=null;prochainBattement=null;dernierBattement=0;actualiserMemoire();
    $('tension').value='50';$('detours').value='1';$('retenue').value='68';
    dessiner();majVeille();resumer('Nouvelle feuille. Choisis deux matières.');boutons[0].focus();
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){
      const jouait=lecture!==null;
      stop();stopVeille();
      if(jouait&&phase==='echo'&&pas<8)resumer('Lecture suspendue après changement d’onglet. Reprends avec « Laisser courir » ou « Un battement ».');
    }else majVeille();
    dessiner();
  });
  window.addEventListener('pagehide',()=>{stop();stopVeille();});
  mouvementReduit.addEventListener?.('change',()=>{stop();majVeille();dessiner();});
  dessiner();
  majVeille();
})();
