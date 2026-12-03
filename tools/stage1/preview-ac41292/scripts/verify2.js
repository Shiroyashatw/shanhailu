// 補跑：(2) 稅卡（同前一輪 0da2e00 的走法：teleport (73,86) → goTo([[74,86]])，另試 (74,85)/(74,87)）；(7) 成交後 DOM 籃顯示是否更新（等待、移開滑鼠、emit 後各記一次）
const fs=require('fs'); const { chromium } = require('playwright');
const B='https://raw.githack.com/Shiroyashatw/shanhailu/ac41292fe054bba541e4e395fd98b5124aa2c2d4/index.html';
const OUT=process.argv[2]+'/'; const R={pw:require('playwright/package.json').version, runs:{}}; let br,GATE;
async function open(name,q){ const ctx=await br.newContext({viewport:{width:1280,height:720},storageState:GATE}); const p=await ctx.newPage(); const L=R.runs[name]={url:B+q,console:[]};
  p.on('console',m=>{ if(['error','warning'].includes(m.type())) L.console.push(m.type()+': '+m.text()+(m.location()&&m.location().url?' @ '+m.location().url:'')); });
  p.on('pageerror',e=>L.console.push('pageerror: '+(e.stack||e))); p.on('requestfailed',r=>L.console.push('requestfailed: '+r.url()+' '+r.failure().errorText));
  p.on('response',r=>{ if(r.status()>=400) L.console.push('HTTP '+r.status()+' '+r.url()); });
  await p.goto(B+q,{waitUntil:'load'}); await p.waitForSelector('[data-testid=town]',{timeout:60000}); await p.waitForFunction(()=>window.SHL_LOCAL3D&&SHL_LOCAL3D.on(),null,{timeout:45000}); await p.waitForTimeout(2500); return p; }
const ev=(p,f,a)=>p.evaluate(f,a);
const until=async(p,f,ms)=>{const t0=Date.now(); while(Date.now()-t0<ms){ if(await p.evaluate(f)) return true; await p.waitForTimeout(200);} return false;};
const setT=(p,h)=>ev(p,(h)=>{const G=SHL,S=G.state; S.t=Math.floor(S.t/1440)*1440+Math.round(h*60); SHL_TIME._force({wx:'clear'}); S.loc='huiyao'; S.townTab=null; S.overlay=null; S.scene='town'; G._k.emit();},h);
const Q='?seed=7&fresh=1&origin=drifter&art=3e';
(async()=>{ br=await chromium.launch(); R.chromium=br.version(); R.start=new Date().toISOString();
 { const c=await br.newContext(); const p=await c.newPage(); await p.goto(B); await p.waitForTimeout(1500); if(await p.getByText('Open the page').count()) await Promise.all([p.waitForNavigation({waitUntil:'load'}),p.getByText('Open the page').click()]); const st=await c.storageState(); GATE={cookies:st.cookies.filter(k=>/githack/.test(k.domain)),origins:[]}; await c.close(); }
 for(const [nm,from,to] of [['2_toll_r86',[73,86],[74,86]],['2_toll_r85',[73,85],[74,85]],['2_toll_r87',[73,87],[74,87]]]){
  try{ const p=await open(nm,Q); const L=R.runs[nm]; await setT(p,10); await p.waitForTimeout(800);
   await ev(p,([c,r])=>{SHL_LOCAL3D._move.teleport(c,r); SHL._k.emit();},from); await p.waitForTimeout(800);
   L.before=await ev(p,()=>({scene:SHL.state.scene,loc:SHL.state.loc,cell:SHL_LOCAL3D._move.pcCell()})); await p.screenshot({path:OUT+nm+'_before.png'});
   L.goTo=await ev(p,(t)=>{const r=SHL_LOCAL3D._move.goTo([t]); return r===undefined?'undefined':JSON.stringify(r);},to);
   L.ok=await until(p,()=>SHL.state.scene==='map',10000); await p.waitForTimeout(1500);
   L.after=await ev(p,()=>({scene:SHL.state.scene,loc:SHL.state.loc,cell:window.SHL_LOCAL3D&&SHL_LOCAL3D._move?SHL_LOCAL3D._move.pcCell():null})); await p.screenshot({path:OUT+nm+'_after.png'}); await p.context().close(); }catch(e){ R.runs[nm].exc=String(e); }
 }
 try{ const nm='7_trade_dom'; const p=await open(nm,Q); const L=R.runs[nm]; await setT(p,10); await p.waitForTimeout(800);
  await ev(p,()=>{const G=SHL; G.state.townTab=null; G.state.overlay=null; G.setTab('hy_market');}); await p.waitForTimeout(600);
  if(await p.$('.tkp.inbld')){ await p.keyboard.press('Escape'); await p.waitForTimeout(300); }
  await p.click('[data-testid=bp-card-shop]'); await p.waitForTimeout(600);
  const snap=(tag)=>ev(p,(tag)=>{const G=SHL,R=G.shopRows(),bi=R.findIndex(r=>r.it.k==='bread'); const w=document.querySelector('[data-testid=trade-win]'); const t=w?w.innerText:''; const m=t.match(/購物籃\n(\d+) 樣/); const s=t.match(/銀兩\n(\d+) → (\d+)/);
    return {tag, silver:G.state.silver, stock:R[bi].stock, bread:G.countItem('bread'), basketInternal:window.SHL_TRADE._t.basket().buy.length, domBasketCount:m&&m[1], domSilverLine:s&&s[0].replace('\n',' '), domHasBreadRow:/買入\n乾餅/.test(t), pay:(document.querySelector('[data-testid=trade-pay]')||{}).innerText, last:(document.querySelector('[data-testid=trade-last]')||{}).innerText};},tag);
  const bi=await ev(p,()=>SHL.shopRows().findIndex(r=>r.it.k==='bread'));
  L.s0=await snap('open'); await p.click('[data-testid=trade-good-'+bi+']'); await p.waitForTimeout(400); L.s1=await snap('basket');
  await p.click('[data-testid=trade-deal]'); await p.waitForTimeout(400); L.s2=await snap('deal+400ms');
  await p.waitForTimeout(3000); L.s3=await snap('deal+3.4s'); await p.screenshot({path:OUT+'7e_trade_after_wait.png'});
  await p.mouse.move(640,700); await p.waitForTimeout(800); L.s4=await snap('mouse moved away'); await p.screenshot({path:OUT+'7f_trade_after_mousemove.png'});
  await ev(p,()=>SHL._k.emit()); await p.waitForTimeout(800); L.s5=await snap('after SHL._k.emit()'); await p.screenshot({path:OUT+'7g_trade_after_emit.png'});
  await p.context().close(); }catch(e){ R.runs['7_trade_dom'].exc=String(e.stack||e); }
 R.end=new Date().toISOString(); await br.close(); fs.writeFileSync(OUT+'result2.json',JSON.stringify(R,null,1));
 for(const [k,L] of Object.entries(R.runs)){ const o=Object.assign({},L); o.consoleN=o.console.length; delete o.console; console.log(k, JSON.stringify(o)); } })();
