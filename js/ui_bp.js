/* 《山海錄》DEV-UI2-a 建築面板的新版面（SPEC-UI2 第 4 節）
 * 三段：標頭（掌櫃、一句話、說話、回街上）／固定的狀態列（陣營・行會・地方・動靜・官府）／首頁的入口卡或子頁。
 * 只畫在 D.BP 有登記的建築類型（js/bp_data.js）；沒登記的照舊由 ui.js sceneBuilding 畫。規則一條不改：
 * 每個入口最後按的就是原本那顆鈕（同一個 data-a／data-testid）；外掛的鈕用「收集器」從各自的 bldBtn 輸出拆出來。
 * 網址開關（只給開發與測試）：?bp=0 退回舊面板；?bp=flat 首頁不出卡，所有入口攤開成跟舊面板一樣點得到（Q7 甲）。
 * 接口：SHL_BP.on(B)、html(S, B, U)、go(sub)、sub()、act(v)（ui.js data-a="bp"）、key(ev, S)（ui.js keydown）。
 * 目前子頁只是畫面狀態（不存檔）：同一天回到同一棟回到上次的子頁，隔天或換建築從首頁開始（4.4）。
 */
'use strict';
window.SHL_BP = (function () {
  const D = window.SHL_DATA, G = window.SHL;
  const MODE = new URLSearchParams(location.search).get('bp'); // '0'＝舊面板、'flat'＝攤開
  const FLAT = MODE === 'flat';
  const P = () => D.BP, STR = () => D.BP.STR;
  const tx = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (o[k] === undefined ? m : o[k]));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const W = (k) => window[k] || null; // 外掛都比本檔晚或早載入，一律用到時才讀
  let U = null; // ui.js 傳進來的畫圖工具（npcFace、tabShop、furnacePanel、logLines）
  let mem = { bid: null, day: -1, sub: null }, msg = null;
  const lastYao = () => { const L = G._k.HOOKS.lastCraft; return L && L.sk === 'yao' ? L : null; }; // UI2-b：上一爐（只畫畫面）

  // ---------- 收集器：把外掛吐的按鈕 HTML 拆成元素（外掛檔不用改，SPEC-UI2 5.3） ----------
  const tpl = document.createElement('template');
  function pick(html, sel) {
    tpl.innerHTML = html || '';
    return sel ? Array.from(tpl.content.querySelectorAll(sel)) : Array.from(tpl.content.children).filter((el) => el.hasAttribute('data-testid'));
  }
  const label = (el) => el.textContent.trim();
  function row(el) { // 子頁的一列：原本那顆鈕＋它的說明（title）
    el.removeAttribute('style'); el.classList.add('btn');
    const note = el.getAttribute('title') || '';
    return '<div class="bprow">' + el.outerHTML + (note ? '<span class="bpnote">' + esc(note) + '</span>' : '') + '</div>';
  }
  // 跟掌櫃的人情（借宿、引薦…）與打點：在對話面板（js/ui_talk.js，DEV-UI2-c）；bp=flat 照舊攤在主體
  const relEls = (S, B) => { const NP = W('SHL_NPC'); return pick(NP && NP.relBtn ? NP.relBtn(S, B) : '').concat(b2El(S, B)); };
  const b2El = (S, B) => { const DU = W('SHL_DYNUI'); return DU ? pick(DU.bldBtn(S, B), '[data-testid=b2-open]') : []; };
  const rows = (els) => (els.length ? els.map(row).join('') : '<p class="bpnone">' + STR().none + '</p>');

  // ---------- 入口（D.BP.ENTRY 的畫法）：btns＝收集來的鈕（有才出現）；html＝子頁；act＝不開子頁、直接做 ----------
  const ENTRY = {
    shop: {
      shut: true, has: () => true, h: 280,
      note: () => '貨架 ' + G.shopRows().length + ' 樣',
      html: (S, B) => U.tabShop(S, B, 0),
    },
    diag: {
      shut: true,
      btns: (S, B) => { const SK = W('SHL_SICK'); return SK ? pick(SK.bldBtn(S, B)) : []; },
      note: (S, B, els) => label(els[0]).split('・').slice(1).join('・'),
    },
    bench: { // 藥爐卡：打開整頁工作台（js/ui_bench.js，S.overlay 照舊是 'furnace'）；卡上帶「再煉」捷徑（UI2-b）
      shut: true, h: 124, tid: 'btn-open-furnace',
      has: (S, B, arg) => arg === 'yao',
      act: () => G.openFurnace(),
      off: () => { const st = G.stoveInfo(); return !(st.ok || st.broken); },
      desc: () => { const st = G.stoveInfo(); return (st.name || '') + (st.grade ? '・' + D.RARITY[st.grade].name + '・' + st.slots + ' 格' : '') + (st.ok ? '' : '（' + st.why + '）'); },
      note: () => { const L = lastYao(); return L ? '上次：' + (L.blast ? '炸爐' : L.out.name) : '煉藥 ' + G.profLv('yao') + '・會 ' + G.knownRecipes().filter((r) => r.kind === 'med').length + ' 方'; },
      extra: (S, x, y, off) => (lastYao() && !off ? '<button class="btn gold bpagain" data-a="bench" data-v="again:yao" data-testid="bench-again-card" title="同樣的料、藥引、火候再煉一爐" style="left:' + (x + 12) + 'px;top:' + (y + 82) + 'px">' + D.BENCH_STR.againCard + '</button>' : ''),
      html: (S) => U.furnacePanel(S, 0, 0, false), // 只有 bp=flat 用：舊的快煉列
    },
    learn: { btns: (S) => { const MG = W('SHL_MAGIC'); return MG ? pick(MG.teachBtns(S.townTab)) : []; } },
    dark: {
      btns: (S, B) => {
        const BK = W('SHL_BLACK'), HD = W('SHL_HAND');
        return pick((BK ? BK.bldBtn(S, B) : '') + (HD ? HD.bldBtn(S, B) : '')); // 摻水假藥（btn-dilute）在藥爐工作台裡（UI2-b）
      },
    },
    place: { btns: (S, B) => { const FV = W('SHL_FAVOR'); return FV ? pick(FV.bldBtn(S, B)) : []; }, page: true },
    dyn: { page: true },
  };

  function on(B) { return !!(B && MODE !== '0' && P() && (P().BY_ID[G.state && G.state.townTab] || P().BY_TYPE[B.type])); }
  // 這棟的入口卡（照登記順序、有東西才出現、最多 MAX 張）
  function entries(S, B) {
    const ids = P().BY_ID[S.townTab] || P().BY_TYPE[B.type] || [];
    const out = [];
    ids.forEach((id) => {
      const [k, arg] = id.split(':'), E = ENTRY[k]; if (!E) return;
      const els = E.btns ? E.btns(S, B) : null;
      if (els ? !els.length : E.has && !E.has(S, B, arg)) return;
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
    if (s && !((ENTRY[s] && ENTRY[s].page) || list.some((e) => e.id === s && !e.E.act))) s = null;
    if (!s && list.length === 1 && !list[0].E.act) s = list[0].id;
    return s;
  }
  const single = (list, s) => list.length === 1 && s === list[0].id;
  const isShut = (S) => !G.isOpen(S.townTab, S.t);
  const cardOff = (S, e) => (e.E.shut && isShut(S)) || !!(e.E.off && e.E.off(S));

  // ---------- 標頭（0–104） ----------
  function head(S, B, s) {
    const NPX = W('SHL_NPC'), NP = D.NPCS[B.npc], vac = !!(NPX && NPX.vacant && NPX.vacant(B.npc));
    const crumb = s ? nameOf(s) : S.overlay === 'furnace' ? nameOf('bench:yao') : '';
    const TM = W('SHL_TIME'), hr = TM && TM.hoursOf(B);
    const clock = (m) => String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
    let h = '<div class="bphead" data-testid="town">';
    h += '<button class="bpface' + (vac ? ' vac' : '') + '" data-a="talk" data-v="' + B.npc + '" data-testid="bp-face" title="' + (vac ? STR().vacant : STR().talk + '（T）') + '" tabindex="-1">' + U.npcFace(B.npc, 80) + '</button>';
    h += '<div class="bptitle"><b data-a="bp" data-v="home" data-testid="bld-name" title="' + STR().home + '">' + esc(B.name) + '</b>' + (crumb ? '<span class="bpcrumb" data-testid="bp-crumb">› ' + esc(crumb) + '</span>' : '') + '</div>';
    h += '<div class="bpwho" data-testid="bld-who">' + esc((NPX && NPX.labelText(B.npc)) || NP.name + (NP.title ? '・' + NP.title : '')) + '</div>';
    h += isShut(S) ? '<div class="bphours"><span class="bshut" data-testid="shop-shut">' + G.closedTag(S.townTab) + '</span></div>'
      : '<div class="bphours" data-testid="bp-hours">' + (vac ? STR().vacant + '・' : '') + (hr ? tx(STR().open, { t: clock(hr[1]) }) : STR().allDay) + '</div>';
    const GD = W('SHL_GUIDE'); // 門路上門的回話在對話面板「說話」組（DEV-UI2-c）；打點的鈕＝打開對話面板、停在打點那幾項
    h += '<div class="bptalk"><button class="btn" data-a="talk" data-v="' + B.npc + '" data-testid="btn-talk">' + STR().talk + '<small>T</small></button>' + (FLAT ? (GD ? GD.bldBtn(S, B) : '') : b2El(S, B).map((el) => { el.removeAttribute('style'); el.className = 'btn gold'; return el.outerHTML; }).join('')) + '</div>';
    h += '<div class="bpsay" data-testid="say">' + esc((S.say && S.say.text) || '……') + '</div>';
    h += '<button class="btn dark bpstreet" data-a="tab" data-v="" data-testid="btn-street">' + (D.PLACES[S.loc] ? STR().street : STR().out) + '<small>' + (s && !single(entries(S, B), s) ? '' : 'Esc') + '</small></button>';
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
    h += '<div class="bpslot" data-slot="place">' + (fp ? cell(esc(tx(STR().place, { call: FV.callOf(S.loc) })) + (debt ? '<i class="bpdot" data-testid="bp-debt"></i>' : ''), FLAT ? '' : 'bp', 'go:place', 'bp-st-place') : cell(STR().noPlace)) + '</div>';
    // 4 動靜（bp=flat 照舊切到事件畫面）
    const L = DY ? DY.bldList(S.townTab) : [];
    h += '<div class="bpslot" data-slot="dyn">' + (L.length ? cell('⚑ ' + tx(STR().dyn, { n: L.length }) + (L.some((a) => a.off) ? '<small>・' + tx(STR().dynCan, { n: L.filter((a) => !a.off).length }) + '</small>' : ''), FLAT ? 'dyn' : 'bp', FLAT ? 'bld' : 'go:dyn', 'dyn-bld', L.some((a) => !a.off) ? ' hot' : '') : cell('⚑ ' + tx(STR().dyn, { n: 0 }))) + '</div>';
    // 5 官府（通緝時字變紅）
    const wanted = Object.keys(S.wanted || {}).some((j) => S.wanted[j] && S.wanted[j].w > 0);
    h += '<div class="bpslot" data-slot="law">' + (LW && LW.bldBtn(S, B) ? cell('⚖ ' + (wanted ? STR().lawWanted : STR().law), 'overlay', 'law', 'btn-law', wanted ? ' red' : '') : cell('⚖ ' + STR().law)) + '</div>';
    return h + '</div>';
  }

  // ---------- 首頁：入口卡 248×112，一列三張 ----------
  function home(S, B, list) {
    let h = '';
    list.forEach((e, i) => {
      const off = cardOff(S, e), N = P().ENTRY[e.k] || {};
      const d0 = e.E.desc ? e.E.desc(S, B, e.els) : e.els && e.k !== 'diag' ? (N.desc ? N.desc + '：' : '') + e.els.map(label).join('・') : N.desc || '';
      const desc = d0.length > 30 ? d0.slice(0, 29) + '…' : d0; // 卡上兩行放得下 30 字（不靠 CSS 裁字，版面稽核才不會算它被裁）
      const note = off && e.E.shut && isShut(S) ? G.closedTag(S.townTab) : e.E.note ? e.E.note(S, B, e.els) : e.els && e.els.length > 1 ? e.els.length + ' 項' : '';
      const a = e.E.act ? (e.k === 'bench' ? 'openFurnace' : 'bp') : 'bp', v = e.E.act ? '' : 'go:' + e.id;
      h += '<button class="bpcard' + (off ? ' dis' : '') + '"' + (off ? ' disabled' : '') + ' data-a="' + a + '" data-v="' + v + '" data-bpk="' + e.id + '" data-testid="' + (e.E.tid || 'bp-card-' + e.k) + '" style="left:' + (i % 3) * 264 + 'px;top:' + Math.floor(i / 3) * 124 + 'px">'
        + '<span class="bpkey">' + (i + 1) + '</span><span class="bpg">' + esc(glyphOf(e.id)) + '</span><b>' + esc(nameOf(e.id)) + '</b><span class="bpd">' + esc(desc) + '</span><span class="bpn">' + esc(note) + '</span></button>'
        + (e.E.extra ? e.E.extra(S, (i % 3) * 264, Math.floor(i / 3) * 124, off) : ''); // 卡上的捷徑（4.2）：跟卡並排，不包在卡裡
    });
    if (!list.length) h += '<p class="bpnone">' + STR().none + '</p>';
    return h + '<div class="bpkeys">' + tx(STR().keys, { n: Math.max(1, list.length) }) + '</div>';
  }
  // ---------- 子頁 ----------
  function page(S, B, s, list) {
    const one = single(list, s), k = s.split(':')[0], E = ENTRY[k], e = list.find((x) => x.id === s);
    let h = '<div class="bpbar">' + (one ? '' : '<button class="btn bpback" data-a="bp" data-v="home" data-testid="bp-home" data-bpf="1">' + STR().back + '<small>Esc</small></button>') + '<b>' + esc(glyphOf(s)) + ' ' + esc(nameOf(s)) + '</b></div>';
    h += '<div class="bppage' + (E.h ? ' abs' : '') + '" data-testid="bp-sub-' + k + '">';
    if (k === 'dyn') h += dynPage(S);
    else if (E.html) h += E.html(S, B);
    else {
      if (k === 'place') { const FV = W('SHL_FAVOR'); if (FV && D.FAVOR.PLACES[S.loc]) h += '<p class="bpline">' + esc(FV.noteText(S.loc)) + '</p>'; }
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
  // ---------- bp=flat：入口全部攤開（跟舊面板一樣的位置：貨架 0、快煉列 280，其餘的鈕排在下面） ----------
  function flat(S, B, list) {
    let h = '', y = 0, btn = [];
    list.forEach((e) => {
      if (e.E.h) { h += '<div style="position:absolute;left:0;top:' + y + 'px;width:784px;height:' + e.E.h + 'px">' + e.E.html(S, B) + '</div>'; y += e.E.h; }
      else if (e.els) btn = btn.concat(e.els);
    });
    btn = btn.concat(relEls(S, B), ENTRY.place.btns(S, B));
    return h + '<div class="bpflat" style="top:' + y + 'px">' + btn.map((el) => { el.removeAttribute('style'); return el.outerHTML; }).join('') + '</div>';
  }

  function html(S, B, u) {
    U = u;
    const list = entries(S, B), s = FLAT ? null : cur(S, list), shut = isShut(S);
    let h = head(S, B, s) + stat(S, B);
    h += '<div class="tpanel bpbody' + (shut ? ' shut' : '') + (FLAT ? ' flat' : '') + '" data-testid="bp-body" data-sub="' + (s || 'home') + '">';
    const bench = S.overlay === 'furnace' && window.SHL_BENCH && window.SHL_BENCH.on(S); // UI2-b：工作台蓋在主體上，底下不再畫一份首頁
    h += FLAT ? flat(S, B, list) : bench ? '' : s ? page(S, B, s, list) : home(S, B, list);
    h += '</div><div class="logbox" style="top:642px;height:60px" data-testid="log">' + U.logLines(S, 3) + '</div>';
    return h;
  }

  // ---------- 切子頁、返回、鍵盤 ----------
  function focus(sel) { const el = document.querySelector(sel); if (el) el.focus({ preventScroll: true }); }
  function go(s) {
    const S = G.state; if (!S || !S.townTab || !on(G.bld())) return;
    const k = s && String(s).split(':')[0], E = k && ENTRY[k];
    if (E && E.act) return E.act(String(s).split(':')[1]);
    const from = mem.bid === S.townTab ? mem.sub : null;
    mem = { bid: S.townTab, day: today(S), sub: s && s !== 'home' ? s : null }; msg = null;
    G._k.emit();
    focus(mem.sub ? '.bpbody [data-bpf], .bppage button:not([disabled])' : from ? '.bpcard[data-bpk="' + from + '"]' : '.bpcard:not([disabled])');
  }
  function sub() { const S = G.state; if (!S || S.scene !== 'town' || !S.townTab || !on(G.bld())) return null; return FLAT ? 'flat' : cur(S, entries(S, G.bld())) || 'home'; }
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
    if (S.scene !== 'town' || !S.townTab || S.overlay || S.combat || FLAT || !on(G.bld())) return false;
    if (ev.ctrlKey || ev.altKey || ev.metaKey) return false;
    if (ev.target && ev.target.closest && ev.target.closest('input,textarea,select')) return false;
    const B = G.bld(), list = entries(S, B), s = cur(S, list);
    if (ev.key === 'Escape') { ev.preventDefault(); if (s && !single(list, s)) go(null); else G.setTab(null); return true; }
    if (ev.key === 't' || ev.key === 'T') { if (W('SHL_TALK')) W('SHL_TALK').open(); G.talk(B.npc); return true; }
    if (!s && /^[1-6]$/.test(ev.key)) { const e = list[+ev.key - 1]; if (e && !cardOff(S, e)) go(e.id); return true; }
    return false;
  }
  return { on, html, go, sub, act, key, entries: (S, B) => entries(S || G.state, B || G.bld()).map((e) => e.id), ENTRY, MODE };
})();
