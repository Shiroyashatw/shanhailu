/* 《山海錄》地城的事件（SPEC-DUN 4b.3；DEV-DUN-c）— 第一批 10 件
 * 格式照 SPEC-EVT 的小事件（tier: 's'，寫法同 dyn_events.js 的 ROAD）：每件 { tier, opts(x), off(x, k), choose(x, k) }，
 *   x 由 js/dun.js 給（evCtx）：r、F、room、id、theme、themeId、deep、roll(tag, i)、spend(n, fn)、res(text, cls, keep)、reopen(text)。
 * 哪一層出哪幾件照主題表 D.DUN_THEMES[主題].events（生成時決定、存在房裡）；畫面用現有事件面板（ui.js sceneEvent）。
 * 擲骰一律世界擲骰（x.roll：這一輪、這一層、這一間固定），不吃 S.rng。
 */
'use strict';
(function () {
  const G = window.SHL, D = window.SHL_DATA, DUN = window.SHL_DUN;
  if (!G || !DUN) return;
  const K = G._k;
  const tx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ri = (u, a, b) => a + Math.floor(u * (b - a + 1));
  const pickU = (u, arr) => arr[Math.min(arr.length - 1, Math.floor(u * arr.length))];
  const pickWU = (u, wt) => { const ks = Object.keys(wt); let tot = 0; ks.forEach((k) => (tot += wt[k])); u *= tot; for (const k of ks) { u -= wt[k]; if (u < 0) return k; } return ks[ks.length - 1]; };
  const STR = () => D.DUN_EV_STR;
  const T = (h) => STR()[h];
  const S = () => K.S;
  const add = (it) => { const lost = K.addItem(it); return K.itemName(it) + (it.n > 1 ? ' ×' + it.n : '') + (lost ? '（行囊滿，落在地上）' : ''); };
  // 退回來的那一格（斷橋）
  function back(x) { const r = x.r; if (r.prev) { r.at.x = r.prev[0]; r.at.y = r.prev[1]; r.prev = null; } x.room.met = false; }

  const E = {
    // 遺骸：搜身 6 步，銀 3–10、古方殘頁 10%；窯、墓 25% 屍變（旁邊冒出一群在追你的窯屍）
    bones: {
      opts: () => ['search', 'leave'],
      choose(x, k) {
        if (k === 'leave') return x.res(T('bones').left, '', true);
        x.spend(6, () => {
          const s = ri(x.roll('s'), 3, 10), got = [tx('銀 {n} 兩', { n: s })];
          S().silver += s; if (x.r.run) x.r.run.silver += s;
          if (x.roll('page') < 0.1) got.push(add({ k: 'gu_page', n: 1 }));
          let t = tx(T('bones').found, { what: got.join('、') });
          if (x.theme.rise && x.roll('rise') < 0.25 && DUN.spawnNear(x.r, x.F, ['corpse'])) t += T('bones').rise;
          x.res(t, 'good');
        });
      },
    },
    // 困在裡面的撿骨人：帶他走（你的感知懲罰 +1，直到出去），帶出去撿骨師好感 +2、輕善
    picker: {
      opts: () => ['take', 'leave'],
      choose(x, k) {
        if (k === 'leave') return x.res(T('picker').left);
        x.r.escort = true; x.res(T('picker').took, 'good');
      },
    },
    // 滲水：喝＝疲累 −5，擲一次腹疾（基礎 20%）
    seep: {
      opts: () => ['drink', 'leave'],
      choose(x, k) {
        if (k === 'leave') return x.res(T('seep').left, '', true);
        S().fat = clamp(S().fat - 5, 0, 100);
        x.res(T('seep').drank, 'good');
        if (window.SHL_SICK) window.SHL_SICK.trigger('fuji', 'dun', 0.2);
      },
    },
    // 舊營火：歇一下 6 步疲累 −6；翻灰燼得柴 ×2
    oldfire: {
      opts: () => ['rest', 'dig'],
      choose(x, k) {
        if (k === 'dig') return x.res(tx(T('oldfire').dug, { what: add({ k: 'wood', n: 2 }) }), 'good');
        x.spend(6, () => { S().fat = clamp(S().fat - 6, 0, 100); x.res(T('oldfire').rested, 'good'); });
      },
    },
    // 牆後的動靜：敲牆 1 步，旁邊的實牆打通，裡面一個小寶箱（同層的表）；50% 牆後還有一群守點的怪（生成時決定）
    wall: {
      opts: () => ['knock', 'leave'],
      choose(x, k) {
        if (k === 'leave') return x.res(T('wall').left, '', true);
        x.spend(1, () => {
          const g = D.DUNGEONS[x.id], p = x.room.d.wall, C = D.DUN_CHEST;
          DUN.openWall(x.r, x.F, p);
          const eq = x.roll('eq') < C.eqP;
          x.F.rooms.push({ x: p[0], y: p[1], k: 'chest', done: false, d: { lock: false, silver: ri(x.roll('s'), g.silver[0], g.silver[1]), eq: eq ? pickWU(x.roll('r'), g.loot) : null, mat: eq ? null : pickU(x.roll('m'), x.theme.mats), top: false } });
          let t = T('wall').opened;
          if (x.room.d.mon) { const m = { g: x.F.mons.reduce((a, o) => Math.max(a, o.g), 0) + 1, foes: x.room.d.mon.slice(), hp: null, x: p[0], y: p[1], home: p.slice(), mode: 'guard', route: null, ri: 0, st: 'home', tgt: null, lost: 0, wait: 0, elite: false, boss: false }; x.F.mons.push(m); t += tx(T('wall').mon, { what: DUN.monName(m) }); }
          x.res(t, x.room.d.mon ? 'bad' : 'good');
        });
      },
    },
    // 遺落的行囊：隨機材料 1–2 份，或乾餅 ×2；深層 10% 一件裝備
    pack: {
      opts: () => ['open', 'leave'],
      choose(x, k) {
        if (k === 'leave') return x.res(T('pack').left, '', true);
        let got;
        if (x.deep && x.roll('eq') < 0.1) got = add(K.lootEq(pickWU(x.roll('r'), D.DUNGEONS[x.id].loot)));
        else if (x.roll('k') < 0.5) { const m = pickU(x.roll('m'), x.theme.mats); got = add({ k: m[0], n: m[1] * (x.roll('n') < 0.5 ? 1 : 2) }); }
        else got = add({ k: 'bread', n: 2 });
        x.res(tx(T('pack').opened, { what: got }), 'good');
      },
    },
    // 壁上刻痕：細看 6 步，第一次給見聞一條；裂主題侵蝕 +1
    marks: {
      opts: () => ['look', 'leave'],
      choose(x, k) {
        if (k === 'leave') return x.res(T('marks').left, '', true);
        x.spend(6, () => {
          const c = ['c_tomb', 'c_sacrifice', 'c_rift', 'c_kiln'].find((id) => !S().codex.includes(id));
          x.res(c ? T('marks').read : T('marks').known, c ? 'good' : '');
          if (c) G._debug.addCodex(c, D.NODES[x.id].name);
          if (x.themeId === 'rift') G._debug.addCorrupt(1);
        });
      },
    },
    // 供桌：上一炷香（下一場對方開場站不穩）／拿走供品（銀 8–15，這一層所有怪群立刻追你）
    altar: {
      opts: () => ['incense', 'take', 'leave'],
      off: (x, k) => k === 'incense' && !K.countItem('incense'),
      choose(x, k) {
        if (k === 'leave') return x.res(T('altar').left, '', true);
        if (k === 'incense') { K.removeItem('incense', 1); x.r.blessed = true; return x.res(T('altar').prayed, 'good'); }
        const s = ri(x.roll('s'), 8, 15); S().silver += s; if (x.r.run) x.r.run.silver += s;
        DUN.allChase(x.r, x.F);
        x.res(tx(T('altar').took, { n: s }), 'bad');
      },
    },
    // 回聲：循聲 3 步，這一層所有格都算見過；所有怪群往你這一格來
    echo: {
      opts: () => ['follow', 'leave'],
      choose(x, k) {
        if (k === 'leave') return x.res(T('echo').left, '', true);
        x.spend(3, () => {
          x.F.seen = x.F.cell.split('').map((c) => (c === '0' ? '0' : '1')).join('');
          DUN.allChase(x.r, x.F);
          x.res(T('echo').done, 'bad');
        });
      },
    },
    // 斷橋：跳過去（身法檢定 0.5＋(身法−10)×0.05）；失敗生命 −10% 上限、退回原格；不過也退回原格。過了才算了結
    bridge: {
      opts: () => ['jump', 'back'],
      choose(x, k) {
        if (k === 'back') { back(x); return x.res(T('bridge').backed, '', true); }
        x.room.tries = (x.room.tries || 0) + 1;
        if (x.roll('jump', x.room.tries) < clamp(0.5 + (K.attrVal('shen') - 10) * 0.05, 0.05, 0.95)) return x.res(T('bridge').made, 'good');
        const n = Math.round(K.maxHp() * 0.1); S().hp -= n; back(x);
        x.res(tx(T('bridge').fell, { n }), 'bad', true);
        K.checkDeath('墜橋');
      },
    },
  };
  Object.keys(E).forEach((k) => { E[k].tier = 's'; DUN.EVENTS[k] = E[k]; });
  D.DUN_EVENTS = E;

  D.DUN_EV_STR = {
    bones: { title: '遺骸', text: '牆角蜷著一具乾癟的遺骸，衣服爛得只剩布條，腰間還鼓著一塊。',
      opts: { search: ['搜身（6 步）', '翻一翻他身上還剩什麼'], leave: ['不碰', '讓他安靜躺著'] },
      found: '你從遺骸身上摸出：{what}。', rise: '遺骸的手指動了一下——旁邊的黑暗裡站起一具窯屍！', left: '你沒去碰它。' },
    picker: { title: '困在裡面的撿骨人', text: '一個撿骨人縮在石縫裡，腿上纏著破布，說他摸進來就找不到路出去了。',
      opts: { take: ['帶他走', '他跟著你，腳步聲大，怪物更早發現你，直到出去'], leave: ['不管', '各憑造化'] },
      took: '撿骨人一瘸一拐地跟在你後頭。出去之前，你們的腳步聲都藏不住。', left: '你沒有停下。身後傳來低低的求救聲。' },
    seep: { title: '滲水', text: '石壁上滲出一道細水，聞起來有點土腥。',
      opts: { drink: ['喝', '解渴提神，但不知道乾不乾淨'], leave: ['不喝', '繼續走'] },
      drank: '你捧著水喝了幾口，精神好了一點（疲累 −5）。', left: '你沒有喝。' },
    oldfire: { title: '舊營火', text: '一圈燒黑的石頭，灰還有點溫。不久前有人在這裡歇過。',
      opts: { rest: ['歇一下（6 步）', '疲累 −6'], dig: ['翻灰燼', '找找還能燒的柴'] },
      rested: '你靠著石頭歇了一會兒（疲累 −6）。', dug: '你從灰燼裡翻出：{what}。' },
    wall: { title: '牆後的動靜', text: '有一面石壁敲起來是空的，後面隱約有東西在響。',
      opts: { knock: ['敲牆（1 步）', '把它敲開看看'], leave: ['不理', '有些牆還是別敲的好'] },
      opened: '石壁塌開，後面是一間小室，角落擺著一個箱子。', mon: '箱子旁邊還守著{what}！', left: '你沒去動那面牆。' },
    pack: { title: '遺落的行囊', text: '路邊丟著一個行囊，帶子斷了，裡面還有東西。',
      opts: { open: ['打開', '看看裡面有什麼'], leave: ['不碰', '說不定是誰的誘餌'] },
      opened: '行囊裡有：{what}。', left: '你沒去碰那個行囊。' },
    marks: { title: '壁上刻痕', text: '石壁上刻滿了字和圖，有些已經被水泡糊了。',
      opts: { look: ['細看（6 步）', '把看得懂的記下來'], leave: ['走過', '不多停留'] },
      read: '你湊近細看，記下了一段。', known: '刻的東西你都看過了。', left: '你沒有停下來看。' },
    altar: { title: '供桌', text: '一張石供桌，上面擺著發黑的供品和幾枚銅錢。',
      opts: { incense: ['上一炷香', '用線香 1 支；下一場戰鬥對方開場站不穩'], take: ['拿走供品', '銀子到手，但這一層的東西都會被驚動'], leave: ['走過', '不去碰'] },
      prayed: '你點了一炷香，插在供桌前。煙直直地往上走。', took: '你把供品和銅錢掃進懷裡（銀 {n} 兩）。四面八方都響起了動靜。', left: '你從供桌前走過。' },
    echo: { title: '回聲', text: '遠處傳來一聲悶響，在石道裡來回撞，聽得出這一層有多大。',
      opts: { follow: ['循聲（3 步）', '摸清這一層的路，但你自己的動靜也會傳出去'], leave: ['不理', '別出聲'] },
      done: '你循著回聲把這一層的路都摸清楚了。黑暗裡，有東西朝你這邊來了。', left: '你屏住呼吸，等回聲散去。' },
    bridge: { title: '斷橋', text: '石道在這裡斷開，底下黑得看不見底，對面還有半截橋。',
      opts: { jump: ['跳過去', '看身法'], back: ['不過', '退回去'] },
      made: '你一躍而過，穩穩落在對面。', fell: '你腳下一滑，摔回來撞在石頭上（生命 −{n}）。', backed: '你退了回去。' },
  };
})();
