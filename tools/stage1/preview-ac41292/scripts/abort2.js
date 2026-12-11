// 檢查 net::ERR_ABORTED 的請求是否另有 200 回應（js 與 json）；鐵鋪流程（同 verify.js 3）
const fs=require('fs'); const { chromium } = require('playwright');
const B='https://raw.githack.com/Shiroyashatw/shanhailu/ac41292fe054bba541e4e395fd98b5124aa2c2d4/index.html'; const Q='?seed=7&fresh=1&origin=drifter&art=3e';
(async()=>{ const br=await chromium.launch(); let c=await br.newContext(); let p=await c.newPage(); await p.goto(B); await p.waitForTimeout(1500); if(await p.getByText('Open the page').count()) await Promise.all([p.waitForNavigation({waitUntil:'load'}),p.getByText('Open the page').click()]); const st=await c.storageState(); await c.close();
 const out={runs:[]};
 for(let run=0;run<2;run++){ c=await br.newContext({viewport:{width:1280,height:720},storageState:{cookies:st.cookies.filter(k=>/githack/.test(k.domain)),origins:[]}}); p=await c.newPage(); const ab=[],ok={},ct={};
 p.on('requestfailed',r=>ab.push(r.url())); p.on('response',r=>{ const u=r.url(); ok[u]=(ok[u]||[]).concat(r.status()); const t=(r.headers()['content-type']||'').split(';')[0]; const ext=(u.split('?')[0].match(/\.(\w+)$/)||[,'?'])[1]; ct[ext+' '+r.status()+' '+t]=(ct[ext+' '+r.status()+' '+t]||0)+1; });
 await p.goto(B+Q,{waitUntil:'load'}); await p.waitForSelector('[data-testid=town]',{timeout:60000}); await p.waitForFunction(()=>window.SHL_LOCAL3D&&SHL_LOCAL3D.on(),null,{timeout:45000}); await p.waitForTimeout(2500);
 await p.evaluate(()=>{const G=SHL,S=G.state; S.t=Math.floor(S.t/1440)*1440+600; SHL_TIME._force({wx:'clear'}); S.townTab=null; S.overlay=null; G._k.emit(); SHL_LOCAL3D._move.teleport(69,52); G._k.emit();}); await p.waitForTimeout(1500);
 const at=await p.evaluate(()=>{const d=document.querySelector('[data-testid=bld-hy_smith]').getBoundingClientRect(); return [d.left+d.width/2,d.bottom-2];}); await p.mouse.click(at[0],at[1]); await p.waitForTimeout(6000);
 const r={aborted:ab.length, abortedJson:ab.filter(u=>/\.json/.test(u)), abortedWithout200:ab.filter(u=>!(ok[u]||[]).includes(200)), contentTypes:ct}; out.runs.push(r); await c.close(); }
 await br.close(); fs.writeFileSync('out/abort_check.json',JSON.stringify(out,null,1)); console.log(JSON.stringify(out,null,1)); })();
