'use strict';
/* V2-WA 本事骨架（SPEC-V2-SKILL 第 3 節）：本事登記表、會不會、差什麼、學會、奇遇計數、舊檔轉換、境界名、怎麼練。
 *
 * 載入順序：放在 magic.js 之後（用到 char.js 的 PROF／profLv、combat.js 的 TECH／BAR_N、magic.js 的 SP／SKILL_TECH／qiOn），
 *   緊接著五個登記檔 skill_wu.js、skill_ye.js、skill_gong.js、skill_xing.js、skill_shu.js。
 *   登記時只存資料，不查 PROF（釣魚、農事的 PROF 在後面的 fish.js、farm.js 才補上）。
 *
 * 登記：skDef({ id, prof, lv, kind:'act'|'pas', hid, way:'self'|'book'|'teach'|'luck', n, d, ic, book, teach, luck, perk, tech, spell, skill, use, run, can, cd, fat, hv, tgt, all })
 *   - id 全域唯一，重複登記直接丟錯。perk:[熟練, 門檻] 給 perk() 對照；同一組重複也丟錯。
 *   - luck：{ kind:'count'|'find'|'event'（預設 count）, n 要幾次（find、event 固定 1）, hint 提示句 }。計數鍵就是本事 id。
 *   - 主動（kind:'act'）的 use：'fight'（預設）｜'field' 戰鬥外在技能列上按｜'both'｜'ctx' 不上技能列（交易、對話裡冒出來的選項，只管會不會）。
 *     既有招式、殘卷技能、術用 tech／skill／spell 指回原本的資料，照舊走 useTech／castSpell；
 *     其餘的主動本事自帶 run(ctx)：
 *       ctx = { D 定義, tgt 目標（要打人的才有）, fight 是不是戰鬥中, foes 打得到的敵人, hit(e, 倍率, opts) 打一下, def, eva }
 *       戰鬥中（use 'fight'，或 'both' 而且在打）：skUse 先加疲累 fat、設冷卻 cd，跑 run，再照後搖 hv（沒給 100）推進行動條；
 *         run 裡把 ctx.def = 1／ctx.eva = 0.6 這類設上去，會帶進這一手（同 defendTurn、遊身）。
 *         hit(e, m, o) = skHit：跟招式同一套命中、傷害、會心、惹人、打倒（combat.js hitOn），o 可給 pierce、noArmor、hit、sure、crit、label。
 *       戰鬥外（'field'，或 'both' 不在打）：只呼叫 run(ctx)，花時間、跑條由 run 自己做（actRing、passTime）。
 *     can() 回 '' 或不能用的理由（技能列變暗、說明寫出來）；tgt:'self' 不用選目標；all:1 打全體不進瞄準。
 *
 * 介面（其他檔只用這些）：hasSk(id)、skOf(prof)、skState(id)、skLack(id)、learnSk(id, how[, 日誌字])、skLuck(id[, n])、skHeard(id)、
 *   skHow(prof, 文字)／skHowOf(prof)、profRank(lv)、perk(id, th)（char.js，查表）。
 * 存檔：P.sk { id: 學會那天 }、P.skp { id: 奇遇次數 }、P.skh { id: 1 聽人說過 }、P.skRead { 書id: 1 }。skFix() 接在 game.js 讀檔、開局。
 *
 * 第二段的掛點：
 *   - 讀書、請教的流程做好了，學會時叫 learnSk(id, 'book'|'teach')；熟練升級那一刻要做的事（讀過看不懂的書自動讀通、提醒）包 skLvUp(prof, lv)。
 *   - skLack 寫書、師的去處：覆寫 SK_BOOK_HOOK(書id, D)、SK_TEACH_HOOK(師, D)，各回一段字（預設：書不寫去處；師寫 why() 的回傳）。
 */
const SKT = {};       // 本事表：id → 定義
const SK_IX = {};     // 'prof:門檻' → id（perk() 相容）
const SK_HOW = {};    // 熟練 → ['怎麼練', …]
const SK_WAY = { self: '悟', book: '書', teach: '師', luck: '奇遇' };
const SK_USE = { fight: '打鬥中', field: '戰鬥外', both: '打鬥中、戰鬥外都行', ctx: '遇上了才有' };
let SK_BOOK_HOOK = (b, D) => '';
let SK_TEACH_HOOK = (t, D) => (t.why ? t.why() || '' : '');

function skDef(o) {
  if (!o || !o.id) throw new Error('skDef：沒有 id');
  if (SKT[o.id]) throw new Error('skDef：重複的本事 id ' + o.id);
  const D = Object.assign({ kind: 'pas', hid: 0, way: 'self', lv: 0 }, o);
  if (D.kind === 'act' && !D.use) D.use = 'fight';
  if (D.luck) { D.luck = Object.assign({ kind: 'count', n: 1 }, D.luck); if (D.luck.kind !== 'count') D.luck.n = 1; }
  if (D.perk) { const k = D.perk.join(':'); if (SK_IX[k]) throw new Error(`skDef：perk ${k} 已經給了 ${SK_IX[k]}`); SK_IX[k] = D.id; }
  // 自帶 run 的打鬥主動：後搖進行動條的表（SPEC-ATB §9.2 第 3 條；跑道、預測讀這張），已有的列不蓋
  if (D.kind === 'act' && D.run && (D.use === 'fight' || D.use === 'both') && !SHL_DATA.ATB.ACT[D.id]) SHL_DATA.ATB.ACT[D.id] = { w: D.hv || 100 };
  SKT[D.id] = D; return D;
}
function skHow(prof, t) { (SK_HOW[prof] || (SK_HOW[prof] = [])).push(t); }
const skHowOf = (prof) => (SK_HOW[prof] && SK_HOW[prof].length ? SK_HOW[prof] : [PROF[prof].how]);
function profRank(lv) { return lv >= 100 ? '宗師' : lv >= 75 ? '行家' : lv >= 50 ? '好手' : lv >= 25 ? '熟手' : lv >= 10 ? '入門' : '生手'; }

/* ---------- 會不會 ---------- */
const skMap = () => P.sk || (P.sk = {});
function hasSk(id) {
  const D = SKT[id], m = P && P.sk; if (!D || !P) return false;   // 不建 P.sk：讀檔途中 skFix 之前就被問（畫面先畫），建了空的會讓舊檔轉換被跳過
  if (m && id in m) return true;
  // 「悟」的門檻已到卻沒記（直接改了等級）、舊陣列 P.spells／P.skills 裡有（別處直接寫的）：當作會，補記一筆（P.sk 還沒轉好就只回答、不記）
  if ((D.way === 'self' && profLv(D.prof) >= D.lv) || (D.spell && (P.spells || []).includes(D.spell)) || (D.skill && (P.skills || []).includes(D.skill))) { if (m) m[id] = day(); return true; }
  return false;
}
const skOf = (prof) => Object.values(SKT).filter(D => D.prof === prof).sort((a, b) => a.lv - b.lv);
const skSeen = (id) => !!((P.skh || {})[id] || ((P.skp || {})[id] || 0) >= Math.ceil(SKT[id].luck ? SKT[id].luck.n / 2 : 1));
function skState(id) {
  const D = SKT[id]; if (!D) return 'far';
  if (hasSk(id)) return 'have';
  if (D.hid && !skSeen(id)) return 'unknown';
  return profLv(D.prof) >= D.lv ? 'ready' : 'far';
}
const skWho = (w, t) => (typeof DEF !== 'undefined' && DEF[w] ? DEF[w].n : (t && t.whoN) || w);   // who 是 'role:…'（還沒有這個人）：寫 whoN
const skBookName = (b) => (ITEMS[b] ? ITEMS[b].n : b);
// 差什麼：「刀劍還差 4 級；要讀《刀譜殘本》或找破曉營教頭・要聲望 10・30 兩」
function skLack(id) {
  const D = SKT[id]; if (!D || hasSk(id)) return '';
  const out = [], d = D.lv - profLv(D.prof);
  if (d > 0) out.push(`${PROF[D.prof].name}還差 ${d} 級`);
  if (D.way === 'self') return out.join('；');
  const src = [].concat(D.book || []).map(b => `要讀《${skBookName(b)}》${(P.skRead || {})[b] ? '（讀過，還看不懂）' : ''}${(x => x ? '・' + x : '')(SK_BOOK_HOOK(b, D))}`)
    .concat((D.teach || []).map(t => `找${skWho(t.who, t)}${(x => x ? '・' + x : '')(SK_TEACH_HOOK(t, D))}${t.fee ? `・${t.fee} 兩` : ''}`));
  if (D.way === 'luck') out.push((D.luck.hint || '要碰上一件事') + (D.luck.kind === 'count' ? `（${(P.skp || {})[id] || 0}／${D.luck.n}）` : ''));
  else out.push(src.length ? src.join('，或') : '還沒有人教');
  return out.join('；');
}

/* ---------- 學會 ---------- */
// 主動本事在技能列上的鍵：tc 招式、sk 殘卷技能、sp 術、bn 登記表自帶 run 的；被動與 use:'ctx' 不上列
function skBarKey(D) {
  if (D.kind !== 'act' || D.use === 'ctx') return null;
  return D.tech ? 'tc:' + D.tech : D.skill ? (SKILL_TECH[D.skill] ? 'sk:' + D.skill : null) : D.spell ? 'sp:' + D.spell : 'bn:' + D.id;
}
// how：'self'｜'book'｜'teach'｜'luck'｜'old'（舊檔轉換：只記，不出字、不加素質）。msg：換掉預設的日誌句子（原本各處教法自己的話）
function learnSk(id, how, msg) {
  const D = SKT[id]; if (!D) return false;
  const m = skMap(); if (id in m) return false;
  m[id] = day();
  let first = false;   // 學會第一個祝或咒：氣條出現、滿的（素質 +1 之後再填滿）
  if (D.spell) { P.spells = P.spells || []; if (!P.spells.includes(D.spell)) { first = !qiOn(); P.spells.push(D.spell); if (first) P.qi = maxQi(); } }
  if (D.skill) { P.skills = P.skills || []; if (!P.skills.includes(D.skill)) P.skills.push(D.skill); }
  if (how === 'old') return true;
  const nm = `〈${D.n}〉`, key = skBarKey(D), A = PROF[D.prof].attr;
  let t = msg || (how === 'luck' ? `忽然明白了——${nm}` : how === 'self' && D.kind !== 'act' ? `${PROF[D.prof].name} ${profLv(D.prof)}：領悟「${D.n}」` : `學會了${nm}`), at = -1;
  if (key && !onBar(key)) {
    const b = P.bar || (P.bar = []);
    if (b.length < BAR_N) { b.push(key); at = b.length - 1; if (!msg) t += `，在技能列第 ${at + 1} 格，按 ${at + 1} 使用`; }
    else t += msg ? '\n技能列滿了，到角色面板的熟練裡換。' : '。技能列滿了，到角色面板的熟練裡換';
  }
  if (!msg && !/[。」]$/.test(t)) t += '。';
  log(t, 'good');
  if (typeof facBanner === 'function') facBanner(how === 'luck' ? t : (how === 'self' ? '領悟了' : '學會了') + nm, how === 'luck' ? 'luck' : undefined);
  UI.float(P.x, P.y, nm, how === 'luck' ? '#c79bff' : '#f2b441');
  if (at >= 0) SK_NEW = { i: at, until: performance.now() + 6000 };   // 剛放上的那一格亮幾秒（panel_bar.js）
  attrUp(A, `${ATTR[A].name} +1（${P.attr[A] + 1}）`);   // 學會任何一條本事：主素質 +1
  if (first) P.qi = maxQi();
  if (typeof refreshHUD === 'function') refreshHUD();
  return true;
}
// 熟練升到 lv 的那一刻（char.js gainProf）：門檻正好是這一級的「悟」，與次數早就夠了的奇遇。回傳學會幾條
function skLvUp(prof, lv) {
  let n = 0;
  for (const D of Object.values(SKT)) {
    if (D.prof !== prof || D.lv !== lv || D.id in skMap()) continue;
    if (D.way === 'self' || (D.way === 'luck' && ((P.skp || {})[D.id] || 0) >= D.luck.n)) n += learnSk(D.id, D.way) ? 1 : 0;
  }
  return n;
}
// 奇遇：碰到一次（find／event 就是那一次）。熟練不夠先記著，熟練到了那一刻領悟（skLvUp）
// 還沒登記的 id 也照記次數（各熟練的隱藏本事由別的工作項登記，合併前先記著；登記後次數夠、熟練到了就領悟）
function skLuck(id, n) {
  const D = SKT[id]; if (D && (!D.luck || hasSk(id))) return false;
  const p = P.skp || (P.skp = {}); p[id] = (p[id] || 0) + (n === undefined ? 1 : n);
  return !!D && p[id] >= D.luck.n && profLv(D.prof) >= D.lv ? learnSk(id, 'luck') : false;
}
function skHeard(id) { (P.skh || (P.skh = {}))[id] = 1; }

/* ---------- 技能列上的「自帶 run」主動本事（bn:） ---------- */
const skFightUse = (D) => D.use === 'fight' || (D.use === 'both' && inFight());
function skWhy(id) {
  const D = SKT[id]; if (!D) return '';
  if (!hasSk(id)) return `還沒學會${D.n}。`;
  const f = inFight();
  if (D.use === 'field' && f) return `${D.n}戰鬥外才能用。`;
  if (D.use === 'fight' && !f && D.tgt === 'self') return `${D.n}要在打鬥中用。`;
  if (skFightUse(D) && P.cds && P.cds[id] > 0) return `${D.n}還要 ${P.cds[id]} 手。`;
  return D.can ? D.can() || '' : '';
}
const skNeedsFoe = (id) => skFightUse(SKT[id]) && SKT[id].tgt !== 'self';
const skHit = (e, mult, o) => hitOn(e, Object.assign({ mult, label: '一擊' }, o));
function skUse(id, tgt) {
  const D = SKT[id], fight = skFightUse(D);
  const ctx = { D, tgt, fight, foes: fight ? foesInReach() : [], hit: (e, m, o) => skHit(e, m, Object.assign({ label: D.n }, o)) };
  if (!fight) return D.run(ctx);
  P.fat = clamp(P.fat + (D.fat || 0), 0, 100); if (D.cd) (P.cds || (P.cds = {}))[id] = D.cd + 1;
  if (tgt && tgt !== P) UI.bump(P, Math.sign(tgt.x - P.x), Math.sign(tgt.y - P.y));
  D.run(ctx);
  P.next = 1;
  return passTime(2, { w: D.hv || 100, def: ctx.def, eva: ctx.eva });
}

/* ---------- 存檔：開局、讀檔補欄位；沒有 P.sk 的舊檔一次轉好（規格 3.2） ---------- */
function skFix() {
  P.skp = P.skp || {}; P.skh = P.skh || {}; P.skRead = P.skRead || {};
  if (P.sk) return;
  P.sk = {};
  // 技能列：舊規則「手上兵器的招式＋盾擊＋遊身自動排在前面，後面接你放的」，當下看得到的八格寫成 P.bar，之後不再插隊
  const wt = weaponType(), auto = SHL_DATA.TECHS.filter(T => (T.prof === wt || (T.prof === 'dun' && hasShield()) || T.prof === 'shan') && profLv(T.prof) >= T.lv).map(T => 'tc:' + T.id);
  P.bar = auto.concat(P.bar || []).slice(0, BAR_N);
  // 原本就會的：門檻到了的（不論之後改成書、師）、P.spells／P.skills 裡有的
  for (const D of Object.values(SKT)) {
    const had = (D.way === 'self' && profLv(D.prof) >= D.lv) || (D.perk && profLv(D.perk[0]) >= D.perk[1]) || (D.tech && profLv(TECH[D.tech].prof) >= TECH[D.tech].lv)
      || (D.spell && (P.spells || []).includes(D.spell)) || (D.skill && (P.skills || []).includes(D.skill));
    if (had) learnSk(D.id, 'old');
  }
}

/* ---------- 登記檔用的兩個捷徑 ---------- */
// 舊的熟練 perk：門檻到了自己會（悟），perk(prof, lv) 對到這一條
const skPk = (prof, lv, id, n, d, o) => skDef(Object.assign({ id, prof, lv, n, d, perk: [prof, lv] }, o));
// 舊招式（TECHS）：id、熟練、門檻、名字、說明照原本的資料
const skTc = (tid, o) => { const T = TECH[tid]; return skDef(Object.assign({ id: tid, prof: T.prof, lv: T.lv, kind: 'act', n: T.name, d: T.desc, ic: T.id, tech: tid }, o)); };
