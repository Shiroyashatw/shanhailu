// shanhailu-v2-preview2：對 raw.githack 預覽（ac41292）跑實機驗證。不改遊戲程式；只用頁面上既有的測試掛鉤。
const fs=require('fs'); const { chromium } = require('playwright');
const SHA='ac41292fe054bba541e4e395fd98b5124aa2c2d4';
const B='https://raw.githack.com/Shiroyashatw/shanhailu/'+SHA+'/index.html';
const OUT=process.argv[2]+'/'; const R={pw:require('playwright/package.json').version, runs:{}};
let br, GATE;
async function open(name, q){
  const ctx=await br.newContext({viewport:{width:1280,height:720}, storageState:GATE});
  const p=await ctx.newPage(); const L=R.runs[name]={url:B+q, console:[]};
  p.on('console',m=>{ if(['error','warning'].includes(m.type())) L.console.push(m.type()+': '+m.text()+(m.location()&&m.location().url?' @ '+m.location().url:'')); });
  p.on('pageerror',e=>L.console.push('pageerror: '+(e.stack||e)));
  p.on('requestfailed',r=>L.console.push('requestfailed: '+r.url()+' '+r.failure().errorText));
  p.on('response',r=>{ if(r.status()>=400) L.console.push('HTTP '+r.status()+' '+r.url()); });
  await p.goto(B+q,{waitUntil:'load'}); await p.waitForTimeout(1500);
  L.interstitial=(await p.getByText('Open the page').count())>0;
  return p;
}
const ev=(p,f,a)=>p.evaluate(f,a);
const until=async(p,f,ms,a)=>{const t0=Date.now(); while(Date.now()-t0<ms){ if(await p.evaluate(f,a)) return true; await p.waitForTimeout(200);} return false;};
const intown=async(p,L)=>{ await p.waitForSelector('[data-testid=town]',{timeout:60000}); L.local3d=await until(p,()=>!!(window.SHL_LOCAL3D&&window.SHL_LOCAL3D.on()),45000); await p.waitForTimeout(2500);
  L.state=await ev(p,()=>{const S=SHL.state; return {scene:S.scene,loc:S.loc,cell:window.SHL_LOCAL3D&&SHL_LOCAL3D._move?SHL_LOCAL3D._move.pcCell():null};}); };
const setT=(p,h)=>ev(p,(h)=>{const G=SHL,S=G.state; S.t=Math.floor(S.t/1440)*1440+Math.round(h*60); SHL_TIME._force({wx:'clear'}); S.loc='huiyao'; S.townTab=null; S.overlay=null; S.scene='town'; G._k.emit();},h);
const tp=async(p,c,r)=>{ await ev(p,([c,r])=>{SHL_LOCAL3D._move.teleport(c,r); SHL._k.emit();},[c,r]); await p.waitForTimeout(500); };
const shot=async(p,n)=>{ await p.screenshot({path:OUT+n+'.png'}); return n+'.png'; };
const step=async(name,fn)=>{ try{ await fn(); }catch(e){ (R.runs[name]=R.runs[name]||{console:[]}).exc=String(e.stack||e); console.log('EXC',name,e.message); } };
const Q='?seed=7&fresh=1&origin=drifter&art=3e';
(async()=>{ br=await chromium.launch(); R.chromium=br.version(); R.start=new Date().toISOString();
 { const c=await br.newContext({viewport:{width:1280,height:720}}); const p=await c.newPage(); await p.goto(B,{waitUntil:'load'}); await p.waitForTimeout(1500);
   R.gate={shown:(await p.getByText('Open the page').count())>0, text:(await p.evaluate(()=>document.body.innerText)).slice(0,300)}; await shot(p,'0_githack_interstitial');
   if(R.gate.shown){ await Promise.all([p.waitForNavigation({waitUntil:'load',timeout:60000}), p.getByText('Open the page').click()]); }
   const st=await c.storageState(); GATE={cookies:st.cookies.filter(k=>/githack/.test(k.domain)), origins:[]}; R.gate.cookieNames=GATE.cookies.map(k=>k.domain+':'+k.name); await c.close(); }
 // 1. UI 開局流程（預設、?art=3e）
 for(const [nm,q] of [['1a_ui_default',''],['1b_ui_art3e','?art=3e']]){
  await step(nm,async()=>{ const p=await open(nm,q); const L=R.runs[nm]; await p.waitForSelector('[data-testid=origin-drifter]',{timeout:60000}); await p.waitForTimeout(1500);
   L.shotTitle=await shot(p,nm+'_title'); await p.click('[data-testid=origin-drifter]'); await p.waitForTimeout(2000);
   await p.click('[data-testid=btn-name-random]'); await p.waitForTimeout(500); L.name=await ev(p,()=>{const i=document.querySelector('input'); return i&&i.value;});
   await p.click('[data-testid=btn-name-confirm]'); await intown(p,L); L.shot=await shot(p,nm+'_town'); L.ok=L.state.scene==='town'&&L.state.loc==='huiyao'; await p.context().close(); }); }
 await step('1c_direct',async()=>{ const p=await open('1c_direct',Q); const L=R.runs['1c_direct']; await intown(p,L); L.shot=await shot(p,'1c_direct_town'); L.ok=L.state.scene==='town'&&L.state.loc==='huiyao'; await p.context().close(); });
 // 2. 稅卡
 await step('2_toll',async()=>{ const p=await open('2_toll',Q); const L=R.runs['2_toll']; await intown(p,L); await setT(p,10); await p.waitForTimeout(800);
   await tp(p,72,86); L.before=await ev(p,()=>({scene:SHL.state.scene,loc:SHL.state.loc,cell:SHL_LOCAL3D._move.pcCell()})); L.shotBefore=await shot(p,'2_toll_before');
   L.goTo=await ev(p,()=>!!SHL_LOCAL3D._move.goTo([[73,86],[74,86]])); L.ok=await until(p,()=>SHL.state.scene==='map',10000); await p.waitForTimeout(1500);
   L.after=await ev(p,()=>({scene:SHL.state.scene,loc:SHL.state.loc})); L.shotAfter=await shot(p,'2_toll_after_map'); await p.context().close(); });
 // 3. 鐵鋪
 await step('3_smith',async()=>{ const p=await open('3_smith',Q); const L=R.runs['3_smith']; await intown(p,L); await setT(p,10); await p.waitForTimeout(800);
   await tp(p,69,52); await p.waitForTimeout(1200);
   const dq=await ev(p,()=>{const d=document.querySelector('[data-testid=bld-hy_smith]').getBoundingClientRect(); return {at:[Math.round(d.left+d.width/2),Math.round(d.bottom-2)],open:SHL.isOpen('hy_smith',SHL.state.t)};}); L.door=dq;
   await p.mouse.click(dq.at[0],dq.at[1]); L.ok=await until(p,()=>SHL_LOCAL3D._shop.state().open,15000); await p.waitForTimeout(2500);
   L.after=await ev(p,()=>({shop:SHL_LOCAL3D._shop.state(), scene:SHL.state.scene, loc:SHL.state.loc})); L.shot=await shot(p,'3_smith_interior'); await p.context().close(); });
 // 4–6. 灶台、藥爐：點框走到站位 → 面板 → 關 → 回互動格 → 再走一步
 for(const [iid,ap,nm] of [['gd11:cookstove',[70,88],'4_cookstove'],['gd11:medstove',[68,92],'5_medstove']]){
  await step(nm,async()=>{ const p=await open(nm,Q); const L=R.runs[nm]; await intown(p,L); await setT(p,10); await p.waitForTimeout(800);
   await tp(p,ap[0]+3,ap[1]); L.start=await ev(p,()=>SHL_LOCAL3D._move.pcCell());
   const box=await p.locator('[data-testid="gdt-'+iid+'"]').boundingBox(); L.box=box;
   await ev(p,()=>{SHL_LOCAL3D._camp.last=null;}); await p.mouse.click(box.x+box.width/2,box.y+box.height/2);
   L.reached=await until(p,()=>!!SHL_LOCAL3D._camp.last,20000); await p.waitForTimeout(1500);
   L.open=await ev(p,()=>{const S=SHL.state; return {last:SHL_LOCAL3D._camp.last, scene:S.scene, loc:S.loc, ov:S.overlay, bench:!!document.querySelector('.bench'),
     leave:!!document.querySelector('[data-testid=btn-leave]'), risk:!!document.querySelector('[data-testid=head-risk]'), toll:!!document.querySelector('[data-testid=site-toll],[data-testid=site-acts]'),
     txtHasLeaveOrToll:/離開・地圖|灰礦坡稅卡|稅卡/.test(document.getElementById('col-center').innerText), locLabel:(document.querySelector('[data-testid=loc]')||{}).innerText, cell:SHL_LOCAL3D._move.pcCell(),
     panel:((document.querySelector('.bench')||{}).innerText||'').slice(0,160)};});
   L.shotPanel=await shot(p,nm+'_panel');
   // 6. 關面板（同 tests/e2e-v2uict1.js B11：SHL.setOverlay(目前浮層) 切換關閉）
   await ev(p,()=>SHL.setOverlay(SHL.state.overlay)); await p.waitForTimeout(900);
   L.closed=await ev(p,()=>({ov:SHL.state.overlay, scene:SHL.state.scene, loc:SHL.state.loc, cell:SHL_LOCAL3D._move.pcCell()})); L.shotClosed=await shot(p,'6_'+nm.slice(2)+'_closed');
   L.walk=await ev(p,([c,r])=>!!SHL_LOCAL3D._move.goTo([[c+1,r]]),ap); await p.waitForTimeout(1500);
   L.afterStep=await ev(p,()=>SHL_LOCAL3D._move.pcCell()); L.shotStep=await shot(p,'6_'+nm.slice(2)+'_step');
   L.ok_panel=!!(L.open.last&&L.open.last.ok&&L.open.ov&&!L.open.leave&&!L.open.risk&&!L.open.toll&&!L.open.txtHasLeaveOrToll);
   L.ok_back=L.closed.cell.join()===ap.join()&&L.closed.scene==='town'&&L.afterStep.join()!==ap.join();
   await p.context().close(); }); }
 // 7. 買賣視窗（天星分號 hy_market）
 await step('7_trade',async()=>{ const p=await open('7_trade',Q); const L=R.runs['7_trade']; await intown(p,L); await setT(p,10); await p.waitForTimeout(800);
   await ev(p,()=>{const G=SHL; G.state.townTab=null; G.state.overlay=null; G.setTab('hy_market');}); await p.waitForTimeout(600);
   if(await p.$('.tkp.inbld')){ L.talkEsc=true; await p.keyboard.press('Escape'); await p.waitForTimeout(300); }
   L.tab=await ev(p,()=>({tab:SHL.state.townTab, open:SHL.isOpen('hy_market',SHL.state.t), keeper:JSON.stringify(SHL.shopStaff?SHL.shopStaff('hy_market'):null), card:(document.querySelector('[data-testid=bp-card-shop]')||{}).innerText}));
   L.shotCard=await shot(p,'7a_shop_card');
   await p.click('[data-testid=bp-card-shop]',{timeout:5000}); await p.waitForTimeout(600);
   const snap=()=>ev(p,()=>{const G=SHL,S=G.state,R=G.shopRows(),bi=R.findIndex(r=>r.it.k==='bread'); const t=(id)=>(document.querySelector('[data-testid='+id+']')||{}).innerText;
     return {ov:S.overlay, silver:S.silver, bi, stock:bi>=0?R[bi].stock:null, price:bi>=0?G.buyPrice(R[bi]):null, bread:G.countItem('bread'), basket:JSON.stringify(window.SHL_TRADE._t.basket()),
       pay:t('trade-pay'), deal:t('trade-deal'), last:t('trade-last'), keeper:t('trade-keeper'), win:!!document.querySelector('[data-testid=trade-win]'), cellTxt:bi>=0?t('trade-good-'+bi):null, basketTxt:(document.querySelector('[data-testid=trade-win]')||{innerText:''}).innerText.slice(0,600)};});
   L.s0=await snap(); L.shotOpen=await shot(p,'7b_trade_open');
   await p.click('[data-testid=trade-good-'+L.s0.bi+']'); await p.waitForTimeout(400);
   L.s1=await snap(); L.shotBasket=await shot(p,'7c_trade_basket');
   await p.click('[data-testid=trade-deal]'); await p.waitForTimeout(400); L.dealBtnAfter1=await ev(p,()=>document.querySelector('[data-testid=trade-deal]').innerText);
   if(/再按一次/.test(L.dealBtnAfter1)){ L.secondPress=true; await p.click('[data-testid=trade-deal]'); await p.waitForTimeout(400); }
   L.s2=await snap(); L.lastLog=await ev(p,()=>SHL.state.log[SHL.state.log.length-1].text); L.shotDone=await shot(p,'7d_trade_done');
   L.ok=L.s1.basket.includes('"n":1')&&L.s2.silver===L.s0.silver-L.s0.price&&L.s2.stock===L.s0.stock-1&&L.s2.bread===L.s0.bread+1;
   await p.context().close(); });
 R.end=new Date().toISOString(); await br.close(); fs.writeFileSync(OUT+'result.json',JSON.stringify(R,null,1)); console.log(JSON.stringify(R,null,1).slice(0,12000));
})();
