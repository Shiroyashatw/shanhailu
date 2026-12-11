'use strict';
/* V2-R「製作」面板：煉藥、烹食、打造、皮件、製符共用。規則在 craft.js；PF 改成圖示＋小遊戲（minigame.js）：
 *   左＝背包格子（只列這種製作用得到的料與引子；點一下放一件）；
 *   右上＝配方格子（做得出來的亮、缺料的暗；煉藥、烹食、製符多一格「自己配」＝放料、選引子火候，照舊能悟出新方子）；
 *   右中＝「材料圖示 ×幾 → 成品」，缺的標紅；說明全進提示框；
 *   右下＝小遊戲區：「開始」（空白鍵／Enter）玩一局，結果套到整批（做幾份只玩一次）；得心應手三次之後多「照老手感做」。
 * 鍵盤：空白鍵／Enter 開始、方向鍵選配方、Backspace 清空、Esc 關閉（玩的時候 Esc 放棄這一局）。
 * V2-JD 煉藥：沒認出的藥性寫「？」，預覽只算認得的；嚐一口、請教、修爐的按鈕。 */
const fxText = (id, I = ITEMS[id]) => [itemInfo(I).replace(/ · 價值 \d+$/, '').replace(/^價值 \d+$/, ''), I.cure ? '解毒' : '', I.cold ? '寒意 ' + (I.cold > 0 ? '+' : '−') + Math.abs(I.cold) : '', I.t === 'tool' ? ((SHL_DATA.ITEMS[id] || {}).desc || TYPE_NAME[I.t]).replace(/。.*$/, '') : ''].filter(Boolean).join(' · ');
// 一張方子要的料（文字）：一定要的料、每組挑一樣的（魚或…）
const recNeedTxt = (R, T) => Object.entries(Object.assign({}, R.mats, R.items)).map(([k, n]) => ITEMS[k].n + (n > 1 ? ' ' + n : '')).concat((R.anyOf || []).map(g => g.map(k => ITEMS[k].n).join('或'))).join('・') + (R.method && (T.methods || {})[R.method] ? '・' + T.methods[R.method].name : '');
const CRAFT_ANIM = { duan: 'forge', peng: 'cook', yao: 'cook', pi: 'skin', fu: 'write' };   // 製作面板按「做」時演哪一種（anim.js TA_ANIM）
// 一格材料（配方要的、放進去的）：右下角 ×幾、右上角身上有幾個；不夠就紅
const cpCell = (id, n, have, tip, act, arg) => `<button class="gc${have != null && have < n ? ' lack' : ''}" type="button"${act ? ` data-act="${act}" data-arg="${arg}"` : ''} data-g="${GTIP.push([{ id, n: 1 }, tip]) - 1}" aria-label="${esc(ITEMS[id].n)}"><img src="${itemIconURL(id)}" alt="">`
  + `<b class="br v${have != null && have < n ? ' no' : ''}">×${n}</b>${have != null ? `<b class="tr">${have}</b>` : ''}</button>`;
function craftPanel(sk, place) {
  const T = CK[sk], pw = sk === 'pi' ? '版型' : sk === 'duan' ? '圖樣' : sk === 'fu' ? '符譜' : '方子';
  openPanel({ live: 1, c: craftNew(sk, place), msg: '', at: ACT_AT && ACT_AT.slice(),   // at：撞的那座爐／鐵砧，做的時候朝它演
    rid: null, free: 0, qty: 1, last: null,   // rid：選中的配方；free：自己配；qty：做幾份；last：上一爐小遊戲的結果
    off(pl) { return !!this.rid && (!pl.R || pl.R.id !== this.rid); },   // 選了配方，放的料卻不是這一張（料不夠被清掉了）
    recs() { return craftRecipes(sk).filter(R => craftKnown(sk, R)); },
    canMake(R) { const t = Object.assign({}, this.c, { input: {} }); craftFill(t, R.id); const p = craftPlan(t); return !p.why.some(w => w !== p.st.why); },
    maxQty() {
      const c = this.c, ids = inputIds(c.input), L = sk !== 'duan' && T.leads[c.lead], fee = craftPlan(c).fee; let m = 9;
      for (const id in ids) m = Math.min(m, Math.floor(countItem(id) / ids[id]));
      if (L && L.item && !ids[L.item]) m = Math.min(m, countItem(L.item));
      if (fee) m = Math.min(m, Math.floor(P.gold / fee));
      return Math.max(1, m);
    },
    render() {
      const c = this.c, pl = craftPlan(c), st = pl.st, res = pl.res, yao = sk === 'yao', ico = (id) => `<img src="${itemIconURL(id)}" alt="">`;
      const propTxt = (list) => list.map(([p, v]) => T.props[p].name + ' ' + (Math.round(v * 10) / 10)).join('、');
      const matTxt = (id, gm) => propTxt(T.mats[id].filter(([p]) => !yao || propsKnown(id).includes(p)).map(([p, v]) => [p, v * gm])) + (yao ? '、？'.repeat(propsHidden(id)) : '');
      // 自己配、鍋裡空著：列出背包裡的料各帶什麼味性（藥性），看得出放哪幾樣會偏哪一類
      const freeMats = () => { const L = Object.keys(T.mats).filter(id => countItem(id) > 0); return L.length ? `<div class="fmats">${L.map(id => `<span>${ico(id)}${esc(ITEMS[id].n)}<small>${matTxt(id, 1)}</small></span>`).join('')}</div>` : ''; };
      // 左：背包裡這種製作用得到的料（一個品級一格；剩幾個）＋身上有的引子
      const mats = Object.keys(T.mats).flatMap(id => GRADE_ORDER.filter(q => countItem(id, q) > 0).map(q => { const k = matKey(id, q); return { id, q, n: countItem(id, q) - (c.input[k] || 0), k }; }));
      const leads = sk === 'duan' ? [] : T.leadOrder.filter(l => T.leads[l].item && countItem(T.leads[l].item) && !T.mats[T.leads[l].item]).map(l => ({ id: T.leads[l].item, n: countItem(T.leads[l].item), k: 'L:' + l }));
      const bag = mats.concat(leads);
      let left = `<h3 class="sec">背包<small>點一下放一件</small></h3>` + gridHTML(bag, { act: 'add', arg: (it) => it.k, dim: (it) => it.n <= 0,
        sel: (it) => (it.k.startsWith('L:') ? c.lead === it.k.slice(2) : !!c.input[it.k]), mark: (it) => (c.input[it.k] ? '×' + c.input[it.k] : ''),
        tip: (it) => (it.k.startsWith('L:') ? `${T.leadWord}：點一下改用${T.leads[it.k.slice(2)].name}` : `${T.propWord}：${matTxt(it.id, SHL_CRAFT_DATA.GRADES[it.q].mult)}${c.input[it.k] ? `\n已放 ${c.input[it.k]}` : ''}`), rows: 5 })
        + (bag.length ? '' : `<p class="note">背包裡沒有能${T.verb}的材料。</p>`);
      if (yao) {   // 嚐一口：耗一件，認出一種「？」
        const tz = Object.keys(T.mats).filter(id => countItem(id) > 0 && propsHidden(id) > 0).map(id => `<button class="tab taste" type="button" data-act="taste" data-arg="${id}" data-g="${GTIP.push([null, esc(`嚐一口${ITEMS[id].n}：耗一件，認出一種沒認出的藥性（毒傷身、迷會睡著、煞會加侵蝕）`)]) - 1}" aria-label="嚐一口${ITEMS[id].n}">${ico(id)}</button>`);
        if (tz.length) left += `<div class="tabs"><span class="tl">嚐一口</span>${tz.join('')}</div>`;
      }
      // 右上：配方格子
      const recs = this.recs(), ace = P.mgAce || {};
      const cells = recs.map(R => { const out = craftOut(sk, R), M = T.pickRecipe ? Object.assign({ [Object.keys(T.mats)[0]]: R.minCount }, R.items) : Object.assign({}, recMats(R), R.items);
        return { ic: itemIconURL(out), n: esc(R.name), act: 'rec', arg: R.id, sel: this.rid === R.id, dim: !this.canMake(R), br: ace[R.id] >= MGAME_ACE ? '★' : '',
          tip: `${esc(R.eff || fxText(out))}\n<small>${T.pickRecipe ? `${sk === 'pi' ? '皮料' : '礦料'} ${R.minCount}${R.items ? '・' + Object.keys(R.items).map(k => ITEMS[k].n + ' ' + R.items[k]).join('・') : ''}` : Object.keys(M).map(k => ITEMS[k].n + ' ' + M[k]).join('・')}${(R.yield || R.n || 1) > 1 ? '・一次 ' + (R.yield || R.n) + ' 個' : ''}</small>` }; });
      if (!T.pickRecipe) cells.push({ ic: mgameQURL(), n: '自己配', act: 'free', arg: '', sel: !this.rid && this.free, tip: `不照${pw}：自己放料、選${T.leadWord}和${T.methodWord}。配對了會悟出新${pw}。` });
      let right = `<h3 class="sec">${pw}<small>點一格</small></h3>${cellsHTML(cells, 1)}`;
      // 右中：材料 → 成品
      const R = this.rid && recs.find(x => x.id === this.rid), I = pl.out && ITEMS[pl.out];
      let row = '', head = '', lack = [];
      if (R) {
        const ids = inputIds(c.input), need = [];
        if (T.pickRecipe) {
          const aux = T.auxMats || [], core = Object.keys(ids).filter(k => !aux.includes(k) && !(R.items || {})[k]);
          if (core.length > 1) for (const k of core) need.push([k, ids[k], countItem(k)]);
          else { const k = core[0] || Object.keys(T.mats).find(m => !aux.includes(m)); need.push([k, R.minCount, countItem(k)]); }
          for (const k in R.items || {}) need.push([k, R.items[k], countItem(k)]);
        } else for (const [k, n] of Object.entries(Object.assign({}, recMats(R), R.items))) need.push([k, n, countItem(k)]);   // items：一定要有的料（薄荷水的薄荷）
        const L = sk !== 'duan' && (T.leads[c.lead] || T.leads[T.leadOrder.find(l => T.leads[l].item && (leadsOf(R) || [l]).includes(l))]);   // 還沒有引子：列第一種要帶的（缺的標紅）
        if (L && L.item && !need.some(x => x[0] === L.item)) need.push([L.item, 1, countItem(L.item)]);
        row = need.map(([k, n, h]) => cpCell(k, n, h, `要 ${n}・身上 ${h}`)).join('');
        lack = need.filter(([k, n, h]) => h < n).map(([k, n, h]) => `${ITEMS[k].n} ${n - h}`);   // 缺的料直接寫出來（不只「還沒放材料」）
        head = `<b>${esc(R.name)}</b>`;
      } else if (Object.keys(c.input).some(k => c.input[k] > 0)) {
        row = Object.keys(c.input).filter(k => c.input[k] > 0).map(k => { const [id, q] = matOf(k); return cpCell(id, c.input[k], null, `${q === 'white' ? '' : gradeName(q) + '・'}點一下拿回`, 'take', k); }).join('');
        head = `<b>${pl.hid ? '自己配' : pl.learn ? '悟出新' + pw : pl.R ? '對上「' + esc(pl.R.name) + '」' : '自己配'}</b>`;   // 有沒認出的藥性：不說對上哪一張
      }
      const outId = R ? craftOut(sk, R) : pl.out, n = R && pl.R !== R ? (R.yield || R.n || 1) : pl.n, outDim = !pl.out || (R && (pl.R !== R || pl.why.length));
      const pts = T.pickRecipe ? '' : (() => { const sr = pl.hid ? pl.seen : res; return `${T.propWord}：${propTxt(T.order.filter(p => sr.pts[p]).map(p => [p, sr.pts[p]])) || '—'}${pl.hid ? '、？' : ''}${sr.main ? `\n主性：${T.props[sr.main].name}（${sr.tier}）${sr.subs.length ? '・副性 ' + sr.subs.map(p => T.props[p].name).join('、') : ''}` : ''}`; })();
      const outCell = pl.hid ? `<span class="gc unk-ic" data-g="${GTIP.push([null, `<b>還說不準</b>\n有沒認出的${T.propWord}：煉了才知道會出什麼，煉過的料會記下起作用的${T.propWord}。也可以先嚐一口${SHOPS[c.place] ? '、或付錢請教' : ''}。\n${esc(pts)}`]) - 1}">？</span>`
        : outId ? `<span class="gc${outDim ? ' dim' : ''}" data-g="${GTIP.push([{ id: outId, n: 1 }, esc([pts, I ? fxText(pl.out) : ''].filter(Boolean).join('\n'))]) - 1}"><img src="${itemIconURL(outId)}" alt="">${n > 1 ? `<b class="br">×${n}</b>` : ''}</span>` : '';
      const tip = `${I && !pl.hid ? '品級 ' + oddsText(pl.odds) + '\n' : ''}成功 ${Math.round(pl.pOk * 100)}%${pl.pOk < 1 ? `（失手：${pl.bad ? ITEMS[pl.bad].n : '材料打廢'}）` : ''}\n${pl.hours} 小時・疲累 +${pl.fat}${pl.fee ? `・${pl.fee} 兩` : ''}\n小遊戲：得心應手＝成功率、品級往好推一小步；手忙腳亂＝往壞推一小步。`;
      const prompt = !row && !outId ? `<p class="note">${T.pickRecipe ? '選一張' + pw : this.free ? `點左邊的料放進來（點幾下放幾件）。哪一種${T.propWord}最多、到 ${T.mainMin || 2} 點，就成那一類；放對了會悟出新${pw}。` : `選一個${pw}，或「自己配」：點左邊的料放進來`}</p>${this.free && !T.pickRecipe ? freeMats() : ''}` : '';
      let detail = prompt || `<div class="dt-h">${head}${pl.hid ? '<small>還說不準</small>' : I && !R ? `<small>${esc(I.n)}${pl.n > 1 ? ' ×' + pl.n : ''}</small>` : ''}</div><div class="fml">${row}<span class="arr">→</span>${outCell}</div>`
        + `<p class="note">成功 ${Math.round(pl.pOk * 100)}%・${pl.hours} 小時${pl.fee ? `・${pl.fee} 兩` : ''} ${qHTML(tip)}</p>`;
      if (!T.pickRecipe && !R && (this.free || row)) {   // 自己配：引子、工法
        detail += `<div class="tabs"><span class="tl">${T.leadWord}</span>${T.leadOrder.map(id => `<button class="tab${c.lead === id ? ' on' : ''}${leadOk(sk, id) ? '' : ' dim'}" type="button" data-act="lead" data-arg="${id}">${T.leads[id].name}${T.leads[id].form ? '→' + T.forms[T.leads[id].form].name : ''}</button>`).join('')}`
          + `<span class="tl">${T.methodWord}</span>${craftMethods(c).map(id => `<button class="tab${c.method === id ? ' on' : ''}" type="button" data-act="method" data-arg="${id}" title="${esc(T.methods[id].note || '')}">${T.methods[id].name}</button>`).join('')}</div>`;
      }
      if (pl.hotSeen) detail += `<p class="note bad">毒與化毒相衝，一半機會炸爐（材料全毀、受傷 ${YAO_N().blastHp}、爐要修）</p>`;
      const why = lack.length ? ['缺 ' + lack.join('、')].concat(st.why ? [st.why] : []) : pl.why.length ? pl.why : this.off(pl) ? ['料不夠'] : [];
      if (why.length && (row || outId)) detail += `<p class="note bad">${esc(why.join('；'))}</p>`;
      right += `<div class="detail" data-out="${pl.hid ? '?' : pl.out || ''}">${detail}</div>`;
      // 右下：小遊戲區
      const k = MGAME_KIND[sk], g = MGAME && MGAME.panel === this ? MGAME : null, shown = g && g.res ? g.res : !g && this.last;
      right += `<div class="mg"><canvas class="mgc" width="${MGW}" height="${MGH}"></canvas><p class="mg-tip">${g ? (g.res ? '' : g.first ? MGAME_HINT[k] : MGAME_TITLE[k]) : `${MGAME_TITLE[k]}・按開始`}</p>`
        + (shown ? `<b class="mg-res r${'好普差'.indexOf(shown)}">${MGAME_NAME[shown]}</b>` : '') + '</div>';
      const vet = this.rid && (P.mgAce || {})[this.rid] >= MGAME_ACE && !g, mq = this.maxQty();
      right += `<div class="acts"><span class="qty"><button class="tab" type="button" data-act="qty" data-arg="-1"${this.qty <= 1 ? ' disabled' : ''}>−</button><b>${Math.min(this.qty, mq)} 份</b><button class="tab" type="button" data-act="qty" data-arg="1"${this.qty >= mq ? ' disabled' : ''}>＋</button></span>`
        + `<button class="btn" type="button" data-act="make"${pl.why.length || g || this.off(pl) || !Object.values(c.input).some(n => n > 0) ? ' disabled' : ''}>${T.verb}（空白鍵）</button>`
        + (vet ? `<button class="btn ghost" type="button" data-act="vet"${pl.why.length || this.off(pl) ? ' disabled' : ''} title="得心應手過 ${MGAME_ACE} 次了：不玩，直接用普通那一檔做">照老手感做</button>` : '')
        + `<button class="btn ghost" type="button" data-act="clear">清空</button></div>`;
      const teach = craftTeachable(c).map(R => `<button class="tab" type="button" data-act="learn" data-arg="${R.id}" data-g="${GTIP.push([null, `<b>${esc(R.name)}</b>\n${esc(R.eff || '')}\n<small>要：${esc(recNeedTxt(R, T))}</small>`]) - 1}">學「${R.name}」${R.src.teach.cost} 兩</button>`);   // 滑過去看要什麼料
      if (teach.length) right += `<div class="tabs"><span class="tl">${sk === 'duan' ? '買圖樣' : '學'}</span>${teach.join('')}</div>`;
      if (yao && SHOPS[c.place]) {   // 請教、修爐（店裡的爐）
        const fx = yaoRepairs(c).map(r => `<button class="tab" type="button" data-act="fix" data-arg="${r.key}">${r.name} ${r.cost} 兩</button>`);
        const ask = Object.keys(T.mats).some(id => countItem(id) > 0 && propsHidden(id) > 0) && !st.why ? `<button class="tab" type="button" data-act="ask" title="店裡的人說出你背包裡一樣料的一種沒認出的藥性">請教 ${YAO_N().teachCost} 兩</button>` : '';
        if (fx.length || ask) right += `<div class="tabs"><span class="tl">藥爐</span>${ask}${fx.join('')}</div>`;
      }
      requestAnimationFrame(() => { if (PANEL === this) mgameIdle(sk); });
      return { title: `${T.name}<small>${esc(st.name)}${st.why ? `・<span class="bad">${esc(st.why)}</span>` : ''}</small>`, cls: 'wide craft' + (g ? ' playing' : ''), body: `${this.msg ? `<p class="say me">${esc(this.msg)}</p>` : ''}<div class="cp"><div>${left}</div><div>${right}</div></div><p class="keyl"><b>方向鍵</b> 選${pw}・<b>空白鍵</b>／<b>Enter</b> ${T.verb}・<b>Backspace</b> 清空・<b>Esc</b> 關上</p>` };
    },
    key(code) {
      if (MGAME && MGAME.panel === this) { if (code === 'Escape') { mgameStop(); renderPanel(); return true; } return mgameKey(code); }
      if (code === 'Space' || code === 'Enter' || code === 'NumpadEnter') { this.on.make.call(this); if (PANEL) renderPanel(); return true; }
      if (code === 'Backspace') { this.on.clear.call(this); renderPanel(); return true; }
      const ids = this.recs().map(R => R.id).concat(T.pickRecipe ? [] : ['']), at = ids.indexOf(this.rid ? this.rid : this.free ? '' : null), to = gridStep(code, ids.length, at);
      if (to === null) return false;
      if (to >= 0) { if (ids[to]) this.on.rec.call(this, ids[to]); else this.on.free.call(this); renderPanel(); }
      return true;
    },
    // 開始之前：做不了的照舊在面板上說為什麼（craftMake 會寫原因）。回 true＝可以開始
    ready() {
      const c = this.c, pl = craftPlan(c);
      if (this.off(pl)) { this.msg = `料不夠，做不了「${this.recs().find(R => R.id === this.rid).name}」。`; return false; }   // 選了配方、手上的料卻對上別的：不做
      if (!pl.why.length && !dangerNear() && !(pl.fee && P.gold < pl.fee)) return true;
      const n = S.log.length; craftMake(c); this.msg = S.log.slice(n).map(m => m.t).join('') || lastLog(); return false;
    },
    // 照小遊戲那一檔做 qty 份：各份照舊各自擲骰，只有手感那一檔共用；收起面板在爐前演一段（整批一次、最長 0.9 秒；時間照舊由 craftMake 一份一份過）
    go(tier) {
      const c = this.c, pl = craftPlan(c), qty = Math.min(this.qty, this.maxQty()), rid = this.rid;
      const run = () => {
        const n0 = S.log.length; let r = false, made = 0; MGAME_CUR = tier;
        try { for (let i = 0; i < qty; i++) { if (i && rid) craftFill(c, rid); if (craftPlan(c).why.length || S.over || S.arrest) break; r = craftMake(c); made++; } }
        finally { MGAME_CUR = null; }
        if (made && tier === '好' && rid) { const a = P.mgAce || (P.mgAce = {}); a[rid] = (a[rid] || 0) + 1; }
        if (rid && !S.over) craftFill(c, rid);   // 停在同一張配方上，料照身上剩的重填
        this.last = made ? tier : null; this.qty = Math.min(this.qty, this.maxQty());
        this.msg = S.log.slice(n0).map(m => m.t).join('') || lastLog(); return r;
      };
      if (window.ACT_FAST) return run();
      ACT_AT = this.at;
      try { return actRing(pl.hours * 60 * qty, T.verb + (pl.out && !pl.hid ? ITEMS[pl.out].n : ''), () => { const r = run(); if (!PANEL && !S.over && !S.arrest) openPanel(this); return r; }, { anim: CRAFT_ANIM[sk], still: 1, cap: 900 }); }
      finally { ACT_AT = null; }
    },
    on: {
      add(k) {
        if (k.startsWith('L:')) { this.c.lead = k.slice(2); return; }
        const c = this.c, st = craftStation(c), kinds = Object.keys(c.input).filter(x => c.input[x] > 0);
        if (!T.pickRecipe && this.rid) { this.rid = null; this.free = 1; }   // 照方子放好的料再多放：變成自己配
        this.msg = !c.input[k] && kinds.length >= st.slots ? `${st.name}只有 ${st.slots} 格。` : Object.values(c.input).reduce((a, n) => a + n, 0) >= st.cap ? `${st.name}最多放 ${st.cap} 件。` : '';
        if (!this.msg) { c.input[k] = (c.input[k] || 0) + 1; this.last = null; } },
      take(k) { const c = this.c; if (c.input[k] > 0 && --c.input[k] === 0) delete c.input[k]; this.msg = ''; },
      lead(id) { this.c.lead = id; },
      method(id) { this.c.method = id; },
      rec(id) { craftFill(this.c, id); this.rid = id; this.free = 0; this.qty = 1; this.msg = ''; this.last = null; },
      free() { this.rid = null; this.free = 1; this.c.input = {}; this.qty = 1; this.msg = ''; this.last = null; },
      qty(d) { this.qty = clamp(this.qty + +d, 1, this.maxQty()); },
      learn(id) { craftLearn(this.c, id); this.msg = lastLog(); },
      clear() { this.c.input = {}; this.rid = null; this.c.pick = null; this.msg = ''; this.last = null; },
      taste(id) { const n = S.log.length; craftTaste(id); this.msg = S.log.slice(n).map(m => m.t).join('') || lastLog(); if (S.over) closePanel(); },
      ask() { craftTeach(this.c); this.msg = lastLog(); },
      fix(k) { yaoRepair(this.c, k); this.msg = lastLog(); },
      // 開始：玩一局小遊戲，結果套到整批。測試鉤 MG_TEST 直接給結果；ACT_FAST（舊測試）當普通、不玩
      make() {
        if (MGAME || !this.ready()) return;
        const t = window.MG_TEST || (window.ACT_FAST ? '普' : null); if (t) return void this.go(t);
        this.msg = ''; this.last = null;
        mgameStart(sk, profLv(T.prof), (tier) => { if (PANEL === this) this.go(tier); });
      },
      vet() { if (!MGAME && this.ready()) this.go('普'); }
    } });
  { const R = PANEL.recs().find(R => PANEL.canMake(R)); if (R) { PANEL.on.rec.call(PANEL, R.id); renderPanel(); } }   // 一打開就選好第一張做得出來的：材料、成品、按鈕都是亮的
}
