// 8 成品賣得 ÷ 料賣得（抄自 aB7/ratio.js）：料與成品都賣給 A.maps 裡出價最好的正常店家，預設只在灰窯
if(!A.maps&&!A.world)A.maps=['wild'];S.map='wild';newGame();closePanel();S.t=1440*3+600;log=()=>{};farMult=()=>1;seasonMult=()=>1;SHL_TIME._force({wx:'clear',wind:0});
const CS=craftStation;craftStation=function(c){return Object.assign({},CS(c),{why:''});};
const PL={yao:'hy_apoth',peng:'hy_inn',duan:'hy_smith',fu:'hy_shrine',pi:'hy_leather'};
// 全世界每家店當天的收價（遠近倍率關掉），收最好的；收贓的不算
const names=new Set();for(const sk in CK)for(const R of CK[sk].recipes){for(const o of [R.mats||{},R.items||{}])for(const k in o)names.add(k);for(const g of R.anyOf||[])g.forEach(k=>names.add(k));const o=craftOut(sk,R);if(o)names.add(o);}
for(const id of ['cf_hp','cf_ft','cf_bu','cf_food','cf_an'])names.add(id);
const best={},seen=new Set();const GS=['white','blue','rare','legend'];
for(const m of (A.maps||Object.keys(MAPS))){try{const e=MAPS[m].entry||[5,5];if(m!==mapId())gotoMap(m,e[0],e[1]);}catch(x){continue;}
 for(const e of S.ents){const sh=shopOf(e);if(!sh||seen.has(sh)||SHOPS[sh].fence||sh==='zy_board')continue;seen.add(sh);for(const id of names){if(!ITEMS[id])continue;for(const q of GS){let v=0;try{v=sellPrice(e,{id,n:1,q});}catch(x){}const k=id+q;if(v>(best[k]||0))best[k]=v;}}}}
gotoMap('wild',40,40);const B=(id,q)=>{q=q||baseGrade(id);if(gIdx(q)<gIdx(baseGrade(id)))q=baseGrade(id);return best[id+q]||0};
const out=[];for(const sk in CK)for(const R of craftRecipes(sk)){const o=craftOut(sk,R);
 for(const s in CK)P.prof[CK[s].prof]={lv:Math.max(A.lv||10,(R.src||{}).yz||0),xp:0};P.learned=[R.id];P.sk={};if(A.sk){P.sk={};for(let l=1;l<=A.lv;l++)skLvUp(CK[sk].prof,l);}P.inv=[];
 const need={...(R.mats||{})};for(const k in R.items||{})need[k]=Math.max(need[k]||0,R.items[k]);
 for(const g of R.anyOf||[]){const id=g.slice().sort((a,b)=>B(a)-B(b))[0];need[id]=(need[id]||0)+1;}
 for(const k in need)P.inv.push({id:k,n:need[k]});for(const l in CK[sk].leads){const I=CK[sk].leads[l].item;if(I&&!need[I])P.inv.push({id:I,n:1});}
 const c=craftNew(sk,PL[sk]);craftFill(c,R.id);c.input={};for(const k in need)c.input[k]=need[k];
 let pl;try{pl=craftPlan(c);}catch(x){out.push({sk,n:R.name,err:x.message});continue;}
 let mc=0;for(const k in need)mc+=B(k)*need[k];const lead=CK[sk].leads[c.lead];
 let ev=0,gm=0;for(const g in pl.odds){ev+=pl.odds[g]*B(o,g);gm+=pl.odds[g]*SHL_DATA.RARITY[gIdx(g)<gIdx(baseGrade(o))?baseGrade(o):g].mult;}
 const pk=(CK[sk].N.perks||{}).dbl,D=pk&&perk(CK[sk].prof,pk.lv)?1+pk.p:1;const rev=D*pl.n*(pl.pOk*ev+(1-pl.pOk)*(pl.bad?B(pl.bad):0));
 out.push({sk,id:R.id,n:R.name,o,gr:R.grade,min:R.min||0,src:JSON.stringify(R.src||0).slice(0,70),mc,rev:+rev.toFixed(1),r:mc?+(rev/mc).toFixed(2):null,gm:+gm.toFixed(2),y:pl.n,ok:+pl.pOk.toFixed(2),h:pl.hours,v:ITEMS[o].v,same:!!(pl.R&&pl.R.id===R.id),why:pl.why.join(),need:Object.entries(need).map(([k,n])=>ITEMS[k].n+n).join(' ')});}
const q=out.filter(x=>x.r&&!x.err),v=q.map(x=>x.r).sort((a,b)=>a-b),b=[1,1.2,1.8,2.2,2.5,99],hi=q.filter(x=>x.r>2.5).sort((a,b)=>b.r-a.r);
return `${A.world?'全世界':'只在灰窯'} ${q.length} 張：最低 ${v[0]} 中位 ${v[v.length>>1]} 最高 ${v[v.length-1]}；<1／–1.2／–1.8／–2.2／–2.5／>2.5：${b.map((t,i)=>v.filter(x=>x<=t&&x>(i?b[i-1]:-1)).length).join('／')}\n`+(A.all?q:hi).map(x=>`${x.n} ×${x.y} ${x.need}＝${x.mc} → ${x.rev} 倍 ${x.r}（底價 ${x.v}）`).join('\n')+'\nERR '+out.filter(x=>x.err).length;
