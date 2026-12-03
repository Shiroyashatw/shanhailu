const fs=require('fs'); const { chromium } = require('playwright');
const B=process.env.BASE||'https://raw.githack.com/Shiroyashatw/shanhailu/0da2e00ecd6a24ff74b175a8502b37376bdf3c9d/index.html';
const OUT=process.env.OUT||'out2/'; const R={pw:require('playwright/package.json').version, noprobe:!!process.env.NOPROBE, runs:{}}; const NOPROBE=!!process.env.NOPROBE;
const noProbe = () => { let v; Object.defineProperty(window, 'SHL_STAGE3D', { configurable: true, get: () => v, set: (x) => { x.probe = () => {}; v = x; } }); };
let br, GATE;
async function open(name, q){
  const ctx=await br.newContext({viewport:{width:1280,height:720}, storageState:GATE}); if(NOPROBE) await ctx.addInitScript(noProbe);
  const p=await ctx.newPage(); const L=R.runs[name]={url:B+q, console:[], inter:false};
  p.on('console',m=>{ if(['error','warning'].includes(m.type())) L.console.push(m.type()+': '+m.text()+(m.location()&&m.location().url?' @ '+m.location().url:'')); });
  p.on('pageerror',e=>L.console.push('pageerror: '+(e.stack||e)));
  p.on('requestfailed',r=>L.console.push('requestfailed: '+r.url()+' '+r.failure().errorText));
  p.on('response',r=>{ if(r.status()>=400) L.console.push('HTTP '+r.status()+' '+r.url()); });
  await p.goto(B+q,{waitUntil:'load'}); await p.waitForTimeout(1500);
  L.inter=(await p.getByText('Open the page').count())>0;
  return p;
}
const ev=(p,f,a)=>p.evaluate(f,a);
const until=async(p,f,ms,a)=>{const t0=Date.now(); while(Date.now()-t0<ms){ if(await p.evaluate(f,a)) return true; await p.waitForTimeout(200);} return false;};
const intown=async(p,L)=>{ await p.waitForSelector('[data-testid=town]',{timeout:60000}); L.local3d=await until(p,()=>!!(window.SHL_LOCAL3D&&window.SHL_LOCAL3D.on()),45000); await p.waitForTimeout(2500);
  L.state=await ev(p,()=>{const S=SHL.state; return {scene:S.scene,loc:S.loc,move:!!(window.SHL_LOCAL3D&&SHL_LOCAL3D._move), cell:window.SHL_LOCAL3D&&SHL_LOCAL3D._move?SHL_LOCAL3D._move.pcCell():null, canvas:document.querySelectorAll('canvas').length};}); };
const setT=(p,h)=>ev(p,(h)=>{const G=SHL,S=G.state; S.t=Math.floor(S.t/1440)*1440+Math.round(h*60); SHL_TIME._force({wx:'clear'}); S.loc='huiyao'; S.townTab=null; S.overlay=null; S.scene='town'; G._k.emit();},h);
const tp=async(p,c,r)=>{ await ev(p,([c,r])=>{SHL_LOCAL3D._move.teleport(c,r); SHL._k.emit();},[c,r]); await p.waitForTimeout(500); };
const step=async(name,fn)=>{ try{ await fn(); }catch(e){ (R.runs[name]=R.runs[name]||{console:[]}).exc=String(e.stack||e); console.log('EXC',name,e.message); } };
const Q='?seed=7&fresh=1&origin=drifter';
(async()=>{ br=await chromium.launch(); R.chromium=br.version(); R.start=new Date().toISOString();
 { const c=await br.newContext({viewport:{width:1280,height:720}}); const p=await c.newPage(); await p.goto(B,{waitUntil:'load'}); await p.waitForTimeout(1500);
   R.gate={shown:(await p.getByText('Open the page').count())>0, text:(await p.evaluate(()=>document.body.innerText)).slice(0,400)}; await p.screenshot({path:OUT+'0_githack_interstitial.png'});
   if(R.gate.shown){ await Promise.all([p.waitForNavigation({waitUntil:'load',timeout:60000}), p.getByText('Open the page').click()]); }
   const st=await c.storageState(); GATE={cookies:st.cookies.filter(k=>/githack/.test(k.domain)), origins:[]}; R.gate.cookieNames=GATE.cookies.map(k=>k.domain+':'+k.name); await c.close(); }
 await step('A_default_noparam',async()=>{ const p=await open('A_default_noparam',''); await p.waitForTimeout(12000); const L=R.runs.A_default_noparam;
   L.state=await ev(p,()=>({scene:SHL.state&&SHL.state.scene, loc:SHL.state&&SHL.state.loc, town:!!document.querySelector('[data-testid=town]'), txt:document.body.innerText.slice(0,200)}));
   await p.screenshot({path:OUT+'A_default_noparam.png'}); await p.context().close(); });
 await step('B_default_town',async()=>{ const p=await open('B_default_town',Q); await intown(p,R.runs.B_default_town); await p.screenshot({path:OUT+'B_town_default.png'}); await p.context().close(); });
 await step('C_art3e_town',async()=>{ const p=await open('C_art3e_town',Q+'&art=3e'); await intown(p,R.runs.C_art3e_town); await setT(p,10); await p.waitForTimeout(1500); await p.screenshot({path:OUT+'C_town_art3e.png'}); await p.context().close(); });
 await step('D_toll',async()=>{ const p=await open('D_toll',Q+'&art=3e'); const L=R.runs.D_toll; await intown(p,L); await setT(p,10); await p.waitForTimeout(800);
   await tp(p,73,86); L.before=await ev(p,()=>({scene:SHL.state.scene,cell:SHL_LOCAL3D._move.pcCell()})); await p.screenshot({path:OUT+'D_toll_before_73_86.png'});
   await ev(p,()=>SHL_LOCAL3D._move.goTo([[74,86]])); L.ok=await until(p,()=>SHL.state.scene==='map',8000); await p.waitForTimeout(1500);
   L.after=await ev(p,()=>({scene:SHL.state.scene,loc:SHL.state.loc})); await p.screenshot({path:OUT+'D_toll_after_map.png'}); await p.context().close(); });
 await step('E_smith',async()=>{ const p=await open('E_smith',Q+'&art=3e'); const L=R.runs.E_smith; await intown(p,L); await setT(p,10); await p.waitForTimeout(800);
   await tp(p,69,52); await p.waitForTimeout(1200);
   const dq=await ev(p,()=>{const d=document.querySelector('[data-testid=bld-hy_smith]').getBoundingClientRect(),x=d.left+d.width/2,y=d.bottom-2,t=document.elementFromPoint(x,y); return {at:[Math.round(x),Math.round(y)],top:t&&(t.getAttribute('data-testid')||t.className),open:SHL.isOpen('hy_smith',SHL.state.t)};}); L.door=dq;
   await p.mouse.click(dq.at[0],dq.at[1]); L.ok=await until(p,()=>SHL_LOCAL3D._shop.state().open,15000); await p.waitForTimeout(2500);
   L.after=await ev(p,()=>({shop:SHL_LOCAL3D._shop.state(), scene:SHL.state.scene, loc:SHL.state.loc})); await p.screenshot({path:OUT+'E_smith_interior.png'}); await p.context().close(); });
 for(const [iid,ap,ov] of [['gd11:cookstove',[70,88],'cook'],['gd11:medstove',[68,92],'furnace']]){ const nm='F_'+iid.split(':')[1];
  await step(nm,async()=>{ const p=await open(nm,Q+'&art=3e'); const L=R.runs[nm]; await intown(p,L); await setT(p,10); await p.waitForTimeout(800);
   await tp(p,ap[0]+3,ap[1]); const box=await p.locator('[data-testid="gdt-'+iid+'"]').boundingBox(); L.box=box;
   await ev(p,()=>{SHL_LOCAL3D._camp.last=null;}); await p.mouse.click(box.x+box.width/2,box.y+box.height/2);
   L.reached=await until(p,()=>!!SHL_LOCAL3D._camp.last,20000); await p.waitForTimeout(1500);
   L.after=await ev(p,()=>{const S=SHL.state; return {last:SHL_LOCAL3D._camp.last, scene:S.scene, loc:S.loc, ov:S.overlay, bench:!!document.querySelector('.bench'), panel:((document.querySelector('.bench')||{}).innerText||'').slice(0,160), fire:!!S.fire, stove:SHL.countItem('stove'), water:SHL.countItem('waterskin'), cellAtOpen:SHL_LOCAL3D._move.pcCell()};});
   L.ok=!!(L.after.last&&L.after.last.ok&&L.after.ov===ov&&L.after.bench); await p.screenshot({path:OUT+nm+'_panel.png'}); await p.context().close(); });
 }
 R.end=new Date().toISOString(); await br.close(); fs.writeFileSync(OUT+'result.json',JSON.stringify(R,null,1)); console.log(JSON.stringify(R,null,1).slice(0,7000));
})();
