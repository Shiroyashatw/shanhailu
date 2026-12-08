'use strict';
/* V2-EA 從軍的畫面：營裡人頭上的按鈕、從軍面板（軍籍、入伍、升階、請假、退伍）、軍令牌面板、狀態牌上的軍階小牌、說明頁。規則在 mil.js。 */
Object.assign(HB, { mil: ['w_spear', '從軍'], mpay: ['ui_coin', '領餉'], pozhen: ['s_pozhen', '破陣'], mheal: ['pot_hp', '治傷'], mclean: ['incense', '拔毒'],
  mbunk: ['bedroll', '通鋪'], meal: ['soup_qh', '打飯'], morder: ['ui_quest', '軍令'], l_go: ['w_blade', '繼續守'], l_out: ['a_retreat', '請退'] });

/* ---------- 人頭上的按鈕 ---------- */
{ const to0 = talkOpts;
  talkOpts = function (e, sub, atk) {
    if (e.def === 'px_cart') return [];
    const o = to0(e, sub, atk); if (sub || e.k !== 'npc' || e.st === 's') return o;
    const d = DEF[e.def], X = milS(), add = [], i = o.findIndex(x => x.act === 'gift' || x.act === 'crime');
    if (e.def === 'np_han' || d.bai) add.push({ act: 'mil', label: '從軍', extra: X.rank < 0 ? '報名、入伍' : MIL.RANKS[X.rank] + (dawnIn() ? '・在役' : '') });
    if (d.bai) add.push({ act: 'mbunk', label: '營房歇宿', extra: `睡到 06:00・${bunkCost() ? bunkCost() + ' 兩' : '免費'}` });
    if (d.drillMaster) add.push({ act: 'pozhen', label: '學〈破陣〉', extra: hasSkill('pozhen') ? '已經學會' : `${MIL.POZHEN.cost} 兩・破曉聲望 ${MIL.POZHEN.rep}・4 小時`, dis: hasSkill('pozhen') });
    if (d.quarter && X.owed) add.push({ act: 'mpay', label: '領餉', extra: X.owed + ' 兩' });
    if (d.medic) add.push({ act: 'mheal', label: '治傷', extra: `${MIL.HEAL} 兩・1 小時・生命回滿` }, { act: 'mclean', label: '清侵蝕', extra: `${MIL.CLEANSE} 兩・2 小時・侵蝕歸零`, dis: !(P.corrupt > 0) }, { act: 'mbunk', label: '睡通鋪', extra: `睡到 06:00・${bunkCost() ? bunkCost() + ' 兩' : '免費'}` });
    if (d.cook) add.push({ act: 'meal', label: '排隊打飯', extra: !dawnIn() ? '在役的兵才有' : mealOpen() ? `半小時・飽食 +${MIL.MEAL.food + (milRank() >= 3 ? MIL.MEAL.meat : 0)}` : '08:00、18:00 開飯', dis: !dawnIn() || !mealOpen() });
    if (d.runner) add.push({ act: 'morder', label: '軍令', extra: X.ord ? MIL_OPS[X.ord.op][0] : '看軍令牌' });
    o.splice(i < 0 ? o.length : i, 0, ...add); return o;
  };
}
const MIL_ON = {
  mil(e) { milPanel(e); }, mbunk(e) { milBunk(DEF[e.def].medic ? MIL_MEDIC.mats[0] : CAMP_BUNK); }, pozhen() { milPozhen(); },
  mpay() { milPay(); this.line = '「點清楚，出了帳不認。」'; }, mheal() { milHeal(); }, mclean() { milCleanse(); }, meal() { milMeal(); }, morder() { milBoard(); }
};
{ const ip0 = interactPanel;
  interactPanel = function (e, line) {
    if (e.def === 'px_cart') { say(e, '（騾子甩了甩尾巴。）'); return; }
    if (e.def === 'px_lmed' && S.mil && S.mil.line && S.mil.line.st === 'mid') return lineHead(e);
    ip0(e, line);
    if (HEAD && HEAD.e === e && HEAD.on) for (const k in MIL_ON) HEAD.on[k] = function () { MIL_ON[k].call(this, e); };
  };
}

/* ---------- 從軍面板（韓百夫長、營裡的百夫長） ---------- */
function milPanel(e) {
  const camp = !!DEF[e.def].bai;
  openPanel({ live: 1,
    render() {
      const X = milS(), r = X.rank, d = mDay(), nd = nextDuty(), st = [], mine = dawnIn();
      st.push(['軍階', r < 0 ? '還沒報名' : MIL.RANKS[r] + (X.ban ? '（逃兵）' : mine ? '・在役' : r >= 1 ? '・退伍' : '')]);
      if (milF() === 'wl') st.push(['白虎軍', `你是白虎軍的${milRankName()}：正式兵只能在一邊`]);
      if (mine) {
        st.push(['這一期', X.due ? '服滿了：辦退伍或續役' : `第 ${d - X.termStart + 1}／${MIL.TERM} 日・第 ${X.terms + 1} 期`]);
        st.push(['當值', onLeave() ? `請假中，到第 ${X.leave.to} 日` : nd ? `第 ${nd} 日${nd === d ? (X.roll[d] && X.turned[d] ? '（今天，辦完了）' : '（今天：06:00–08:00 點卯、交一件軍令）') : ''}` : '—']);
        if (X.missed) st.push(['沒當值', `連續 ${X.missed} 次（${MIL.DUTY_MISS} 次算擅離）`]);
        if (X.awol !== null) st.push(['擅離', `第 ${X.awol + MIL.AWOL_DAYS - 1} 日前回營，罰餉一旬、禁閉一日；過了就是逃兵`]);
        st.push(['軍餉', `每 ${MIL.PAY_EVERY} 日 ${MIL.PAY[r]} 兩・下次第 ${X.payNext} 日${X.fine ? `（罰餉 ${X.fine} 旬）` : ''}${X.owed ? `・帳上 ${X.owed} 兩` : ''}`]);
        st.push(['請假', `${X.leave.used}／${MIL.LEAVE.n[r]}（一次 ${MIL.LEAVE.days} 日）`]);
        st.push(['軍需帳', `買東西 ${Math.round(MIL.DISC[r] * 100) / 10} 折`]);
      }
      st.push(['功績', `軍令 ${X.orders} 件・守線上評 ${X.top} 次・守滿三波 ${X.tide3} 次・服滿 ${X.terms} 期`]);
      const acts = [];
      if (r < 0) acts.push(optHTML({ act: 'join', label: '報名當協勇', extra: X.ban ? '不收逃兵' : '不簽約、不當值、不領餉；可以接軍令', dis: !!X.ban }));
      if (r >= 0 && !mine) { const w = gateWhy(1); acts.push(optHTML({ act: 'enlist', label: r >= 1 ? `再入伍（${MIL.RANKS[r]}）` : '入伍：兵卒', extra: w || `一期 ${MIL.TERM} 日・發${gearFor(Math.max(1, r)).map(id => ITEMS[id].n).join('、')}`, dis: !!w })); }
      if (mine && r < 3) { const w = gateWhy(r + 1); acts.push(optHTML({ act: 'promote', label: `升${MIL.RANKS[r + 1]}`, extra: w || `軍餉 ${MIL.PAY[r + 1]} 兩${r + 1 === 3 ? '・另發鐵盔' : ''}`, dis: !!w })); }
      if (camp && mine) {
        if (X.due) { acts.push(optHTML({ act: 'renew', label: '續役', extra: `再簽一期 ${MIL.TERM} 日` }), optHTML({ act: 'discharge', label: '退伍', extra: `退伍銀 ${MIL.DISCHARGE[r] * X.tn} 兩・繳回制式裝備` })); }
        else if (onLeave()) acts.push(optHTML({ act: 'unleave', label: '銷假' }));
        else { const w = milLeaveWhy(); acts.push(optHTML({ act: 'leave', label: '請假', extra: w || `${MIL.LEAVE.days} 日・不當值`, dis: !!w })); }
        if (r >= 2) { const f = MIL.SWAP.find(id => X.gear[id]); if (f) acts.push(optHTML({ act: 'swap', label: '換兵器', extra: `${ITEMS[f].n} → ${ITEMS[MIL.SWAP[(MIL.SWAP.indexOf(f) + 1) % 3]].n}` })); }
      }
      const head = `<p class="note">${camp ? `${esc(DEF[e.def].n)}站在點將台上，手裡一本名冊。` : `${esc(DEF[e.def].n)}把名冊攤在公案上。破曉營在官道北邊的台地上，石橋往東、驛站往北。`}</p>`;
      return { title: `破曉軍團<small>${esc(DEF[e.def].n)}・${esc(DEF[e.def].role)}</small>`, cls: 'wide',
        body: `${head}<div class="stats qst">${st.map(([a, b]) => `<div><span>${a}</span><b>${esc(String(b))}</b></div>`).join('')}</div>${acts.length ? `<div class="acts">${acts.join('')}</div>` : ''}` };
    },
    on: { join() { milJoin(); }, enlist() { milEnlist(); }, promote() { milPromote(); }, renew() { milRenew(); }, discharge() { milDischarge(); }, leave() { milLeave(); }, unleave() { milUnleave(); }, swap() { milSwap(); } } });
}

/* ---------- 軍令牌 ---------- */
function milBoard() {
  openPanel({ live: 1,
    render() {
      const X = milS(), o = X.ord, d = mDay(), rows = [];
      let top = '';
      if (X.circ) top += `<p class="note bad">名冊上，你的名字被人用朱筆圈了起來：上回當值沒到。</p>`;
      if (milIn() && isDuty(d)) top += `<p class="note warn">今天當值：${X.roll[d] ? '點過卯了' : '06:00–08:00 到校場站上空位點卯'}；${X.turned[d] ? '軍令交了' : '還要交一件軍令'}。</p>`;
      if (o) {
        const ready = ordReady(o);
        rows.push(`<div class="dt-h"><b>手上的軍令：${MIL_OPS[o.op][0]}</b><small>破曉聲望 +${MIL.OP_REP[o.op]}</small></div><p class="note">${MIL_OPS[o.op][1]}</p><p class="note">${esc(ordNote(o))}</p>`);
        rows.push(`<div class="acts">${optHTML({ act: 'hand', label: '交差', extra: ready ? '辦完了' : '還沒辦完', dis: !ready })}${optHTML({ act: 'drop', label: '繳回軍令', cls: 'danger', extra: '不算數' })}</div>`);
      } else {
        rows.push('<p class="note">一次領一件，辦完回這裡交差。在役的兵當值那天要交一件。</p><div class="acts">' + Object.keys(MIL_OPS).map(op => { const w = ordWhy(op); return optHTML({ act: 'take', arg: op, label: MIL_OPS[op][0], extra: w || `破曉聲望 +${MIL.OP_REP[op]}・${MIL_OPS[op][1].split('。')[0]}`, dis: !!w }); }).join('') + '</div>');
      }
      return { title: '軍令牌<small>破曉營・轅門內</small>', cls: 'wide', body: top + rows.join('') };
    },
    on: { take(op) { ordTake(op); }, hand() { ordHandIn(); }, drop() { ordDrop(); } } });
}

/* ---------- 狀態牌上的小牌、說明：兩支軍各一塊（破曉赭金、白虎銀白），在役那一軍帶「當值、擅離、守線」 ---------- */
{ const st0 = stirTags; stirTags = function () {
  const X = S.mil; let t = st0(); if (!X || (X.rank < 0 && !X.ban && !(X.wr >= 0) && !X.wban)) return t;
  const L = X.line, f = milF(), duty = milIn() && isDuty(mDay()) && !(X.roll[mDay()] && X.turned[mDay()]);
  const sfx = (a) => a !== f ? '' : X.awol !== null ? '・擅離' : L && (L.st === 'call' || L.st === 'on' || L.st === 'mid') ? '・守線' : duty ? '・當值' : '';
  if (X.ban) t += `<span class="tag wanted"${tipAt('mil')}>破曉逃兵</span>`;
  else if (X.rank >= 0) t += `<span class="tag"${tipAt('mil')} style="color:#f2b04a">破曉・${MIL.RANKS[X.rank]}${sfx('dawn')}</span>`;
  if (X.wban) t += `<span class="tag wanted"${tipAt('mil:wl')}>白虎逃兵</span>`;
  else if (X.wr >= 0) t += `<span class="tag"${tipAt('mil:wl')} style="color:#dfe6ee;border-color:#8a96a6">白虎・${MIL.WRANKS[X.wr]}${sfx('wl')}</span>`;
  return t;
}; }
TIPS.mil = (a) => {
  const X = milS(), d = mDay(), nd = nextDuty(), wl = a === 'wl', mine = milF() === (wl ? 'wl' : 'dawn');
  if (wl) return { t: `白虎軍・${MIL.WRANKS[X.wr] || ''}`, what: mine ? `一期 ${MIL.TERM} 日，每 ${MIL.DUTY_EVERY} 日當值：06:00–08:00 到渡陰關關樓前點卯、交一件白虎軍令（守稅卡、緝私、抓逃兵）。` : X.wban ? '逃兵：通緝中，制式裝備成了官物。白虎軍不再收你。' : '民伕：不簽約、不當值、不領餉，可以接守稅卡。',
    now: mine ? (X.awol !== null ? `擅離中：第 ${X.awol + MIL.AWOL_DAYS - 1} 日前回關樓。` : nd === d ? '今天當值。' : nd ? `下次當值第 ${nd} 日。` : '') : X.cw ? `抓來的民伕：第 ${X.cw.until} 日前交一件白虎軍令，不然原案回來。` : '',
    fix: X.wo ? `手上的白虎軍令：${BH_OPS[X.wo.op][0]}。` : '' };
  return { t: `破曉軍團・${MIL.RANKS[X.rank] || ''}`, what: mine ? `一期 ${MIL.TERM} 日，每 ${MIL.DUTY_EVERY} 日當值：06:00–08:00 回破曉營點卯、交一件軍令。連續 ${MIL.DUTY_MISS} 次沒當值算擅離，擅離 ${MIL.AWOL_DAYS} 日不回營就是逃兵。` : X.ban ? '逃兵：通緝中，制式裝備成了軍物。破曉不再收你。' : '協勇：不簽約、不當值、不領餉，可以到軍令牌接軍令。',
    now: !mine ? '' : X.awol !== null ? `擅離中：第 ${X.awol + MIL.AWOL_DAYS - 1} 日前回營。` : X.line && X.line.st === 'call' ? '獸潮：到渡陰關關前的拒馬線守線。' : nd === d ? '今天當值。' : nd ? `下次當值第 ${nd} 日。` : '',
    fix: X.ord ? `手上的軍令：${MIL_OPS[X.ord.op][0]}。` : '' };
};
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0();
  p.push(['破曉營與從軍', kv([['破曉營', '官道北邊的台地，驛站往北、官道邊立著破曉旗的路口上去'],
    ['報名', `渡陰關募兵處的${DEF.np_han.n}或營裡的${DEF.px_bai.n}：先當協勇（不當值、不領餉），可以接軍令。破曉聲望 10、善惡平常以上、做過一件軍令就能入伍當兵卒`],
    ['軍階', `兵卒 → 伍長（聲望 25、服滿一期、守線上評一次）→ 什長（聲望 45、服滿兩期、守滿一次三波）。軍餉每 ${MIL.PAY_EVERY} 日 20／30／45 兩，找軍需官領；軍需帳九折到八折`],
    ['當值', `每 ${MIL.DUTY_EVERY} 日一次：06:00–08:00 走進校場的隊列，站上地上畫著腳印的空位，百夫長唱到你喊「到」；當天再交一件軍令。沒到的隔天名字被圈起來`],
    ['軍令', '軍令牌一次領一件：巡官道（換三處巡點的旗）、守夜（夜裡站上望樓四個時辰，有時有人摸上來）、押軍需（跟著騾車走到渡陰關關倉）、收屍還牌（小地圖上的紅點）、清窟（伍長起）'],
    ['營裡', `木人樁練武學（${MIL.DRILL.cost} 兩、4 小時）；伙房 08、18 時打飯；醫官治傷 ${MIL.HEAL} 兩、清侵蝕 ${MIL.CLEANSE} 兩`],
    ['擅離與逃兵', `連 ${MIL.DUTY_MISS} 次沒當值算擅離，${MIL.AWOL_DAYS} 日內回營罰餉、關木籠；過了是逃兵：通緝，制式裝備成贓`],
    ['守線', '獸潮時在役的兵到東門外拒馬線守三波，可請退（降一級）；上評聲望 +5、賞銀 40 兩'],
    ['期滿', `一期 ${MIL.TERM} 日。服滿找百夫長退伍（每期退伍銀 30／45／70 兩，繳回制式裝備）或續役`]])]);
  return p;
}; }
