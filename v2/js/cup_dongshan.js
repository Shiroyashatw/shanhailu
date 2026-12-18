'use strict';
/* V2-0J 東山與海外的大賽（照 cup.js 的底登記；介面見 docs/specs/batch40/api_0A.md；畫在 art_cup_dongshan.js）：
 *   曬經雅集（cdsj）：鎮東客店，跟曬經同一天（夏 6 日起第一個不下雨的日子，dsx_fest.js 的 sjAt），上午曬經、午後 13、15、17 點三輪。投壺淘汰賽：
 *     一輪各五支比總分（平手各加一支，到第八支還平看誰入壺多）；八強壺在五步外，四強七步外（力道要更足），決賽換口小的壺。
 *     贏了的人兩輪之間加賽一題射覆（9H 的題庫）：答對，下一輪多一分。冠軍「雅集魁首」、描金投壺、青龍軍聲望、一張經文拓本。
 *     比賽那幾個鐘頭客店的投壺讓給大賽（平常的彩頭停）。
 *   飛車會大賽（cdfc）：奇肱飛車場，夏 10 日飛車會，11、13、15 點兩組預賽與決賽。競速賽，只押不下場：飛的是五架飛車場的車與飛車會的三個匠人。
 *     怎麼飛照 9H 的飛車賽（機師→快、車況→耐、怕風；大風天怕風的車會摔）；預賽完決賽前四架裡一架換了新弦、一架預賽擦撞過，榜上寫著。
 *     押冠軍走底的押注；押中另送一只飛車會模型（家具，尾上螺旋會轉）。大賽那天飛車場平常的兩場不開（押注的棚子撞上去看大賽每一場重播），
 *     飛車會原本的「飛車競速」（你自己飛、跟三個匠人比）留著，當上午的預熱。
 * 存檔：都在 S.cup.cur 這一屆裡（底的欄位）；另加 cdB：雅集射覆答對了，哪一輪多一分。 */

/* ================= 獎 ================= */
cupTrophyDef('cup_cdsj', 'cup_t_cdsj', { n: '描金投壺', o: O.CD_T_POT, comfort: 3, t: '曬經雅集魁首的描金投壺，黑漆細頸，插著兩支箭' });
cupTrophyDef('cup_cdfc', 'cup_t_cdfc', { n: '飛車會模型', o: O.CD_T_FCM, comfort: 2, t: '押中飛車會大賽冠軍送的銅飛車模型，尾上的小螺旋一直轉' });

/* ================= 曬經雅集：投壺淘汰賽 ================= */
const CD_L = (o) => Object.assign({ hair: '#2a2622', skin: 2, body: 'robe', pants: '#2a2622' }, o);
cupDef('cdsj', {
  n: '曬經雅集', map: 'zhendong', where: '鎮東客店', site: 'zd_touhu', game: 'touhu', fest: 'dsx_shaijing', at: [1, 6], fee: 3, fmt: 'ko', rounds: [780, 900, 1020], beat: '贏了',
  foes: [
    { n: '柳硯秋', id: 'zd_thshi', s: 4, m: 0.38, e: 0.14, look: DEF.zd_thshi.look, say: '「雅集講的是禮。壺遠了，心要更靜。」' },
    { n: '石磐', id: 'zd_thjun', s: 7, m: 0.52, e: 0.14, look: DEF.zd_thjun.look, say: '「營裡放半天，我是來拿那只描金壺的。」' },
    { n: '溫守拙', s: 3, m: 0.3, e: 0.16, look: CD_L({ head: 'futou', hair: '#8a8478', skin: 1, cloth: '#4a4a5a', trim: '#c8c0a0' }), say: '「曬了一上午的書，手還有點抖。」' },
    { n: '沈三', s: 3, m: 0.3, e: 0.14, look: CD_L({ head: 'hat', hat: '#5a4a32', cloth: '#6a5a8a', body: 'tunic' }), say: '「販絲路過，聽說贏了有描金壺。」' },
    { n: '胡大', s: 2, m: 0.24, e: 0.14, look: CD_L({ head: 'cap', cloth: '#8a7a52', body: 'tunic', build: 'stout' }), say: '「鹽船靠岸三天，來湊個熱鬧。」' },
    { n: '樊七', s: 6, m: 0.4, e: 0.34, slow: 1, look: CD_L({ head: 'band', hair: '#3a3028', skin: 3, cloth: '#8a6a3a', body: 'apron' }), say: '「千機閣的手，量過了才出。慢，但穩。」' },
    { n: '蘇六娘', s: 5, m: 0.44, e: 0.12, look: CD_L({ head: 'bun', hair: '#1a1a1a', skin: 1, cloth: '#7a3a4a', trim: '#e0b050' }), say: '「茶商走南闖北，壺口也見過幾百個。」' },
    { n: '韓勁', s: 6, m: 0.48, e: 0.12, look: CD_L({ head: 'helmet', body: 'armor', cloth: '#2e5a4a', build: 'tall' }), say: '「什長贏了七年，今年換我。」' }
  ],
  prize: { gold: [40, 15, 6], cup: 'cup_cdsj', title: '雅集魁首', rep: ['qinglong', 2] }, calls: ['zhendong'],
  board: [37, 46], flags: [[46, 48, 0], [47, 49, 2]],
  wait: [[44, 48], [45, 48], [41, 50], [42, 50], [43, 50], [44, 50], [45, 50], [46, 50]],
  crowd: [[43, 49, '看雅集的書生', '「曬完經來看投壺，今天這趟值了。」', { head: 'futou', body: 'robe', cloth: '#3a4a6a' }],
    [45, 49, '青龍營的兵', '「伍長說輸了回營加操。」', { head: 'helmet', body: 'armor', cloth: '#2e5a4a' }]]
});
// 跟曬經同一天：曬經下雨順延，雅集跟著走（cupDef 拷貝了欄位，日子要另外接成活的）
Object.defineProperty(CUP.cdsj, 'at', { get: () => FLX.dsx_shaijing.at, configurable: true });
// 比賽那幾個鐘頭，客店的投壺讓給大賽
const cdSjBusy = () => { const c = S && cupS().cur.cdsj; return !!c && !c.off && !c.done && cupLive(CUP.cdsj, c); };
BX.S.zd_touhu.why = () => (cdSjBusy() ? '今天午後客店辦曬經雅集，壺讓給大賽用。' : '');

// 一輪比一輪難：壺擺得越遠力道要越足，決賽換口小的壺；對手的準頭也跟著打折
const CD_THR = [{ pow: 0.72, mouth: 0.16, m: 1, far: '壺在五步外' }, { pow: 0.8, mouth: 0.16, m: 0.9, far: '壺在七步外' }, { pow: 0.86, mouth: 0.11, m: 0.75, far: '七步外・口小的壺' }];
const CD_TH0 = { pow: TH.pow, mouth: TH.mouth };
const CDT = { L: null, fin: 0, won: false, cb: null, ctx: null, foe: null, sf: null, bonus: 0 };
const cdThTot = (L) => { const n = L.me.length; return [thSum(L.me) + CDT.bonus, thSum(L.op.slice(0, n))]; };
const cdThOver = (L) => { const n = L.me.length, [a, b] = cdThTot(L); return n >= 5 && L.on >= n && (a !== b || n >= 8); };
function cdThStep(L, now) {
  const wait = TH.fly + 450 + (CDT.foe.slow ? 700 : 0);
  if (L.ph === 'fly' && now - L.fl >= TH.fly + 450) { L.on++; L.ph = 'opp'; L.fl = now; }
  else if (L.ph === 'opp' && now - L.fl >= wait) { if (cdThOver(L)) cdThEnd(); else { L.ph = 'pow'; L.ts = now; if (L.me.length >= 5 && PANEL && PANEL.cdTh) renderPanel(); } }
}
function cdThEnd(quit) {
  const L = CDT.L; if (CDT.fin) return;
  const [a, b] = cdThTot(L), in2 = (A) => A.filter(s => s.sc === 2).length;
  CDT.won = !quit && (a > b || (a === b && in2(L.me) > in2(L.op.slice(0, L.me.length))));
  CDT.fin = 1; L.ph = 'end'; Object.assign(TH, CD_TH0);
  if (CDT.won && CDT.ctx.r < 2) CDT.sf = Object.assign(sfQuestion(10 + CDT.ctx.r), { pick: -1 });
  const cb = CDT.cb; CDT.cb = null; if (cb) cb(CDT.won);
  if (PANEL && PANEL.cdTh) renderPanel();
}
BX.G.touhu.cupDuel = function (foe, done, ctx) {
  const R = CD_THR[ctx.r], f = bxFix(), r = () => rnd();
  Object.assign(TH, { pow: R.pow, mouth: R.mouth });
  Object.defineProperty(THO, 'cd', { value: { n: '對手' + foe.n }, configurable: true, writable: true, enumerable: false });   // 畫面用；不出現在平常投壺的對手格
  const o = { m: foe.m * R.m, e: foe.e }, L = { opp: 'cd', me: [], op: Array.from({ length: 8 }, (_, i) => thOpp(o, r, f && f.op ? f.op[i] : undefined)), on: 0, ph: 'pow', ts: performance.now() };
  Object.assign(CDT, { L, fin: 0, won: false, cb: done, ctx, foe, sf: null, bonus: ctx.c.cdB === ctx.r ? 1 : 0 });
  passTime(BX.G.touhu.mins + (foe.slow ? 10 : 0), { safe: 1 });
  const aim = window.BOXI_AIM;
  if (!casAnimOn() || aim) { for (let i = 0; !cdThOver(L); i++) { const [p, a] = Array.isArray(aim) && aim[i] ? aim[i] : thAim(Array.isArray(aim) ? 'smart' : aim || 'smart', r); L.me.push(thScore(p, a)); L.on = L.me.length; } }
  const rule = `五支箭輪流投，比總分；平手各加一支，到第八支還平，入壺多的贏。\n八強壺在五步外，四強七步外（力道要更足），決賽換口小的壺。\n贏了，兩輪之間加賽一題射覆：答對，下一輪多一分。賽裡不押錢。`;
  casOpenPanel({
    cas: 1, cdTh: 1,
    draw(g, W, H, now) {
      const L0 = CDT.L; if (!CDT.fin) cdThStep(L0, now);
      bxdDrawTouhu(g, W, H, now, { live: CDT.fin ? null : L0, res: CDT.fin ? { out: { me: L0.me, op: L0.op.slice(0, L0.me.length), opp: 'cd' } } : null, done: false, bet: 0 });
      ctext(g, `${ctx.rn}・${R.far}`, W - 20, 18, { al: 'right', b: 1, sz: 14, c: '#f2d27a' });
      if (CDT.bonus) ctext(g, '射覆加一分', 420, 30, { b: 1, sz: 13, c: '#8fd07f' });
      if (CDT.fin) { const [a, b] = cdThTot(L0); g.fillStyle = 'rgba(10,6,4,.8)'; g.fillRect(W / 2 - 260, 236, 520, 44); ctext(g, `你 ${a} 分・${foe.n} ${b} 分・${CDT.won ? '你贏了' : '你輸了'}`, W / 2, 258, { al: 'center', b: 1, sz: 18, c: CDT.won ? '#8fd07f' : '#ee6a5c' }); }
    },
    render() {
      this.locked = !CDT.fin;   // 投到一半關不掉（✕、Esc、點外面都不行）：要走按「認輸」
      const L0 = CDT.L, [a, b] = cdThTot(L0), Q = CDT.sf;
      const msg = !CDT.fin ? (L0.me.length >= 5 ? `平手，各加一支（第 ${L0.me.length + 1} 支）。` : '按空白鍵（或點一下畫面）定力道，再按一下定準頭。') + (foe.slow ? `${foe.n}手穩，可是每一支都要量半天。` : '')
        : CDT.won ? `你 ${a} 分、${foe.n} ${b} 分，你贏了這一場。` : `你 ${a} 分、${foe.n} ${b} 分，輸給${foe.n}。`;
      let sf = '';
      if (Q) {
        const q = SF_Q[Q.q], ok = Q.pick >= 0 && Q.opts[Q.pick] === q[0];
        sf = `<p class="note bxres">加賽・射覆（閔老夫子出題）：碗底下是什麼？答對，下一輪多一分。　一、${esc(q[1])}　二、${esc(q[2])}</p>`
          + (Q.pick < 0 ? `<div class="row">${Q.opts.map((id, i) => optHTML({ act: 'sf', arg: i, label: esc(ITEMS[id].n), extra: '猜這個' })).join('')}</div>`
            : `<p class="note bxres">碗底下是${esc(ITEMS[q[0]].n)}。${ok ? '你猜中了：下一輪多一分。' : `你猜${esc(ITEMS[Q.opts[Q.pick]].n)}，沒中。`}</p>`);
      }
      return { title: `${esc(ctx.D.n)}・${ctx.rn}：對${esc(foe.n)} <small>${R.far}・五支比總分${CDT.bonus ? '・射覆加一分' : ''}${qHTML(rule)}</small>`, cls: 'cas bxp',
        body: `${cvHTML(880, 300)}<p class="note bxres">${esc(msg)}</p>${sf}<div class="row">`
          + (CDT.fin ? optHTML({ act: 'leave', label: Q && Q.pick < 0 ? '不猜，回去' : '回去', extra: 'Esc', cls: Q && Q.pick < 0 ? '' : 'hot' })
            : optHTML({ act: 'go', label: '投（先定力道、再定準頭）', extra: '空白鍵', cls: 'hot' }) + optHTML({ act: 'quit', label: '認輸', extra: '這一場算輸' })) + '</div>' };
    },
    on: {
      go() { const L0 = CDT.L; if (!CDT.fin && (L0.ph === 'pow' || L0.ph === 'aim')) BX.G.touhu.key(L0, 'Space', performance.now()); },
      quit() { if (!CDT.fin) cdThEnd(true); },
      sf(i) { const Q = CDT.sf; if (!Q || Q.pick >= 0) return; Q.pick = +i; if (Q.opts[Q.pick] === SF_Q[Q.q][0]) { ctx.c.cdB = ctx.r + 1; log(`${ctx.D.n}・射覆加賽：猜中了，下一輪多一分。`, 'good'); } else log(`${ctx.D.n}・射覆加賽：沒猜中。`); save(); },
      leave() { if (CDT.fin) closePanel(); }
    },
    key(c) {
      if (!CDT.fin) { if (c === 'Space' || c === 'Enter') { this.on.go(); renderPanel(); } return true; }   // 投到一半不能按 Esc 走掉：要走按「認輸」
      const Q = CDT.sf, m = /^(?:Digit|Numpad)([1-4])$/.exec(c);
      if (Q && Q.pick < 0 && m) { this.on.sf(+m[1] - 1); renderPanel(); return true; }
      if (c === 'Enter' || c === 'Space' || c === 'Escape') { closePanel(); return true; }
      return false;
    }
  });
  if (cdThOver(L)) cdThEnd();
};
// 點畫面也算按了一下
document.addEventListener('pointerdown', (ev) => {
  const cv = ev.target; if (!(cv instanceof HTMLCanvasElement) || !cv.classList.contains('casv') || !PANEL || !PANEL.cdTh || CDT.fin) return;
  PANEL.on.go(); renderPanel();
});

/* ================= 飛車會大賽：飛車賽競速賽（只押不下場） ================= */
// 五架飛車場的車（9H FC_CARTS：肱燕今天當裁判不飛）、三個飛車會的匠人；sk 機師快、cond 車況耐、fear 怕風
const CD_FC = [
  ['cd_p1', '肱老九', '鐵鷂', '#4a4a54', 7, 8, 0, 7, { head: 'beard', hair: '#5a5048', skin: 2, cloth: '#4a4a54' }, '「鐵鷂不快，可從來沒掉過鏈子。」'],
  ['cd_p2', '阿梭', '赤翎', '#c8302a', 9, 4, 2, 6, { head: 'short', hair: '#1a1816', skin: 1, body: 'vest', cloth: '#c8302a' }, '「赤翎最快。只要今天不起風。」'],
  ['cd_p3', '巧姑', '白鷺', '#e8e4d0', 5, 8, 0, 4, { head: 'bun', hair: '#2a2622', skin: 1, cloth: '#d8d4c0', fem: 1 }, '「白鷺飛得穩，我不跟人搶頭。」'],
  ['cd_p4', '鐵脖子', '烏鳶', '#2a2a30', 7, 5, 2, 6, { head: 'bald', hair: '#777', skin: 3, body: 'vest', cloth: '#2a2a30', build: 'stout' }, '「烏鳶衝得猛，摔了再說。」'],
  ['cd_p5', '老輪頭', '銅鶴', '#b0722e', 4, 10, 0, 3, { head: 'hat', hat: '#5a4a32', hair: '#c8c2b8', skin: 2, cloth: '#8a5a2a' }, '「銅鶴跟我一樣老，一樣耐。」'],
  ['hwx_fc1', '肱九斤', '短翼', '#8a6a44', 6, 9, 0, 5, null, '「翅膀短三寸的短翼，九年沒掉下來。」'],
  ['hwx_fc2', '肱十三', '長翅', '#3a5a9a', 9, 5, 2, 7, null, '「長翅今年又加長了。大賽，我要頭名！」'],
  ['hwx_fc3', '老銅匠肱伯', '老鳶', '#2e6a5e', 8, 7, 1, 8, null, '「老鳶的門道，在轉彎。」']
];
const CD_FCW = [[21, 16], [22, 16], [23, 16], [24, 16], [25, 16], [26, 16], [27, 16], [28, 16]];
// 五個機師：只有大賽那天到飛車場（奇肱的人：平常四句、熟了兩句、情境話）
const CD_FCL = {
  cd_p1: [['「飛了二十年，鐵鷂換過三副翅膀。」', '「風袋一鼓，我就知道今天誰要栽。」', '「贏不贏看命，不栽看本事。」', '「大賽一年一回，能飛就是好年。」'], ['「你常來看？那我今年飛穩一點。」', '「告訴你，起飛那一下別看車，看機師的手。」']],
  cd_p2: [['「赤翎輕，翅膀薄，快就快在這。」', '「我十七歲就飛赤翎，沒輸過頭名幾回。」', '「大風天別押我，我自己都怕。」', '「肱十三那台長翅？翅膀長不等於快。」'], ['「你押我？那今天我少衝一點。」', '「跟你說實話：赤翎的弦，昨晚我又緊了半圈。」']],
  cd_p3: [['「白鷺不搶頭，搶的是不出錯。」', '「我爹說，飛車跟繡花一樣，針腳要勻。」', '「一年才一場大賽，我緊張得一夜沒睡。」', '「最後那個彎，大家都太急了。」'], ['「你又來了。今天天好，白鷺會飛得很好看。」', '「別告訴別人：白鷺的尾舵是我自己縫的。」']],
  cd_p4: [['「衝！衝到最後一口氣！」', '「上回摔進海裡，我自己游回來的。」', '「烏鳶是黑的，摔了也不顯髒。」', '「誰說怕風？我是讓著風。」'], ['「你這人不錯，看我摔過還來看。」', '「押我的人少，中了賠得多，你懂吧。」']],
  cd_p5: [['「銅鶴飛了三十年，還沒散。」', '「快的人先到，耐的人到得了。」', '「我這把年紀，能上場就是贏。」', '「年輕人都嫌銅鶴重，重才穩。」'], ['「你常來，我記得你的臉。」', '「老頭子教你一句：狂風天，押最重的那台。」']]
};
const CD_FCN = lnBook({
  cd_p1: { 'revt.hwx_haywire.on': '機關亂成這樣，鐵鷂今天鎖在棚裡。', 'fest.hwx_feiche.on': '大賽日，鐵鷂上了三回油。', 'wx.rain': '雨天翼濕，飛不得。', 'wx.wind': '這風，鐵鷂還扛得住。', dusk: '收車了，明年再拚。', 'you.back': '又見面了，還是來看飛車？' },
  cd_p2: { 'revt.hwx_haywire.on': '機關亂了，赤翎的弦不敢上。', 'fest.hwx_feiche.on': '今天我要第一個過紅旗。', 'wx.rain': '下雨？赤翎一沾水就重。', 'wx.wind': '起風了……今天別押我。', dusk: '天黑了，赤翎該睡了。', 'you.back': '你回來啦？今年赤翎更輕了。' },
  cd_p3: { 'revt.hwx_haywire.on': '機關一亂，白鷺我先拆了翅膀收著。', 'fest.hwx_feiche.on': '飛車會的日子，白鷺洗得最白。', 'wx.rain': '雨天我在棚裡補布翼。', 'wx.wind': '有風，白鷺照樣穩。', dusk: '傍晚的天，白鷺飛起來最好看。', 'you.back': '你又來看白鷺了？' },
  cd_p4: { 'revt.hwx_haywire.on': '機關亂？烏鳶本來就亂飛。', 'fest.hwx_feiche.on': '大賽！今天烏鳶不摔就是贏。', 'wx.rain': '下雨也想飛，司令不讓。', 'wx.wind': '大風？我就是喜歡大風。', dusk: '收了，喝酒去。', 'you.back': '又是你！上回看我摔得好看吧？' },
  cd_p5: { 'revt.hwx_haywire.on': '機關亂，老頭子不湊熱鬧。', 'fest.hwx_feiche.on': '飛車會，三十年沒缺過一回。', 'wx.rain': '雨天腰痠，銅鶴也痠。', 'wx.wind': '風大，重的車才吃香。', dusk: '天暗了，老眼不行了。', 'you.back': '來啦，坐，看老頭子飛。' }
});
for (const [id, n, cart, , , , , , look] of CD_FC) if (look) {
  const [x, y] = CD_FCW[CD_FC.findIndex(f => f[0] === id)];
  DEF[id] = { id, n, role: `${cart}的機師`, job: 'drifter', temper: 'frank', lvl: 4, per: 4, map: 'qigong', look: flL(look), pos: [x, y], sched: [[0, x, y, 0]], lines: CD_FCL[id][0], warm: CD_FCL[id][1] };
  AFF_GIFT[id] = GIFT_JOB.drifter;
}
Object.assign(LN_NP, CD_FCN);
cupDef('cdfc', {
  n: '飛車會大賽', map: 'qigong', where: '奇肱飛車場', site: 'qg_fly', game: 'feiche', fest: 'hwx_feiche', at: [1, 10], fee: 5, fmt: 'race', rounds: [660, 780, 900], beat: '飛贏了',
  foes: CD_FC.map(([id, n, cart, col, sk, cond, fear, s, , say]) => ({ id, n, cart, col, sk, cond, fear, s, look: DEF[id].look, say })),
  prize: { gold: [60, 25, 10] },
  need: (k) => (k === 'sign' ? '只押不下場：飛的是匠人的車' : ''),
  off: () => (/downpour|typhoon|storm|blizzard/.test(SHL_TIME.weatherHere(Math.floor(S.t / 1440) * 1440 + 720, 'qigong')) ? '雨大，飛車不飛' : ''),
  board: [30, 16], flags: [[31, 15, 0], [33, 15, 1], [35, 16, 3]], wait: CD_FCW, crowd: []
});
const cdFcCur = () => (S ? cupS().cur.cdfc : null);
const cdFcDay = () => { const c = cdFcCur(); return !!c && !c.off && cupUntil(CUP.cdfc) === 0; };
// 決賽前換零件：四架決賽的車裡一架換了新弦（快、耐都多一分）、一架預賽擦撞過（耐少兩分）；照年份擲，榜上看得到
function cdFcMods(c) {
  if (!c || !c.O || !c.O[0] || !c.O[1]) return {};
  const fin = c.O[0].slice(0, 2).concat(c.O[1].slice(0, 2)).map(e => c.E[e]), a = Math.floor(wr('cd:fcm', c.y, 0) * 4), b = (a + 1 + Math.floor(wr('cd:fcm', c.y, 1) * 3)) % 4;
  return { [fin[a]]: 'new', [fin[b]]: 'hit' };
}
// 一組怎麼飛（照 9H fcSim：rcRun 跑完，大風天怕風的擲摔車）；風照那一輪開飛的時刻
function cdFcRun(c, r, F, rng) { const D = CUP.cdfc; return cdFcFly(F, SHL_TIME.windAt(Math.floor(S.t / 1440) * 1440 + D.rounds[r]).level, rng, r === 2 ? cdFcMods(c) : {}); }
function cdFcFly(F, wl, rng, M) {
  const H = F.map(f => { const m = M[f.i]; return { spd: f.sk + (m === 'new' ? 1 : 0), sta: f.cond + (m === 'new' ? 1 : m === 'hit' ? -2 : 0), tmp: 2 + f.fear * 2, mud: -f.fear }; });
  const st = rcRun(H, wl >= 2, rng); st.crash = F.map(() => -1); st.wl = wl;
  F.forEach((f, i) => { if (wl >= 2 && rng() < FC.crash[f.fear] * (wl - 1)) { const t = 5 + Math.floor(rng() * (st.tr.length * 0.7)); st.crash[i] = t; st.fin[i] = Infinity; for (let j = t; j < st.tr.length; j++) st.tr[j][i] = st.tr[t][i]; } });
  st.order = F.map((_, i) => i).sort((a, b) => (st.fin[a] === Infinity ? 1e9 + a : st.fin[a]) - (st.fin[b] === Infinity ? 1e9 + b : st.fin[b]));
  return st;
}
BX.G.feiche.cupSim = (F, rng) => { const c = cdFcCur(); return cdFcRun(c, c.O.length, F, rng).order; };
// 押冠軍的賠率照這一套飛三百回（用比賽日的風；底的 cupOdds 只看強度，跟飛車怎麼飛對不上）
const CD_FCO = new Map();
{ const O0 = cupOdds; cupOdds = function (D, c) {
  if (D.id !== 'cdfc') return O0.apply(this, arguments);
  const d0 = (Math.floor(S.t / 1440) + cupUntil(D)) * 1440, key = c.y + ':' + d0; if (CD_FCO.has(key)) return CD_FCO.get(key);
  const rng = rcRng(strH('cdfco:' + key)), wl = SHL_TIME.windAt(d0 + D.rounds[0]).level, d = c.F.slice().reverse(), w = c.F.map(() => 0);
  const fly = (L) => { const st = cdFcFly(L.map(f => D.foes[f]), wl, rng, {}); return st.order.map(i => L[i]); };
  for (let n = 0; n < CUP_N.mc; n++) { const a = fly([0, 3, 4, 7].map(i => d[i])), b = fly([1, 2, 5, 6].map(i => d[i])); w[c.F.indexOf(fly(a.slice(0, 2).concat(b.slice(0, 2)))[0])]++; }
  const o = w.map(k => clamp(Math.round((1 + (CUP_N.mc / Math.max(1, k) - 1) * CUP_N.cut) * 10) / 10, 1.1, 50));
  CD_FCO.set(key, o); if (CD_FCO.size > 8) CD_FCO.delete(CD_FCO.keys().next().value); return o;
}; }
// 大賽那天飛車場平常的兩場不開；押注的棚子撞上去看大賽（還沒開飛就看榜）
{ const W0 = BX.S.qg_fly.why; BX.S.qg_fly.why = function () { return cdFcDay() ? '今天飛車會大賽，平常的飛車賽停一天；押冠軍到大賽榜。' : W0.apply(this, arguments); }; }
{ const U0 = ODEF[O.BXD_FLYB].use, H0 = ODEF[O.BXD_FLYB].hint;
  ODEF[O.BXD_FLYB].use = function (x, y) { if (cdFcDay()) return void cdFcWatch(); return U0.apply(this, arguments); };
  ODEF[O.BXD_FLYB].hint = function (k, x, y) { if (!cdFcDay()) return H0.apply(this, arguments); const c = cdFcCur(), n = c.O ? c.O.length : 0; return { how: '撞上去', act: n ? `看大賽・${CUP_RN.race[n - 1]}` : '看大賽榜・飛車會大賽', t: n ? '重播' : cupHM(CUP.cdfc.rounds[0]) + '開飛', st: '只押冠軍', off: false }; }; }

/* ---------- 看大賽：一組四架飛一趟（照擲好的名次演） ---------- */
const CDW = { r: 0, st: null, F: null, t0: 0 };
function cdFcReplay(c, r) {
  const D = CUP.cdfc, Hs = cupRaceField(c, r), F = Hs.map(e => D.foes[c.E[e]]);
  const st = cdFcRun(c, r, F, rcRng(strH('cup:' + D.id) + c.y * 131 + r * 17)), want = c.O[r].map(e => Hs.indexOf(e));
  const tr = st.tr.map(row => row.slice()), fin = st.fin.slice(), cr = st.crash.slice();
  want.forEach((hi, p) => { const from = st.order[p]; st.tr.forEach((row, t) => { tr[t][hi] = row[from]; }); fin[hi] = st.fin[from]; cr[hi] = st.crash[from]; });   // 照實際名次重排（測試塞的名次、讀檔後也演得一樣）
  Object.assign(CDW, { r, F, st: { tr, fin, crash: cr, order: want, wl: st.wl }, t0: performance.now(), mods: r === 2 ? cdFcMods(c) : {} });
}
function cdFcWatch(r) {
  const D = CUP.cdfc, c = cupCur(D); if (!c || !c.O || !c.O.length) return cupBoard('cdfc');
  cdFcReplay(c, r === undefined ? c.O.length - 1 : r);
  casOpenPanel({
    cas: 1, cdWatch: 1, draw: cdFcDraw,
    render() {
      const L = c.O.map((_, i) => optHTML({ act: 'rd', arg: i, label: CUP_RN.race[i], extra: i === CDW.r ? '正在看' : '重播', cls: i === CDW.r ? 'hot' : '' })).join('');
      const w = ['無風', '有風', '大風', '狂風'][CDW.st.wl] || '無風', F = CDW.F, top = F[CDW.st.order[0]];
      return { title: `${esc(D.n)}・${CUP_RN.race[CDW.r]} <small>${cupHM(D.rounds[CDW.r])}開飛・${w}${CDW.st.wl >= 2 ? '：怕風的車可能摔' : ''}</small>`, cls: 'cas bxp',
        body: `${cvHTML(880, 300)}<p class="note bxres">${esc(`${top.n}的${top.cart}先過紅旗。${CDW.r < 2 ? '前兩名進決賽。' : ''}`)}</p><div class="row">${L}${optHTML({ act: 'board', label: '看大賽榜', extra: '押冠軍・名次' })}${optHTML({ act: 'leave', label: '離開', extra: 'Esc' })}</div>` };
    },
    on: { rd(i) { cdFcReplay(c, +i); }, board() { closePanel(); cupBoard('cdfc'); }, leave() { closePanel(); } },
    key(k) { if (k === 'Enter') { closePanel(); return true; } return false; }
  });
}
function cdFcDraw(g, W, H, now) {
  const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#5a8ab8'); sky.addColorStop(1, '#a8c8d8'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
  g.fillStyle = '#6a8a4a'; g.fillRect(0, H - 30, W, 30); for (let i = 0; i < 70; i++) { g.fillStyle = ['#8a3a34', '#3a5a6a', '#c8a080', '#6a6a3a', '#d84a3a'][i % 5]; g.fillRect((i * 37) % W, H - 26 + (i % 3) * 4, 5, 6); }   // 看台上的人
  for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(255,255,255,.5)'; const x = ((i * 211 + now / 40) % (W + 200)) - 100; g.fillRect(x, 20 + i * 9, 90, 10); }
  const st = CDW.st, F = CDW.F, X0 = 70, X1 = W - 80, lane = (H - 84) / 4, tt = casAnimOn() ? (now - CDW.t0) / FC.tick : 1e9;
  g.fillStyle = '#efe6cf'; g.fillRect(X1, 30, 3, H - 60); g.fillStyle = '#c8302a'; g.fillRect(X1 - 2, 30, 7, 6);
  F.forEach((f, i) => {
    const y = 60 + i * lane, a = Math.min(st.tr.length - 1, Math.floor(tt)), b = Math.min(st.tr.length - 1, a + 1), u = Math.min(1, tt - a), p = st.tr[a][i] + (st.tr[b][i] - st.tr[a][i]) * u;
    const x = X0 + (X1 - X0) * Math.min(RC_D + 3, p) / RC_D, down = st.crash[i] >= 0 && tt > st.crash[i], dy = down ? Math.min(H - 76 - y, (tt - st.crash[i]) * 14) : 0;
    g.save(); g.translate(x, y + dy); if (dy) g.rotate(Math.min(1.2, dy / 60)); g.scale(2, 2); g.drawImage(bxdCart(f.col, Math.floor(now / 120) % 2), -14, -8); g.restore();
    const pl = st.fin[i] <= tt ? st.order.indexOf(i) + 1 : 0, m = CDW.mods[f.i];
    ctext(g, `${f.cart}・${f.n}${m === 'new' ? '（新弦）' : m === 'hit' ? '（擦撞過）' : ''}`, 12, y - 20, { sz: 12, b: 1, c: f.col === '#2a2a30' || f.col === '#4a4a54' ? '#efe6cf' : f.col });
    if (down || pl) ctext(g, down ? '摔出場' : `第 ${pl}`, x - 34, y, { al: 'right', sz: 14, b: 1, c: down ? '#ee6a5c' : pl === 1 ? '#f2d27a' : '#efe6cf' });
  });
  const end = st.fin.filter(Number.isFinite).reduce((a, v) => Math.max(a, v), 0) + 2;
  if (tt >= end) { const t = F[st.order[0]]; g.fillStyle = 'rgba(10,6,4,.8)'; g.fillRect(W / 2 - 220, H / 2 - 22, 440, 44); ctext(g, `頭名：${t.cart}・${t.n}`, W / 2, H / 2, { al: 'center', b: 1, sz: 18, c: '#f2d27a' }); }
}

/* ---------- 大賽榜：飛車會的左邊畫押中另送的模型、今天的風；右下角寫決賽前換了什麼 ---------- */
{ const BD0 = cupBoardDraw; cupBoardDraw = function (g, W, H, D) {
  BD0.apply(this, arguments); if (D.id !== 'cdfc') return;
  const c = cupS().cur.cdfc, s = OBJSPR[O.CD_T_FCM], im = s && s.v[0][Math.floor(performance.now() / 150) % 4];
  if (im) { g.imageSmoothingEnabled = false; g.drawImage(im, 40, 140 - im.height * 5, im.width * 5, im.height * 5); }
  ctext(g, '押中冠軍另送', 88, 160, { al: 'center', sz: 13 }); ctext(g, '飛車會模型', 88, 180, { al: 'center', b: 1, sz: 15, c: '#f2d27a' });
  if (cupUntil(D) === 0) ctext(g, `今天${['無風', '有風', '大風', '狂風'][SHL_TIME.windAt(S.t).level] || '無風'}`, 88, 206, { al: 'center', sz: 13 });
  const M = cdFcMods(c), L = Object.keys(M).map(f => `${D.foes[f].cart}（${D.foes[f].n}）${M[f] === 'new' ? '換了新弦' : '預賽擦撞過'}`);
  if (L.length) { ctext(g, '決賽前換零件：', 486, 186, { b: 1, sz: 13, c: '#f2d27a' }); L.forEach((t, i) => ctext(g, t, 486, 206 + i * 18, { sz: 13 })); }
}; }
{ const R0 = cupRule; cupRule = function (D) {
  if (D.id === 'cdfc') return [`${cupDate(D)}在${D.where}，預賽一組 ${cupHM(D.rounds[0])}、預賽二組 ${cupHM(D.rounds[1])}、決賽 ${cupHM(D.rounds[2])}。`,
    '只押不下場：飛的是飛車場五架車與飛車會的三個匠人。八架分兩組預賽，各取前兩名進決賽。',
    '看機師、車況、怕不怕風（看風袋）；大風天怕風的車可能半途摔出場。預賽完決賽前會換零件，榜上看得到。',
    '開飛前在榜上押冠軍（一屆一注，莊家抽一成）；押中另送一只飛車會模型（家具）。那天飛車場平常的兩場不開。',
    `冠軍車的匠人領 ${D.prize.gold[0]} 兩，亞軍 ${D.prize.gold[1]} 兩、季軍 ${D.prize.gold[2]} 兩。`].join('\n');
  const t = R0.apply(this, arguments);
  return D.id === 'cdsj' ? t + '\n八強壺在五步外，四強七步外，決賽換口小的壺；贏了加賽一題射覆，答對下一輪多一分。冠軍另得青龍軍聲望與一張經文拓本。' : t;
}; }

/* ---------- 發獎多的：雅集冠軍的拓本；飛車會冠軍車的匠人領獎、押中送模型 ---------- */
{ const A0 = cupAward; cupAward = function (D, c, champ) {
  const me = c.E.indexOf('me'); A0.apply(this, arguments);
  if (D.id === 'cdsj' && me >= 0 && champ === me) { addItem('zd_tuo', 1); log(`閔老夫子另外送你一張${ITEMS.zd_tuo.n}：「雅集魁首，這張你收著。」`, 'good'); save(); }
  if (D.id === 'cdfc') {
    const f = D.foes[c.E[champ]];
    if (cupHere(D) || c.bet) log(`${f.n}的${f.cart}奪冠，上台領了 ${D.prize.gold[0]} 兩。`, 'sys');
    if (c.bet && c.bet.ret) { log('押注的棚子另外送你一只飛車會模型。', 'good'); cupGiveTrophy('cup_cdfc'); save(); }
  }
}; }

/* ---------- 跟節接上：歲時頁的說明多一句；押注棚的人那天不收平常的注 ---------- */
UD_DO.dsx_shaijing += '午後客店有曬經雅集（投壺大賽）。';
UD_DO.hwx_feiche += '午後飛車會大賽（只押冠軍）。';
if (LN_NP.qg_fcclerk) LN_NP.qg_fcclerk['fest.hwx_feiche.on'] = ['今天不押平常的場，押冠軍去大賽榜。'];
