'use strict';
/* V2-GC 的畫面：世間誌每個人多三格小圖示（熟識、人情、仇）、你坐的位子、近日的考績與推舉；考績／推舉的準備面板；首領事務面板（政策三選一的卡）；
 * 左上的「百夫長／窯首」牌與說明卡；說明頁「人情與位子」。規則在 ties.js、seatplay.js。 */
document.head.insertAdjacentHTML('beforeend', `<style>
.npc-seats { grid-template-columns: 1fr; }
.npc-seats div { display: flex; align-items: center; }
.npc-seats .tyi { margin-left: auto; display: flex; gap: 3px; flex: none; }
.tyi span { display: inline-flex; align-items: center; gap: 1px; font: 11px/1 var(--f-ui); color: var(--muted); min-width: 26px; }
.tyi img { width: 16px; height: 16px; image-rendering: pixelated; }
.tyi .hot { color: #ffb3a8; } .tyi .warm { color: #f2c94d; }
.npc-seats div.me { border-color: var(--accent); color: var(--accent); }
.tycards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 4px 0 12px; }
.tycard { display: grid; justify-items: center; gap: 4px; padding: 10px 6px 8px; background: #111c22; border: 2px solid #070b0e; box-shadow: inset 0 0 0 1px var(--line); color: var(--paper); font: 700 14px/1.3 var(--f-story); }
.tycard img { width: 32px; height: 32px; image-rendering: pixelated; }
.tycard small { font: 12px/1.4 var(--f-ui); color: var(--muted); text-align: center; }
.tycard.on { box-shadow: inset 0 0 0 2px var(--accent); background: #2a2440; }
.tycard:hover:not(:disabled) { box-shadow: inset 0 0 0 1px var(--accent); } .tycard:disabled { opacity: .5; }
.tystat { display: flex; gap: 14px; align-items: center; flex-wrap: wrap; margin-bottom: 10px; font: 13px/1.4 var(--f-ui); }
.tystat .bar { width: 120px; }
.tycand { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 10px; }
.tycand > div { display: grid; justify-items: center; gap: 3px; padding: 8px 4px; background: #111c22; box-shadow: inset 0 0 0 1px var(--line); font: 13px/1.3 var(--f-ui); }
.tycand > div.me { box-shadow: inset 0 0 0 2px var(--accent); }
.tycand img.pt { width: 64px; height: 64px; image-rendering: pixelated; }
.tycand .k { color: var(--muted); font-size: 11.5px; }
.tycand .opt { min-height: 26px; font-size: 12.5px; padding: 2px 6px; width: 100%; white-space: nowrap; }
</style>`);

/* ---------- 世間誌：三格小圖示、你坐的位子、近日的換人事件 ---------- */
function tyIconsHTML(id) {
  const f = tyFam(id), q = tyQ(id), c = tyC(id), cl = (v, a, b) => (v >= a ? ' class="warm"' : v <= b ? ' class="hot"' : '');
  return `<span class="tyi"><span data-tip="tief:${id}"${cl(f, 15, -1)}><img src="${tyIcon('f', f > 0)}" alt="">${f}</span>`
    + `<span data-tip="tieq:${id}"${cl(q, 1, -1)}><img src="${tyIcon('q', q !== 0)}" alt="">${q}</span>`
    + `<span data-tip="tiec:${id}"${c ? ' class="hot"' : ''}><img src="${tyIcon('c', c > 0)}" alt="">${c}</span></span>`;
}
{ const CT0 = chronTabHTML; chronTabHTML = function () {
  const t = document.createElement('template'); t.innerHTML = CT0();
  for (const town of ['huiyao', 'duyin', ...yhoSeen()]) {
    const box = t.content.querySelector(`[data-testid="npc-seats${town === 'huiyao' ? '' : '-' + town}"]`); if (!box) continue;
    const ids = SEAT_DEFS.filter(d => !SEAT[d.id].kid && SEAT[d.id].town === town).map(d => d.id);
    [...box.children].forEach((div, i) => {
      const id = ids[i]; if (!id) return; div.dataset.seat = id;
      if (spLead() === id) { div.className = 'me'; div.innerHTML = `<b>${esc(NPC_BASE[id].role)}</b>${esc(P.name)}（你）`; return; }
      if (tyHeld(id) && !SEAT[id].kid) div.insertAdjacentHTML('beforeend', tyIconsHTML(id));
    });
  }
  const evs = []; for (let d = day(); d <= day() + 30; d++) evs.push(...spEventsOn(d));
  const rows = evs.map(E => `<div class="npc-row"><small>第 ${E.d} 天</small>${esc(spName(E))}：${E.seats.map(s => esc(NPC_BASE[s].role)).join('、')}${E.d - day() <= SPL.WINDOW ? '（準備期）' : ''}</div>`).join('');
  return (rows ? `<div class="npc-h">近日的考績、推舉</div><div data-testid="sp-events">${rows}</div>` : '') + t.innerHTML;
}; }
TIPS.tief = (id) => { if (!DEF[id]) return null; const f = tyFam(id); return { t: `${tyName(id)}・熟識 ${f}`, what: `${TY_STR.tier[tyTier(id)]}。見面、在他店裡買賣、交他的委託、送小禮都會熟一點；偷、搶被他看見會掉。`, now: f >= TY_REL.TIERS.old ? '他的店九五折、能賒帳（10 兩）；肯借宿的不收錢。' : f >= TY_REL.TIERS.known ? '他的店九七折；能請他引薦、作保、借宿（要花人情）。' : '熟人（15）以上才有好處。' }; };
TIPS.tieq = (id) => { if (!DEF[id]) return null; const q = tyQ(id); return { t: `${tyName(id)}・人情 ${q}`, what: q > 0 ? `他欠你 ${q} 份人情。` : q < 0 ? `你欠他 ${-q} 份人情。` : '你們互不相欠。', now: '大禮、交他的委託、舉薦他當上職位都會讓他欠你；引薦、作保、借宿、替人說話要花。', fix: tyC(id) ? '他對你有仇：正的人情他不認。' : '' }; };
TIPS.tiec = (id) => { if (!DEF[id]) return null; const c = tyC(id), t = tyChouTier(c); return { t: `${tyName(id)}・仇 ${c}`, what: t ? `${TY_STR.chou[t]}。` : '沒有仇。', now: t === 'blood' ? '他的店 ×1.25；不賣傳聞；你被通緝時找上他，一半會叫差役；你出鎮時可能派人攔路。' : t === 'feud' ? '他的店 ×1.2；不賣傳聞；你被通緝時找上他，三成會叫差役。' : t ? '他的店 ×1.1；不賣傳聞。' : '', left: c && c < 6 ? '每 40 日淡一點。' : c ? '血仇不會淡。' : '' }; };

/* ---------- 考績、推舉的準備面板 ---------- */
const spHostOf = (E) => (E.elect ? ['np_miner', 'np_yabo'] : [spVenue(E).host]);
function spExamPanel(E, e) {
  openPanel({ live: 1, e,
    render() {
      const seat = E.seats[0], iv = spIv(E), cs = spCands(E, seat), role = NPC_BASE[seat].role;
      const card = (c) => {
        const ent = c.id && tyEnt(c.id), img = c.k === 'me' ? faceURL(plook()) : ent ? portraitURL(ent, 'calm') : null, key = c.k === 'me' ? 'me' : c.id, add = spIvOf(iv, key);
        const btns = [];
        {
          btns.push(optHTML({ act: 'speak', arg: key, label: '請人說話', extra: spSpeakers(E, seat).length && (iv.sp[key] || 0) < SPL.SCORE.speakMax ? `花 1 份人情・+${TY_REL.SPEAK}` : '沒有人欠你人情', dis: !c.id && c.k !== 'me' || !spSpeakers(E, seat).length || (iv.sp[key] || 0) >= SPL.SCORE.speakMax }));
          if (E.gift) btns.push(optHTML({ act: 'gift', arg: key, label: '送禮', extra: `${SPL.SCORE.giftPer} 兩 +1・最多 +${SPL.SCORE.giftMax}`, dis: !c.id && c.k !== 'me' || P.gold < SPL.SCORE.giftPer }));
          if (E.elect) btns.push(optHTML({ act: 'canvass', arg: key, label: '拉票（2 小時）', extra: iv.cvd === day() ? '今天跑過了' : `成功率 ${Math.round(spCanvassP() * 100)}%・+2`, dis: iv.cvd === day() || !c.id && c.k !== 'me' }));
        }
        return `<div class="${c.k === 'me' ? 'me' : ''}" data-testid="sp-cand">${img ? `<img class="pt" src="${img}" alt="">` : '<div style="height:64px"></div>'}<b>${esc(c.n)}</b><span class="k">${{ inc: '現任', chal: '挑戰者', rec: '你舉薦的', me: '你' }[c.k]}${add ? `・你替他加了 ${add} 分` : ''}</span>${btns.join('')}</div>`;
      };
      const recs = iv.rec ? [] : tyRecCands(SEAT[seat].town).filter(w => !cs.some(c => c.id === w));
      const need = SP_OF[seat] ? spNeed(seat) : null;
      const top = [];
      if (recs.length) for (const w of recs.slice(0, 3)) top.push(optHTML({ act: 'rec', arg: w, label: spFx(SPS.exam.join, { who: tyName(w), seat: role }), extra: `挑戰者 +${SPL.SCORE.rec}` }));
      if (need && !iv.self && spLead() !== seat) top.push(optHTML({ act: 'self', label: spFx(SPS.exam.me, { seat: role }), extra: need.length ? need.join('；') : SPS.exam.meSub, dis: need.length > 0 }));
      return { title: `${esc(spName(E))}<small>${esc(role)}・第 ${E.d} 天 12:00 揭曉</small>`, cls: 'wide',
        body: `<p class="note">${E.elect ? '推舉那天，窯工會站到自己支持的人身後，一個人頭一票。' : '考績那天，上頭當眾宣布誰留任、誰接任。'}準備期裡能替人說話、${E.gift ? '送禮、' : ''}${E.elect ? '拉票、' : ''}舉薦一位熟人參選${need ? '，或自己報名' : ''}。</p>`
          + `<div class="tycand">${cs.map(card).join('')}</div><div class="opts">${top.join('')}</div>` };
    },
    on: { speak(k) { spSpeak(E, k); }, gift(k) { spGift(E, k); }, canvass(k) { spCanvass(E, k); }, rec(w) { spJoin(E, w); }, self() { spJoin(E, 'me'); } } });
}
HB.sp_exam = ['ui_rep', '參選'];
WK_TALK.push((e) => { const E = spOpenEvents().find(E => spHostOf(E).includes(e.def)); return E ? [{ act: 'sp_exam', label: spName(E), extra: `第 ${E.d} 天揭曉・準備期` }] : []; });
WK_ON.sp_exam = function (e) { const E = spOpenEvents().find(E => spHostOf(E).includes(e.def)); if (E) spExamPanel(E, e); };

/* ---------- 首領事務：政策三選一、公費、事務 ---------- */
const SP_POL_IC = { yan: 'w_blade', kuan: 'bread', drill: 'a_attack', low: 'ore_fe', mid: 'ui_coin', high: 'ore_cu', aid: 'dogtag', buy: 'leather', skim: 'bag', d_low: 'bread', d_mid: 'ui_coin', d_high: 'bag' };
function spPolNote(k, v) {
  if (k === 'pol') return { yan: '渡陰關治安 +1、市面 −1', kuan: '渡陰關市面 +1、治安 −1', drill: '渡陰關榜上的委託銀兩 +10%' }[v];
  if (k === 'ore') return `鐵鋪礦料收價 ×${SPL.ORE[v]}・支持度每十日 ${SPL.ORE_SUP[v] > 0 ? '+' : ''}${SPL.ORE_SUP[v]}`;
  if (k === 'dues') return `每十日收 ${SPL.DUES[v]} 兩・支持度 ${SPL.DUES_SUP[v] > 0 ? '+' : ''}${SPL.DUES_SUP[v]}`;
  return { aid: `${SPL.FUND.seat_dy_recruit} 兩撥進渡陰關的軍費`, buy: '十日內渡陰關委託銀兩 +10%', skim: `${SPL.FUND.seat_dy_recruit} 兩進你的口袋・每次 15% 被查` }[v];
}
function spCards(k, vals, name) {
  const X = spS(), ok = k === 'fund' || spPolOk(k);
  return `<div class="npc-h">${name}${k !== 'fund' && !ok ? '（這一季改過了）' : ''}</div><div class="tycards" data-testid="sp-cards-${k}">` + vals.map(v => `<button class="tycard${X[k] === v ? ' on' : ''}" type="button" data-act="pol" data-arg="${k}:${v}" data-tip="sppol:${k}.${v}"${!ok && X[k] !== v ? ' disabled' : ''}><img src="${icoURL(SP_POL_IC[k === 'dues' ? 'd_' + v : v])}" alt=""><span>${spPolName(k, v)}</span><small>${spPolNote(k, v)}</small></button>`).join('') + '</div>';
}
TIPS.sppol = (a) => { const [k, v] = String(a).split('.'); return { t: spPolName(k, v), what: spPolNote(k, v), now: k === 'fund' ? '每十日結算一次，照當時選的。' : '一季只能改一次，沒改就沿用。' }; };
const SP_TASK_ACT = { pay: ['pay', 'speak'], desert: ['escort', 'release'], line: [], cave: ['dig', 'hire'], tax: ['side'], wage: ['wagePay', 'cut'] };
function spPanel() {
  const X = spS(); if (!X.seat) return;
  openPanel({ live: 1,
    render() {
      const seat = X.seat; if (!seat) return { title: '首領事務', body: '<p class="note">你已經不在位子上了。</p>' };
      const vis = SP3.visit[SP_OF[seat]], sup = X.sup;
      const stat = `<div class="tystat"><span data-tip="seatp">${spFx(SP3.sup, { sup: Math.round(sup) })}</span>${bar(sup / 100, sup < SPL.SUP.floor + 10 ? 'var(--danger)' : 'var(--good)')}<span>${spFx(SP3.since, { d: X.since })}</span><span>${spFx(SP3.nextVisit, { visit: vis, d: X.visit + SPL.EVERY })}</span><span>下次結算：第 ${X.next} 日</span>${X.acting ? `<span class="bad">${SP3.acting}</span>` : ''}</div>`;
      let body = stat;
      if (seat === 'np_han') body += spCards('pol', SPL.POL.seat_dy_recruit, SP3.polHead.replace('（一季改一次）', '')) + spCards('fund', ['aid', 'buy', 'skim'], SP3.fundHead);
      else body += spCards('ore', ['low', 'mid', 'high'], SP3.oreHead.replace('（一季改一次）', '')) + spCards('dues', ['low', 'mid', 'high'], SP3.duesHead.replace('（一季改一次）', ''));
      const t = X.task;
      if (t) {
        const acts = SP_TASK_ACT[t.k].map(a => a === 'side' ? optHTML({ act: 'task', arg: 'side', label: '站窯幫這邊', extra: '支持度 +5' }) : optHTML({ act: 'task', arg: a, label: SP3.tAct[a], dis: a === 'speak' && !tyCanSpend('np_huo', 1) }));
        body += `<div class="npc-h">${spFx(SP3.taskHead, { name: SP3.task[t.k], d: t.due })}</div>` + (t.done ? `<p class="note">${SP3.taskDone}</p>` : `<div class="opts">${acts.join('')}</div>${t.k === 'line' ? `<p class="note">${SP3.lineNote}</p>` : ''}`);
      }
      body += `<div class="opts">${optHTML({ act: 'quit', label: '卸任', extra: '三十日內不能再參選', cls: 'danger' })}</div>`;
      return { title: spFx(SP3.view, { seat: spTitle(seat) }), cls: 'wide', body };
    },
    on: {
      pol(a) { const [k, v] = a.split(':'); if (k === 'fund') { X.fund = v; log(`公費：${SP3.fund[v]}。`, v === 'skim' ? 'crime' : 'good'); } else spSetPol(k, v); },
      task(a) { if (a === 'speak') { tySpend('np_huo', 1, 'speak'); X.task.done = 1; log(SP3.tOk, 'good'); } else if (a === 'side') { X.task.done = 1; spSup(SPL.SUP.taxSide); log(SP3.tOk, 'good'); } else spTaskDo(a); },
      quit() { closePanel(); spLose('lead_quit'); }
    } });
}

/* ---------- 左上的牌子、說明卡 ---------- */
{ const st0 = stirTags; stirTags = function () { const t = st0(), X = S.seatp; if (!X || !X.seat) return t; return t + `<span class="tag"${tipAt('seatp')} style="color:#f2b441">${spTitle(X.seat)}・支持度 ${Math.round(X.sup)}${X.acting ? '・代理中' : ''}</span>`; }; }
TIPS.seatp = () => {
  const X = S.seatp; if (!X || !X.seat) return null; const seat = X.seat, vis = SP3.visit[SP_OF[seat]];
  return { t: `${spTitle(seat)}・支持度 ${Math.round(X.sup)}`, what: seat === 'np_han' ? '破曉營的百夫長：每十日俸 60 兩、公費 40 兩照你選的用；06:00–08:00 站上點將台點兵。' : '窯幫的窯首：定礦價與規費；窯場那張窯首椅是你的，坐上去議事。',
    now: `下次${vis}：第 ${X.visit + SPL.EVERY} 日前。${X.task && !X.task.done ? `本季事務「${SP3.task[X.task.k]}」第 ${X.task.due} 日前。` : ''}`,
    fix: `支持度低於 ${SPL.SUP.floor}、二十日不到任（代理）四十日不到、兇名或通緝第 2 檔、退出${seat === 'np_han' ? '軍團' : '窯幫'}，位子就沒了。` };
};

/* ---------- 說明頁 ---------- */
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(), R = TY_REL, G = TY_LEAD.GIFT;
  p.push(['人情與位子', kv([['熟識・人情・仇', '每個有職位的人各記三個數（角色面板「人事」每個人後面三格小圖示）。見面、買賣、交委託、送小禮變熟；大禮、交委託讓他欠你人情；偷搶被看見、告發、退禮結仇。說話的口氣、頭上的小記號看得出他對你的態度'],
    ['好處', `熟人九七折、老交情九五折還能賒帳（${R.CREDIT.n} 兩、${R.CREDIT.days} 日內還）；客棧、酒肆、廟、關樓的人肯借宿；藥師、鐵匠、老礦工肯引薦（入門的東西減半）；里正、書吏、守關老卒、百夫長肯作保（盤查說服 +25%）`],
    ['仇', '嫌隙 ×1.1、結怨 ×1.2、血仇 ×1.25，不賣傳聞；結怨以上你被通緝時會叫差役；血仇的人會派人在鎮外攔你'],
    ['送禮', `撞人點「人情…」。小禮 ${G.small} 兩熟識 +${G.smallFam}；大禮 20／40／80 兩人情 +1，收不收看性子，廉的人會退禮，還可能報官`],
    ['告發', '只有貪的人有把柄：夜裡翻他櫃台的帳、傍晚跟蹤他收錢、問跟他同處當差的人。拿到把柄，到他的上級（鎮衙里正、營裡百夫長、關市大掌櫃、關樓老卒）遞狀子；告成了差役上門押人，告不成可能被反咬'],
    ['殺', '夜裡（22:00–05:00）撞他打烊的店門，選「夜裡上門」：在不在看運氣（客棧、廟、關樓一定在；有副手的六成；其他三成），在就摸到他床邊。後果照王法與目擊'],
    ['舉薦', '外派的位子出缺時，到上級那裡推一個你熟（熟人以上）的居民：五成由他接，花上級的人情每份 +15%'],
    ['空缺', '店主出缺、沒人代理時店門掛「暫停營業」；副手代理時照常買賣，但不簽新委託、不派新差事；新任的頭三日沒有熟客折扣'],
    ['考績與推舉', '考績：春 25 天星、夏 27 破曉、秋 25 灰窯鎮衙、冬 20 渡陰關樓；窯首推舉：偶數年秋 25，在窯神廟東邊的空地，窯工站到支持的人身後。前七日是準備期，撞上級（推舉找老礦工或廟祝）替人說話、送禮、拉票、舉薦熟人參選'],
    ['當首領', '百夫長要破曉什長滿 30 日、聲望 60、守住獸潮全三波 2 次或端過流寇營、渡陰面熟以上；窯首要窯頭滿 30 日、窯幫聲望 60、探到新礦脈 3 次、灰窯面熟以上。報名後分數過半（50）才當得上'],
    ['在位', '支持度 60 起。每季定一道政策（三選一），每十日結算俸、公費或規費；十日內要回去點兵（點將台，06–08 時）或議事（窯首椅）。支持度低於 30、二十日不到任交人代理、四十日不到、私吞被查兩次、兇名或通緝，就被拉下來']])]);
  return p;
}; }
