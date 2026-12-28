// V2-1J 全區掛機：世界鐘開著，每一張戶外圖、鎮上、屋內、幾個地城各站 DAYS（預設 5）個遊戲日，照玩家掛機的樣子走：
//   每一拍先看 lvWhy()（世界鐘自己會不會停）；停了就照玩家會做的解掉（吃、睡、趕走身邊的敵人、走出要關門的屋子）並記下來；沒停才 lvTick()。
// 查（照規則，不寫死人數；以後加了人照樣查得出來）：
//   例外、時間有在走；人卡住（同一個人連續 2 遊戲小時想走而走不動）、疊在同一格、走出地圖或卡在牆裡、半夜沒回到自己床上；
//   訊息列洗版（一個遊戲小時超過 6 句）；S.ents、存檔、各種清單不長；掛機出事（沒停下卻死了、被抓、掉血、少錢、少東西、被通緝）；
//   會自己跳出來的面板與對話；一拍的毫秒（人最多的圖平均不超過 8）。
// 另外：站著的消耗是走動的一半（1J 平衡）、HUD 輕畫有在省、餓了／累了說一句按一下鍵就照走、比武與點卯停的時機。
// DAYS=5 改天數；MAPS=wild,guandao 只跑幾張；SEED=7 換亂數；WHY=1 卡住、沒回家的人連身上的狀態與是誰叫他走的一起印；整支在忙碌的機器上要 15–30 分鐘，用 run_all 跑要給 TO=2400
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
const DAYS = +process.env.DAYS || 5, ONLY = (process.env.MAPS || '').split(',').filter(Boolean);
const REF_IDLE = 0.76, MS_MAX = 8;

(async () => {
  const b = await chromium.launch(), t0 = Date.now(), fails = [];
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(([why, seed]) => {
    window.NO_TUT = 1; window.LIVE_TEST = 1; window.ACT_FAST = true; window.WHY = why;
    let s = seed; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }, [+process.env.WHY || 0, +process.env.SEED || 4242]);
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + (e.stack || e.message).split('\n').slice(0, 3).join(' ')));
  p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text().slice(0, 300)); });
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P && typeof lvTick === 'function');
  const ok = (c, m) => { if (!c) { fails.push(m); console.log('FAIL ' + m); } return c; };

  /* ---------- 共用：換圖（跟 soak.js 同一套）、掛機一段 ---------- */
  await p.evaluate(() => {
    const J = window.__j = { full: window.WHY };
    J.calm = () => { if (S.over) { closePanel(); revive(); } S.arrest = null; P.wanted = 0; if (P.law) P.law.case = null; if (typeof lawSt === 'function') lawSt().pend = null; if (PANEL) closePanel(); if (PANEL) PANEL = null; headClose(); P.hp = maxHp(); P.sat = 80; P.fat = 0; P.cold = 0; P.bleed = P.poison = 0; LV_PAUSE = 0; LV_HURT = 0; };
    J.go = (id) => {
      J.calm(); if (mapId() !== 'wild') gotoMap('wild', GATE_X, TOWN[3] + 1);
      const ex = (from, to) => exitGo(MAPS[from].exits.find(e => e.to === to));
      if (id === 'town') { P.x = GATE_X; P.y = TOWN[3] - 3; }
      else if (id === 'house') {   // 屋內：灰窯原鎮上一間晚上不鎖門的屋子（沒有就挑一間店：關門前會停、走出來）
        const z = BLD.map((b, i) => i).filter(i => BLD[i].doors && BLD[i].doors.length && !BLD[i].doors.some(([x, y, d]) => d.night || d.always)).concat(BLD.map((b, i) => i).filter(i => BLD[i].doors && BLD[i].doors.length))[0];
        for (let k = 0; k < MW * MH; k++) if (ZN[k] === z && GR[k] !== G.FIELD && passable(k % MW, (k / MW) | 0) && !entAt(k % MW, (k / MW) | 0) && OB[k] !== O.DOOR) { P.x = k % MW; P.y = (k / MW) | 0; break; }
        J.house = BLD[z].n;
      }
      else if (id === 'guyao') dunEnter();
      else if (id === 'jiku') { ex('wild', 'fuzhao'); P.x = JK_OUTAT[0]; P.y = JK_OUTAT[1]; jkEnter(); }
      else if (id === 'tomb') { ex('wild', 'fuzhao'); tombEnter(1); }
      else if (id === 'rift') { ex('wild', 'nanhuang'); rkEnter(); }
      else if (MAPS[id]) {
        const M = MAPS[id], e = (M.exits || [])[0], at = M.town ? [(M.town.rect[0] + M.town.rect[2]) >> 1, (M.town.rect[1] + M.town.rect[3]) >> 1] : id === 'wild' ? [GATE_X, TOWN[3] + 1] : M.entry || (e ? [e.x, e.y] : [50, 50]);
        if (id !== 'wild') gotoMap(id, at[0], at[1]);
        const roomy = (x, y) => x > 1 && y > 1 && x < MW - 2 && y < MH - 2 && passable(x, y) && !entAt(x, y) && ZN[K(x, y)] < 0 && DIRS.filter(([dx, dy]) => passable(x + dx, y + dy)).length >= 3;
        if (!roomy(P.x, P.y)) for (let r = 1; r < 40; r++) { const c = []; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (roomy(at[0] + dx, at[1] + dy)) c.push([at[0] + dx, at[1] + dy]); if (c.length) { P.x = c[0][0]; P.y = c[0][1]; break; } }
      }
      if (P.sick) { P.sick.cur = {}; P.sick.acc = {}; P.sick.wound = null; }   // 上一張圖染的病不帶過來（病的影響另外記）
      unstick(); J.calm(); return mapId();
    };
    // 掛鉤：數訊息、記誰想走
    J.ours = 0; J.logs = []; J.tried = new Set();
    { const L0 = log; log = function (t, c) { if (!J.ours) J.logs.push([S.t, String(t)]); return L0.apply(this, arguments); }; }
    { const F0 = stepTo; stepTo = function (e, x, y) { J.tried.add(e); if (J.full) e._last = [x, y, new Error().stack.split('\n').slice(2, 7).map(l => l.trim().replace(/file:.*\//, '')).join('<')]; return F0.apply(this, arguments); }; }
    const near = (e, r) => Math.abs(e.x - P.x) + Math.abs(e.y - P.y) <= r;
    // 世界鐘停了：照玩家會做的解掉
    J.solve = (w, R) => {
      const tag = lvTag(w); R.holds[tag] = (R.holds[tag] || 0) + 1; J.ours = 1;
      try {
        if (tag === '對峙') { S.ents = S.ents.filter(e => !(e.k === 'mon' && !e.tnMe && near(e, 16))); for (const e of S.ents) { if (e._law) e._law = 0; if (e.st === 'h') { e.st = 'n'; e.anger = 0; } } P._chant = 0; }
        else if (tag === '餓了') { P.sat = 80; R.meals++; }
        else if (tag === '累了') { P.fat = 0; R.sleeps++; }
        else if (tag === '太冷') P.cold = 0;
        else if (tag === '淋雨') LV_ACK['淋雨'] = 1;   // 玩家按一下鍵、時間照走（軟的停）；以前沒解、整場雨世界不走，雨停後人還在幾小時前的位置
        else if (tag === '太熱') yzuS().heat = 0;
        else if (tag === '宵禁') P.room = S.t + 600;   // 住店拿憑條
        else if (tag === '流血' || tag === '中毒') P.bleed = P.poison = 0;
        else if (tag === '擅闖') { const z = ZN[K(P.x, P.y)]; for (let r = 1; r < 30; r++) { const c = []; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const x = P.x + dx, y = P.y + dy; if (inb(x, y) && ZN[K(x, y)] !== z && (ZN[K(x, y)] < 0 || GR[K(x, y)] === G.FIELD) && passable(x, y) && !entAt(x, y)) c.push([x, y]); } if (c.length) { P.x = c[0][0]; P.y = c[0][1]; break; } } }
        else if (tag === '掉血') LV_HURT = 0;
        else if (tag === '教學') delete S.tut;
        else if (['面板', '對話', '跑條', '瞄準'].includes(tag)) { R.pops[tag + '：' + (PANEL ? (PANEL.title || (PANEL.render && PANEL.render().title) || '') : HEAD ? HEAD.kind + '・' + (HEAD.title || '') : '')] = 1; closePanel(); headClose(); if (typeof MGAME !== 'undefined') MGAME = null; }
        else if (tag === '動作') J.calm();
        else if (tag === '暫停' || tag === '歇著') LV_PAUSE = 0;
        else if (tag === '紅霧') { P.x = Math.max(2, P.x - 10); unstick(); }
      } finally { J.ours = 0; }
    };
    J.state = (e) => { const o = {}; for (const k in e) { const v = e[k]; if (v === null || typeof v !== 'object') o[k] = v; else if (/^_(last|whA)$/.test(k)) o[k] = v; else if (k === '_rx') o[k] = [v.v, v.why, v.until, v.at && (v.at.id || '你')]; } return JSON.stringify(o); };
    J.whyHome = (e, d) => `（第 ${day()} 天 ${hour()} 時・${d.id}・睡 ${d.sleep}・自己的鐘點 ${folkHour(d)}${d.bed && entAt(d.bed[0], d.bed[1]) ? '・床上有 ' + ((DEF[entAt(d.bed[0], d.bed[1]).def] || {}).n || '人') : ''}${!d.bed || passable(d.bed[0], d.bed[1], e) ? '' : '・床不能踩'}${J.tried.has(e) ? '・在走' : ''}${J.full ? '・旁邊 ' + S.ents.filter(o => o !== e && !o.dead && Math.abs(o.x - e.x) + Math.abs(o.y - e.y) <= 2).map(o => [o.id, o.k, o.st, o.x, o.y, 'aw' + (o.aw || 0), 'ret' + (o.ret || 0), (DEF[o.def] || {}).n].join()).join('/') + '・你在 ' + P.x + ',' + P.y + '・' + J.state(e) : ''}）`;   // WHY=1 連身上的狀態一起印
    // 掛 n 拍；回這一段的結果
    J.stand = async (days, id) => {
      const R = { id, holds: {}, pops: {}, meals: 0, sleeps: 0, trouble: [], sick: [], hurt: [], stuck: {}, overlap: {}, oob: {}, wall: {}, home: {}, spam: [], maxHour: 0 };
      const t0 = S.t, end = t0 + days * 1440, run = {}, lastPos = new Map(); let e0 = 0, sv0 = 0;   // 人數、存檔從第一天結束算起（有些人第一個早上才來，例如破曉營）
      const arrs = {}; const snap = (tag) => { const walk = (o, path, dep) => { if (!o || typeof o !== 'object' || dep > 3) return; if (Array.isArray(o) || Object.keys(o).length >= 20) (arrs[path] || (arrs[path] = {}))[tag] = Array.isArray(o) ? o.length : Object.keys(o).length; for (const k in o) if (k[0] !== '_' && o[k] && typeof o[k] === 'object' && !(o[k] instanceof Uint8Array)) walk(o[k], path + '.' + (/^\d+$/.test(k) ? '#' : k), dep + 1); }; walk(S, 'S', 0); };
      J.logs = []; lvStatReset(); let beats = 0, held = 0, homeDay = -1, guard = 0;
      while (S.t < end && guard++ < days * 720 * 3) {
        LV_IN = performance.now();
        const w = lvWhy();
        if (w) { held++; J.solve(w, R); if (lvWhy()) { const w2 = lvWhy(); R.holds['解不掉：' + lvTag(w2)] = (R.holds['解不掉：' + lvTag(w2)] || 0) + 1; J.ours = 1; S.t += 2; J.ours = 0; } continue; }
        if (!sv0 && S.t >= t0 + 1440) { snap('a'); e0 = S.ents.filter(e => !e.dead).length; sv0 = serialize().length; }
        const hp0 = P.hp, mh0 = maxHp(), g0 = P.gold, inv0 = P.inv.reduce((a, it) => a + it.n, 0), wt0 = P.wanted || 0, L0 = J.logs.length;
        for (const e of S.ents) lastPos.set(e, K(e.x, e.y));
        J.tried.clear(); lvTick(); beats++;
        // 掛機出事：沒停下卻出了事
        const inv1 = P.inv.reduce((a, it) => a + it.n, 0), tr = [];
        if (S.over) tr.push('死了'); if (S.arrest) tr.push('被抓'); const dh = hp0 - P.hp - Math.max(0, mh0 - maxHp());   // 病讓生命上限降的那段不算
        if (dh > 1e-6) { if (dh >= mh0 * 0.2) tr.push('一拍掉了兩成以上的血 ' + dh.toFixed(1)); else R.hurt.push(`${hour()}:${String(S.t % 60).padStart(2, '0')} −${dh.toFixed(1)} ${J.logs.slice(L0).map(l => l[1]).join('／').slice(0, 50)}`); }   // 小傷：這一拍之後「掉血」那一條會停下（1A） if (P.gold < g0) tr.push('少了 ' + (g0 - P.gold) + ' 兩');
        if (inv1 < inv0) tr.push('少了 ' + (inv0 - inv1) + ' 件東西'); if ((P.wanted || 0) > wt0) tr.push('被通緝');
        for (const l of J.logs.slice(L0)) if (/得了|重症|染上|病/.test(l[1]) && /病|症|寒/.test(l[1])) R.sick.push(`${hour()}:${String(S.t % 60).padStart(2, '0')} ${l[1].slice(0, 40)}`);
        if (tr.length) { R.trouble.push(`${hour()}:${String(S.t % 60).padStart(2, '0')} ${tr.join('、')}｜${J.logs.slice(L0).map(l => l[1]).join('／').slice(0, 160)}`); J.calm(); }
        // 人：卡住、疊格、出界、進牆
        const at = new Map();
        for (const e of S.ents) {
          if (e.dead) continue; const k = K(e.x, e.y), nm = (DEF[e.def] && (DEF[e.def].n || DEF[e.def].name)) || e.def || e.mon || e.kind || e.id;
          if (!inb(e.x, e.y)) R.oob[nm] = 1;
          else { const o = OB[k]; if ((o >= O.WALL_H && o <= O.WALL_R) || o === O.DWALL || (e.k !== 'mon' && (GR[k] === G.DEEP))) R.wall[nm + '@' + e.x + ',' + e.y] = 1; }
          if (at.has(k)) R.overlap[nm + '＋' + at.get(k) + '@' + e.x + ',' + e.y] = (R.overlap[nm + '＋' + at.get(k) + '@' + e.x + ',' + e.y] || 0) + 1; else at.set(k, nm);
          if (k === K(P.x, P.y)) R.overlap[nm + '＋你'] = (R.overlap[nm + '＋你'] || 0) + 1;
          if (e.k === 'mon') continue;
          if (J.tried.has(e) && lastPos.get(e) === k) { run[e.id] = (run[e.id] || 0) + 2; if (run[e.id] >= 120) R.stuck[nm] = `${e.x},${e.y}→${e._pt !== undefined ? (e._pt % MW) + ',' + ((e._pt / MW) | 0) : '?'}` + J.whyHome(e, DEF[e.def]); }
          else run[e.id] = 0;
        }
        // 03:00、15:00：已經睡了兩小時以上的人在不在自己床上（通宵的節：月市、長夜火，正在節裡的族人不算）
        if ((hour() === 3 || hour() === 15) && day() * 24 + hour() !== homeDay) {
          homeDay = day() * 24 + hour(); const h = hour();
          // 毛民有人天好的夜裡睡在自己挑的樹下（race_life.js）：睡著、又在那棵樹下，算在床上
          for (const e of S.ents) { const d = DEF[e.def], fh = d ? folkHour(d) : h; if (e.dead || e.k !== 'npc' || e.follow || e.down || !d || !d.sleep || !d.bed || !inHours(fh, d.sleep) || !inHours((fh + 22) % 24, d.sleep) || e.awake > S.t || e.hurt >= day() || (e._wo && woNow() && FLX[woNow().id].night) || (e.st === 's' && e._wkr && e._wkr.tree && e._wkr.tree[0] === e.x && e._wkr.tree[1] === e.y)) continue; if (e.x !== d.bed[0] || e.y !== d.bed[1]) R.home[(d.n || e.def) + ` 在 ${e.x},${e.y} 床在 ${d.bed}` + J.whyHome(e, d)] = 1; }
        }
        if (beats % 120 === 0) await new Promise(r => setTimeout(r, 0));
      }
      if (!sv0) { snap('a'); e0 = S.ents.filter(e => !e.dead).length; sv0 = serialize().length; }
      // 訊息：每個遊戲小時幾句
      const per = {}; for (const [t, m] of J.logs) (per[(t / 60) | 0] || (per[(t / 60) | 0] = [])).push(m);
      for (const h in per) per[h] = per[h].filter((t, i, a) => !i || t !== a[i - 1]);   // 一樣的連續幾句，畫面上併成一句「×n」（hud2.js）
      for (const h in per) { R.maxHour = Math.max(R.maxHour, per[h].length); if (per[h].length > 6) R.spam.push(`第 ${(h / 24 | 0) + 1} 天 ${h % 24} 時 ${per[h].length} 句：${per[h].slice(0, 8).join('／').slice(0, 200)}`); }
      const cnt = {}; for (const [, m] of J.logs) { const k = m.replace(/\d+/g, '0'); cnt[k] = (cnt[k] || 0) + 1; }
      R.top = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => v + '×' + k.slice(0, 30));
      R.lines = J.logs.length; snap('b');
      R.grow = Object.entries(arrs).filter(([k, v]) => k !== 'S.log' && v.a !== undefined && v.b > v.a * 1.5 && v.b - v.a >= 30).map(([k, v]) => `${k} ${v.a}→${v.b}`);   // S.log 有上限（game.js log 留 90 條），洗版另外查
      R.days = +((S.t - t0) / 1440).toFixed(2); R.beats = beats; R.held = held; R.ents = [e0, S.ents.filter(e => !e.dead).length]; R.save = [sv0, serialize().length];
      const st = lvStat(); R.ms = +st.avg.toFixed(2); R.msMax = +st.max.toFixed(1); R.pop = S.ents.filter(e => !e.dead && e.k !== 'mon').length;
      return R;
    };
  });

  const ALL = await p.evaluate(() => ['town', 'house'].concat(Object.keys(MAPS).filter(k => MAPS[k].out), ['guyao', 'jiku', 'tomb', 'rift']));
  const LIST = ONLY.length ? ALL.filter(k => ONLY.includes(k)) : ALL;

  /* ---------- 零、床位：每張戶外圖、有床要睡的人——床不在牆裡、從白天的位置走得到、同時睡的兩個人不搶一張床 ---------- */
  const beds = await p.evaluate((L) => {
    const bad = [], hrs = (s) => { const o = new Set(); for (let h = 0; h < 24; h++) if (inHours(h, s)) o.add(h); return o; };
    for (const m of Object.keys(MAPS).filter(k => MAPS[k].out && (!L.length || L.includes(k) || (k === 'wild' && L.some(x => x === 'town' || x === 'house'))))) {
      gotoMap(m, ...(MAPS[m].entry || [GATE_X, TOWN[3] + 1]));
      const ids = new Set(S.ents.filter(e => e.k === 'npc').map(e => e.def)), used = {};
      for (const d of Object.values(DEF)) {
        if (!d.bed || !d.sleep || !d.pos || !(ids.has(d.id) || d.map === m)) continue;
        const k = K(d.bed[0], d.bed[1]), e = { k: 'npc', def: d.id, x: d.pos[0], y: d.pos[1], _bed: k };
        if (!passable(d.bed[0], d.bed[1], e)) bad.push(`${m} ${d.n} 的床 ${d.bed} 是擋路的東西`);
        else if (!(d.pos[0] === d.bed[0] && d.pos[1] === d.bed[1]) && !findPath(e, d.pos[0], d.pos[1], d.bed[0], d.bed[1], 20000)) bad.push(`${m} ${d.n} 從 ${d.pos} 走不到床 ${d.bed}`);
        for (const o of used[k] || []) { const a = hrs(d.sleep); if ([...hrs(o.sleep)].some(h => a.has(h))) bad.push(`${m} ${d.n} 跟 ${o.n} 同時睡一張床 ${d.bed}`); }
        (used[k] || (used[k] = [])).push(d);
      }
    }
    gotoMap('wild', GATE_X, TOWN[3] + 1); return bad;
  }, ONLY);
  // 大賽的站位（等上場、圍觀）不能是擋路的東西
  beds.push(...await p.evaluate(() => { const bad = []; if (typeof CUP_IDS === 'undefined') return bad; for (const id of CUP_IDS) { const D = CUP[id]; if (!MAPS[D.map]) continue; gotoMap(D.map, ...(MAPS[D.map].entry || [GATE_X, TOWN[3] + 1])); for (const [x, y] of D.wait.concat(D.crowd.map(c => [c[0], c[1]]))) if (!passable(x, y)) bad.push(`${D.n}的站位 ${x},${y} 是擋路的東西`); } gotoMap('wild', GATE_X, TOWN[3] + 1); return bad; }));
  console.log('床位：' + (beds.length ? beds.join('；') : '都對'));
  ok(!beds.length, '有人回不了床');

  /* ---------- 一、全區掛機 ---------- */
  const rows = [];
  for (const id of LIST) {
    const n0 = errs.length;
    const got = await p.evaluate((id) => { try { return __j.go(id); } catch (e) { return 'ERR ' + e.message; } }, id);
    const R = await p.evaluate(([d, id]) => __j.stand(d, id), [DAYS, id]);
    R.got = got + (id === 'house' ? '（' + await p.evaluate(() => __j.house) + '）' : ''); R.errs = errs.length - n0; rows.push(R);
    const n = (o) => Object.keys(o).length;
    console.log(`${id.padEnd(9)} ${String(R.got).slice(0, 18).padEnd(18)} ${R.days} 天 ${R.beats} 拍 停 ${R.held}｜卡 ${n(R.stuck)} 疊 ${n(R.overlap)} 出界 ${n(R.oob) + n(R.wall)} 沒回家 ${n(R.home)}｜訊息 ${R.lines} 句、一小時最多 ${R.maxHour}｜出事 ${R.trouble.length}｜人 ${R.ents.join('→')} 存檔 ${(R.save[0] / 1024).toFixed(0)}→${(R.save[1] / 1024).toFixed(0)}K｜一拍 ${R.ms} ms（最慢 ${R.msMax}）｜吃 ${R.meals} 睡 ${R.sleeps}｜停：${JSON.stringify(R.holds)}`);
    for (const [k, v] of [['卡住', R.stuck], ['疊格', R.overlap], ['出界', R.oob], ['進牆', R.wall], ['沒回家', R.home]]) if (n(v)) console.log(`    ${k}：${Object.entries(v).slice(0, 6).map(([a, b]) => b === 1 ? a : a + ' ' + b).join('；')}`);
    for (const s of R.spam.slice(0, 3)) console.log('    洗版：' + s);
    for (const s of R.trouble.slice(0, 4)) console.log('    出事：' + s);
    if (R.grow.length) console.log('    一直長：' + R.grow.join('、'));
    if (R.hurt.length) console.log('    小傷（掉血那一條擋下，只記錄）：' + R.hurt.length + ' 次：' + R.hurt.slice(0, 2).join('／'));
    if (n(R.pops)) console.log('    自己冒出來的對話（世界鐘停在「對話」，只記錄）：' + Object.keys(R.pops).join('、'));
    if (R.sick.length) console.log('    病（只記錄）：' + R.sick.slice(0, 3).join('／'));
    console.log('    最多的訊息：' + R.top.join('｜'));
    ok(R.days >= DAYS - 0.01, `${id} 時間沒走完（${R.days} 天）`);
    ok(!R.errs, `${id} 有例外`);
    ok(!n(R.stuck), `${id} 有人卡住：${Object.keys(R.stuck).join('、')}`);
    ok(!n(R.oob) && !n(R.wall), `${id} 有人走出地圖或卡在牆裡`);
    ok(!n(R.overlap), `${id} 有人疊在同一格`);
    ok(!n(R.home), `${id} 半夜有人沒回到床上：${Object.keys(R.home).slice(0, 4).join('、')}`);
    ok(!R.spam.length, `${id} 訊息列洗版`);
    ok(!R.trouble.length, `${id} 掛機出事`);
    ok(!Object.keys(R.pops).some(k => /^面板/.test(k)), `${id} 掛機時自己跳出面板：${Object.keys(R.pops).join('、')}`);
    ok(!R.grow.length && R.ents[1] <= R.ents[0] * 1.3 + 8 && R.save[1] <= R.save[0] * 1.3 + 30 * 1024, `${id} 東西一直長：${R.grow.join('、')} 人 ${R.ents} 存檔 ${R.save}`);
  }
  if (rows.length > 3 || ONLY.length) {   // 人最多的圖：一拍平均不超過 8 毫秒。量主執行緒的 CPU 時間（cpulib.js）：牆上時鐘在負載 18 時把 5–6 毫秒量成 12，跟程式快慢無關
    const big = rows.slice().sort((a, b) => b.pop - a.pop)[0], cpu = await require('./cpulib')(p), L = [];
    await p.evaluate((id) => { __j.go(id); for (let i = 0; i < 10; i++) lvTick(); }, big.id);
    // 核心被別的程式分走時同一段程式的 CPU 時間也會變長（負載 10 時約 2.6 倍），所以同一輪裡交錯量一段固定的活（整張圖找路 60 次），照它換算回閒機的毫秒
    const md = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1], B = [];
    for (let k = 0; k < 7; k++) {
      L.push(await cpu(() => { for (let i = 0; i < 60; i++) { LV_IN = performance.now(); if (lvWhy()) __j.calm(); lvTick(); } }) / 60);
      B.push(await cpu(() => { for (let i = 0; i < 60; i++) findPath(null, P.x, P.y, 0, 0, MW * MH); }) / 60);
    }
    const raw = md(L), ref = md(B), ms = +(raw * Math.min(1, REF_IDLE / ref)).toFixed(2); console.log(`量到 ${raw.toFixed(2)} ms，同時的基準 ${ref.toFixed(3)} ms（閒機 ${REF_IDLE}）`);
    console.log(`人最多的圖 ${big.id}（${big.pop} 人）一拍平均 ${ms} ms（主執行緒；連人帶畫面資料更新）`);
    ok(ms <= MS_MAX, `人最多的圖 ${big.id} 一拍平均 ${ms} ms 超過 ${MS_MAX}`);
  }

  /* ---------- 二、平衡與 HUD 輕畫、餓了按一下鍵照走、比武與點卯 ---------- */
  const B = await p.evaluate(() => {
    const out = {}; __j.go('town');
    // 站著（世界鐘的拍）跟自己走路推的時間：同樣 4 遊戲小時，飽食、疲累各掉多少
    const run = (f) => { __j.calm(); P.sat = 90; P.fat = 10; const s = P.sat, fa = P.fat; for (let i = 0; i < 120; i++) { LV_IN = performance.now(); if (lvWhy()) __j.calm(), P.sat = Math.max(P.sat, 30); f(); } return [+(s - P.sat).toFixed(2), +(P.fat - fa).toFixed(2)]; };
    S.t = Math.floor(S.t / 1440) * 1440 + 600;
    out.stand = run(() => lvTick()); out.walk = run(() => passTime(2, {}));
    // HUD 輕畫：一拍裡技能列不重建
    let n = 0; const R0 = renderSkillBar; renderSkillBar = function () { n++; return R0.apply(this, arguments); };
    for (let i = 0; i < 30; i++) lvTick(); renderSkillBar = R0; out.bar = n;
    return out;
  });
  console.log('站 4 小時（飽食、疲累）', JSON.stringify(B.stand), '自己走 4 小時', JSON.stringify(B.walk), '30 拍裡技能列重畫', B.bar, '次');
  ok(Math.abs(B.stand[0] - B.walk[0] / 2) < 0.3 && B.stand[1] < B.walk[1] * 0.6, '站著的消耗不是走動的一半 ' + JSON.stringify(B));
  ok(B.bar <= 3, '世界鐘的拍裡技能列還是每拍重畫 ' + B.bar);

  // 餓了：停下說一句；真的按一下鍵就照走；掉血時再停；吃了東西忘掉
  await p.evaluate(() => { __j.calm(); P.sat = 0.15; LV_IN = performance.now(); });
  ok(await p.waitForFunction(() => /^餓了/.test(LV_WHY), null, { timeout: 10000 }).then(() => true, () => false), '餓到門檻沒停');
  await p.keyboard.press('Shift');
  const hg = await p.evaluate(() => { const t = S.t, w = lvWhy(); return { w, t }; });
  ok(!/^餓了/.test(hg.w), '按了鍵還停在餓了 ' + hg.w);
  ok(await p.waitForFunction(() => /^掉血/.test(LV_WHY) || P.sat <= 0, null, { timeout: 15000 }).then(() => true, () => false), '按了鍵之後時間沒走');
  const hg2 = await p.evaluate(() => { for (let i = 0; i < 3; i++) { LV_IN = performance.now(); if (!lvWhy()) lvTick(); } return { w: lvWhy(), sat: P.sat }; });
  ok(/^掉血/.test(hg2.w), '真的斷糧掉血時沒再停 ' + JSON.stringify(hg2));
  ok(await p.evaluate(() => { P.sat = 60; LV_HURT = 0; lvWhy(); P.sat = 0.15; return /^餓了/.test(lvWhy()); }), '吃過東西再餓，沒再停');
  await p.evaluate(() => __j.calm());

  // 比武：主持等你進圈時停；站著等不會因為時間走而被判棄權；進了圈就不再停
  const tn = await p.evaluate(() => {
    const r = {}; __j.calm(); S.t = 48 * 1440 + 600; gotoMap('guandao', 71, 19); __j.calm(); passTime(2, { safe: 1 }); P.gold = 100;
    tnPrelim(); const f = tnFight(); r.f = !!f && f.kind;
    const t0 = S.t; let held = 0; for (let i = 0; i < 40; i++) { LV_IN = performance.now(); const w = lvWhy(); if (/^比武/.test(w)) { held++; continue; } lvTick(); }
    r.held = held; r.dt = S.t - t0; r.still = !!tnFight() && !tnFight().on;
    const c = TN.ring; P.x = c[0] - 1; P.y = c[1]; passTime(2, { safe: 1 }); r.after = lvWhy(); r.on = !!tnFight() && tnFight().on;
    tnFightEnd(); return r;
  });
  console.log('比武', JSON.stringify(tn));
  ok(tn.f === 'pre' && tn.held === 40 && tn.dt === 0 && tn.still, '主持等你進圈時世界鐘沒停、或站著被判棄權 ' + JSON.stringify(tn));
  ok(tn.on && !/^比武/.test(tn.after), '進了圈還停在比武 ' + JSON.stringify(tn));

  // 點卯：當值日 06:00 前照走、06:00–08:00 沒點卯就停、點了就照走
  const ml = await p.evaluate(() => {
    const r = {}; __j.go('town'); S.mil = { rank: 1, svc: 1, f: 'dawn', since: mDay(), termStart: mDay(), payNext: mDay() + 99 }; const X = milS(); const d = nextDuty(); r.d = d;
    S.t = (d - 1) * 1440 + 5 * 60 + 40; const ws = [];
    for (let i = 0; i < 20; i++) { LV_IN = performance.now(); const w = lvWhy(); if (w) { ws.push(hour() + ':' + String(S.t % 60).padStart(2, '0') + ' ' + lvTag(w)); if (/^點卯/.test(w)) break; __j.calm(); continue; } lvTick(); }
    r.first = ws.find(w => /點卯/.test(w)) || ''; r.ws = ws;
    X.roll[mDay()] = 1; r.after = lvTag(lvWhy());
    S.mil = undefined; return r;
  });
  console.log('點卯', JSON.stringify(ml));
  ok(/^6:00 點卯/.test(ml.first), '當值日 06:00 沒停在點卯 ' + JSON.stringify(ml));
  ok(ml.after !== '點卯', '點過卯了還停 ' + JSON.stringify(ml));

  // 睡一覺（一次跳一大段）：醒來時小標對、世界鐘接著走、沒在睡的中間多走拍
  const sl = await p.evaluate(async () => {
    __j.go('town'); S.t = Math.floor(S.t / 1440) * 1440 + 1320; P.fat = 70; LV_IN = performance.now();
    const n0 = lvStat().n; sleepUntilMorning(); const r = { h: hour(), beats: lvStat().n - n0 };
    await new Promise(res => setTimeout(res, 400)); LV_IN = performance.now();
    const t = S.t; await new Promise(res => setTimeout(res, 2600));
    r.why = LV_WHY; r.dt = S.t - t; r.badge = document.querySelector('#lvseg .lvt') ? document.querySelector('#lvseg .lvt').textContent : '?'; return r;
  });
  console.log('睡覺', JSON.stringify(sl));
  ok(sl.h === 6 && sl.beats === 0 && sl.dt >= 2 && !sl.badge, '睡醒後世界鐘不對 ' + JSON.stringify(sl));

  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  if (errs.length) fails.push('頁面錯誤');
  await b.close();
  console.log(fails.length ? `live_soak FAIL ${fails.length} 條（${((Date.now() - t0) / 1000).toFixed(0)} 秒）` : `live_soak ok（${((Date.now() - t0) / 1000).toFixed(0)} 秒）`);
  process.exit(fails.length ? 1 : 0);
})();
