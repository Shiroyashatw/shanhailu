'use strict';
/* V2-UC 狀態說明卡：下方中間那一組的數值條、每個狀態牌，還有時間列的節名與獸潮，滑鼠移上去立刻出一張說明卡
 * （自己的浮層，不用瀏覽器的 title）。牌子上掛 data-tip="種類:參數"（tipAt），卡片內容在這裡照現在的狀態現算，
 * 數字一律從原本的規則函式與資料拿（stageOf、coldRate、sickFx、loadMult、lawSt…），不另寫一份。
 * 卡片四行：是什麼、現在的影響、還剩多久、怎麼解除。 */
const tipAt = (key) => ` data-tip="${key}"`;
const tPct = (v) => Math.round(Math.abs(v) * 100) + '%';
const tNum = (v) => Math.round(v * 100) / 100;
const tSgn = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(tNum(v));
const tDur = (m) => { m = Math.max(0, Math.round(m)); return m >= 1440 ? `約 ${Math.round(m / 144) / 10} 天` : m >= 60 ? `${Math.floor(m / 60)} 小時${m % 60 ? ` ${m % 60} 分` : ''}` : `${Math.max(1, m)} 分鐘`; };
// 飽食、疲累、寒意各段的 fx（SHL_DATA.SURVIVAL_STAGES）寫成一句
function stageFxText(fx) {
  const a = []; fx = fx || {};
  if (fx.hit) a.push(`命中 −${tPct(fx.hit)}`);
  if (fx.speed) a.push(`腳程 ×${fx.speed}`);
  if (fx.fatMult) a.push(`疲累累積 +${tPct(fx.fatMult - 1)}`);
  if (fx.noRegen) a.push('不會自然回血');
  if (fx.drain) a.push(`每小時掉 ${fx.drain} 點生命`);
  return a.join('、') || '沒有影響';
}
// 醒著每小時的飽食消耗與疲累累積（跟 char.js tickBody 用同一支）
const satPerH = () => satRate({});
const fatPerH = () => 2 * fatMult(coldStage().fx || {});
const stageList = (k) => SHL_DATA.SURVIVAL_STAGES[k];

const TIPS = {
  hp() {
    const why = [P.sat < 30 && '餓了', coldStage().fx.noRegen && '太冷', sickFx().noRegen && '病著'].filter(Boolean);
    return { who: `${P.name}・${SHL_DATA.ORIGINS[0].name}`, t: `生命 ${Math.ceil(P.hp)}/${maxHp()}`, what: '歸零就倒下：被抬到窯神廟、花掉一半銀兩（身上有案就進牢）。上限 50＋體魄×3，生病、咒噬、侵蝕會壓低（生命條右端暗紫紅那段是被侵蝕吃掉的）。',
      now: why.length ? `現在不會自然回血（${why.join('、')}）。` : '醒著、飽食 30 以上，每小時回 1 點。',
      left: P.hp < maxHp() && !why.length ? `照自然回復，回滿要 ${tDur((maxHp() - P.hp) * 60)}。` : '',
      fix: '吃回血的藥（金創藥水、回春丹）；到客棧住一晚，睡到天亮生命回滿；窯神廟能治療。' };
  },
  sat() {
    const L = stageList('food'), g = stageOf('food', P.sat), i = L.indexOf(g), r = satPerH(), nx = L[i + 1];
    return { t: `飽食 ${Math.round(P.sat)}/100・${g.name}`, what: '肚子裡還有多少東西。醒著會一直往下掉，睡著掉得慢。',
      now: `${stageFxText(g.fx)}。醒著每小時 −${tNum(r)}${sickFx().foodMult > raceMod(P, 'food') ? '（病著消耗變快）' : ''}${raceMod(P, 'food') > 1 ? '（夸父遺民食量大）' : ''}。`,
      left: nx ? `照現在的消耗，${tDur((P.sat - (g.from || 0)) / r * 60)}後變「${nx.name}」。` : '已經斷糧，每小時掉生命。',
      fix: '吃東西：背包裡選食物按「吃」，或放上技能列。飽食 30 以上才會回血。' };
  },
  fat() {
    const L = stageList('fat'), g = stageOf('fat', P.fat), i = L.indexOf(g), r = fatPerH(), nx = L[i + 1];
    return { t: `精神 ${Math.max(0, Math.round(100 - P.fat))}/100・${g.name}`, what: '精神＝100 − 疲累，條越短越累。醒著做事就會累；負重、寒意、生病、咒噬會累得更快，心志高累得慢。',
      now: `${stageFxText(g.fx)}。醒著每小時約 +${tNum(r)}。`,
      left: nx && g.to ? `照現在的速度，${tDur((g.to - P.fat) / r * 60)}後變「${nx.name}」。` : '已經力竭，每小時掉生命。',
      fix: '睡覺：客棧住一晚歸零；鎮外按 R 露宿。打鬥中按 X 待機喘口氣。' };
  },
  qi() {
    if (!qiOn()) return { t: '氣・還沒有', what: '還沒學術法，沒有氣。氣是放祝與咒要用的。', now: '現在用不到。', left: '', fix: '學會第一個祝或咒，氣條就會亮起來。祝有人教（窯幫的老礦工、懸壺社的白朮大夫、啞伯）。' };
    return { t: `氣 ${Math.floor(P.qi)}/${maxQi()}`, what: '放祝與咒要用的氣。上限看素質與術的熟練。', now: '術的耗氣寫在技能列的說明上。',
      left: '', fix: '在角色面板的「術」頁打坐回氣；睡覺也會回。' };
  },
  stage(k) { return k === 'food' ? TIPS.sat() : k === 'fat' ? TIPS.fat() : TIPS.cold(); },
  cold() {
    const L = stageList('cold'), v = P.cold || 0, g = coldStage(), i = L.indexOf(g), r = coldRate(), ex = exposure();
    const where = { indoor: '在屋裡', town: '在鎮上', outdoor: campCold() !== null ? '在營火旁' : '在野外' }[ex];
    let left = '';
    if (r > 0 && L[i + 1] && g.to) left = `${where}每小時 +${tNum(r)}，${tDur((g.to - v) / r * 60)}後變「${L[i + 1].name}」。`;
    else if (r < 0 && i > 0) left = `${where}每小時 ${tSgn(r)}，${tDur((v - L[i - 1].to) / -r * 60)}後退回「${L[i - 1].name}」。`;
    else left = `${where}每小時 ${tSgn(r)}。`;
    return { t: `寒意 ${Math.round(v)}・${g.name}`, what: '冬天、夜裡、雨雪天待在野外會越來越冷。寒意在發冷以上待久了會得風寒。',
      now: stageFxText(g.fx) + '。', left,
      fix: '回鎮上（每小時 −3）、進屋（−6）、靠在營火兩格內；穿禦寒的衣服。' };
  },
  load() {
    const t = loadTier(), w = carryNow(), cap = carryCap(), lim = [0.4, 0.75, 1][t - 1];
    return { t: `負重 ${tNum(w)}/${cap}・${LOAD_NAME[t]}`, what: '背的東西超過負重上限的七成五算沉重，超過上限算蹣跚。',
      now: `腳程 ×${loadMult(t)}、疲累累積 ×${LOAD_FAT[t]}。`,
      left: `再放下 ${tNum(w - cap * lim)} 斤變「${LOAD_NAME[t - 1]}」。`,
      fix: '丟掉、賣掉或存進客房櫃子；繫上能多背東西的腰帶，體魄越高背得越多。' };
  },
  wanted() {
    const s = lawSt(), t = P.wanted || 0, T = LAW.W_TIERS, d = (LAW.DECAY.a - LAW.DECAY.k * HY.Gnom) / (jurHere() === 'wang' ? 2 : 1);
    const fx = ['', '身上有贓物或犯了重罪時，差役會攔下盤查。', `差役看到會上前要你補罰金（${fineOf()} 兩）；店家加價 ${tPct(LAW.WANTED_ADD)}、客棧不接待。`,
      '差役見了就追、要拿你；鎮上的店都不接待。', '差役見了就動手；鎮上的店都不接待。'][t];
    return { t: `${tierName()}（通緝值 ${tNum(s.w)}）`, what: `在${TOWN_NAME}犯案被人看見，就記在鎮衙的帳上。出了木柵沒有差役管。`,
      now: fx + (LAWS.omen[t] ? LAWS.omen[t].split('；')[0] : ''),
      left: s.case ? '正在牢裡。' : `每天清晨通緝值 −${tNum(d)}${jurHere() === 'wang' ? '（人在鎮上，消得慢）' : ''}，約 ${Math.max(1, Math.ceil((s.w - T[t - 1] + 0.01) / d))} 天後降一檔。`,
      fix: s.felony || t > 2 ? '重犯以上不能花錢消案：向差役自首（右下角按鈕），或躲在鎮外等它消退。' : `到鎮衙繳罰金消案（現在 ${payoffCost()} 兩）、向差役自首，或等它消退。` };
  },
  fugitive() { return { t: '在逃', what: '逃過獄，或逃離了前線：案卷上記著逃犯。', now: '再被抓到，判決分數多 +3（逃犯），多半判斬。', left: '通緝消到清白，逃犯的記號才跟著消。', fix: '躲在鎮外等通緝值消退；別被差役或守關兵撞見。' }; },
  forbid() {
    const t = (wuCharHTML() || '').replace(/^[\s\S]*?<\/div>/, '').replace(/<br>/g, '；').replace(/<[^>]+>/g, '');
    return { t: `禁術的痕跡・${wuAge()} 歲`, what: '施禁術折壽、傷身：每用一次老上幾歲，斷霧掌傷手。', now: t, left: '', fix: '細節也寫在角色面板（C）的狀態區。' };
  },
  stance() { return { t: '動武中', what: '握緊了武器：撞到誰就打誰，包括鎮民。', now: '在鎮上打人會被記通緝；撞鎮民不會交談。', left: '一直到你收手。', fix: '按 Q（或右下角「動武」）收起來。' }; },
  shadow() { return { t: '影行', what: '喝了影行藥水，腳步聲消失了。', now: '扒竊、偷拿、撬鎖被人發現的機會減半。', left: `還有 ${P.shadow} 步（約 ${tDur(P.shadow * 2)}）。`, fix: '時間到自己散。' }; },
  pal(id) {
    const e = S.ents.find(x => String(x.id) === id && x.follow && !x.dead); if (!e) return null;
    return { t: `同伴・${eName(e)}`, what: '跟著你走，打鬥時會幫忙出手；換地圖會一起過去。', now: `生命 ${Math.ceil(e.hp)}/${e.mhp}。撞他會跟你換位置。`,
      left: e.mercUntil ? `合約還剩 ${tDur(e.mercUntil - S.t)}。` : '會一直跟著你。', fix: e.mercUntil ? '合約到期自己離開。' : '牠死了才會離開。' };
  },
  sick(id) {
    const c = sickList().find(x => x.id === id); if (!c) return null;
    const CO = SKD.COURSE, m = sickMedsFor(id), fed = P.sat >= CO.fedAt ? CO.healFed : 0, light = c.sev === 'light';
    return { t: `${SKL[id].name}・${SKS.sev[c.sev]}`, what: `得病第 ${day() - c.day + 1} 日。${SKL[id].cureTxt ? '要對症的藥：' + SKL[id].cureTxt + '。' : ''}`,
      now: sickFxText(id, c.sev) + '。',
      left: light ? `睡一晚有機會自己好（客棧的床 ${tPct(CO.healBed + fed)}、露宿 ${tPct(CO.healCamp + fed)}）；拖過 ${CO.worsenDay} 天每天 ${tPct(CO.worsen)} 轉重。`
        : `睡一晚有機會減輕（客棧的床 ${tPct(CO.easeBed + fed)}、露宿 ${tPct(CO.easeCamp + fed)}）。`,
      fix: `${m.length ? '吃' + m.join('、') + '，或' : ''}到回春藥鋪看診（${c.sev === 'severe' ? SKD.DIAG.severe : SKD.DIAG.light} 兩）。` };
  },
  fire() {
    const f = fireNear(P.x, P.y); if (!f) return null; const r = campCold();
    return { t: '營火', what: '兩格內可以取暖、烹食、煉藥，睡覺有火守夜。', now: `靠著火寒意每小時 ${tSgn(r)}。`,
      left: fireLeftH(f) < 1 ? '快熄了。' : `還能燒 ${fireLeftH(f)} 小時。`, fix: '撞營火添柴；走開兩格以上就不算在火旁。' };
  },
  bleed() { return { t: `流血 ${P.bleed}`, what: `${P.bleedBy ? P.bleedBy + '留下的' : ''}傷口在流血。`, now: '每一息掉 2 點生命。', left: `還有 ${P.bleed} 息。`, fix: `流完自己停；${Object.values(SP).filter(sp => sp.fx.some(f => f.unbleed)).map(sp => sp.name).join('、')}能立刻止住。防禦時不會再被弄出新傷口。` }; },
  poison() { return { t: `中毒 ${P.poison}`, what: `${P.poisonBy ? '被' + P.poisonBy + '的毒咬中' : '中了毒'}。`, now: '每一息掉 3 點生命。', left: `還有 ${P.poison} 息。`, fix: '毒性退完自己好。防禦時不會再中毒。' }; },
  shield() { return { t: `護身 ${P.shield.v}`, what: '護身符亮著，替你擋下傷害。', now: `還能擋 ${P.shield.v} 點傷害。`, left: `還有 ${P.shield.beats} 息。`, fix: '擋完或時間到就散。' }; },
  oil() { return { t: `淬毒 ${P.oil.n}`, what: `${ITEMS[P.oil.w] ? ITEMS[P.oil.w].n : '刀刃'}抹了毒油。`, now: `打中敵人就讓他中毒 ${OIL_BEATS} 息（每息 −3）。`, left: `還有 ${P.oil.n} 次命中。`, fix: '用完自己沒了；換下這把武器就不算。' }; },
  defend() { return { t: '防禦', what: '擺好架勢擋下一擊（按 Z）。', now: `受到的傷害只剩${hasShield() ? '兩到四成（帶盾）' : '四成五'}，不會被弄得流血、中毒。`, left: '到你下次出手為止。', fix: '出手、走動就解除。' }; },
  chant() {
    const c = P._chant; if (!c) return null;
    return { t: `吟唱〈${SP[c.id].name}〉`, what: '正在唸術，唸完才放得出來。', now: '挨打可能被打斷（退一半的氣）。', left: `還要 ${Math.ceil(c.left / CHANT_STEP)} 步。`, fix: '走開、出手、吃東西就散掉，退一半的氣。' };
  },
  bk() {
    const v = Math.round(bkNow()), tr = curseTier();
    return { t: `反噬 ${v}/${burstAt()}`, what: '放咒累積的反噬，滿了就發作：扣生命、得咒傷。', now: [MGS.bkNone, MGS.bkLight, MGS.bkHeavy][tr] + '。',
      left: `離發作還差 ${burstAt() - v}。`, fix: mtx(MGS.bkTip, { v, m: burstAt(), st: '' }).split('：').slice(1).join('：').replace(/^。/, '') + '。' };
  },
  lend() { const l = P.curse.lend; return { t: `借命 ${lendV()}`, what: '借命咒暫時借來的生命上限。', now: `生命上限 +${lendV()}。`, left: `還剩 ${tDur(l.until - S.t)}，到了就還回去（生命跟著降）。`, fix: '時間到自己沒了。' }; },
  glow() { return { t: '掌燈', what: '掌心點著光。', now: '在古窯裡算一份照明，看得更遠。', left: `還剩 ${tDur(P.light - S.t)}。`, fix: '時間到自己熄。' }; },
  dark() {
    const v = lightVal();
    return { t: v ? `照明 ${v}` : '漆黑', what: '古窯裡沒有天光，只看得見身邊幾格。', now: `視野 ${SAFE.DARK_SIGHT + v} 格（看不穿牆）。`, left: '',
      fix: '在背包裡點提燈（要燈油）或火把（柴＋火折子）；掌燈的術也算。' };
  },
  light(k) {
    const L = (P.lights || {})[k]; if (!L || L.until <= S.t) return null;
    return { t: LIGHT_NAME[k], what: k === 'lantern' ? '點著的提燈，燒燈油。' : '點著的火把。', now: `照明 +${L.add}（古窯裡看得更遠）。`, left: `還能燒 ${tDur(L.until - S.t)}。`,
      fix: k === 'lantern' ? '油燒完就熄；睡覺時會自己吹熄，省下的油留著。' : '燒完就熄。' };
  },
  fest() {
    const f = festOf(S.t); if (!f) return null;
    const shut = Object.keys(SHOPS).filter(sh => SHOPS[sh].n && festShut(sh, S.t)).map(sh => SHOPS[sh].n);
    return { t: f.name, what: festWhat(f),   // fest2.js
      now: (shut.length ? `休市：${shut.join('、')}。` : '店照常開。') + (festWarm() ? `吃過年夜飯，禦寒 +${festWarm()}。` : ''),
      left: S.t < f.s ? `${tDur(f.s - S.t)}後開始。` : `還有 ${tDur(f.e - S.t)}。`, fix: '過了就收。' };
  },
  corrupt() {
    const v = P.corrupt || 0; if (!v) return null;
    return { t: `侵蝕 ${v}/30`, what: '紅霧滲進身子裡。紅霧潮來襲時待在枯骨獸徑每 4 小時 +1；紅霧妖撲面 +3（防禦 +1）；巫祝的血霧咒 +2（防禦 +1）；瘴病轉重每天 +1。',
      now: `生命上限 −${corruptLost()}（現在 ${maxHp()}，最低 10）。`, left: '不會自己退。',
      fix: '到客棧住一晚 −10；鎮煞丹 −10（古方：霧蘭 2、夜交藤 2、蜜、文火）。' };
  },
  tide() {
    const w = S.tide; if (!tideOn()) return null;
    return { t: '獸潮', what: '野獸成群出沒的日子。', now: `野外每個獸窩多一隻；藥水價錢 ×${SHL_DATA.TIDE.potMult}。`, left: `還有 ${w.end - day() + 1} 天。`, fix: '過了就退。待在鎮上最安全。' };
  }
};
// 回傳卡片的 HTML；找不到（狀態剛好沒了）回 ''
function statTip(key) {
  if (!S || !P) return ''; const [k, a] = String(key).split(':'), f = TIPS[k], r = f && f(a); if (!r) return '';
  const row = (h, v) => v ? `<div><span>${h}</span>${esc(v)}</div>` : '';
  return `${r.who ? `<small>${esc(r.who)}</small>` : ''}<b>${esc(r.t)}</b>${row('是什麼', r.what)}${(r.rows || []).map(([h, v]) => row(h, v)).join('')}${row('影響', r.now)}${row('還剩', r.left)}${row('解除', r.fix)}`;
}
const stipEl = $('stip'); let STIP = null;
function stipShow(el) {
  const html = statTip(el.dataset.tip); if (!html) { stipHide(); return; }
  STIP = el.dataset.tip; stipEl.innerHTML = html; stipEl.style.display = 'grid';
  const a = app.getBoundingClientRect(), r = el.getBoundingClientRect(), card = el.closest('.card') || el, c = card.getBoundingClientRect();
  const w = stipEl.offsetWidth, up = el.closest('#status, #bar'), dn = el.closest('#info');
  if (up || dn) {   // 下方那一組、右下動作鈕：卡片放在正上方；左上資訊列：正下方
    stipEl.style.left = clamp(r.left + r.width / 2 - a.left - w / 2, 8, a.width - w - 8) + 'px';
    stipEl.style.top = (up ? Math.max(8, r.top - a.top - stipEl.offsetHeight - 8) : Math.min(r.bottom - a.top + 8, a.height - stipEl.offsetHeight - 8)) + 'px'; return;
  }
  const left = c.left + c.width / 2 < a.width / 2, x = left ? c.right - a.left + 8 : c.left - a.left - w - 8;
  // 卡片寬度 220–300（CSS），不會被畫面邊擠成直條
  stipEl.style.left = clamp(x, 8, a.width - w - 8) + 'px'; stipEl.style.top = clamp(r.top - a.top - 4, 8, a.height - stipEl.offsetHeight - 8) + 'px';
}
function stipHide() { STIP = null; stipEl.style.display = 'none'; }
// 狀態卡每回合重畫，滑鼠底下的牌子換了一個新的；照同一個 key 把卡片內容換成最新的，牌子沒了就收起來
function stipRefresh() { if (!STIP) return; const el = document.querySelector(`[data-tip="${STIP}"]`); if (el) stipShow(el); else stipHide(); }
app.addEventListener('pointerover', (ev) => { const el = ev.target.closest && ev.target.closest('[data-tip]'); if (el) stipShow(el); else if (STIP) stipHide(); });
app.addEventListener('pointerleave', stipHide);
