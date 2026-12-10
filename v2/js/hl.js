'use strict';
/* V2-ZF 文字上色（SPEC-V2-LOOK 第 9 節）：訊息與對話裡的名詞照五類上色，掃一眼就抓得到「誰、在哪、什麼東西」。
 * hl(text, lineCls)     純文字 → HTML：先跳脫，再把認得的詞包成 <span class="hl-…">；textContent 跟原字串一樣（明確標記除外，見下）。
 * hlHTML(html, lineCls) 已經是 HTML 的字串：只對標籤之間的文字上色，不動既有標籤。
 * hlStrip(text)         剝掉明確標記，給沒接 hl 的地方用。
 * lineCls：整行的顏色（good／bad／crime／npc／sys）；名詞色跟整行色太近的那一類改加底線（HL_NEAR）。
 * 本事只認〈…〉：本事的名字多半是常用語（「好說話」「多收一份」），不單獨認。
 * 類：p 人、d 地、i 物（照品級加 q-blue 等）、f 勢力與日子、x 危險；s 本事〈…〉（金色）、n 數量銀兩時間（只加粗）。
 * 明確標記：{人:詞} {地:詞} {物:詞} {勢:詞} {危:詞} {本:詞}；{=:詞} 是「這個詞不要上色」。只認這七個字開頭，其他大括號照原樣。
 * 詞表：第一次用到時收（頁面還在載入就先不上色）；讀檔、新局（S 換了）、玩家改名、有新的人接班（S.npc.next 變了）就重收。 */
const HL_CAT = { 人: 'p', 地: 'd', 物: 'i', 勢: 'f', 危: 'x', 本: 's', '=': '' };
// 整行色跟這一類太近：那一類加底線（好事綠↔地的青綠、壞事紅↔危險、罪行紫↔勢力、鎮民藍↔凡品、系統金↔人與本事）
const HL_NEAR = { good: 'd', bad: 'x', crime: 'f', npc: 'i', sys: 'ps', mile: 'ps' };
// 排除表：本身是常用詞、或在句子裡常是別的意思的名字（寧可漏，不要錯）
const HL_NO = new Set(['銀兩', '村裡', '地底', '荒原', '北口', '後巷', '關前', '河谷', '石橋', '北岸', '深沼', '骨丘', '淺水帶', '北林', '乾田', '窯口', '窯底',
  '藥攤', '魚攤', '雜貨棚', '湯藥', '烤物', '燻物', '淨水', '封貨', '一桶水', '水草', '冰塊', '丸', '傷人', '妨礙', '拒檢', '持贓', '傷官', '逃稅', '原會', '山會', '天下會',
  '鬥士', '鏢師', '咒傷', '老藥農', '天星行商', '軍令牌', '山獵盟獵手', '山獵盟獵戶', '乘黃鏢師', '破曉斥候', '白虎軍校', '巡邏兵', '逃兵', '外地遊俠', '外山名手', '一方豪俠', '鎮西宿將', '名震一山', '天下名手', '一代宗師', '劫匪', '契債人', '看客', '考績',
  '算盤', '老鼠', '黑皮', '狗剩', '水客', '鹽驢', '板車', '輜重車', '麻布袋', '軍需騾車', '黃牛', '綿羊', '花貓', '黃狗', '母雞', '野豬', '生面孔', '路人', '病人', '難民', '流民',
  '周香', '周焦', '馬北', '程平', '衛關', '許栗', '牛大', '李大', '常忠', '小滿', '單河']);   // 兩個字的人名會跨詞誤認：四周焦黑、騎馬北上、路程平坦、守衛關口、些許栗子、牛大概…
// 人：鎮上的職業、路人的稱呼（不是某一個人的名字）不上色
const HL_ROLE = /(皮匠|窯工|礦工|礦戶|腳夫|挑夫|貨郎|獵戶|獵手|獵頭|藥農|鏢師|差役|官差|稅吏|巡檢|獄卒|關卒|斥候|輔兵|民夫|新兵|老兵|傷兵|鄉勇|匠人|行商|鹽商|魚販|牧童|老嫗|洗衣婦|撿骨師|撿骨人|守墓人|撐篙人|採蘆人|沼民|夥計|管事|書吏|帳房|校尉|郎中|術士|攤販|先生|莊頭|祠婆|兵|領頭|打手|領班|寨主|學徒|嘍囉|火頭軍|傳令兵|牙郎|貨主|撿骨人|蠱師|護衛|江湖客|商人|販|信徒|媳婦|婆子|主人|老匠|坑主|守卡差役)$/;   // 結尾是職業的都不算（守關兵、天星管事…）
const HL_ORG = ['斷路幫', '牙行', '寄魂鋪', '九幽殿', '合獸門', '黑水盟', '窮奇寨', '拜裂教', '鴉衛', '白虎軍', '白虎營', '祀社', '乘黃車', '淵門'];
const HL_DIS = ['颶風', '寒流', '獸潮', '暴風雪', '紅霧潮', '紅霧大潮', '颱風', '風災', '瘟疫'];
let HLT = null, HLC = new Map();
function hlBuild() {
  const T = { m: new Map() }, put = (w, c, q) => {
    w = String(w || '').trim(); if (w.length < 2 || HL_NO.has(w)) return;   // 一個字的名字不認
    let n = T; for (const ch of w) { if (!n.m.has(ch)) n.m.set(ch, { m: new Map() }); n = n.m.get(ch); }
    if (!n.c) { n.c = c; n.q = q; }   // 同一個詞先登記的那一類贏
  };
  const each = (f) => { try { f(); } catch (e) { /* 這份資料不在（舊存檔、別的頁面）：少認幾個詞 */ } };
  const parts = (s) => [s].concat(String(s || '').split('・'));
  // 地（地城的層名「主室」「墓道」是常用詞：圖名只取「・」前面那段，不拆層名）
  each(() => Object.values(SHL_DATA.NODES).forEach(x => put(x.name, 'd')));
  HL_ORG.forEach(w => put(w, 'f'));   // 牙行、寄魂鋪也是店名：先算勢力
  each(() => { for (const k in MAPS) { const m = MAPS[k]; put(m.name, 'd'); put(m.name.split('・')[0], 'd'); if (m.town) put(m.town.name, 'd'); (m.areas || []).forEach(a => put(a[0], 'd')); } });
  each(() => BLD.forEach(b => put(b.n, 'd')));
  each(() => Object.values(SHL_DATA.BUILDINGS).forEach(b => put(b.name, 'd')));
  each(() => Object.values(SHOPS).forEach(s => { if (!/的/.test(s.n)) put(s.n, 'd'); }));
  each(() => FEST_EXTRA.forEach(f => parts(f.where).forEach(w => put(w, 'd'))));
  each(() => Object.values(DY_NAME).forEach(w => put(w, 'd')));
  each(() => ['水井廣場', '窯場', '窯工棚戶', '老槐樹', TOWN_NAME].forEach(w => put(w, 'd')));   // 不在建築表裡的地標（world.js regionName、溪口村教學的老槐樹）
  // 勢力與日子
  each(() => Object.values(SHL_DATA.FACTIONS).forEach(f => put(f.name, 'f')));
  each(() => Object.values(GUILD).forEach(g => put(g.n, 'f')));
  each(() => Object.values(EVIL).forEach(g => put(g.n, 'f')));
  each(() => SHL_DATA.CAL_EVENTS.concat(SD.FEST, FEST_NEW).forEach(f => parts(f.name).forEach(w => put(w, 'f'))));
  each(() => FEST_EXTRA.forEach(f => put(f.n, 'f')));
  each(() => Object.values(FLX).forEach(f => put(f.n, 'f')));
  // 危險：病、大事、天災、罪名、怪物
  each(() => Object.values(SKL).forEach(s => put(s.name, 'x')));
  each(() => Object.values(EVT_DEFS).forEach(e => put(e.name, 'x')));
  HL_DIS.forEach(w => put(w, 'x'));
  each(() => Object.values(SHL_DATA.EVT_BIG).forEach(e => parts(e.name).forEach(w => put(w, 'f'))));   // 時疫已經登記成危險；其餘是鍛劍、比武大會
  each(() => Object.values(CHARGE_N).forEach(w => put(w, 'x')));
  // 物：照材料自己的品級
  each(() => { for (const id in ITEMS) put(ITEMS[id].n, 'i', baseGrade(id)); });
  each(() => Object.values(SHL_DATA.ENEMIES).forEach(e => put(e.name, 'x')));
  // 人：鎮民（職業、路人的稱呼不算）、接班的人、上一任、玩家
  const who = (n) => { n = String(n || ''); if (!n || /的/.test(n) || HL_ROLE.test(n)) return; put(n, 'p'); const m = n.match(/」(.+)$|・(.+)$/); if (m) put(m[1] || m[2], 'p'); };
  each(() => Object.values(DEF).forEach(d => who(d.n)));
  each(() => { for (const k in S.npc.seats) { const st = S.npc.seats[k]; who(st.p && st.p.n); who(st.last && st.last.n); who(st.pv); } });
  each(() => put(P.name, 'p'));
  return T;
}
const hlSig = () => { try { return [S && S.npc ? S.npc.next : 0, P ? P.name : ''].join('|'); } catch (e) { return ''; } };
function hlTable() {
  if (document.readyState === 'loading') return null;   // 別的檔還沒載完：詞表收不齊，先不上色
  let s0; try { s0 = S; } catch (e) { s0 = null; }
  const sig = hlSig();
  if (!HLT || HLT.S !== s0 || HLT.sig !== sig) { HLT = { t: hlBuild(), S: s0, sig }; HLC = new Map(); }
  return HLT.t;
}
const hlEsc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// 先認的：明確標記、〈本事〉、季節日期、數量銀兩時間
const HL_RE = /\{([人地物勢危本=]):([^{}]+)\}|(〈[^〈〉\n]{1,12}〉)|([春夏秋冬]季?第\s?\d+(?:[–-]\d+)?\s?日)|(\d+(?:\.\d+)?\s?(?:兩|小時|個時辰|刻鐘|分鐘)|×\s?\d+|\d{1,2}:\d{2}(?:[–-]\d{1,2}:\d{2})?)/g;
const HL_GRADE = { 凡品: 'white', 良品: 'blue', 稀有: 'rare', 傳奇: 'legend' };
// 一段文字上色。raw：s 是純文字（輸出時跳脫）；否則 s 已經跳脫過。seen：同一句裡已經上過色的詞（重複的只上第一次）
function hlRun(s, raw, near, T, seen) {
  const E = raw ? hlEsc : (x) => x, span = (c, w, q) => {
    const u = near.includes(c) || (q === 'legend' && near.includes('p')) || (q === 'rare' && near === 'f');
    return `<span class="hl-${c}${q && q !== 'white' ? ' q-' + q : ''}${u ? ' hl-u' : ''}">${E(w)}</span>`;
  };
  let out = '', last = 0, m; HL_RE.lastIndex = 0;
  const words = (t) => {   // 詞表：每個位置找最長的詞
    let o = '', i = 0, j0 = 0;
    while (i < t.length) {
      let n = T, k = i, hit = 0, hc = null;
      while (k < t.length && (n = n.m.get(t[k]))) { k++; if (n.c) { hit = k; hc = n; } }
      if (!hc) { i++; continue; }
      let w = t.slice(i, hit), q = hc.q, end = hit;
      if (hc.c === 'i') { const g = t.slice(hit).match(/^（(凡品|良品|稀有|傳奇)）/); if (g) { q = HL_GRADE[g[1]]; end = hit + g[0].length; } }
      const key = hc.c + w; o += E(t.slice(j0, i));
      if (seen.has(key)) o += E(t.slice(i, end)); else { seen.add(key); o += span(hc.c, t.slice(i, end), q); }
      i = j0 = end;
    }
    return o + E(t.slice(j0));
  };
  while ((m = HL_RE.exec(s))) {
    out += words(s.slice(last, m.index)); last = HL_RE.lastIndex;
    if (m[1]) { const c = HL_CAT[m[1]]; out += c ? span(c, m[2], c === 'i' ? 'white' : '') : E(m[2]); }
    else if (m[3]) out += `<span class="hl-s${near.includes('s') ? ' hl-u' : ''}">${E(m[3])}</span>`;
    else if (m[4]) out += span('f', m[4]);
    else out += `<b class="hl-n">${E(m[5])}</b>`;
  }
  return out + words(s.slice(last));
}
function hl(text, lineCls) {
  if (text === undefined || text === null) return '';
  text = String(text); const T = hlTable(); if (!T) return hlEsc(hlStrip(text));
  const key = (lineCls || '') + '\u0001' + text, c = HLC.get(key); if (c !== undefined) return c;
  const r = hlRun(text, true, HL_NEAR[lineCls] || '', T, new Set());
  if (HLC.size > 4000) HLC.clear(); HLC.set(key, r); return r;
}
function hlHTML(html, lineCls) {
  if (html === undefined || html === null) return '';
  html = String(html); const T = hlTable(); if (!T) return hlStrip(html);
  const key = '\u0002' + (lineCls || '') + '\u0001' + html, c = HLC.get(key); if (c !== undefined) return c;
  const near = HL_NEAR[lineCls] || '', seen = new Set();
  const r = html.split(/(<[^>]*>)/).map((p, i) => i % 2 ? p : hlRun(p, false, near, T, seen)).join('');
  if (HLC.size > 4000) HLC.clear(); HLC.set(key, r); return r;
}
const hlStrip = (t) => String(t).replace(/\{[人地物勢危本=]:([^{}]+)\}/g, '$1');
// 載入時就寫出來的日誌（開局那兩行）：全部載完再上一次色
document.addEventListener('DOMContentLoaded', () => { try { if (S) UI.log(); } catch (e) { /* 還沒開局 */ } });
