/* 《山海錄》DEV-UI2-b／-e 工作台（SPEC-UI2 第 6 節）：藥爐、鍛爐、符案、灶、皮架共用的整頁骨架（D.BENCH[sk].on；UI2-e 起五種都開）。
 * ・整頁：畫在中欄主體 140–636（建築的標頭、狀態列、日誌留著）；外框仍是 data-testid="overlay-<key>"，S.overlay 的值與開法不變（G.openFurnace、G.openCraft）。
 *   左：行囊裡能用的材料（點一下放一件、拖進爐口放一整疊、嚐）｜中：器具的畫（js/bench_draw.js）＋爐口上的投料格｜右：引、火候、預覽、引→成品、煉／清空／連煉／再一爐／修／摻水｜下：圖譜與請教。
 *   testid 全照 SHL_CRAFT.panel（furnace、fslot-*、flead、flead-*、fmethod-*、fout、btn-brew、btn-fclear、fknown、fest、fpreview、fwarn、fherb-*、taste-*、frec-*、flearn-*、btn-teach、btn-repair、btn-collect），另有 btn-dilute。
 * ・動畫是重播（6.4）：按「煉」照舊呼叫 G.furnaceBrew → SHL_CRAFT.brew，規則一次算完、結尾記 HOOKS.lastCraft；ui.js 整頁重繪前先問 hold()：
 *   看到新的一爐就在「還沒重畫的舊畫面」上演 2.7 秒（行囊、日誌在演完才換），播完才重畫成結算完的樣子，停在結果卡（bench-result）。
 *   點一下（整頁一層透明幕）、空白鍵、Esc 跳過；?fx=0、系統減少動態、選單「不演」直接是結果卡；選單「快」每段減半（localStorage shl-bench）。
 * ・連煉 ×n（Q4 甲）：材料夠幾爐連幾爐、上限 10；每爐照規則各自結算；炸爐、材料不夠、再煉會出事（同 DEV-FEEL 的推算）就停；只演第一爐，結果卡逐爐列。
 * ・R＝再一爐（同樣的料、引、火候）；建築首頁的藥爐卡上有「再煉」捷徑（js/ui_bp.js）。
 * ・UI2-e：每種技能自己的段落狀態在 ST[sk]（鍛爐：燒紅、錘打、淬火；符案：鋪紙、研墨、落筆；灶：下料、煮烤燻醃；皮架：刷鞣料、刮、晾）；先選圖樣的技能圖樣在最上面；
 *   落款（btn-forge-sign）、硝皮（btn-tan）在工作台裡；器具被行會階級鎖住時給一顆連到行會子頁的鈕（bench-guild）；首頁卡的「再做」是 again:<sk>。
 * ・UI2-f：舊浮層（?bp=0）拿掉了，五種製作只有這一頁。接口：on(S)、sk(S)、html(S, U)、hold(S)、after(S)、act(v)、menuHtml()、state()（測試）。
 */
'use strict';
window.SHL_BENCH = (function () {
  const D = window.SHL_DATA, G = window.SHL, DR = () => window.SHL_BENCH_DRAW;
  const K = () => G._k, CR = () => G.Craft, STR = () => D.BENCH_STR;
  const FX = window.SHL_STAGE ? window.SHL_STAGE.fx : !/[?&]fx=0/.test(location.search) && !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const KEY = 'shl-bench', MODES = ['full', 'fast', 'off'];
  let mode = 'full';
  try { const v = localStorage.getItem(KEY); if (MODES.indexOf(v) >= 0) mode = v; } catch (e) { /* 私密視窗：照預設 */ }
  const RAR_COL = { blue: '#5b8fc9', rare: '#d6b24a', legend: '#e07a2e' };
  const tx = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (o[k] === undefined ? m : o[k]));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let U = null, seen = 0, card = null, PLAY = null, raf = 0, batching = false, prevSlots = null;
  let STP = { ov: null, i: 0 }, seenOpen = 0;
  ['openFurnace', 'openCraft'].forEach((k) => { const f = G[k]; if (f) G[k] = function () { seenOpen++; const r = f.apply(this, arguments); refill(); return r; }; }); // 每次打開工作台都從預設那一步開始 // UI-D 方案乙：三步（0 打什麼？｜1 放哪塊料？｜2 就這樣打？）；換一個工作台從預設那一步開始（C3：做得出來停在確認、放了料停在放料）
  const last = () => (K() && K().HOOKS.lastCraft) || null;
  // RULES C3：打開時投料格是空的，就照上次的料（打造：選著的圖樣；其他：上一爐）再放一次；料不夠就停在放料那一步、把缺的格標出來（MISS）
  let MISS = null;
  function refill() {
    const S = K() && K().S, sk = S && skOf(S); MISS = null; if (!sk || !on(S)) return;
    const F = infoOf(sk), T = CR().K(sk), LC = last(); if (F.total) return;
    const R = T.pickRecipe && F.pick ? CR().recipe(sk, F.pick) : null;
    const want = R ? Object.keys(R.mats).map((k) => ({ k, n: R.mats[k] })) : LC && LC.sk === sk ? LC.input : [];
    const have = (x) => (R ? G.countItem(x.k) : G.countMat(x.k, x.q || 'white'));
    const miss = want.filter((x) => have(x) < x.n);
    if (miss.length) MISS = { sk, n: seenOpen, cells: miss.map((x) => ({ k: x.k, q: x.q, n: x.n, have: have(x) })) };
    else if (R) CR().fill(sk, R.id); else want.forEach((x) => CR().add(sk, x.k, x.n, undefined, x.q || 'white'));
    STP.n = -1; K().emit(); // 預設那一步照放好（或缺）的料重算
  }

  // ---------- 這一頁是哪個技能、開不開 ----------
  const skOf = (S) => (S.overlay === 'furnace' ? 'yao' : S.overlay ? G.craftSkOf(S.overlay) : null);
  function on(S) { const sk = S && skOf(S), B = sk && D.BENCH[sk]; return !!(B && B.on && (S.scene === 'town' || S.scene === 'wild')); }
  const infoOf = (sk) => (sk === 'yao' ? G.furnaceInfo() : CR().info(sk));
  const brewOnce = (sk) => (sk === 'yao' ? G.furnaceBrew() : CR().brew(sk));
  const playable = () => FX && mode !== 'off';
  const MUT = (m) => (m >= 0.15 ? '高' : m >= 0.08 ? '中' : '低');

  // ---------- 畫面 ----------
  function html(S, u) {
    U = u;
    const sk = skOf(S), T = CR().K(sk), BD = D.BENCH[sk], F = infoOf(sk), st = F.station, P = F.preview, X = STR();
    const ico = U.ico, pos = U.pos, gName = CR().gName, DK = T.dropKey || T.sessKey || 'craft.' + sk;
    const icoK = (k) => { const a = ico(k, D.ITEMS[k].g, 32); return a.indexOf("px ic-") >= 0 || !D.ITEMS[k].ic ? a : ico(D.ITEMS[k].ic, D.ITEMS[k].g, 32); }; // UI2-e：沒有自己圖示的料（熟皮）借行囊用的那張圖
    const L = last(), cardOn = card && L && card.n === L.n && L.sk === sk;
    const pk = !!T.pickRecipe; // 先選圖樣的技能（打造、皮件）：圖樣那塊在最上面（6.5）
    let h = '<div class="overlay bench' + (S.scene === 'wild' ? ' wild' : '') + '" data-testid="overlay-' + S.overlay + '" data-sk="' + sk + '">';
    const rows = pk ? Math.max(1, Math.min(4, Math.ceil((CR().knownList(sk).length + CR().teachable(sk).length) / 5))) : 0; // 圖樣有幾列，底下的材料、器具就往下挪多少
    h += '<div class="cpan bnch' + (pk ? ' bn-pk' : '') + '" data-testid="furnace" data-mode="' + P.mode + '" data-sk="' + sk + '"' + (pk ? ' style="--rh:' + (22 + rows * 40) + 'px;--rt:' + (58 + 22 + rows * 40) + 'px"' : '') + '>';
    // 標題列：收起、器具名、熟練
    const where = st.src === 'bld' ? st.name : st.sname || st.name || T.station;
    h += '<div class="bn-top"><button class="btn bn-back" data-a="overlay" data-v="' + S.overlay + '" data-testid="bench-close">' + X.home + '<small>Esc</small></button>';
    h += '<h2 class="bn-ttl">' + esc(T.station + '・' + where) + '<span class="bn-sub">' + esc([st.grade ? D.RARITY[st.grade].name : '', st.slots + ' 格', st.mut !== undefined ? '變異' + MUT(st.mut || 0) : '', T.name + ' ' + G.profLv(T.prof), T.dexName + '在「記事」'].filter(Boolean).join('・')) + '</span></h2></div>'; // h2：舊浮層的標題也是 h2（器具名、格數），既有測試照讀
    // 三步（RULES C1–C4、I2）：點表示做到哪（●●○），一步一問；淬火、工法是第 2 步的選填小鈕；第 3 步點錘子、點鉆或空白鍵開打
    const can0 = st.ok && P.mode !== 'empty' && !!F.lead;
    if (STP.ov !== S.overlay || STP.n !== seenOpen) STP = { n: seenOpen, ov: S.overlay, i: can0 ? 2 : F.total > 0 || F.pick || (MISS && MISS.n === seenOpen) ? 1 : 0 };
    const stp = STP.i, Q = tx(X.q[stp], { verb: T.verb });
    h += '<div class="bn-steps" data-testid="bench-steps" data-step="' + stp + '"><span class="bn-dots">' + [0, 1, 2].map((k) => (k <= stp ? '●' : '○')).join('') + '</span><b data-testid="bench-q">' + esc(Q) + '</b>'
      + (stp ? '<button class="btn" data-a="bench" data-v="step:-1" data-testid="bench-prev">' + X.prev + '</button>' : '') + (stp < 2 ? '<button class="btn gold" data-a="bench" data-v="step:1" data-testid="bench-next">' + X.next + '</button>' : '<em data-testid="bench-hint">' + esc(st.ok ? X.hit : tx(X.off, { why: whyOf(st) })) + '</em>') + '</div>';
    h = h.replace('class="cpan bnch', 'data-step="' + stp + '" class="cpan bnch');
    // 左：行囊的材料
    const mats = matsOf(sk);
    h += '<div class="bn-mats" data-testid="bench-mats"><div class="cttl" style="left:0;top:0" title="' + X.matsTip + '">' + X.mats + '</div>';
    mats.forEach((x, j) => {
      const xx = (j % 4) * 42, yy = 16 + Math.floor(j / 4) * 58, left = x.n - x.used, unk = CR().unknownCount(sk, x.k);
      const kp = CR().knownProps(sk, x.k).map((p) => T.props[p].name).join('、') + (unk ? '、？' : '');
      const tid = x.k + (x.q === 'white' ? '' : '-' + x.q);
      h += '<div class="cell click r-' + x.q + (left > 0 ? '' : ' fused') + '" data-a="crAdd" data-v="' + sk + ':' + x.k + ':' + x.q + '"' + (x.pi >= 0 && left > 0 ? ' data-drag="pack:' + x.pi + '"' : '') + ' data-testid="fherb-' + tid + '" tabindex="0" title="' + esc(D.ITEMS[x.k].name + (x.q !== 'white' ? '（' + gName(x.q) + '）' : '') + '：' + kp + '。點一下放一件，拖進爐口放一整疊') + '" style="' + pos(xx, yy, 40, 40) + '">' + icoK(x.k) + '<span class="n">' + left + '</span></div>';
      if (!T.noTaste) h += '<button class="btn ctaste' + (unk ? '' : ' dis') + '" ' + (unk ? '' : 'disabled') + ' data-a="crTaste" data-v="' + sk + ':' + x.k + ':' + x.q + '" data-testid="taste-' + tid + '" title="' + (unk ? '嚐一口：馬上知道一種沒發現的' + T.propWord + '（耗 1 件；毒、迷、煞要付代價）' : '已經全認出來了') + '" style="' + pos(xx, yy + 42, 40, 14) + '">' + (unk ? X.taste : '—') + '</button>';
    });
    if (!mats.length) h += '<div class="sub" style="position:absolute;left:0;top:22px;white-space:normal">' + X.noMats + '</div>';
    h += '</div>';
    // 中：器具的畫＋爐口上的投料格（整塊也收拖放：放進第一個空格）
    h += '<div class="bn-stage" data-drop="' + DK + ':-1" data-testid="bench-stage" data-seg="idle"' + (stp === 2 && can0 ? ' data-a="crBrew" data-v="' + sk + '" title="' + X.hit + '"' : '') + '><canvas width="' + DR().W + '" height="' + DR().H + '" data-testid="bench-canvas"></canvas>';
    const n = F.slots.length, sx = 180 - (n * 44 - 4) / 2, miss = MISS && MISS.sk === sk && MISS.n === seenOpen && !F.total ? MISS.cells : [];
    F.slots.forEach((x, i) => {
      const css = pos(sx + i * 44, 8, 40, 40), m = miss[i];
      if (m) { h += '<div class="cell bn-slot miss" data-drop="' + DK + ':' + i + '" data-testid="fslot-' + i + '" data-miss="' + m.k + '" title="' + esc(D.ITEMS[m.k].name + ' ' + m.have + '/' + m.n) + '" style="' + css + '">' + icoK(m.k) + '<span class="n">' + m.have + '/' + m.n + '</span></div>'; return; } // 缺料：上次的料、標紅
      h += x ? '<div class="cell click bn-slot r-' + (x.q || 'white') + '" data-a="crTake" data-v="' + sk + ':' + i + '" data-drop="' + DK + ':' + i + '" data-testid="fslot-' + i + '" data-k="' + x.k + '" data-n="' + x.n + '" title="' + esc(D.ITEMS[x.k].name + (x.q && x.q !== 'white' ? '（' + gName(x.q) + '）' : '')) + '：點一下拿回一件" style="' + css + '">' + icoK(x.k) + '<span class="n">' + x.n + '</span></div>'
        : '<div class="cell empty bn-slot" data-drop="' + DK + ':' + i + '" data-testid="fslot-' + i + '" style="' + css + '">投</div>';
    });
    h += '<div class="bn-cap">' + F.total + '/' + st.cap + ' 件' + (st.fee ? '・每次 ' + st.fee + ' 兩' : '') + '</div>';
    if (!st.ok && !cardOn) h += '<div class="bn-off" data-testid="bench-off"><b>' + esc(tx(X.off, { why: whyOf(st) })) + '</b>' + (st.locked ? lockHtml(BD) : '<span>' + esc(st.broken ? X.how.broken : /火/.test(st.why) ? X.how.fire : X.how.shut) + '</span>') + '</div>';
    if (cardOn) h += cardHtml(sk, T);
    h += '</div>';
    // 右：這一爐
    h += '<div class="bn-side">';
    h += '<div class="cttl" style="left:0;top:0">' + T.leadWord + '</div>';
    F.leads.forEach((x, j) => {
      const LL = T.leads[x.id], how = LL.form && T.forms[LL.form] ? T.forms[LL.form].how : LL.desc || '';
      h += '<button class="btn cchip' + (x.on ? ' on' : '') + (!x.ok ? ' off' : '') + '" data-a="crLead" data-v="' + sk + ':' + x.id + '" data-testid="flead-' + x.id + '" title="' + esc(x.name + (x.form ? '→' + x.form : '') + '：' + how) + '" style="' + pos(j * 47, 14, 44, 26) + '">' + x.name + '<span>' + (x.form ? x.form + '・' : '') + (x.free ? (x.ok ? '有' : '無') : x.n) + '</span></button>';
    });
    h += '<div class="cttl" style="left:0;top:44px">' + T.methodWord + '</div>';
    F.methods.forEach((x, j) => { h += '<button class="btn cchip' + (x.on ? ' on' : '') + '" data-a="crMethod" data-v="' + sk + ':' + x.id + '" data-testid="fmethod-' + x.id + '" title="' + esc(x.name + (x.note ? '：' + x.note : '')) + '" style="' + pos(j * 60, 58, 56, 22) + '">' + x.name + '</button>'; });
    // 預覽
    const ks = T.order.filter((p) => P.pts[p]);
    const sums = ks.map((p) => T.props[p].name + ' ' + Math.round(P.pts[p] * 10) / 10).join('・');
    const PR = T.pickRecipe && F.pick ? CR().recipe(sk, F.pick) : null;
    const est = !F.total ? '' : PR ? '圖樣：' + PR.name : P.main ? '預計：' + T.props[P.main].name + '為主（' + P.tier + '）' + (P.subs.length ? '・副性 ' + P.subs.map((p) => T.props[p].name).join('、') : '') + (P.form ? '・' + P.form : '') : '預計：沒有' + T.propWord + '達到 ' + T.mainMin + ' 點，會是一鍋' + T.S.mixed + (P.form || '湯');
    const R = P.recipe, M = T.methods[F.method] || {}, hrs = M.hours != null ? M.hours : T.N.hours, tm = M.delay ? '隔日取' : hrs + ' 小時';
    const line = !F.total ? '還沒放材料' : !F.lead ? T.S.noLead + '：選一種' + T.leadWord : R ? '成品：' + R.name + '・' + R.eff + '（' + tm + '）' : sk !== 'yao' && T.S.freeLine ? T.S.freeLine + '（' + tm + '）' : '自由配：無名' + (P.form || '') + '，效果少兩成半、賣七成（' + tm + '）'; // UI2-e：自由打、自由畫的說明照技能表
    const warn = []; if (!st.ok) warn.push(whyOf(st));
    if (F.lead && !F.leads.find((x) => x.id === F.lead).ok) warn.push(T.leads[F.lead].free ? T.S.noWater : '身上沒有' + T.leads[F.lead].name);
    h += '<div class="cprev bn-prev"><div data-testid="fknown">已知' + T.propWord + '：' + (sums || (F.total ? '（看不出來）' : '—')) + (P.unknown ? '・<b class="gold">？</b>' : '') + '</div><div data-testid="fest">' + esc(est) + '</div>';
    h += '<div class="fline' + (R ? ' jade' : P.mode === 'free' ? ' gold' : '') + '" data-testid="fpreview">' + esc(line) + '</div><div class="red" data-testid="fwarn">' + esc(warn.join('；')) + '</div></div>';
    // 引 → 成品，主要按鈕
    const Ld = F.lead && T.leads[F.lead];
    h += '<div class="cell clead' + (Ld ? '' : ' empty') + '" data-testid="flead" title="' + T.leadWord + '" style="' + pos(0, 160, 40, 40) + '">' + (Ld ? (Ld.item ? icoK(Ld.item) : '<b class="cw">' + Ld.name + '</b>') : '引') + '</div><div class="carr" style="left:44px;top:170px">→</div>';
    if (P.recipe) h += '<div class="cell fout" data-testid="fout" title="' + esc(P.recipe.name + '：' + P.recipe.eff) + '" style="' + pos(62, 160, 40, 40) + '">' + ico(CR().recipeIcon(T, P.recipe, null), P.recipe.g, 32) + '</div>';
    else h += '<div class="cell empty fout' + (P.mode === 'free' ? ' q' : '') + '" data-testid="fout" style="' + pos(62, 160, 40, 40) + '">' + (P.mode === 'free' ? '？' : '成') + '</div>';
    const can = st.ok && P.mode !== 'empty' && F.lead;
    h += '<button class="btn cbrew' + (can ? ' dark' : ' dis') + '" ' + (can ? '' : 'disabled') + ' data-a="crBrew" data-v="' + sk + '" data-testid="btn-brew" style="' + pos(110, 160, 124, 40) + '">' + T.verb + '</button>';
    h += '<div class="bn-row">';
    h += '<button class="btn' + (F.total ? '' : ' dis') + '" ' + (F.total ? '' : 'disabled') + ' data-a="crClear" data-v="' + sk + '" data-testid="btn-fclear">清空</button>';
    const bn = can ? batchN(sk) : 0;
    if (bn > 1) h += '<button class="btn gold" data-a="bench" data-v="batch" data-testid="bench-batch" title="材料夠 ' + bn + ' ' + X.unit[sk] + '（上限 10）；每' + X.unit[sk] + '照規則各自結算，炸爐或會出事就停">' + tx(X.batch, { verb: T.verb, n: bn }) + '</button>';
    if (!cardOn && L && L.sk === sk) h += againBtn(sk, '');
    const rp = CR().repairInfo(sk);
    if (rp.length) h += '<button class="btn gold" data-a="crRepair" data-v="' + sk + ':' + rp[0].key + '" data-testid="btn-repair">修' + esc(rp[0].name.replace(/的.*$/, '')) + ' ' + rp[0].cost + '兩</button>';
    else { const wt = CR().waiting(sk).filter((w) => w.here); if (wt.length) { const rd = wt.filter((w) => w.ready); h += '<button class="btn' + (rd.length ? ' gold' : ' dis') + '" ' + (rd.length ? '' : 'disabled') + ' data-a="crCollect" data-v="' + sk + '" data-testid="btn-collect">' + (rd.length ? '取出' + esc(rd[0].name) : '第 ' + wt[0].ready + ' 日取') + '</button>'; } }
    const RT = window.SHL_ROUTE; // UI2-e：落款開關、硝皮原本在建築首頁的卡上，搬進工作台（testid 不變；鈕本身照舊由行會的檔畫）
    if (BD.extra.includes('sign') && RT && RT.forge) h += bare(RT.forge.stripHtml());
    if (BD.extra.includes('tan') && RT && RT.leather) h += bare(RT.leather.stripHtml());
    if (BD.extra.includes('dilute')) { const FKX = window.SHL_ROUTE && window.SHL_ROUTE.heal && window.SHL_ROUTE.heal.fake; if (FKX && S.pack.some(FKX.canDilute)) { const DL = T.dilute; h += '<button class="btn" data-a="black" data-v="dilute" data-testid="btn-dilute" title="' + esc(DL.S.note) + '">' + DL.S.btn + '</button>'; } } // DEV-DARK-b：摻水假藥（SPEC-UI2 5.1：屬於藥爐工作台）
    h += '</div></div>';
    // 下：圖譜（點一下填料）與這裡能學的；請教
    h += '<div class="bn-recs"><div class="cttl" style="left:0;top:0">' + (pk ? (T.S.recTitle || '已會的圖樣（點一下選用）') : X.recs) + '</div>';
    if (BD.extra.includes('teach') && st.src === 'bld' && !T.noTeach) h += '<button class="btn" data-a="crTeach" data-v="' + sk + '" data-testid="btn-teach" title="付 ' + T.N.teachCost + ' 兩，請店裡的人說出你身上一樣材料的一種沒發現的' + T.propWord + '" style="' + pos(pk ? 540 : 664, 0, 116, 18) + '">請教' + T.propWord + ' ' + T.N.teachCost + '兩</button>';
    if (pk) h += '<button class="btn cchip' + (F.pick ? '' : ' on') + '" data-a="crPick" data-v="' + sk + ':" data-testid="fpick-free" title="' + esc(T.S.freeTip || '不照圖樣，自由製作') + '" style="' + pos(664, 0, 116, 18) + '">' + esc(T.S.freeBtn || '自由製作') + '</button>';
    const kl = CR().knownList(sk);
    const cards = T.recipes.filter((Rx) => kl.includes(Rx.id)).map((Rx) => ({ Rx, teach: null })).concat(CR().teachable(sk).map((Rx) => ({ Rx, teach: Rx.src.teach })));
    cards.forEach(({ Rx, teach }, j) => {
      const lk = teach ? [] : CR().lack(sk, Rx), nc = pk ? 5 : 4, x = (j % nc) * (pk ? 157 : 196), y = 22 + Math.floor(j / nc) * 40; // 先選圖樣的：一列五張（圖樣多，放在上面不能太高）
      const on = pk ? F.pick === Rx.id : R && R.id === Rx.id, act = teach ? 'crLearn' : pk ? 'crPick' : 'crFill';
      const sub = teach ? '學 ' + teach.cost + ' 兩' : lk.length ? '缺' + lk.map((l) => l.split(' ')[0]).join('、') : CR().condText(sk, Rx);
      h += '<div class="frec' + (lk.length || teach ? ' dim' : '') + (on ? ' on' : '') + '" data-a="' + act + '" data-v="' + sk + ':' + Rx.id + '" data-testid="' + (teach ? 'flearn-' : 'frec-') + Rx.id + '" tabindex="0" title="' + esc(Rx.name + '（' + T.recipeGrades[Rx.grade].name + '）：' + Rx.eff + '。條件：' + CR().condText(sk, Rx) + (lk.length ? '。缺：' + lk.join('、') : '')) + '" style="' + pos(x, y, pk ? 151 : 190, 36) + '"><b>' + Rx.name + '<i class="rg rg-' + Rx.grade + '">' + T.recipeGrades[Rx.grade].name + '</i></b><span>' + esc(sub) + '</span></div>';
    });
    h += '</div>';
    const ft = X.foot && X.foot[sk], XD = ft && CR().dex(sk); // UI2-f：先選圖樣的（鍛爐、皮架）整頁最底下原本空著：放原本鍛爐列、皮架列上的那兩行說明
    if (ft && rows <= 2) h += '<div class="bn-foot" data-testid="bench-foot" style="top:' + (58 + 22 + rows * 40 + 248) + 'px"><p>' + esc(ft) + '</p><p>' + esc(tx(X.footDex[sk], { name: XD.name, rk: XD.recKnown, ra: XD.recAll, f: XD.found, a: XD.all })) + '</p></div>';
    h += '</div></div>';
    return h;
  }
  // 行囊裡能用的材料（同 SHL_CRAFT.panel；多記行囊第幾格，給拖放用）
  function matsOf(sk) {
    const S = K().S, sl = CR().sess(sk).slots, out = [];
    S.pack.forEach((it, i) => {
      if (!it || it.k === 'eq' || it.m || !CR().isMat(sk, it.k)) return;
      const q = it.q || 'white', o = out.find((x) => x.k === it.k && x.q === q);
      if (o) o.n += it.n; else out.push({ k: it.k, q, n: it.n, pi: i });
    });
    out.forEach((x) => { x.used = sl.reduce((a, y) => a + (y && y.k === x.k && (y.q || 'white') === x.q ? y.n : 0), 0); });
    return out;
  }
  // UI2-e：不能用的原因不寫地點（「到石記鐵鋪或軍械坊入會」），改由行會判斷這裡能不能入會、給一顆連到行會子頁的鈕（6.5）
  const whyOf = (st) => (st.locked ? st.why.replace(/（.*$/, '') : st.why);
  function lockHtml(BD) {
    const RT = window.SHL_ROUTE, f = BD.guild, R = RT && f && D.ROUTES && D.ROUTES[f]; if (!R) return '';
    const nm = R.short || R.name || f;
    if (!RT.hereEntry(f)) return '<span>' + esc(tx(STR().lockAway, { name: nm })) + '</span>';
    return '<span>' + STR().lockHere + '</span><button class="btn gold" data-a="route" data-v="open:' + f + '" data-testid="bench-guild">' + esc(tx(STR().guildBtn, { name: nm })) + '</button>';
  }
  const tpl = document.createElement('template');
  const bare = (html) => { tpl.innerHTML = html || ''; return Array.from(tpl.content.querySelectorAll('[data-testid]')).map((el) => { el.removeAttribute('style'); return el.outerHTML; }).join(''); };
  const againBtn = (sk, cls) => '<button class="btn' + cls + '" data-a="bench" data-v="again" data-testid="bench-again" title="同樣的料、' + CR().K(sk).leadWord + '、' + CR().K(sk).methodWord + '再一' + STR().unit[sk] + '（R）">' + STR().again.replace('{unit}', STR().unit[sk]) + '<small>R</small></button>';
  const failed = (L) => L.sk === 'fu' && !L.blast && !L.rid; // 符對不上符譜＝廢符（規則照舊，只是畫面認得出來）
  // 一爐的結果寫成一行（連煉的逐爐列）
  function rowText(L) {
    if (L.blast) return '炸爐';
    return L.out.name + (L.out.n > 1 ? ' ×' + L.out.n : '') + (L.out.grade !== 'white' ? '・' + CR().gName(L.out.grade) : '') + (L.ruined ? '・' + STR().ruinWord[L.sk] : '') + (L.learned ? '・悟出' : '');
  }
  function cardHtml(sk, T) {
    const X = STR(), list = card.list, L = list[0], N = T.N;
    let h = '<div class="bn-card' + (L.blast ? ' blast' : ' g-' + L.out.grade + (L.ruined || failed(L) ? ' bad' : '')) + '" data-testid="bench-result" data-n="' + list.length + '">';
    if (L.blast) {
      h += '<b class="bn-cname red">' + X.blast + '</b><p>受傷 ' + N.blastHp + '；' + esc(L.station.sname || L.station.name) + '要修（' + (L.station.src === 'bld' ? '賠給店家 ' + N.repairBld : '到藥鋪修 ' + N.repairPack) + ' 兩）。</p>';
    } else {
      const it = L.out.item, R = L.rid ? CR().recipe(sk, L.rid) : null;
      const eff = R ? R.eff : it.m ? CR().fxLines(sk, it.m).join('・') : '';
      h += '<div class="cell bn-cico ' + (L.out.grade !== 'white' ? 'r-' + L.out.grade : '') + '">' + U.ico(G.itemIcon(it), G.itemGlyph(it), 32) + (L.out.n > 1 ? '<span class="n">' + L.out.n + '</span>' : '') + '</div>';
      h += '<b class="bn-cname g-' + L.out.grade + '" data-testid="bench-result-name">' + esc(L.out.name) + (L.out.n > 1 ? ' ×' + L.out.n : '') + '</b>';
      const gn = CR().gName(L.out.grade); h += '<span class="bn-cgrade">' + esc(L.out.tag && L.out.tag.indexOf(gn) === 0 ? L.out.tag : [gn, L.out.tag].filter(Boolean).join('・')) + '</span>';
      if (eff) h += '<p>' + esc(eff) + '</p>';
      if (L.learned) h += '<p class="gold" data-testid="bench-learned">' + esc(tx(X.learned, { name: L.learned, dex: T.dexName })) + '</p>';
      if (L.ruined) h += '<p class="red">' + esc(sk === 'yao' ? X.ruin : T.S.ruin) + '</p>';
      if (failed(L)) h += '<p class="red" data-testid="bench-fail">' + X.fuFail + '</p>';
      if (L.saved) h += '<p class="jade">' + X.saved + '</p>';
      if (L.dbl) h += '<p class="jade">' + X.dbl + '</p>';
      if (L.delay) h += '<p>' + tx(X.delay, { d: L.delay }) + '</p>';
    }
    if (list.length > 1 || card.stop) {
      h += '<ol class="bn-rows" data-testid="bench-rows">' + list.map((x, i) => '<li data-testid="bench-row-' + (i + 1) + '" style="animation-delay:' + (playable() ? i * 0.15 : 0) + 's">' + esc(tx(X.row, { i: i + 1, unit: X.unit[sk], what: rowText(x) })) + '</li>').join('') + '</ol>';
      if (card.stop && X.stop[card.stop]) h += '<p class="red" data-testid="bench-stop">' + esc(tx(X.stop[card.stop], { verb: T.verb })) + '</p>';
    }
    const rp = L.blast ? CR().repairInfo(sk) : []; // 炸爐：主要按鈕換成「修爐」（同一個 crRepair）
    h += '<div class="bn-cbtns">' + (rp.length ? '<button class="btn dark" data-a="crRepair" data-v="' + sk + ':' + rp[0].key + '" data-testid="bench-repair">修' + esc(rp[0].name.replace(/的.*$/, '')) + ' ' + rp[0].cost + '兩</button>' : againBtn(sk, ' dark')) + '<button class="btn" data-a="bench" data-v="take" data-testid="bench-take">' + X.take + '<small>Esc</small></button></div></div>';
    return h;
  }

  // ---------- 連煉、再一爐 ----------
  function batchN(sk) {
    const F = infoOf(sk); if (F.mode === 'empty' || !F.lead) return 0;
    let n = 10;
    F.slots.forEach((x) => { if (x) n = Math.min(n, Math.floor(G.countMat(x.k, x.q || 'white') / x.n)); });
    const ld = F.leads.find((x) => x.on); if (ld && !ld.free) n = Math.min(n, ld.n);
    return Math.max(0, n);
  }
  // 再煉下去會不會出事（照 DEV-FEEL 的推算：飽食歸零扣到生命、或會死）
  function risky(sk) {
    const S = K().S; if (S.meta && S.meta.noGuard) return false;
    const T = CR().K(sk), M = T.methods[CR().sess(sk).method] || {};
    const pv = G.previewSurvival(M.hours != null ? M.hours : T.N.hours, { fat: M.fat != null ? M.fat : T.N.fat });
    return pv.dead || (pv.food <= 0 && pv.hp < Math.round(S.hp));
  }
  function batch(sk) {
    const n = batchN(sk); if (n < 2) return;
    const list = []; let stop = null;
    batching = true;
    try {
      for (let i = 0; i < n; i++) {
        if (i > 0 && risky(sk)) { stop = 'guard'; break; }
        if (i > 0 && infoOf(sk).mode === 'empty') { stop = 'lack'; break; }
        const n0 = last() ? last().n : 0; brewOnce(sk);
        const L = last(); if (!L || L.n === n0) { stop = 'lack'; break; }
        list.push(L);
        if (L.blast) { stop = 'blast'; break; }
        if (K().S.dead) break;
      }
    } finally { batching = false; }
    if (!list.length) return K().emit();
    seen = list[list.length - 1].n; card = { list, stop, n: seen };
    if (playable() && !K().S.dead && stageEl()) return begin(list[0]);
    K().emit();
  }
  // 同樣的料、引、火候再一爐（材料不夠就說缺什麼，不動）
  function again(sk) {
    const L = last(); if (!L || L.sk !== sk) return;
    const T = CR().K(sk), lackL = L.input.filter((x) => G.countMat(x.k, x.q) < x.n).map((x) => D.ITEMS[x.k].name + ' ' + G.countMat(x.k, x.q) + '/' + x.n);
    if (!CR().leadInfo(sk, L.lead).ok) lackL.push(T.leads[L.lead].name);
    if (lackL.length) { K().log('材料不足：' + lackL.join('、'), 'bad'); return K().emit(); }
    card = null;
    if (sk === 'yao') { G.furnaceClear(); L.input.forEach((x) => G.furnaceAdd(x.k, x.n, undefined, x.q)); G.furnaceLead(L.lead); G.furnaceMethod(L.method); }
    else { CR().clear(sk); L.input.forEach((x) => CR().add(sk, x.k, x.n, undefined, x.q)); CR().setLead(sk, L.lead); CR().setMethod(sk, L.method); }
    brewOnce(sk);
  }
  function act(v) {
    const S = K().S, sk = skOf(S);
    if (v === 'mode') { mode = MODES[(MODES.indexOf(mode) + 1) % MODES.length]; try { localStorage.setItem(KEY, mode); } catch (e) { /* 存不了就只在這次有效 */ } return K().emit(); }
    if (v === 'again:yao') { if (S.overlay !== 'furnace') G.openFurnace(); if (S.overlay === 'furnace') again('yao'); return; } // 建築首頁藥爐卡上的「再煉」
    if (/^again:/.test(v)) { const s = v.slice(6), ov = CR().K(s).overlay; if (S.overlay !== ov) G.openCraft(s); if (S.overlay === ov) again(s); return; } // UI2-e：鍛爐、符案、灶、皮架卡上的「再做」
    if (!sk || !on(S)) return;
    if (v === 'take') { card = null; return K().emit(); }
    if (v === 'batch') return batch(sk);
    if (v === 'again') return again(sk);
    if (/^step:/.test(v)) { STP.i = Math.max(0, Math.min(2, STP.i + +v.slice(5))); return K().emit(); }
  }

  // ---------- 重播（6.4） ----------
  const stageEl = () => document.querySelector('.bench .bn-stage');
  function segsOf(sk) { let a = 0; return D.BENCH[sk].segs.map((s) => { const o = { k: s.k, a, b: a + s.s }; a += s.s; return o; }); }
  // ui.js 整頁重繪前先問：有一爐要演（或正在演）就回 true，這一次不重畫（行囊、日誌留在煉之前的樣子）
  function hold(S) {
    if (batching) return true;
    const L = last();
    if (L && L.n !== seen) {
      seen = L.n;
      // 被 DEV-FEEL 撤回的那一爐（S 換回快照）不算；工作台要開著才有結果卡
      if (CR().rec(L.sk).n === L.rn && on(S) && skOf(S) === L.sk) {
        card = { list: [L], stop: null, n: L.n };
        if (playable() && !S.dead && stageEl()) begin(L);
      }
    }
    return !!PLAY;
  }
  function begin(L) {
    const stage = stageEl(), cv = stage.querySelector('canvas');
    stage.querySelectorAll('.bn-card, .bn-off').forEach((e) => e.remove()); // 上一爐的結果卡不留在這一爐的演出上
    const segs = segsOf(L.sk), total = segs[segs.length - 1].b;
    plays++;
    const tgt = plays === 1 ? 2.5 : plays === 2 ? 1.3 : 0.8; // RULES I6：第一次 ≈2.5 s、第二次 ×2 速、第三次起 ≈0.8 s（各段照比例縮）
    PLAY = { L, t: 0, total, k: (total / tgt) * (mode === 'fast' ? 2 : 1), last: performance.now(), stage, ctx: cv.getContext('2d'), segs, floats: [], fr: [] };
    rumble();
    const v = document.createElement('div'); v.className = 'bench-veil'; v.setAttribute('data-testid', 'bench-veil'); v.title = STR().skip;
    v.addEventListener('pointerdown', (e) => e.preventDefault());
    v.addEventListener('pointerup', (e) => { e.preventDefault(); end(); }); // 放開才跳過（同趕路小人）：幕在 click 之前就拿掉，這一下不會落到底下的鈕
    document.body.appendChild(v); PLAY.veil = v;
    // 投料格裡的東西變成會飛的小圖；成品、悟出的字先放好
    const scale = stage.getBoundingClientRect().width / 360 || 1, sr = stage.getBoundingClientRect();
    stage.querySelectorAll('.bn-slot[data-k]').forEach((el) => {
      const r = el.getBoundingClientRect(), f = document.createElement('div');
      f.className = 'bn-float'; f.innerHTML = el.querySelector('.px') ? el.querySelector('.px').outerHTML : '';
      f._x = (r.left - sr.left) / scale + 4; f._y = (r.top - sr.top) / scale + 4; stage.appendChild(f); PLAY.floats.push(f);
      el.classList.add('fed');
    });
    if (L.out && !L.delay) { // 隔日取（醃、熟鞣）：最後一段是「放進甕／掛上架」，沒有東西落到成品格
      const it = L.out.item, f = document.createElement('div'); f.className = 'bn-prod' + (L.out.grade !== 'white' ? ' r-' + L.out.grade : ''); f.setAttribute('data-testid', 'bench-prod');
      f.innerHTML = U.ico(G.itemIcon(it), G.itemGlyph(it), 32); f.style.opacity = '0'; stage.appendChild(f); PLAY.prod = f;
      const fo = document.querySelector('.bench [data-testid=fout]');
      if (fo) { const r = fo.getBoundingClientRect(); PLAY.to = [(r.left - sr.left) / scale, (r.top - sr.top) / scale]; } else PLAY.to = [320, 190];
    }
    if (L.learned) { const t = document.createElement('div'); t.className = 'bn-learn'; t.textContent = tx(STR().learned, { name: L.learned, dex: CR().K(L.sk).dexName }); t.style.opacity = '0'; stage.appendChild(t); PLAY.learnEl = t; }
    raf = requestAnimationFrame(tick);
  }
  // RULES I5：手把震 60 ms（弱 0.2／強 0.5）；沒有手把或瀏覽器不支援就不做
  function rumble() { try { const pads = navigator.getGamepads ? Array.from(navigator.getGamepads()).filter(Boolean) : []; pads.forEach((g) => { const v = g.vibrationActuator; if (v && v.playEffect) v.playEffect('dual-rumble', { duration: 60, weakMagnitude: 0.2, strongMagnitude: 0.5 }).catch(() => {}); }); } catch (e) { /* 不支援就略過 */ } }
  function tick(now) {
    raf = 0; const P = PLAY; if (!P) return;
    const dt = Math.min(0.1, Math.max(0, (now - P.last) / 1000)); P.last = Math.max(P.last, now);
    P.fr.push(dt); P.t += dt * P.k;
    if (P.t >= P.total) { end(); return; }
    frame(P);
    raf = requestAnimationFrame(tick);
  }
  const lerp = (a, b, u) => a + (b - a) * u;
  const ease = (u) => (u < 0 ? 0 : u > 1 ? 1 : u * u * (3 - 2 * u));
  function mixHex(a, b, u) { u = Math.max(0, Math.min(1, u)); const p = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16); let s = '#'; for (let i = 0; i < 3; i++) s += Math.round(lerp(p(a, i), p(b, i), u)).toString(16).padStart(2, '0'); return s; }
  // 這一刻的畫面狀態（結果早就算好：炸爐、煉壞、品級、悟出在過程裡就露出來）
  function stateAt(P) {
    const L = P.L, t = P.t, sg = {}; P.segs.forEach((s) => (sg[s.k] = s));
    const seg = P.segs.find((s) => t < s.b) || P.segs[P.segs.length - 1], u = (t - seg.a) / (seg.b - seg.a);
    const mg = sg[D.BENCH[L.sk].main], ub = Math.max(0, Math.min(1, (t - mg.a) / (mg.b - mg.a)));
    const T = CR().K(L.sk), lv = L.method === 'wu' ? 1 : 0.6;
    const target = L.main && !L.mixed && T.props[L.main] ? T.props[L.main].col : T.mixCol || ['#1c1a16', '#3a3630', '#6a6458', '#9c958a', '#d8cfbd'];
    if (L.sk !== 'yao') return Object.assign(ST[L.sk](L, t, seg.k, u, ub, target), { t, seg: seg.k, ub, smokeT: t, grade: L.station.grade || 'white', src: L.station.src === 'bld' ? 'bld' : 'wild', place: placeOf(L.station), kind: L.station.id, lead: L.lead, method: L.method }); // UI2-e
    const blown = L.blast && (seg.k === 'out' || (seg.k === 'boil' && ub >= 0.7));
    const o = { t, grade: L.station.grade || 'white', src: L.station.src === 'bld' ? 'bld' : 'wild', place: placeOf(L.station), fire: 0.12, lid: { dx: 0, dy: 0 }, broth: null, bubble: 0, steam: 0, smoke: 0, glow: null, glowA: 0, spark: 0, broken: blown, flash: 0, seg: seg.k, ub };
    const lift = { dx: 24, dy: -4 }; // UI2-f：掀開的爐蓋斜靠在爐口邊上（原本 dy −13 懸在半空）
    if (seg.k === 'feed') { const e = ease(t / 0.15); o.lid = { dx: lift.dx * e, dy: lift.dy * e }; o.broth = '#14100c'; }
    else if (seg.k === 'fire') { o.lid = lift; o.fire = lerp(0.12, lv, ease(u)); o.broth = mixHex('#14100c', target[1], u); o.bubble = 0.1; }
    else if (seg.k === 'boil') {
      o.fire = lv; o.lid = lift;
      o.broth = mixHex(target[1], target[2], ease(ub / 0.7)); o.bubbleCol = target[4]; o.bubble = 0.3 + 0.6 * ub; o.steam = Math.min(1, Math.max(0, (ub - 0.1) * 3)) * (0.5 + lv * 0.5);
      if (L.ruined && ub >= 0.6) { o.fire = ub < 0.8 ? 0.2 : lv * 0.6; o.smoke = ub < 0.65 ? (ub - 0.6) * 20 : Math.max(0.3, 1 - (ub - 0.65) * 2); o.broth = mixHex(o.broth, '#2a2018', (ub - 0.6) * 2.5); }
      if (L.blast && ub >= 0.4 && ub < 0.7) { o.bubble = 1.6; o.steam = 1; o.lid = ub < 0.5 ? { dx: lerp(lift.dx, 0, (ub - 0.4) * 10), dy: lerp(lift.dy, 0, (ub - 0.4) * 10) } : { dx: 0, dy: -1 - 6 * Math.abs(Math.sin(t * 26)) }; } // 泡變急、蓋子壓回去卻一直跳
      if (blown) { o.fire = 0; o.lid = { off: true }; o.broth = '#0c0806'; o.bubble = 0; o.steam = 0; o.smoke = 1; o.flash = Math.max(0, 1 - (ub - 0.7) * 12); }
      if (!L.blast && L.out && L.out.grade !== 'white' && ub >= 0.75) { o.glow = RAR_COL[L.out.grade]; o.glowA = (ub - 0.75) * 4; }
      if (L.learned && ub >= 0.7) o.spark = (ub - 0.7) * 3.3;
    } else { // out：開蓋、成品從爐口出來落到成品格（炸爐：只剩黑煙）
      o.fire = L.blast ? 0 : lv * 0.7; o.lid = L.blast ? { off: true } : lift; o.broth = L.blast ? '#0c0806' : target[2]; o.bubbleCol = target[4]; o.bubble = L.blast ? 0 : 0.3; o.steam = L.blast ? 0 : 0.8;
      if (L.blast) o.smoke = 1 - u * 0.4;
      if (L.ruined) o.smoke = 0.3 * (1 - u);
      if (!L.blast && L.out && L.out.grade !== 'white') { o.glow = RAR_COL[L.out.grade]; o.glowA = 1 - u * 0.5; }
      if (L.learned) o.spark = 1;
    }
    o.smokeT = t;
    return o;
  }
  // ---------- UI2-e：鍛爐、符案、灶、皮架這一刻的畫面狀態（同上：結果早就算好，打壞、廢符、燒過頭、品級在過程裡露出來） ----------
  const placeOf = (st) => (st.src === 'bld' ? ((D.BUILDINGS[String(st.key).slice(4)] || {}).type || 'bld') : 'wild');
  const gradeCol = (L) => (L.out && L.out.grade !== 'white' && !failed(L) ? RAR_COL[L.out.grade] : null);
  const cl = (x) => Math.max(0, Math.min(1, x));
  const ST = {
    duan(L, t, k, u, ub) {
      const hits = { cu: 2, xi: 3, bai: 5 }[L.method] || 3, gc = gradeCol(L);
      const o = { heat: 0.25, bellows: 0, bar: null, hammer: 1, sparkAge: 1, steam: 0, smoke: 0, crack: 0, glow: null, glowA: 0, spark: 0, flash: 0 };
      if (k === 'feed') o.heat = 0.25 + u * 0.2;
      else if (k === 'heat') { o.heat = lerp(0.45, 1, ease(u)); o.bellows = Math.abs(Math.sin(u * Math.PI * 3)); o.bar = { at: 'hearth', temp: lerp(0.1, 1, ease(u)) }; }
      else if (k === 'hammer') {
        // 每一下：舉起（0–0.55）→ 落下（0.55–0.7）→ 停在鐵上、火星飛（0.7–1）；百鍛 5 下快打
        const ph = ub * hits, f = ph - Math.floor(ph);
        o.heat = 0.7; o.bar = { at: 'anvil', temp: lerp(1, 0.6, ub) };
        o.hammer = ph >= hits ? 0 : f < 0.55 ? ease(f / 0.55) : f < 0.7 ? 1 - (f - 0.55) / 0.15 : 0;
        o.sparkAge = ph >= hits ? 1 : f >= 0.7 ? (f - 0.7) / 0.3 : Math.floor(ph) > 0 ? 0.6 + f : 1;
        if (L.ruined && ub >= 0.6) { o.crack = cl((ub - 0.6) * 5); o.smoke = ub < 0.85 ? 0.8 : 0.4; } // 打裂：一道裂紋、一股黑煙
      } else if (k === 'quench') {
        o.heat = 0.5; o.hammer = 1; o.crack = L.ruined ? 1 : 0;
        o.bar = u < 0.3 ? { at: 'move', p: ease(u / 0.3), temp: 0.6 } : { at: 'trough', temp: cl(0.6 - (u - 0.3) * 3) };
        o.steam = u < 0.3 ? 0 : 1 - (u - 0.3) * 0.7; // 一股白氣
        if (gc && u >= 0.6) { o.glow = gc; o.glowA = (u - 0.6) * 2.5; }
      } else { // out：放回砧上，品級的光
        o.heat = 0.45; o.hammer = 1; o.crack = L.ruined ? 1 : 0; o.bar = { at: 'anvil', temp: 0, done: true }; o.steam = 0.3 * (1 - u);
        if (gc) { o.glow = gc; o.glowA = 1 - u * 0.4; }
        if (L.learned) o.spark = 1;
      }
      if (L.learned && k === 'quench' && u > 0.5) o.spark = (u - 0.5) * 2;
      return o;
    },
    fu(L, t, k, u, ub) {
      const bad = failed(L), o = { paper: 1, inkRot: 0, inkLv: 0.4, strokes: 0, brush: null, wobble: bad, blot: 0, smear: 0, glow: null, glowA: 0, spark: 0, smoke: 0, flash: 0, rid: L.rid || (L.input.map((x) => x.k).join('')) };
      if (k === 'feed') { o.paper = ease(u); o.inkLv = 0.4; }
      else if (k === 'ink') { o.inkRot = u * Math.PI * 6; o.inkLv = 0.4 + 0.6 * u; o.stick = true; }
      else if (k === 'brush') { o.inkLv = 1 - ub * 0.4; o.strokes = ub; o.brush = { lift: 0 }; if (L.ruined && ub >= 0.6) o.smear = cl((ub - 0.6) * 4); if (bad && ub >= 0.5) o.blot = (ub - 0.5) * 0.5; }
      else if (k === 'lift') { o.inkLv = 0.6; o.strokes = 1; o.brush = { lift: ease(u) }; o.smear = L.ruined ? 1 : 0; o.blot = bad ? 0.25 + u * 0.25 : 0; }
      else { // out：符成＝一道光；畫壞＝墨糊開
        o.inkLv = 0.6; o.strokes = 1; o.smear = L.ruined ? 1 : 0;
        if (bad) o.blot = 0.5 + ease(u) * 0.5; else { o.glow = gradeCol(L) || '#f4d070'; o.glowA = 1 - u * 0.3; }
        if (L.learned) o.spark = 1;
      }
      return o;
    },
    peng(L, t, k, u, ub, target) {
      const burn = L.ruined, o = { fire: 0.15, food: null, cook: 0, lift: 0, bubble: 0, steam: 0, smoke: 0, haze: 0, jar: 0, char: 0, glow: null, glowA: 0, spark: 0, flash: 0, col: target };
      if (k === 'feed') { o.food = u > 0.7 ? 1 : 0; }
      else if (k === 'fire') { o.food = 1; o.fire = lerp(0.15, 0.9, ease(u)); o.bubble = 0.1; }
      else if (k === 'cook') {
        o.food = 1; o.fire = 0.9; o.cook = ub; o.bubble = 0.3 + 0.6 * ub; o.steam = cl((ub - 0.1) * 3);
        if (L.method === 'xun') { o.haze = cl(ub * 1.5); o.steam = 0; }
        if (L.method === 'yan') { o.jar = ub; o.fire = 0.2; o.steam = 0; o.bubble = 0; }
        if (burn && ub >= 0.6) { o.char = cl((ub - 0.6) * 2.5); o.smoke = ub < 0.85 ? 1 : 0.5; o.fire = ub < 0.7 ? 1 : 0.6; } // 燒過頭：火一竄、冒黑煙、料變焦
        const gc = gradeCol(L); if (gc && ub >= 0.75) { o.glow = gc; o.glowA = (ub - 0.75) * 4; }
      } else { // out：起鍋（醃＝蓋上甕）
        o.food = 1; o.cook = 1; o.fire = 0.5; o.steam = L.method === 'yan' || L.method === 'xun' ? 0 : 0.8; o.bubble = 0.3; o.lift = L.delay ? 0 : ease(u);
        if (L.method === 'yan') o.jar = 1 + ease(u); if (L.method === 'xun') o.haze = 1 - u * 0.5;
        if (burn) { o.char = 1; o.smoke = 0.4 * (1 - u); }
        const gc = gradeCol(L); if (gc) { o.glow = gc; o.glowA = 1 - u * 0.5; }
        if (L.learned) o.spark = 1;
      }
      return o;
    },
    pi(L, t, k, u, ub) {
      const o = { hide: 1, coat: 0, brushY: -1, scrape: 0, blotch: 0, hang: 0, glow: null, glowA: 0, spark: 0, smoke: 0, flash: 0 };
      if (k === 'feed') o.hide = ease(u);
      else if (k === 'brush') { o.coat = u; o.brushY = u; }
      else if (k === 'scrape') { o.coat = 1; o.scrape = ub; if (L.ruined && ub >= 0.6) o.blotch = cl((ub - 0.6) * 3); const gc = gradeCol(L); if (gc && ub >= 0.75) { o.glow = gc; o.glowA = (ub - 0.75) * 4; } }
      else { o.coat = 1; o.scrape = 1; o.blotch = L.ruined ? 1 : 0; o.hang = L.delay ? ease(u) : 0; o.lift = L.delay ? 0 : ease(u); const gc = gradeCol(L); if (gc) { o.glow = gc; o.glowA = 1 - u * 0.5; } if (L.learned) o.spark = 1; }
      return o;
    },
  };
  function frame(P) {
    const o = stateAt(P), st = P.stage, BD = D.BENCH[P.L.sk];
    DR()[BD.draw](P.ctx, o);
    if (st.getAttribute('data-seg') !== o.seg) st.setAttribute('data-seg', o.seg);
    st.classList.toggle('shake', P.L.blast && o.seg === 'boil' && o.ub >= 0.7 && o.ub < 0.92);
    // 投料：一樣樣落進器具（爐口、鍛爐口、紙上、鍋裡、皮架）；藥爐熬的時候在湯面上翻
    P.floats.forEach((f, i) => {
      if (o.seg === 'feed') { const u = ease((P.t - i * 0.05) / 0.35); f.style.transform = 'translate(' + lerp(f._x, BD.feed[0], u) + 'px,' + lerp(f._y, BD.feed[1], u) + 'px) scale(' + lerp(1, 0.45, u) + ')'; f.style.opacity = String(u > 0.9 ? (1 - u) * 10 : 1); }
      else if (P.L.sk === 'yao' && (o.seg === 'boil' || o.seg === 'fire') && !o.broken && i < 3) { const a = P.t * 3 + i * 2.1; f.style.transform = 'translate(' + (160 + Math.sin(a) * 30 + i * 4) + 'px,' + (78 + Math.cos(a * 1.3) * 2) + 'px) scale(.4) rotate(' + Math.round(Math.sin(a) * 40) + 'deg)'; f.style.opacity = o.seg === 'fire' ? '0' : String(Math.max(0, 0.85 - o.ub * 0.6)); }
      else f.style.opacity = '0';
    });
    if (P.learnEl) P.learnEl.style.opacity = String(o.spark > 0 ? Math.min(1, o.spark) : 0);
    if (P.prod) {
      if (o.seg !== 'out') P.prod.style.opacity = '0';
      else { const u = (P.t - P.segs[P.segs.length - 1].a) / (P.total - P.segs[P.segs.length - 1].a), up = ease(u / 0.4), go = ease((u - 0.4) / 0.6);
        const x = lerp(BD.prod[0], P.to[0] + 4, go), y = lerp(lerp(BD.prod[1], BD.prod[1] - 50, up), P.to[1] + 4, go) - Math.sin(go * Math.PI) * 30;
        P.prod.style.transform = 'translate(' + x + 'px,' + y + 'px)'; P.prod.style.opacity = '1'; }
    }
  }
  function end() {
    const P = PLAY; if (!P) return;
    PLAY = null; if (raf) { cancelAnimationFrame(raf); raf = 0; }
    if (P.veil) P.veil.remove();
    lastPlay = { len: P.t, total: P.total, frames: P.fr.slice(1) };
    K().emit(); // 換成結算完的畫面（結果卡、行囊、日誌）
  }
  let lastPlay = null, plays = 0;

  // ---------- 每次重畫之後：畫靜止的器具、剛放進去的料落下 ----------
  function after(S) {
    const stage = !PLAY && on(S) ? stageEl() : null;
    if (!stage) { prevSlots = null; if (!PLAY) card = null; return; } // 離開工作台：結果卡收掉
    const sk = skOf(S), st = CR().station(sk), cv = stage.querySelector('canvas');
    const ss = CR().sess(sk), lit = st.ok ? (ss.method === 'wu' ? 0.35 : 0.22) : 0, has = (k) => ss.slots.some((x) => x && (!k || x.k === k));
    const o = { t: 0.3, grade: st.grade || 'white', src: st.src === 'bld' ? 'bld' : 'wild', place: placeOf(st), kind: st.id, lead: ss.lead, method: ss.method, fire: lit, lid: { dx: 0, dy: 0 }, broth: null, bubble: 0, steam: 0, smoke: 0, glowA: 0, spark: 0, broken: !!st.broken, flash: 0 };
    // UI2-e：靜止的樣子——鍛爐的炭微紅；符案上鋪了黃紙才有紙；鍋裡、皮架上放了料才看得到
    if (sk === 'duan') Object.assign(o, { heat: st.ok ? 0.3 : 0.05, hammer: 1, sparkAge: 1 });
    if (sk === 'fu') Object.assign(o, { paper: has('huangzhi') ? 1 : 0, inkLv: st.ok ? 0.4 : 0.1, rid: '' });
    if (sk === 'peng') Object.assign(o, { food: has() ? 1 : 0, col: (() => { const T = CR().K(sk), x = ss.slots.find(Boolean), p = x && T.mats[x.k] && T.mats[x.k][0][0]; return p ? T.props[p].col : T.mixCol; })(), fire: st.ok && ss.method !== 'yan' ? 0.3 : 0 });
    if (sk === 'pi') Object.assign(o, { hide: has() ? 1 : 0 });
    DR()[D.BENCH[sk].draw](cv.getContext('2d'), o);
    const cur = Array.from(stage.querySelectorAll('.bn-slot')).map((el) => (el.getAttribute('data-k') ? el.getAttribute('data-k') + ':' + el.getAttribute('data-n') : ''));
    if (prevSlots && prevSlots.sk === sk && playable()) cur.forEach((k, i) => { const p = prevSlots.v[i] || ''; if (k && k !== p && (!p || p.split(':')[0] !== k.split(':')[0] || +k.split(':')[1] > +p.split(':')[1])) { const el = stage.querySelectorAll('.bn-slot')[i]; el.classList.add('bn-in'); } });
    prevSlots = { sk, v: cur };
  }

  // ---------- 鍵盤：演出中空白、Esc、Enter 跳過；結果卡 Esc 收下；R 再一爐 ----------
  window.addEventListener('keydown', (e) => {
    if (PLAY) { if (e.key === ' ' || e.key === 'Escape' || e.key === 'Enter' || e.key === 'Spacebar') end(); e.preventDefault(); e.stopImmediatePropagation(); return; }
    const S = K() && K().S; if (!S || !on(S) || S.combat || e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.target && e.target.closest && e.target.closest('input,textarea,select')) return;
    if (e.key === 'Escape' && card && last() && card.n === last().n) { e.preventDefault(); e.stopImmediatePropagation(); card = null; K().emit(); return; }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.bench [data-a][tabindex]')) { e.preventDefault(); e.target.click(); return; } // 材料、圖譜是 div：Enter／空白＝點一下（4.6）
    if (e.key === 'Escape' && STP.i > 0) { e.preventDefault(); e.stopImmediatePropagation(); return act('step:-1'); } // C2：Esc 退一步，第 1 步再按才收起
    if (e.key === ' ' && STP.i === 2) { const b = document.querySelector('.bench [data-testid=btn-brew]:not([disabled])'); if (b) { e.preventDefault(); e.stopImmediatePropagation(); b.click(); } return; }
    if (e.key === 'r' || e.key === 'R') { const b = document.querySelector('.bench [data-testid=bench-again]'); if (b) { e.preventDefault(); e.stopImmediatePropagation(); b.click(); } }
  }, true);
  document.addEventListener('contextmenu', (e) => { const S = K() && K().S; if (S && on(S) && e.target.closest && e.target.closest('.bench') && STP.i > 0) { e.preventDefault(); act('step:-1'); } });
  // 結果卡開著時點工作台別的地方＝收下（那一下照常做它的事）
  document.addEventListener('click', (e) => {
    if (!card || !e.target.closest) return;
    if (e.target.closest('.bench') && !e.target.closest('.bn-card')) card = null;
  }, true);

  function menuHtml() { return '<p><button class="btn" data-a="bench" data-v="mode" data-testid="bench-mode">' + STR().mode + '：' + STR().modes[mode] + '</button> <span class="dim">' + STR().modeNote + '</span></p>'; }
  // 測試用
  function state() { return PLAY ? { playing: true, seg: stateAt(PLAY).seg, t: PLAY.t, total: PLAY.total, k: PLAY.k, ub: stateAt(PLAY).ub } : { playing: false, card: !!card, last: lastPlay }; }
  // 測試、截圖用：停在第 t 秒（不再往前走）／接著播
  const seek = (t) => { const P = PLAY; if (!P) return false; if (raf) { cancelAnimationFrame(raf); raf = 0; } P.t = t; frame(P); return true; };
  const resume = () => { const P = PLAY; if (!P || raf) return; P.last = performance.now(); raf = requestAnimationFrame(tick); };
  return { on, sk: skOf, html, hold, after, act, menuHtml, state, mode: () => mode, batchN, plays: () => plays, _t: { setMode: (m) => { if (MODES.indexOf(m) >= 0) mode = m; }, stateAt, seek, resume } };
})();
