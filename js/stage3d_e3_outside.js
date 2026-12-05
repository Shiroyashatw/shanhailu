/* 《山海錄》layout80（只在 ?art=3e、80×96 佈局；&lay=44 不生效）：灰窯城外 8 個採集點。
 * 依據：docs/handoff/layout80/ask-dev-gather.txt（mumi 11:42 定版）、town-v2-80x96.json gather_zones／interactables（kind gather）。
 * ・每點每個曆日 1 次（S.gtown.day 換日＝00:00 重設）；徒手可採；互動距離 2 格（超過先走到互動格）；夜間可採、不設伏擊。
 * ・耗時是短互動的遊戲分（clock.advance：世界 1× 推進，1 遊戲分＝1.6 現實秒），不是荒野的 1–2 小時。
 * ・採集不是偷竊：不呼叫 LAW／crime、不進待證、不開 G2。窯場柴（gd12:wood）、稅卡營地柴（gd11:wood）不在這裡。 */
'use strict';

(function () {
  const L3 = window.SHL_LOCAL3D, X = L3 && L3._x, SD = window.SHL_STAGE3D_DATA;
  if (!X || !X.E3 || !SD || !SD.AREA.huiyao.lay80 || !X.v2 || !X.move) return;
  const A = SD.AREA.huiyao, LY = A.lay44, G = () => window.SHL, K = () => window.SHL && window.SHL._k, D = () => window.SHL_DATA;
  const PTS = (LY.gather_zones || []).flatMap((z) => z.gather_points || []);
  // 定版數值（ask-dev-gather.txt 表）：min＝遊戲分；fat＝疲勞；石有礦鎬 ×0.85（CD.FORGE_N.pickaxeFat）
  const RULE = {
    herb: { min: 2, fat: 1, verb: '採得' },
    tree: { min: 3, fat: 1, wood: [1, 2], verb: '砍得' },
    brush: { min: 2, fat: 1, wood: [2, 3], verb: '撿得' },
    rock: { min: 4, fat: 2, verb: '敲得' },
  };
  const C3 = () => { const C = X.cur(); return C && C.W && C.W.a === 'huiyao' && C.W.A.lay80 && C.S.scene === 'town' && C.S.loc === 'huiyao' ? C : null; };
  let busy = null;

  const dayOf = (t) => Math.floor(t / 1440);
  function st() { const S = K().S; if (!S.gtown || S.gtown.day !== dayOf(S.t)) S.gtown = { day: dayOf(S.t), done: {} }; return S.gtown; }   // 換日（00:00）＝重設
  const left = (id) => (st().done[id] ? 0 : 1);

  // 疲勞：v2 的小數累加器（S.frac，game.js D12）接住 1.7 的 0.7，下一次 passTime 照常四捨五入
  function addFat(f) {
    const S = K().S, tot = S.fat + ((S.frac && S.frac.fat) || 0) + f, v = Math.max(0, Math.min(100, tot));
    S.fat = Math.round(v); S.frac = Object.assign({ food: 0 }, S.frac, { fat: v - S.fat });
  }
  function fatOf(p) { const r = RULE[p.kind]; return p.kind === 'rock' && K().countItem('pickaxe') > 0 ? r.fat * window.SHL_CRAFT_DATA.FORGE_N.pickaxeFat : r.fat; }

  // 結算（時間走完才給）：產出、疲勞、日誌
  function yieldOf(p) {
    const k = K(), S = k.S, r = RULE[p.kind], got = [], wet = D().WX.PRECIP.includes(k.weatherAt());
    if (p.kind === 'herb') got.push(k.gradeItem('herb_zx', 1));   // 品級沿用既有採藥擲骰
    if (p.kind === 'rock') got.push({ k: 'ore_fe', n: 1 });
    if (r.wood) got.push({ k: wet ? 'wood_wet' : 'wood', n: k.ri(r.wood[0], r.wood[1]) });   // 各 1/2；雨雪 100% 濕柴
    if (p.id === 'hy_g_tree_old') got.push({ k: 'bark', n: 1 });
    let lost = 0; got.forEach((it) => { lost += k.addItem(it); });
    addFat(fatOf(p)); st().done[p.id] = 1;
    k.log(r.verb + got.map((it) => D().ITEMS[it.k].name + ' ×' + it.n).join('、') + (lost ? '，行囊滿，' + lost + ' 份落在地面' : '') + '。');
    return got;
  }

  // 採：已採盡＝只提示、不耗時；行囊完全放不下＝不採（同既有採集預檢）
  function take(id) {
    const p = PTS.find((q) => q.id === id), k = K(); if (!p || !k || busy) return { ok: false, why: busy ? 'busy' : 'none' };
    if (!left(id)) { k.log(p.name + '今天已採盡。', 'bad'); k.emit(); return { ok: false, why: 'done' }; }
    const first = p.kind === 'herb' ? { k: 'herb_zx', n: 1 } : p.kind === 'rock' ? { k: 'ore_fe', n: 1 } : { k: 'wood', n: 1 };
    if (!k.canAdd(first)) { k.log('行囊滿了，放不下。', 'bad'); k.emit(); return { ok: false, why: 'full' }; }
    busy = { id, t0: performance.now() };
    X.v2.clock.advance(RULE[p.kind].min * 60, () => { busy = null; const got = yieldOf(p); k.commit(); out.last = { id, got }; });
    return { ok: true };
  }
  // 點：2 格內直接採；超過先走到互動格（approach）再採
  function go(id) {
    const C = C3(), p = PTS.find((q) => q.id === id); if (!C || !p) return false;
    const c = X.move.pcCell(), a = p.approach, near = Math.max(Math.abs(c[0] - a[0]), Math.abs(c[1] - a[1])) <= 2;
    if (near) return take(id).ok;
    return !!X.move.goTo([a], { dest: a, intent: { text: '採集' }, then: () => take(id) });
  }

  // 點擊框：每個點一個 DOM 框（蓋在物件的螢幕矩形上；跟著鏡頭 --cx／--cy 平移）
  X.onLayout.push((C) => {
    if (!C3()) return; const W = C.W, el = C.el;
    PTS.forEach((p) => {
      let e = el.querySelector('[data-testid="gather-' + p.id + '"]');
      if (!e) { e = document.createElement('div'); e.className = 'e3g'; e.setAttribute('data-testid', 'gather-' + p.id); e.dataset.v = p.id; e.addEventListener('pointerdown', (ev) => { if (ev.button !== 0) return; ev.preventDefault(); ev.stopPropagation(); go(p.id); }); el.appendChild(e); }
      const f = p.footprint, x0 = f.c0 - A.gO[0], z0 = f.r0 - A.gO[1], r = X.rectOf(W, [x0, 0, z0, x0 + f.w, Math.max(0.6, p.height), z0 + f.d]);
      X.box(e, r.x - 4, r.y - 4, r.w + 8, r.h + 8); e.title = p.name + (left(p.id) ? '' : '（今天已採盡）'); e.classList.toggle('done', !left(p.id));
    });
  });

  // A6（loc-gd11-v0.1）：從地圖趕路進灰窯＝穿過稅卡進場；風味、已存檔、旅行時間三行分開顯示（不拼成一句），4 秒後淡出
  // 鎮上 DOM 每次 emit 重畫，橫幅在顯示期間每次 layout 補回去
  let seen = null, A6 = null;
  X.onLayout.push((C) => {
    if (!C3()) return; const H = K().HOOKS, T = H && H.lastTrip; if (seen === null) seen = T ? T.n : 0;
    if (T && T.n !== seen && T.to === 'huiyao' && T.from !== 'huiyao') {
      seen = T.n; const S6 = D().STR_A6, fmt = (s, o) => s.replace(/\{(\w+)\}/g, (m, k) => (o[k] === undefined ? m : o[k]));
      A6 = { t0: performance.now(), lines: [['a6-flavor', S6['gd11.enter_flavor']], ['a6-save', S6['sys.autosave']], ['a6-travel', fmt(S6['sys.travel_time'], { from: T.fromName, via: T.via, t: T.hours, to: D().NODES[T.to].name })]] };
      setTimeout(() => X.redraw && X.redraw(), 4000); setTimeout(() => { A6 = null; const e = document.querySelector('[data-testid=a6-enter]'); if (e) e.remove(); }, 4600);
    }
    if (!A6 || C.el.querySelector('[data-testid=a6-enter]')) return;
    const e = document.createElement('div'); e.className = 'e3a6' + (performance.now() - A6.t0 > 4000 ? ' out' : ''); e.setAttribute('data-testid', 'a6-enter');
    A6.lines.forEach(([id, t]) => { const d = document.createElement('div'); d.setAttribute('data-testid', id); d.className = id; d.textContent = t; e.appendChild(d); });
    C.el.appendChild(e); setTimeout(() => e.classList.add('out'), Math.max(0, 4000 - (performance.now() - A6.t0)));
  });

  const out = { points: PTS, take, go, left, a6: () => A6 && A6.lines.map((q) => q.slice()), state: () => Object.assign({}, st(), { done: Object.assign({}, st().done) }), busy: () => busy, fatOf: (id) => fatOf(PTS.find((q) => q.id === id)), last: null };
  L3._gather = out;
})();
