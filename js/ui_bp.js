/* 《山海錄》DEV-UI2-a 建築面板的新版面（SPEC-UI2 第 4 節）
 * 三段：標頭（掌櫃、一句話、說話、回街上）／固定的狀態列（陣營・行會・地方・動靜・官府）／首頁的入口卡或子頁。
 * 每一棟建築都畫這個（ui.js sceneBuilding 只轉過來）；入口照 D.BP 的登記（js/bp_data.js），沒登記的類型首頁寫「沒有能做的事」。規則一條不改：
 * DEV-UI2-d：狀態列的行會格、官府格點了仍是 S.overlay＝'route'／'law'，但在建築裡畫成主體的子頁（ovHtml，ui.js overlay 交過來）。
 * 每個入口最後按的就是原本那顆鈕（同一個 data-a／data-testid）；外掛的鈕用「收集器」從各自的 bldBtn 輸出拆出來。
 * DEV-UI2-f：舊面板（?bp=0）與攤開模式（?bp=flat）拿掉了；測試照玩家的走法先點卡或 go(子頁)（tests/lib-bp.js）。
 * UI-D（docs/ui-d/SPEC-UI-D.md）：有掌櫃的建築拆掉整頁面板（狀態列、入口卡、「這裡」）：首頁就是掌櫃的圖示環（js/ui_talk.js），入口在環的「服務」（cards）；
 *   沒有掌櫃的（掌櫃出缺、告示榜、廟、望樓 D.BP.NOKEEP）留小面板：圖示＋≤ 2 字，≤ 6 項。標頭只剩建築名、營業時間、回街上。
 * 接口：SHL_BP.on(B)、html(S, B, U)、go(sub)、sub()、act(v)（ui.js data-a="bp"）、key(ev, S)（ui.js keydown）、cards(S, B)、keeper(S, B)。
 * 目前子頁只是畫面狀態（不存檔）：同一天回到同一棟回到上次的子頁，隔天或換建築從首頁開始（4.4）。
 */
'use strict';
window.SHL_BP = (function () {
  const D = window.SHL_DATA, G = window.SHL;
  const P = () => D.BP, STR = () => D.BP.STR;
  const tx = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (o[k] === undefined ? m : o[k]));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const W = (k) => window[k] || null; // 外掛都比本檔晚或早載入，一律用到時才讀
  let U = null; // ui.js 傳進來的畫圖工具（npcFace、tabShop、tabBounty、logLines…）
  let mem = { bid: null, day: -1, sub: null }, msg = null;

  // ---------- 收集器：把外掛吐的按鈕 HTML 拆成元素（外掛檔不用改，SPEC-UI2 5.3） ----------
  const tpl = document.createElement('template');
  function pick(html, sel) {
    tpl.innerHTML = html || '';
    return sel ? Array.from(tpl.content.querySelectorAll(sel)) : Array.from(tpl.content.children).filter((el) => el.hasAttribute('data-testid'));
  }
  const label = (el) => el.textContent.trim();
  function row(el) { // 子頁的一列：原本那顆鈕＋它的說明（title）
    el.removeAttribute('style'); el.classList.add('btn');
    const note = el.getAttribute('title') || STR().noteOf[el.getAttribute('data-testid')] || ''; // UI2-f：原本的鈕沒寫說明的（偵察），補一行
    return '<div class="bprow">' + el.outerHTML + (note ? '<span class="bpnote">' + esc(note) + '</span>' : '') + '</div>';
  }
  const rows = (els) => (els.length ? els.map(row).join('') : '<p class="bpnone">' + STR().none + '</p>');

  // ---------- 入口（D.BP.ENTRY 的畫法） ----------
  // btns＝收集來的鈕（有才出現）；has＝有東西才出現；html＝子頁（設了 h 就是舊的絕對定位內容，子頁照 h 的高度排）；
  // av＝不開子頁、卡本身就是原本那顆鈕（[data-a, data-v]，testid 用 tid）；shut＝打烊時反灰（原本打烊時按不了的才設，定案二十 11）
  const svc = (k, g, name, sub, tid, dis) => '<div class="ibox' + (dis ? ' dis' : '') + '" data-a="svc" data-v="' + k + '" data-testid="' + (tid || 'svc-' + k.split(':')[0]) + '"><span class="ic">' + g + '</span><span><b>' + name + '</b>' + sub + '</span></div>';
  const irow = (inner, top) => '<div class="irow" style="left:0;top:' + (top || 8) + 'px">' + inner + '</div>';
  const note = (t, top) => '<div class="note" style="top:' + top + 'px">' + t + '</div>';
  const rumorNote = (S, c, k) => (S.freeRumor[S.loc] !== G.dayOf(S.t) ? '今日第一則免費' : k + ' ' + c.rumor + ' 兩');
  const CRA = () => G.Craft;
  const station = (sk) => CRA().station(sk);
  const benchDesc = (sk) => { const st = station(sk), d = (st.sname || st.name || '') + (st.grade ? '・' + D.RARITY[st.grade].name + '・' + st.slots + ' 格' : '') + (st.fee ? (sk === 'duan' ? '・爐火費 ' + st.fee + ' 兩' : '・' + st.fee + ' 兩一次') : ''); return st.ok ? d : st.why.replace(/（.*$/, '') + '・' + d; }; // 不能用時原因寫在最前面（卡上只放得下 30 字）
  const casinoEl = (S, v) => { const CU = W('SHL_CASINO_UI'); return CU ? pick(CU.panelHtml(S), '[data-v="' + v + '"]')[0] : null; };
  const GAME = { bj: 'table', slot: 'slot', pit: 'pit' };
  const ENTRY = {
    shop: { // 小地點的通鋪、廟沒貨就不出；後巷三棟沒到門檻只有偵察（暗處）
      shut: true, h: (S, B) => (B.type === 'shrine' ? 300 : 280),
      has: (S, B) => !(B.need && W('SHL_DARK') && !W('SHL_DARK').needOk(B.need)) && (B.type === 'market' || G.shopRows().length > 0 || (P().BY_ID[S.townTab] || []).includes('shop')), // DEV-WILD-a：BY_ID 明寫有買賣的（幫主屋只收不賣）
      tav: () => ['trade', 'open'], tavOn: (S) => { const T = W('SHL_TRADE'); return !!(T && (G._k.v2 || (W('SHL_ISO') && W('SHL_ISO').on())) && T.has(S.townTab)); },   // DEV-ART4：斜視角場景開著也用買賣視窗
      html: (S, B) => (B.type === 'shrine' ? '<div style="position:absolute;left:0;top:0;width:784px;height:300px" data-testid="shrine-shop">' + U.tabShop(S, B, 0) + '</div>' : U.tabShop(S, B, 0)),
    },
    diag: {
      shut: true,
      btns: (S, B) => { const SK = W('SHL_SICK'); return SK ? pick(SK.bldBtn(S, B)) : []; },
    },
    heal: { // 傷兵帳：治傷、清侵蝕、看診
      shut: true, h: 112, has: () => true,
      desc: () => '生命回滿・清紅霧侵蝕' + (W('SHL_SICK') ? '・看診' : ''),
      html: (S, B) => { const c = G.innCost(), SK = W('SHL_SICK'); return irow(svc('heal', '治', '治傷', c.heal + ' 兩・生命回滿') + svc('cleanse', '清', '清除侵蝕', c.cleanse + ' 兩・目前侵蝕 ' + S.corrupt) + (SK ? SK.bldBtn(S, B) : '')) + note('被紅霧侵蝕的人，生命上限會一點一點掉。客棧歇一夜能退一些，這裡能清乾淨。', 84); },
    },
    stay: { // 客棧歇一夜、熱湯；茶攤粗茶、歇腳；小地點借宿；傷兵帳通鋪
      shut: true, h: (S, B) => (B.type === 'bone' ? 130 : 76),
      has: (S, B) => B.type !== 'bone' || !!B.lodge,
      desc: (S, B) => ({ inn: '歇一夜、喝碗熱湯', tea: '粗茶、歇腳', bone: '睡一夜：疲累清零、寒意歸 0', medic: '睡通鋪' }[B.type] || ''),
      html: (S, B) => {
        const c = G.innCost(), sl = U.sleepTxt();
        if (B.type === 'inn') return irow(svc('rest', '宿', '歇一夜', c.rest + ' 兩・' + sl + '・侵蝕 −10', 'inn-rest') + svc('soup', '食', '熱湯', tx(D.TIME_STR.soupSub, { cost: c.soup, food: D.TIME.SOUP.food, cold: '−' + -D.TIME.SOUP.cold }), 'inn-soup') + svc('wood', '柴', '買柴', D.CAMP.INN_WOOD + ' 兩一根・持有 ' + G.countItem('wood'), 'inn-wood')); // UI-D：買柴原本是灶那張卡旁的捷徑
        if (B.type === 'tea') return irow(svc('tea', '茶', '粗茶', c.tea + ' 兩・疲累 −10、飽食 +10') + svc('nap', '歇', '歇腳', c.nap + ' 兩・2 小時・疲累 −20'));
        if (B.type === 'medic') return irow(svc('bunk', '鋪', '睡通鋪', (c.bunk ? c.bunk + ' 兩' : '免費') + '・' + sl));
        return irow(svc('lodge', '宿', '借宿', c.lodge + ' 兩・' + sl, 'svc-lodge')) + '<div class="note" style="top:76px" data-testid="lodge-note">' + esc(tx(STR().lodge[S.townTab === 'sg_tent' ? 'tent' : 'bunk'], { who: (D.NPCS[B.npc] && D.NPCS[B.npc].name) || '主人家' })) + '</div>'; // UI2-f：說明照所在地（原本每處都寫撿骨師）
      },
    },
    hear: { // 客棧、茶攤打聽傳聞（酒肆的黑話問路也在這）；鴉巢回報見聞、問天、辨傳聞
      shut: true, h: (S, B) => (B.type === 'crow' ? 112 + S.rumors.length * 34 : 112 + Math.max(1, S.rumors.length) * 62), has: () => true,
      desc: (S, B) => (B.type === 'crow' ? '回報見聞、問天、請鴉首辨傳聞' : '記著的傳聞 ' + S.rumors.length + '/' + D.RUMOR.max),
      html: (S, B) => {
        const c = G.innCost();
        if (B.type === 'crow') {
          const fresh = S.codex.filter((x) => !S.reported.includes(x)).length, CW = D.WX.CROW;
          let h = irow(svc('report', '報', '回報見聞', fresh ? fresh + ' 條新的・共 ' + fresh * c.report + ' 兩' : '沒有新的見聞') + svc('wxask', U.ico('wx_overcast', '天', 28), D.WX_STR.crowSvc, tx(D.WX_STR.crowSub, CW), 'svc-wxask', !G.repOk('crow', CW.rep)));
          h += '<div class="ttl" style="left:0;top:84px">請鴉首辨傳聞（' + c.judge + ' 兩一則・鴉衛聲望 6）</div>';
          if (!S.rumors.length) h += note('你身上沒有記著的傳聞。', 102);
          S.rumors.forEach((r, i) => (h += '<div class="rrow" style="top:' + (102 + i * 34) + 'px"><span class="rtx">【' + D.RUMOR.kinds[r.kind].name + '・' + D.NODES[r.node].name + '】' + (r.judged ? '<span class="hint">' + D.RUMOR.trace[r.truth] + '</span>' : esc(U.cut(r.text, 30))) + '</span><button class="btn ' + (r.judged ? 'dis' : 'gold') + '" ' + (r.judged ? 'disabled' : '') + ' data-a="svc" data-v="judge:' + r.id + '" data-testid="btn-judge-' + i + '">' + (r.judged ? '已辨' : '辨') + '</button></div>'));
          return h;
        }
        const BK = W('SHL_BLACK'), ask = BK ? pick(BK.bldBtn(S, B), '[data-testid=black-ask]').map((el) => { el.removeAttribute('style'); return el.outerHTML; }).join('') : '';
        return irow('<div class="ibox" data-a="hearRumor" data-testid="inn-rumor"><span class="ic">聞</span><span><b>' + (B.type === 'tea' ? '聽過路人說' : '打聽傳聞') + '</b>' + rumorNote(S, c, B.type === 'tea' ? '請茶' : '請酒') + '</span></div>' + ask) + U.rumorList(S, 84);
      },
    },
    bench: { // 工作台卡＝原本那顆「打開」鈕（同一個 testid）：五種都開整頁工作台（UI2-b 藥爐、UI2-e 其他四種）
      shut: (arg) => arg === 'yao' || arg === 'peng', // 藥爐列、客棧的灶原本打烊時按不了；鍛爐、皮架、符案看器具自己的 st.ok
      tid: (arg) => ({ yao: 'btn-open-furnace', duan: 'btn-open-forge', pi: 'btn-open-leather', fu: 'btn-open-fu', peng: 'inn-stove' }[arg]),
      has: (S, B, arg) => (arg === 'fu' ? !!fuEl(S) : CRA().stationsHere(arg).length > 0),
      av: (arg) => (arg === 'yao' ? ['openFurnace', ''] : ['openCraft', arg]),
      act: (arg) => (arg === 'yao' ? G.openFurnace() : G.openCraft(arg)),
      off: (S, arg) => { if (arg === 'yao') { const st = G.stoveInfo(); return !(st.ok || st.broken); } return (arg === 'duan' || arg === 'pi') && !station(arg).ok; },
      desc: (S, B, els, arg) => { if (arg === 'yao') { const st = G.stoveInfo(); return (st.name || '') + (st.grade ? '・' + D.RARITY[st.grade].name + '・' + st.slots + ' 格' : '') + (st.ok ? '' : '（' + st.why + '）'); } return benchDesc(arg); },
    },
    quest: { shut: true, h: 496, has: () => true, html: (S) => U.tabBounty(S) },
    drill: { shut: true, h: 280, has: () => true, html: (S) => U.tabDrill(S, G.innCost()) },
    pray: { shut: true, h: 112, has: () => true, html: () => irow(svc('offer', '香', '祭祀', '需要線香 ×1（持有 ' + G.countItem('incense') + '）')) + note('香爐是冷的。神像的臉裂成兩半。', 84) },
    look: { shut: true, h: 112, has: () => true, html: () => irow(svc('look', '望', '登樓遠望', '半小時・看得出獸潮還有幾天')) + note('關門三年沒開過。門外是紅霧起的方向。', 84) },
    game: { // 骰坊的牌桌、搖錢匣、鬥坑：卡＝原本那一格（casino-table／-slot／-pit）
      shut: true,
      tid: (arg) => 'casino-' + GAME[arg],
      has: (S, B, arg) => !!casinoEl(S, GAME[arg]),
      av: (arg) => ['casino', GAME[arg]],
      off: (S, arg) => { const el = casinoEl(S, GAME[arg]); return !el || el.classList.contains('dis'); },
      desc: (S, B, els, arg) => { const el = casinoEl(S, GAME[arg]), b = el && el.querySelector('b'); return el ? el.textContent.replace(b ? b.textContent : '', '').trim() : ''; },
    },
    ql: { h: 300, has: () => !!W('SHL_JY'), html: (S) => W('SHL_JY').qlHtml(S) }, // 九尾樓（DEV-14）：打聽、留宿、贖身、交接
    learn: { // 學術、凝神丸方子；鴉巢學〈鴉影〉（符案的鈕在符案卡）
      h: (S, B) => (B.type === 'crow' ? 72 : 0),
      btns: (S, B) => { const MG = W('SHL_MAGIC'); return (MG ? pick(MG.teachBtns(S.townTab)) : []).filter((el) => el.getAttribute('data-testid') !== 'btn-open-fu'); },
      has: (S, B) => B.type === 'crow',
      desc: (S, B, els) => (els && els.length ? '這裡有人肯教：' + els.map(label).join('・') : '學〈鴉影〉（鴉衛聲望 14）'),
      html: (S, B) => { const c = G.innCost(), MG = W('SHL_MAGIC'), els = (MG ? pick(MG.teachBtns(S.townTab)) : []).filter((el) => el.getAttribute('data-testid') !== 'btn-open-fu'); return (B.type === 'crow' ? '<div class="bprow">' + svc('yaying', '影', '學〈鴉影〉', S.skills.includes('yaying') ? '已習得' : c.yaying + ' 兩・鴉衛聲望 14', null, S.skills.includes('yaying')) + '</div>' : '') + (els.length ? rows(els) : ''); },
    },
    dark: {
      btns: (S, B) => {
        const BK = W('SHL_BLACK'), HD = W('SHL_HAND');
        return pick((BK ? BK.bldBtn(S, B) : '') + (HD ? HD.bldBtn(S, B) : '')).filter((el) => el.getAttribute('data-testid') !== 'black-ask'); // 摻水假藥（btn-dilute）在藥爐工作台裡（UI2-b）；酒肆的黑話問路在打聽
      },
    },
    guild: { // den（守路棚、幫主屋）沒有自己的入口：狀態列的行會做成卡（4.2）
      tid: () => 'bp-card-guild',
      has: (S, B) => { const RT = W('SHL_ROUTE'); return !!(RT && RT.routesAt(S.townTab).length); },
      av: (arg, S) => ['route', 'open:' + W('SHL_ROUTE').routesAt(S.townTab)[0]],
      desc: (S) => { const RT = W('SHL_ROUTE'), f = RT.routesAt(S.townTab)[0], rk = RT.rankOf(f); return RT.fname(f) + '・' + (rk >= 0 ? RT.rankName(f, rk) : STR().unjoined) + '：差事、升階、好處'; },
    },
    place: { btns: (S, B) => { const FV = W('SHL_FAVOR'); return FV ? pick(FV.bldBtn(S, B)) : []; }, page: true },
    dyn: { page: true, desc: (S) => { const DY = W('SHL_DYN'), L = DY ? DY.bldList(S.townTab) : []; return L.length ? L.map((o) => o.label).join('・') : STR().dynNone; } },
  };
  const fuEl = (S) => { const MG = W('SHL_MAGIC'); return MG ? pick(MG.teachBtns(S.townTab), '[data-testid=btn-open-fu]')[0] || null : null; };
  const hOf = (E, S, B, arg) => (typeof E.h === 'function' ? E.h(S, B, arg) : E.h || 0);
  const isAct = (E) => !!E.av || !!(E.tav && E.tavOn(G.state));   // UIC-T1：買賣卡在灰窯 v2 直接開買賣視窗（tav；不叫 av，其他店與舊版照舊開子頁）

  function on(B) { return !!(B && P()); } // UI2-f：每一棟都走新面板（沒登記入口的類型首頁寫「沒有能做的事」）
  // 這棟的入口卡（照登記順序、有東西才出現、最多 MAX 張）
  function entries(S, B) {
    const ids = P().BY_ID[S.townTab] || P().BY_TYPE[B.type] || [];
    const out = [];
    ids.forEach((id) => {
      const [k, arg] = id.split(':'), E = ENTRY[k]; if (!E) return;
      const els = E.btns ? E.btns(S, B) : null;
      if (els && els.length ? false : els && !E.has ? true : E.has && !E.has(S, B, arg)) return;
      out.push({ id, k, arg, E, els });
    });
    return out.slice(0, P().MAX);
  }
  const nameOf = (id) => { const [k, arg] = String(id).split(':'), N = P().ENTRY[k]; return N ? (arg && N.sk && N.sk[arg] ? N.sk[arg].name : N.name) : ''; };
  const glyphOf = (id) => { const [k, arg] = String(id).split(':'), N = P().ENTRY[k]; return N ? (arg && N.sk && N.sk[arg] ? N.sk[arg].g : N.g) : ''; };
  const today = (S) => G.dayOf(S.t);
  // 目前子頁（null＝首頁）；只有一張卡而且它有子頁時直接開
  function cur(S, list) {
    if (mem.bid !== S.townTab || mem.day !== today(S)) { mem = { bid: S.townTab, day: today(S), sub: null }; msg = null; }
    let s = mem.sub;
    if (s && !((ENTRY[s] && ENTRY[s].page) || list.some((e) => e.id === s && !isAct(e.E)))) s = null;
    if (!s && auto(S, list)) s = list[0].id;
    return s;
  }
  // DEV-ART4-in2：斜視角走得進去的建築（鎮衙）：只有一張卡也先出首頁（屋裡自己走）；那一頁照原本佔滿，Esc（或點建築名）回到屋裡、不出門
  const walkable = (S) => { const I = W('SHL_ISO'); return !!(I && I.walkable && I.walkable(S)); };
  // 直接開那一頁（沒有首頁）：只有一張卡、有子頁、不是屋裡自己走；有掌櫃（首頁是圖示環）或小面板上還有別項（說話、行會、地方、官府）就不算
  const auto = (S, list) => { const B = G.bld(), NPX = W('SHL_NPC'); return list.length === 1 && !isAct(list[0].E) && !walkable(S) && !keeper(S, B) && cards(S, B).length === 1 && !(B && B.npc && D.NPCS[B.npc] && !(NPX && NPX.vacant && NPX.vacant(B.npc))); };
  const single = (list, s) => s === (list[0] && list[0].id) && auto(G.state, list);
  const isShut = (S) => !G.isOpen(S.townTab, S.t);
  const shutOf = (e) => (typeof e.E.shut === 'function' ? e.E.shut(e.arg) : !!e.E.shut);
  const cardOff = (S, e) => (shutOf(e) && isShut(S)) || !!(e.E.off && e.E.off(S, e.arg));
  // 行會、官府（route／law 浮層）在新面板裡畫成子頁（4.3、4.4）：S.overlay 的值與開法照舊，只是畫在主體
  const OV = { route: 'guild', law: 'law' };
  const benchSk = (S) => { const BN = W('SHL_BENCH'); return BN && BN.on(S) ? BN.sk(S) : null; }; // 開著的整頁工作台（UI2-b 藥爐、UI2-e 其他四種）
  const ovIn = (S) => !!OV[S.overlay] && S.scene === 'town' && !!S.townTab && on(G.bld());

  // ---------- 標頭：建築名（›子頁）、營業時間、回街上 ----------
  function head(S, B, s) {
    const NPX = W('SHL_NPC'), vac = !!(NPX && NPX.vacant && NPX.vacant(B.npc));
    const bsk = benchSk(S), crumb = ovIn(S) ? nameOf(OV[S.overlay]) : s ? nameOf(s) : bsk ? nameOf('bench:' + bsk) : S.overlay === 'furnace' ? nameOf('bench:yao') : '';
    const TM = W('SHL_TIME'), hr = TM && TM.hoursOf(B);
    const clock = (m) => String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
    let h = '<div class="bphead" data-testid="town">';
    h += '<div class="bptitle"><b data-a="bp" data-v="home" data-testid="bld-name" title="' + STR().home + '">' + esc(B.name) + '</b>' + (crumb ? '<span class="bpcrumb" data-testid="bp-crumb">› ' + esc(crumb) + '</span>' : '') + '</div>';
    h += isShut(S) ? '<div class="bphours"><span class="bshut" data-testid="shop-shut">' + G.closedTag(S.townTab) + '</span></div>'
      : '<div class="bphours" data-testid="bp-hours">' + (vac ? STR().vacant + '・' : '') + (hr && hr[1] - hr[0] < 1440 ? tx(STR().open, { t: clock(hr[1]) }) : STR().allDay) + '</div>';
    h += '<button class="btn dark bpstreet" data-a="tab" data-v="" data-testid="btn-street">' + (D.PLACES[S.loc] ? STR().street : STR().out) + '<small>' + (s && (!single(entries(S, B), s) || walkable(S)) ? '' : 'Esc') + '</small></button>';
    return h + '</div>';
  }
  // 有沒有掌櫃（有＝首頁是圖示環）
  function keeper(S, B) { const NPX = W('SHL_NPC'); return !!(B && B.npc && D.NPCS[B.npc] && !P().NOKEEP.includes(B.type) && !(NPX && NPX.vacant && NPX.vacant(B.npc))); }
  const descOf = (S, B, e) => { const N = P().ENTRY[e.k] || {}; return e.E.desc ? e.E.desc(S, B, e.els, e.arg) : e.els && e.k !== 'diag' ? (N.desc ? N.desc + '：' : '') + e.els.map(label).join('・') : N.desc || ''; };
  // 這棟能辦的事：入口（D.BP）＋原本狀態列點得進去的（地方、動靜、官府、行會）；點了＝原本那張卡／那一格（同一個 data-a／testid）
  function cards(S, B) {
    const list = entries(S, B), out = list.map((e) => {
      const off = cardOff(S, e), [a, v] = isAct(e.E) ? (e.E.av || e.E.tav)(e.arg, S) : ['bp', 'go:' + e.id];
      return { k: e.k, id: e.id, name: nameOf(e.id), g: glyphOf(e.id), desc: descOf(S, B, e), a, v, tid: e.E.tid ? e.E.tid(e.arg) : 'bp-card-' + e.k, off, why: off && shutOf(e) && isShut(S) ? G.closedTag(S.townTab) : '' };
    });
    const has = (k) => list.some((e) => e.k === k), RT = W('SHL_ROUTE'), FV = W('SHL_FAVOR'), DY = W('SHL_DYN'), LW = W('SHL_LAW');
    if (!has('guild') && RT) pick(RT.bldBtn(S, B)).forEach((el) => out.push({ k: 'guild', id: 'guild', name: nameOf('guild'), g: glyphOf('guild'), desc: label(el), a: el.getAttribute('data-a'), v: el.getAttribute('data-v'), tid: el.getAttribute('data-testid') }));
    if (FV && D.FAVOR && D.FAVOR.PLACES[S.loc]) out.push({ k: 'place', id: 'place', name: nameOf('place'), g: glyphOf('place'), desc: FV.noteText(S.loc), a: 'bp', v: 'go:place', tid: 'bp-st-place' });
    const dl = DY ? DY.bldList(S.townTab) : [];
    if (!has('dyn') && dl.length) out.push({ k: 'dyn', id: 'dyn', name: nameOf('dyn'), g: glyphOf('dyn'), desc: dl.map((o) => o.label).join('・'), a: 'bp', v: 'go:dyn', tid: 'dyn-bld' });
    if (LW && LW.bldBtn(S, B)) out.push({ k: 'law', id: 'law', name: nameOf('law'), g: glyphOf('law'), desc: STR().law, a: 'overlay', v: 'law', tid: 'btn-law' });
    return out;
  }
  // 首頁：有掌櫃＝空著（圖示環蓋在上面）；沒有掌櫃＝小面板（圖示＋≤ 2 字，≤ 6 項；說明在 hover）
  function home(S, B) {
    const TK = W('SHL_TALK'); if (keeper(S, B) || (TK && TK.bldOpen(S))) return ''; // 「說話」開了環：小面板收起來
    const NPX = W('SHL_NPC'), who = B && B.npc && D.NPCS[B.npc] && !(NPX && NPX.vacant && NPX.vacant(B.npc));
    const L = (who ? [{ id: 'talk', name: STR().talk, g: '話', desc: '', a: 'ppl', v: 'open', tid: 'bp-talk' }] : []).concat(cards(S, B)).slice(0, P().MAX); // ADDENDUM-1 第 2 條：有人在就多一項「說話」（算在 ≤6 項內；打點從說話進）
    return '<div class="bpsmall" data-testid="bp-small">' + (L.length ? L.map((c, i) => '<button class="bpsm' + (c.off ? ' dis' : '') + '"' + (c.off ? ' disabled' : '') + ' data-a="' + c.a + '" data-v="' + esc(c.v) + '" data-bpk="' + c.id + '" data-testid="' + c.tid + '" title="' + esc(c.name + (c.desc ? '：' + c.desc : '') + (c.why ? '（' + c.why + '）' : '')) + '"><span class="bpg">' + esc(c.g) + '</span><b>' + esc(c.name.slice(0, 2)) + '</b><span class="bpkey">' + (i + 1) + '</span></button>').join('') : '<p class="bpnone">' + STR().none + '</p>') + '</div>';
  }
  // ---------- 子頁 ----------
  function page(S, B, s, list) {
    const one = single(list, s), [k, arg] = s.split(':'), E = ENTRY[k], e = list.find((x) => x.id === s);
    // 只有一個入口：不出首頁、不放「‹ 首頁」那一條，子頁佔滿主體（麵包屑在標頭）
    let h = one ? '' : '<div class="bpbar"><button class="btn bpback" data-a="bp" data-v="home" data-testid="bp-home" data-bpf="1">' + STR().back + '<small>Esc</small></button><b>' + esc(glyphOf(s)) + ' ' + esc(nameOf(s)) + '</b></div>';
    h += '<div class="bppage' + (hOf(E, S, B, arg) ? ' abs' : '') + '" data-testid="bp-sub-' + k + '">';
    const hh = hOf(E, S, B, arg);
    if (k === 'dyn') h += dynPage(S);
    else if (E.html) h += E.html(S, B, arg);
    else {
      const N = P().ENTRY[k] || {};
      if (k === 'place') { const FV = W('SHL_FAVOR'); if (FV && D.FAVOR.PLACES[S.loc]) h += '<p class="bpline">' + esc(FV.noteText(S.loc)) + '</p>'; }
      else if (N.desc) h += '<p class="bpline">' + esc(N.desc) + '</p>'; // UI2-f：看診、暗處、學藝這種只有幾顆鈕的子頁，先寫一句這裡是做什麼的
      h += rows(e ? e.els : E.btns(S, B));
    }
    return h + '</div>';
  }
  // 動靜子頁（4.5）：不離開建築；點了呼叫同一個 run()，回的那句話寫在清單上方；選項 testid 沿用事件畫面的 ev-<k>
  function dynPage(S) {
    const DY = W('SHL_DYN'); if (!DY) return '';
    const bid = S.townTab, L = DY.bldList(bid);
    let t = ''; for (const f of DY.bldTexts || []) { t = f(bid); if (t) break; }
    let h = '<p class="bpline">' + esc(t || '這裡的人在議論近來的事。') + '</p>';
    if (msg) h += '<p class="bpline res" data-testid="bp-dyn-msg">' + esc(msg) + '</p>';
    if (!L.length) h += '<p class="bpnone">' + STR().dynNone + '</p>';
    L.forEach((o) => (h += '<button class="evopt' + (o.off ? ' dis' : '') + '"' + (o.off ? ' disabled' : '') + ' data-a="bp" data-v="dyn:' + o.k + '" data-testid="ev-' + o.k + '">' + esc(o.label) + '<span>' + esc(o.note || '') + '</span></button>'));
    return h;
  }
  function html(S, B, u) {
    U = u;
    const list = entries(S, B), s = cur(S, list), shut = isShut(S);
    let h = head(S, B, s);
    h += '<div class="tpanel bpbody' + (shut ? ' shut' : '') + '" data-testid="bp-body" data-sub="' + (s || 'home') + '">';
    const bench = !!benchSk(S) || ovIn(S); // UI2-b：工作台（UI2-d：行會、官府）蓋在主體上，底下不再畫一份首頁
    h += bench ? '' : s ? page(S, B, s, list) : home(S, B);
    h += '</div><div class="logbox" style="top:642px;height:60px" data-testid="log">' + U.logLines(S, 3) + '</div>';
    return h;
  }

  // 行會、官府子頁（ui.js overlay 交給這裡畫）：內容就是原本浮層的（RTX.overlayHtml、LAWX.overlayHtml，官府這棟能辦的事在最上面）
  function ovHtml(S) {
    if (!ovIn(S)) return '';
    const k = S.overlay, id = OV[k], RT = W('SHL_ROUTE'), LW = W('SHL_LAW');
    const body = k === 'route' ? (RT ? RT.overlayHtml(S) : '') : LW ? LW.overlayHtml(S) : '';
    const t2 = pick(body, 'h2')[0], ttl = t2 ? t2.textContent : nameOf(id); // UI2-f：橫條就寫子頁自己的標題（官府＝「善惡與通緝」），底下那行 h2 收起來，不寫兩次
    return '<div class="overlay bpov" data-testid="overlay-' + k + '"><div class="bpbar"><button class="btn bpback" data-a="overlay" data-v="' + k + '" data-testid="bp-home" data-bpf="1">' + STR().back + '<small>Esc</small></button><b>' + esc(glyphOf(id)) + ' ' + esc(ttl) + '</b></div>'
      + '<div class="bpovb">' + body + '</div></div>';
  }

  // ---------- 切子頁、返回、鍵盤 ----------
  function focus(sel) { const el = document.querySelector(sel); if (el) el.focus({ preventScroll: true }); }
  function go(s) {
    const S = G.state; if (!S || !S.townTab || !on(G.bld())) return;
    const k = s && String(s).split(':')[0], E = k && ENTRY[k];
    if (E && isAct(E)) { const el = document.querySelector('.bpsm[data-bpk="' + s + '"]'); if (el) { if (!el.disabled) el.click(); return; } if (E.act) return E.act(String(s).split(':')[1]); const c = cards(S, G.bld()).find((x) => x.id === s), TK = W('SHL_TALK'); return c && !c.off && TK && TK.clickAs(c.a, c.v); } // 有掌櫃的店沒有小面板：照那張卡的 data-a 按
    const from = mem.bid === S.townTab ? mem.sub : null;
    mem = { bid: S.townTab, day: today(S), sub: s && s !== 'home' ? s : null }; msg = null;
    G._k.emit();
    focus(mem.sub ? '.bpbody [data-bpf], .bppage button:not([disabled])' : from ? '.bpsm[data-bpk="' + from + '"]' : '.bpsm:not([disabled])');
  }
  function sub() { const S = G.state; if (!S || S.scene !== 'town' || !S.townTab || !on(G.bld())) return null; return cur(S, entries(S, G.bld())) || 'home'; }
  function act(v) {
    const [a, b] = String(v).split(/:(.*)/);
    if (a === 'home') return go(null);
    if (a === 'go') return go(b);
    if (a === 'dyn') {
      const S = G.state, DY = W('SHL_DYN'), x = DY && DY.bldList(S.townTab).find((o) => o.k === b); if (!x || x.off) return;
      const r = x.run(); msg = r || '好。'; G._k.commit();
    }
  }
  function key(ev, S) {
    if (S.scene !== 'town' || !S.townTab || S.overlay || S.combat || !on(G.bld())) return false;
    if (ev.ctrlKey || ev.altKey || ev.metaKey) return false;
    if (ev.target && ev.target.closest && ev.target.closest('input,textarea,select')) return false;
    const B = G.bld(), list = entries(S, B), s = cur(S, list);
    if (ev.key === 'Escape') { ev.preventDefault(); if (s && (!single(list, s) || walkable(S))) go(null); else G.setTab(null); return true; }
    if (ev.key === 't' || ev.key === 'T') { if (W('SHL_TALK') && keeper(S, B)) W('SHL_TALK').open(); return true; } // T＝掌櫃的圖示環
    if (!s && /^[1-6]$/.test(ev.key) && W('SHL_ISO') && W('SHL_ISO').roam()) return false;   // 斜視角屋裡自己走：卡片收著，數字鍵不開
    if (!s && /^[1-6]$/.test(ev.key) && !keeper(S, B)) { const b = document.querySelectorAll('.bpsm')[+ev.key - 1]; if (b && !b.disabled) { ev.preventDefault(); b.click(); } return true; }
    return false;
  }
  return { on, html, ovHtml, go, sub, act, key, cards, keeper, entries: (S, B) => entries(S || G.state, B || G.bld()).map((e) => e.id), ENTRY };
})();
