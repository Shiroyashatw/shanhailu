const { chromium } = require('playwright'); const fs=require('fs');
const B='https://raw.githack.com/Shiroyashatw/shanhailu/0da2e00ecd6a24ff74b175a8502b37376bdf3c9d/index.html';
(async()=>{ const br=await chromium.launch(); let c=await br.newContext(); let p=await c.newPage(); await p.goto(B); await p.waitForTimeout(1500);
 await Promise.all([p.waitForNavigation({waitUntil:'load'}), p.getByText('Open the page').click()]); const st=await c.storageState(); await c.close();
 c=await br.newContext({viewport:{width:1280,height:720},storageState:{cookies:st.cookies,origins:[]}}); p=await c.newPage(); const log=[];
 p.on('console',m=>{ if(m.type()==='error') log.push('error: '+m.text().split('\n')[0]); }); p.on('pageerror',e=>log.push('pageerror: '+e));
 await p.goto(B+'?art=3e'); await p.waitForTimeout(8000);
 const btns=await p.evaluate(()=>[...document.querySelectorAll('[data-a], button')].map(e=>(e.getAttribute('data-testid')||'')+'|'+(e.getAttribute('data-a')||'')+'|'+e.innerText.replace(/\s+/g,' ').slice(0,30)));
 await p.screenshot({path:'out2/A3_title_origin_art3e.png'});
 await p.click('[data-testid=origin-drifter]'); await p.waitForTimeout(3000);
 let s1=await p.evaluate(()=>({scene:SHL.state.scene, town:!!document.querySelector('[data-testid=town]'), txt:document.querySelector('#col-mid')?document.querySelector('#col-mid').innerText.slice(0,300):''}));
 console.log('after origin click',JSON.stringify(s1));
 if(!s1.town){ console.log(JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('[data-a],button')].map(e=>(e.getAttribute('data-testid')||'')+'|'+(e.getAttribute('data-a')||'')+'|'+e.innerText.replace(/\s+/g,' ').slice(0,20)).filter(x=>!/slot|unequip|overlay|profTab/.test(x))))); }
 await p.click('[data-testid=btn-name-random]'); await p.waitForTimeout(500); await p.click('[data-testid=btn-name-confirm]'); await p.waitForTimeout(3000); console.log('after name',await p.evaluate(()=>SHL.state.scene)); const ok=await p.waitForSelector('[data-testid=town]',{timeout:30000}).then(()=>true,()=>false); await p.waitForFunction(()=>window.SHL_LOCAL3D&&SHL_LOCAL3D.on(),null,{timeout:45000}).catch(()=>{}); await p.waitForTimeout(3000);
 const s2=await p.evaluate(()=>({scene:SHL.state.scene, loc:SHL.state.loc, local3d:!!(window.SHL_LOCAL3D&&SHL_LOCAL3D.on()), url:location.href}));
 console.log('town',ok,JSON.stringify(s2)); await p.screenshot({path:'out2/A4_title_to_town_art3e.png'});
 fs.writeFileSync('out2/A_title_flow_art3e.json',JSON.stringify({afterOrigin:s1,town:ok,state:s2,console:log},null,1)); console.log(log.join('\n')); await br.close(); })();
