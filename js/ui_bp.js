/* 《山海錄》DEV-UI2-a 建築面板的新版面（SPEC-UI2 第 4 節）
 * 三段：標頭（掌櫃、一句話、說話、回街上）／固定的狀態列（陣營・行會・地方・動靜・官府）／首頁的入口卡或子頁。
 * 每一棟建築都畫這個（ui.js sceneBuilding 只轉過來）；入口照 D.BP 的登記（js/bp_data.js），沒登記的類型首頁寫「沒有能做的事」。規則一條不改：
 * DEV-UI2-d：狀態列的行會格、官府格點了仍是 S.overlay＝'route'／'law'，但在建築裡畫成主體的子頁（ovHtml，ui.js overlay 交過來）。
 * 每個入口最後按的就是原本那顆鈕（同一個 data-a／data-testid）；外掛的鈕用「收集器」從各自的 bldBtn 輸出拆出來。
 * DEV-UI2-f：舊面板（?bp=0）與攤開模式（?bp=flat）拿掉了；測試照玩家的走法先點卡或 go(子頁)（tests/lib-bp.js）。
 * 接口：SHL_BP.on(B)、html(S, B, U)、go(sub)、sub()、act(v)（ui.js data-a="bp"）、key(ev, S)（ui.js keydown）。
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
  const lastOf = (sk) => { const L = G._k.HOOKS.lastCraft; return L && L.sk === sk ? L : null; }; // UI2-b：上一爐（只畫畫面）；UI2-e：五種工作台都看
  const lastYao = () => lastOf('yao');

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
  // 跟掌櫃的人情（借宿、引薦…）與打點：在對話面板（js/ui_talk.js，DEV-UI2-c）；標頭只留「打點」那顆（點了打開對話面板）
  const b2El = (S, B) => { const DU = W('SHL_DYNUI'); return DU ? pick(DU.bldBtn(S, B), '[data-testid=b2-open]') : []; };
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
      note: () => '貨架 ' + G.shopRows().length + ' 樣',
      tav: () => ['trade', 'open'], tavOn: (S) => { const T = W('SHL_TRADE'); return !!(T && (G._k.v2 || (W('SHL_ISO') && W('SHL_ISO').on())) && T.has(S.townTab)); },   // DEV-ART4：斜視角場景開著也用買賣視窗
      html: (S, B) => (B.type === 'shrine' ? '<div style="position:absolute;left:0;top:0;width:784px;height:300px" data-testid="shrine-shop">' + U.tabShop(S, B, 0) + '</div>' : U.tabShop(S, B, 0)),
    },
    diag: {
      shut: true,
      btns: (S, B) => { const SK = W('SHL_SICK'); return SK ? pick(SK.bldBtn(S, B)) : []; },
      note: (S, B, els) => label(els[0]).split('・').slice(1).join('・'),
    },
    heal: { // 傷兵帳：治傷、清侵蝕、看診
      shut: true, h: 112, has: () => true,
      desc: () => '生命回滿・清紅霧侵蝕' + (W('SHL_SICK') ? '・看診' : ''),
      note: () => '侵蝕 ' + G.state.corrupt,
      html: (S, B) => { const c = G.innCost(), SK = W('SHL_SICK'); return irow(svc('heal', '治', '治傷', c.heal + ' 兩・生命回滿') + svc('cleanse', '清', '清除侵蝕', c.cleanse + ' 兩・目前侵蝕 ' + S.corrupt) + (SK ? SK.bldBtn(S, B) : '')) + note('被紅霧侵蝕的人，生命上限會一點一點掉。客棧歇一夜能退一些，這裡能清乾淨。', 84); },
    },
    stay: { // 客棧歇一夜、熱湯；茶攤粗茶、歇腳；小地點借宿；傷兵帳通鋪
      shut: true, h: (S, B) => (B.type === 'bone' ? 130 : 76),
      has: (S, B) => B.type !== 'bone' || !!B.lodge,
      desc: (S, B) => ({ inn: '歇一夜、喝碗熱湯', tea: '粗茶、歇腳', bone: '睡一夜：疲累清零、寒意歸 0', medic: '睡通鋪' }[B.type] || ''),
      note: (S, B) => { const c = G.innCost(); return { inn: c.rest + ' 兩一夜', tea: '粗茶 ' + c.tea + ' 兩', bone: c.lodge + ' 兩一夜', medic: c.bunk ? c.bunk + ' 兩' : '免費' }[B.type] || ''; },
      html: (S, B) => {
        const c = G.innCost(), sl = U.sleepTxt();
        if (B.type === 'inn') return irow(svc('rest', '宿', '歇一夜', c.rest + ' 兩・' + sl + '・侵蝕 −10', 'inn-rest') + svc('soup', '食', '熱湯', tx(D.TIME_STR.soupSub, { cost: c.soup, food: D.TIME.SOUP.food, cold: '−' + -D.TIME.SOUP.cold }), 'inn-soup'));
        if (B.type === 'tea') return irow(svc('tea', '茶', '粗茶', c.tea + ' 兩・疲累 −10、飽食 +10') + svc('nap', '歇', '歇腳', c.nap + ' 兩・2 小時・疲累 −20'));
        if (B.type === 'medic') return irow(svc('bunk', '鋪', '睡通鋪', (c.bunk ? c.bunk + ' 兩' : '免費') + '・' + sl));
        return irow(svc('lodge', '宿', '借宿', c.lodge + ' 兩・' + sl, 'svc-lodge')) + '<div class="note" style="top:76px" data-testid="lodge-note">' + esc(tx(STR().lodge[S.townTab === 'sg_tent' ? 'tent' : 'bunk'], { who: (D.NPCS[B.npc] && D.NPCS[B.npc].name) || '主人家' })) + '</div>'; // UI2-f：說明照所在地（原本每處都寫撿骨師）
      },
    },
    hear: { // 客棧、茶攤打聽傳聞（酒肆的黑話問路也在這）；鴉巢回報見聞、問天、辨傳聞
      shut: true, h: (S, B) => (B.type === 'crow' ? 112 + S.rumors.length * 34 : 112 + Math.max(1, S.rumors.length) * 62), has: () => true,
      desc: (S, B) => (B.type === 'crow' ? '回報見聞、問天、請鴉首辨傳聞' : '記著的傳聞 ' + S.rumors.length + '/' + D.RUMOR.max),
      note: (S, B) => { const c = G.innCost(); if (B.type === 'crow') { const n = S.codex.filter((x) => !S.reported.includes(x)).length; return n ? n + ' 條新見聞' : '沒有新的見聞'; } return rumorNote(S, c, B.type === 'tea' ? '請茶' : '請酒'); },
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
      note: (S, B, els, arg) => {
        if (arg === 'yao') { const L = lastYao(); return L ? '上次：' + (L.blast ? '炸爐' : L.out.name) : '煉藥 ' + G.profLv('yao') + '・會 ' + G.knownRecipes().filter((r) => r.kind === 'med').length + ' 方'; }
        const T = CRA().K(arg), X = CRA().dex(arg), L = lastOf(arg); return (L ? '上次：' + (L.out ? L.out.name : '') + '・' : '') + T.name + ' ' + G.profLv(T.prof) + (X.recAll ? '・會 ' + X.recKnown + '/' + X.recAll : '');
      },
      extra: (S, x, y, off, arg) => { // 卡上的捷徑（4.2）：跟卡並排，不包在卡裡；呼叫的就是原本那顆鈕（UI2-e：落款、硝皮搬進工作台）
        const T = CRA().K(arg), U0 = D.BENCH_STR.unit[arg];
        const again = lastOf(arg) && !off ? '<button class="btn gold bpagain" data-a="bench" data-v="again:' + arg + '" data-testid="bench-again-card" title="同樣的料、' + (T.leadWord || '引') + '、' + (T.methodWord || '火候') + '再' + T.verb + '一' + U0 + '" style="left:' + (x + 12) + 'px;top:' + (y + 82) + 'px">' + (arg === 'yao' ? D.BENCH_STR.againCard : '再' + T.verb) + '</button>' : '';
        if (arg === 'peng') { const shut = isShut(S); return again.replace('left:' + (x + 12), 'left:' + (x + 140)) + '<button class="btn bpagain' + (shut ? ' dis" disabled' : '"') + ' data-a="svc" data-v="wood" data-testid="inn-wood" title="客棧賣柴，' + D.CAMP.INN_WOOD + ' 兩一根" style="left:' + (x + 12) + 'px;top:' + (y + 82) + 'px">買柴・持有 ' + G.countItem('wood') + '</button>'; }
        return again;
      },
    },
    quest: { shut: true, h: 496, has: () => true, note: () => '委託 ' + G.questsHere().length + ' 張', html: (S) => U.tabBounty(S) },
    drill: { shut: true, h: 280, has: () => true, html: (S) => U.tabDrill(S, G.innCost()) },
    pray: { shut: true, h: 112, has: () => true, note: () => '線香 ' + G.countItem('incense'), html: () => irow(svc('offer', '香', '祭祀', '需要線香 ×1（持有 ' + G.countItem('incense') + '）')) + note('香爐是冷的。神像的臉裂成兩半。', 84) },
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
      note: (S, B) => (B.type === 'crow' && S.skills.includes('yaying') ? '已習得鴉影' : ''),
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
    dyn: { page: true, desc: (S) => { const DY = W('SHL_DYN'), L = DY ? DY.bldList(S.townTab) : []; return L.length ? L.map((o) => o.label).join('・') : STR().dynNone; }, note: (S) => { const DY = W('SHL_DYN'); return tx(STR().dyn, { n: DY ? DY.bldList(S.townTab).length : 0 }); } },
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
    if (!s && list.length === 1 && !isAct(list[0].E) && !walkable(S)) s = list[0].id;
    return s;
  }
  // DEV-ART4-in2：斜視角走得進去的建築（鎮衙）：只有一張卡也先出首頁（屋裡自己走）；那一頁照原本佔滿，Esc（或點建築名）回到屋裡、不出門
  const walkable = (S) => { const I = W('SHL_ISO'); return !!(I && I.walkable && I.walkable(S)); };
  const single = (list, s) => list.length === 1 && s === list[0].id;
  const isShut = (S) => !G.isOpen(S.townTab, S.t);
  const shutOf = (e) => (typeof e.E.shut === 'function' ? e.E.shut(e.arg) : !!e.E.shut);
  const cardOff = (S, e) => (shutOf(e) && isShut(S)) || !!(e.E.off && e.E.off(S, e.arg));
  // 行會、官府（route／law 浮層）在新面板裡畫成子頁（4.3、4.4）：S.overlay 的值與開法照舊，只是畫在主體
  const OV = { route: 'guild', law: 'law' };
  const benchSk = (S) => { const BN = W('SHL_BENCH'); return BN && BN.on(S) ? BN.sk(S) : null; }; // 開著的整頁工作台（UI2-b 藥爐、UI2-e 其他四種）
  const ovIn = (S) => !!OV[S.overlay] && S.scene === 'town' && !!S.townTab && on(G.bld());

  // ---------- 標頭（0–104） ----------
  function head(S, B, s) {
    const NPX = W('SHL_NPC'), NP = D.NPCS[B.npc], vac = !!(NPX && NPX.vacant && NPX.vacant(B.npc));
    const bsk = benchSk(S), crumb = ovIn(S) ? nameOf(OV[S.overlay]) : s ? nameOf(s) : bsk ? nameOf('bench:' + bsk) : S.overlay === 'furnace' ? nameOf('bench:yao') : '';
    const TM = W('SHL_TIME'), hr = TM && TM.hoursOf(B);
    const clock = (m) => String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
    let h = '<div class="bphead" data-testid="town">';
    h += '<button class="bpface' + (vac ? ' vac' : '') + '" data-a="talk" data-v="' + B.npc + '" data-testid="bp-face" title="' + (vac ? STR().vacant : STR().talk + '（T）') + '" tabindex="-1">' + U.npcFace(B.npc, 80) + '</button>';
    h += '<div class="bptitle"><b data-a="bp" data-v="home" data-testid="bld-name" title="' + STR().home + '">' + esc(B.name) + '</b>' + (crumb ? '<span class="bpcrumb" data-testid="bp-crumb">› ' + esc(crumb) + '</span>' : '') + '</div>';
    h += '<div class="bpwho" data-testid="bld-who">' + esc((NPX && NPX.labelText(B.npc)) || NP.name + (NP.title ? '・' + NP.title : '')) + '</div>';
    h += isShut(S) ? '<div class="bphours"><span class="bshut" data-testid="shop-shut">' + G.closedTag(S.townTab) + '</span></div>'
      : '<div class="bphours" data-testid="bp-hours">' + (vac ? STR().vacant + '・' : '') + (hr && hr[1] - hr[0] < 1440 ? tx(STR().open, { t: clock(hr[1]) }) : STR().allDay) + '</div>';
    // 門路上門的回話在對話面板「說話」組（DEV-UI2-c）；打點的鈕＝打開對話面板、停在打點那幾項
    const TK = W('SHL_TALK'), talking = TK && TK.bldOpen(S); // 對話面板開著：閒談、打點都在面板裡，標頭不再畫一份（testid 不重複）
    h += '<div class="bptalk">' + (talking ? '' : '<button class="btn" data-a="talk" data-v="' + B.npc + '" data-testid="btn-talk">' + STR().talk + '<small>T</small></button>' + b2El(S, B).map((el) => { el.removeAttribute('style'); if (el.getAttribute('data-testid') === 'b2-open') el.className = 'btn gold'; return el.outerHTML; }).join('')) + '</div>';
    h += '<div class="bpsay"' + (talking ? '' : ' data-testid="say"') + '>' + esc((S.say && S.say.text) || '……') + '</div>'; // 對話面板開著時 say 在面板裡
    h += '<button class="btn dark bpstreet" data-a="tab" data-v="" data-testid="btn-street">' + (D.PLACES[S.loc] ? STR().street : STR().out) + '<small>' + (s && (!single(entries(S, B), s) || walkable(S)) ? '' : 'Esc') + '</small></button>';
    return h + '</div>';
  }

  // ---------- 狀態列（104–132）：五格固定位置固定順序，沒有的留空位 ----------
  function stat(S, B) {
    const cell = (inner, a, v, tid, cls) => (a ? '<button class="bpcell' + (cls || '') + '" data-a="' + a + '" data-v="' + v + '" data-testid="' + tid + '">' + inner + '</button>' : '<span class="bpcell off">' + inner + '</span>');
    const F = B.faction ? D.FACTIONS[B.faction] : null, RT = W('SHL_ROUTE'), FV = W('SHL_FAVOR'), DY = W('SHL_DYN'), LW = W('SHL_LAW');
    let h = '<div class="bpstat" data-testid="bp-stat">';
    // 1 陣營
    h += '<div class="bpslot" data-slot="fac">' + (F ? cell(U.ico(F.ic, F.g, 16) + esc(F.name) + ' <b>' + Math.floor(G.repOf(B.faction)) + '</b>', 'overlay', 'faction', 'bp-st-fac') : cell(STR().fac)) + '</div>';
    // 2 行會與你的身分（原本的 route-open-* 鈕；沒入會補「未入會」）
    const gs = RT ? pick(RT.bldBtn(S, B)) : [];
    h += '<div class="bpslot" data-slot="guild">' + (gs.length ? gs.map((el) => { const t = label(el); el.textContent = '◇' + t + (t.includes('・') ? '' : '・' + STR().unjoined); el.className = 'bpcell'; return el.outerHTML; }).join('') : cell(STR().guild)) + '</div>';
    // 3 地方怎麼稱呼你（欠賒帳時一個紅點）
    const fp = FV && D.FAVOR && D.FAVOR.PLACES[S.loc], debt = fp && pick(FV.bldBtn(S, B), '[data-testid=favor-repay]').length;
    h += '<div class="bpslot" data-slot="place">' + (fp ? cell(esc(tx(STR().place, { call: FV.callOf(S.loc) })) + (debt ? '<i class="bpdot" data-testid="bp-debt"></i>' : ''), 'bp', 'go:place', 'bp-st-place') : cell(STR().noPlace)) + '</div>';
    // 4 動靜
    const L = DY ? DY.bldList(S.townTab) : [];
    h += '<div class="bpslot" data-slot="dyn">' + (L.length ? cell('⚑ ' + tx(STR().dyn, { n: L.length }) + (L.some((a) => a.off) ? '<small>・' + tx(STR().dynCan, { n: L.filter((a) => !a.off).length }) + '</small>' : ''), 'bp', 'go:dyn', 'dyn-bld', L.some((a) => !a.off) ? ' hot' : '') : cell('⚑ ' + tx(STR().dyn, { n: 0 }))) + '</div>';
    // 5 官府（通緝時字變紅）
    const wanted = Object.keys(S.wanted || {}).some((j) => S.wanted[j] && S.wanted[j].w > 0);
    h += '<div class="bpslot" data-slot="law">' + (LW && LW.bldBtn(S, B) ? cell('⚖ ' + (wanted ? STR().lawWanted : STR().law), 'overlay', 'law', 'btn-law', wanted ? ' red' : '') : cell('⚖ ' + STR().law)) + '</div>';
    return h + '</div>';
  }

  // ---------- 首頁：入口卡 248×112，一列三張 ----------
  const descOf = (S, B, e) => { const N = P().ENTRY[e.k] || {}; return e.E.desc ? e.E.desc(S, B, e.els, e.arg) : e.els && e.k !== 'diag' ? (N.desc ? N.desc + '：' : '') + e.els.map(label).join('・') : N.desc || ''; };
  // UI2-f：買賣卡底下列貨架上有什麼、工作台卡底下列會的圖譜（現有的資料，只讀；寫不下的用…）
  const cut = (a, n) => (a.length > n ? a.slice(0, n).join('・') + '…' : a.join('・'));
  function peek(e) {
    if (e.k === 'shop') { const r = G.shopRows(); return (r.length ? STR().peekShop + cut(r.map((x) => G.itemName(x.it) + ' ' + G.buyPrice(x)), 12) + '\n' : '') + STR().peekBuy + U.buyWhat(G.bld()); }
    const c = G.innCost(), X = STR();
    if (e.k === 'stay') return ({ inn: '歇一夜 ' + c.rest + ' 兩・熱湯 ' + c.soup + ' 兩', tea: '粗茶 ' + c.tea + ' 兩・歇腳 ' + c.nap + ' 兩', bone: '借宿 ' + c.lodge + ' 兩一夜', medic: '睡通鋪 ' + (c.bunk ? c.bunk + ' 兩' : '免費') }[G.bld().type] || '');
    if (e.k === 'hear') return G.bld().type === 'crow' ? '回報見聞 ' + c.report + ' 兩一條・辨傳聞 ' + c.judge + ' 兩一則' : X.peekRumor + (G.state.rumors.length ? G.state.rumors.map((r) => D.NODES[r.node].name + '的' + D.RUMOR.kinds[r.kind].name).join('・') : X.peekNoRumor);
    if (e.k === 'learn' && G.bld().type === 'crow') return '學〈鴉影〉 ' + c.yaying + ' 兩・鴉衛聲望 14';
    if (e.k === 'diag' && e.els) return e.els.map(label).join('・');
    if (e.els) return e.els.filter((el) => el.getAttribute('title')).map((el) => label(el) + '：' + el.getAttribute('title')).join('\n'); // 暗處、學藝：有說明的鈕每顆一行（鈕自己的說明）
    if (e.k === 'bench') { const ns = e.arg === 'yao' ? G.knownRecipes().filter((r) => r.kind === 'med').map((r) => r.name) : CRA().knownList(e.arg).map((id) => (CRA().recipe(e.arg, id) || {}).name).filter(Boolean); return ns.length ? STR().peekRec + cut(ns, 10) : ''; }
    return '';
  }
  // UI2-f：卡片底下（或只有一頁的小頁底下）的「這裡」：每張卡一行完整說明、門路裡你聽說過而且指到這棟的事、這一帶還有哪幾棟（都是現有的字，只讀）
  function info(S, B, list, top) {
    const X = STR(), GW = D.GUIDE && D.GUIDE.WAYS, hd = (S.guide && S.guide.h) || {};
    const heard = GW ? Object.keys(GW).filter((k) => hd[k] && GW[k].go && GW[k].go.bld === S.townTab && GW[k].text).map((k) => GW[k].text) : [];
    const near = Object.keys(D.BUILDINGS).filter((b) => b !== S.townTab && D.BUILDINGS[b].place === B.place && (!D.BUILDINGS[b].stall || G.isOpen(b, S.t))).map((b) => D.BUILDINGS[b].name);
    let h = '';
    if (list.length) h += '<h4>' + X.infoCan + '</h4>' + list.map((e) => '<p><b>' + esc(glyphOf(e.id) + ' ' + nameOf(e.id)) + '</b>' + esc(descOf(S, B, e)) + (peek(e) ? '<br><span>' + esc(peek(e)).replace(/\n/g, '<br>') + '</span>' : '') + '</p>').join('');
    const RT = W('SHL_ROUTE'), F = B.faction && D.FACTIONS[B.faction], gs = RT ? RT.routesAt(S.townTab) : [];
    const who = gs.map((f) => { const rk = RT.rankOf(f); return tx(X.infoGuild, { f: RT.fname(f), rk: rk >= 0 ? RT.rankName(f, rk) : X.unjoined }); }).concat(F ? [tx(X.infoFac, { f: F.name, n: Math.floor(G.repOf(B.faction)) })] : []);
    const FV = W('SHL_FAVOR'); if (FV && D.FAVOR && D.FAVOR.PLACES[S.loc]) who.push(FV.noteText(S.loc)); // 地方那一格的說明
    if (who.length) h += '<h4>' + X.infoWho + '</h4>' + who.map((t) => '<p>' + esc(t) + '</p>').join(''); // 陣營、行會與你的身分：狀態列頭兩格點進去是什麼
    const DY = W('SHL_DYN'), dl = DY ? DY.bldList(S.townTab) : [];
    if (dl.length) h += '<h4>' + X.infoDyn + '</h4><p>' + esc(dl.map((o) => o.label + (o.off ? '（' + (o.note || STR().shut) + '）' : '')).join('・')) + '</p>'; // 動靜那一格點進去有什麼（同一份清單）
    if (heard.length) h += '<h4>' + X.infoHeard + '</h4>' + heard.slice(0, 3).map((t) => '<p>' + esc(t) + '</p>').join('');
    const lore = (D.PLACES[B.place] && D.PLACES[B.place].desc) || ((G.LORE && G.LORE().VISIT[B.place]) || '').replace(/^來到[^。]*。/, ''); // 這一帶是什麼樣子（地點自己的說明：城鎮的 desc、小地點第一次來時那一句）
    if (lore || near.length) h += '<h4>' + X.infoHere + '</h4>' + (lore ? '<p>' + esc(lore) + '</p>' : '') + (near.length ? '<p class="bpnear">' + esc(tx(X.infoNear, { list: near.join('・') })) + '</p>' : '');
    return h ? '<div class="bpinfo" data-testid="bp-info"' + (top >= 0 ? ' style="top:' + top + 'px"' : '') + '>' + h + '</div>' : '';
  }
  function home(S, B, list) {
    let h = '';
    list.forEach((e, i) => {
      const off = cardOff(S, e);
      const d0 = descOf(S, B, e);
      const desc = d0.length > 30 ? d0.slice(0, 29) + '…' : d0; // 卡上兩行放得下 30 字（不靠 CSS 裁字，版面稽核才不會算它被裁）
      const note = off && shutOf(e) && isShut(S) ? G.closedTag(S.townTab) : e.E.note ? e.E.note(S, B, e.els, e.arg) : e.els && e.els.length > 1 ? e.els.length + ' 項' : '';
      const [a, v] = isAct(e.E) ? (e.E.av || e.E.tav)(e.arg, S) : ['bp', 'go:' + e.id], tid = e.E.tid ? e.E.tid(e.arg) : 'bp-card-' + e.k;
      h += '<button class="bpcard' + (off ? ' dis' : '') + '"' + (off ? ' disabled' : '') + ' data-a="' + a + '" data-v="' + esc(v) + '" data-bpk="' + e.id + '" data-testid="' + tid + '" style="left:' + (i % 3) * 264 + 'px;top:' + Math.floor(i / 3) * 124 + 'px">'
        + '<span class="bpkey">' + (i + 1) + '</span><span class="bpg">' + esc(glyphOf(e.id)) + '</span><b>' + esc(nameOf(e.id)) + '</b><span class="bpd">' + esc(desc) + '</span><span class="bpn">' + esc(note) + '</span></button>'
        + (e.E.extra ? e.E.extra(S, (i % 3) * 264, Math.floor(i / 3) * 124, off, e.arg) : ''); // 卡上的捷徑（4.2）：跟卡並排，不包在卡裡
    });
    if (!list.length) h += '<p class="bpnone">' + STR().none + '</p>';
    h += info(S, B, list.length > 3 ? [] : list, Math.ceil(Math.max(1, list.length) / 3) * 124 + 4); // 兩列卡時底下只剩一點地方：只放門路與附近
    return h + '<div class="bpkeys">' + tx(STR().keys, { n: Math.max(1, list.length), out: D.PLACES[S.loc] ? STR().street : STR().out }) + '</div>';
  }
  // ---------- 子頁 ----------
  function page(S, B, s, list) {
    const one = single(list, s), [k, arg] = s.split(':'), E = ENTRY[k], e = list.find((x) => x.id === s);
    // 只有一個入口：不出首頁、不放「‹ 首頁」那一條，子頁佔滿主體（麵包屑在標頭）
    let h = one ? '' : '<div class="bpbar"><button class="btn bpback" data-a="bp" data-v="home" data-testid="bp-home" data-bpf="1">' + STR().back + '<small>Esc</small></button><b>' + esc(glyphOf(s)) + ' ' + esc(nameOf(s)) + '</b></div>';
    h += '<div class="bppage' + (hOf(E, S, B, arg) ? ' abs' : '') + (one ? ' one' : '') + '" data-testid="bp-sub-' + k + '">';
    const hh = hOf(E, S, B, arg);
    if (k === 'dyn') h += dynPage(S);
    else if (E.html) h += E.html(S, B, arg) + (one && hh && hh <= 300 && k !== 'hear' ? info(S, B, [], hh + 12) : ''); // UI2-f：只有一頁的小頁（遠望、祭祀、通鋪…）底下也放「這裡」
    else {
      const N = P().ENTRY[k] || {};
      if (k === 'place') { const FV = W('SHL_FAVOR'); if (FV && D.FAVOR.PLACES[S.loc]) h += '<p class="bpline">' + esc(FV.noteText(S.loc)) + '</p>'; }
      else if (N.desc) h += '<p class="bpline">' + esc(N.desc) + '</p>'; // UI2-f：看診、暗處、學藝這種只有幾顆鈕的子頁，先寫一句這裡是做什麼的
      h += rows(e ? e.els : E.btns(S, B));
      h += info(S, B, [], -1); // 看診、暗處、學藝這種只有幾顆鈕的子頁：底下也放「這裡」（門路、陣營與身分、這一帶）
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
    let h = head(S, B, s) + stat(S, B);
    h += '<div class="tpanel bpbody' + (shut ? ' shut' : '') + '" data-testid="bp-body" data-sub="' + (s || 'home') + '">';
    const bench = !!benchSk(S) || ovIn(S); // UI2-b：工作台（UI2-d：行會、官府）蓋在主體上，底下不再畫一份首頁
    h += bench ? '' : s ? page(S, B, s, list) : home(S, B, list);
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
    if (E && isAct(E)) { const el = document.querySelector('.bpcard[data-bpk="' + s + '"]'); if (el) { if (!el.disabled) el.click(); return; } return E.act && E.act(String(s).split(':')[1]); }
    const from = mem.bid === S.townTab ? mem.sub : null;
    mem = { bid: S.townTab, day: today(S), sub: s && s !== 'home' ? s : null }; msg = null;
    G._k.emit();
    focus(mem.sub ? '.bpbody [data-bpf], .bppage button:not([disabled])' : from ? '.bpcard[data-bpk="' + from + '"]' : '.bpcard:not([disabled])');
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
    if (ev.key === 't' || ev.key === 'T') { if (W('SHL_TALK')) W('SHL_TALK').open(); G.talk(B.npc); return true; }
    if (!s && /^[1-6]$/.test(ev.key) && W('SHL_ISO') && W('SHL_ISO').roam()) return false;   // 斜視角屋裡自己走：卡片收著，數字鍵不開
    if (!s && /^[1-6]$/.test(ev.key)) { const e = list[+ev.key - 1]; if (e && !cardOff(S, e)) { ev.preventDefault(); go(e.id); } return true; }
    return false;
  }
  // UI2-f：「這裡」那一塊放不下的整段拿掉（overflow 藏起來的字還算在版面上，會跟日誌疊在一起），最後一段若只剩標題也拿掉
  function after(root) {
    const box = root && root.querySelector('.bpinfo'); if (!box) return;
    const lim = box.getBoundingClientRect().bottom + 0.5;
    for (let el = box.lastElementChild; el && el.getBoundingClientRect().bottom > lim; el = box.lastElementChild) el.remove();
    while (box.lastElementChild && box.lastElementChild.tagName === 'H4') box.lastElementChild.remove();
    if (!box.children.length) box.remove();
  }
  return { on, html, ovHtml, after, go, sub, act, key, entries: (S, B) => entries(S || G.state, B || G.bld()).map((e) => e.id), ENTRY };
})();
