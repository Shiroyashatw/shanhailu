/* 《山海錄》灰盒 v0.3 — 三欄介面渲染（左 240／中 796／右 220，依視窗等比縮放） */
'use strict';

(function () {
  const D = window.SHL_DATA;
  const G = window.SHL;
  const IC = window.SHL_ICONS || { has: () => false };
  const LAWX = window.SHL_LAW || null; // DEV-LAW 的畫面（js/law.js）
  const RTX = window.SHL_ROUTE || null; // DEV-ROUTE 身分與行會的畫面（js/route.js）
  const DYNX = window.SHL_DYNUI || null; // DEV-DYN 動態地點與事件的畫面（js/ui_dyn.js）
  const SKX = window.SHL_SICK || null, PDX = window.SHL_PEDDLER || null; // DEV-SICK 生病、生吃（js/sick.js）與流浪商人（js/peddler.js）
  const NPX = window.SHL_NPC || null; // DEV-NPC 職位與人事（js/npc.js）：名牌「職位名　全名」、臉、出缺、世間誌
  const SC = window.SHL_SCENES || { has: () => false, buildings: {} };
  const HDX = window.SHL_HAND || null; // DEV-HAND 對人下手（js/hand.js）：街上的下手鈕、扛著的人、牙行收散人
  const RLX = window.SHL_RENLU || null; // DEV-RENLU-W 世界人路與攔阻線（js/renlu.js）：人路面板
  const BKX = window.SHL_BLACK || null; // DEV-BLACK 黑市與壞事（js/black.js）：後巷、偷竊、埋伏、鬼市的按鈕與面板
  const FMX = window.SHL_FAME || null; // DEV-FAME-a 名聲（js/fame.js）：頭像底下的名牌、記事「地方」頁最上面一段、墓誌銘一行
  const FVX = window.SHL_FAVOR || null; // DEV-FAVOR 地方好感（js/favor.js）：記事「地方」頁、進鎮那一句、委託卡的賞金倍率
  const GVX = window.SHL_GRAVE || null; // DEV-GRAVE 盜墓（js/grave.js）：墳場、渡口、古塚的按鈕
  const CHX = window.SHL_CHILD || null; // DEV-CHILD 鎮上的孩童（js/child.js）：街上可點的孩子、孩子的對話框、外掛按鈕過 canTarget
  const DUNX = window.SHL_DUNUI || null; // DEV-DUN-a 新制地城的畫面（js/ui_dun.js）
  const MGX = window.SHL_MAGIC || null; // DEV-MAGIC-a 氣與祝（js/magic.js）：右欄氣條、熟練度「術」頁、術的行動、學術的按鈕；沒學過術時一律不出現
  const CSX = window.SHL_CASINO_UI || null; // DEV-CASINO 鬼市骰坊（js/ui_casino.js）：骰坊面板、牌桌浮層、牌桌按鍵
  const GDX = window.SHL_GUIDE || null; // DEV-GUIDE-a 引導與門路（js/guide.js）：記事「門路」頁與小點、建築裡上門的兩顆鈕、選單的引導三檔
  const GNX = window.SHL_GUIDE_NOW || null; // DEV-GUIDE-b 開局與里程碑（js/guide_now.js）：醒來面板、右欄「眼下」、墓誌銘「一生走過的路」
  const FEELX = window.SHL_FEEL || null; // DEV-FEEL 回饋與警示（js/feel.js）：右欄條與牌的警示級、委託達成標記、墓誌銘的死因說明、危險行動的確認框
  const STX = window.SHL_SITES || null; // DEV-NODE 地點模板（js/sites.js）：野外畫面的建築列與「看」的按鈕
  const BPX = window.SHL_BP || null; // DEV-UI2-a 建築面板的新版面（js/ui_bp.js）：D.BP 有登記的類型改畫三段式；?bp=0 退回舊面板
  // DEV-NODE：沒有手畫 wild_<id> 的新地點用組出來的 site_<id>
  const wildBg = (id) => (SC.has('wild_' + id) ? 'wild_' + id : SC.has('site_' + id) ? 'site_' + id : null);
  const Q = new URLSearchParams(location.search);
  // 戰鬥演出：?fx=0 關閉（自動化測試用）
  const FXON = Q.get('fx') !== '0';
  // 街上走動的匿名路人與巡邏：?walk=0 關閉（只留有職位者＝DEV-03 之前的現況；AC-J6 影格比較的基準用）
  const WALKON = Q.get('walk') !== '0';
  const $A = document.getElementById('app');
  const $L = document.getElementById('col-left');
  const $C = document.getElementById('col-center');
  const $R = document.getElementById('col-right');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // 人形 10 部位＋背包槽＋馬車槽（D2 式緊湊排法）
  const DOLL = {
    head: [100, 6, 40, 40], amulet: [150, 12, 28, 28],
    main: [14, 30, 44, 88], chest: [96, 52, 48, 64], off: [182, 30, 44, 88],
    gloves: [14, 126, 44, 40], ring1: [64, 128, 26, 26], belt: [96, 122, 48, 22], ring2: [150, 128, 26, 26], boots: [182, 126, 44, 40],
    bag: [82, 158, 36, 36], cart: [124, 158, 36, 36],
  };
  const SMALL = { amulet: 1, ring1: 1, ring2: 1, belt: 1 };
  const RAR_CLS = { white: '', blue: 'r-blue', rare: 'r-rare', legend: 'r-legend' };

  function pos(x, y, w, h) { return 'left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px;'; }
  // 像素 ICON；沒有圖就退回文字代號
  // SPEC-TIME 7.1b／AC 21：四檔險級（D.TIME.RISK_TIERS，即 riskTier() 的值域）共用一張色表 rk0–rk3（css），
  // 路程 travelPreview 與荒野、地城標頭都走這裡；hot 只在「高」「極高」。
  function riskCls(tier) { return ' rk' + D.TIME.RISK_TIERS.indexOf(tier) + (tier === '高' || tier === '極高' ? ' hot' : ''); }
  function ico(id, glyph, size) {
    if (id && IC.has(id)) return '<i class="px ic-' + id + '"' + (size ? ' style="width:' + size + 'px;height:' + size + 'px"' : '') + '></i>';
    return '<span class="gl">' + (glyph || '') + '</span>';
  }
  function itIco(it, size) { return (it.k === 'eq' && it.eq.unid ? ico(G.itemIcon(it), G.itemGlyph(it), size) + '<span class="unid">?</span>' : ico(G.itemIcon(it), G.itemGlyph(it), size)) + (G.markOf && G.markOf(it) ? '<span class="tl mk" data-testid="mk" style="top:auto;bottom:1px;color:#e0584a">贓</span>' : ''); } // DEV-BLACK：贓物角標
  function rcls(it) { const c = RAR_CLS[G.gradeOf(it)]; return c ? ' ' + c : ''; } // DEV-CRAFT：材料與成品也有品級框
  function scn(id) { return SC.has(id) ? ' sc-' + id : ''; }
  // 題材文字表代入：{名稱} → vars[名稱]（DEV-05；句子都在 D.TEXT，不在這裡寫死）
  const TX = D.TEXT;
  function tx(str, vars) { return String(str).replace(/\{(\w+)\}/g, (m, k) => (vars && vars[k] !== undefined ? vars[k] : m)); }
  // 整數帶符號：正數半形 +、負數 U+2212、0 不帶號（city-status-copy CSV city.treasury.net 備註）
  // 腳程「檔名 ×M」（SPEC-TIME 7.2：M 取兩位後判檔，與算時間同一個值）
  function paceTxt(m) { m = m === undefined ? G.paceMult() : m; return tx(TX.map.speedVal, { pace: G.paceName(m), mult: m.toFixed(2) }); }
  // 客棧／通鋪「睡到 {wake}」：時間由 G.wakeLabel()（＝實際起床的 wakeTime）給，hover 定稿句
  function sleepTxt() { return '<span title="' + TX.inn.sleepHint + '" data-testid="sleep-to">' + G.wakeLabel() + '</span>'; }
  function sgn(n) { return n > 0 ? '+' + n : n < 0 ? '\u2212' + -n : '0'; }

  // ======================= 左欄 =======================
  function renderLeft(S) {
    const fight = !!S.combat;
    let h = '<div class="doll">';
    Object.keys(DOLL).forEach((slot) => {
      const [x, y, w, hh] = DOLL[slot];
      const sz = SMALL[slot] ? Math.min(w, hh) - 4 : slot === 'bag' ? 28 : 32;
      if (slot === 'cart') {
        h += '<div class="cell locked slot-cart" data-tip="cart" style="' + pos(x, y, w, hh) + '">' + ico('cart', '車', 28) + '</div>';
        return;
      }
      const eq = S.equip[slot];
      // 戰鬥中：主手＝出手，副手盾＝防禦（武器和攻擊放在一起）
      const act = fight && slot === 'main' ? 'attack' : fight && slot === 'off' && eq && G.eqBase(eq).shield ? 'defend' : null;
      if (eq) {
        const B = G.eqBase(eq);
        h += '<div class="cell click ' + RAR_CLS[eq.rarity] + (act ? ' hand' : '') + '" data-a="' + (act ? 'cact' : 'unequip') + '" data-v="' + (act || slot) + '" data-tip="slot:' + slot + '" data-drop="slot:' + slot + '"' + (slot !== 'bag' && !fight ? ' data-drag="slot:' + slot + '"' : '') + ' data-testid="slot-' + slot + '" style="' + pos(x, y, w, hh) + '">' + ico(B.ic, B.g, sz) + (slot === 'bag' ? '<span class="n">' + B.bag + '</span>' : '') + (act ? '<span class="hb">' + (act === 'attack' ? '攻' : '防') + '</span>' : '') + '</div>';
      } else if (act) {
        h += '<div class="cell click hand" data-a="cact" data-v="attack" data-tip="slot:' + slot + '" data-testid="slot-' + slot + '" style="' + pos(x, y, w, hh) + '">' + ico('a_attack', '拳', 32) + '<span class="hb">攻</span></div>';
      } else {
        h += '<div class="cell empty" data-tip="slot:' + slot + '" data-drop="slot:' + slot + '" data-testid="slot-' + slot + '" style="' + pos(x, y, w, hh) + (SMALL[slot] ? 'font-size:12px;' : '') + '">' + D.SLOT_GLYPH[slot] + '</div>';
      }
    });
    h += '</div>';
    if (LAWX && S.karma) h += LAWX.stripHtml(S); // SPEC-02：善惡段與通緝檔（點開看「善惡與通緝」）
    const cap = G.bagCap(); const used = S.pack.filter(Boolean).length;
    h += '<div class="lhead" style="top:200px"><span class="lbl"><b>行囊 ' + used + '/' + cap + '</b></span><span class="sub">可拖拉</span></div>';
    const retreat = S.combat && S.combat.retreatOpen;
    h += '<div class="packgrid" data-testid="pack">';
    for (let i = 0; i < 24; i++) {
      const x = (i % 5) * 44, y = Math.floor(i / 5) * 44;
      if (i >= cap) { h += '<div class="cell locked" style="' + pos(x, y, 40, 40) + '"></div>'; continue; }
      const it = S.pack[i];
      if (!it) { h += '<div class="cell empty" data-drop="pack:' + i + '" style="' + pos(x, y, 40, 40) + '"></div>'; continue; }
      const sel = (S.trade && S.trade.mode === 'sell' && S.trade.slot === i) ? ' sel' : '';
      const drop = retreat && S.retreatSel.includes(i) ? ' drop' : '';
      const act = retreat ? 'toggleDrop' : 'pack';
      h += '<div class="cell click' + rcls(it) + sel + drop + '" data-a="' + act + '" data-v="' + i + '" data-tip="pack:' + i + '" data-drag="pack:' + i + '" data-drop="pack:' + i + '" data-testid="pack-' + i + '" style="' + pos(x, y, 40, 40) + '">' + itIco(it) + (it.k !== 'eq' && it.n > 1 ? '<span class="n">' + it.n + '</span>' : '') + '</div>';
    }
    h += '</div>';
    const gr = S.ground.node === S.loc ? S.ground.items : [];
    h += '<div class="lhead" style="top:438px"><span class="lbl"><b>地面</b></span><span class="sub">拖到這裡丟下</span></div>';
    h += '<div class="groundgrid" data-drop="ground" data-testid="ground">';
    for (let i = 0; i < 10; i++) {
      const x = (i % 5) * 44, y = Math.floor(i / 5) * 44;
      const it = gr[i];
      if (!it) { h += '<div class="cell empty" style="' + pos(x, y, 40, 40) + '"></div>'; continue; }
      h += '<div class="cell click' + rcls(it) + '" data-a="pickup" data-v="' + i + '" data-tip="ground:' + i + '" data-drag="ground:' + i + '" data-testid="ground-' + i + '" style="' + pos(x, y, 40, 40) + '">' + itIco(it) + (it.k !== 'eq' && it.n > 1 ? '<span class="n">' + it.n + '</span>' : '') + '</div>';
    }
    h += '</div>';
    // 勢力聲望（原小地圖的位置）：勢力會越來越多，所以做成可捲動的精簡清單，聲望高的排前面；點開看全部
    const fs = G.knownFactions().sort((a, b) => G.repOf(b) - G.repOf(a));
    h += '<div class="lhead" style="top:546px" data-a="overlay" data-v="faction"><span class="lbl"><b>勢力 ' + fs.length + '</b></span><span class="sub lnk">點開看全部</span></div><div class="reps" data-testid="reps">';
    fs.forEach((f) => {
      const F = D.FACTIONS[f]; const v = G.repOf(f); const nx = F.perks.find((p) => v < p[0]);
      const base = nx ? (F.perks[F.perks.indexOf(nx) - 1] || [0])[0] : 0;
      h += '<div class="rep" data-a="overlay" data-v="faction" data-testid="rep-' + f + '" title="' + F.name + '：' + (F.perks.length ? F.perks.map((p) => p[0] + ' ' + p[1]).join('；') : '尚無往來') + '">' + ico(F.ic, F.g, 16) + '<span class="rn">' + F.name + '</span><div class="pb"><i style="width:' + (F.perks.length ? (nx ? Math.min(100, ((v - base) / (nx[0] - base)) * 100) : 100) : 0).toFixed(0) + '%"></i></div><b>' + Math.floor(v) + '</b></div>';
    });
    h += '</div>';
    // 負重底條
    const w = G.totalWt(), cc = G.carryCap();
    const pct = Math.min(1, w / cc);
    h += '<div class="loadbar" data-testid="loadbar">' + ico('ui_load', '負', 16) + '<div class="thinbar' + (pct > 0.75 ? ' warn' : pct > 0.4 ? ' mid' : '') + '" style="width:56px"><i style="width:' + (pct * 100).toFixed(1) + '%"></i><b style="left:40%"></b><b style="left:75%"></b></div><span>' + Math.round(w) + '/' + cc + '</span><span class="spd" data-tip="spd" data-testid="speed">' + TX.map.speed + ' ' + paceTxt() + '</span></div>';
    h += '<div id="tip" style="display:none"></div>';
    $L.innerHTML = h;
  }

  // DEV-CRAFT2：自己打的兵甲（礦性、比照基底多了什麼、異效、煞）
  function forgeLines(eq) {
    const out = [], F = eq.forged; if (!F && !eq.odd) return out;
    const T = G.Craft.K((F && F.sk) || 'duan'), B0 = D.BASES[eq.base], B = G.eqBase(eq), d = [], PW = (T.S && T.S.patWord) || '圖樣'; // DEV-HUNT：皮件（F.sk＝'pi'）
    if (F) {
      const ps = Object.keys(F.pts || {}).map((k) => T.props[k].name + ' ' + F.pts[k]).join('・');
      out.push({ t: '自己' + T.verb + '的' + (F.rid ? '（' + T.recipes.find((r) => r.id === F.rid).name + PW + '）' : '（自由打）') + (ps ? '・超出基準的' + T.propWord + ' ' + ps : ''), c: 'jade' });
    }
    if (B.dmg && B0.dmg && (B.dmg[0] !== B0.dmg[0] || B.dmg[1] !== B0.dmg[1])) d.push('傷害 ' + B0.dmg[0] + '–' + B0.dmg[1] + '→' + B.dmg[0] + '–' + B.dmg[1]);
    if (B.armor !== B0.armor && B0.armor) d.push('護甲 ' + B0.armor + '→' + B.armor);
    if (B.wt !== B0.wt) d.push('重 ' + B0.wt + '→' + B.wt);
    if ((B.warm || 0) !== (B0.warm || 0)) d.push('禦寒 ' + (B0.warm || 0) + '→' + B.warm); // DEV-HUNT：皮件的暖
    if (d.length) out.push({ t: '比店裡的' + B0.name + '：' + d.join('、'), c: 'sub' });
    if (eq.odd) out.push({ t: '◆ 異效・' + T.odd[eq.odd.id].name + '：' + T.odd[eq.odd.id].t.replace('{v}', eq.odd.v), c: 'gold' });
    if (eq.sha) out.push({ t: '帶煞：穿著時每日侵蝕 +' + eq.sha, c: 'red' });
    return out;
  }
  // DEV-CRAFT2：鐵鋪的鍛爐列（打開打造面板；兵譜在記事）
  function forgeStrip(S) {
    const CRA = G.Craft; if (!CRA.stationsHere('duan').length) return '';
    const st = CRA.station('duan'), T = CRA.K('duan'), X = CRA.dex('duan');
    let h = '<div class="furn" style="left:0;top:280px" data-testid="forge-strip">';
    h += '<div class="ttl" style="left:8px;top:3px">鍛爐（' + D.RARITY[st.grade].name + '・' + st.slots + ' 格）・爐火費 ' + st.fee + ' 兩　打造 ' + G.profLv('duan') + (st.ok ? '' : '<span class="red">（' + esc(st.why) + '）</span>') + '</div>';
    h += '<div class="fline sub" style="top:26px;width:760px">照圖樣打（凡樣、良樣），或不選圖樣自由打。礦性決定比店裡的好在哪；自己打的不用鑑定。</div>';
    h += '<div class="fline sub" style="top:46px;width:760px">' + esc(X.name + '：會的圖樣 ' + X.recKnown + '/' + X.recAll + '・認出的礦性 ' + X.found + '/' + X.all + '・百鍛先對所有人開放（之後歸洪爐會爐匠）') + '</div>';
    h += '<button class="btn gold' + (st.ok ? '' : ' dis') + '" ' + (st.ok ? '' : 'disabled') + ' data-a="openCraft" data-v="duan" data-testid="btn-open-forge" style="' + pos(8, 76, 120, 32) + '">打開鍛爐</button>';
    if (RTX && RTX.forge) h += RTX.forge.stripHtml(); // DEV-FORGE：落款開關
    return h + '</div>';
  }
  // DEV-HUNT：皮匠鋪的皮架列（打開皮件面板；硝皮在皮匠行的專屬動作，這裡也放一個鈕）
  function leatherStrip(S) {
    const CRA = G.Craft; if (!CRA.stationsHere('pi').length) return '';
    const st = CRA.station('pi'), X = CRA.dex('pi');
    let h = '<div class="furn" style="left:0;top:280px" data-testid="leather-strip">';
    h += '<div class="ttl" style="left:8px;top:3px">皮架（' + D.RARITY[st.grade].name + '・' + st.slots + ' 格）・每次 ' + st.fee + ' 兩　製皮 ' + G.profLv('zhipi') + (st.ok ? '' : '<span class="red">（' + esc(st.why) + '）</span>') + '</div>';
    h += '<div class="fline sub" style="top:26px;width:760px">照版型做（皮料＝熟皮、燻皮、完整獸皮、異獸皮）。熟鞣隔日才能取，生鞣當場拿但不出良品。</div>';
    h += '<div class="fline sub" style="top:46px;width:760px">' + esc(X.name + '：會的版型 ' + X.recKnown + '/' + X.recAll + '・認出的皮性 ' + X.found + '/' + X.all) + '</div>';
    h += '<button class="btn gold' + (st.ok ? '' : ' dis') + '" ' + (st.ok ? '' : 'disabled') + ' data-a="openCraft" data-v="pi" data-testid="btn-open-leather" style="' + pos(8, 76, 120, 32) + '">打開皮架</button>';
    if (RTX && RTX.leather) h += RTX.leather.stripHtml(); // 硝皮
    return h + '</div>';
  }
  // ---------- 提示卡內容 ----------
  function eqKindLine(B) {
    let t = (B.slot === 'ring' ? '戒指' : D.SLOT_NAMES[B.slot]);
    if (B.wtype) t += '・' + D.WTYPE_NAMES[B.wtype];
    if (B.ac) t += '・' + (B.ac === 'light' ? '輕甲' : '重甲');
    if (B.shield) t += '・盾';
    return t + '・重 ' + B.wt + (B.twoHanded ? '・雙手' : '');
  }
  function reqLine(eq) {
    const rq = G.eqBase(eq).req; if (!rq) return '';
    const miss = G.reqUnmet(eq);
    return '<div class="tip-req' + (miss ? ' red' : '') + '">需要 ' + Object.keys(rq).map((k) => D.ATTRS.find((a) => a.id === k).name + ' ' + rq[k]).join('、') + (miss ? '（不足）' : '') + '</div>';
  }
  function eqTipHtml(eq, cmpEq, priceLine) {
    const B = G.eqBase(eq);
    let h = '<div class="tip-h"><span class="tip-name">' + esc(eq.unid ? '未鑑定的' + B.name : eq.name) + '</span><span class="tag">' + D.RARITY[eq.rarity].name + '</span></div>';
    h += '<div class="sub">' + eqKindLine(B) + '</div>';
    if (B.dmg) h += '<div class="tip-base">傷害 ' + B.dmg[0] + '–' + B.dmg[1] + '</div>';
    else if (B.armor) h += '<div class="tip-base">護甲 ' + B.armor + '</div>';
    else if (B.bag) h += '<div class="tip-base">背包 ' + B.bag + ' 格</div>';
    else if (B.cap) h += '<div class="tip-base">負重上限 +' + B.cap + '</div>';
    h += reqLine(eq);
    (FMX ? FMX.tipLines(eq) : []).concat(forgeLines(eq)).forEach((l) => (h += '<div class="tip-aff' + (l.c ? ' ' + l.c : '') + '" style="white-space:normal">' + esc(l.t) + '</div>'));
    if (eq.unid) h += '<div class="tip-aff unk">？？？　詞綴未明</div><div class="sub">鑑物夠高可點擊鑑定，或到市集付 ' + G.identifyFee(eq) + ' 兩</div>';
    else {
      if (!eq.affixes.length && !eq.unique) h += '<div class="sub">（無詞綴）</div>';
      eq.affixes.forEach((a) => (h += '<div class="tip-aff">' + D.AFFIXES[a.id].t.replace('{v}', a.v) + '</div>'));
      if (eq.unique) h += '<div class="tip-uni">◆ ' + D.UNIQUES[eq.unique] + '</div>';
    }
    h += '<div class="tip-foot"><span>' + priceLine + (FMX && priceLine ? FMX.worthNote(eq) : '') + '</span><span>' + (cmpEq === undefined ? '點＝卸下' : eq.unid ? '點＝鑑定' : '點＝裝備') + '</span></div>';
    if (cmpEq) {
      const Bc = G.eqBase(cmpEq);
      if (B.dmg && Bc.dmg) h += '<div class="tip-cmp">對比現穿：傷害上限 ' + sign(B.dmg[1] - Bc.dmg[1]) + '</div>';
      else if (B.armor !== undefined && Bc.armor !== undefined) h += '<div class="tip-cmp">對比現穿：護甲 ' + sign((B.armor || 0) - (Bc.armor || 0)) + '</div>';
      else if (B.bag && Bc.bag) h += '<div class="tip-cmp">對比現用：' + sign(B.bag - Bc.bag) + ' 格</div>';
      else h += '<div class="tip-cmp">對比現穿：' + esc(cmpEq.name) + '</div>';
    } else if (cmpEq === null) h += '<div class="tip-cmp">此部位目前空著</div>';
    return h;
  }
  function sign(v) { return (v >= 0 ? '+' : '−') + Math.abs(v); }
  const TYPE_NAMES = { mat: '素材', use: '消耗', goods: '貨物', scroll: '殘卷', quest: '委託', tool: '器具' };
  function itemTipHtml(it, priceLine, hint) {
    const I = D.ITEMS[it.k], q = G.gradeOf(it);
    const nm = it.m ? it.m.name : I.name;
    let h = '<div class="tip-h"><span class="tip-name">' + esc(nm) + '</span><span class="tag">' + (q !== 'white' ? D.RARITY[q].name + '・' : '') + (it.m ? (it.m.named ? '圖譜' : '無名') : TYPE_NAMES[I.type]) + '</span></div>';
    h += '<div class="sub">數量 ' + it.n + '・重 ' + I.wt * it.n + '</div>';
    craftLines(it).forEach((l) => (h += '<div class="tip-aff' + (l.c ? ' ' + l.c : '') + '" style="white-space:normal">' + esc(l.t) + '</div>'));
    if (!it.m) h += '<div class="tip-aff" style="white-space:normal">' + I.desc + '</div>';
    h += '<div class="tip-foot"><span>' + priceLine + '</span><span>' + hint + '</span></div>';
    return h;
  }
  // DEV-CRAFT：成品（形態、效果、詞綴、會不會壞）與材料（已知的性）的說明列
  function craftLines(it) {
    const out = [], CRA = G.Craft;
    if (it.m) {
      const T = CRA.K(it.m.sk);
      out.push({ t: CRA.modeText(it.m.sk, it.m) + (it.m.tier ? '・' + (T.props[it.m.main] ? T.props[it.m.main].name + '為主（' + it.m.tier + '）' : '雜') : '') });
      const fx = CRA.fxLines(it.m.sk, it.m);
      if (fx.length) out.push({ t: fx.join('、') });
      (it.m.aff || []).forEach((a) => out.push({ t: T.affixes[a].name + '：' + T.affixes[a].desc, c: 'jade' }));
      if (it.m.uq) out.push({ t: '傳奇・' + T.unique[it.m.uq].name + '：' + T.unique[it.m.uq].desc, c: 'gold' });
      if (it.m.side) out.push({ t: '副作用：服用侵蝕 +' + it.m.side, c: 'red' });
      if (!it.m.named) out.push({ t: (T.S.freeTag || '無名藥') + '：照算出來的效果，只值七成', c: 'sub' });
      if (it.m.spike) out.push({ t: '可以下在別人的酒食裡（暗路之後開放）', c: 'sub' });
    } else CRA.skills().filter((sk) => CRA.isMat(sk, it.k)).forEach((sk) => { // DEV-CRAFT2：一樣東西可能同時是藥材、食材、礦料（各看各的性）
      const T = CRA.K(sk), kn = CRA.knownProps(sk, it.k), q = G.gradeOf(it), unk = CRA.unknownCount(sk, it.k);
      const ps = CRA.matProps(sk, it.k, q).filter((x, i) => kn.includes(x[0]) || i >= (T.mats[it.k] || []).length).map(([p, v]) => T.props[p].name + ' ' + Math.round(v * CRA.GM(q) * 10) / 10);
      out.push({ t: T.propWord + '：' + ps.join('・') + (unk ? (G.profLv('jian') >= T.N.jianCount ? '・還有 ' + unk + ' 種沒認出' : '・？') : ''), c: 'jade' });
    });
    if (it.x && D.ITEMS[it.k].melt) out.push({ t: '過了季就化：第 ' + it.x + ' 日之後', c: 'red' });
    else if (it.x) out.push({ t: '湯劑放不久：第 ' + it.x + ' 日之後就壞' + (it.x <= G.dayOf(G.state.t) ? '（明天就壞）' : ''), c: 'red' });
    if (it.half) out.push({ t: '靈潤：這一份還能再用一次', c: 'jade' });
    return out;
  }
  function priceLineFor(it) {
    const S = G.state; const town = S.scene === 'town';
    const shop = town && G.bld() && G.bld().buys;
    if (it.k !== 'eq' && D.ITEMS[it.k].type === 'quest') return '不可買賣';
    if (shop) { const p = G.sellPrice(it); return p ? '此店收 ' + p + ' 兩' + (it.k === 'eq' ? '' : '／個') : '此店不收'; }
    if (it.k === 'eq' || it.m || it.q) return '估價 ' + G.sellPrice(it) + ' 兩';
    if (town) return '進店才能賣';
    return (D.PRICE_TOWNS || ['huiyao', 'duyin']).map((t) => D.NODES[t].name.slice(0, 2) + ' ' + (D.PRICES[t][it.k] || '—')).join('／'); // DEV-REGION2（F8）
  }
  function cmpFor(eq) {
    const S = G.state; const s = G.eqBase(eq).slot;
    if (s === 'ring') return S.equip.ring1 || S.equip.ring2 || null;
    return S.equip[s] || null;
  }
  function showTip(el) {
    const S = G.state; const tip = document.getElementById('tip');
    if (!tip || dragState) return;
    const key = el.getAttribute('data-tip'); const [kind, v] = key.split(':');
    let html = '', rc = '';
    if (kind === 'spd') { html = '<div class="tip-h"><span class="tip-name">' + TX.map.speed + ' ' + paceTxt() + '</span></div><div class="tip-aff" data-testid="speed-hint" style="white-space:normal">' + TX.map.hint.speed + '</div>'; }
    else if (kind === 'cart') { html = '<div class="tip-h"><span class="tip-name">馬車槽</span><span class="tag">預留</span></div><div class="sub">架構預留・本版不可用</div><div class="tip-aff" style="white-space:normal">完整版可於城鎮雇用或購買馬車，提供大型貨倉、分擔負重，限走官道。</div>'; }
    else if (kind === 'slot') {
      const eq = S.equip[v];
      if (!eq) html = '<div class="tip-h"><span class="tip-name">' + D.SLOT_NAMES[v] + '</span><span class="tag">空</span></div><div class="sub">尚未裝備・可把行囊裡的裝備拖過來</div>';
      else { html = eqTipHtml(eq, undefined, priceLineFor({ k: 'eq', eq })); rc = RAR_CLS[eq.rarity]; if (v === 'bag') html = html.replace('點＝卸下', '城鎮買包替換'); else if (S.combat) html = html.replace('點＝卸下', v === 'main' ? '點＝出手' : v === 'off' && G.eqBase(eq).shield ? '點＝防禦' : '戰鬥中不能換裝'); }
    } else if (kind === 'pack' || kind === 'ground') {
      const it = kind === 'pack' ? S.pack[+v] : S.ground.items[+v];
      if (!it) return;
      if (it.k === 'eq') { html = eqTipHtml(it.eq, cmpFor(it.eq), priceLineFor(it)); rc = RAR_CLS[it.eq.rarity]; if (kind === 'ground') html = html.replace(/點＝(裝備|鑑定)/, '點＝撿起'); }
      else {
        const I = D.ITEMS[it.k];
        let hint = I.type === 'use' ? '點＝使用' : I.type === 'scroll' ? '點＝研讀' : (SKX && SKX.tipHint(it)) || ''; // DEV-SICK：生吃、讀抄本
        if (kind === 'ground') hint = '點＝撿起';
        if (kind === 'pack' && S.scene === 'town' && G.bld() && G.bld().buys) hint = '點＝選取・右鍵＝賣';
        if (kind === 'pack' && S.combat) hint = I.type === 'use' ? '點＝使用（花一次出手）' : '';
        html = itemTipHtml(it, priceLineFor(it), hint); rc = RAR_CLS[G.gradeOf(it)];
      }
    }
    tip.className = rc; tip.innerHTML = html; tip.style.display = 'block';
    // 錨定在被滑過的槽位正下方；太靠底改往上翻；永遠不出左欄（以設計座標計算，不受縮放影響）
    const colR = $L.getBoundingClientRect(); const r = el.getBoundingClientRect();
    let top = (r.bottom - colR.top) / scale + 4;
    const th = tip.offsetHeight;
    if (top + th > 704) top = (r.top - colR.top) / scale - th - 4;
    if (top < 2) top = 2;
    tip.style.top = top + 'px';
  }
  function hideTip() { const tip = document.getElementById('tip'); if (tip) tip.style.display = 'none'; }

  // ======================= 右欄 =======================
  function cut(t, n) { return t.length > n ? t.slice(0, n) + '…' : t; }
  const profGroups = () => (MGX && MGX.on() ? D.PROF_GROUPS.concat(D.MAGIC.GROUP) : D.PROF_GROUPS); // DEV-MAGIC-a：第五頁「術」學會才出現
  function renderRight(S) {
    const mh = G.maxHp();
    // DEV-ROUTE（SPEC-ROUTE 第 4 節）：「身分」欄顯示正式身分與階名；沒有正式身分時照舊顯示出身（平民）
    const O = S.origin ? (RTX && RTX.mainLabel()) || G.identity() : '';
    const face = 'pl_' + S.origin;
    // 名字：取名頁時即時預覽草稿（UI-01 Q2 甲）；其餘時候為 S.name 全名。第二段為「身分・N 歲」
    const nm = S.scene === 'naming' ? nameDraft.sur + nameDraft.given : G.fullName();
    // 製作人 17:04 (7)：兩行（UI-01 圖 01／02、README §4）：第一行 {姓}{名}、第二行 {身分}・{年齡}歲
    let h = '<div class="portrait">' + (IC.has(face) ? ico(face, '', 56) : (O || '無名')) + '</div><div class="pname" data-testid="pname-block"><span class="pfull" data-testid="pname">' + esc(nm) + '</span><span class="page" data-testid="age">' + (O ? O + '・' : '') + G.ageOf(S.t) + '歲</span></div>';
    const ftag = FMX ? FMX.tag() : ''; // DEV-FAME-a 3.4：聲名小有名氣以上時，頭像底下一塊名牌（身分那行已滿）；滑過看全文
    if (ftag) h += '<div data-testid="fame-tag" title="' + D.FAME_STR.tab + '：' + ftag + '" style="position:absolute;left:9px;top:54px;width:60px;height:14px;line-height:14px;font-size:10px;text-align:center;color:var(--gold);background:rgba(0,0,0,.72);white-space:nowrap;overflow:hidden;cursor:pointer" data-a="journal" data-v="favor"><b style="color:var(--ink);margin-right:2px">' + D.FAME.SHORT[FMX.top().line] + '</b>' + D.FAME.TIERS[FMX.top().tier][1] + '</div>';
    h += '<div class="pill" style="left:76px;top:35px;width:82px" data-testid="loc">' + D.NODES[S.loc].name + '</div>';
    const td = G.tideInfo();
    h += '<div class="pill date' + (td ? ' hot' : '') + '" style="left:162px;top:35px;width:50px" data-testid="date"' + (td ? ' title="獸潮・' + D.NODES[td.town].name + '，剩 ' + td.left + ' 天"' : '') + '>' + (td ? '獸潮' : G.fmtDate(S.t)) + '</div>';
    h += '<div class="silver">' + ico('ui_coin', '銀', 16) + '<span data-testid="silver">' + S.silver + '</span></div>';
    // SPEC-TIME 2.3 fmtStamp／AC 16：時段名為主（粗體）、日數與鐘點為次級；年號與季在上方日期框。全程不用「時辰」
    const TS = D.TIME_STR, wx = G.weatherAt(S.t), stamp = G.fmtStamp(S.t);
    h += '<div class="pill clock' + (TS.weather[wx].length > 1 ? ' w2' : '') + '" style="left:76px;top:57px;width:136px" data-testid="clock" title="' + TS.clockTip.replace('{stamp}', stamp).replace('{weather}', TS.weather[wx]) + '"><span class="ckd">第 ' + G.dayOf(S.t) + ' 日・</span><b class="ckp" data-testid="phase">' + G.fmtPhase(S.t) + '</b><span class="ckm"> ' + G.fmtClock(S.t) + '</span><span class="ckw wx-' + wx + '" data-testid="weather"> ' + TS.weather[wx] + '</span></div>';
    const vit = (ic, gl, v, max, y, crit, tid, cls, marks, tip) => '<div class="vit ' + cls + (crit ? ' crit' : '') + '" style="top:' + y + 'px" data-testid="' + tid + '"' + (tip ? ' title="' + tip + '"' : '') + '>' + ico(ic, gl, 16) + '<div class="bar"><i style="width:' + Math.max(0, Math.min(100, (v / max) * 100)).toFixed(1) + '%"></i>' + (marks || '') + '</div><span class="num">' + Math.max(0, Math.round(v)) + '/' + max + '</span></div>';
    // 寒意條（Q2 甲）：只在寒意 > 0 或秋冬顯示；顯示時四條改 17px 間距，狀態列下移 5px，仍在分隔線之上
    const fl = (k) => (FEELX ? FEELX.cls(S, k) : ''); // DEV-FEEL：留意 fl1／危險 fl2
    const cold = S.cold || 0, showCold = cold > 0 || G.seasonOf(S.t) >= 2, gap = showCold ? 17 : 20;
    const qb = MGX && MGX.qiOn() ? MGX.qiBar() : null; // DEV-MAGIC-a 4.4：沒有氣條的人畫面不變
    h += qb ? vit('ui_hp', '命', S.hp, mh, 78, S.hp / mh <= 0.3, 'hp', 'v-hp qi' + fl('hp'), '<s data-testid="qi-bar" style="width:' + qb.pct.toFixed(1) + '%"></s>', tx(D.MAGIC_STR.qiTip, { hp: Math.max(0, Math.round(S.hp)), mh, qi: qb.n, qm: qb.m })).replace(/<span class="num">[^<]*/, '<span class="num" data-testid="qi">' + Math.max(0, Math.round(S.hp)) + '｜' + qb.n) : vit('ui_hp', '命', S.hp, mh, 78, S.hp / mh <= 0.3, 'hp', 'v-hp' + fl('hp'));
    h += vit('ui_food', '食', S.food, 100, 78 + gap, S.food <= 20, 'food', 'v-food' + fl('food'), '<b style="left:20%"></b>');
    h += vit('ui_fat', '疲', S.fat, 100, 78 + gap * 2, S.fat >= 80, 'fat', 'v-fat' + fl('fat'), '<b style="left:80%"></b>');
    if (showCold) h += vit('ui_cold', '寒', cold, 100, 78 + gap * 3, cold >= 60, 'cold', 'v-cold' + fl('cold'), '<b style="left:30%"></b><b style="left:60%"></b><b style="left:90%"></b>', TS.coldHint + '（' + G.stageOf('cold', cold).name + '）');
    const band = G.loadBand(); const c = S.combat;
    const cst = G.stageOf('cold', cold);
    const sts = [
      ['st_bleed', '血', c && c.bleed > 0, '流血'], ['st_poison', '毒', c && c.poison > 0, '中毒'], ['', '餓', S.food < 20, '飢餓：回復停滯', fl('food')], ['', '倦', S.fat >= 80, '力竭：命中與腳程下降', fl('fat')],
      ['', '重', band.id === 'heavy' || band.id === 'over', '超載'], ['st_corrupt', '蝕', S.corrupt > 0, '侵蝕 ' + S.corrupt + '：生命上限 −' + S.corrupt],
      ['', '寒', cold >= 30, TS.stat.cold + '：' + cst.name, ' wc-' + cst.color + (cst.blink ? ' blink' : '') + fl('cold')],
    ].filter((x) => x[2]);
    // DEV-WX（SPEC-WX 第 4 節「右欄：現在的天況與風，一定看得到」）：天況在時間列、風在狀態列最前面（圖示＋風級＋風向）；
    // 連日天象來襲或過後時再加一張天象牌。狀態多的時候風牌只留圖示，不擠掉護甲與傷害
    const WS = G.wxStatus(), wv = WS.wind, WX = D.WX, WXS = D.WX_STR;
    const wtip = tx(WXS.windTip, { name: WX.WIND.NAMES[wv.level], dir: wv.level ? '・' + tx(WXS.windDir, { dir: WX.WIND.DIR_NAMES[wv.dir] }) : '', cold: WX.WIND.COLD[wv.level], burn: WX.WIND.BURN[wv.level], bow: wv.level ? Math.round(WX.WIND.BOW[wv.level] * 100) + '%' : '±0' });
    const nSick = SKX ? SKX.list().length : 0; // DEV-SICK 右欄病牌：病名＋輕／重；擠的時候只留一個字
    const bkc = MGX ? MGX.bkChip() + MGX.wuChips() : ''; // DEV-MAGIC-b 4.4：反噬值 >0 時多一張「噬 N」牌；DEV-MAGIC-d：禁術的徵兆牌（手、失味）
    const crowd = sts.length + (WS.evName ? 1 : 0) + nSick + (bkc.match(/class="stc/g) || []).length >= 3, sickTight = nSick && (nSick >= 2 || sts.length + (WS.evName ? 1 : 0) + nSick * 2 >= 4);
    const wchip = '<span class="wndc lv' + wv.level + (crowd ? ' tight' : '') + '" data-testid="wind" title="' + wtip + '">' + ico('wd_' + wv.level, '風', 16) + (crowd ? '' : '<b>' + WX.WIND.NAMES[wv.level] + '</b>' + (wv.level ? '<small>' + WX.WIND.DIR_NAMES[wv.dir] + '</small>' : '')) + '</span>';
    const echip = WS.evName ? '<span class="stc wxev ev-' + WS.event.kind + '" data-testid="wx-event" title="' + WS.evName + '">' + ico('wx_' + WS.event.kind, WXS.kinds[WS.event.kind].slice(0, 1), 16) + '</span>' : '';
    h += '<div class="strow" style="top:' + (showCold ? 146 : 141) + 'px;height:' + (showCold ? 20 : 22) + 'px" data-testid="statuses">' + wchip + echip + (nSick ? SKX.chips(sickTight) : '') + bkc + sts.map((x) => '<span class="stc' + (x[4] || '') + '" title="' + x[3] + '"' + (x[1] === '寒' ? ' data-testid="st-cold"' : '') + '>' + ico(x[0], x[1], 16) + '</span>').join('') + '<span class="stt">護甲 ' + G.armor() + '・傷 ' + G.weaponDmg().join('–') + '</span></div>';
    h += '<div class="sep" style="top:168px"></div>';
    // 7 素質
    h += '<div class="attrs" data-testid="attrs">';
    D.ATTRS.forEach((a) => {
      const v = G.attrVal(a.id); const base = S.attr[a.id];
      h += '<div class="attr" data-testid="attr-' + a.id + '" title="' + a.name + ' ' + v + '：' + a.desc + '"><span class="ag">' + a.g + '</span><b class="' + (v > base ? 'up' : '') + '">' + v + '</b><i style="width:' + (G.attrProgress(a.id) * 100).toFixed(0) + '%"></i></div>';
    });
    h += '</div>';
    // 熟練度：四大類分頁
    const tab = S.profTab || 'ye';
    // DEV-ROUTE：行會另列一行（392–408）；有這一行時，九項的武藝分頁行距由 19 縮成 17，讓出位置（沒入會時版面不變）
    const gl = RTX ? RTX.guildLine() : '';
    const pitch = gl && D.PROFS.filter((p) => p.grp === tab).length > 8 ? 17 : 19;
    h += gl;
    h += '<div class="ptabs">' + profGroups().map((g) => '<button class="' + (tab === g.id ? 'on' : '') + '" data-a="profTab" data-v="' + g.id + '" data-testid="ptab-' + g.id + '">' + g.name + '</button>').join('') + '</div>';
    D.PROFS.filter((p) => p.grp === tab).forEach((p, i) => {
      const lv = G.profLv(p.id);
      const next = Object.keys(p.perks).map(Number).sort((a, b) => a - b).find((t) => lv < t);
      const tipTxt = p.name + ' ' + lv + '（' + D.ATTRS.find((a) => a.id === p.attr).name + '）：' + p.how + (next ? '。' + next + '：' + p.perks[next] : '');
      h += '<div class="prof' + (p.locked ? ' lock' : '') + '" style="top:' + (236 + i * pitch) + 'px" data-testid="prof-' + p.id + '" title="' + tipTxt + '"><span class="nm">' + p.name + '</span><span class="lv">' + (p.locked ? '—' : lv) + '</span><div class="pb"><i style="width:' + (p.locked ? 0 : G.profProgress(p.id) * 100).toFixed(0) + '%"></i></div><span class="nx">' + (p.locked ? '預留' : next ? '→' + next : '') + '</span></div>';
    });
    if (MGX && tab === D.MAGIC.GROUP.id) h += MGX.tabHtml(236 + D.PROFS.filter((p) => p.grp === tab).length * pitch + 4); // DEV-MAGIC-a：術面板（會的術、戰外施術、打坐）
    // 委託（兩行大字）
    const day = G.dayOf(S.t);
    const aq = G.activeQuests().slice().sort((a, b) => (FEELX ? FEELX.ready(b) - FEELX.ready(a) : (b.status === 'done') - (a.status === 'done'))); // DEV-GUIDE-b：可交的排前面（眼下佔第三格時也看得到）
    const nowOn = GNX && GNX.shown(); // DEV-GUIDE-b：「眼下」佔委託第三格；收起時委託標題列右邊一顆「眼下 ▸」
    h += '<div class="jhead" style="top:412px" data-a="journal" data-v="quest"><b>委託 ' + aq.length + '</b>' + ((GNX && GNX.foldTag()) || '<span class="sub">點開看全部</span>') + '</div>';
    if (!aq.length) h += '<div class="jent sub" style="top:430px" data-testid="bounty">（無）到委託板接榜</div>';
    aq.slice(0, nowOn ? 2 : 3).forEach((q, i) => {
      const rdy = FEELX && FEELX.ready(q); // DEV-FEEL：條件已達成的委託標出來，寫明回哪裡交
      const due = q.due ? (q.due - day <= 0 ? '今日截止' : '剩 ' + (q.due - day) + ' 天') : '長期';
      h += '<div class="jent' + (q.status === 'done' ? ' done' : '') + (rdy ? ' feel-ready' : '') + '" style="top:' + (430 + i * 34) + 'px" data-a="journal" data-v="quest"' + (i === 0 ? ' data-testid="bounty"' : '') + (rdy ? ' data-feel-ready="1"' : '') + '>' + ico(q.ic, q.g, 24) + '<span class="jt"><b>' + qShort(q) + '</b><span class="js">' + (rdy ? '<span class="feel-go">' + cut('回' + D.NODES[q.town].name + '・' + FEELX.handIn(q) + '交付', 11) + '</span>' : cut(G.questWhere(q), 9) + '・<span class="' + (q.due && q.due - day <= 0 ? 'red' : '') + '">' + due + '</span>') + '</span></span><span class="rw">' + G.questReward(q) + '</span></div>';
    });
    if (nowOn) h += GNX.boxHtml(498);
    // 傳聞（兩行大字）
    h += '<div class="jhead" style="top:538px" data-a="journal" data-v="rumor"><b>傳聞 ' + S.rumors.length + '/' + D.RUMOR.max + '</b><span class="sub">點開看全文</span></div>';
    if (!S.rumors.length) h += '<div class="jent sub" style="top:556px">（無）客棧可打聽</div>';
    S.rumors.forEach((r, i) => {
      const left = D.RUMOR.days - (day - r.day);
      h += '<div class="jent rum" style="top:' + (556 + i * 34) + 'px" data-a="journal" data-v="rumor" data-testid="rumor-' + i + '">' + ico('ui_rumor', '聞', 24) + '<span class="jt"><b>' + D.RUMOR.kinds[r.kind].name + '・' + D.NODES[r.node].name + '</b><span class="js">' + (r.hint ? cut(r.hint, 12) : cut(r.text, 12)) + '</span></span><span class="rw ' + (left <= 1 ? 'red' : '') + '">' + left + '天</span></div>';
    });
    h += '<div class="sysbtns"><button data-a="overlay" data-v="journal" data-testid="sys-journal">記事' + (GDX && GDX.dot() ? '<i class="gd-dot" data-testid="gd-dot"></i>' : '') + '</button><button data-a="overlay" data-v="char" data-testid="sys-char">人物</button><button data-a="overlay" data-v="log" data-testid="sys-log">日誌</button><button data-a="overlay" data-v="help" data-testid="sys-help">說明</button><button data-a="overlay" data-v="menu" data-testid="sys-menu">選單</button></div>';
    $R.innerHTML = h;
  }
  function qShort(q) {
    const t = q.title.replace(/ ×\d+/, '');
    if (q.status === 'done') return t + ' ✓';
    if (q.kind === 'collect') return t + ' ' + Math.min(q.need, G.countItem(q.item)) + '/' + q.need;
    if (q.kind === 'deliver') return t;
    return t + ' ' + q.prog + '/' + q.need;
  }

  // ======================= 中欄 =======================
  function logLines(S, n) {
    return S.log.slice(-n).map((l) => '<div class="' + l.cls + '">' + esc(l.text) + '</div>').join('');
  }
  function renderCenter(S) {
    let h = '';
    const TRX = window.SHL_TRIP; // DEV-ART2-c：趕路小人播放中，中欄先畫輿圖讓小人走完，再換成結算完的畫面
    if (TRX && TRX.hold(S)) h = TRX.html(S, { ico, tx, TX }); else
    switch (S.scene) {
      case 'origin': h = sceneOrigin(S); break;
      case 'naming': h = sceneNaming(S); break;
      case 'map': h = sceneMap(S); break;
      case 'town': h = sceneTown(S); break;
      case 'wild': h = sceneWild(S); break;
      case 'dungeon': h = sceneDungeon(S); break;
      case 'combat': h = sceneCombat(S); break;
      case 'loot': h = sceneLoot(S); break;
      case 'event': h = sceneEvent(S); break;
      case 'dead': h = sceneDead(S); break;
      case 'law': h = LAWX ? LAWX.sceneHtml(S, { logLines, scn }) : ''; break; // 判決書、待決、坐牢、前線
      case 'dynsite': h = DYNX ? DYNX.sceneHtml(S, { logLines, scn }) : ''; break; // DEV-DYN：動態點現場
    }
    if (S.overlay) h += overlay(S);
    $C.innerHTML = h;
    if (window.SHL_LOCAL) window.SHL_LOCAL.after($C, S); // DEV-ART2-d：赤石廢礦、灰窯鎮的地方場景（在輿圖接回舞台之前）
    if (WUI && WUI.mount) WUI.mount($C); // DEV-MAP2：地圖的瓦片、滾輪與拖曳（不是地圖畫面時順便閒置預畫）
    if (TRX) TRX.after(); // DEV-ART2-c
    if (window.SHL_BENCH) window.SHL_BENCH.after(S); // DEV-UI2-b：工作台的器具畫、剛放進爐口的料落下
    $C.setAttribute('data-scene', TRX && TRX.playing() ? 'trip' : S.scene);
  }
  // 探查鈕：每個地點都有
  function exploreBtn(S, cls) {
    return '<button class="btn gold' + (cls ? ' ' + cls : '') + '" data-a="explore" data-testid="btn-explore" title="花 1 小時在這裡四處翻找：可能找到東西、聽到見聞，或發現新的地方。靈覺與探幽越高越容易有收穫。">探查（1 小時）</button>';
  }

  // ---------- 標題頁：只放一張「平民」身分卡（DEV-01 開局平民化） ----------
  function sceneOrigin() {
    // 假設：副標去掉「選一個出身，」，其餘沿用 v0.3 句子（UI-01 沒有另出標題頁圖）
    let h = '<div class="origin' + scn('road') + '" data-testid="origin"><div class="otitle">山海錄</div><div class="osub">' + (D.GUIDE ? D.GUIDE.INTRO.title[D.GUIDE.INTRO.pick] : '天裂後第三年。之後過什麼日子，就長什麼本事。') + '</div><div class="ogrid one">';
    D.ORIGINS.forEach((o) => {
      const at = Object.keys(o.attr).map((k) => D.ATTRS.find((a) => a.id === k).name + ' ' + o.attr[k]).join('・') || '素質全 10';
      const pf = Object.keys(o.prof).map((k) => D.PROFS.find((p) => p.id === k).name + ' ' + o.prof[k]).join('・') || '無起手熟練度';
      const gear = o.gear.map((b) => D.BASES[b].name).concat((o.items || []).map(([k, n]) => D.ITEMS[k].name + ' +' + n)).join('、');
      h += '<button class="ocard" data-a="origin" data-v="' + o.id + '" data-testid="origin-' + o.id + '">' + (IC.has('pl_' + o.id) ? '<span class="oface">' + ico('pl_' + o.id, '', 48) + '</span>' : '') + '<span class="olabel">身分</span><b>' + o.name + '</b><span class="od">' + o.desc + '</span><span class="oa">' + at + '</span><span class="op">' + pf + '</span><span class="og">' + gear + '・' + o.silver + ' 兩</span></button>';
    });
    return h + '</div></div>';
  }
  // ---------- 取名頁（UI-01 SHL-UI01-01）：中欄專頁，不寫入名字直到「確定」 ----------
  const NAME_MSG = { chars: '不可使用英數、空白或符號', length: '合計須為 2–4 個中文字', taken: '這個名字已經有人用了' };
  const NAME_RULE = '只收中文，合計 2–4 字。預設「沈衡」，不想改也可以直接確定。';
  let nameDraft = { sur: D.NAME_DEFAULT.sur, given: D.NAME_DEFAULT.given };
  function nameRuleHtml(errs) { return errs.length ? errs.map((e) => '<div class="red" data-testid="name-err-' + e + '">' + NAME_MSG[e] + '</div>').join('') : '<div>' + NAME_RULE + '</div>'; }
  function sceneNaming(S) {
    const errs = G.nameErrors(nameDraft.sur, nameDraft.given);
    const face = 'pl_' + S.origin;
    let h = '<div class="origin naming' + scn('road') + '" data-testid="naming"><div class="nm-title">取名</div>';
    h += '<div class="nm-id" data-testid="name-identity"><span class="nm-face">' + (IC.has(face) ? ico(face, '', 48) : '民') + '</span><span class="nm-idl">身分</span><b>' + G.identity() + '</b></div>';
    h += '<div class="nm-lead">這名字會寫進日誌與墓誌銘，鎮上的人也會這樣叫你。</div>';
    h += '<label class="nm-lab" style="left:176px">姓</label><label class="nm-lab" style="left:340px">名</label>';
    h += '<input class="nm-in" style="left:176px" data-testid="name-sur" data-name="sur" value="' + esc(nameDraft.sur) + '" autocomplete="off" spellcheck="false" aria-label="姓">';
    h += '<input class="nm-in" style="left:340px" data-testid="name-given" data-name="given" value="' + esc(nameDraft.given) + '" autocomplete="off" spellcheck="false" aria-label="名">';
    h += '<div class="nm-hint" style="left:176px">1–2 字</div><div class="nm-hint" style="left:340px">1–2 字</div>';
    h += '<div class="nm-prev"><span>預覽</span><b data-testid="name-preview">' + esc(nameDraft.sur + nameDraft.given) + '</b></div>';
    h += '<button class="btn nm-rand" data-a="nameRandom" data-testid="btn-name-random">隨機</button>';
    h += '<button class="btn dark nm-ok" data-a="nameConfirm" data-testid="btn-name-confirm"' + (errs.length ? ' disabled' : '') + '>確定</button>';
    h += '<div class="nm-pool">開局名池 ' + D.NAME_POOL.length + ' 組（整池抽）：郝朔、祁禾、柯磐、汪季航、包拴</div>';
    h += '<div class="nm-rule" data-testid="name-rule">' + nameRuleHtml(errs) + '</div>';
    h += '<button class="btn nm-back" data-a="nameBack" data-testid="btn-name-back">返回標題</button>';
    return h + '</div>';
  }
  // 輸入時只更新取名頁與右欄預覽，不整頁重繪（保留輸入焦點與輸入法組字）
  function syncNaming() {
    const su = document.querySelector('[data-testid=name-sur]'), gi = document.querySelector('[data-testid=name-given]');
    if (!su || !gi) return;
    nameDraft = { sur: su.value, given: gi.value };
    const errs = G.nameErrors(nameDraft.sur, nameDraft.given);
    const full = nameDraft.sur + nameDraft.given;
    document.querySelector('[data-testid=name-preview]').textContent = full;
    document.querySelector('[data-testid=btn-name-confirm]').disabled = errs.length > 0;
    document.querySelector('[data-testid=name-rule]').innerHTML = nameRuleHtml(errs);
    const pn = document.querySelector('[data-testid=pname]'); if (pn) pn.textContent = full;
  }

  // ---------- 世界地圖：大陸 Z0 › 區域 Z1 › 地方 Z2（js/ui_world.js、js/scenes_world.js） ----------
  const WUI = window.SHL_WORLDUI || null;
  function sceneMap(S) {
    const dest = S.dest; const p = dest ? G.travelPreview(dest) : null;
    const td = G.tideInfo();
    let h = WUI ? WUI.mapHtml(S, { G, D, ico, tx, TX, dest, p, td }) : '<div class="map" data-testid="worldmap"></div>';
    // 出發條
    h += '<div class="departbar" data-testid="departbar">';
    const dyd = DYNX && DYNX.departHtml(S); // DEV-DYN：地圖上選了已標記的動態點、人已在近點
    if (dyd) h += dyd;
    else if (p) {
      const n = D.NODES[dest];
      // DEV-WX：颶風來襲野徑不通、斷路沒得繞時寫「路不通」；大霧走野徑寫「大霧可能迷路」
      const wsub = p.blocked ? '<em class="red" data-testid="route-blocked">路不通（' + D.WX_STR.kinds.typhoon + '）</em>' : '經 ' + p.via + (p.toll ? '<em class="gold" data-testid="route-toll">・過路費 ' + p.toll + ' 兩</em>' : '') + (p.lostP ? '<em class="red" data-testid="route-lost">・大霧可能迷路</em>' : '') + (DYNX ? DYNX.departSub(S) : '');
      h += '<div class="dic">' + ico(n.ic, n.g, 32) + '</div><div class="dname"><b>' + n.name + '</b><span class="sub">' + wsub + '</span></div>';
      // 底列五格：完整用詞＋懸浮說明（UI-02-05、wording-map §1）；險級走共用四檔色表 riskCls（SPEC-TIME 7.1b／AC 21）
      const vp = (k, val, cls, tid) => '<div class="vpill' + (cls || '') + '" data-hint="' + k + '" data-testid="' + (tid || 'vp-' + k) + '"><span class="vl">' + TX.map[k] + '</span><b>' + val + '</b></div>';
      h += vp('hours', tx(TX.map.hoursVal, p)) + vp('food', tx(TX.map.foodVal, p)) + vp('fat', tx(TX.map.fatVal, p)) + vp('risk', p.riskName, riskCls(p.riskName), 'route-risk') + vp('speed', paceTxt(p.mult));
      h += '<button class="btn dark go" data-a="travel" data-testid="btn-travel">前往</button>';
    } else {
      const n = D.NODES[S.loc];
      h += '<div class="dic">' + ico(n.ic, n.g, 32) + '</div><div class="dname"><b>' + n.name + '</b><span class="sub">此地</span></div><span class="sub dhint">點任何地點設定目的地；每個地點都能進去。</span>';
      h += exploreBtn(S, 'dexp') + '<button class="btn dark go" data-a="enterHere" data-testid="btn-enter">進入此地</button>';
    }
    h += '</div>';
    h += '<div class="logbox" style="top:628px;height:74px" data-testid="log">' + logLines(S, 4) + '<span class="tag-tr">山海錄 灰盒 v0.3</span></div>';
    return h;
  }

  // ---------- 城鎮：平面圖（街上）與建築內部 ----------
  const TYPE_HINT = { market: '買賣', smith: '兵甲', apoth: '藥', inn: '歇腳・傳聞', board: '委託', shrine: '祭祀', tower: '遠望', drill: '操練', medic: '治傷', tea: '茶', bone: '撿來的', crow: '見聞', leather: '皮件' };
  function planBoxes(S) {
    const P = G.place(); const real = SC.buildings && SC.buildings[P.plan];
    const out = {};
    P.buildings.forEach((b, i) => { out[b] = (real && real[b]) || [50 + (i % 3) * 250, 90 + Math.floor(i / 3) * 190, 180, 120]; });
    out.gate = (real && real.gate) || [338, 440, 120, 70];
    return out;
  }
  function planSpots(S) {
    const P = G.place(); const real = SC.spots && SC.spots[P.plan];
    return real && real.length >= P.street.length ? real : [[150, 320], [400, 290], [620, 330], [280, 420], [540, 430]];
  }
  // ---------- 街上走動的匿名路人與巡邏（SPEC-01 §6；DEV-03） ----------
  // 人數由 G.crowd(tid) 給（Nanon、Npatrol）；本段只負責畫、讓他們沿街來回走。
  // 假設（規格沒寫死路徑與動畫）：每鎮手標幾條沿現有平面圖街道的折線（顯示像素，腳底中心），不改平面圖；
  // 每人照編號分到一條線、來回走；位置只由「目前時間」算出，重繪 innerHTML 不會讓人跳回起點。
  // 沿用既有人形圖示（fig_man／woman／elder／child；巡邏用 fig_soldier），不新增美術；不可點、不擋建築與有職位者。
  const STREET_WALKS = {
    plan_huiyao: [
      [[70, 228], [300, 236], [520, 232], [760, 236]],          // 上排店面前的橫街
      [[398, 506], [398, 400], [400, 300], [470, 236]],         // 出口直上井邊
      [[250, 236], [252, 340], [262, 470]],                     // 窯神廟與藥鋪之間的西巷
      [[320, 300], [480, 300], [480, 372], [320, 372], [320, 300]], // 井台一圈
      [[560, 240], [600, 280], [760, 290]],                     // 鐵鋪前東街
      [[470, 236], [480, 150], [488, 70]],                      // 鎮衙與客棧之間的北巷
    ],
    plan_duyin: [
      [[398, 176], [398, 300], [398, 506]],                     // 關樓到關門的中軸大道
      [[240, 240], [398, 236], [560, 240]],                     // 關市與酒肆前橫街
      [[250, 330], [398, 326], [450, 300]],                     // 軍械坊前
      [[230, 470], [398, 450], [560, 470]],                     // 南牆內側
      [[250, 312], [330, 300], [360, 240]],                     // 關市前斜巷
    ],
  };
  const ANON_FIGS = ['fig_man', 'fig_woman', 'fig_elder', 'fig_man', 'fig_child', 'fig_woman'];
  function walkLen(pts) { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; }
  // 沿折線來回走：回傳 [x, y, 朝左?, 步伐 0/1]
  function walkAt(pts, speed, phase, ms) {
    const L = walkLen(pts); if (L <= 0) return [pts[0][0], pts[0][1], false, 0];
    let s = ((phase * L * 2 + speed * ms / 1000) % (2 * L) + 2 * L) % (2 * L);
    const back = s > L; if (back) s = 2 * L - s;
    let i = 1; let seg = 0;
    for (; i < pts.length; i++) { seg = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (s <= seg || i === pts.length - 1) break; s -= seg; }
    const a = pts[i - 1], b = pts[i]; const f = seg > 0 ? Math.min(1, s / seg) : 0;
    const dx = (b[0] - a[0]) * (back ? -1 : 1);
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, dx < 0, Math.floor(ms / 260) % 2];
  }
  function walkerStyle(el, ms) {
    const plan = el.getAttribute('data-plan'); const r = STREET_WALKS[plan] && STREET_WALKS[plan][+el.getAttribute('data-r')];
    if (!r) return '';
    const p = walkAt(r, +el.getAttribute('data-sp'), +el.getAttribute('data-ph'), ms);
    const lw = window.SHL_LOCAL && window.SHL_LOCAL.walker(plan, p, el); if (lw) return lw; // DEV-ART2-d：地方場景裡照透視挪位、換走路幀
    return 'translate(' + Math.round(p[0] - 16) + 'px,' + Math.round(p[1] - 32 - p[3]) + 'px)' + (p[2] ? ' scaleX(-1)' : '');
  }
  function walkersHtml(S, plan) {
    const C = G.crowd(S.loc); const routes = STREET_WALKS[plan];
    if (!WALKON || !C || !routes) return '';
    const now = performance.now(); let h = '<div class="walkers" data-testid="walkers" data-anon="' + C.anon + '" data-patrol="' + C.patrol + '" data-named="' + C.named + '">';
    const one = (kind, k, i, fig, sp, kid) => {
      const r = i % routes.length; const ph = ((i * 0.37 + k * 0.19) % 1).toFixed(3);
      const attrs = { 'data-plan': plan, 'data-r': r, 'data-sp': sp, 'data-ph': ph };
      const fake = { getAttribute: (a) => attrs[a] };
      // DEV-CHILD：可點的孩子占一個匿名路人名額（人數不變），可以點
      return '<div class="walker ' + kind + (kid ? ' kid' : '') + '" data-testid="walker-' + kind + '"' + (kid ? ' data-a="kid" data-v="open" title="孩子" style="pointer-events:auto;cursor:pointer;transform:' : ' style="transform:') + walkerStyle(fake, now) + '" data-plan="' + plan + '" data-r="' + r + '" data-sp="' + sp + '" data-ph="' + ph + '">' + ico(fig, kind === 'patrol' ? '巡' : '人', 32) + '</div>';
    };
    // 巡邏走大街（從第 0 條線起），步子穩；路人錯開路線與速度
    for (let k = 0; k < C.patrol; k++) h += one('patrol', k, k * 2, 'fig_soldier', 22);
    const avoid = LAWX && LAWX.avoid();
    const kidK = !avoid && CHX && C.anon > 0 && CHX.streetOn(S) ? Math.min(ANON_FIGS.indexOf('fig_child'), C.anon - 1) : -1;
    for (let k = 0; k < C.anon; k++) { if (avoid && ANON_FIGS[k % ANON_FIGS.length] === 'fig_child') continue; h += one('anon', k, k + 1, k === kidK ? 'fig_child' : ANON_FIGS[k % ANON_FIGS.length], 16 + (k * 7) % 12, k === kidK); }
    return h + '</div>';
  }
  // 單一 rAF 迴圈：只更新畫面上現有的 .walker（≤ 10 個）的 transform
  (function walkLoop() {
    const step = (ms) => {
      const els = $C.getElementsByClassName('walker');
      for (let i = 0; i < els.length; i++) els[i].style.transform = walkerStyle(els[i], ms);
      requestAnimationFrame(step);
    };
    if (WALKON && typeof requestAnimationFrame === 'function') requestAnimationFrame(step);
  })();
  function npcFace(npc, size) { const f = NPX ? NPX.faceId(npc) : npc; return IC.has(f) ? ico(f, '', size) : '<span class="gl nofc">' + D.NPCS[npc].name.slice(0, 1) + '</span>'; }
  function sceneTown(S) {
    return S.townTab ? sceneBuilding(S) + (window.SHL_TALK ? window.SHL_TALK.bldHtml(S) : '') : sceneStreet(S); // DEV-UI2-c：建築裡的對話面板蓋在主體上
  }
  function sceneStreet(S) {
    const P = G.place(); const N = D.NODES[S.loc];
    const boxes = planBoxes(S); const spots = planSpots(S);
    const hurt = G.townHurt(S.loc); const td = G.tideInfo();
    let h = '<div class="plan' + scn(P.plan) + (S.street ? ' mute' : '') + '" data-testid="town">';
    h += '<div class="pname2">' + N.name + (FVX && D.FAVOR.PLACES[S.loc] ? '<span style="font-size:12px;letter-spacing:0;margin-left:8px;font-weight:400" data-testid="favor-note" title="' + FVX.noteText(S.loc) + '">當你是' + FVX.callOf(S.loc) + '</span>' : '') + '</div>';
    h += '<button class="btn leave" data-a="toMap" data-testid="btn-leave">離開・地圖</button>';
    if (hurt || td) h += '<div class="cwarn" data-testid="city-warn">' + (hurt ? TX.city.hurt : TX.city.tide) + '</div>';
    else { const ww = townWxWarn(); if (ww) h += '<div class="cwarn wxw" data-testid="city-wxwarn">' + ww + '</div>'; } // DEV-WX
    if (DYNX) h += DYNX.nearHtml(S, 'town') + (DYNX.townNote ? DYNX.townNote(S) : ''); // DEV-DYN：近點的「前往」鈕、城內事件的告示
    // DEV-REGION2（F7）：大城分坊，街上頂端一排坊的按鈕（一次點擊切坊）；格子排法照舊（沒有坊平面圖時）
    const WS = D.PLACES[S.loc].wards;
    if (WS) h += '<div style="position:absolute;left:50%;top:6px;transform:translateX(-50%);display:flex;gap:6px;z-index:4" data-testid="wards">' + WS.map((w) => '<button class="btn' + (w.id === P.ward ? ' dark' : '') + '" style="height:26px" data-a="ward" data-v="' + w.id + '" data-testid="ward-' + w.id + '">' + w.name + '</button>').join('') + '</div>';
    P.buildings.forEach((bid) => {
      const B = D.BUILDINGS[bid]; const b = boxes[bid];
      const mark = B.type === 'board' && G.questsHere().some((q) => G.questReady(q)) ? '<i class="bmark">!</i>' : '';
      // 打烊的店在招牌上把類別字換成「打烊」（SPEC-TIME 8.1；字串在 TIME_STR）
      const shut = !G.isOpen(bid, S.t);
      h += '<div class="bld" data-a="tab" data-v="' + bid + '" data-testid="bld-' + bid + '" style="' + pos(b[0], b[1], b[2], b[3]) + '" title="' + B.name + '：' + D.NPCS[B.npc].name + (shut ? '・' + G.closedTag(bid) : '') + '"><span>' + B.name + (shut ? '<em class="shut" data-testid="shut-' + bid + '">' + D.TIME_STR.closed + '</em>' : '<em>' + TYPE_HINT[B.type] + '</em>') + mark + '</span></div>';
    });
    const g = boxes.gate;
    h += '<div class="bld gate" data-a="toMap" data-testid="bld-gate" style="' + pos(g[0], g[1], g[2], g[3]) + '"><span>' + (N.hidden ? '小徑' : P.gate || (S.loc === 'duyin' ? '關門' : '出口')) + '</span></div>';
    // 街上的路人
    const avoid = LAWX && LAWX.avoid(); // SPEC-02 3.6：兇名者進城，乞兒避開、孩子躲屋
    P.street.forEach((npc, i) => {
      const sp = spots[i]; const NP = D.NPCS[npc];
      if (avoid && NP.fig === 'fig_child') return;
      if (NPX && NPX.vacant(npc)) return; // DEV-NPC：出缺的街頭位不上街
      if (window.SHL_SEASON && !window.SHL_SEASON.present(npc, S.t)) return; // DEV-SEASON-2：作息（老礦工白天下礦…）
      const q = S.quests.find((x) => x.giver === npc);
      const mark = q && (q.status === 'hidden' || G.questReady(q)) ? '<i class="bmark">!</i>' : '';
      h += '<div class="fig' + (S.street === npc ? ' on' : '') + '" data-a="street" data-v="' + npc + '" data-testid="npc-' + npc + '" style="left:' + (sp[0] - 16) + 'px;top:' + (sp[1] - 32) + 'px">' + ico(NP.fig || 'fig_man', NP.name.slice(0, 1), 32) + '<span>' + NP.name + mark + '</span></div>';
    });
    if (STX) h += STX.spotHtml(S); // DEV-ART2-a：小地點列（鎮外的棚戶、稅卡…）
    if (BKX) h += BKX.townHtml(S); // DEV-BLACK：後巷、扒錢袋
    if (HDX) h += HDX.townHtml(S); // DEV-HAND：對路人下手、扛著的人
    if (RLX) h += RLX.townHtml(S); // DEV-RENLU-W：人路（盯梢、攔截）
    h += walkersHtml(S, P.plan);
    if (S.street) h += streetDialog(S);
    h += '</div>';
    if (GNX) h += GNX.wakeHtml(S); // DEV-GUIDE-b：醒來面板（中欄右半，不蓋街中央）
    h += cityBar(S, hurt, td);
    h += '<div class="logbox" style="top:588px;height:114px" data-testid="log">' + logLines(S, 6) + '</div>';
    return h;
  }
  // DEV-WX：城鎮的天候警示（颶風來襲、大雪、寒流、紅霧潮；紅霧潮只在西側地點顯示）
  function townWxWarn() {
    const ev = G.wxEventAt(), XS = D.WX_STR, k = { kind: XS.kinds.typhoon };
    if (ev && ev.phase === 'strike' && ev.kind === 'typhoon') return tx(XS.townWarn.typhoon, k);
    if (ev && ev.phase === 'strike' && ev.kind === 'redmist' && D.WX.REDMIST.WEST.includes(S0().loc)) return XS.townWarn.redmist;
    if (ev && ev.phase === 'strike' && ev.kind === 'cold') return XS.townWarn.cold;
    if (G.weatherAt() === 'blizzard') return XS.townWarn.blizzard;
    return '';
  }
  function S0() { return G.state; }
  // ---------- 城況簡報（DEV-05；UI-02-01 收合／02 展開／03 受創求援；SPEC-01 §7） ----------
  // 只讀 G.cityView()（brief＋日結後的 P、O、B 對檔名），不重算任何數字。展開與否只是畫面狀態，不存檔。
  let cityOpen = false;
  function cityBar(S, hurt, td) {
    const v = G.cityView(S.loc);
    if (!v) return '<div class="citybox" data-testid="citybar"><div class="crow"><span class="cnone"></span>' + exploreBtn(S, 'cexp') + '</div></div>';
    const C = TX.city, b = v.brief;
    const tierKey = v.has ? b.treasuryTier : null;
    const tName = tierKey ? C.treasury[tierKey] : C.pendingTier;
    const arrow = v.has ? C.arrow[b.trend] : '';
    const pBad = v.pIdx === 0, oBad = v.oIdx === 0, tBad = tierKey === 'debt' || tierKey === 'tight';
    const tile = (k, label, name, bad, sub, ar) => '<div class="ctile' + (bad ? ' bad' : '') + '" data-testid="city-' + k + '"><span class="cl">' + label + '</span><b class="cv">' + name + (ar ? '<i class="car">' + ar + '</i>' : '') + '</b>' + (cityOpen ? '<span class="cs">' + sub + '</span>' : '') + '</div>';
    let delta = '';
    if (v.has) { const n = Math.round(Math.abs(b.dP)); delta = b.trend === 'flat' ? C.delta.flat : tx(C.delta[b.trend], { N: n }); }
    let h = '<div class="citybox' + (cityOpen ? ' open' : '') + (rescueOn(v) ? ' alarm' : '') + '" data-testid="citybar">';
    h += '<div class="crow">';
    h += '<button class="btn ctog" data-a="cityToggle" data-testid="city-toggle" title="' + C.toggleHint + '">' + C.title + '</button>';
    h += tile('prosperity', C.label.prosperity, v.pName, pBad, v.P + (delta ? '　' + delta : ''), arrow);
    h += tile('order', C.label.order, v.oName, oBad, String(v.O), '');
    h += tile('treasury', C.label.treasury, tName, tBad, v.has ? tx(C.treasuryAmount, { T: Math.round(b.T) }) : '', '');
    h += cityOpen ? '<button class="btn cclose" data-a="cityToggle" data-testid="city-collapse">' + C.collapse + '</button>' : exploreBtn(S, 'cexp');
    h += '</div>';
    if (cityOpen) {
      h += '<div class="cdetail" data-testid="city-detail">';
      if (rescueOn(v)) h += '<div class="crescue" data-testid="city-rescue">' + tx(C.rescue, { rescueAmt: Math.round(b.rescueAmt) }) + '</div>';
      if (v.has) {
        // 因果句：flat 時不出句，只寫「與昨日持平」（§7.5）
        const why = b.trend === 'flat' || !b.whyCode ? C.trend.flat : tx(C.why[b.whyCode], { trend: C.trend[b.trend], bandit: v.bName });
        h += '<div class="cline cwhy" data-testid="city-why">' + why + '</div>';
        h += '<div class="cline" data-testid="city-money"><span>' + tx(C.treasuryIn, b) + '</span><span>' + tx(C.treasuryOut, b) + '</span><span>' + tx(C.treasuryNet, { treasuryNet: sgn(b.treasuryNet) }) + '</span><span data-testid="city-amount">' + tx(C.treasuryAmount, { T: Math.round(b.T) }) + '</span></div>';
        if (b.taxCutDays > 0) h += '<div class="cline" data-testid="city-taxcut">' + tx(C.taxcut, b) + '</div>';
      } else h += '<div class="cline cwhy" data-testid="city-why">' + C.pending + '</div>';
      const gs = v.has && b.aidToday ? '（' + tx(C.garrisonAid, b) + '）' : v.has && b.debtToday ? '（' + C.garrisonDebt + '）' : '';
      h += '<div class="cline dim" data-testid="city-misc"><span data-testid="city-garrison">' + C.label.garrison + ' ' + v.gName + gs + '</span><span data-testid="city-bandit">' + C.label.bandit + ' ' + v.bName + ' ' + v.B + '</span><span class="cdanger" title="' + C.dangerHint + '" data-testid="city-danger">' + C.danger + ' <b class="' + riskCls(v.danger.tier) + '">' + v.danger.tier + '</b></span><span>' + tx(C.tradeTax, { pct: Math.round(D.WORLD.TRADE_TAX * 100) }) + '</span></div>';
      h += '</div>';
    }
    return h + '</div>';
  }
  function rescueOn(v) { return !!(v && v.has && v.brief.rescueToday); }
  function streetDialog(S) {
    const npc = S.street;
    if (window.SHL_TALK && window.SHL_TALK.on()) return window.SHL_TALK.streetHtml(S); // DEV-UI2-c：對話面板（?bp=0 照舊）
    if (CHX && npc === CHX.NPC) return CHX.dialogHtml(S, (RTX ? RTX.npcBtns(npc) : '') + (NPX && NPX.relBtn ? NPX.relBtn(S, null, npc) : '')); // DEV-CHILD：孩子的對話框
    const NP = D.NPCS[npc];
    const kidF = (x) => (CHX && NPX && NPX.ageTier(npc) !== 'adult' ? CHX.filterBtns(x, NPX.holderOf(npc)) : x); // DEV-CHILD：外掛按鈕先過 canTarget（孩童位的乞兒）
    const q = S.quests.find((x) => x.giver === npc);
    const NL = NPX && NPX.label(npc); // DEV-NPC（Q-N1 甲）：職位名在前、全名在後
    let h = '<div class="sdlg" data-testid="street-dialog"><div class="sface">' + npcFace(npc, 72) + '</div><div class="sname"><b>' + (NL ? NL.role : NP.name) + '</b><span class="sub">' + (NL ? NL.full || NP.title : NP.title) + '</span></div>';
    h += '<div class="stext" data-testid="say">' + esc((S.say && S.say.npc === npc && S.say.text) || '……') + '</div><div class="sbtns">';
    h += '<button class="btn" data-a="talk" data-v="' + npc + '" data-testid="btn-talk">閒談</button>';
    if (NP.act === 'rumor') h += '<button class="btn gold" data-a="cheapRumor" data-testid="btn-cheap-rumor">給一文錢</button>';
    if (RTX) h += kidF(RTX.npcBtns(npc)); // DEV-ROUTE：入口職位（老礦工＝窯幫）
    if (MGX) h += kidF(MGX.teachBtns(npc)); // DEV-MAGIC-a：老礦工教祝火
    if (NPX && NPX.relBtn) h += kidF(NPX.relBtn(S, null, npc)); // DEV-NPC-B1：個人關係換到的好處（引薦…）
    if (window.SHL_SEASON_FEST) h += kidF(window.SHL_SEASON_FEST.streetBtns(npc)); // DEV-SEASON-2：歲除施捨
    if (HDX) h += HDX.streetBtn(S, npc); // DEV-HAND：下手（自己先過 canTarget，孩童不出現）
    if (q && q.status === 'hidden') h += '<button class="btn gold" data-a="bounty" data-v="' + q.id + '" data-testid="bounty-' + q.id + '">接下：' + q.title + '</button>';
    else if (q && q.status !== 'claimed') h += '<button class="btn ' + (G.questReady(q) ? 'dark' : 'dis') + '" ' + (G.questReady(q) ? '' : 'disabled') + ' data-a="bounty" data-v="' + q.id + '" data-testid="bounty-' + q.id + '">交付：' + q.title + '（' + G.questReward(q) + ' 兩）</button>';
    h += '<button class="btn" data-a="streetClose" data-testid="btn-street-close">離開</button></div></div>';
    return h;
  }
  function sceneBuilding(S) {
    if (BPX && BPX.on(G.bld())) return BPX.html(S, G.bld(), { npcFace, ico, tabShop, furnacePanel, logLines, forgeStrip, leatherStrip, tabBounty, tabDrill, rumorList, sleepTxt, cut }); // DEV-UI2-a；UI2-d 其餘類型的子頁
    const B = G.bld(); const NP = D.NPCS[B.npc]; const F = B.faction ? D.FACTIONS[B.faction] : null;
    let h = '<div class="bhead" data-testid="town"><div class="bface">' + npcFace(B.npc, 96) + '</div>';
    // SPEC-TIME 8.1／B7：打烊只停用服務、不踢人；標頭顯示「打烊・HH:MM 開門」，對話與回到街上照常
    const shut = !G.isOpen(S.townTab, S.t);
    h += '<div class="btitle"><b data-testid="bld-name">' + B.name + '</b><span data-testid="bld-who">' + (NPX && NPX.labelText(B.npc) || NP.name + (NP.title ? '・' + NP.title : '')) + '</span>' + (F ? '<span class="bfac">' + ico(F.ic, F.g, 16) + F.name + ' ' + Math.floor(G.repOf(B.faction)) + '</span>' : '') + (shut ? '<span class="bshut" data-testid="shop-shut">' + G.closedTag(S.townTab) + '</span>' : '') + (LAWX ? LAWX.bldBtn(S, B) : '') + (RTX ? RTX.bldBtn(S, B) : '') + (DYNX ? DYNX.bldBtn(S, B) : '') + '</div>';
    h += '<div class="bsay" data-testid="say">' + esc((S.say && S.say.text) || '……') + '</div>';
    h += '<div class="bbtns"><button class="btn" data-a="talk" data-v="' + B.npc + '" data-testid="btn-talk">閒談</button><button class="btn dark" data-a="tab" data-v="" data-testid="btn-street">' + (D.PLACES[S.loc] ? '回到街上' : '出來') + '</button>' + (GDX ? GDX.bldBtn(S, B) : '') + (SKX ? SKX.bldBtn(S, B) : '') + (BKX ? BKX.bldBtn(S, B) : '') + (HDX ? HDX.bldBtn(S, B) : '') + (NPX && NPX.relBtn ? NPX.relBtn(S, B) : '') + (FVX ? FVX.bldBtn(S, B) : '') + (MGX ? MGX.teachBtns(S.townTab) : '') + '</div></div>'; // DEV-MAGIC-a：懸壺社教止血祝；DEV-NPC-B1：借宿、引薦、傳方子、還帳；DEV-BLACK：偷東西、黑水帳、偵察…；DEV-SICK：藥鋪、藥攤、傷兵帳的「看診」
    h += '<div class="tpanel' + (shut ? ' shut' : '') + '">';
    const c = G.innCost();
    const svc = (k, g, name, sub, tid, dis) => '<div class="ibox' + (dis ? ' dis' : '') + '" data-a="svc" data-v="' + k + '" data-testid="' + (tid || 'svc-' + k.split(':')[0]) + '"><span class="ic">' + g + '</span><span><b>' + name + '</b>' + sub + '</span></div>';
    switch (B.type) {
      case 'market': h += tabShop(S, B, 0); break;
      case 'bone': h += tabShop(S, B, 0);
        // DEV-BAL2：撿骨師營地借宿（睡法照通鋪；誰都收）
        if (B.lodge) h += '<div class="irow" style="left:0;top:280px">' + svc('lodge', '宿', '借宿', c.lodge + ' 兩・' + sleepTxt(), 'svc-lodge') + '</div><div class="note" style="top:356px" data-testid="lodge-note">睡一夜：疲累清零、寒意歸 0、生命 +30。帳子角落有幾張草蓆，撿骨師不問你是誰，也不問你從哪來。</div>';
        break;
      case 'smith': h += tabShop(S, B, 0) + forgeStrip(S); break; // DEV-CRAFT2：石記鐵鋪、軍械坊的鍛爐
      case 'leather': h += tabShop(S, B, 0) + leatherStrip(S); break; // DEV-HUNT：皮匠鋪的皮架
      // DEV-CAMP：設施藥爐（SPEC-CAMP 2.1；營業中可用、不收錢），與野外同一個藥爐面板
      case 'apoth': h += tabShop(S, B, 0) + furnacePanel(S, 0, 280, false); break;
      case 'inn': {
        const free = S.freeRumor[S.loc] !== G.dayOf(S.t);
        h += '<div class="irow" style="left:0;top:8px">' + svc('rest', '宿', '歇一夜', c.rest + ' 兩・' + sleepTxt() + '・侵蝕 −10', 'inn-rest') + svc('soup', '食', '熱湯', tx(D.TIME_STR.soupSub, { cost: c.soup, food: D.TIME.SOUP.food, cold: '\u2212' + -D.TIME.SOUP.cold }), 'inn-soup') + '<div class="ibox" data-a="hearRumor" data-testid="inn-rumor"><span class="ic">聞</span><span><b>打聽傳聞</b>' + (free ? '今日第一則免費' : '請酒 ' + c.rumor + ' 兩') + '</span></div></div>';
        h += rumorList(S, 84);
        // DEV-CAMP（SPEC-CAMP 3）：客棧賣柴，1 兩 1 根
        h += '<div class="irow" style="left:0;top:300px">' + svc('wood', ico('wood', '柴', 28), '買柴', D.CAMP.INN_WOOD + ' 兩一根・持有 ' + G.countItem('wood'), 'inn-wood')
          + '<div class="ibox" data-a="openCraft" data-v="peng" data-testid="inn-stove"><span class="ic">' + ico('pot_walk', '灶', 28) + '</span><span><b>借灶烹食</b>' + G.Craft.K('peng').stations.find((x) => x.bld === 'inn').fee + ' 兩一次・4 格・烤煮燻醃</span></div></div>'; // DEV-CRAFT2 1.1：客棧的灶
        break;
      }
      case 'tea': {
        const free = S.freeRumor[S.loc] !== G.dayOf(S.t);
        h += '<div class="irow" style="left:0;top:8px">' + svc('tea', '茶', '粗茶', c.tea + ' 兩・疲累 −10、飽食 +10') + svc('nap', '歇', '歇腳', c.nap + ' 兩・2 小時・疲累 −20') + '<div class="ibox" data-a="hearRumor" data-testid="inn-rumor"><span class="ic">聞</span><span><b>聽過路人說</b>' + (free ? '今日第一則免費' : '請茶 ' + c.rumor + ' 兩') + '</span></div></div>';
        h += rumorList(S, 84);
        break;
      }
      case 'board': h += tabBounty(S); break;
      case 'shrine':
        h += '<div class="irow" style="left:0;top:8px">' + svc('offer', '香', '祭祀', '需要線香 ×1（持有 ' + G.countItem('incense') + '）') + '</div>';
        h += '<div class="note" style="top:84px">香爐是冷的。神像的臉裂成兩半。</div>';
        if (G.shopRows().length) h += '<div style="position:absolute;left:0;top:112px;width:784px;height:300px" data-testid="shrine-shop">' + tabShop(S, B, 0) + '</div>'; // DEV-MAGIC-c：啞伯賣符紙與畫符的料；DEV-SEASON-2：十二神祭祭日的祭市接在後面
        break;
      case 'tower':
        h += '<div class="irow" style="left:0;top:8px">' + svc('look', '望', '登樓遠望', '半小時・看得出獸潮還有幾天') + '</div>';
        h += '<div class="note" style="top:84px">關門三年沒開過。門外是紅霧起的方向。</div>';
        break;
      case 'medic':
        h += '<div class="irow" style="left:0;top:8px">' + svc('heal', '治', '治傷', c.heal + ' 兩・生命回滿') + svc('cleanse', '清', '清除侵蝕', c.cleanse + ' 兩・目前侵蝕 ' + S.corrupt) + svc('bunk', '鋪', '睡通鋪', (c.bunk ? c.bunk + ' 兩' : '免費') + '・' + sleepTxt()) + '</div>';
        h += '<div class="note" style="top:84px">被紅霧侵蝕的人，生命上限會一點一點掉。客棧歇一夜能退一些，這裡能清乾淨。</div>';
        h += furnacePanel(S, 0, 120, false); // DEV-CAMP：傷兵帳的藥爐（SPEC-CAMP 2.1）
        break;
      case 'drill': h += tabDrill(S, c); break;
      case 'dice': if (CSX) h += CSX.panelHtml(S); break; // DEV-CASINO
      case 'qinglou': if (window.SHL_JY) h += window.SHL_JY.qlHtml(S); break; // DEV-14：九尾樓（打聽、留宿、贖身、交接）
      case 'crow': {
        const fresh = S.codex.filter((x) => !S.reported.includes(x)).length;
        const CW = D.WX.CROW; // DEV-WX（SPEC-WX 第 4 節）：鴉衛聲望夠可以問未來 3 日
        h += '<div class="irow" style="left:0;top:8px">' + svc('report', '報', '回報見聞', fresh ? fresh + ' 條新的・共 ' + fresh * c.report + ' 兩' : '沒有新的見聞') + svc('yaying', '影', '學〈鴉影〉', S.skills.includes('yaying') ? '已習得' : c.yaying + ' 兩・鴉衛聲望 14', null, S.skills.includes('yaying')) + svc('wxask', ico('wx_overcast', '天', 28), D.WX_STR.crowSvc, tx(D.WX_STR.crowSub, CW), 'svc-wxask', !G.repOk('crow', CW.rep)) + '</div>';
        h += '<div class="ttl" style="left:0;top:84px">請鴉首辨傳聞（' + c.judge + ' 兩一則・鴉衛聲望 6）</div>';
        if (!S.rumors.length) h += '<div class="note" style="top:102px">你身上沒有記著的傳聞。</div>';
        S.rumors.forEach((r, i) => (h += '<div class="rrow" style="top:' + (102 + i * 34) + 'px"><span class="rtx">【' + D.RUMOR.kinds[r.kind].name + '・' + D.NODES[r.node].name + '】' + (r.judged ? '<span class="hint">' + D.RUMOR.trace[r.truth] + '</span>' : esc(cut(r.text, 30))) + '</span><button class="btn ' + (r.judged ? 'dis' : 'gold') + '" ' + (r.judged ? 'disabled' : '') + ' data-a="svc" data-v="judge:' + r.id + '" data-testid="btn-judge-' + i + '">' + (r.judged ? '已辨' : '辨') + '</button></div>'));
        break;
      }
    }
    h += '</div>';
    h += '<div class="logbox" style="top:642px;height:60px" data-testid="log">' + logLines(S, 3) + '</div>';
    return h;
  }
  function rumorList(S, top) {
    let h = '<div class="ttl" style="left:0;top:' + top + 'px">記著的傳聞 ' + S.rumors.length + '/' + D.RUMOR.max + '</div>';
    if (!S.rumors.length) h += '<div class="note" style="top:' + (top + 18) + 'px">還沒聽到什麼。傳聞可能是真的、過時的，也可能是個餌。聽到就該動身。</div>';
    S.rumors.forEach((r, i) => (h += '<div class="rcardL" style="top:' + (top + 18 + i * 62) + 'px"><b>【' + D.RUMOR.kinds[r.kind].name + '】' + D.NODES[r.node].name + '　<span class="sub">剩 ' + (D.RUMOR.days - (G.dayOf(S.t) - r.day)) + ' 天</span></b><span>' + esc(r.text) + '</span>' + (r.hint ? '<span class="hint">' + r.hint + '</span>' : '') + '</div>'));
    return h;
  }
  function tabDrill(S, c) {
    let h = '<div class="ttl" style="left:0;top:0">校場操練（' + c.drill + ' 兩・4 小時・疲累 +20・該項武藝大幅成長）</div>';
    D.PROFS.filter((p) => p.grp === 'wu').forEach((p, i) => {
      const x = (i % 3) * 262, y = 18 + Math.floor(i / 3) * 56;
      const next = Object.keys(p.perks).map(Number).sort((a, b) => a - b).find((t) => G.profLv(p.id) < t);
      h += '<div class="dcard" style="left:' + x + 'px;top:' + y + 'px"><span class="bt"><b>' + p.name + ' ' + G.profLv(p.id) + '</b><span class="sub">' + (next ? next + '：' + cut(p.perks[next], 14) : '已無新門檻') + '</span></span><button class="btn" data-a="svc" data-v="drill:' + p.id + '" data-testid="drill-' + p.id + '">操練</button></div>';
    });
    const has = S.skills.includes('pozhen');
    h += '<div class="ttl" style="left:0;top:194px">軍團傳授</div><div class="dcard wide" style="left:0;top:212px">' + ico('s_pozhen', '陣', 32) + '<span class="bt"><b>破陣</b><span class="sub">' + D.SKILLS.pozhen.desc + '需破曉軍團聲望 10（目前 ' + Math.floor(G.repOf('dawn')) + '）</span></span><button class="btn ' + (has ? 'dis' : 'gold') + '" ' + (has ? 'disabled' : '') + ' data-a="svc" data-v="pozhen" data-testid="svc-pozhen">' + (has ? '已習得' : '學（' + c.pozhen + ' 兩）') + '</button></div>';
    return h;
  }
  function tabShop(S, B) {
    const shop = G.shopRows();
    // DEV-CRAFT2：貨架超過 18 樣時分頁（市集多了行腳鍋、醬、河魚）
    const pages = Math.ceil(shop.length / 18), pg = pages > 1 ? (S.shopPage || 0) % pages : 0;
    let h = '<div class="ttl" style="left:0;top:0">貨架（可拖進行囊）' + (pages > 1 ? '<button class="btn" data-a="shopPage" data-testid="shop-page" style="margin-left:8px;height:16px;line-height:14px;font-size:11px;padding:0 6px">第 ' + (pg + 1) + '/' + pages + ' 頁 ▸</button>' : '') + '</div><div class="shelf">';
    for (let j = 0; j < 18; j++) {
      const i = pg * 18 + j, x = (j % 9) * 52, y = 16 + Math.floor(j / 9) * 52;
      const row = shop[i];
      if (!row) { h += '<div class="cell empty" style="' + pos(x, y, 48, 48) + 'cursor:default"></div>'; continue; }
      const it = row.it; const sel = S.trade && S.trade.mode === 'buy' && S.trade.idx === i ? ' sel' : '';
      const price = G.buyPrice(row); const lock = G.rowLocked(row);
      let ar = '';
      if (it.k !== 'eq' && D.PRICES.huiyao[it.k]) ar = price < G.avgPrice(it.k) * 0.8 ? '<span class="ar">↓</span>' : '';
      const sz = window.SHL_SEASON ? window.SHL_SEASON.tag(it, S.loc, S.t) : ''; if (sz) ar = '<span class="ar sz' + (/貴$/.test(sz) ? ' up' : '') + '" data-testid="shop-sz-' + i + '">' + sz + '</span>'; // DEV-SEASON 7.5：價格旁的「冬貴」「秋便宜」
      h += '<div class="cell click' + rcls(it) + sel + (lock ? ' rlock' : '') + '" data-a="shop" data-v="' + i + '" data-shop="' + i + '"' + (lock ? '' : ' data-drag="shop:' + i + '"') + ' data-testid="shop-' + i + '" style="' + pos(x, y, 48, 48) + '">' + itIco(it) + ar + '<span class="pr">' + price + '</span>' + (lock ? '<span class="tl">鎖</span>' : '') + '</div>';
    }
    h += '</div>';
    // DEV-NODE：小攤可以不收（窯工棚戶）、只收某幾樣（沼民水寨只收沼鐵）、或自訂收購倍率（藥農棚 ×0.9）
    const what = !B.buys ? '不收東西' : B.buys === 'all' ? '什麼都收' + (B.buyMult ? '（九折）' : '') : '只收' + (B.buyOnly ? B.buyOnly.map((k) => D.ITEMS[k].name) : B.buys.map((k) => ({ herb: '藥草', potion: '藥水', ore: '礦石', eq: '裝備', beast: '獸皮獸肉', tag: '軍牌', relic: '神骨' }[k]))).join('、') + (B.buyMult ? '（收購價 ×' + B.buyMult + '）' : '（加價 15%）');
    h += '<div class="ttl" style="left:0;top:128px">收購（你的貨）・' + what + '</div>';
    let n = 0;
    S.pack.forEach((it, i) => {
      if (!it || n >= 18) return;
      const p = G.sellPrice(it); if (!p) return;
      const x = (n % 9) * 52, y = 144 + Math.floor(n / 9) * 52; n++;
      let ar = '';
      if (it.k !== 'eq') { const tp = G.townPrice(it.k), av = G.avgPrice(it.k); ar = tp > av ? '<span class="ar up">↑</span>' : tp < av ? '<span class="ar">↓</span>' : ''; }
      const sel = S.trade && S.trade.mode === 'sell' && S.trade.slot === i ? ' sel' : '';
      h += '<div class="cell click' + rcls(it) + sel + '" data-a="pack" data-v="' + i + '" data-testid="buyback-' + i + '" style="' + pos(x, y, 48, 48) + '">' + itIco(it) + ar + '<span class="pr">' + p + '</span>' + (it.k !== 'eq' && it.n > 1 ? '<span class="tl">×' + it.n + '</span>' : '') + '</div>';
    });
    if (!n) h += '<div class="sub" style="position:absolute;left:0;top:150px">行囊裡沒有這家店收的東西。</div>';
    h += '<div class="sub" style="position:absolute;left:0;top:254px">↑ 高於兩地均價　↓ 低於均價　行囊格右鍵或拖到右側＝賣出</div>';
    h += '<div class="trade" data-drop="sell" data-testid="trade">' + tradeBody(S) + '</div>';
    h += '<div id="shoptip" class="trade" style="display:none;z-index:20"></div>';
    return h;
  }
  function describe(it) {
    if (it.k === 'eq') {
      const B = G.eqBase(it.eq);
      const head = (B.bag ? B.bag + ' 格・重 ' + B.wt + '・現 ' + G.bagCap() + ' 格' : (B.slot === 'ring' ? '戒指' : D.SLOT_NAMES[B.slot]) + '・重 ' + B.wt + '・' + D.RARITY[it.eq.rarity].name);
      const lines = [];
      if (B.dmg) lines.push('傷害 ' + B.dmg[0] + '–' + B.dmg[1] + (B.twoHanded ? '（雙手）' : '') + '・' + D.WTYPE_NAMES[B.wtype || 'dao']);
      if (B.armor) lines.push('護甲 ' + B.armor + (B.ac ? '・' + (B.ac === 'light' ? '輕甲' : '重甲') : ''));
      if (B.cap) lines.push('負重上限 +' + B.cap);
      if (B.req) lines.push('需要 ' + Object.keys(B.req).map((k) => D.ATTRS.find((a) => a.id === k).name + ' ' + B.req[k]).join('、') + (G.reqUnmet(it.eq) ? '（不足）' : ''));
      if (it.eq.unid) lines.push('？？？　未鑑定');
      else { it.eq.affixes.forEach((a) => lines.push('■ ' + D.AFFIXES[a.id].t.replace('{v}', a.v))); if (it.eq.unique) lines.push('◆ ' + D.UNIQUES[it.eq.unique]); }
      forgeLines(it.eq).forEach((l) => lines.push(l.t));
      return { head, lines };
    }
    const I = D.ITEMS[it.k], q = G.gradeOf(it);
    return { head: '單重 ' + I.wt + '・' + (it.m ? (it.m.named ? '圖譜成品' : '無名藥') : TYPE_NAMES[I.type]) + (q !== 'white' ? '・' + D.RARITY[q].name : ''), lines: craftLines(it).map((l) => l.t).concat(it.m ? [] : [I.desc]) };
  }
  function tradeBody(S, preview) {
    const tr = preview || S.trade;
    if (!tr) return '<div class="sub" style="position:absolute;left:8px;top:8px">點貨架商品＝買；點你的貨＝賣。</div><div class="sub" style="position:absolute;left:8px;top:28px">也可以把行囊裡的東西拖到這裡賣掉。</div><div class="tbtns"><button class="btn dark dis" disabled>買</button><button class="btn dis" disabled>賣出所選</button></div>';
    let it, unit, qty = tr.qty || 1; const mode = tr.mode; let lock = null;
    if (mode === 'buy') { const row = G.shopRows()[tr.idx]; if (!row) return ''; it = row.it; unit = G.buyPrice(row); if (G.rowLocked(row)) lock = Object.keys(row.rep).map((f) => D.FACTIONS[f].name + '聲望 ' + row.rep[f]).join('、'); }
    else { it = S.pack[tr.slot]; if (!it) return ''; unit = G.sellPrice(it); }
    if (it.k === 'eq') qty = 1;
    const d = describe(it); const total = unit * qty;
    const after = mode === 'buy' ? S.silver - total : S.silver + total;
    let h = '<div class="cell tic' + rcls(it) + '">' + itIco(it) + '</div>';
    h += '<div class="tnm">' + esc(G.itemName(it)) + '</div><div class="tds">' + d.head + '</div>';
    h += '<div class="tdet">' + (lock ? ['需要 ' + lock] : []).concat(d.lines).slice(0, 4).map((l) => '<div>' + esc(l) + '</div>').join('') + '</div>';
    if (!preview) h += '<div class="qty"><button data-a="qty" data-v="-1">−</button><span data-testid="trade-qty">' + qty + '</span><button data-a="qty" data-v="1">+</button></div>';
    h += '<div class="tprice">' + total + '兩</div><div class="tafter' + (after < 0 ? ' red' : '') + '">銀 ' + S.silver + ' → ' + after + '</div>';
    if (!preview) {
      const unid = mode === 'sell' && it.k === 'eq' && it.eq.unid && G.bld().identify;
      h += '<div class="tbtns"><button class="btn dark' + (mode !== 'buy' || lock ? ' dis' : '') + '" ' + (mode !== 'buy' || lock ? 'disabled' : '') + ' data-a="buy" data-testid="btn-buy">買</button><button class="btn' + (mode !== 'sell' ? ' dis' : '') + '" ' + (mode !== 'sell' ? 'disabled' : '') + ' data-a="sell" data-testid="btn-sell">賣出所選</button>' + (unid ? '<button class="btn gold" data-a="identifyPay" data-v="' + tr.slot + '" data-testid="btn-identify">鑑定 ' + G.identifyFee(it.eq) + '兩</button>' : '') + '</div>';
    } else h += '<div class="tbtns sub">點選後可買，或直接拖進行囊</div>';
    return h;
  }
  // ---------- 藥爐（SPEC-CAMP 5.3；DEV-CRAFT）：場景下方是一條「快煉列」（投料、藥引、成品、煉、已會的圖譜點一下填料），
  // 要放材料、選藥引火候、嚐一口時打開「藥爐」浮層（完整的合成面板，由 js/craft.js 的 panel() 畫）。
  // 兩者共用同一組 data-testid，但不會同時出現：浮層開著時，快煉列只留標題與烹食卡。寬 784、高 118
  const MUT_TXT = (m) => (m >= 0.15 ? '高' : m >= 0.08 ? '中' : '低');
  function stoveTitle(st) { return '藥爐・' + esc(st.name || '') + (st.grade ? '（' + D.RARITY[st.grade].name + '・' + st.slots + ' 格）' : ''); }
  function furnacePanel(S, left, top, withCook) {
    const st = G.stoveInfo(), F = G.furnaceInfo(), P = F.preview, open = S.overlay === 'furnace', T = G.Craft.K('yao');
    let h = '<div class="furn" style="left:' + left + 'px;top:' + top + 'px" data-testid="furnace-strip">';
    h += '<div class="ttl" style="left:8px;top:3px">' + stoveTitle(st) + (st.ok ? '' : '<span class="red">（' + st.why + '）</span>') + '　煉藥 ' + G.profLv('yao') + '　<span class="sub">' + F.total + '/' + F.max + ' 件</span></div>';
    if (open) {
      h += '<div class="fline jade" style="top:30px">藥爐開著：在上面的面板放材料、選藥引與火候。</div>';
      h += '<button class="btn" data-a="overlay" data-v="furnace" data-testid="btn-close-furnace" style="' + pos(8, 60, 110, 30) + '">收起藥爐</button>';
      if (withCook) h += cookCard(S, 638, 20);
      return h + '</div>';
    }
    h += '<div data-testid="furnace" data-mode="' + P.mode + '">';
    F.slots.forEach((x, i) => {
      const css = pos(8 + i * 40, 20, 36, 36);
      h += x ? '<div class="cell click' + (x.q && x.q !== 'white' ? ' r-' + x.q : '') + '" data-a="furnTake" data-v="' + i + '" data-drop="furnace:' + i + '" data-testid="fslot-' + i + '" title="點一下拿回一件" style="' + css + '">' + ico(x.k, D.ITEMS[x.k].g, 28) + '<span class="n">' + x.n + '</span></div>'
        : '<div class="cell empty" data-drop="furnace:' + i + '" data-testid="fslot-' + i + '" style="' + css + '">投</div>';
    });
    const lx = 8 + F.slots.length * 40 + 4, L = F.lead && T.leads[F.lead];
    h += '<div class="cell clead' + (L ? '' : ' empty') + '" data-a="openFurnace" data-testid="flead" title="藥引（打開藥爐選）" style="' + pos(lx, 20, 36, 36) + '">' + (L ? (L.item ? ico(L.item, D.ITEMS[L.item].g, 28) : '<b class="cw">' + L.name + '</b>') : '引') + '</div>';
    h += '<div class="farr" style="left:' + (lx + 40) + 'px;top:28px">→</div>';
    const outCss = pos(lx + 56, 20, 36, 36), R = P.recipe;
    if (R) h += '<div class="cell fout" data-testid="fout" title="' + esc(R.name + '：' + R.eff) + '" style="' + outCss + '">' + ico(R.out ? D.ITEMS[R.out].ic || R.out : 'cf_' + T.leads[[].concat(R.lead)[0]].form + '_' + R.main, R.g, 28) + '</div>';
    else h += '<div class="cell empty fout' + (P.mode === 'free' ? ' q' : '') + '" data-testid="fout" style="' + outCss + '">' + (P.mode === 'free' ? '？' : '成') + '</div>';
    const line = R ? '成品：' + R.name + '・' + R.eff + '（1 小時）' : P.mode === 'free' ? (F.lead ? '自由配：無名' + (P.form || '') + '，效果少兩成半（開爐看藥性）' : '還沒選藥引：打開藥爐選') : '點右邊的圖譜自動填料；亂配要打開藥爐';
    h += '<div class="fline' + (P.mode === 'free' ? ' gold' : R ? ' jade' : '') + '" data-testid="fpreview">' + esc(line) + '</div>';
    h += '</div>';
    const can = st.ok && P.mode !== 'empty' && F.lead;
    h += '<button class="btn' + (can ? ' dark' : ' dis') + '" ' + (can ? '' : 'disabled') + ' data-a="furnBrew" data-testid="btn-brew" style="' + pos(8, 82, 64, 30) + '">煉</button>';
    h += '<button class="btn' + (F.total ? '' : ' dis') + '" ' + (F.total ? '' : 'disabled') + ' data-a="furnClear" data-testid="btn-fclear" style="' + pos(78, 82, 46, 30) + '">清空</button>';
    const canOpen = st.ok || st.broken;
    h += '<button class="btn gold' + (canOpen ? '' : ' dis') + '" ' + (canOpen ? '' : 'disabled') + ' data-a="openFurnace" data-testid="btn-open-furnace" style="' + pos(130, 82, 96, 30) + '">打開藥爐</button>';
    h += '<div class="fline sub" style="left:232px;top:89px;width:102px">放料・嚐一口</div>';
    const FKX = RTX && RTX.heal && RTX.heal.fake; if (FKX && S.pack.some(FKX.canDilute)) { const DL = G.Craft.K('yao').dilute; h += '<button class="btn" data-a="black" data-v="dilute" data-testid="btn-dilute" title="' + esc(DL.S.note) + '" style="' + pos(232, 50, 100, 26) + '">' + DL.S.btn + '</button>'; } // DEV-DARK-b：摻水假藥
    h += '<div class="ttl" style="left:340px;top:3px">已會的圖譜（點一下填料）</div>';
    const kr = G.knownRecipes().filter((r) => r.kind === 'med');
    kr.slice(0, 8).forEach((r, j) => {
      const lack = G.recipeLack(r);
      const mats = Object.keys(r.mats).map((k) => D.ITEMS[k].name + r.mats[k]).join(' ');
      const x = 340 + (j % 2) * 148, y = 20 + Math.floor(j / 2) * 24;
      h += '<div class="frec' + (lack.length ? ' dim' : '') + (R && R.id === r.id ? ' on' : '') + '" data-a="furnFill" data-v="' + r.id + '" data-testid="frec-' + r.id + '" title="' + esc(r.name + '：' + r.eff + (lack.length ? '。缺：' + lack.join('、') : '')) + '" style="' + pos(x, y, 144, 22) + '"><b>' + r.name + '</b><span>' + esc(lack.length ? '缺' + lack.map((l) => l.split(' ')[0]).join('、') : mats) + '</span></div>';
    });
    if (withCook) h += cookCard(S, 638, 20);
    return h + '</div>';
  }
  // 藥爐浮層（合成面板本體由引擎畫）
  function furnaceOverlay(S) {
    const st = G.stoveInfo(), F = G.furnaceInfo();
    let h = '<h2>' + stoveTitle(st) + '<span class="h2sub">變異 ' + MUT_TXT(F.station.mut || 0) + '・煉藥 ' + G.profLv('yao') + '・藥典在「記事」</span></h2>';
    h += '<div class="cwrap">' + G.Craft.panel('yao', { ico, esc, pos }) + '</div>';
    return h;
  }
  // DEV-CRAFT2：烹食、打造的浮層（合成面板本體由引擎畫）
  function craftOverlay(S, sk) {
    const CRA = G.Craft, T = CRA.K(sk), st = CRA.station(sk);
    const nm = st.src === 'bld' ? st.name + '・' + st.sname : st.sname || st.name || T.station;
    let h = '<h2>' + esc(T.name + '・' + nm) + (st.grade ? '（' + D.RARITY[st.grade].name + '・' + st.slots + ' 格）' : '') + '<span class="h2sub">' + T.name + ' ' + G.profLv(T.prof) + '・' + T.dexName + (T.dexAt || '在「記事」') + '</span></h2>';
    h += '<div class="cwrap">' + CRA.panel(sk, { ico, esc, pos }) + '</div>';
    return h;
  }
  // 烹食卡（SPEC-CAMP 4.4：烤肉乾糧只要營火，不用藥爐）
  function cookCard(S, x, y) {
    const R = D.RECIPES.find((r) => r.kind === 'cook');
    const have = G.countItem(R.mat); const ok = have >= R.n && G.canCraftHere(R);
    let h = '<div class="rcard' + (ok ? '' : ' dim') + '" style="left:' + x + 'px;top:' + y + 'px;width:140px" data-testid="recipe-' + R.id + '" title="' + R.name + '：' + D.ITEMS[R.out].desc + '（只要營火）">';
    h += '<div class="ric">' + ico(R.out, R.g, 32) + '</div><div class="rnm">' + R.name + '</div><div class="ref">' + R.eff + '</div>';
    h += '<div class="cell rmat' + (have >= R.n ? '' : ' lack') + '">' + ico(R.mat, D.ITEMS[R.mat].g, 24) + '<span class="n">' + have + '/' + R.n + '</span></div><div class="rarr">→</div>';
    h += '<button class="btn rmk' + (ok ? ' dark' : ' dis') + '" style="width:68px" ' + (ok ? '' : 'disabled') + ' data-a="craft" data-v="' + R.id + '" data-testid="craft-' + R.id + '">' + (S.fire ? '烤' : '需營火') + '</button>';
    // DEV-CRAFT2：營火、行腳鍋的烹食面板（燉、燻、調味、自由做）；DEV-FIX-PLAY：鈕放在卡片上緣（原本在卡片底下 top 104，被下面的日誌蓋住、點不到，版面稽核也一直算它重疊）
    const pot = G.countItem('pot_walk') > 0;
    h += '<button class="btn gold" data-a="openCraft" data-v="peng" data-testid="btn-open-cook" title="營火 2 格（烤、燻）' + (pot ? '、行腳鍋 3 格（煮）' : '；帶行腳鍋還能煮') + '" style="position:absolute;left:0;top:-19px;width:140px;height:18px;font-size:12px;line-height:16px;padding:0">' + (pot ? '烹食・營火與鍋' : '烹食・營火') + '</button></div>';
    return h;
  }
  // 鎮衙委託單（UI-02-06、wording-map §2）：目標／地點／報酬／時限／風險寫在單上，不另開確認窗
  function tabBounty(S) {
    const Q = TX.quest;
    let h = '<div class="ttl" style="left:0;top:0">委託・' + D.NODES[S.loc].name + '</div>';
    const day = G.dayOf(S.t);
    const ord = { done: 0, active: 1, open: 2, claimed: 3 };
    const list = G.questsHere().slice().sort((a, b) => (G.questReady(b) ? 1 : 0) - (G.questReady(a) ? 1 : 0) || ord[a.status] - ord[b.status]).slice(0, 12);
    h += '<div class="qgrid" data-testid="quest-grid">' + (window.SHL_EVT ? window.SHL_EVT.boardHtml(S) : ''); // DEV-EVT：大事件的置頂告示
    list.forEach((q) => {
      const ready = G.questReady(q);
      let btn;
      if (q.status === 'open') btn = '<button class="btn qbtn" data-a="bounty" data-v="' + q.id + '" data-testid="bounty-' + q.id + '">' + Q.take + '</button>';
      else if (ready) btn = '<button class="btn dark qbtn" data-a="bounty" data-v="' + q.id + '" data-testid="bounty-' + q.id + '">' + Q.deliver + '</button>';
      else if (q.status === 'claimed') btn = '<button class="btn dis qbtn" disabled>' + Q.claimed + '</button>';
      else btn = '<button class="btn dis qbtn" disabled>' + (q.kind === 'deliver' ? Q.delivering : tx(Q.progress, { a: q.kind === 'collect' ? Math.min(q.need, G.countItem(q.item)) : q.prog, b: q.need })) + '</button>';
      const where = q.kind === 'deliver' ? (q.to === S.loc ? Q.whereHere : G.questWhere(q)) : q.kind === 'collect' ? Q.whereBring : G.questWhere(q);
      const left = q.due ? q.due - day : null, ll = G.longLeft(q);
      const due = left === null ? (ll === null ? Q.dueLong : tx(Q.dueLongLeft, { n: ll })) : left <= 0 ? Q.dueToday : tx(Q.dueLeft, { n: left });
      const urgent = left !== null && left <= 1;
      const rk = G.questRisk(q);
      const fail = rk.fail === 'deposit' ? Q.failDeposit : rk.fail === 'deadline' ? Q.failDeadline : rk.fail === 'long' ? Q.failLong : Q.failNone;
      h += '<div class="qsheet' + (ready ? ' ready' : '') + '" data-testid="qsheet-' + q.id + '">';
      h += '<div class="qtar"><span class="ql">' + Q.target + '</span><b>' + q.title + '</b></div>';
      h += '<div class="qwhere">' + where + '</div>';
      h += '<div class="qrow"><span class="ql">' + Q.reward + '</span><b class="gold">' + tx(Q.rewardVal, { reward: G.questReward(q) }) + '</b>' + (q.deposit ? '<span>' + tx(Q.depositVal, q) + '</span>' : '') + (FVX && FVX.questMult(q) !== 1 ? '<span data-testid="qfav-' + q.id + '">・' + tx(D.FAVOR_STR.pay, { m: FVX.questMult(q) }) + '</span>' : '') + '</div>';
      h += '<div class="qrow' + (urgent ? ' urgent' : '') + '" data-testid="qdue-' + q.id + '"><span class="ql">' + Q.due + '</span><b>' + due + '</b></div>';
      h += '<div class="qrisk' + (rk.high ? ' high' : rk.level ? '' : ' none') + '" data-testid="qrisk-' + q.id + '"><div><span class="ql">' + Q.risk + '</span><b class="' + (rk.level ? riskCls(rk.level) : '') + '">' + (rk.level ? tx(Q.riskVal, { level: rk.level }) : Q.riskNone) + '</b></div><div class="qfail">' + fail + '</div></div>';
      h += btn + '</div>';
    });
    h += '</div>';
    if (!list.length) h += '<div class="note" style="top:24px">板上空空如也，明天再來看看。</div>';
    const act = G.activeQuests().filter((q) => q.town !== S.loc && !(q.kind === 'deliver' && q.to === S.loc)).map((q) => q.title + '（' + D.NODES[q.town].name + '）').join('、');
    h += '<div class="note" style="top:474px" data-testid="quest-foot">' + Q.foot + (act ? '　你在別處還有：' + cut(act, 40) : '') + '</div>';
    return h;
  }
  // DEV-04 資助巡邏：函式在 game.js（aidInfo／aidPatrol）；按鈕位置在 DEV-05 城況簡報（製作人 17:52），由較晚進 main 的那包接線，本包不放鈕

  // ---------- 傳聞現場（荒野／地城共用） ----------
  function rumorChips(S) {
    const list = G.rumorsHere(); if (!list.length) return '';
    let h = '<div class="rchips" data-testid="rumor-here">';
    list.forEach((r) => {
      h += '<div class="rchip"><span class="rk">傳聞・' + D.RUMOR.kinds[r.kind].name + '</span>';
      if (G.perk('zong', 25) && !r.traced) h += '<button class="btn" data-a="trace" data-v="' + r.id + '" data-testid="btn-trace">查看痕跡</button>';
      h += '<button class="btn gold" data-a="investigate" data-v="' + r.id + '" data-testid="btn-investigate">查探（1 小時）</button></div>';
    });
    return h + '</div>';
  }

  // ---------- 荒野 ----------
  const PT_IC = { herb: 'p_herb', ore: 'p_ore', track: 'p_track' };
  function sceneWild(S) {
    const W = D.WILDS[S.loc]; const ns = G.nodeState(S.loc);
    let h = '<div class="wildscene' + scn(wildBg(S.loc) || 'wild_' + S.loc) + '" data-testid="wild">';
    h += '<div class="stagehead"><span class="pill">' + D.NODES[S.loc].name + '</span><span class="pill' + riskCls(W.risk) + '" data-testid="head-risk">' + tx(TX.siteRisk, { tier: W.risk }) + '</span>' + (FVX && D.FAVOR.PLACES[S.loc] ? '<span class="pill" data-testid="favor-note" title="' + FVX.noteText(S.loc) + '">當你是' + FVX.callOf(S.loc) + '</span>' : '') + (G.tideInfo() ? '<span class="pill hot">獸潮</span>' : '') + '</div>';
    h += '<button class="btn" style="position:absolute;right:6px;top:6px;font-weight:700" data-a="toMap" data-testid="btn-leave">離開・地圖</button>';
    // DEV-WX（SPEC-WX 第 4 節）：看天色（不花時間）；颶風過後的斷路在這一端時可以清路
    const XS = D.WX_STR, WS = G.wxStatus();
    h += '<button class="btn skyb" style="position:absolute;right:92px;top:6px" data-a="lookSky" data-testid="btn-sky" title="' + XS.skyTip + '">' + ico('wx_' + WS.weather, '天', 16) + XS.sky + '</button>';
    if (SKX) h += SKX.drinkBtn(); // DEV-SICK：有水的野地可以喝生水
    const bk = WS.blocked;
    if (bk && (bk.a === S.loc || bk.b === S.loc)) { const C = D.WX.TYPHOON; h += '<button class="btn gold" style="position:absolute;right:6px;top:36px" data-a="clearRoad" data-testid="btn-clear" title="' + tx(XS.blocked, { a: D.NODES[bk.a].name, b: D.NODES[bk.b].name, n: bk.left }) + '">' + XS.clear + '（往' + D.NODES[bk.a === S.loc ? bk.b : bk.a].name + '）' + tx(XS.clearSub, { h: C.CLEAR_H, fat: C.CLEAR_FAT }) + '</button>'; }
    const wev = WS.event, wwarn = wev && wev.phase === 'strike' && (wev.kind === 'typhoon' || (wev.kind === 'redmist' && D.WX.REDMIST.WEST.includes(S.loc))) ? tx(XS.wildWarn[wev.kind], { kind: XS.kinds.typhoon }) : '';
    if (wwarn) h += '<div class="wxwarn" data-testid="wild-wxwarn">' + wwarn + '</div>';
    h += rumorChips(S);
    if (RTX) h += RTX.wildHtml(S); // DEV-ROUTE：身分的專屬動作（窯幫探脈）
    if (DYNX) h += DYNX.nearHtml(S, 'wild'); // DEV-DYN：近點的「前往〔點名〕」
    if (SKX) h += SKX.wildHtml(S); // DEV-SICK：餓到警示階段時提醒可以生吃
    if (PDX) h += PDX.wildHtml(S); // DEV-SICK：流浪商人（到了才看得到）
    if (STX) h += STX.wildHtml(S); // DEV-NODE：新地點的建築與「看」的動作
    if (STX) h += STX.spotHtml(S); // DEV-ART2-a：小地點列（區裡的小地點，點了區內走動）
    if (BKX) h += BKX.wildHtml(S); // DEV-BLACK：埋伏、回到街上
    if (HDX) h += HDX.wildHtml(S); // DEV-HAND：聚落夜裡下手、扛著的人、等交錢、救人
    if (RLX) h += RLX.wildHtml(S); // DEV-RENLU-W：人路（盯梢、攔截）
    if (GVX) h += GVX.wildHtml(S); // DEV-GRAVE：墳場、渡口
    if (MGX) h += MGX.wildHtml(); // DEV-MAGIC-a：義莊窯邊廬教掌燈祝、引歸咒
    G.wildPoints(S.loc).forEach((p) => {
      const n = ns.pts[p.id] || 0; const done = n <= 0;
      h += '<div class="gpt' + (done ? ' done' : '') + '" data-a="gpt" data-v="' + p.id + '" data-testid="gpt-' + p.id + '" style="left:' + (p.x - 22) + 'px;top:' + (p.y - 22) + 'px">' + ico(PT_IC[p.kind], '', 32) + '</div>';
      h += '<div class="gptl' + (done ? ' done' : '') + '" style="left:' + (p.x - 34) + 'px;top:' + (p.y + 26) + 'px;width:68px;justify-content:center">' + p.label + ' ' + n + '</div>';
    });
    // SPEC-CAMP 5.4：營火位顯示還能燒多久
    const FI = G.fireInfo(), CX = D.CAMP_STR;
    const fireTxt = FI.lit ? (FI.hours > 0 ? tx(CX.fireLeft, { h: FI.hours }) : CX.fireLow) : CX.fireNone;
    h += '<div class="gpt fire' + (S.fire ? ' lit' : '') + '" data-a="camp" style="left:' + (W.fire.x - 22) + 'px;top:' + (W.fire.y - 22) + 'px">' + ico('ui_fire', '', 32) + '</div><div class="gptl" data-testid="fire-left" style="left:' + (W.fire.x - 70) + 'px;top:' + (W.fire.y + 26) + 'px;width:140px;justify-content:center">' + fireTxt + '</div>';
    // SPEC-TIME 10.2：野外說明改為「時段・天候」，夜暗度或天候讓遇險倍率 > 1 時加「遇險上升」（字串在 TIME_STR）
    const TS = D.TIME_STR, wx = G.weatherAt(S.t);
    // DEV-WX：說明列在「時段・天況」前面加上風、連日天象、遮蔽（天然遮蔽／油布棚）、積雪（句尾格式不變）
    const wxBits = [WS.windName].concat(WS.evName ? [WS.evName] : [], WS.snowpack ? [XS.snowpack] : [], W.shelter ? [W.shelter + '可擋風雨'] : WS.tarp ? ['油布棚已搭'] : []);
    h += '<div class="scap" data-testid="wild-cap">' + W.scene + '　<span data-testid="wild-wind">' + wxBits.join('・') + '</span>　' + tx(TS.wildCap, { phase: G.fmtPhase(S.t), weather: TS.weather[wx] }) + (G.dangerMult(S.t) > 1 ? TS.dangerUp : '。') + '</div>';
    h += '</div>';
    // 行動列（SPEC-CAMP 5.1）：採藥、挖礦、追蹤、探查、撿柴，加上依營火狀態的「生火」或「添柴」，與「露宿」
    const herbF = Math.round(G.gatherFat('herb')), oreF = Math.round(G.gatherFat('ore'));
    const gb = (a, v, tid, ic, gl, name, l1, l2, cls, title) => '<button class="gbtn' + (cls || '') + '" data-a="' + a + '"' + (v ? ' data-v="' + v + '"' : '') + ' data-testid="' + tid + '"' + (title ? ' title="' + title + '"' : '') + '><span class="ic">' + ico(ic, gl, 24) + '</span><span><b>' + name + '</b><span>' + l1 + '</span><span>' + l2 + '</span></span></button>';
    const LI = G.lightInfo(), SI = G.sleepInfo(), nWood = G.countItem('wood') + G.countItem('wood_wet');
    h += '<div class="gbtns g7" data-testid="wild-acts">';
    h += gb('gather', 'herb', 'act-herb', 'p_herb', '草', '採藥', '1 小時', '疲 +' + herbF);
    h += gb('gather', 'ore', 'act-ore', 'p_ore', '礦', '挖礦', '2 小時', '疲 +' + oreF);
    h += gb('gather', 'track', 'act-track', 'p_track', '獸', '追蹤', '1 小時', '入戰');
    h += gb('explore', '', 'btn-explore', 'ui_explore', '探', '探查', '1 小時', '四處翻找');
    h += gb('gatherWood', '', 'act-wood', 'wood', '柴', '撿柴', '1 小時', '此地柴' + (W.wood || '中'), '', '花 1 小時撿柴（疲累 +' + D.CAMP.GATHER.fat + '）；林地多、礦坑沼地少');
    if (!S.fire) {
      // DEV-WX：天候生不起火時，第一行寫原因（大雨／狂風／颶風），懸浮寫完整說明；要搭油布棚、用濕柴時寫在第二行
      const l1 = LI.block ? '<em class="red" data-testid="light-block">' + G.fireBlockText(LI.block, true) + '</em>' : LI.ok ? LI.hours + (LI.pitch ? '+' + D.WX.CAMP.TARP_H : '') + ' 小時' : '<em class="red">缺' + LI.lack[0] + '</em>';
      const l2 = LI.block ? (LI.lack[0] ? '<em class="red">缺' + LI.lack[0] + '</em>' : '要有遮蔽') : LI.ok ? (LI.pitch ? '先搭油布棚' : LI.useWet ? '濕柴 ' + LI.useWet + '・多半時' : LI.drill ? '鑽木・柴 2' : '柴 2・火折子') : LI.lack[1] ? '<em class="red">缺' + LI.lack[1] + '</em>' : '柴 2・火折子';
      h += gb('lightFire', '', 'act-light', 'ui_fire', '火', '生火', l1, l2, ' hot' + (LI.ok ? '' : ' off'), (LI.block ? LI.blockText + '　' : '') + '柴 ×2＋火折子 ×1，1 小時；野營 ' + D.CAMP.LIGHT.drillLv + ' 以上沒有火折子可鑽木取火（多 0.5 小時）；大風以上多 0.5 小時，濕柴多 0.5 小時');
    } else {
      const full = FI.full;
      h += gb('addWood', '', 'act-addwood', 'wood', '柴', '添柴', '柴 ×' + nWood, full ? '已蓄滿' : '每根 +' + FI.perWood + ' 時', ' hot' + (nWood && !full ? '' : ' off'), '不花時間；晴霧一根 2 小時、雨雪 1 小時，大風 ×0.75、狂風 ×0.5；濕柴只燒一半；最多蓄 ' + D.CAMP.CAP_H + ' 小時');
    }
    const sl1 = SI.lit ? (SI.short ? '<em class="red">撐不到天亮</em>' : tx(CX.sleepTo, { wake: G.fmtClock(SI.wake) })) : '沒有火';
    const sl2 = SI.harsh ? '<em class="red">回復大減</em>' : SI.lit ? (SI.short ? '<em class="red">差 ' + SI.short + ' 根柴</em>' : '夜警') : '回復減半';
    h += gb('campSleep', '', 'act-sleep', 'ui_fire', '宿', '露宿', sl1, sl2, SI.short ? ' warn' : '', SI.short ? tx(CX.shortWood, { n: SI.short }) : tx(SI.lit ? CX.sleepTip : CX.sleepTipDark, { wake: G.fmtClock(SI.wake), h: Math.round(SI.hours * 10) / 10 }));
    h += '</div>';
    // 下方：有藥爐可用（行腳藥爐＋營火）＝藥爐面板；否則不列藥方，只寫「煉藥要藥爐」，烹食照舊（SPEC-CAMP 5.2）
    const ST = G.stoveInfo();
    h += '<div class="recipes" data-testid="recipes">';
    if (ST.ok) h += furnacePanel(S, -1, -1, true);
    else {
      h += '<div class="ttl" style="left:8px;top:4px">' + (FI.lit ? fireTxt : '未生火') + '　烹食 ' + G.profLv('peng') + '</div>';
      h += '<div class="nostove" data-testid="no-stove"><b>' + CX.needStove + '</b><span>' + (ST.src === 'pack' ? CX.needFire + '。' : CX.noStoveHint + '。') + '</span></div>';
      h += cookCard(S, 638, 20);
    }
    h += '</div>';
    h += '<div class="logbox" style="top:592px;height:110px" data-testid="log">' + logLines(S, 6) + '</div>';
    return h;
  }

  // ---------- 地城 ----------
  function sceneDungeon(S) {
    return DUNX.sceneHtml(S, { logLines, scn, extra: rumorChips(S) + (DYNX ? DYNX.nearHtml(S, 'dg') : '') + (GVX ? GVX.dungeonHtml(S) : '') + (STX ? STX.spotHtml(S) : ''), explore: exploreBtn(S) }); // DEV-DUN：地城一律新制（js/ui_dun.js）
  }

  // ---------- 戰鬥 ----------
  const INTENT = { atk: ['⚔ 攻擊', ''], heavy: ['✕ 重擊', 'heavy'], bleed: ['撕咬・流血', ''], poison: ['毒咬・下毒', 'poison'], drain: ['吸血', 'poison'], corrupt: ['紅霧・侵蝕', 'heavy'], spell: ['✦ 施術', 'heavy'] }; // DEV-MAGIC-e：spell 施術
  function intentHtml(e, stun) {
    const it = e.intent; if (!it) return '';
    if (stun) return '<div class="intent guard">措手不及</div>';
    if (e.sb || e.stag > 0) return '<div class="intent guard">失衡：還沒站穩</div>';
    if (it.k === 'charge') return '<div class="intent charge" title="蓄力：下一次出手必為重擊">蓄力：將重擊</div>';
    if (it.k === 'chant') return '<div class="intent charge" title="吟唱：下一次出手必為施術；打得斷">○ 吟唱：將施術</div>'; // DEV-MAGIC-e
    if (it.k === 'guard') return '<div class="intent guard">◆ 防禦 +6</div>';
    const I = INTENT[it.k] || INTENT.atk;
    return '<div class="intent ' + I[1] + '">' + I[0] + ' ' + it.range[0] + '–' + it.range[1] + '</div>';
  }
  function estat(e) {
    const a = [];
    if (e.bleed > 0) a.push(['st_bleed', '血', '流血 ' + e.bleed]); if (e.poison > 0) a.push(['st_poison', '毒', '中毒 ' + e.poison]);
    if (e.brk > 0) a.push(['st_break', '破', '破甲 ' + e.brk]); if (e.sb || e.stag > 0) a.push(['st_stagger', '衡', '失衡']);
    if (e.guard > 0) a.push(['st_guard', '防', '防禦中']); if (e.charged) a.push(['st_charge', '蓄', '蓄力']);
    if (e.raged) a.push(['', '怒', '狂怒：傷害提高']);
    const n = e.b < 0 ? lagTxt(e.b, AT.vOf(e.spd)) : ''; // DEV-ATB-2：條在 0 以下＝後搖，顯示剩幾息（§8.0.3 第 4 點）
    return a.map((x) => '<span class="stc" title="' + x[2] + '">' + ico(x[0], x[1], 16) + '</span>').join('') + (n ? '<span class="stc lag" data-testid="lag-' + e.idx + '" title="還要多等 ' + n + ' 息才開始跑">搖' + n + '</span>' : '');
  }
  // ---------- DEV-ATB-2 出手順序列（SPEC-ATB 重啟對照 R.3）的共用：意圖記號、預演狀態、後搖幾息（8 格本身已由 DEV-ATB-UI 換成軌道） ----------
  const AT = window.SHL_ATB;
  const IMARK = { atk: ['●', '攻擊'], heavy: ['▲', '重擊'], bleed: ['◆', '流血'], poison: ['■', '下毒'], drain: ['◐', '吸血'], corrupt: ['★', '侵蝕'], charge: ['△', '蓄力'], guard: ['□', '防禦'], chant: ['○', '吟唱'], spell: ['✦', '施術'] }; // §10.1 記號不靠顏色；chant、spell：DEV-MAGIC-e
  let orderPeek = null; // 預演中的行動（null＝沒有預演）
  // 後搖剩幾息 N＝(−b)÷(10×v)：N<1 進位到 0.1、N≥1 進位到 0.5（§8.0.3 第 4 點）
  function lagTxt(b, v) { const n = -b / (10 * v); return String(n < 1 ? Math.ceil(n * 10 - 1e-9) / 10 : Math.ceil(n * 2 - 1e-9) / 2); }
  // ---------- DEV-ATB-UI 行動軌道（2026-11-30 製作人試玩後改回跑道，取代 DEV-ATB-2 的 8 格順序列；SPEC-ATB R.3.1） ----------
  // 一條橫向軌道，右端是出手點；每個單位一個頭像，位置＝自己的條 b（夾到 −50…100；0 以左是收招區，比 −50 更低釘在左端加「«」）。
  // 軌道只表示遠近；下面一行「接下來」是 §8.1 推演到你下一次出手為止的順序（這一手之後、輪回你之前誰會先出手）。
  const TX0 = 36, TX1 = 428; // b −50 與 100 的頭像中心（軌道寬 440；左邊留兩格給疊放往後推）
  const trkX = (b) => TX0 + ((Math.min(100, Math.max(-50, b)) + 50) / 150) * (TX1 - TX0);
  // 疊放：照出手先後擺（先擺的在上層）；兩道上下錯開（不重疊），兩道都擠就往後（左）推 12px，頭像露出一半以上
  function trkLay(us) {
    const put = [];
    us.forEach((u, r) => {
      let x = trkX(u.b), lane = [0, 1].find((l) => !put.some((p) => p.lane === l && Math.abs(p.x - x) < 22));
      if (lane === undefined) {
        lane = put.filter((p) => p.lane === 0).length <= put.filter((p) => p.lane === 1).length ? 0 : 1;
        while (put.some((p) => p.lane === lane && Math.abs(p.x - x) < 12)) x -= 12;
      }
      put.push({ u, x, lane, z: us.length - r });
    });
    return put;
  }
  const trkPos = (p) => 'left:' + (p.x - 11).toFixed(1) + 'px;top:' + p.lane * 22 + 'px;z-index:' + p.z;
  // 單位的行動條：條在 0 以上＝金色填到 b%；0 以下＝還在收招，紅色斜紋剩 −b%（收完歸零才開始填金）
  const barW = (b) => (b < 0 ? Math.min(100, -b) : Math.min(100, b)).toFixed(1);
  const barHtml = (cls, b, tid) => '<div class="' + cls + (b < 0 ? ' lag' : b >= 100 ? ' full' : '') + '" title="行動條：' + (b < 0 ? '還在收招' : '滿了就出手') + '" data-testid="' + tid + '"><i style="width:' + barW(b) + '%"></i></div>';
  function setBar(el, b) { if (!el) return; el.classList.toggle('lag', b < 0); el.classList.toggle('full', b >= 100); el.firstChild.style.width = barW(b) + '%'; }
  function trackHtml(S, peek) {
    const c = S.combat, ord = G.combatOrder(peek || undefined), face = 'pl_' + S.origin;
    const yi = ord.findIndex((o, k) => k > 0 && o.who === 'you'); // 你的下一次出手
    const first = {}; ord.forEach((o, k) => { if (!(o.who in first)) first[o.who] = k; });
    const rk = (u) => (u.who in first ? first[u.who] : 99);
    const us = [{ who: 'you', b: c.atb.you.b }].concat(c.enemies.filter((e) => e.hp > 0).map((e) => ({ who: e.idx, b: e.b }))).sort((a, b) => rk(a) - rk(b) || b.b - a.b);
    if (peek) us.push({ who: 'ghost', b: G.handB(peek) }); // 預演：出這一招之後你落在哪
    const when = (w) => (w in first ? '約 ' + (ord[first[w]].t / 10).toFixed(1) + ' 息後出手' : '八手之後才出手');
    const av = (p) => {
      const u = p.u, cls = (u.b < 0 ? ' lag' : '') + (u.b >= 100 ? ' now' : ''), far = u.b < -50 ? '<span class="ofar">«</span>' : ''; // 「«」放進編號小章，疊放時不壓到後面那隻的意圖記號
      if (u.who === 'ghost') return '<div class="tav you ghost" data-testid="trk-ghost" data-b="' + u.b + '" style="' + trkPos(p) + '">' + (IC.has(face) ? ico(face, '', 18) : '<span class="gl">你</span>') + '</div>';
      if (u.who === 'you') return '<div class="tav you' + cls + '" data-ono="you" tabindex="0" data-desc="' + (first.you === 0 ? '你：行動條滿了，現在輪到你出手' : '你：' + (u.b < 0 ? '還在收招' : '行動條 ' + Math.round(u.b) + '／100') + '・' + when('you')) + '" data-testid="trk-you" data-b="' + u.b + '" style="' + trkPos(p) + '">' + (IC.has(face) ? ico(face, '', 18) : '<span class="gl">你</span>') + '</div>';
      const e = c.enemies[u.who], E = D.ENEMIES[e.id], it = e.intent && IMARK[e.intent.k];
      const d = e.name + '（' + (u.who + 1) + ' 號）：' + (u.b < 0 ? '還在收招，搖 ' + lagTxt(u.b, AT.vOf(e.spd)) + ' 息' : '行動條 ' + Math.round(u.b) + '／100') + '・' + when(u.who) + (it ? '・意圖' + it[1] + (e.intent.range ? ' ' + e.intent.range.join('–') : '') : '');
      return '<div class="tav' + (E.boss ? ' boss' : '') + cls + '" data-ono="' + u.who + '" tabindex="0" data-desc="' + d + '" data-testid="trk-' + u.who + '" data-b="' + u.b + '" style="' + trkPos(p) + '">' + ico(E.ic || e.id, e.g, 20) + '<span class="ono">' + far + (u.who + 1) + '</span>' + (it ? '<span class="oi' + (e.intent.k === 'heavy' ? ' heavy' : '') + '">' + it[0] + '</span>' : '') + '</div>';
    };
    // 「接下來」：你這一手之後到輪回你為止；敵人第一次出現的那一項帶意圖記號；超過 7 項時前 6 項、「…」、你
    const ent = (k) => {
      const o = ord[k]; if (o.who === 'you') return '<span class="nx you" data-ono="you" data-testid="next-' + k + '">你</span>';
      const e = c.enemies[o.who], it = o.intent && IMARK[o.intent.k];
      return '<span class="nx" data-ono="' + o.who + '" data-testid="next-' + k + '"><b class="nb">' + o.no + '</b>' + e.name + (it ? '<i class="oi' + (o.intent.k === 'heavy' ? ' heavy' : '') + '">' + it[0] + '</i>' : '') + '</span>';
    };
    const ks = []; for (let k = ord[0] && ord[0].who === 'you' ? 1 : 0; k <= (yi < 0 ? ord.length - 1 : yi); k++) ks.push(k);
    const nx = (ks.length > 7 ? ks.slice(0, 6).concat([-1, ks[ks.length - 1]]) : ks).map((k) => (k < 0 ? '<span class="nell">…</span>' : ent(k))).join('<span class="nar">→</span>');
    return '<div class="ctrack' + (peek ? ' peek' : '') + '" data-testid="track"><div class="trail"><i class="tz lagz" title="收招區" style="left:' + TX0 + 'px;width:' + (trkX(0) - TX0).toFixed(1) + 'px"></i><i class="tz runz" style="left:' + trkX(0).toFixed(1) + 'px;width:' + (TX1 - trkX(0)).toFixed(1) + 'px"></i><i class="tgo" title="出手點" style="left:' + (TX1 - 1) + 'px"></i>'
      + trkLay(us).map(av).join('') + '</div><div class="tnext" data-testid="next"><span class="tlab">' + (peek ? '預演' : '接下來') + '</span>' + nx + '</div></div>';
  }
  // 演出（fx 開）：軌道上的頭像與各單位的行動條跑到這一刻的位置，CSS transition 帶動畫；fx=0 不經過這裡，直接畫終點
  function trkMove(stage, s) {
    const T = stage.querySelector('.ctrack'); if (T) T.classList.add('run'); // 跑的時候藏起預演的影子、淡掉上一手的「接下來」
    const us = [{ who: 'you', b: s.you }].concat(s.foes.map((b, i) => ({ who: i, b })).filter((u) => u.b !== null)).sort((a, b) => b.b - a.b);
    trkLay(us).forEach((p) => { const el = stage.querySelector('[data-testid="trk-' + p.u.who + '"]'); if (!el) return; el.setAttribute('style', trkPos(p)); el.classList.toggle('lag', p.u.b < 0); el.classList.toggle('now', p.u.b >= 100); });
    s.foes.forEach((b, i) => { if (b === null) { const el = stage.querySelector('[data-testid="trk-' + i + '"]'); if (el) el.style.opacity = '0'; } else setBar(stage.querySelector('[data-testid="eatb-' + i + '"]'), b); });
    setBar(stage.querySelector('[data-testid=patb]'), s.you);
  }
  // 滑過或聚焦：軌道上的頭像、「接下來」的一項與舞台上同一隻（或你的狀態牌）一起高亮；滑過或聚焦行動列的一招＝預演
  function orderHover(t) {
    const S = G.state; if (!S || !S.combat || fxBusy || !t || !t.closest) return; // 演出中畫面還停在上一手，不動軌道
    const k = t.closest('[data-ono]'), v = k ? k.getAttribute('data-ono') : null;
    $C.querySelectorAll('.hl').forEach((x) => { if (x.getAttribute('data-ono') !== v) x.classList.remove('hl'); });
    if (v !== null) $C.querySelectorAll('[data-ono="' + v + '"]').forEach((x) => x.classList.add('hl'));
    const a = t.closest('.abar .act'), av = a && !a.disabled && !a.classList.contains('locked') ? a.getAttribute('data-v') : null;
    const p = !a ? null : a.getAttribute('data-a') === 'retreatOpen' ? (a.disabled ? null : 'retreat') : av && (av.startsWith('item:') ? (G.quickItem(av.slice(5)) ? 'quick' : 'item') : av); // DEV-FIX-PLAY：速效藥的預演不耗這一手
    if (p === orderPeek) return;
    orderPeek = p; const el = $C.querySelector('[data-testid=track]'); if (el) el.outerHTML = trackHtml(S, p);
  }
  function combatBg(ctx) {
    if (ctx.type === 'event' && !ctx.label) return scn('road'); // DEV-FIX-PLAY：鬥坑、比武有 label，照所在地點找現成的圖
    if (ctx.label && SC.has('town_' + ctx.node)) return scn('town_' + ctx.node);
    return wildBg(ctx.node) ? scn(wildBg(ctx.node)) : SC.has('dg_' + ctx.node) ? scn('dg_' + ctx.node) : scn('road');
  }
  function sceneCombat(S) {
    const c = S.combat;
    const ctx = c.ctx; const N = D.NODES[ctx.node];
    const where = ctx.label ? N.name + '・' + ctx.label : ctx.type === 'hunt' ? N.name + '・狩獵' : ctx.type === 'event' ? '旅途遇襲' : ctx.type === 'rumor' ? N.name + '・傳聞現場' : N.name + '・遇襲';
    let h = '<div class="cstage' + combatBg(ctx) + '" data-testid="combat"><div class="cshade"></div><div class="cflash"></div>';
    h += '<div class="chead"><span class="pill" style="left:0;top:0">' + where + '</span>';
    orderPeek = null; h += trackHtml(S, null);
    h += '<span class="pill" style="right:0;top:0;left:auto" data-testid="round">第 ' + c.round + ' 手</span></div>';
    const n = c.enemies.length;
    c.enemies.forEach((e, i) => {
      const x = n === 1 ? 298 : n === 2 ? (i === 0 ? 150 : 446) : n === 3 ? 50 + i * 248 : i * 199; // DEV-DYN：強攻匪窩最多 4 名，三四名時並排不重疊
      const dead = e.hp <= 0; const E = D.ENEMIES[e.id];
      h += '<div class="enemy' + (dead ? ' dead' : '') + (i === c.target && !dead ? ' tgt' : '') + (E.boss ? ' boss' : '') + '" data-a="target" data-v="' + i + '" data-max="' + e.max + '" data-ono="' + i + '" data-testid="enemy-' + i + '" style="left:' + x + 'px">';
      h += '<div class="ename"><span class="eno">' + (i + 1) + '</span>' + e.name + '</div><div class="ehp"><i style="width:' + (Math.max(0, e.hp / e.max) * 100).toFixed(1) + '%"></i></div>' + (dead ? '' : barHtml('eatb', e.b, 'eatb-' + i)) + '<div class="ehpn">' + Math.max(0, e.hp) + '/' + e.max + '</div><div class="est">' + (dead ? '' : estat(e)) + '</div>';
      if (!dead) h += '<div data-testid="intent-' + i + '">' + intentHtml(e, !e.sb && e.b < 0) + '</div>';
      h += '<div class="body">' + ico(E.ic || e.id, e.g, 192) + '</div>';
      h += '</div>';
    });
    // 自己的狀態牌：生命、疲累、身上的異常
    const mh = G.maxHp(); const face = 'pl_' + S.origin;
    const pst = [];
    if (c.bleed > 0) pst.push(['st_bleed', '血', '流血 ' + c.bleed]); if (c.poison > 0) pst.push(['st_poison', '毒', '中毒 ' + c.poison]);
    if (S.corrupt > 0) pst.push(['st_corrupt', '蝕', '侵蝕 ' + S.corrupt]); if (c.oil) pst.push(['poison_oil', '油', '兵刃淬毒']);
    if (c.next > 1) pst.push(['st_evade', '遊', '下一擊 +30%']);
    h += '<div class="plate" data-ono="you" data-max="' + mh + '" data-testid="plate"><div class="pface">' + (IC.has(face) ? ico(face, '', 48) : '<span class="gl">你</span>') + '</div><div class="pbars"><div class="php"><i style="width:' + (Math.max(0, S.hp / mh) * 100).toFixed(1) + '%"></i></div><span class="phpn">' + Math.max(0, S.hp) + '/' + mh + '</span>' + (MGX && MGX.qiOn() ? '<div class="pqi" data-testid="pqi" title="氣 ' + MGX.qiBar().n + '/' + MGX.qiBar().m + '"><i style="width:' + MGX.qiBar().pct.toFixed(1) + '%"></i></div>' : '') + '<div class="pfat"><i style="width:' + S.fat + '%"></i></div><span class="pfatn">疲 ' + S.fat + '</span>' + barHtml('patb', c.atb.you.b, 'patb') + '</div><div class="pst">' + pst.map((x) => '<span class="stc" title="' + x[2] + '">' + ico(x[0], x[1], 16) + '</span>').join('') + '</div></div>';
    h += '</div>';
    // 說明列／棄物撤退確認條
    if (c.retreatOpen) {
      const dw = G.selWt(); const p0 = G.retreatChance(0), p1 = G.retreatChance(dw);
      const m0 = G.loadBand().mult, m1 = G.loadBand(G.totalWt() - dw).mult;
      h += '<div class="rbar" data-testid="retreat-bar"><span class="rt">棄物撤退</span><div class="ritems">';
      S.pack.forEach((it, i) => { if (!it) return; h += '<div class="cell' + (S.retreatSel.includes(i) ? ' drop' : '') + '" data-a="toggleDrop" data-v="' + i + '" data-testid="drop-' + i + '">' + ico(G.itemIcon(it), G.itemGlyph(it), 24) + (it.k !== 'eq' && it.n > 1 ? '<span class="n">' + it.n + '</span>' : '') + '</div>'; });
      h += '</div><div class="rp"><b data-testid="retreat-rate">撤退率 ' + Math.round(p0 * 100) + '% → ' + Math.round(p1 * 100) + '%</b><span>' + TX.map.speed + ' ×' + m0.toFixed(2) + ' → ×' + m1.toFixed(2) + '・丟下的落在地面</span></div>';
      h += '<button class="btn redb" data-a="retreatGo" data-testid="btn-retreat-confirm">確認撤退</button><button class="btn" data-a="retreatClose">取消</button></div>';
    } else {
      h += '<div class="chint" id="adesc" data-testid="adesc">滑過行動看說明與預演。點敵人或按 Shift＋數字換目標。招式會增加疲累。也可以直接點左邊人形上的武器出手。</div>';
    }
    // 行動列：武器、招式、技能、防禦、道具都在這裡
    const A = G.combatActions();
    h += '<div class="abar" data-testid="abar">';
    A.forEach((a, i) => {
      const key = i < 9 ? String(i + 1) : '';
      h += '<button class="act k-' + a.kind + (a.locked ? ' locked' : '') + '" data-a="cdo" data-v="' + a.id + '" data-desc="' + esc(a.name + '：' + a.desc) + '" data-testid="act-' + a.id.replace(':', '-') + '" ' + (a.disabled ? 'disabled' : '') + '><span class="k">' + key + '</span>' + ico(a.ic, a.g, 30) + '<span class="an">' + (a.locked ? a.lockText : a.name) + '</span>' + (a.cd > 0 ? '<span class="cd">' + a.cd + '</span>' : '') + (a.n ? '<span class="c">×' + a.n + '</span>' : a.qi ? '<span class="c qi">' + a.qi + '</span>' : a.cost ? '<span class="c ft">+' + a.cost + '</span>' : '') + '</button>';
    });
    h += '<button class="act retreat" data-a="retreatOpen" data-desc="棄物撤退：勾選要丟下的東西，丟得越重越容易脫身。目前撤退率 ' + Math.round(G.retreatChance(0) * 100) + '%。" data-testid="act-retreat"' + (c.ctx.noRetreat ? ' disabled' : '') + '><span class="k">R</span>' + ico('a_retreat', '撤', 30) + '<span class="an">撤退</span></button>';
    h += '</div>';
    h += '<div class="logbox" style="top:588px;height:114px" data-testid="log">' + logLines(S, 6) + '</div>';
    return h;
  }
  function backdrop(S) { return '<div class="backdrop' + (wildBg(S.loc) ? scn(wildBg(S.loc)) : SC.has('dg_' + S.loc) ? scn('dg_' + S.loc) : scn('road')) + '"><div class="cshade"></div></div>'; }
  function sceneLoot(S) {
    const L = S.loot;
    let h = backdrop(S) + '<div class="panel" style="left:198px;top:120px;width:400px" data-testid="loot"><h2>' + L.title + '</h2>';
    if (L.silver) h += '<div class="pl gold">銀兩 +' + L.silver + '</div>';
    L.items.forEach((t) => (h += '<div class="pl">■ ' + esc(t) + '</div>'));
    if (!L.items.length && !L.silver) h += '<div class="pl sub">一無所獲。</div>';
    if (L.grounded) h += '<div class="pl red">行囊放不下，部分落在左欄「地面」。</div>';
    h += '<button class="btn dark" style="margin-top:14px;width:120px;height:36px" data-a="lootDone" data-testid="btn-loot-done">繼續</button></div>';
    h += '<div class="logbox" style="top:610px;height:92px" data-testid="log">' + logLines(S, 5) + '</div>';
    return h;
  }
  function sceneEvent(S) {
    const ev = S.event; const E = ev.dyn || D.EVENTS.find((x) => x.id === ev.id);
    let h = backdrop(S) + '<div class="panel" style="left:148px;top:100px;width:500px" data-testid="event"><div class="sub">' + (ev.dyn && !ev.road ? D.NODES[ev.dest].name : '旅途事件・往' + D.NODES[ev.dest].name) + '</div><h2>' + esc(E.title) + '</h2><div class="pl">' + esc(E.text) + '</div>';
    if (!ev.result) E.opts.forEach((o) => (h += '<button class="evopt' + (o.off ? ' dis' : '') + '" data-a="evopt" data-v="' + o.k + '" data-testid="ev-' + o.k + '"' + (o.off ? ' disabled' : '') + '>' + o.label + '<span>' + o.note + '</span></button>')); // DEV-DYN：o.off＝暫時不能選
    else h += '<div class="pl res">' + esc(ev.result) + '</div><button class="btn dark" style="margin-top:12px;width:120px;height:36px" data-a="evdone" data-testid="btn-ev-done">' + (ev.dyn && !ev.road ? '繼續' : '繼續上路') + '</button>';
    h += '</div><div class="logbox" style="top:610px;height:92px" data-testid="log">' + logLines(S, 5) + '</div>';
    return h;
  }
  function sceneDead(S) {
    const d = S.dead;
    const quote = d.guide && d.guide.quote ? d.guide.quote : d.codex >= 10 ? '他撿了一路的碎片，沒來得及拼起來。' : d.rumors > 1 ? '聽信了太多傳聞，最後自己也成了傳聞。' : d.kills > 5 ? '刀下亡魂不少，終究也成了荒野一縷。' : d.gathers > 6 ? '識得百草，卻沒能醫好自己。' : '山海路遠，此生只走到這裡。';
    // UI-01 §4：墓題「{全名}之墓」；副標「平民出身」四字固定（善惡段、所屬、終局三種寫法不在本包）
    let h = '<div class="epitaph" data-testid="epitaph"><div class="sub">墓誌銘</div><h1 data-testid="epitaph-title">' + esc(d.name) + '之墓</h1><div class="ep-sub" data-testid="epitaph-sub">' + (d.ident ? [d.ident.main, d.ident.guild].filter(Boolean).map((x) => esc(x) + '・').join('') : '') + '平民出身・享年 ' + d.age + '・卒於' + d.when + '・' + d.where + '</div>';
    h += '<div class="ep-line">死因：<b>' + esc(d.cause) + '</b></div>';
    if (FEELX) h += FEELX.deathHtml(S); // DEV-FEEL：餓死、凍死、力竭時列死前的警示與最後一次吃東西
    if (d.epitaph && d.epitaph.graveReason === 'yz_grudge') h += '<div class="ep-line" data-testid="epitaph-yz">' + D.GRAVE_STR.noGrave + '</div>'; // DEV-GRAVE
    if (d.epitaph && D.EVIL_STR) ['renluSold', 'rescued'].forEach((k) => { if (d.epitaph[k] >= 1) h += '<div class="ep-line" data-testid="epitaph-' + k + '">' + tx(D.EVIL_STR[k === 'renluSold' ? 'epiSold' : 'epiRescued'], { n: d.epitaph[k] }) + '</div>'; }); // DEV-EVIL-a：經手、救回（SPEC-EVIL 10.4）
    h += '<div class="ep-line">行走 ' + d.hours + ' 小時，歷 ' + d.days + ' 日（' + d.date + '）</div>';
    h += '<div class="ep-line">擊殺 ' + d.kills + '・採集 ' + d.gathers + '・製作 ' + d.crafts + '・委託 ' + d.bounties + '・傳聞 ' + d.rumors + '</div>';
    h += '<div class="ep-line">探得 ' + d.finds + ' 處・見聞 ' + d.codex + '/' + Object.keys(G.LORE().CODEX).length + (d.rep ? '・' + d.rep : '') + '</div>';
    if (d.fame && (d.fame.top[1] >= D.FAME.TIERS[1][0] || d.fame.title)) { const fm = d.fame, ST = D.FAME_STR; h += '<div class="ep-line" data-testid="epitaph-fame">' + [tx(ST.epi, { line: D.FAME.NAMES[fm.top[0]], tier: D.FAME.TIERS[FMX ? FMX.tierOfV(fm.top[1]) : 1][1], v: Math.round(fm.top[1]) }), fm.title ? tx(ST.epiTitle, { title: esc(fm.title) }) : '', fm.repute ? tx(ST.epiRepute, { name: D.FAME.REPUTE.find((r) => r.id === fm.repute).name }) : ''].filter(Boolean).join('・') + '</div>'; } // DEV-FAME-a 9.3
    if (d.fame && d.fame.works) h += '<div class="ep-line" data-testid="epitaph-works">' + tx(D.FAME_STR.epiWorks, { n: d.fame.works }) + (d.fame.best ? '・' + tx(D.FAME_STR.epiBest, { name: esc(d.fame.best) }) : '') + '</div>'; // DEV-FAME-b 7.4⑤
    if (d.wu) h += '<div class="ep-line" data-testid="epitaph-wu">' + esc(d.wu) + '</div>'; // DEV-MAGIC-d
    if (d.ident && d.ident.held) h += '<div class="ep-line" data-testid="epitaph-held">' + esc(d.ident.held) + '</div>'; // DEV-NPC-B3：曾任百夫長、窯首
    if (d.guide && d.guide.lines) h += '<div class="ep-line" data-testid="epitaph-path">' + esc(tx(D.GUIDE.NOW_STR.epi, { lines: d.guide.lines })) + '</div>'; // DEV-GUIDE-b 3.6
    h += '<div class="ep-line">' + d.attrs + '</div>';
    h += '<div class="ep-line">所長：' + d.profs + '</div>';
    h += '<div class="ep-line">所習：' + (d.skills.length ? d.skills.join('、') : '無') + '・最多銀兩 ' + d.maxSilver + '</div>';
    h += '<div class="ep-quote">「' + quote + '」</div>';
    h += '<div class="sub">純永久死亡：此生存檔已刪除。</div>';
    h += '<button class="btn dark" data-a="restart" data-testid="btn-restart">一鍵重開</button></div>';
    return h;
  }
  // DEV-CRAFT：藥典（見聞錄新分類；圖鑑資料由引擎整理）
  function dexTabName(sk) { const X = G.Craft.dex(sk || 'yao'); return X.name + ' ' + (X.found + X.recKnown) + '/' + (X.all + X.recAll); }
  // DEV-HEAL：圖譜的來源（craft_data 的 src 欄；行會教的寫「懸壺社社徒」）
  function dexSrc(R) {
    const s = R.src || {}, out = [];
    if (s.start) out.push('開局會');
    if (s.guild) { const RR = D.ROUTES && D.ROUTES[s.guild]; const WF = window.SHL_WORLD && SHL_WORLD.FACTIONS[s.guild]; out.push(RR ? (RR.short || s.guild) + (RR.ranks[s.rank || 0] || '') + '教' : WF ? WF.name + '教' : '行會教'); } // DEV-FIX-PLAY：不在 ROUTES 的行會（酒肆行）用勢力名，不露 id
    if (s.learn && R.grade !== 'gu') out.push('自己悟出');
    if (s.black) out.push('鬼市');
    if (s.pages) out.push('殘頁 ' + s.pages + ' 頁');
    return out.join('、');
  }
  // DEV-CRAFT2：每種生活技能一頁圖鑑（藥典、食單、兵譜）
  function dexBody(S, sk) {
    sk = sk || 'yao';
    const CRA = G.Craft, X = CRA.dex(sk), T = CRA.K(sk);
    let h = '<p class="sub" data-testid="dex-sum">認出的' + T.propWord + ' ' + X.found + '/' + X.all + '・會的圖譜 ' + X.recKnown + '/' + X.recAll + '（悟出 ' + X.learned + '）' + (T.noTaste ? '。' + T.verb + '過就會記進來。' : '・嚐過 ' + X.tastes + ' 口' + (T.volatile ? '・炸爐 ' + X.blasts + ' 次' : '') + '。' + T.verb + '過、嚐一口都會記進來。') + '</p>'; // DEV-CRAFT2：沒有嚐、沒有炸爐的技能不寫
    h += '<h3>材料</h3><div class="dexg" data-testid="dex-mats">';
    X.mats.forEach((m) => { h += '<div class="dexm" data-testid="dex-mat-' + m.k + '">' + ico(m.k, (D.ITEMS[m.k] || {}).g, 24) + '<b>' + esc(m.name) + '</b><span>' + m.props.map((p) => (p.known ? p.name + ' ' + p.v : '？')).join('・') + '</span></div>'; });
    h += '</div><h3>圖譜</h3><div class="dexg" data-testid="dex-recs">';
    X.recs.forEach((r) => { h += '<div class="dexr' + (r.known ? '' : ' unk') + '" data-testid="dex-rec-' + r.R.id + '"><b>' + (r.known ? esc(r.R.name) : '？？？') + '<i class="rg rg-' + r.R.grade + '">' + r.grade + '</i>' + (r.learned ? '<i class="rg rg-learn">悟出</i>' : '') + '</b><span>' + (r.known ? esc(CRA.condText(sk, r.R) + '・' + r.R.eff) : r.R.grade === 'gu' ? '只有殘頁拼得出來' : r.R.src && r.R.src.teach ? '在' + (r.R.src.teach.at ? r.R.src.teach.at.map((b) => D.BUILDINGS[b].name).join('、') : { inn: '客棧', smith: '鐵鋪' }[r.R.src.teach.type] || '店裡') + '學' : r.R.src && r.R.src.learn === false ? '要人教' : '還沒悟出') + '</span>' + (dexSrc(r.R) ? '<span class="dexsrc" data-testid="dex-src-' + r.R.id + '">來源：' + esc(dexSrc(r.R)) + '</span>' : '') + '</div>'; });
    h += '</div><h3>做過的成品</h3><div class="dexg" data-testid="dex-made">';
    if (!X.made.length) h += '<p class="sub">還沒' + T.verb + '過東西。</p>';
    X.made.forEach((m) => { h += '<div class="dexm"><b class="g-' + m.best + '">' + esc(m.name) + '</b><span>×' + m.n + '・最好 ' + D.RARITY[m.best].name + (m.named ? '' : '・無名') + '</span></div>'; });
    return h + '</div>';
  }
  function overlay(S) {
    if (window.SHL_BENCH && window.SHL_BENCH.on(S)) return window.SHL_BENCH.html(S, { ico, pos }); // DEV-UI2-b：藥爐改成中欄整頁的工作台（?bp=0 照舊浮層）
    if (BPX && BPX.ovHtml(S)) return BPX.ovHtml(S); // DEV-UI2-d：在建築裡，行會、官府畫成建築面板的子頁（?bp=0、bp=flat 照舊浮層）
    let h = '<div class="overlay" data-testid="overlay-' + S.overlay + '"><button class="btn close" data-a="overlay" data-v="' + S.overlay + '">關閉</button>';
    if (S.overlay === 'furnace') {
      h += furnaceOverlay(S);
    } else if (G.craftSkOf(S.overlay)) {
      h += craftOverlay(S, G.craftSkOf(S.overlay)); // DEV-CRAFT2：烹食、打造
    } else if (S.overlay === 'log') {
      h += '<h2>日誌</h2><div class="olog">' + S.log.slice().reverse().map((l) => '<div class="' + l.cls + '">' + G.fmtClock(l.t) + '・第 ' + G.dayOf(l.t) + ' 日　' + esc(l.text) + '</div>').join('') + '</div>';
    } else if (S.overlay === 'journal') {
      const tab = S.journalTab || 'quest'; const day = G.dayOf(S.t); const L = G.LORE(); const dexOn = /^dex/.test(tab); // DEV-GUIDE-a：藥典、食單、兵譜、皮譜、符譜併成一頁「圖譜」（dex＝藥典、dex_<技能>＝其他）
      h += '<h2>記事</h2><div class="jtabs">' + [['quest', '委託 ' + G.activeQuests().length], ['rumor', '傳聞 ' + S.rumors.length]].concat(GDX ? [['way', GDX.tabName()]] : []).concat([['codex', '見聞錄 ' + S.codex.length + '/' + Object.keys(L.CODEX).length], ['dex', '圖譜']]).concat(SKX ? [['sick', SKX.tabName()]] : []).concat(NPX ? [['npc', NPX.tabName()]] : []).concat(FVX ? [['favor', FVX.tabName()]] : []).map(([k, n]) => '<button class="' + (tab === k || (k === 'dex' && dexOn) ? 'on' : '') + '" data-a="journal" data-v="' + k + '" data-testid="jtab-' + k + '">' + n + '</button>').join('') + '</div><div class="jbody">';
      if (tab === 'quest') {
        const list = G.activeQuests();
        if (!list.length) h += '<p class="sub">手上沒有委託。到城鎮的委託板接榜，或和街上的人聊聊。</p>';
        list.forEach((q) => (h += '<div class="jrow' + (q.status === 'done' ? ' done' : '') + '">' + ico(q.ic, q.g, 32) + '<div><b>' + q.title + '</b>　<span class="gold">' + G.questReward(q) + ' 兩</span>' + (q.status === 'done' ? '　<span class="jade">已達成，回去交付</span>' : '') + '<p>' + G.questWhere(q) + '・發自' + D.NODES[q.town].name + (q.giver ? '的' + D.NPCS[q.giver].name : '') + '・' + (q.due ? '第 ' + q.due + ' 日前（剩 ' + Math.max(0, q.due - day) + ' 天）' : '長期') + (q.kind === 'kill' || q.kind === 'tide' || q.kind === 'clear' ? '・進度 ' + q.prog + '/' + q.need : q.kind === 'collect' ? '・持有 ' + G.countItem(q.item) + '/' + q.need : '') + '</p></div></div>'));
      } else if (tab === 'rumor') {
        if (!S.rumors.length) h += '<p class="sub">沒有記著的傳聞。客棧每天第一則免費；街上的乞兒一文錢一則。</p>';
        S.rumors.forEach((r) => (h += '<div class="jrow">' + ico(D.NODES[r.node].ic, D.NODES[r.node].g, 32) + '<div><b>【' + D.RUMOR.kinds[r.kind].name + '】' + D.NODES[r.node].name + '</b>　<span class="sub">第 ' + r.day + ' 日聽聞・剩 ' + (D.RUMOR.days - (day - r.day)) + ' 天</span><p>' + esc(r.text) + '</p>' + (r.hint ? '<p class="jade">判斷：' + r.hint + '</p>' : '') + (r.traced ? '<p class="jade">痕跡：' + D.RUMOR.trace[r.truth] + '</p>' : '') + '</div></div>'));
        h += '<p class="sub">傳聞可能屬實、有人盤踞、強敵鎮守、已被取走，或根本是餌。屬實的每過一天有兩成被人取走。</p>';
      } else if (tab === 'way' && GDX) {
        h += GDX.journalHtml(S); // DEV-GUIDE-a：門路頁
      } else if (dexOn) {
        const fu = MGX ? MGX.fuDexHtml() : ''; // 符譜（DEV-MAGIC-c 原本放人物頁）：會任何符譜或有製符熟練才出現
        h += '<div class="dextabs">' + G.Craft.skills().filter((k) => k !== 'fu' || fu).map((k) => { const v = k === 'yao' ? 'dex' : 'dex_' + k; return '<button class="' + (tab === v ? 'on' : '') + '" data-a="journal" data-v="' + v + '" data-testid="jtab-dex_' + k + '">' + dexTabName(k) + '</button>'; }).join('') + '</div>';
        h += tab === 'dex_fu' && fu ? fu : dexBody(S, tab === 'dex' ? null : tab.slice(4));
      } else if (tab === 'sick' && SKX) {
        h += SKX.journalHtml(S); // DEV-SICK：記事的「病」頁
      } else if (tab === 'npc' && NPX) {
        h += (NPX.relHtml ? NPX.relHtml(S) : '') + NPX.journalHtml(S); // DEV-NPC：世間誌；DEV-NPC-B1：人情簿放在同一頁最上面（分頁列已滿，多一個分頁會擠到下一行）
      } else if (tab === 'favor' && FVX) {
        h += (FMX ? FMX.journalHtml(S) : '') + FVX.journalHtml(S); // DEV-FAVOR：記事「地方」頁；DEV-FAME-a：名聲放在同一頁最上面（分頁列已滿）
      } else {
        D.CODEX_CATS.forEach((cat) => {
          const ids = Object.keys(L.CODEX).filter((k) => L.CODEX[k].cat === cat);
          h += '<h3>' + cat + '　<span class="sub">' + ids.filter((k) => S.codex.includes(k)).length + '/' + ids.length + '</span></h3>';
          ids.forEach((k) => { const has = S.codex.includes(k); h += '<div class="cx' + (has ? '' : ' unk') + '"><b>' + (has ? esc(L.CODEX[k].title) : '？？？') + '</b>' + (has ? '<p>' + esc(L.CODEX[k].text).replace(/\n/g, '<br>') + '</p>' : '') + '</div>'; });
        });
      }
      h += '</div>';
    } else if (S.overlay === 'faction') {
      const fs = G.knownFactions(); const all = Object.keys(D.FACTIONS);
      h += '<h2>勢力</h2>' + (WUI ? WUI.factionTabs(S, fs.length) : '');
      if (WUI && WUI.tab() === 'all') h += WUI.factionList(S, { G, D, ico });
      else {
      h += '<div class="jbody">';
      fs.sort((a, b) => G.repOf(b) - G.repOf(a)).forEach((f) => {
        const F = D.FACTIONS[f]; const v = G.repOf(f);
        h += '<div class="fcard" data-testid="fcard-' + f + '"><div class="fic">' + ico(F.ic, F.g, 32) + '</div><div class="fbd"><b>' + F.name + '</b>　<span class="gold">聲望 ' + Math.floor(v) + '</span><p>' + F.desc + '</p><p class="sub">怎麼漲：' + F.how + '</p>';
        h += F.perks.length ? '<div class="fperks">' + F.perks.map((p) => '<span class="' + (v >= p[0] ? 'got' : '') + '">' + p[0] + '　' + p[1] + '</span>').join('') + '</div>' : '<p class="sub">尚無往來。</p>';
        h += '</div></div>';
      });
      if (all.length > fs.length) h += '<p class="sub">還有 ' + (all.length - fs.length) + ' 個勢力你還不知道。多聽、多看、多探查。</p>';
      h += '</div>';
      }
    } else if (S.overlay === 'char') {
      h += '<h2 data-testid="char-title">人物・' + esc(G.fullName()) + '（' + ((RTX && RTX.mainLabel()) || G.identity()) + '・' + G.ageOf(S.t) + ' 歲）</h2><div class="jbody">';
      h += '<div class="cattrs">' + D.ATTRS.map((a) => '<div class="cattr"><b>' + a.name + ' ' + G.attrVal(a.id) + '</b><div class="pb"><i style="width:' + (G.attrProgress(a.id) * 100).toFixed(0) + '%"></i></div><span>' + a.desc + '</span></div>').join('') + '</div>';
      h += '<h3>招式與技能</h3><div class="ctechs">';
      S.skills.forEach((k) => { const K = D.SKILLS[k]; h += '<div class="ctech got">' + ico(K.ic, K.g, 24) + '<div><b>' + K.name + '</b><em>' + (K.active ? '主動' : '被動') + '・' + K.src + '</em><span>' + K.desc + '</span></div></div>'; });
      D.TECHS.forEach((T) => { const P = D.PROFS.find((p) => p.id === T.prof); const got = G.profLv(T.prof) >= T.lv; h += '<div class="ctech' + (got ? ' got' : '') + '">' + ico(T.id, T.g, 24) + '<div><b>' + T.name + '</b><em>' + P.name + ' ' + T.lv + (got ? '・已領悟' : '・目前 ' + G.profLv(T.prof)) + '</em><span>' + T.desc + '</span></div></div>'; });
      h += '</div>' + (MGX ? MGX.charHtml() : '') + '<h3>熟練度</h3><div class="cprofs">'; // DEV-MAGIC-a：會的術
      profGroups().forEach((g) => {
        h += '<div class="cgrp"><h4>' + g.name + '</h4>';
        D.PROFS.filter((p) => p.grp === g.id).forEach((p) => {
          const lv = G.profLv(p.id);
          const perks = Object.keys(p.perks).map(Number).sort((a, b) => a - b).map((t) => '<span class="' + (lv >= t ? 'got' : '') + '">' + t + ' ' + p.perks[t] + '</span>').join('');
          h += '<div class="cprof' + (p.locked ? ' lock' : '') + '"><b>' + p.name + ' ' + (p.locked ? '—' : lv) + '</b><em>' + D.ATTRS.find((a) => a.id === p.attr).name + '・' + p.how + '</em><div class="pb"><i style="width:' + (p.locked ? 0 : G.profProgress(p.id) * 100).toFixed(0) + '%"></i></div>' + perks + '</div>';
        });
        h += '</div>';
      });
      h += '</div></div>';
    } else if (S.overlay === 'peddler' && PDX) {
      h += PDX.overlayHtml(S); // DEV-SICK：流浪商人的貨架
    } else if (S.overlay === 'law' && LAWX) {
      h += LAWX.overlayHtml(S);
    } else if ((S.overlay === 'casino_bj' || S.overlay === 'casino_slot') && CSX) {
      h += CSX.overlayHtml(S); // DEV-CASINO：湊廿一、搖錢匣
    } else if (S.overlay === 'black' && BKX) {
      h += BKX.overlayHtml(S); // DEV-BLACK：黑水帳、偷東西
    } else if (S.overlay === 'pit' && window.SHL_PITUI) {
      h += window.SHL_PITUI.html(S); // DEV-ARENA-b：鬥坑（js/ui_pit.js）
    } else if (S.overlay === 'wuask' && MGX) {
      h += MGX.askHtml(); // DEV-MAGIC-d：禁術的確認框（施術、研讀殘頁）
    } else if (S.overlay === 'route' && RTX) {
      h += RTX.overlayHtml(S); // DEV-ROUTE：入會、差事、升階、退會
    } else if (S.overlay === 'help') {
      h += '<h2>說明（灰盒 v0.3）</h2><div class="jbody">';
      if (D.GUIDE) D.GUIDE.HELP.forEach(([k, t]) => (h += '<p data-testid="help-first"><b>' + k + '</b>：' + t + '</p>')); // DEV-GUIDE-b：說明頁第一屏（SPEC-GUIDE 6.3）
      ['沒有主線，沒有等級。成長分三層：素質（很慢）、熟練度（做什麼長什麼）、裝備。做太簡單的事不會再成長。',
        '地圖：每個地點都能走、都能「探查」。探查會找到見聞（世界觀碎片）、藏物、新的採集點，甚至地圖上原本沒有的地方。',
        '城鎮：點建築進去，裡面有老闆和服務；點路人交談。專門店（鐵匠收礦、藥鋪收藥草、軍需收獸皮）出價比商號高 15%，但只收自己那一類。',
        '戰鬥：行動都在下方那一條。武器招式靠熟練度解鎖，會增加疲累並有冷卻。也可以直接點左邊人形上的武器出手、點盾牌防禦。數字鍵 1–9 對應行動列，Shift＋數字直選第幾號敵人，R 是棄物撤退。上方的出手順序列由左到右是接下來誰出手，滑過一招可以預演。演出中再按一次會直接收尾。',
        '狀態：流血與中毒每息扣血；破甲使護甲歸零；失衡會被打回起點，要多等一會才能再出手；侵蝕來自紅霧，會降低生命上限，客棧歇一夜退一些，傷兵帳能清乾淨。',
        '勢力：完成委託漲破曉軍團聲望；在天星商號買賣漲天星聲望；把見聞回報給鴉衛漲鴉衛聲望。各有門檻好處，左欄下方看得到。',
        '委託有期限。傳聞可能屬實、有人盤踞、強敵鎮守、已被取走，或是餌，而且會過時。獸潮每隔幾天襲擊一座城鎮，不理會有後果。',
        '拖拉：行囊格互換或合併；行囊↔人形槽＝穿脫；拖到「地面」＝丟下；店裡拖到交易欄＝賣、貨架拖進行囊＝買一個。',
        '永久死亡：死亡即刪檔並留下墓誌銘。',
      ].forEach((t) => (h += '<p>' + t + '</p>'));
      h += '</div>';
    } else {
      h += '<h2>選單</h2><p>存檔模式：<b>純永久死亡</b>（城鎮檢查點模式為架構預留，本版不開放）</p><p>存檔位置：瀏覽器 localStorage「' + G.SAVE_KEY + '」，每次行動自動存檔。</p>';
      if (FEELX) h += FEELX.menuHtml(S); // DEV-FEEL：危險行動先提醒的開關
      if (GDX) h += GDX.menuHtml(); // DEV-GUIDE-a：引導三檔（全開／安靜／只留頁）
      if (window.SHL_STAGE) h += window.SHL_STAGE.menuHtml(); // DEV-ART2-b：水墨輿圖開關
      if (window.SHL_STAGE3D) h += window.SHL_STAGE3D.menuHtml(); // DEV-ART3-a：立體場景（試作）開關
      if (window.SHL_TRIP) h += window.SHL_TRIP.menuHtml(); // DEV-ART2-c：趕路演出（完整／快／不演）
      if (window.SHL_BENCH) h += window.SHL_BENCH.menuHtml(); // DEV-UI2-b：製作演出（完整／快／不演）
      h += '<button class="btn" data-a="restartAsk" data-testid="btn-abandon" style="margin-top:12px">放棄此生並重開</button>';
    }
    return h + '</div>';
  }

  // ======================= 等比縮放：整個畫面依視窗大小縮放置中 =======================
  let scale = 1;
  function fit() {
    const w = window.innerWidth, hh = window.innerHeight;
    scale = Math.min(w / 1280, hh / 720);
    if (!(scale > 0)) scale = 1;
    const dx = Math.max(0, (w - 1280 * scale) / 2), dy = Math.max(0, (hh - 720 * scale) / 2);
    $A.style.transform = scale === 1 && !dx && !dy ? 'none' : 'translate(' + dx + 'px,' + dy + 'px) scale(' + scale + ')';
    document.documentElement.style.setProperty('--scale', scale);
  }
  window.addEventListener('resize', fit);
  fit();

  // ======================= 戰鬥演出：依序播放規則層記下的每一筆 =======================
  let fxTimers = []; let fxBusy = false;
  const FX_DELAY = { atb: 280, p_hit: 240, p_miss: 240, e_act: 300, e_hit: 190, e_miss: 190, kill: 40, e_text: 110, p_text: 200, e_heal: 200, e_dot: 260, p_dot: 260, p_heal: 200 };
  const FX_SPRITE = { dao: 'fx_slash', qiang: 'fx_slash', fu: 'fx_blunt', quan: 'fx_blunt', gong: 'fx_arrow' };
  function floatOn(el, text, cls) {
    if (!el) return;
    const f = document.createElement('div'); f.className = 'fnum ' + (cls || ''); f.textContent = text;
    f.style.marginLeft = (Math.random() * 40 - 20).toFixed(0) + 'px';
    el.appendChild(f);
  }
  function pulse(el, cls) { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
  // 全屏閃光預算（呈現層節流，不綁回合結構）：17:26 裁決＋FX-LIST X12——每秒 ≤ 3 次、相鄰間隔 ≥ 400ms（原為 350ms），超過則收。
  // 只決定「這一下要不要亮」，不碰戰鬥規則層（傷害、行動佇列、命中判定都不經過這裡）；被收掉的那次只略過閃光，震動與數字照播。
  // 日後行動條或其他非命中的全屏閃光要沿用時，共用同一個 flashBudget 即可（同一預算、同一計數）。
  // gap 另加約一影格（17ms）餘裕：閃光在下一個繪製影格才真正開播，加餘裕後玩家實際看到的開播間隔仍 ≥ 400ms。
  function makeFlashBudget(opt) {
    const gap = opt.gap + (opt.frameSlack || 0), perSec = opt.perSec; let hist = [];
    return function allow() {
      const now = performance.now();
      hist = hist.filter((t) => now - t < 1000);
      if (hist.length && now - hist[hist.length - 1] < gap) return false;
      if (hist.length >= perSec) return false;
      hist.push(now); return true;
    };
  }
  const flashBudget = makeFlashBudget({ gap: 400, perSec: 3, frameSlack: 17 });
  function flashOnce(stage) {
    if (!flashBudget()) return;
    pulse(stage.querySelector('.cflash'), 'on');
  }
  function setEhp(el, hp) { if (!el) return; const max = +el.getAttribute('data-max') || 1; const bar = el.querySelector('.ehp > i'); const num = el.querySelector('.ehpn'); if (bar) bar.style.width = (Math.max(0, hp / max) * 100).toFixed(1) + '%'; if (num) num.textContent = Math.max(0, hp) + '/' + max; }
  function setPhp(el, hp) { if (!el) return; const max = +el.getAttribute('data-max') || 1; const bar = el.querySelector('.php > i'); const num = el.querySelector('.phpn'); if (bar) bar.style.width = (Math.max(0, hp / max) * 100).toFixed(1) + '%'; if (num) num.textContent = Math.max(0, hp) + '/' + max; }
  function showFx(e) {
    const stage = $C.querySelector('.cstage'); if (!stage) return;
    const en = e.i !== undefined ? stage.querySelector('[data-testid="enemy-' + e.i + '"]') : null;
    const plate = stage.querySelector('.plate');
    switch (e.t) {
      case 'p_hit': {
        pulse(en, 'hit'); setEhp(en, e.hp); floatOn(en, '−' + e.d + (e.crit ? ' 會心' : ''), e.crit ? 'crit' : 'dmg');
        const sp = FX_SPRITE[e.kind] || 'fx_slash';
        if (en && IC.has(sp)) { const s = document.createElement('i'); s.className = 'px fxs ic-' + sp; en.appendChild(s); }
        break;
      }
      case 'p_miss': floatOn(en, '落空', 'miss'); break;
      case 'e_text': floatOn(en, e.text, e.bad ? 'bad' : 'txt'); break;
      case 'e_heal': setEhp(en, e.hp); floatOn(en, '+' + e.d, 'heal'); break;
      case 'e_dot': pulse(en, 'hit'); setEhp(en, e.hp); floatOn(en, '−' + e.d, 'dot'); break;
      case 'e_act': pulse(en, 'lunge'); break;
      case 'e_hit': {
        pulse(stage, e.heavy ? 'shake2' : 'shake'); flashOnce(stage); setPhp(plate, e.php); floatOn(plate, '−' + e.d, e.heavy ? 'crit bad' : 'dmg bad');
        if (IC.has('fx_claw')) { const s = document.createElement('i'); s.className = 'px fxc ic-fx_claw'; stage.appendChild(s); }
        break;
      }
      case 'e_miss': floatOn(plate, '閃過', 'miss'); break;
      case 'p_dot': setPhp(plate, e.php); floatOn(plate, '−' + e.d, 'dot'); break;
      case 'p_heal': setPhp(plate, e.php); floatOn(plate, '+' + e.d, 'heal'); break;
      case 'p_text': floatOn(plate, e.text, e.bad ? 'bad' : 'txt'); break;
      case 'kill': if (en) en.classList.add('dying'); break;
      case 'atb': trkMove(stage, e); break; // DEV-ATB-UI：大家在跑
    }
  }
  function flushFx() {
    if (!fxBusy) return;
    fxTimers.forEach(clearTimeout); fxTimers = []; fxBusy = false;
    renderAll(G.state);
  }
  function playFx(q) {
    fxBusy = true; let t = 0;
    const c = G.state.combat; if (c) q = q.concat([{ t: 'atb', you: c.atb.you.b, foes: c.enemies.map((e) => (e.hp > 0 ? e.b : null)) }]); // DEV-ATB-UI：最後跑到這一刻（輪回你）
    q.forEach((e, i) => { t += i === 0 ? 0 : (FX_DELAY[e.t] || 200); fxTimers.push(setTimeout(() => showFx(e), t)); });
    fxTimers.push(setTimeout(() => { fxTimers = []; fxBusy = false; renderAll(G.state); }, t + 520));
  }

  // ======================= 互動 =======================
  function renderAll(S) { renderLeft(S); renderCenter(S); renderRight(S); }
  function render(S) {
    if (window.SHL_LOCAL3D && window.SHL_LOCAL3D.hold && window.SHL_LOCAL3D.hold()) return; // DEV-ART3-g：立體場景的採集、生火演出在播：演完才換成結算完的畫面
    if (window.SHL_BENCH && window.SHL_BENCH.hold(S)) return; // DEV-UI2-b：工作台在重播這一爐：演完才換成結算完的畫面（行囊、日誌）
    const q = G.takeFx();
    if (fxBusy) { fxTimers.forEach(clearTimeout); fxTimers = []; fxBusy = false; }
    // 有演出、而且畫面上還是剛才那場戰鬥：先在舊畫面上演完，再換成新狀態
    if (FXON && q.length && $C.getAttribute('data-scene') === 'combat' && $C.querySelector('.cstage')) return playFx(q);
    renderAll(S);
  }
  G.on(render);

  // ---------- 拖拉道具（pointer 事件，滑鼠與觸控共用） ----------
  let dragState = null; let suppressClick = false;
  function dropTargetAt(x, y) {
    const el = document.elementFromPoint(x, y);
    return el ? el.closest('[data-drop]') : null;
  }
  function endDrag() {
    if (!dragState) return;
    if (dragState.ghost) dragState.ghost.remove();
    document.querySelectorAll('.dropok, .dragsrc').forEach((e) => e.classList.remove('dropok', 'dragsrc'));
    document.body.classList.remove('dragging');
    dragState = null;
  }
  document.addEventListener('pointerdown', (ev) => {
    if (ev.button !== 0 || fxBusy) return;
    const el = ev.target.closest('[data-drag]'); if (!el) return;
    dragState = { from: el.getAttribute('data-drag'), el, sx: ev.clientX, sy: ev.clientY, active: false, ghost: null };
  });
  document.addEventListener('pointermove', (ev) => {
    const d = dragState; if (!d) return;
    if (!d.active) {
      if (Math.hypot(ev.clientX - d.sx, ev.clientY - d.sy) < 6) return;
      d.active = true; hideTip();
      const box = document.getElementById('shoptip'); if (box) box.style.display = 'none';
      const g = document.createElement('div');
      g.className = 'cell ghost ' + Array.from(d.el.classList).filter((c) => c.startsWith('r-')).join(' ');
      g.innerHTML = d.el.innerHTML;
      document.body.appendChild(g); d.ghost = g;
      d.el.classList.add('dragsrc'); document.body.classList.add('dragging');
    }
    d.ghost.style.left = (ev.clientX - 20 * scale) + 'px'; d.ghost.style.top = (ev.clientY - 20 * scale) + 'px';
    document.querySelectorAll('.dropok').forEach((e) => e.classList.remove('dropok'));
    const t = dropTargetAt(ev.clientX, ev.clientY);
    if (t && t.getAttribute('data-drop') !== d.from) t.classList.add('dropok');
    ev.preventDefault();
  });
  document.addEventListener('pointerup', (ev) => {
    const d = dragState; if (!d) return;
    if (!d.active) { dragState = null; return; }
    if (d.ghost) d.ghost.style.display = 'none';
    const t = dropTargetAt(ev.clientX, ev.clientY);
    const from = d.from; const to = t ? t.getAttribute('data-drop') : null;
    endDrag();
    suppressClick = true; setTimeout(() => { suppressClick = false; }, 0);
    if (to && to !== from) G.drag(from, to);
  });
  document.addEventListener('pointercancel', endDrag);

  const onAct = (ev) => { // DEV-FEEL：點擊處理改成具名函式，經 SHL_FEEL.click 包住（危險行動先攔）
    if (suppressClick) { suppressClick = false; ev.preventDefault(); return; }
    const el = ev.target.closest('[data-a]'); if (!el || el.disabled || el.classList.contains('dis')) return;
    const a = el.getAttribute('data-a'); const v = el.getAttribute('data-v');
    // 演出中再按：先把演出收尾，再執行這次的行動
    flushFx();
    const S = G.state;
    hideTip();
    switch (a) {
      case 'origin': nameDraft = { sur: D.NAME_DEFAULT.sur, given: D.NAME_DEFAULT.given }; return G.chooseOrigin(v);
      case 'nameBack': return G.backToTitle();
      case 'nameRandom': {
        const n = G.randomName();
        const su = document.querySelector('[data-testid=name-sur]'), gi = document.querySelector('[data-testid=name-given]');
        if (su && gi) { su.value = n.sur; gi.value = n.given; syncNaming(); }
        return;
      }
      case 'nameConfirm': syncNaming(); return G.confirmName(nameDraft.sur, nameDraft.given);
      case 'unequip': return G.unequip(v);
      case 'pack': return G.clickPack(+v);
      case 'pickup': return G.pickupGround(+v);
      case 'toggleDrop': return G.toggleDrop(+v);
      case 'dest': return G.selectDest(v);
      case 'travel': return G.travel();
      case 'enterHere': return G.enterHere();
      case 'toMap': return G.toMap();
      case 'mapView': return G.setMapView(v);
      case 'explore': return G.explore();
      case 'cityToggle': cityOpen = !cityOpen; return renderAll(S);
      case 'tab': return G.setTab(v || null);
      case 'street': return G.streetTalk(v);
      case 'streetClose': return G.streetClose();
      case 'talk': return G.talk(v);
      case 'cheapRumor': return G.cheapRumor();
      case 'svc': { const [k, arg] = v.split(':'); return G.service(k, arg); }
      case 'profTab': return G.setProfTab(v);
      case 'journal': G.setJournalTab(v); if (S.overlay !== 'journal') G.setOverlay('journal'); return;
      case 'shop': return G.selectShop(+v);
      case 'qty': return G.setQty(+v);
      case 'buy': return G.buy();
      case 'sell': return G.sell();
      case 'identifyPay': return G.identify(+v, true);
      case 'hearRumor': return G.hearRumor();
      case 'bounty': return G.questAct(v);
      case 'aid': return G.aidPatrol(+v);
      case 'trace': return G.traceRumor(v);
      case 'investigate': return G.investigate(v);
      case 'craft': return G.craft(v);
      // DEV-CAMP：藥爐與營火
      case 'furnAdd': return G.furnaceAdd(v, 1);
      case 'furnTake': return G.furnaceTake(+v);
      case 'furnClear': return G.furnaceClear();
      case 'furnFill': return G.furnaceFill(v);
      case 'furnBrew': return G.furnaceBrew();
      // DEV-CRAFT：合成面板（data-v＝技能:參數）
      case 'openFurnace': return G.openFurnace();
      // DEV-CRAFT2：data-v 的第一段是技能；煉藥照舊走 furnace* 舊介面，其他技能直接給引擎
      case 'crAdd': { const p = v.split(':'); return p[0] === 'yao' ? G.furnaceAdd(p[1], 1, undefined, p[2]) : G.Craft.add(p[0], p[1], 1, undefined, p[2]); }
      case 'crTake': { const p = v.split(':'); return p[0] === 'yao' ? G.furnaceTake(+p[1]) : G.Craft.take(p[0], +p[1]); }
      case 'crClear': return v === 'yao' ? G.furnaceClear() : G.Craft.clear(v);
      case 'crFill': { const p = v.split(':'); return p[0] === 'yao' ? G.furnaceFill(p[1]) : G.Craft.fill(p[0], p[1]); }
      case 'crPick': { const p = v.split(':'); return G.Craft.pick(p[0], p[1]); }
      case 'crLearn': { const p = v.split(':'); return G.Craft.learnAt(p[0], p[1]); }
      case 'crCollect': return G.Craft.collect(v);
      case 'crBrew': return v === 'yao' ? G.furnaceBrew() : G.Craft.brew(v);
      case 'crLead': { const p = v.split(':'); return p[0] === 'yao' ? G.furnaceLead(p[1]) : G.Craft.setLead(p[0], p[1]); }
      case 'crMethod': { const p = v.split(':'); return p[0] === 'yao' ? G.furnaceMethod(p[1]) : G.Craft.setMethod(p[0], p[1]); }
      case 'crTaste': { const p = v.split(':'); return p[0] === 'yao' ? G.furnaceTaste(p[1], p[2]) : G.Craft.taste(p[0], p[1], p[2]); }
      case 'crTeach': return v === 'yao' ? G.furnaceTeach() : G.Craft.teach(v);
      case 'crRepair': { const p = v.split(':'); return p[0] === 'yao' ? G.furnaceRepair(p.slice(1).join(':')) : G.Craft.repair(p[0], p.slice(1).join(':')); }
      case 'openCraft': return G.openCraft(v);
      case 'shopPage': S.shopPage = (S.shopPage || 0) + 1; return G._k.emit();
      case 'lightFire': return G.lightFire();
      case 'addWood': return G.addWood(1);
      case 'campSleep': return G.campSleep();
      case 'gatherWood': return G.gatherWood();
      case 'lookSky': return G.lookSky(); // DEV-WX
      case 'clearRoad': return G.clearRoad(); // DEV-WX
      case 'siteAct': return STX && STX.act(v); // DEV-NODE
      case 'spot': return STX && STX.goSpot(v); // DEV-ART2-a
      case 'ward': return G.setWard(v); // DEV-REGION2
      case 'gather': return G.gather(v);
      case 'gpt': { const p = G.wildPoints(S.loc).find((x) => x.id === v); return G.gather(p.kind, v); }
      case 'camp': return G.camp();
      case 'cact': return G.combatAction(v);
      case 'cdo': return G.combatAction('do', v);
      case 'target': return G.setTarget(+v);
      case 'retreatOpen': return G.toggleRetreat(true);
      case 'retreatClose': return G.toggleRetreat(false);
      case 'retreatGo': return G.combatAction('retreat');
      case 'lootDone': return G.lootDone();
      case 'evopt': return G.eventChoose(v);
      case 'evdone': return G.eventDone();
      case 'overlay': if (v === 'faction' && WUI) WUI.resetTab(); return G.setOverlay(v);
      case 'law': return LAWX && LAWX.uiAct(v);
      case 'route': return RTX && RTX.uiAct(v);
      case 'dyn': return DYNX && DYNX.uiAct(v); // DEV-DYN
      case 'season': return window.SHL_SEASON_FEST && window.SHL_SEASON_FEST.uiAct(v); // DEV-SEASON-2
      case 'sick': return SKX && SKX.uiAct(v); // DEV-SICK
      case 'ped': return PDX && PDX.uiAct(v); // DEV-SICK 流浪商人
      case 'black': return BKX && BKX.uiAct(v); // DEV-BLACK
      case 'hand': return HDX && HDX.uiAct(v); // DEV-HAND
      case 'renlu': return RLX && RLX.uiAct(v); // DEV-RENLU-W
      case 'casino': return CSX && CSX.uiAct(v); // DEV-CASINO
      case 'grave': return GVX && GVX.uiAct(v); // DEV-GRAVE
      case 'pit': return window.SHL_PITUI && window.SHL_PITUI.act(v); // DEV-ARENA-b
      case 'magic': return MGX && MGX.uiAct(v); // DEV-MAGIC-a
      case 'dun': return DUNX && DUNX.uiAct(v); // DEV-DUN-a
      case 'evil': return window.SHL_EVIL && window.SHL_EVIL.uiAct(v); // DEV-EVIL-a
      case 'rel': return NPX && NPX.relAct && NPX.relAct(v); // DEV-NPC-B1
      case 'favor': return FVX && FVX.uiAct(v); // DEV-FAVOR-b：捐輸、還帳
      case 'kid': return CHX && CHX.act(v); // DEV-CHILD
      case 'gnow': return GNX && GNX.uiAct(v); // DEV-GUIDE-b：眼下、醒來面板
      case 'guide': return GDX && GDX.uiAct(v); // DEV-GUIDE-a：上門回話、門路頁設目的地、引導三檔
      case 'ppl': return window.SHL_TALK && window.SHL_TALK.act(v); // DEV-UI2-c：對話面板（打點的項目、離開）
      case 'bp': return BPX && BPX.act(v); // DEV-UI2-a：建築面板切子頁、動靜子頁的選項
      case 'bench': return window.SHL_BENCH && window.SHL_BENCH.act(v); // DEV-UI2-b：連煉、再一爐、收下、製作演出
      case 'restart': return G.restart();
      case 'restartAsk': if (window.confirm('確定放棄此生？存檔將刪除。')) G.restart(); return;
      default: if (WUI && WUI.act(a, v, S, G)) return renderAll(G.state);   // 世界地圖資訊卡、勢力總覽
    }
  };
  document.addEventListener('click', (ev) => (FEELX ? FEELX.click(ev, onAct) : onAct(ev)));
  document.addEventListener('input', (ev) => { if (ev.target.closest && ev.target.closest('.nm-in')) syncNaming(); });
  document.addEventListener('compositionend', (ev) => { if (ev.target.closest && ev.target.closest('.nm-in')) syncNaming(); });
  document.addEventListener('contextmenu', (ev) => {
    const el = ev.target.closest('[data-a="pack"]');
    const S = G.state;
    if (el && S.scene === 'town' && G.bld() && G.bld().buys) { ev.preventDefault(); G.sell(+el.getAttribute('data-v')); }
  });
  $L.addEventListener('mouseover', (ev) => { const el = ev.target.closest('[data-tip]'); if (el) showTip(el); });
  $L.addEventListener('mouseout', (ev) => { const el = ev.target.closest('[data-tip]'); if (el && !el.contains(ev.relatedTarget)) hideTip(); });
  // 中欄：商品提示卡錨定在交易欄位置；戰鬥行動列滑過顯示說明
  $C.addEventListener('mouseover', (ev) => {
    // 地圖底列懸浮說明（wording-map §1；腳程為 mumi 原句）
    const hb = document.getElementById('hintbox');
    if (hb) {
      const hv = ev.target.closest('[data-hint]');
      if (hv) { const k = hv.getAttribute('data-hint'); hb.innerHTML = '<b>' + TX.map[k] + '</b><span data-testid="hint-text">' + TX.map.hint[k] + '</span>'; hb.style.display = 'block'; }
      else hb.style.display = 'none';
    }
    orderHover(ev.target); // DEV-ATB-2
    const ad = ev.target.closest('[data-desc]'); const line = document.getElementById('adesc');
    if (ad && line) line.textContent = ad.getAttribute('data-desc');
    const el = ev.target.closest('[data-shop]'); const box = document.getElementById('shoptip');
    if (!box) return;
    if (!el || dragState) { box.style.display = 'none'; return; }
    box.innerHTML = tradeBody(G.state, { mode: 'buy', idx: +el.getAttribute('data-shop'), qty: 1 });
    box.style.display = 'block';
  });
  $C.addEventListener('focusin', (ev) => { orderHover(ev.target); const ad = ev.target.closest('[data-desc]'), line = document.getElementById('adesc'); if (ad && line) line.textContent = ad.getAttribute('data-desc'); });
  $C.addEventListener('mouseleave', () => { orderHover($C); const box = document.getElementById('shoptip'); if (box) box.style.display = 'none'; });
  document.addEventListener('keydown', (ev) => {
    const S = G.state; if (!S) return;
    if (ev.key === 'Escape' && S.overlay) return G.setOverlay(S.overlay);
    if (BPX && BPX.key(ev, S)) return; // DEV-UI2-a：建築面板 1–6 開卡、Esc 退一層、T 說話
    if ((S.overlay === 'casino_bj' || S.overlay === 'casino_slot') && CSX && CSX.key(ev)) return; // DEV-CASINO：湊廿一 Enter／H／S／D／← →；搖錢匣 Space／R
    if (!S.combat || S.overlay) return;
    if (ev.shiftKey && /^Digit[1-9]$/.test(ev.code)) { ev.preventDefault(); flushFx(); G.setTarget(+ev.code.slice(5) - 1); return; } // Q-ATB-12 甲：Shift＋數字直選目標（編號 1–9）
    else if (ev.key >= '1' && ev.key <= '9') { flushFx(); const a = G.combatActions()[+ev.key - 1]; if (a && !a.disabled && G.state.combat) G.combatAction('do', a.id); }
    else if (ev.key === 'r' || ev.key === 'R') { flushFx(); if (G.state.combat) G.toggleRetreat(!G.state.combat.retreatOpen); }
  });

  // 啟動：?seed=數字 固定亂數；?fresh=1 強制新局；?origin=drifter 跳過標題與取名頁（預設名「沈衡」，身分平民；給 e2e 與截圖用）；?fx=0 關閉戰鬥演出
  const seed = Q.has('seed') ? parseInt(Q.get('seed'), 10) : undefined;
  G.init({ seed, fresh: Q.get('fresh') === '1', origin: Q.get('origin') || undefined });
})();
