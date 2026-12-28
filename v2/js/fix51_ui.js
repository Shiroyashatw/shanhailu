'use strict';
/* V2-C2 介面收尾（第 51 批）：睡到幾點寫在每一種住宿上、黑水渡—三身國的直達船上旅圖、委託路程把圖上走路算進去、對話環太多顆時收進「其他」。
 * 地圖面板先開後補在 art_map2.js（vcArea、vcFill）。不加存檔欄位。 */

/* ---------- 一、睡到幾點 ---------- */
const wb51Wake = () => '睡到 ' + clockOf(S.t + sleepMins());
// 頭上的住宿鈕：客棧、通鋪、地鋪、匠舍、人情借宿（只給小睡的不寫；借不成的寫原因就好）
const WB51_BED = ['room', 'lodge', 'ks_lodge', 'qg_bunk', 'ty_lodge'];
{ const F0 = talkOpts; talkOpts = function (e) {
  const o = F0.apply(this, arguments);
  for (const x of o) if (WB51_BED.includes(x.act) && !/睡到/.test(x.extra || '') && !(x.act === 'ty_lodge' && (x.dis || tyGive(e.def).lodge === 'nap'))) x.extra = (x.extra || '') + vaWake();
  return o;
}; }
// 撞床的提示：客房、營裡的鋪、自己家的床
{ const F0 = objHint; objHint = function () { const h = F0.apply(this, arguments); return h && /睡到天亮$/.test(h.act || '') ? Object.assign({}, h, { act: h.act.replace('睡到天亮', wb51Wake()), t: '' }) : h; }; }

/* ---------- 二、直達船：到過三身國才有這條水路（link50.js 的 ferryLeg 算價錢與時間） ---------- */
// 登記進 FERRY_LEGS，旅圖、路線說明、指路就都認得；換了存檔沒到過就拿掉
// 問船票一律先拿掉登記，由 link50.js 看到過沒有
{ const F0 = ferryLeg; ferryLeg = function (a, b) { delete FERRY_LEGS['he-ss']; return F0(a, b); }; }
function wb51Leg() { const L = ferryLeg('he', 'ss'); if (L) FERRY_LEGS['he-ss'] = [L.fare, L.hours]; }
{ const F0 = wmGraph; wmGraph = function () { wb51Leg(); return F0(); }; }
{ const F0 = wmRoute; wmRoute = function (a, b) { wb51Leg(); return F0(a, b); }; }
{ const F0 = wmFar; wmFar = function (n) { wb51Leg(); return F0(n); }; }

/* ---------- 三、路程：跨圖的加上圖上走的 ---------- */
// 從這塊榜走到目的地，圖上要走幾格（每張圖從進來的地方到下一個出口）；不知道目的地在哪一格回 null。
// shortcut: 這張圖真的找路；別張圖沒有載進來，用橫＋直的格距（26 張圖量過，實際平均只多 3%），哪張圖要大繞路再存一份距離
function wb51Steps(bid, w) {
  const B = QB_BOARD[bid]; if (!B || !w || w.x === undefined) return null;
  const r = B.m === w.m ? { steps: [] } : wmRoute(B.m, w.m); if (!r) return null;
  let at = [B.x, B.y], m = B.m, n = 0; const go = (x, y) => { const p = m === mapId() && findPath(null, at[0], at[1], x, y, 9999); n += p ? p.length : Math.abs(x - at[0]) + Math.abs(y - at[1]); };
  for (const s of r.steps) { const [x, y] = wmStepAt(s); go(x, y); m = s.to; at = s.e ? exitIn((MAPS[s.to].exits || []).find(b => b.to === s.from) || s.e) : FERRY_STOPS[s.t].arr; }
  go(w.x, w.y); return n;
}
// q：委託（或地城的 { dun }）；h：跨圖來回幾小時，m：目的地那張圖。回來回的總時數（整數），估不出來回 null
function wb51Road(bid, h, q, m) {
  const D = q.dun && TP_DUN[q.dun], w = D ? D.at && { m: D.map, x: D.at[0], y: D.at[1] } : gdWhere(gdQuestGo(q));
  const n = w && w.m === m ? wb51Steps(bid, w) : null; if (n === null) return null;
  return Math.max(1, Math.round((QB_BOARD[bid].m === m ? 0 : h) + n * 2 / 60 * (mountRiding() ? .5 : 1)));   // 走一步 1 分鐘（char.js stepMins），騎著減半
}

/* ---------- 四、對話環：超過 8 顆，不常用的收進「其他」；同名的加上價錢或來源 ---------- */
const WB51_MAX = 8;
// 先收前面的；還不夠就從後面收起（動手的、人情不收）
const WB51_RARE = ['yq_cui', 'dgive', 'bh', 'yt', 'yho_job', 'fm_rent', 'soup', 'wc_ask', 'zb_tiao', 'kl_help', 'yanlu', 'donate', 'ident', 'gift'];
HB.wb51_more = ['wb51_more', '其他'];
EC_URL.set('wb51_more', new eaPen().e(3, 8, 2, 2, 'y').e(8, 8, 2, 2, 'y').e(13, 8, 2, 2, 'y').o().cv().toDataURL());   // 三個點（icons_cute3.js 的圖示表）
const wb51Name = (o) => { const l = untag(o.label); return l.length <= 2 ? l : untag((HB[o.act] || ['', l])[1]); };   // 鈕上的名字（照 act.js hbHTML）
function wb51Tag(o) {
  const l = untag(o.label), x = untag(o.extra), n = wb51Name(o), p = /\d+ 兩/.exec(x + '・' + l), swap = /([^ 、]+) ×\d+[^換]*換 ?([^ ，・]+)/.exec(l);
  return p ? p[0] : swap ? `${swap[1]}換${swap[2]}` : (l.includes(n) || !l ? x.split('・')[0] : l).slice(0, 6);
}
function wb51Split(r) {
  const n = r.length + 1 - WB51_MAX, hid = r.filter(o => WB51_RARE.includes(o.act)).sort((a, b) => WB51_RARE.indexOf(a.act) - WB51_RARE.indexOf(b.act)).slice(0, n);
  for (let i = r.length - 1; i > 0 && hid.length < n; i--) if (!hid.includes(r[i]) && r[i].act !== 'ties' && !isDanger(r[i])) hid.push(r[i]);
  const rest = r.filter(o => hid.includes(o)), main = r.filter(o => !hid.includes(o));
  main.push({ act: 'wb51_more', label: '其他', extra: rest.map(wb51Name).join('・') });
  return [main, rest];
}
{ const F0 = headRows; headRows = function () {
  let rows = F0(); if (HEAD.kind !== 'ent') return rows;
  if (rows.length > 1) HEAD.wbo = 0;   // 開了別的圈（下手、人情）
  else if (rows[0].length > WB51_MAX) {
    const [main, rest] = wb51Split(rows[0]); rows = HEAD.wbo ? [main, rest] : [main];
    HEAD.on.wb51_more = function () { this.wbo = 1; }; HEAD.on.ring_back = function () { this.sub = this.atk = this.wbo = 0; };
  } else HEAD.wbo = 0;
  const L = rows[rows.length - 1], nm = L.map(wb51Name);
  rows[rows.length - 1] = L.map((o, i) => (nm.indexOf(nm[i]) !== nm.lastIndexOf(nm[i]) ? Object.assign({}, o, { wbTag: wb51Tag(o) }) : o));
  return rows;
}; }
{ const F0 = headEsc; headEsc = function () { if (HEAD.wbo && !HEAD.sub) { HEAD.wbo = 0; headRender(); } else F0(); }; }
{ const F0 = hbHTML; hbHTML = function (o) { const h = F0.apply(this, arguments); return o.wbTag ? h.replace(/<b>([^<]*)<\/b>/, `<b>$1・${esc(o.wbTag)}</b>`) : h; }; }
