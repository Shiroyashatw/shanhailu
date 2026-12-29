// V2-N3 人跟人（第 51 批）：node v2/tests/folkmeet.js
// 一天裡有招呼有聊天、都不超過上限；有嫌隙的不聊；鎮上有動靜時 3–5 個常駐的人去看、打架旁邊沒有孩子；鎮民互換位置少一半以上；
// 不堵門；窄道裡先讓玩家；一搭一唱挑正在聊的；怪與同伴的走法跟關掉時逐拍相同；WH_OFF 整支關掉；記號不進存檔
const { chromium } = require('playwright');
const assert = require('assert');
(async () => {
  const b = await chromium.launch(), errs = [];
  const open = async () => {
    const p = await b.newPage({ viewport: { width: 1280, height: 800 } }); p.setDefaultTimeout(600000);
    await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; window.STIR_OFF = true; window.EVT_OFF = true; window.CHAT_OFF = 1; window.LV_OFF1 = 1;
      let s = 4242; window.SEED = (n) => { s = n; }; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; });
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
    await p.goto('file://' + require('path').resolve(__dirname, '../index.html'));
    await p.waitForFunction(() => typeof S !== 'undefined' && S && P && typeof whmTick === 'function');
    await p.evaluate(() => {
      LV_PAUSE = 1; save = () => {}; newGame(); closePanel(); S.seed = 12345; window.WX_FORCE = { kind: 'clear', event: null };
      window.T = {
        free(ax, ay) { for (let r = 0; r < 40; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const x = ax + dx, y = ay + dy; if (Math.max(Math.abs(dx), Math.abs(dy)) === r && inb(x, y) && passable(x, y) && !entAt(x, y) && BIN[K(x, y)] < 0 && OB[K(x, y)] !== O.DOOR) { P.x = x; P.y = y; return; } } },
        go(m, t) { if (m !== mapId()) { if (mapId() !== 'wild') gotoMap('wild', GATE_X, TOWN[3] + 1); const r = MAPS[m].town.rect || TOWN; if (m !== 'wild') gotoMap(m, (r[0] + r[2]) >> 1, (r[1] + r[3]) >> 1); }
          const r = MAPS[m].town.rect || TOWN; T.free((r[0] + r[2]) >> 1, (r[1] + r[3]) >> 1); closePanel(); S.t = t; npcSync(); },
        step(n) { for (let i = 0; i < (n || 1); i++) { P.hp = maxHp(); P.sat = 80; P.fat = 0; P.cold = 0; S.arrest = null; if (PANEL) closePanel(); if (HEAD) headClose(); passTime(2, { safe: 1 }); npcSync(); } },
        ent: (id) => S.ents.find(e => e.def === id && !e.dead)
      };
    });
    return p;
  };
  /* 一天：鎮西，開與關 */
  const dayRun = async (off) => {
    const p = await open();
    const r = await p.evaluate((off) => {
      window.WH_OFF = off; T.go('zhenxi', 4 * 1440 + 300); T.step(30);
      const o = { sw: 0, hi: 0, talk: 0, badFeud: 0, far: 0, door: [] }, tn = {}, hn = {}, s0 = swapEnt, seen = new Set(), dr = new Map();
      swapEnt = (a, b) => { if (a !== P && b !== P) o.sw++; return s0(a, b); };
      for (let i = 0; i < 720; i++) {
        const pre = new Map(S.ents.map(e => [e, K(e.x, e.y)])); T.step();
        for (const [k, q] of WHM_PR) if (q.t === S.t && !seen.has(k + q.t)) { seen.add(k + q.t); o.hi++; hn[k + q.d] = (hn[k + q.d] || 0) + 1; }
        for (const e of S.ents) {
          if (e.k !== 'npc' || e.dead) continue; const k = K(e.x, e.y);
          if (e._whC && !seen.has(e._whC)) { seen.add(e._whC); (tn[e.def] || (tn[e.def] = [])).push(S.t); if (whmRel(e, e._whC.w) === 'feud') o.badFeud++; if (mdist(e, e._whC.w) !== 1) o.far++; }
          const door = OB[k] === O.DOOR || (BIN[k] < 0 && DIRS.some(([dx, dy]) => inb(e.x + dx, e.y + dy) && OB[K(e.x + dx, e.y + dy)] === O.DOOR));
          if (door && pre.get(e) === k) { const n = (dr.get(e) || 0) + 2; dr.set(e, n); if (n === 20) o.door.push(DEF[e.def].n); } else dr.set(e, 0);
        }
      }
      swapEnt = s0; o.talk = Object.values(tn).reduce((a, l) => a + l.length, 0) / 2; o.gap = Math.min(...Object.values(tn).flatMap(l => l.slice(1).map((t, i) => t - l[i])), 1e9); o.hiMax = Math.max(0, ...Object.values(hn));
      o.ser = /"_wh/.test(serialize()); return o;
    }, off);
    await p.close(); return r;
  };
  const on = await dayRun(0), off = await dayRun(1); console.log('開', JSON.stringify(on)); console.log('關', JSON.stringify(off));
  assert.ok(on.hi >= 10 && on.talk >= 3, '一天裡招呼、聊天太少'); assert.ok(on.hiMax <= 2, '同一對一天點頭超過兩次');
  assert.ok(on.gap >= 120, '同一個人兩小時內聊了兩次'); assert.strictEqual(on.badFeud, 0, '有嫌隙的聊起來了');
  assert.ok(on.sw * 2 <= off.sw, `換位沒有少一半 ${off.sw} → ${on.sw}`); assert.ok(on.door.length <= 1, '還有人堵門 ' + on.door);
  assert.strictEqual(on.ser, false, '記號進了存檔'); assert.ok(off.hi === 0 && off.talk === 0, 'WH_OFF 沒關掉');

  const p = await open();
  /* 圍觀：灰窯廣場打架；兩小時內 3–5 個人到場 */
  const w = await p.evaluate(() => {
    T.go('wild', 6 * 1440 + 660); T.step(5); const ev = stirStart('brawl'); ev.d.now = 1; const got = new Set(); let kid = 0, near = 0, shop = 0, max = 0;
    for (let i = 0; i < 60; i++) {
      T.step(); const c = S.ents.filter(e => e.sev === ev.key && e.sr === 'brawl'), W = S.ents.filter(e => e._whW && e._whW.n < 0 && e.x === e._whW.x && e.y === e._whW.y);
      max = Math.max(max, W.length); for (const e of W) { got.add(e.def); if (childIs(e)) kid++; if (DEF[e.def].shop) shop++; if (whmFronts()[K(e.x, e.y)] || c.some(q => mdist(q, e) < 2)) near++; }
      if (i > 40) for (const e of S.ents) if (childIs(e) && c.some(q => mdist(q, e) <= 3)) kid++;
    }
    stirEnd(ev, 'ok'); T.step(8); return { got: [...got], max, kid, shop, near, left: S.ents.filter(e => e._whW).length };
  });
  console.log('圍觀', JSON.stringify(w));
  assert.ok(w.got.length >= 3 && w.got.length <= 5, '到場的人數不對'); assert.deepStrictEqual([w.kid, w.shop, w.near, w.left], [0, 0, 0, 0]);

  /* 擺兩個人：聊、有嫌隙、孤僻；一搭一唱挑他們；讓玩家先過 */
  const c = await p.evaluate(() => {
    T.go('wild', 7 * 1440 + 600); T.step(); const keep = S.ents.filter(e => e.k === 'npc' && !e.sev && !childIs(e) && !DEF[e.def].guard && !DEF[e.def].shop && DEF[e.def].sched).slice(0, 2), out = {}; S.ents = keep; const [a, b] = keep, A = DEF[a.def], B = DEF[b.def];
    // 一塊 7×7 的空地
    let at = null; for (let y = 5; y < MH - 12 && !at; y++) for (let x = 5; x < MW - 12 && !at; x++) { let q = 1; for (let j = 0; j < 7 && q; j++) for (let i = 0; i < 7 && q; i++) if (!passable(x + i, y + j) || OB[K(x + i, y + j)] || BIN[K(x + i, y + j)] >= 0) q = 0; if (q) at = [x + 3, y + 3]; }
    const put = () => { for (const e of keep) for (const k in e) if (k.startsWith('_')) delete e[k]; for (const [e, x] of [[a, at[0]], [b, at[0] + 1]]) { e.x = x; e.y = at[1]; e.st = 'n'; e.hurt = 0; } for (const d of [A, B]) { d.sched = [[0, at[0], at[1], 2]]; d.sleep = null; } WHM_PR.clear(); P.x = at[0]; P.y = at[1] + 3; };
    Object.assign(A, { temper: 'frank', hobby: 'crowd' }); Object.assign(B, { temper: 'mild', hobby: 'crowd' });
    const an = anchorOf; anchorOf = (d) => d.sched[0]; const rel = (r) => WHM_RL.set(whmKey(a, b), r);
    let talk = 0, stay = 1; for (let i = 0; i < 12; i++) { put(); rel('near'); S.t += 120; T.step(); if (a._whC) { talk++; const x = a.x; T.step(2); if (a.x !== x || mdist(a, b) !== 1 || a.fx * (b.x - a.x) < 0) stay = 0; } } out.talk = talk; out.stay = stay;
    put(); rel('near'); for (let i = 0; i < 20 && !a._whC; i++) { put(); rel('near'); S.t += 120; T.step(); } out.pair = whmPair([a, b]) !== null && whmPair([a]) === null;
    let feud = 0, away = 0; for (let i = 0; i < 12; i++) { put(); rel('feud'); S.t += 120; T.step(); if (a._whC) feud++; if (a.fx === -1 && b.fx === 1) away++; } out.feud = feud; out.away = away;
    let lone = 0, moved = 0; A.hobby = 'loner'; for (let i = 0; i < 12; i++) { put(); rel(''); S.t += 120; T.step(); if (a._whC) lone++; if (mdist(a, b) > 1) moved++; } out.lone = lone; out.moved = moved; A.hobby = 'crowd';
    // 門口：玩家朝站在門口的閒人走，他先讓開
    let yl = 0, n = 0; S.ents = [a]; const F = whmFronts();
    for (let k = 0; k < MW * MH && n < 6; k++) { const x = k % MW, y = (k / MW) | 0; if (OB[k] !== O.DOOR || !F[k + MW] || !passable(x, y + 1) || !passable(x, y + 2) || !passable(x, y + 3) || !passable(x + 1, y + 1)) continue; n++; S.ents = [a]; put(); A.sched = [[0, x, y + 1, 2]]; a.x = x; a.y = y + 1; P.x = x; P.y = y + 3; P.face = [0, -1]; WHM_PX = -1; T.step(); if (a.x !== x || a.y !== y + 1) yl++; }
    out.yl = [yl, n]; anchorOf = an; return out;
  });
  console.log('兩個人', JSON.stringify(c));
  assert.ok(c.talk >= 8 && c.stay, '聊不起來或站不住'); assert.ok(c.pair, '一搭一唱沒挑到正在聊的'); assert.ok(c.feud === 0 && c.away === 12, '有嫌隙的沒別過頭'); assert.ok(c.lone === 0 && c.moved >= 8, '孤僻的沒避開'); assert.ok(c.yl[1] >= 3 && c.yl[0] === c.yl[1], '沒有先讓玩家');
  await p.close();

  /* 主事的人站在城門外（渡陰「車隊堵關」，V2-O3）：大人會出來看，孩子不去 */
  { const p = await open(); const j = await p.evaluate(() => {
    T.go('guandao', 6 * 1440 + 600); const ev = stirStart('xp_jam'), w = new Set(); let kid = 0; if (!ev) return null;
    for (let i = 0; i < 90; i++) { S.ents = S.ents.filter(e => e.k !== 'mon'); T.step(); for (const e of S.ents) if (e._whW && e._whW.s.k === ev.key && e._whW.n < 0) { w.add(e.def); if (childIs(e)) kid++; } }
    return [w.size, kid]; }); console.log('車隊堵關', JSON.stringify(j)); assert.ok(j && j[0] >= 1 && j[0] <= 5 && !j[1], '車隊堵關沒人看或有孩子 ' + j); await p.close(); }

  /* 怪與同伴：開關各走 60 拍，位置逐拍相同（別的鎮民不動：他們擲骰的次數本來就不同） */
  const mons = async (off) => {
    const p = await open(); const r = await p.evaluate((off) => {
      window.WH_OFF = off; T.go('wild', 5 * 1440 + 660); P.x = GATE_X; P.y = TOWN[3] + 14; T.free(P.x, P.y); if (S.pw) S.pw.list = [];
      const f = S.ents.find(e => e.def === 'np_miner'); f.follow = 1; f.x = P.x + 3; f.y = P.y; S.ents = [f]; for (let i = 0; i < 5; i++) { const e = mkMon('wolf', 0, 0, 'wt' + i); placeNear(e, P.x - 7 + i, P.y + 6); e.hx = e.x; e.hy = e.y; S.ents.push(e); }
      SEED(99); const out = []; const keep = S.ents.slice(), nt = npcTurn; npcTurn = (e) => (keep.includes(e) ? nt(e) : undefined); for (let i = 0; i < 60; i++) { P.hp = maxHp(); passTime(2, { safe: 1 }); out.push(keep.map(e => e.x + ',' + e.y).join(' ')); } return out;
    }, off); await p.close(); return r;
  };
  const m1 = await mons(0), m2 = await mons(1); assert.deepStrictEqual(m1, m2, '怪或同伴的走法變了'); assert.ok(new Set(m1).size > 5, '怪沒有在走，比不出來');
  await b.close(); assert.deepStrictEqual(errs, [], '頁面錯誤 ' + errs.slice(0, 3).join(' | ')); console.log('folkmeet ok');
})().catch(e => { console.error(e); process.exit(1); });
