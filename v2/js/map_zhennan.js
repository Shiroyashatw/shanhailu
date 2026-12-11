'use strict';
/* V2-TA 南山・鎮南城（圖 zhennan，大區 nanshan）：炎州往西過火口西關，約六個時辰。朱雀軍的治所，一座不睡覺的城。
 * 地點：東門外・成山村（半山腰，梯田荒了一半；進城的路）、鎮南城（赤牆四門，有律法）、朱雀營（城南依山：校場、火器庫、試射場、營房）、
 *   柢山（城外西北的頁岩坡，滿地魚形化石，可撿魚石）、鎮南義莊（城外西側一排白幡）、紅土坡（其餘的野地：猾褢的洞、赤蛇、私銅販子）。
 *   城裡：鎮南將軍府、巡城司（牢）、赤銅器行、鎮南天星商號、客店、鎮南破曉分營（東門內）、貧民區的萬神神龕（施粥、義診）、民居，
 *   正中擂台（十字口），南邊一整條夜市街。北門外往鎮西的大路先擋著；南門出去的路通到圖邊（往招搖鎮，6 小時）。
 * 招牌玩法「夜城」：
 *   日夜顛倒：白天熱（cold −3）、街上沒人，攤販、閒人白天在屋裡睡；酉時（18:00）起燈籠一盞盞點起來，夜市開到寅時（04:00）。
 *   夜市：十二個攤（辣串、桂花糖、赤銅小件、火藥玩意、算命、套圈、雜貨、燈籠），雜貨攤每天的貨不一樣；套圈三個圈換彩頭；算命先生替你算今晚擂台哪邊贏（七成準）。
 *   擂台：19:00–02:00 找司鼓報名，連打三場（石敢當、火拳何七、雙刀阿蠻，一場比一場強，招式各有路數），用大會的「圈裡比武」（evt_fest.js tnFightStart 'chal'），
 *     生命到兩成判輸、下台算認輸，誰都不會死；贏一場拿彩頭與朱雀聲望，三場全勝是當晚擂主。台下可以押紅、黑兩方（真的在台上打給你看）。
 *   火器：火箭（六格內看得到的敵人，打中後點著地面）、火藥罐（四格內丟過去，炸一片三乘三），技能列上按；響炮嚇走身邊的野獸。
 * 勢力：朱雀軍（zhuque，治所在這裡；門檻 15 火器、30 傳〈朱雀翔〉；8 以上可以找將軍投軍）。差事：夜市巡街（抓扒手、勸架）、押赤銅到炎州的火口西關、替火器監試射。
 *   對頭：炎祝部（押銅、投軍都扣祝部聲望）；九幽殿的暗樁只在話裡。
 * 存檔 S.zn = { ar 擂台 {n 哪一夜, r 贏了幾場, lost, fight}, bet 押注中, bets {n, c}, q1 巡街, q2 押銅, q2d, q3 試射, q3d, q4 猾褢, mem 投軍, porr 施粥那天, heal 義診那天,
 *   pp {扒手: 抓到那夜}, spot {扒手: 被看穿那夜}, lost {n, amt, who} 被扒的錢, rob 被扒那夜, champ 當過幾回擂主 }；地上的火 S.znFl = [{ m, k, t }]。
 * 測試鉤：window.ZN2_FORCE = { rob: 1 扒手一定下手／0 不下手, range: [三發的遠近], ring: [三個圈中不中], bet: 0 紅贏／1 黑贏 }。 */
const ZNC = { hours: 6, toll: 8, cold: -3, mkt: [18, 4], lamp: [18, 6], ring: [56, 34], arena: [19, 2], fee: 5, purse: [8, 14, 26], arRep: [1, 1, 2],
  bet: 5, betMax: 3, patrol: { pay: 10, rep: 3 }, esc: { pay: 14, rep: 3 }, fire: { base: 6, hit: 4 }, hua: { pay: 12 }, quan: 2, ming: 3, porr: 25, need: 15, teach: 30, join: 8 };
const ZN2_ENTRY = [110, 34];
const ZN2_RECT = [30, 12, 84, 58];
function znS() { if (!S.zn) S.zn = {}; return Object.assign(S.zn, Object.assign({ ar: { n: -1, r: 0, lost: 0, fight: 0 }, bet: null, bets: { n: -1, c: 0 }, q1: null, q2: null, q2d: -1, q3: null, q3d: -1, q4: null,
  mem: 0, porr: -1, heal: -1, pp: {}, spot: {}, lost: null, rob: -1, champ: 0 }, S.zn)); }
const znHere = () => typeof S !== 'undefined' && S && mapId() === 'zhennan' && CUR_MAP === 'zhennan';
const znF = (k) => (window.ZN2_FORCE || {})[k];
const znNight = () => Math.floor((S.t - 360) / 1440);   // 哪一夜（06:00 換）
const znIn = (h, [a, b]) => (a < b ? h >= a && h < b : h >= a || h < b);
const znMkt = () => znIn(hour(), ZNC.mkt);
const znLamp = () => znIn(hour(), ZNC.lamp);
const znArena = () => znIn(hour(), ZNC.arena);
const znPass = () => repOf('zhuque') >= ZNC.join || countItem('zn_pai') > 0;

/* ---------- 物品 ---------- */
const ZN2_ITEMS = {
  zn_rocket: { n: '火箭', t: 'tool', v: 14, w: 1, fu: 'zn', verb: '放', desc: '竹桿綁著紅紙火藥筒，點了引信一聲尖嘯射出去。打六格內看得到的一個敵人（12–18，扣一半護甲），打中的地方燒起來。技能列上按。' },
  zn_bomb: { n: '火藥罐', t: 'tool', v: 22, w: 1, fu: 'zn', verb: '丟', desc: '陶罐裡塞滿火藥碎鐵，口上一截引信。丟向四格內的敵人，炸開一片三乘三（各 10–16、失衡），站太近自己也挨。技能列上按。' },
  zn_jia: { n: '赤銅甲', t: 'gear', v: 70, w: 6, slot: 'chest', armor: 5, ac: 'medium', desc: '赤銅片一片壓一片綴成的甲，金邊，朱雀軍的將官穿。比鐵甲輕，太陽底下紅得晃眼。' },
  zn_mirror: { n: '赤銅鏡', t: 'valuable', v: 30, w: 1, gift: 8, desc: '赤銅磨的鏡子，照出來的人臉帶一點紅。背面鑄一隻朱雀。往北越遠越值錢。' },
  zn_lantern: { n: '鎮南燈籠', t: 'valuable', v: 8, w: 1, gift: 4, desc: '竹骨紅紗的圓燈籠，下面一撮金穗。鎮南城一夜要點幾千盞。' },
  zn_fish: { n: '魚石', t: 'material', v: 6, w: 1, desc: '柢山撿的石片，上頭一條魚，鱗片清清楚楚。老人說柢山從前是海底。赤銅器行拿去鑲鏡背。' },
  zn_candy: { n: '桂花糖', t: 'food', v: 2, w: 0, sat: 6, fat: -6, desc: '麥芽糖裡揉了桂花，切成小塊。夜市的孩子一人手上一塊。疲累 −6。' },
  zn_chuan: { n: '辣串', t: 'food', v: 2, w: 0, sat: 14, fat: -4, desc: '竹籤穿的肉和豆乾，刷了一層紅油、撒滿辣子，炭上烤得滋滋響。辣得冒汗，人就醒了。' },
  zn_pao: { n: '響炮', t: 'tool', v: 3, w: 0, verb: '點', desc: '紅紙捲的爆竹，一聲脆響。點了身邊六格的野獸會掉頭逃開。' },
  zn_pai: { n: '朱雀腰牌', t: 'quest', v: 0, w: 0, desc: '赤銅腰牌，一面朱雀、一面刻名字。投了朱雀軍的人帶著：過關不交錢，火器庫九折。' },
  zn_box: { n: '赤銅箱', t: 'quest', v: 0, w: 6, desc: '朱雀營封了火漆的一箱赤銅，要送到炎州西緣火口西關的守關兵手上。' }
};
for (const id in ZN2_ITEMS) {
  const I = ZN2_ITEMS[id]; ITEMS[id] = Object.assign({ ic: id }, I);
  SHL_DATA.ITEMS[id] = { name: I.n, g: I.n[0], wt: I.w, type: I.t === 'material' ? 'mat' : I.t, desc: I.desc };
}
Object.defineProperty(SHL_DATA.BASES, 'zn_jia', { value: { name: '赤銅甲', slot: 'chest', g: '甲', ic: 'zn_jia', ac: 'medium', wt: 6, armor: 5, val: 70, plain: true, noLoot: true, desc: ZN2_ITEMS.zn_jia.desc }, enumerable: false, writable: true, configurable: true });
SHL_DATA.ITEM_CLASS.zn_fish = 'ore';
const ZN2_SPEC = ['zn_rocket', 'zn_lantern', 'zn_mirror', 'zn_bomb', 'zn_fish', 'zn_candy', 'zn_chuan'];

/* ---------- 火器：火箭、火藥罐（技能列或背包用）；響炮 ---------- */
const ZN2_SHOTS = [];   // 畫面上飛的火箭、炸開的火光：{ x0, y0, x1, y1, t0, big }
const znAim = (r) => S.ents.filter(e => !e.dead && isHostile(e) && !e.follow && e.tnB === undefined && mdist(e, P) <= r && los(P.x, P.y, e.x, e.y)).sort((a, b) => mdist(a, P) - mdist(b, P))[0] || null;
function znHurt(e, d, label) {
  d = Math.max(1, Math.round(d - foeArmor(e) / 2)); e.hp -= d; UI.float(e.x, e.y, '-' + d, '#ffb060'); UI.flash(e);
  log(`${label}打中${eName(e)}，${d} 點傷害。`);
  if (!isHostile(e)) provoke(e); if (e.k === 'mon' && !e.aw) alertFoe(e, false);
  if (e.hp <= 0 && !e.dead) { if (downable(e)) knockDown(e, 'fight', 1); else foeDown(e); }
  return d;
}
function znFire(idx) {
  const it = P.inv[idx], id = it.id, rk = id === 'zn_rocket', e = znAim(rk ? 6 : 4);
  if (!e) return log(rk ? '六格內沒有看得到的敵人。火箭不能亂放。' : '四格內沒有看得到的敵人。');
  removeItem(idx, 1); UI.bump(P, Math.sign(e.x - P.x), Math.sign(e.y - P.y));
  ZN2_SHOTS.push({ x0: P.x, y0: P.y, x1: e.x, y1: e.y, t0: performance.now(), big: !rk });
  if (rk) {
    log('你點著引信，火箭尖嘯著射出去。', 'sys'); znHurt(e, ri(12, 18), '火箭');
    znIgnite(e.x, e.y); for (const [dx, dy] of DIRS) if (rnd() < 0.35) znIgnite(e.x + dx, e.y + dy);
  } else {
    log('你把火藥罐甩了出去——轟！', 'sys'); edgeFlash('rgba(255,150,60,.45)');
    const cx = e.x, cy = e.y;
    for (const t of S.ents.slice()) if (!t.dead && isHostile(t) && !t.follow && t.tnB === undefined && Math.abs(t.x - cx) <= 1 && Math.abs(t.y - cy) <= 1) { znHurt(t, ri(10, 16), '火藥罐'); if (!t.dead && t.k === 'mon') stagger(t); }
    if (Math.abs(P.x - cx) <= 1 && Math.abs(P.y - cy) <= 1) { P.hp = Math.max(1, P.hp - 6); log('太近了，碎鐵也濺到你身上。生命 −6。', 'bad'); }
    znIgnite(cx, cy);
  }
  passTime(2, { w: actW('item') });
}
// 地上的火：二十分鐘，站在上面每刻 −2
function znIgnite(x, y) {
  if (!inb(x, y)) return; const k = K(x, y); if (OB[k] || GR[k] === G.WATER || GR[k] === G.DEEP || BIN[k] >= 0) return;
  (S.znFl || (S.znFl = [])).push({ m: mapId(), k, t: S.t + 20 }); OB[k] = O.ZN2_FIRE; OVAR[k] = k % 2;
}
function znFireTick() {
  if (!S.znFl || !S.znFl.length) return;
  const m = mapId();
  S.znFl = S.znFl.filter(f => { if (f.m !== m) return MAPS[f.m] && MAPS[f.m].out && f.t > S.t; if (f.t <= S.t) { if (OB[f.k] === O.ZN2_FIRE) OB[f.k] = 0; return false; } if (!OB[f.k]) OB[f.k] = O.ZN2_FIRE; return true; });
  for (const f of S.znFl) if (f.m === m) {
    const x = f.k % MW, y = (f.k / MW) | 0;
    for (const e of S.ents) if (!e.dead && e.k === 'mon' && e.x === x && e.y === y) { e.hp -= 2; UI.float(x, y, '-2', '#ff8a2a'); if (e.hp <= 0) foeDown(e); }
    if (P.x === x && P.y === y && !P._away) { P.hp = Math.max(1, P.hp - 2); UI.float(x, y, '-2', '#ff8a2a'); }
  }
}
{ const f0 = mapTick; mapTick = function (o) { f0(o); if (S && !S.over) znFireTick(); }; }
{ const f0 = useFu; useFu = function (idx, tgt) { const it = P.inv[idx]; if (it && ITEMS[it.id].fu === 'zn') return znFire(idx); return f0(idx, tgt); }; }
{ const u0 = useItem; useItem = function (idx) {
  const it = P.inv[idx];
  if (it && it.id === 'zn_pao') return znPao(idx);
  return u0(idx);
}; }
function znPao(idx) {
  removeItem(idx, 1); let n = 0;
  for (const e of S.ents) if (e.k === 'mon' && !e.dead && mdist(e, P) <= 6 && FOE[e.mon].beast) { e.zbScare = S.t + 60; e.aw = 0; e.ret = 1; e._path = null; n++; UI.emote(e, '!'); }
  UI.float(P.x, P.y, '啪！', '#ff6a4a');
  log(n ? `你點了響炮，啪的一聲，${n} 頭野獸掉頭就跑。` : '你點了響炮，啪的一聲。四下沒有野獸。', n ? 'good' : 'sys');
  passTime(2, { w: actW('item') }); UI.refresh();
}
// 嚇跑的野獸（map_zhenbei.js 的 zbScare 已經包過 monTurn，這裡沿用同一個欄位）
// 畫：飛過去的火箭與炸開的火光（畫在閃星之後，每張圖都有）
{ const ds0 = drawSparks; drawSparks = function (now, dn) {
  ds0(now, dn);
  for (let i = ZN2_SHOTS.length - 1; i >= 0; i--) {
    const s = ZN2_SHOTS[i], t = (now - s.t0) / 350; if (t > 2.2) { ZN2_SHOTS.splice(i, 1); continue; }
    const u = Math.min(1, t), x = (s.x0 + (s.x1 - s.x0) * u) * 16 - camx + 8, y = (s.y0 + (s.y1 - s.y0) * u) * 16 - camy + 6 - Math.sin(u * Math.PI) * 14;
    if (t < 1) { for (let j = 1; j < 6; j++) { const v = Math.max(0, u - j * .04), tx = (s.x0 + (s.x1 - s.x0) * v) * 16 - camx + 8, ty = (s.y0 + (s.y1 - s.y0) * v) * 16 - camy + 6 - Math.sin(v * Math.PI) * 14; R(vg, `rgba(255,${160 + j * 15},80,${(1 - j / 6).toFixed(2)})`, tx - 1, ty - 1, 2, 2); } R(vg, '#fff1b0', x - 1, y - 1, 3, 3); }
    else { const r = (s.big ? 22 : 12) * (t - 1 + .3), a = Math.max(0, 1 - (t - 1) / 1.2); vg.fillStyle = `rgba(255,170,60,${(a * .7).toFixed(2)})`; vg.beginPath(); vg.arc(x, y, r, 0, 7); vg.fill(); vg.fillStyle = `rgba(255,240,180,${a.toFixed(2)})`; vg.beginPath(); vg.arc(x, y, r * .45, 0, 7); vg.fill(); }
  }
}; }

/* ---------- 敵人 ---------- */
Object.assign(SHL_DATA.ENEMIES, {
  zn_changyou: { name: '長右', g: '長', lv: 30, hp: 40, dmg: [5, 9], spd: 14, armor: 1, beast: true, pat: ['atk', 'spell', 'atk', 'guard'], spell: { name: '長吟', dmg: [4, 7] }, verbs: { spell: '仰頭長吟，聲音鑽進耳朵' }, skin: [1, 1], meat: [0, 1] },
  zn_huahuai: { name: '猾褢', g: '猾', lv: 42, hp: 72, dmg: [8, 12], heavy: [16, 22], spd: 8, armor: 3, beast: true, pat: ['atk', 'charge', 'atk', 'guard'], skin: [1, 2], meat: [1, 2] },
  zn_snake: { name: '赤蛇', g: '蛇', lv: 18, hp: 20, dmg: [3, 6], spd: 12, armor: 0, beast: true, pat: ['atk', 'poison', 'atk'], skin: [0, 1], meat: [0, 1] },
  zn_smug: { name: '私銅販子', g: '販', lv: 22, hp: 36, dmg: [5, 8], heavy: [12, 15], spd: 10, armor: 2, pat: ['atk', 'charge', 'guard', 'atk'], silver: [4, 10], drop: ['yzu_ingot', 0.4] }
});
Object.assign(THREAT, { zn_smug: ['看什麼看？銅是我的。', '朱雀的狗腿子！', '識相的就滾。'], zn_changyou: ['（嗚——嗚——像人在吟詩）', '（四隻耳朵一齊豎起來）'], zn_huahuai: ['（喉嚨裡呼嚕呼嚕）', '（背上的鬃毛一根根豎起）'] });
SHL_LORE.CODEX.c_zn_changyou = SHL_LORE.CODEX.c_zn_changyou || { cat: '異獸', title: '長右', text: '南山經：「長右之山……有獸焉，其狀如禺而四耳，其名長右，其音如吟，見則郡縣大水。」柢山上的撿石人說，聽見山上有人吟詩，那年梯田就要被水沖。' };
SHL_LORE.CODEX.c_zn_huahuai = SHL_LORE.CODEX.c_zn_huahuai || { cat: '異獸', title: '猾褢', text: '南山經：「堯光之山……有獸焉，其狀如人而彘鬣，穴居而冬蟄，其名曰猾褢，其音如斲木，見則縣有大繇。」成山村的人說，見了牠，朱雀軍就要來徵夫了。' };
SHL_LORE.CODEX.c_zn_zhuque = SHL_LORE.CODEX.c_zn_zhuque || { cat: '勢力', title: '朱雀軍', text: '南山的兵，治所鎮南城，守火山口外圍的關卡。統帥朱凝霜是個年輕的女將，立過「不抓丁」的軍令，被別軍笑天真，硬是撐下來了。' };
KILL_HOOKS.push((e) => {
  if (e.k !== 'mon') return;
  if (e.mon === 'zn_changyou') loreAdd('c_zn_changyou', '獵殺');
  if (e.mon === 'zn_huahuai') { loreAdd('c_zn_huahuai', '獵殺'); const q = S.zn && S.zn.q4; if (q && q.st === 'on') { q.st = 'kill'; log('猾褢倒下了。回成山村跟老農說一聲。', 'good'); } }
});

/* ---------- 地點、天候、窩、採集 ---------- */
const ZN2_AREAS = [
  ['柢山', 13, 13, 13, 12],
  ['鎮南義莊', 15, 44, 8, 6, { nocamp: '白幡底下不是睡覺的地方。' }],
  ['朱雀營', 56, 69, 21, 8, { nocamp: '營裡不許外人露宿，巡營的兵會把你攆出去。' }],
  ['東門外・成山村', 98, 37, 13, 20],
  ['鎮南城', 57, 35, 28, 24, { nocamp: '城裡不許露宿。去客店。' }],
  ['紅土坡', 28, 56, 130, 95]
];
for (const a of ZN2_AREAS) AREA_ID[a[0]] = 'zhennan';
SHL_DATA.WILDS.zhennan = { risk: '中', wood: '中', scene: '紅土坡上一座赤牆大城，日頭一落，滿城燈籠。', points: [{ id: 't1', kind: 'track', enemy: 'zn_snake', max: 2, label: '赤蛇蛻' }] };
// 南山的天：不下雪；夏天午後常有一陣雷雨
{ const W0 = SHL_TIME.weatherHere; SHL_TIME.weatherHere = function (t, loc) {
  let w = W0(t, loc); if ((loc || (typeof S !== 'undefined' && S && MAPS[mapId()] || {}).wx) !== 'zhennan') return w;
  if (w === 'snow') w = 'rain'; else if (w === 'blizzard') w = 'downpour';
  const h = Math.floor(t / 60) % 24; if (SHL_TIME.seasonOf(t) === 1 && h >= 14 && h < 17 && h2(Math.floor(t / 1440), 3, 3801) < 0.3) w = 'downpour';
  return w;
}; }
const ZN2_LAIRS = [
  { x: 12, y: 10, m: 'zn_changyou', max: 2, label: '四隻耳朵的猴影', rad: 5, tr: [14, 12] },
  { x: 10, y: 69, m: 'zn_huahuai', max: 1, label: '洞口的硬鬃', rad: 4, tr: [13, 69] },
  { x: 28, y: 72, m: 'zn_snake', max: 2, label: '赤蛇蛻', rad: 4, tr: [30, 71] },
  { x: 104, y: 64, m: 'zn_snake', max: 1, label: '赤蛇蛻', rad: 4, tr: [102, 63] },
  { x: 96, y: 72, m: 'zn_smug', max: 2, label: '私銅販子的火堆', rad: 4, tr: [93, 71], night: 1 }
];
Object.assign(GN, { [O.GN_ZN2_FISH]: { item: 'zn_fish', kind: 'herb' } });
const ZN2_LAYOUT = { 柢山: [[O.GN_ZN2_FISH, 4]], 鎮南義莊: [], 朱雀營: [], '東門外・成山村': [], 鎮南城: [], 紅土坡: [[O.GN_ZN2_FISH, 1]] };

/* ---------- 位置 ---------- */
const ZN2_GATES = { n: [[55, 12], [56, 12], [57, 12]], s: [[55, 58], [56, 58], [57, 58]], w: [[30, 33], [30, 34], [30, 35]], e: [[84, 33], [84, 34], [84, 35]] };
const ZN2_JAIL = [49, 16], ZN2_EVID = K(52, 21), ZN2_INN = { pos: [36, 42], bed: [35, 43] };
const ZN2_RING_POSTS = [[56, 30], [56, 38], [52, 34], [60, 34], [53, 31], [59, 31], [53, 37], [59, 37]];
const ZN2_STALLS = [[35, 46, 0], [40, 46, 1], [45, 46, 2], [50, 46, 3], [61, 46, 4], [66, 46, 5], [71, 46, 6], [76, 46, 7], [38, 49, 0], [48, 49, 6], [64, 49, 1], [74, 49, 7]];
const ZN2_LAMP_PAIRS = [[33, 45, 33, 50], [43, 45, 43, 50], [53, 45, 53, 50], [59, 45, 59, 50], [69, 45, 69, 50], [79, 45, 79, 50],
  [54, 17, 58, 17], [54, 23, 58, 23], [54, 52, 58, 52], [36, 32, 36, 36], [45, 32, 45, 36], [67, 32, 67, 36], [76, 32, 76, 36]];
const ZN2_BRAWL_AT = [[43, 47], [62, 48], [69, 47]];
const ZN2_LAUNCH = [44, 64], ZN2_TARGETS = [[40, 68], [37, 72], [42, 75]];   // 近、中、遠
const ZN2_YGATE = { exit: [0, 27], guard: [6, 26] };   // 炎州那邊的火口西關
const znWhere = (x, y) => (y >= 45 && y <= 50 ? '夜市街' : x >= 46 && x <= 66 && y >= 26 && y <= 42 ? '擂台' : x >= 55 && x <= 57 ? '南北大街' : y >= 33 && y <= 35 ? '東西大街' : y > 50 && x < 55 ? '貧民區' : '');
// 屋子：赤牆、紅磚地
const ZN2_BLD = [
  { id: 'zn_b_fu', n: '鎮南將軍府', x: 33, y: 15, w: 13, h: 9, doors: [[39, 23, {}]], wins: [[36, 23], [42, 23]] },
  { id: 'zn_jail', n: '巡城司', x: 47, y: 15, w: 7, h: 8, doors: [[50, 22, {}], [50, 18, { always: 3, inner: 1 }]], wins: [[48, 22]] },
  { id: 'zn_b_tong', n: '赤銅器行', x: 59, y: 15, w: 8, h: 7, doors: [[62, 21, {}]], wins: [[60, 21], [65, 21]] },
  { id: 'zn_b_star', n: '鎮南天星商號', x: 68, y: 15, w: 13, h: 8, doors: [[74, 22, {}]], wins: [[70, 22], [78, 22]] },
  { id: 'zn_b_inn', n: '鎮南客店', x: 33, y: 37, w: 11, h: 8, doors: [[38, 37, {}], [36, 41, { always: 2, room: 'r1', inner: 1 }]], wins: [[35, 37], [41, 37]], iw: [[34, 41, 42, 41]] },
  { id: 'zn_b_dawn', n: '鎮南破曉分營', x: 73, y: 37, w: 9, h: 7, doors: [[77, 37, {}]], wins: [[75, 37], [79, 37]] },
  { id: 'zn_b_h5', n: '民居', x: 68, y: 25, w: 7, h: 6, doors: [[71, 30, {}]], wins: [[73, 30]], house: 1 },
  { id: 'zn_b_h1', n: '民居', x: 33, y: 51, w: 6, h: 5, doors: [[35, 51, {}]], wins: [[37, 51]], house: 1 },
  { id: 'zn_b_h2', n: '民居', x: 40, y: 51, w: 6, h: 5, doors: [[42, 51, {}]], wins: [[44, 51]], house: 1 },
  { id: 'zn_b_shrine', n: '萬神神龕', x: 47, y: 51, w: 7, h: 5, doors: [[50, 51, {}]], wins: [[48, 51]] },
  { id: 'zn_b_h3', n: '民居', x: 60, y: 51, w: 7, h: 5, doors: [[63, 51, {}]], wins: [[61, 51], [65, 51]], house: 1 },
  { id: 'zn_b_h4', n: '民居', x: 68, y: 51, w: 7, h: 5, doors: [[71, 51, {}]], wins: [[69, 51], [73, 51]], house: 1 },
  { id: 'zn_b_ars', n: '朱雀營火器庫', x: 60, y: 62, w: 9, h: 6, doors: [[64, 62, { night: 2 }]], wins: [[66, 62]] },
  { id: 'zn_b_barr', n: '朱雀營房', x: 60, y: 69, w: 11, h: 6, doors: [[65, 69, {}]], wins: [[62, 69], [68, 69]] },
  { id: 'zn_b_yi', n: '停靈屋', x: 10, y: 42, w: 8, h: 6, doors: [[13, 42, {}]], wins: [] },
  { id: 'zn_b_v1', n: '成山村的屋', x: 96, y: 27, w: 6, h: 5, doors: [[98, 31, {}]], wins: [[100, 31]], house: 1 },
  { id: 'zn_b_v2', n: '成山村的屋', x: 102, y: 44, w: 6, h: 5, doors: [[104, 44, {}]], wins: [[106, 44]], house: 1 }
];
for (const b of ZN2_BLD) { Object.assign(b, { map: 'zhennan', wall: O.WALL_S, floor: G.ZN2_FLOOR }); BIDX[b.id] = BLD.length; BLD.push(b); }
Object.assign(BUSE, { zn_b_tong: ['銅', '赤銅器'], zn_b_star: ['商', '天星的貨'], zn_b_inn: ['棧', '住店'], zn_b_ars: ['火', '火器'] });
Object.assign(BUSE_COL, { 銅: '#e8804a', 火: '#ff9a3a' });
Object.assign(BSIGN, { zn_b_inn: 'ale', zn_b_tong: 'star', zn_b_star: 'star' });

/* ---------- 人 ---------- */
// 朱雀兵紅甲金邊；市民穿得薄而豔；夜市攤主各有招牌
const ZN2_LOOK = {
  zq: (o) => Object.assign({ head: 'helmet', hair: '#1e1614', skin: 2, body: 'armor', cloth: '#b5382c', trim: '#e0b040', pants: '#3a1a16' }, o),
  folk: (o) => Object.assign({ hair: '#1e1614', skin: 2, body: 'tunic', cloth: '#d8804a', pants: '#5a3a2a' }, o),
  silk: (o) => Object.assign({ hair: '#1e1614', skin: 1, body: 'silk', cloth: '#e0503a', trim: '#f0c040', pants: '#6a2a22' }, o)
};
const ZN2_NPCS = (function () {
  const nm = NPC_GEN.nameOf, L = ZN2_LOOK;
  const p = (id, role, job, sex, temper, o) => Object.assign({ id, n: o.n || nm(id + '#zn', job, sex, job === 'kid'), role, job, temper, lvl: 5, per: 5, map: 'zhennan', lookAsIs: 1 }, o);
  const sol = (id, role, temper, o) => p(id, role, 'soldier', 'm', temper, Object.assign({ guard: 1, brave: 1, lvl: 10 }, o));
  const night = (stall, home) => ({ pos: stall, bed: home, sleep: [5, 15], sched: [[3, home[0], home[1], 1], [15, home[0], home[1], 1], [18, stall[0], stall[1], 0]] });
  return [
    p('zn_general', '鎮南將軍', 'soldier', 'f', 'frank', { n: '朱凝霜', brave: 1, lvl: 16, look: L.zq({ head: 'long', hairpin: 1, fem: 1, build: 'tall', hand: 'sword', back: 'flag', skin: 1 }), pos: [39, 20], bed: [44, 16], sleep: [4, 11],
      sched: [[11, 39, 20, 1], [16, 40, 27, 2], [19, 56, 28, 1], [23, 39, 20, 1]],
      lines: ['朱雀不抓丁。要當兵，自己來，打贏擂台。', '上頭又催三百人。我回了：沒有。', '別軍笑我天真。我的兵沒有一個是綁來的。', '九幽殿的人混在夜市。我等他們動手。', '甄信話多。話多的人擋門最好。', '段律的手比他的帳準。帳我另找人算。', '營裡的飯我吃過了。別聽甄信的。', '火口西關的銅，一車都不能少。'], warm: ['三百人。我拿什麼給？擂台上那幾十個？', '你不是兵。所以這話我能跟你說。', '我爹在長右村打漁。我十四歲走的。'] }),
    p('zn_huoqi', '朱雀營火器監', 'soldier', 'm', 'quiet', { n: '段律', shop: 'zn_s_ars', brave: 1, lvl: 12, look: L.zq({ head: 'band', body: 'apron', cloth: '#5a2a22', build: 'stout', hand: 'hammer', scar: 1, beardStyle: 'full', wrinkle: 1 }), pos: [64, 65], bed: [67, 64], sleep: [0, 7],
      sched: [[7, 64, 65, 1], [17, 46, 65, 2], [21, 64, 65, 1]],
      lines: ['火藥不認人。手抖的別碰。', '這隻手的疤？試射炸的。所以現在要人替我試。', '火箭三錢藥。少一分飛不到，多一分炸膛。', '引線一受潮，點了也是悶的。', '說話跟配藥一樣，多一個字都會炸。', '夜市賣炮的那個，一年浪費我兩斤硝。', '義莊的史阿麥又來量我的手了。還早。', '將軍要的不是火器，是不死人的火器。'], warm: ['你手穩。引線剪到一指半，記住。', '藥要用絹篩三遍。篩兩遍的人，都在義莊。', '我師父炸沒了一隻眼。他說：值。我不信。'] }),
    p('zn_xiaowei', '朱雀營校尉', 'soldier', 'm', 'alert', { n: '甄信', brave: 1, lvl: 12, look: L.zq({ build: 'stout', hand: 'spear', back: 'shield', beardStyle: 'stubble' }), pos: [58, 61], bed: [69, 73], sleep: [1, 8],
      sched: [[8, 58, 61, 1], [20, 57, 59, 1]],
      lines: ['將軍說了，營裡的事先找我。', '將軍說，押銅、巡營都缺人。你行嗎？', '將軍說不見客。你也是客。', '將軍說祝部看我們的銅車，像看賊。', '將軍說，飯要按時吃。她自己不吃。', '破曉那個趙征，又跟我搶東門外的崗。', '將軍說……算了，將軍什麼都沒說。'], warm: ['我說句自己的：將軍三天沒好好吃飯了。', '我說，你比營裡一半的人靠得住。', '我說的，不是將軍說的。記住這個。'] }),
    p('zn_drum', '擂台司鼓', 'drifter', 'm', 'frank', { n: '溫福', lvl: 9, brave: 1, look: L.folk({ head: 'bald', body: 'bare', build: 'stout', cloth: '#a8302a', pants: '#2a1a14', hand: 'club', beardStyle: 'full' }), pos: [62, 31], bed: [73, 26], sleep: [5, 15],
      sched: [[15, 73, 27, 1], [18, 62, 31, 0]],
      lines: ['咚！上台的報名，下台的押注！', '擂台不死人。打到兩成判輸，下台算認輸。', '敲完擂台的鼓，我還得上城樓打更。', '三十年，一更一更，一夜沒漏過。', '你昨夜幾更出的門？我都記著呢。', '許阿梅罰錢罰上癮了，攤主見她就躲。', '連贏三場的，將軍都要多看你一眼。', '燈會？我只聽過。那三夜我在城樓上。'], warm: ['跟你說，三更天，器行的後門開過。', '半夜出門的人，我都不說。你也別說。', '鼓槌換過七副，手還是這雙。'] }),
    p('zn_shiling', '夜市市令', 'drifter', 'f', 'alert', { n: '許阿梅', lvl: 8, look: L.silk({ head: 'bun', build: 'thin', hand: 'book', cloth: '#7a2a5a', fem: 1, hairpin: 1 }), pos: [57, 45], bed: [48, 21], sleep: [5, 14],
      sched: [[14, 51, 20, 1], [17, 57, 45, 0]],
      lines: ['第一條：夜市不許動刀。犯了罰十兩。', '第二條：不許強買。犯了罰五兩，貨退回。', '第三條：扒手送巡城司。錢袋掛前面。', '七個攤主，七桿秤，沒一桿我信得過。', '溫福昨夜又敲錯一更，害我早收了攤。', '罰錢不是我愛，是規矩寫著。', '有幾張生面孔，天天來、什麼都不買。'], warm: ['你眼睛尖。幫我看看哪攤的秤翹得高。', '罰單寫了三十年，沒罰過自己人。今年想破例。', '跟你說吧，那七個合起來騙我，我裝不知道。'] }),
    p('zn_star', '鎮南天星商號掌櫃', 'trader', 'm', 'frank', { n: '周東市', shop: 'zn_s_star', look: L.folk({ head: 'cap', hand: 'abacus', cloth: '#2f4a7a', build: 'tall' }), pos: [74, 19], bed: [79, 16], sleep: [1, 9], sched: [[9, 74, 19, 1]],
      lines: ['天星的貨，山南山北一個價。', '赤銅鏡往北帶，到鎮北城翻一倍。', '今天進了四十二盞燈籠，賣了三十八。', '招搖的沈掌櫃客氣得我起雞皮疙瘩。', '器行的許老闆嫌我壓價。他壓得更兇。'], warm: ['船籍名冊在我櫃裡。誰的船沒回來，我都查得到。', '你在天星的信用，我記了一筆好的。'] }),
    p('zn_tong', '赤銅器行老闆', 'trader', 'm', 'stingy', { n: '許歸舟', shop: 'zn_s_tong', look: L.folk({ head: 'futou', hand: 'abacus', cloth: '#b8602a', build: 'stout', beardStyle: 'goatee' }), pos: [62, 18], bed: [65, 19], sleep: [5, 15], sched: [[15, 62, 18, 1]],
      lines: ['白天熱，銅都燙手。天黑了再來挑。', '魚石拿來，我拿去鑲鏡背。成色差的不收。', '鏡子照照可以，指紋別留。', '夜市那個端木賣的，是我淘汰的次品。', '天星的周東市，壓價壓得比我還狠。', '那種銅？我這裡只有官印的。你問錯人了。', '豆花撿的魚石，十塊有三塊裂。我還是收。'], warm: ['你見過地道裡那些人？……他們認得我。', '我爹那代就有人往後門送銅。我沒收過。大概。', '真要查，賬冊上寫的是器行，不是許歸舟。'] }),
    p('zn_innkeep', '客店掌櫃', 'trader', 'f', 'mild', { n: '裴絲雨', inn: 1, look: L.folk({ head: 'kerchief', hand: 'ladle', cloth: '#c8702a', fem: 1, build: 'stout' }), pos: [38, 39], bed: [42, 38], sleep: [9, 13], sched: [[13, 38, 39, 1]],
      lines: ['白天睡、晚上逛，鎮南城就是這樣。房間白天也能睡。', '窗開著，晚上吵。耳塞自己備。', '喝完的碗別收，我看看碗底。', '你的茶渣往東歪，東邊有人等你。', '灶借你用。蛇段酒燜是我的拿手。', '包阿柱算命要錢，我不要。所以我算得準。', '萬神那個郝小麥勸我別看碗底。她看她的神。'], warm: ['你的碗底我不看了。看多了，就不準。', '我男人走那天，碗底也是往東歪。', '招搖的阮嫂以前在我這兒掌勺，手重，鹽多。'] }),
    p('zn_dawn', '鎮南破曉什長', 'soldier', 'm', 'frank', { n: '趙征', brave: 1, lvl: 11, look: L.folk({ head: 'helmet', body: 'leather', cloth: '#6a4a2a', build: 'thin', hand: 'saber', back: 'pack' }), pos: [77, 40], bed: [80, 42], sleep: [23, 6], sched: [[6, 77, 40, 1]],
      lines: ['朱雀跟破曉處得來。誰也不欠誰。', '東門外那幾個私銅販子，老子盯三個月了。', '甄信那小子，什麼都「將軍說」。他自己沒嘴？', '賭你一兩：今晚擂台紅方贏。', '破曉不收逃兵。逃過一次的，還會再逃。'], warm: ['你比甄信那小子強。我說的，不是破曉說的。', '地道的口子，老子知道兩個。不白告訴你。'] }),
    p('zn_wanshen', '萬神神龕的施粥婆', 'priest', 'f', 'mild', { n: '郝小麥', look: L.folk({ head: 'veil', body: 'robe', cloth: '#c8a050', fem: 1, wrinkle: 1, hand: 'ladle' }), pos: [49, 53], bed: [52, 54], sleep: [22, 5],
      sched: [[5, 49, 53, 1], [11, 46, 50, 1], [14, 49, 53, 1]],
      lines: ['萬神不挑人。餓了就來喝碗粥。', '貧民區的人白天熱得睡不著，夜裡去夜市打零工。', '萬神說……咳，粥要趁熱喝。', '軍城裡不好多說。你懂的，我就不說了。', '粥送一桶去義莊，史阿麥從來不謝。'], warm: ['萬神的事，你想聽我才說。……你想聽？', '裴絲雨看碗底，我看人。我們兩個都不準。'] }),
    p('zn_yizhuang', '鎮南義莊殮師', 'drifter', 'm', 'quiet', { n: '史阿麥', look: L.folk({ head: 'hood', build: 'thin', hand: 'cane', cloth: '#d8d4c8', wrinkle: 1 }), pos: [16, 40], bed: [16, 43], sleep: [21, 5], sched: [[5, 16, 40, 1]],
      lines: ['擂台不死人，可火藥會。試射場抬回來的，都在這兒。', '天熱，放不久。三天內得埋。', '今年第十一個。段律的營裡占了四個。', '你這身量……五尺六。我順口量的。', '郝小麥的粥，我收了。謝？謝什麼。'], warm: ['你要是哪天抬進來，我給你挑塊好板。不收錢。', '段律的手我量過兩次了。他還活著，好。'] }),
    p('zn_farmer', '成山村老農', 'herb', 'm', 'mild', { n: '杜桃林', look: L.folk({ head: 'straw', build: 'thin', hand: 'hoe', cloth: '#7a6a4a', wrinkle: 1, beardStyle: 'goatee' }), pos: [95, 40], bed: [97, 28], sleep: [20, 4],
      sched: [[4, 95, 40, 2], [11, 99, 33, 1], [14, 95, 40, 2], [18, 97, 29, 1]],
      lines: ['年輕的都進城了，梯田荒了一半。', '夜裡田邊有東西刨土，像人又不是人。', '老話說，長右叫一聲，河漲一尺。', '燈會抽的籤是上上，今年收成錯不了。', '老伴說籤是騙錢的。她燈會一回都沒去過。', '甘蔗今年長得好，砍兩根去，別客氣。', '柢山上的吟聲，豆花也聽見了。不是我耳背。'], warm: ['你要是肯留下，東邊那兩塊田給你種。', '兒子在城裡打擂台。你見了，叫他回家吃飯。', '長右的肉別吃。老話說的，我信。'] }),
    p('zn_farmw', '成山村的媳婦', 'herb', 'f', 'frank', { n: '蒲莉', look: L.folk({ head: 'kerchief', hand: 'basket', cloth: '#5a8a4a', fem: 1 }), pos: [103, 40], bed: [106, 47], sleep: [21, 5],
      sched: [[5, 103, 40, 2], [12, 104, 42, 1], [15, 100, 52, 2], [19, 105, 46, 1]],
      lines: ['桂花糖的桂花是我們村的。賣糖的那老頭壓價。', '兒子在城裡打擂台，一個月才回一趟。', '籤？上上？那田怎麼還荒著一半？', '老頭子又說長右叫了。你聽見了？我沒有。', '你也是來看梯田的？看完了，下來幫個忙？'], warm: ['老頭子嘴上說信籤，夜裡偷偷去田邊守。', '你要是見了我兒子，別說我想他。'] }),
    p('zn_stone', '撿魚石的', 'drifter', 'm', 'timid', { n: '令狐豆花', shop: 'zn_s_stone', look: L.folk({ head: 'wild', build: 'thin', back: 'basket', cloth: '#8a5a3a' }), pos: [16, 18], bed: [100, 28], sleep: [20, 6],
      sched: [[6, 16, 18, 3], [17, 98, 33, 2]],
      lines: ['柢、柢山以前是海。不然石頭裡哪來的魚？', '山上有東西在吟，像念書。我、我不往上走。', '許老闆說我的石頭裂。裂的他也收……', '一塊整條魚的，能換三天的飯。', '杜伯也聽見吟聲了。不、不是我一個。'], warm: ['我撿到過一塊，魚嘴裡還銜著小魚。沒、沒賣。', '你上柢山的話……帶上我？遠遠跟著就好。'] }),
    // 夜市攤主（白天睡，酉時出攤）
    p('zn_v_chuan', '辣串攤主', 'trader', 'f', 'frank', Object.assign({ n: '金歌月', shop: 'zn_s_chuan', look: L.silk({ head: 'kerchief', build: 'stout', hand: 'fan', cloth: '#e0503a', fem: 1 }), lines: ['辣串！三文一串，辣得你喊娘！', '不辣不要錢，辣了也要錢！', '快快快，炭正旺，晚一步就焦了！', '隔壁薛老頭賣一塊糖的工夫，我賣十串！', '吃完辣的別去買他的糖，那是騙小孩的！'], warm: ['給你挑肥的，別聲張，薛老頭會說我偏心。', '其實他的糖……解辣。我才不說。'] }, night([36, 46], [34, 54]))),
    p('zn_v_tang', '桂花糖攤主', 'trader', 'm', 'mild', Object.assign({ n: '薛陸程', shop: 'zn_s_tang', look: L.folk({ head: 'beard', hair: '#d8d0c0', build: 'thin', hand: 'ladle', cloth: '#e0a030', wrinkle: 1 }), lines: ['桂花糖……甜到心裡去。', '我在這條街……賣了四十年糖。', '辣串那丫頭……嗓門比炭還旺。', '慢慢挑，糖不會跑。', '桂花是成山村蒲莉家的……今年香。'], warm: ['跟你說……那桿秤的事，我知道是誰。', '四十年……那丫頭的娘，也在這兒賣過辣串。'] }, night([41, 46], [41, 54]))),
    p('zn_v_tong', '銅件攤主', 'trader', 'm', 'stingy', Object.assign({ n: '端木市聲', shop: 'zn_s_vtong', look: L.folk({ head: 'cap', build: 'stout', back: 'box', cloth: '#8a3a2a' }), lines: ['器行的貨我這裡便宜一成，只是小件。', '鏡子照照？照了要買啊。', '秤？秤是我自己的，準得很。別看。', '許歸舟說我賣他的次品？那他也別賣給我啊。', '一個銅錢一個銅錢，都是算過的。'], warm: ['給你算九折。別跟許阿梅說。', '秤砣的事……你知道了？那你也算半個自己人。'] }, night([46, 46], [61, 54]))),
    p('zn_v_pao', '火藥玩意攤主', 'trader', 'm', 'frank', Object.assign({ n: '令狐順達', shop: 'zn_s_pao', look: L.silk({ head: 'band', build: 'tall', hand: 'lantern', cloth: '#c83a2a', scar: 1 }), lines: ['響炮！一聲脆，嚇狗嚇狼嚇小鬼！', '啊？你說什麼？大聲點！炮放多了！', '真火藥？去營裡找段律！我這只有玩的！', '段律說我浪費硝？啊？聽不見！', '點引線別湊太近！看我這耳朵！'], warm: ['你說話我聽得見。你聲音大，好。', '年輕時我在火器營。段律那時還是學徒。'] }, night([51, 46], [65, 54]))),
    p('zn_v_ming', '算命先生', 'drifter', 'm', 'quiet', Object.assign({ n: '包阿柱', look: L.folk({ head: 'futou', build: 'thin', hand: 'book', cloth: '#3a4a7a', beardStyle: 'goatee' }), lines: ['今晚擂台哪邊贏？三兩，我替你算。', '算得準不準，看天，也看你。', '這位貴人，印堂發亮，三兩不貴。', '客店那個看碗底的？碗底哪有我的卦準。', '貴人慢走，明晚再來，卦象會變的。'], warm: ['跟你說實話，三成靠卦，七成靠看人。', '你這面相我算不出來。真的。不收錢。'] }, night([62, 46], [69, 54]))),
    p('zn_v_quan', '套圈攤主', 'trader', 'f', 'frank', Object.assign({ n: '尤匯川', look: L.silk({ head: 'twin', build: 'thin', hand: 'basket', cloth: '#3a7a4a', fem: 1 }), lines: ['兩兩三個圈！套中哪個拿哪個！', '最遠那面鏡子，今晚還沒人套中過。', '手抖？那就別套了，去隔壁買雜貨吧。', '蒲車馬又把攤子擺過線，占我半尺！', '套不中不丟人，不敢套才丟人。'], warm: ['跟你說，圈往左邊扔，那面鏡子底下墊高了。', '你套中過一次，我記得。手穩。'] }, night([67, 46], [73, 54]))),
    p('zn_v_huo', '雜貨貨郎', 'trader', 'm', 'mild', Object.assign({ n: '蒲車馬', shop: 'zn_s_huo', look: L.folk({ head: 'straw', build: 'stout', back: 'pole', cloth: '#7a5a3a' }), lines: ['今晚的貨跟昨晚不一樣，明晚又不一樣。', '炎州的灰餅、青丘的水，什麼都有一點。', '海菜一點，南薑一點，火石一點，慢慢看。', '尤匯川說我占她的地？那半尺本來是我的。', '東西不多，每樣都有一點，就是這樣。'], warm: ['我給你留了一點好的，別人來我說沒有。', '跟尤匯川吵了十年，她攤子不在，我還不慣。'] }, night([72, 46], [69, 26]))),
    // 夜市的扒手（看不出來；巡街時、或被扒了才看穿）
    p('zn_pp1', '閒逛的人', 'drifter', 'm', 'timid', { n: '岑阿強', look: L.folk({ head: 'band', build: 'thin', cloth: '#5a5a62' }), pos: [45, 48], bed: [37, 54], sleep: [6, 16],
      sched: [[16, 37, 53, 1], [19, 45, 48, 4], [23, 64, 47, 4]], lines: ['……看什麼？', '昨晚押黑方，差一點就贏了。', '輸？我那叫讓。今晚翻本。', '吳阿燕只看不押，膽小。'], warm: ['別跟人說我欠馮根三兩。', '你錢袋掛太鬆了。我、我只是提醒。'] }),
    p('zn_pp2', '閒逛的人', 'drifter', 'f', 'timid', { n: '吳阿燕', look: L.silk({ head: 'long', build: 'thin', cloth: '#6a3a5a', fem: 1 }), pos: [70, 47], bed: [63, 53], sleep: [6, 16],
      sched: [[16, 63, 53, 1], [19, 70, 47, 4], [23, 47, 48, 4]], lines: ['好熱鬧呀。', '……哎呀，撞到你了，對不住。', '我只看，不押。看比押好玩。', '岑阿強又輸了？他哪回贏過。'], warm: ['人多的地方，錢袋要捏在手心。我看得多。', '我手快，你信不信？……玩笑。'] }),
    // 閒人、孩子
    p('zn_fan', '搖扇的富家子', 'drifter', 'm', 'frank', { n: '馮根', look: L.silk({ head: 'futou', hand: 'fan', cloth: '#f0c040', trim: '#c83a2a', build: 'tall' }), pos: [70, 27], bed: [71, 26], sleep: [6, 15],
      sched: [[15, 70, 28, 1], [19, 57, 29, 3], [23, 56, 47, 4]], lines: ['白天？白天是給熱死的人過的。', '我押了紅方十兩。輸了也是一夜熱鬧。', '岑阿強借我三兩，說明天還。三年了。', '扇子扇了一夜，手痠。'], warm: ['我爹叫我去火器營。我怕炸。別說出去。', '你請我喝一碗，我請你三碗。爽快。'] }),
    p('zn_kid', '兵家的孩子', 'kid', 'm', 'mild', { n: '小路', look: { head: 'twin', hair: '#1e1614', skin: 2, body: 'kid', cloth: '#c83a2a', kid: 1 }, pos: [40, 28], bed: [44, 54], sleep: [2, 11], lively: 1,
      sched: [[11, 40, 28, 3], [18, 52, 41, 3]], lines: ['我長大要上擂台！先打火拳何七！', '桂花糖給我一塊嘛。', '火龍的龍頭我摸過！燙手！', '我爹在朱雀營，他說我腿短跑不快。'] }),
    // 兵：四座城門、兩個巡街兵（夜裡提燈籠）
    sol('zn_ge', '東門守兵', 'alert', { n: '尉遲恆', look: L.zq({ hand: 'spear' }), pos: [81, 32], sched: [[0, 81, 32, 0]], lines: ['東門出去是成山村，再往東過火口西關到炎州。', '鎮南城不關門。進出照規矩。', '炎州來的人，臉上都有灰，一看就知道。'] }),
    sol('zn_gs', '南門守兵', 'quiet', { n: '滕承禮', look: L.zq({ hand: 'spear', build: 'thin' }), pos: [54, 55], sched: [[0, 54, 55, 0]], lines: ['南門出去是朱雀營。再往南的路，通招搖鎮。', '營裡試射的時候，別往西邊靶場走。', '往招搖六個時辰，帶水。路上沒井。'] }),
    sol('zn_gn', '北門守兵', 'alert', { n: '賀伐', look: L.zq({ hand: 'sword', back: 'shield', build: 'stout' }), pos: [58, 15], sched: [[0, 58, 15, 0]], lines: ['北邊往鎮西的大路塌了，封著。', '要走只能繞炎州。', '我守北門三年，一個客人也沒放出去過。'] }),
    sol('zn_gw', '西門守兵', 'quiet', { n: '廖秉正', look: L.zq({ hand: 'bow', build: 'tall' }), pos: [33, 32], sched: [[0, 33, 32, 0]], lines: ['西門外是義莊，再往北是柢山。', '柢山上有會吟詩的猴，別信牠。', '義莊的白幡夜裡會動。是風。我說是風。'] }),
    sol('zn_p1', '巡街兵', 'alert', { n: '石征', lantern: 1, look: L.zq({ hand: 'lantern', back: 'spear', head: 'band' }), pos: [62, 72], bed: [61, 73], sleep: [7, 15],
      sched: [[0, 56, 24, 2], [2, 45, 47, 2], [4, 62, 72, 1], [15, 62, 72, 1], [18, 40, 47, 2], [20, 56, 41, 2], [22, 74, 47, 2]], lines: ['夜市不許動刀。', '看見扒手，喊一聲。', '燈籠滅了一盞，我得記下來。'] }),
    sol('zn_p2', '巡街兵', 'alert', { n: '燕定遠', lantern: 1, look: L.zq({ hand: 'lantern', back: 'shield', build: 'stout', head: 'cap' }), pos: [64, 72], bed: [63, 73], sleep: [7, 15],
      sched: [[0, 70, 47, 2], [2, 56, 28, 2], [4, 64, 72, 1], [15, 64, 72, 1], [18, 70, 47, 2], [20, 40, 47, 2], [22, 56, 30, 2]], lines: ['燈籠照得到的地方，都歸朱雀管。', '擂台那邊人擠，看好錢袋。', '巡一夜，辣串吃了八串。別告訴市令。'] })
  ];
})();
for (const d of ZN2_NPCS) { DEF[d.id] = d; AFF_GIFT[d.id] = GIFT_JOB[d.job] || GIFT_JOB.drifter; }
// 火口西關的守關兵（站在炎州那張圖上）
DEF.zn_yguard = { id: 'zn_yguard', n: NPC_GEN.nameOf('zn_yguard#zn', 'soldier', 'm'), role: '火口西關守關兵', job: 'soldier', temper: 'alert', lvl: 10, per: 5, map: 'yanzhou', lookAsIs: 1, guard: 1, brave: 1,
  look: ZN2_LOOK.zq({ head: 'mask', hand: 'spear', back: 'flag', build: 'tall' }), pos: ZN2_YGATE.guard, sched: [[0, ZN2_YGATE.guard[0], ZN2_YGATE.guard[1], 0]],
  lines: ['火口西關。朱雀令放行，沒有的交過關錢。', '臉上的濕布？擋灰。你也弄一塊。', '火口的風往西吹，往東的人得逆風走半天。'] };
AFF_GIFT.zn_yguard = GIFT_JOB.soldier || GIFT_JOB.drifter;
LW_REG.zhennan = { c: ['#e0503a', '#d8804a', '#f0c040', '#c83a2a', '#3a7a4a', '#7a2a5a'], p: ['#5a3a2a', '#6a2a22', '#3a1a16'], y: ['#f0c040', '#e0503a', '#fff0b0'], h: ['kerchief', 'band'], b: ['silk'] };
{ const st0 = stepTo; stepTo = function (e, tx, ty, maxN) { return st0(e, tx, ty, maxN || (CUR_MAP === 'zhennan' && e && e.k === 'npc' ? 12000 : undefined)); }; }

/* ---------- 店 ---------- */
Object.assign(SHOPS, {
  zn_s_star: { n: '鎮南天星商號', buys: 'all', stock: [['zn_mirror', 2, 30], ['zn_lantern', 4, 8], ['zn_candy', 6, 2], ['bread', 6, 2], ['tinder', 4, 3], ['pot_hp', 3, 7]] },
  zn_s_tong: { n: '赤銅器行', buys: ['x'], only: ['zn_fish', 'yzu_ingot', 'yzu_ore'], stock: [['zn_mirror', 4, 30], ['zn_lantern', 3, 8], ['yzu_pot', 1, 52]] },
  zn_s_ars: { n: '朱雀營火器庫', buys: ['beast'], stock: [['zn_rocket', 10, 14], ['zn_bomb', 5, 22], ['zn_jia', 1, 70], ['ration', 6, 4]] },
  zn_s_chuan: { n: '辣串攤', stock: [['zn_chuan', 20, 2]] },
  zn_s_tang: { n: '桂花糖攤', stock: [['zn_candy', 20, 2]] },
  zn_s_vtong: { n: '銅件攤', stock: [['zn_mirror', 1, 27], ['zn_lantern', 4, 7]] },
  zn_s_pao: { n: '火藥玩意攤', stock: [['zn_pao', 8, 3], ['tinder', 4, 3], ['torch', 3, 3]] },
  zn_s_huo: { n: '雜貨攤', buys: 'all', stock: [['bread', 4, 2], ['tinder', 3, 3], ['zn_fish', 2, 7], ['zn_candy', 4, 2], ['yzu_water', 3, 5], ['yzu_cake', 4, 3], ['pot_hp', 2, 8], ['zn_lantern', 2, 8], ['ration', 3, 4], ['yzu_sulfur', 2, 6], ['zn_pao', 3, 3]],
    daily() { const rows = this.stock.filter(r => ITEMS[r[0]]), d = S ? day() : 0; return rows.filter((r, i) => h2(d, i, 3803) < 0.45).slice(0, 5).map(([i, n]) => ({ id: i, n })); } },
  zn_s_stone: { n: '撿魚石的', stock: [['zn_fish', 4, 7]] }
});
const ZN2_SHOPS = ['zn_s_star', 'zn_s_tong', 'zn_s_ars', 'zn_s_chuan', 'zn_s_tang', 'zn_s_vtong', 'zn_s_pao', 'zn_s_huo', 'zn_s_stone'];
for (const id of ZN2_SHOPS) { SHOPS[id].stock = SHOPS[id].stock.filter(r => ITEMS[r[0]] || SHL_DATA.BASES[r[0]]); SHOP_CASH[id] = id === 'zn_s_star' || id === 'zn_s_tong' ? 200 : 60; }
const ZN2_NIGHTSHOP = ['zn_s_chuan', 'zn_s_tang', 'zn_s_vtong', 'zn_s_pao', 'zn_s_huo', 'zn_s_tong'];
const ZN2_NEED = { zn_rocket: ZNC.need, zn_bomb: ZNC.need, zn_jia: ZNC.need };
{ const C0 = canTrade; canTrade = function (e) {
  const sh = shopOf(e);
  if (ZN2_NIGHTSHOP.includes(sh) && !znMkt()) return `「白天熱，不做生意。酉時（${hhmm(ZNC.mkt[0] * 60)}）以後再來。」`;
  return C0(e);
}; }
{ const b0 = buy; buy = function (e, i, n) {
  const sh = shopOf(e), s = sh && S.shops[sh] && S.shops[sh][i];
  if (sh === 'zn_s_ars' && s && ZN2_NEED[s.id] && repOf('zhuque') < ZN2_NEED[s.id]) return `要朱雀軍聲望 ${ZN2_NEED[s.id]}（現在 ${Math.floor(repOf('zhuque'))}）。`;
  return b0(e, i, n);
}; }
PRICE_MULTS.push((e) => (e && shopOf(e) === 'zn_s_ars' && S.zn && S.zn.mem ? 0.9 : 1));

/* ---------- 夜市：扒手、套圈、算命 ---------- */
const ZN2_PP = ['zn_pp1', 'zn_pp2'];
function znPPSync() {
  const st = S.zn; if (!st) return; const n = znNight();
  for (const id of ZN2_PP) {
    const d = DEF[id], jailed = st.pp[id] === n;
    if (jailed && !d._jail) { d._jail = { pos: d.pos, sched: d.sched, sleep: d.sleep, bed: d.bed }; Object.assign(d, { pos: ZN2_JAIL.slice(), sched: [[0, ZN2_JAIL[0], ZN2_JAIL[1], 0]], sleep: null, bed: null });
      const e = S.ents.find(x => x.def === id && !x.dead); if (e && CUR_MAP === 'zhennan') { e.x = ZN2_JAIL[0]; e.y = ZN2_JAIL[1]; e._path = null; e.st = 'n'; } }
    else if (!jailed && d._jail) { Object.assign(d, d._jail); delete d._jail; }
  }
}
function znPPTick() {
  const st = znS(), n = znNight(); if (!znMkt() || P._away) return;
  for (const e of S.ents) {
    if (e.dead || !ZN2_PP.includes(e.def) || e.st === 's' || st.pp[e.def] === n) continue;
    const q = st.q1;
    if (q && q.st === 'on' && q.n === n && st.spot[e.def] !== n && mdist(e, P) <= 3) {
      st.spot[e.def] = n; UI.emote(e, '!'); UI.stopAuto();
      log(`${eName(e)}的手伸進了一個買糖的人的袖子——扒手！走過去抓住他。`, 'bad');
    }
    const f = znF('rob');
    if (st.rob !== n && mdist(e, P) === 1 && P.gold >= 6 && (f === undefined ? rnd() < 0.2 : !!f)) {
      const amt = ri(3, 6); P.gold -= amt; st.rob = n; st.lost = { n, amt, who: e.def }; st.spot[e.def] = n; UI.emote(e, '…');
      log(`人擠人，有人撞了你一下。你一摸腰間，錢袋輕了 ${amt} 兩——剛才撞你的那個${eName(e)}！`, 'bad'); UI.stopAuto();
    }
  }
}
function znCatch(e) {
  const st = znS(), n = znNight(); st.pp[e.def] = n; let line = '「我、我只是路過……」你扭住他的手腕，袖子裡滾出好幾個錢袋。';
  if (st.lost && st.lost.who === e.def && st.lost.n === n) { P.gold += st.lost.amt; line += `\n你的 ${st.lost.amt} 兩拿回來了。`; st.lost = null; }
  const q = st.q1; if (q && q.st === 'on' && q.n === n) q.pp = (q.pp || 0) + 1;
  facRep('zhuque', 1, '夜市抓扒手'); log(`你抓住了扒手${eName(e)}，巡街兵把人押去巡城司。`, 'good'); znPPSync(); UI.refresh();
  return line;
}
function znBrawlSync() {
  const q = S.zn && S.zn.q1, on = q && q.st === 'on' && q.n === znNight() && !q.brawl && znMkt();
  for (const [x, y] of ZN2_BRAWL_AT) { const k = K(x, y), want = on && q.bx === x && q.by === y;
    if (want && !OB[k] && !entAt(x, y) && !(P.x === x && P.y === y)) OB[k] = O.ZN2_BRAWL; else if (!want && OB[k] === O.ZN2_BRAWL) OB[k] = 0; }
}
Object.assign(ODEF[O.ZN2_BRAWL], {
  use() {
    const q = znS().q1; if (!q || q.st !== 'on') return;
    const end = (how) => { passTime(10, { safe: 1 }); q.brawl = 1; znBrawlSync(); log(how, 'good'); UI.refresh(); };
    UI.choice('吵架的人', '辣串攤前兩個漢子揪著領子，一個說被插了隊，一個說被踩了腳，旁邊圍了一圈看熱鬧的，攤子快被擠翻了。', [
      ['兩邊各勸兩句（10 分）', () => end('你一手按一個，各說了兩句。兩人瞪了半天，各自哼了一聲走了。看熱鬧的散了。')],
      ['請他們各吃一串辣串（2 兩）', () => { if (P.gold < 2) return log('銀兩不足。', 'bad'); P.gold -= 2; end('你買了兩串辣串一人塞一串。辣得說不出話，架也吵不下去了。旁邊的人笑成一片。'); }],
      ['先不管']]);
  },
  hint() { return { how: '撞上去', act: '勸架', t: '10 分', st: '夜市巡街', off: false }; }
});
// 套圈：三個圈，套中幾個拿什麼
const ZN2_QUAN_PRIZE = [null, ['zn_candy', 2], ['zn_lantern', 1], ['zn_mirror', 1]];
function znQuan() {
  if (P.gold < ZNC.quan) return '「兩兩三個圈。沒錢？看看也行。」';
  P.gold -= ZNC.quan; const f = znF('ring'), hit = [0, 1, 2].map(i => (f ? !!f[i] : rnd() < 0.35)), n = hit.filter(Boolean).length;
  const pz = ZN2_QUAN_PRIZE[n]; if (pz) addItem(pz[0], pz[1]);
  log(`你丟了三個圈：${hit.map(h => (h ? '中' : '落空')).join('、')}。${pz ? `拿到${ITEMS[pz[0]].n}${pz[1] > 1 ? ' ×' + pz[1] : ''}。` : '什麼也沒套到。'}`, pz ? 'good' : 'sys'); UI.refresh();
  return n === 3 ? '「三個全中！那面鏡子歸你了，今晚頭一個！」' : n ? '「中了！拿去！」' : '「差一點！再來一回？」';
}
// 算命：今晚下一場押注哪邊贏（七成準）
const znBetWin = (n, c) => { const f = znF('bet'); return f !== undefined ? f : h2(n, c, 3805) < 0.5 ? 0 : 1; };
function znMing() {
  if (P.gold < ZNC.ming) return '「三兩。先生不白算。」';
  P.gold -= ZNC.ming; const st = znS(), n = znNight(), c = st.bets.n === n ? st.bets.c : 0, w = znBetWin(n, c), say = h2(n, c, 3806) < 0.7 ? w : 1 - w;
  UI.refresh(); return `他掐著指頭唸了半天：「下一場……${say ? '黑方' : '紅方'}。信不信由你。」`;
}

/* ---------- 擂台：連打三場（大會的「圈裡比武」）；押注（兩個人在台上真打） ---------- */
const ZN2_AR_FOES = [
  { n: '石敢當', s: 2, pat: ['guard', 'atk', 'guard', 'charge'], look: { head: 'band', hair: '#1e1614', skin: 3, body: 'bare', build: 'stout', cloth: '#8a5a3a', pants: '#3a2a20', beardStyle: 'full' }, how: '守得死，冷不防一記重的' },
  { n: '火拳何七', s: 4, pat: ['atk', 'atk', 'charge', 'atk'], look: { head: 'kerchief', hair: '#1e1614', skin: 2, body: 'leather', build: 'thin', cloth: '#c83a2a', pants: '#2a1a14', scar: 1 }, how: '拳快，一拳接一拳' },
  { n: '雙刀阿蠻', s: 6, pat: ['atk', 'bleed', 'atk', 'bleed', 'guard'], look: { head: 'braid', hair: '#1e1614', skin: 2, body: 'silk', build: 'tall', cloth: '#2a2a3a', pants: '#1a1a20', hand: 'saber', back: 'sword', fem: 1 }, how: '雙刀放血' }
];
const ZN2_BET_NAMES = [['赤腳阿牛', '黑塔'], ['獨眼龍', '小霸王'], ['鐵頭', '快手劉'], ['南山熊', '火狐狸']];
{ const f0 = tnFoeType; tnFoeType = function (s, n, look) { const id = f0(s, n, look), z = ZN2_AR_FOES.find(f => f.n === n); if (z) FOE[id].pat = z.pat.slice(); return id; }; }
function znArS() { const st = znS(), n = znNight(); if (st.ar.n !== n) st.ar = { n, r: 0, lost: 0, fight: 0 }; if (st.bets.n !== n) st.bets = { n, c: 0 }; return st.ar; }
function znArenaWhy() {
  const ar = znArS();
  if (!znArena()) return `擂台 ${hhmm(ZNC.arena[0] * 60)} 開打，${hhmm(ZNC.arena[1] * 60)} 收。`;
  if (ar.lost) return '今晚你輸了。明晚再來。';
  if (ar.r >= 3) return '今晚三場你都贏了，擂主。';
  if (tnFight() || (S.zn && S.zn.bet)) return '台上正打著。';
  return '';
}
function znArenaGo() {
  const why = znArenaWhy(); if (why) return `「${why}」`;
  const ar = znArS(); if (ar.r === 0) { if (P.gold < ZNC.fee) return `「頭一場報名 ${ZNC.fee} 兩。」`; P.gold -= ZNC.fee; }
  const F = ZN2_AR_FOES[ar.r]; ar.fight = 1;
  tnFightStart('chal', F.s, F.n, F.look, ZNC.ring, [57, 32]);
  log(`司鼓擂起鼓：「第 ${ar.r + 1} 場——${F.n}！」對手跳上台等你。上擂台就開打；生命到兩成判輸，下台算認輸。`, 'sys'); UI.refresh();
  return `「${F.n}，${F.how}。上台吧！」`;
}
{ const d0 = tnChalDone; tnChalDone = function (won) {
  const ar = S.zn && S.zn.ar; if (!ar || !ar.fight) return d0(won);
  ar.fight = 0; const i = ar.r, drum = S.ents.find(e => e.def === 'zn_drum' && !e.dead);
  if (won) {
    ar.r++; P.gold += ZNC.purse[i]; facRep('zhuque', ZNC.arRep[i], '打擂台'); P.hp = Math.min(maxHp(), Math.round(P.hp + (maxHp() - P.hp) * 0.3));
    log(`台下一片叫好。司鼓遞上彩頭 ${ZNC.purse[i]} 兩。`, 'good');
    if (ar.r >= 3) { S.zn.champ = (S.zn.champ || 0) + 1; addItem('zn_mirror', 1); facRep('zhuque', 2, '當晚擂主'); log('三場全勝！司鼓把一面赤銅鏡掛到你脖子上：「今晚的擂主！」', 'good'); if (drum) say(drum, '「擂主——！」', { ms: 2400 }); }
    else if (drum) say(drum, `「贏了！下一場，${ZN2_AR_FOES[ar.r].n}！」`, { ms: 2200 });
  } else { ar.lost = 1; log('你輸了。台下有人噓、有人鼓掌。明晚再來。', 'bad'); if (drum) say(drum, '「下台！明晚再來！」', { ms: 1800 }); }
  save();
}; }
// 大會那邊的話說「白灰圈」，在這裡換成擂台
{ const t0 = tnFightTick; tnFightTick = function () {
  if (!(S.zn && S.zn.ar && S.zn.ar.fight)) return t0();
  t0(); for (const l of S.log.slice(-3)) if (typeof l.t === 'string') l.t = l.t.replace('你退出了白灰圈', '你下了擂台').replace(/白灰圈/g, '擂台').replace('走出圈', '下台'); UI.log();
}; }
// 押注：兩個人上台打；押中拿回兩倍（抽一成）
function znBetStart(side) {
  const st = znS(), n = znNight(); znArS();
  if (P.gold < ZNC.bet) return log('銀兩不足。', 'bad');
  P.gold -= ZNC.bet; const c = st.bets.c, w = znBetWin(n, c), nm = ZN2_BET_NAMES[(n + c) % ZN2_BET_NAMES.length];
  const mk = (k, at, look) => { const id = k ? 'zn_bB' : 'zn_bR'; FOE[id] = Object.assign({}, FOE.fest_s4, { name: nm[k] }); FOE_SPR[id] = look;
    const e = spawnFoe(id, at[0], at[1]); placeNear(e, at[0], at[1]); e.tnB = k; e.tnW = k === w ? 1 : 0; e.aw = 1; e.znB = 1; e.hx = e.x; e.hy = e.y; return e; };
  mk(0, [54, 34], { head: 'band', hair: '#1e1614', skin: 2, body: 'bare', build: 'stout', cloth: '#c83a2a', pants: '#6a1a14' });
  mk(1, [58, 34], { head: 'bald', hair: '#1e1614', skin: 3, body: 'bare', build: 'tall', cloth: '#2a2a30', pants: '#1a1a20' });
  st.bet = { n, side, w, t0: S.t, amt: ZNC.bet, nm };
  log(`你押了${side ? '黑方' : '紅方'}（${nm[side]}）${ZNC.bet} 兩。紅方${nm[0]}對黑方${nm[1]}，開打！`, 'sys'); UI.refresh();
}
function znBetTick() {
  const st = S.zn, b = st && st.bet; if (!b) return;
  const es = S.ents.filter(e => e.znB && !e.dead), lose = es.find(e => !e.tnW && e.hp <= e.mhp * 0.2);
  const far = mapId() !== 'zhennan' || mdist(P, { x: ZNC.ring[0], y: ZNC.ring[1] }) > 12;
  if (!(lose || es.length < 2 || S.t - b.t0 > 40 || far)) return;
  const we = es.find(e => e.tnW); if (we && !far) say(we, '「承讓！」', { ms: 1400 });
  S.ents = S.ents.filter(e => !e.znB); st.bet = null; st.bets.c++;
  const win = b.side === b.w, pay = Math.round(b.amt * 2 * 0.9);
  if (win) { P.gold += pay; log(`${b.nm[b.w]}贏了！你押中了，拿回 ${pay} 兩。`, 'good'); } else log(`${b.nm[b.w]}贏了。你押的${b.nm[b.side]}輸了，${b.amt} 兩沒了。`, 'bad');
  UI.refresh();
}
// 人在台邊看押注的那一場：沒按鍵也自己往下走（每 0.25 秒一步，照大會的做法）
setInterval(() => {
  if (typeof S === 'undefined' || !S || S.over || PANEL || ACT || HEAD || !S.zn || !S.zn.bet || !znHere()) return;
  if (performance.now() - (window._lastKey || 0) < 400) return;
  if (mdist(P, { x: ZNC.ring[0], y: ZNC.ring[1] }) > 12) return;
  passTime(2, { safe: 1 });
}, 250);

/* ---------- 試射（火器監）：三發，看靶的遠近配藥 ---------- */
const ZN2_DIST = ['近', '中', '遠'], ZN2_CHARGE = ['少放藥', '藥放一半', '藥放滿'];
function znShot(i) {
  const q = znS().q3, d = q.d[i];
  UI.choice(`試射・第 ${i + 1} 發`, `火器監插了一面小旗：這發打${ZN2_DIST[d]}靶（${['四十', '七十', '一百'][d]}步）。\n藥少了飛不到，多了飛過頭。`,
    ZN2_CHARGE.map((t, c) => [t, () => {
      const hit = c === d, tg = ZN2_TARGETS[d];
      ZN2_SHOTS.push({ x0: ZN2_LAUNCH[0], y0: ZN2_LAUNCH[1], x1: tg[0] + (hit ? 0 : (c - d) * 2), y1: tg[1] + (hit ? 0 : (c - d) * 2), t0: performance.now() });
      q.i = i + 1; if (hit) { q.hits++; OVAR[K(tg[0], tg[1])] = 1; }
      log(hit ? `火箭拖著一道火，正正扎進${ZN2_DIST[d]}靶，靶燒起來了。` : `火箭${c < d ? '飛到一半就栽進土裡' : '飛過了靶，落進後面的紅土坡'}。`, hit ? 'good' : 'bad');
      if (q.i >= 3) { q.st = 'done'; log(`三發打完，中了 ${q.hits} 發。回火器庫跟火器監說。`, 'sys'); }
      passTime(5, { safe: 1 }); UI.refresh();
    }]).concat([['先不打']]));
}
Object.assign(ODEF[O.ZN2_LAUNCH], {
  use() { const q = S.zn && S.zn.q3; if (!q || q.st !== 'on') return UI.info('試射台', '斜架上三支火箭朝著南邊的靶。試射的差事找火器庫的火器監。'); znShot(q.i); },
  hint() { const q = S.zn && S.zn.q3, on = q && q.st === 'on'; return { how: '撞上去', act: on ? '試射' : '看試射台', t: '', st: on ? `第 ${q.i + 1}／3 發・中 ${q.hits}` : '試射找火器監', off: false }; }
});

/* ---------- 施粥、義診、投軍 ---------- */
function znPorr() {
  const st = znS(); if (st.porr === day()) return '「一天一碗。明天再來。」';
  st.porr = day(); P.sat = Math.min(100, P.sat + ZNC.porr); log(`施粥婆給你舀了一碗稀粥。飽食 +${ZNC.porr}。`, 'good'); UI.refresh(); return '「慢點喝，燙。」';
}
function znHeal() {
  const st = znS(); if (st.heal === day()) return '「今天看過了。」'; if (P.hp >= maxHp()) return '「你好好的，不用看。」';
  st.heal = day(); P.hp = maxHp(); P.bleed = 0; log('施粥婆替你洗了傷口、敷上草藥。生命回滿。', 'good'); UI.refresh(); return '「萬神保佑。下回小心。」';
}
function znJoin() {
  const st = znS(), rep = Math.floor(repOf('zhuque'));
  if (rep < ZNC.join) return `「我不認得你。先替朱雀做點事。」（要朱雀軍聲望 ${ZNC.join}，現在 ${rep}）`;
  if (st.mem && countItem('zn_pai')) return '「你的名字在冊子上了。」';
  const again = st.mem; st.mem = 1; if (!countItem('zn_pai')) addItem('zn_pai', 1);
  if (!again) { facRep('zhuque', 2, '投了朱雀軍'); facRep('yanzhu', -2, '投了朱雀軍'); }
  log(again ? '將軍叫人補了一塊腰牌。' : '你的名字記進了朱雀軍的冊子，領了一塊朱雀腰牌：過火口西關不交錢，火器庫九折。', 'good'); UI.refresh();
  return again ? '「腰牌都能丟？下回丟的就是腦袋。」' : '「自己來的，我就收。朱雀不抓丁，也不養閒人。」';
}

/* ---------- 本事：朱雀翔（將軍教） ---------- */
skDef({ id: 'zn_quexiang', prof: 'quan', lv: 10, kind: 'act', way: 'teach', n: '朱雀翔', ic: 'sk_fire', all: 1,
  d: '朱雀軍的攻勢：身子一擰、兩臂一展，掃過身邊每一個敵人（80% 傷害），被掃到的燒起來兩息（每息 −3）。技能列上按。冷卻 5 手、疲累 5。',
  teach: [{ who: 'zn_general', fee: 40, hrs: 4, why: () => (repOf('zhuque') >= ZNC.teach ? '' : `要朱雀軍聲望 ${ZNC.teach}（現在 ${Math.floor(repOf('zhuque'))}）`) }],
  cd: 5, fat: 5, hv: 110,
  run(ctx) { for (const t of ctx.foes.slice()) { if (!t || t.dead) continue; const d = ctx.hit(t, 0.8, { label: '朱雀翔' }); if (d > 0 && !t.dead && t.hp > 0) t.poison = Math.max(t.poison || 0, 2); } UI.float(P.x, P.y, '朱雀翔', '#ff8a3a'); } });   // shortcut: 灼燒借中毒的每息扣血，同炎州〈祝火掌〉
WC_SAY.zn_general = ['「別光用手。用腰，用腳底下。朱雀展翅，是整個身子在轉。」', '（將軍在校場上一遍一遍掃過木人樁，你跟著轉。四個時辰後，木人樁焦了一圈。）'];

/* ---------- 對話：頭上的按鈕 ---------- */
Object.assign(HB, { zn_ar: ['a_attack', '上擂台'], zn_bet: ['ui_coin', '押注'], zn_q1: ['ui_quest', '夜市巡街'], zn_q2: ['ui_quest', '押赤銅'], zn_q3: ['ui_quest', '試射'], zn_q4: ['ui_quest', '田邊的東西'],
  zn_catch: ['ui_quest', '抓扒手'], zn_quan: ['ui_coin', '套圈'], zn_ming: ['ui_rumor', '算命'], zn_porr: ['bread', '討碗粥'], zn_heal: ['pot_hp', '義診'], zn_join: ['dogtag', '投軍'],
  zn_rules: ['ui_rumor', '問規矩'], zn_box: ['ui_quest', '交赤銅箱'] });
const ZN2_RULES = '「鎮南城的規矩：一、城門不關，夜市酉時開、寅時收；二、城裡不許動刀，擂台上除外；三、扒手、強買，送巡城司；四、火器只賣朱雀自己人。」';
{ const to0 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = to0(e, sub, atk); if (sub || e.k !== 'npc' || e.st === 's' || !/^zn_/.test(e.def)) return o;
  const i0 = o.findIndex(x => x.act === 'gift' || x.act === 'crime'), at = i0 < 0 ? o.length : i0, add = (x) => o.splice(at, 0, x), st = znS(), rep = Math.floor(repOf('zhuque')), n = znNight();
  if (e.def === 'zn_drum') {
    const ar = znArS(), why = znArenaWhy();
    add({ act: 'zn_ar', label: '上擂台', extra: why || `第 ${ar.r + 1} 場・${ZN2_AR_FOES[ar.r].n}・彩頭 ${ZNC.purse[ar.r]} 兩${ar.r ? '' : `・報名 ${ZNC.fee} 兩`}`, dis: !!why });
    const bw = !znArena() ? '擂台還沒開' : st.bet || tnFight() ? '台上正打著' : st.bets.c >= ZNC.betMax ? '今晚押夠了' : P.gold < ZNC.bet ? '銀兩不足' : '';
    add({ act: 'zn_bet', label: '押注', extra: bw || `每注 ${ZNC.bet} 兩・押中拿回 ${Math.round(ZNC.bet * 1.8)} 兩`, dis: !!bw });
  }
  if (e.def === 'zn_shiling') {
    const q = st.q1;
    if (!q || q.n !== n) add({ act: 'zn_q1', label: '夜市巡街', extra: znMkt() ? '抓一個扒手、勸一場架' : '夜市開了才巡', dis: !znMkt() });
    else if (q.st === 'on') add({ act: 'zn_q1', label: q.pp >= 1 && q.brawl ? '回報巡街' : '巡街', extra: `扒手 ${q.pp || 0}／1・勸架 ${q.brawl ? 1 : 0}／1` });
    add({ act: 'zn_rules', label: '問規矩', extra: '夜市・擂台・火器' });
  }
  if (ZN2_PP.includes(e.def) && st.spot[e.def] === n && st.pp[e.def] !== n) add({ act: 'zn_catch', label: '抓住他', extra: st.lost && st.lost.who === e.def ? `你被扒了 ${st.lost.amt} 兩` : '剛才看見他下手' });
  if (e.def === 'zn_xiaowei') {
    const q = st.q2;
    if (q && q.st === 'on') add({ act: 'zn_q2', label: '押赤銅', extra: '送到炎州西緣的火口西關' });
    else add({ act: 'zn_q2', label: '押赤銅', extra: st.q2d === day() ? '今天押過了' : '一箱赤銅送到火口西關', dis: st.q2d === day() });
  }
  if (e.def === 'zn_huoqi') {
    const q = st.q3;
    if (q && q.st === 'done') add({ act: 'zn_q3', label: '回報試射', extra: `中了 ${q.hits}／3` });
    else if (q && q.st === 'on') add({ act: 'zn_q3', label: '試射', extra: `試射台在營西・第 ${q.i + 1}／3 發` });
    else add({ act: 'zn_q3', label: '替我試射', extra: st.q3d === day() ? '今天試過了' : '三發火箭・看遠近配藥', dis: st.q3d === day() });
  }
  if (e.def === 'zn_general') add({ act: 'zn_join', label: st.mem ? '補領腰牌' : '投軍', extra: rep < ZNC.join ? `聲望 ${ZNC.join}（現在 ${rep}）` : st.mem ? (countItem('zn_pai') ? '已經投了' : '腰牌丟了') : '朱雀腰牌・炎祝部不高興', dis: rep < ZNC.join || (st.mem && countItem('zn_pai')) });
  if (e.def === 'zn_v_quan') add({ act: 'zn_quan', label: '套圈', extra: `${ZNC.quan} 兩・三個圈`, dis: !znMkt() || P.gold < ZNC.quan });
  if (e.def === 'zn_v_ming') add({ act: 'zn_ming', label: '算命', extra: `${ZNC.ming} 兩・今晚下一場押注`, dis: !znMkt() || P.gold < ZNC.ming });
  if (e.def === 'zn_wanshen') { add({ act: 'zn_porr', label: '討碗粥', extra: st.porr === day() ? '今天喝過了' : `飽食 +${ZNC.porr}`, dis: st.porr === day() }); add({ act: 'zn_heal', label: '義診', extra: st.heal === day() ? '今天看過了' : '生命回滿・一天一次', dis: st.heal === day() || P.hp >= maxHp() }); }
  if (e.def === 'zn_farmer') { const q = st.q4; if (!q || q.st !== 'done') add({ act: 'zn_q4', label: !q ? '田邊的東西' : q.st === 'kill' ? '回報：猾褢打死了' : '田邊的東西', extra: !q ? '夜裡刨田的' : q.st === 'kill' ? `${ZNC.hua.pay} 兩` : '西南紅土坡的洞' }); }
  if (e.def === 'zn_yguard') { const q = st.q2; if (q && q.st === 'on') add({ act: 'zn_box', label: '交赤銅箱', extra: countItem('zn_box') ? '朱雀營的銅' : '箱子不在身上', dis: !countItem('zn_box') }); add({ act: 'zn_rules', label: '問規矩', extra: '過關' }); }
  if (DEF[e.def].guard && /門/.test(DEF[e.def].role)) add({ act: 'zn_rules', label: '問規矩', extra: '進城的規矩' });
  return o;
}; }
{ const ip0 = interactPanel; interactPanel = function (e, line) {
  ip0(e, line); if (!HEAD || HEAD.e !== e || !HEAD.on || !/^zn_/.test(e.def)) return;
  const H = HEAD.on, done = function (s) { if (HEAD === this) this.line = s; };
  H.zn_ar = function () { done.call(this, znArenaGo()); };
  H.zn_bet = function () { headClose(); const nm = ZN2_BET_NAMES[(znNight() + znS().bets.c) % ZN2_BET_NAMES.length]; UI.choice('押注', `紅方${nm[0]}，黑方${nm[1]}。每注 ${ZNC.bet} 兩，押中拿回 ${Math.round(ZNC.bet * 1.8)} 兩。`, [[`押紅方（${nm[0]}）`, () => znBetStart(0)], [`押黑方（${nm[1]}）`, () => znBetStart(1)], ['算了']]); };
  H.zn_q1 = function () {
    const st = znS(), n = znNight(), q = st.q1;
    if (!q || q.n !== n) { const b = ZN2_BRAWL_AT[n % ZN2_BRAWL_AT.length]; st.q1 = { st: 'on', n, pp: 0, brawl: 0, bx: b[0], by: b[1] }; znBrawlSync(); return done.call(this, '「今晚人多。在夜市裡走兩圈：扒手有兩個生面孔，你走近了就看得出來；哪裡吵起來了去勸開。抓到一個、勸一場，回來找我。」'); }
    if (q.st === 'on' && q.pp >= 1 && q.brawl) { q.st = 'paid'; P.gold += ZNC.patrol.pay; facRep('zhuque', ZNC.patrol.rep, '夜市巡街'); UI.refresh(); return done.call(this, `「好，夜市安生了。」她數了 ${ZNC.patrol.pay} 兩給你。`); }
    done.call(this, '「還沒完。扒手、吵架的，都在夜市街上。」');
  };
  H.zn_catch = function () { done.call(this, znCatch(e)); };
  H.zn_rules = function () { done.call(this, e.def === 'zn_yguard' ? `「有朱雀令的（朱雀軍聲望 ${ZNC.join}）或朱雀腰牌，放行；沒有的交 ${ZNC.toll} 兩過關錢。往西六個時辰到鎮南城。」` : ZN2_RULES); };
  H.zn_q2 = function () {
    const st = znS(), q = st.q2;
    if (q && q.st === 'on') return done.call(this, countItem('zn_box') ? '「出東門，過成山村，到炎州西緣的火口西關，交給守關的。」' : '「箱子呢？！」（赤銅箱不在身上）');
    st.q2 = { st: 'on' }; st.q2d = day(); addItem('zn_box', 1); UI.refresh();
    done.call(this, '「這箱赤銅是炎州營的稅銅，要送回火口西關入帳。東門出去往東，約六個時辰。祝部的人看見會擺臉色，不用理。」');
  };
  H.zn_q3 = function () {
    const st = znS(), q = st.q3;
    if (q && q.st === 'done') { const pay = ZNC.fire.base + ZNC.fire.hit * q.hits; P.gold += pay; facRep('zhuque', q.hits >= 2 ? 2 : 1, '替火器監試射'); st.q3 = null; for (const [x, y] of ZN2_TARGETS) OVAR[K(x, y)] = 0; UI.refresh();
      return done.call(this, q.hits >= 2 ? `「中了 ${q.hits} 發，這批藥配得對。」他給了你 ${pay} 兩。` : `「才中 ${q.hits} 發……藥要重配。」他還是給了你 ${pay} 兩。`); }
    if (q && q.st === 'on') return done.call(this, '「試射台在營西，靶在南邊。一發一發來。」');
    const f = znF('range'); st.q3 = { st: 'on', i: 0, hits: 0, d: f ? f.slice(0, 3) : [ri(0, 2), ri(0, 2), ri(0, 2)] }; st.q3d = day();
    done.call(this, '「新配的一批火藥。試射台在營西，靶分近、中、遠。近的少放藥，中的放一半，遠的放滿。三發。」');
  };
  H.zn_join = function () { done.call(this, znJoin()); };
  H.zn_quan = function () { done.call(this, znQuan()); };
  H.zn_ming = function () { done.call(this, znMing()); };
  H.zn_porr = function () { done.call(this, znPorr()); };
  H.zn_heal = function () { done.call(this, znHeal()); };
  H.zn_q4 = function () {
    const st = znS(), q = st.q4;
    if (!q) { st.q4 = { st: 'on' }; return done.call(this, '「夜裡梯田邊有東西刨土，像人，背上一溜豬鬃，叫起來像砍木頭。西南紅土坡上有個洞，就是牠。」'); }
    if (q.st === 'kill') { q.st = 'done'; P.gold += ZNC.hua.pay; addItem('zn_candy', 3); facRep('zhuque', 1, '替成山村除了猾褢'); UI.refresh(); return done.call(this, `「好！見了牠就要徵夫，這下不用了。」他塞給你 ${ZNC.hua.pay} 兩，媳婦又塞了三塊桂花糖。`); }
    done.call(this, '「西南的紅土坡，岩壁下那個洞。」');
  };
  H.zn_box = function () {
    const st = znS(); if (!countItem('zn_box')) return done.call(this, '「箱子呢？」');
    takeItems('zn_box', 1); st.q2.st = 'done'; P.gold += ZNC.esc.pay; facRep('zhuque', ZNC.esc.rep, '押赤銅到火口西關'); facRep('yanzhu', -1, '朱雀的銅車過了關'); UI.refresh();
    log('不遠處兩個祝部的挑夫看著你交箱子，啐了一口。', 'sys');
    done.call(this, `守關兵驗了火漆：「對數。」他給了你 ${ZNC.esc.pay} 兩。`);
  };
}; }

/* ---------- 物件 ---------- */
const znInfo = (act) => ({ how: '撞上去', act, t: '', st: '', off: false });
Object.assign(ODEF[O.ZN2_STALL], {
  use(x, y, k) { const t = (OVAR[k] | 0) >> 1; UI.info('夜市攤', znMkt() ? ['炭爐上一排辣串滋滋響。', '糖罐、糖人，桂花香。', '小鏡子、銅鈴、銅簪。', '爆竹、煙花筒、響炮。', '卦桌、竹籤筒，一面「鐵口直斷」的幡。', '地上一圈圈擺著瓶罐和小玩意。', '什麼都有一點。', '一攤子紅燈籠。'][t] + '\n攤主在旁邊，找他買。' : '攤子用油布蓋著，捆著繩。白天熱，酉時才出攤。'); },
  hint() { return znInfo(znMkt() ? '看攤子' : '收著攤'); }
});
const ZN2_READ = {
  [O.ZN2_DRUM]: ['擂鼓', `大紅鼓。${hhmm(ZNC.arena[0] * 60)} 一響，擂台開打。報名、押注找司鼓。`],
  [O.ZN2_LBOARD]: ['擂台榜', () => `「鎮南擂台」\n每晚 ${hhmm(ZNC.arena[0] * 60)}–${hhmm(ZNC.arena[1] * 60)}。連打三場：${ZN2_AR_FOES.map(f => f.n).join('、')}。\n打到兩成判輸，下台算認輸。不死人。\n頭一場報名 ${ZNC.fee} 兩，彩頭 ${ZNC.purse.join('／')} 兩。三場全勝是當晚擂主。${S.zn && S.zn.champ ? `\n榜上有你的名字：擂主 ${S.zn.champ} 回。` : ''}`],
  [O.ZN2_PORRIDGE]: ['施粥鍋', '一大鍋稀粥，萬神神龕的施粥婆每天中午舀給貧民區的人。'],
  [O.ZN2_SHRINE]: ['萬神神龕', '一個小木龕裡擠著幾十尊泥塑的神，誰家的神都有。香爐裡插滿了香頭。'],
  [O.ZN2_CAVE]: ['洞口', '紅岩上一個黑洞，洞口的土被刨得亂七八糟，石縫裡卡著幾根又粗又硬的黑鬃。裡頭有股腥氣。'],
  [O.ZN2_CLIFF]: ['紅岩壁', '紅色的砂岩，一層一層，手一摸就掉渣。'],
  [O.ZN2_REDROCK]: ['紅石', '一塊紅砂岩，曬得燙手。'], [O.ZN2_BAMBOO]: ['竹叢', '一叢毛竹，竹葉沙沙響。夜市的竹籤、燈籠骨都是這個。'],
  [O.ZN2_TARGET]: ['試射靶', ODEF[O.ZN2_TARGET].t], [O.ZN2_RACK]: ['火器架', ODEF[O.ZN2_RACK].t], [O.ZN2_KEG]: ['火藥桶', ODEF[O.ZN2_KEG].t],
  [O.ZN2_FLAG]: ['朱雀旗', ODEF[O.ZN2_FLAG].t], [O.ZN2_GTOWER]: ['城門樓', ODEF[O.ZN2_GTOWER].t], [O.ZN2_ROPE]: ['擂台柱', ODEF[O.ZN2_ROPE].t], [O.ZN2_LPOST]: ['燈籠柱', ODEF[O.ZN2_LPOST].t],
  [O.ZN2_BANNER]: ['白幡', ODEF[O.ZN2_BANNER].t], [O.ZN2_FROCK]: ['魚形化石', ODEF[O.ZN2_FROCK].t], [O.ZN2_GUI]: ['桂樹', ODEF[O.ZN2_GUI].t], [O.ZN2_COPPER]: ['赤銅器', ODEF[O.ZN2_COPPER].t],
  [O.ZN2_TABLE]: ['長案', ODEF[O.ZN2_TABLE].t]
};
for (const id in ZN2_READ) Object.assign(ODEF[id], { use() { const [n, t] = ZN2_READ[id]; UI.info(n, typeof t === 'function' ? t() : t); }, hint() { return znInfo('看'); } });
Object.assign(ODEF[O.ZN2_FIRE], { hint() { return { how: '', act: '火', t: '', st: '燒著・踩上去掉血', off: true }; } });

/* ---------- 生成 ---------- */
let ZN2_STR = [];   // 燈籠串：[x0, y0, x1, y1]
function buildZhennan() {
  const N = MW * MH; GR = new Uint16Array(N).fill(G.ZN2_RED); OB = new Uint16Array(N); ROAD = new Uint8Array(N); ZN = new Int16Array(N).fill(-1); BIN = new Int16Array(N).fill(-1);   // BLD 已經超過 127 間：這張圖用 16 位元
  const put = (x, y, o, v) => { if (!inb(x, y)) return; const k = K(x, y); OB[k] = o; if (v !== undefined) OVAR[k] = v; };
  const wide = (x, y, o, v) => { put(x, y, o, v); put(x + 1, y, O.WIDE); };
  const gset = (x, y, g) => { if (inb(x, y)) GR[K(x, y)] = g; };
  const rect = (x0, y0, x1, y1, fn) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inb(x, y)) fn(x, y); };
  const road = (x, y) => { gset(x, y, G.ZN2_RED); ROAD[K(x, y)] = 1; };
  const slab = (x, y) => { gset(x, y, G.ZN2_SLAB); ROAD[K(x, y)] = 1; };
  const sign = (x, y, t) => { put(x, y, O.SIGN); SIGNS[K(x, y)] = t; };
  const cont = (x, y, o, lock, z, extra) => { put(x, y, o); CONT_INIT[K(x, y)] = Object.assign({ items: contItems(z, extra), lock, z }, extra || {}); };
  const free = (x, y) => inb(x, y) && !OB[K(x, y)] && ZN[K(x, y)] < 0;
  // 地：紅土坡的草、柢山的頁岩、成山村的梯田（東半荒了）、義莊、校場
  rect(0, 0, MW - 1, MH - 1, (x, y) => { if (vnoise(x / 6, y / 6, 3810) > .58) gset(x, y, G.ZN2_SLOPE); });
  rect(0, 0, 28, 30, (x, y) => { if (((x - 13) / 14) ** 2 + ((y - 13) / 14) ** 2 + (vnoise(x / 3, y / 3, 3811) - .5) * .5 < 1) gset(x, y, G.ZN2_SHALE); });
  rect(86, 14, 110, 60, (x, y) => gset(x, y, (x > 99 && vnoise(x / 5, y / 5, 3812) > .35) || vnoise(x / 4, y / 4, 3813) > .7 ? G.ZN2_TERRW : G.ZN2_TERR));
  rect(36, 61, 53, 76, (x, y) => gset(x, y, G.ZN2_YARD)); rect(70, 61, 80, 75, (x, y) => gset(x, y, G.ZN2_YARD));
  // 城：赤牆兩排厚，四門兩邊門樓
  const [X0, Y0, X1, Y1] = ZN2_RECT;
  rect(X0, Y0, X1, Y1, (x, y) => { if (x <= X0 + 1 || x >= X1 - 1 || y <= Y0 + 1 || y >= Y1 - 1) put(x, y, O.WALL_T); });
  for (const side in ZN2_GATES) for (const [x, y] of ZN2_GATES[side]) { const [dx, dy] = side === 'n' ? [0, 1] : side === 's' ? [0, -1] : side === 'w' ? [1, 0] : [-1, 0]; for (const [a, b] of [[x, y], [x + dx, y + dy]]) { put(a, b, 0); slab(a, b); } }
  for (const [x, y] of [[54, 12], [58, 12], [54, 58], [58, 58], [30, 32], [30, 36], [84, 32], [84, 36]]) put(x, y, O.ZN2_GTOWER);
  // 街：南北大街、東西大街、擂台廣場、夜市街
  rect(55, 14, 57, 56, slab); rect(32, 33, 82, 35, slab); rect(46, 26, 66, 42, slab); rect(32, 47, 82, 48, slab);
  rect(32, 49, 82, 50, (x, y) => { if (h2(x, y, 3814) < .5) slab(x, y); });
  // 擂台：圓台（半徑 3），八根火把柱、擂鼓、擂台榜、兩面朱雀旗
  rect(52, 30, 60, 38, (x, y) => { if (Math.hypot(x - ZNC.ring[0], y - ZNC.ring[1]) <= 3.3) { gset(x, y, G.ZN2_STAGE); ROAD[K(x, y)] = 0; } });
  for (const [x, y] of ZN2_RING_POSTS) put(x, y, O.ZN2_ROPE);
  put(62, 30, O.ZN2_DRUM); put(50, 29, O.ZN2_LBOARD); put(47, 27, O.ZN2_FLAG); put(65, 27, O.ZN2_FLAG); put(47, 41, O.ZN2_FLAG); put(65, 41, O.ZN2_FLAG);
  // 屋子
  for (const b of ZN2_BLD) {
    const bi = BIDX[b.id], x1 = b.x + b.w - 1, y1 = b.y + b.h - 1;
    rect(b.x, b.y, x1, y1, (x, y) => { ZN[K(x, y)] = bi; BIN[K(x, y)] = bi; gset(x, y, b.floor); put(x, y, x === b.x || x === x1 || y === b.y || y === y1 ? b.wall : 0); });
    for (const [ax, ay, bx, by] of b.iw || []) rect(ax, ay, bx, by, (x, y) => put(x, y, b.wall));
    for (const [x, y, d] of b.doors) { put(x, y, O.DOOR); DOORS[K(x, y)] = Object.assign({ b: bi }, d); }
    for (const [x, y] of b.wins) put(x, y, O.WIN_S);
  }
  const Z = BIDX;
  // 將軍府：長案、朱雀旗、火器架、床、箱
  wide(37, 18, O.ZN2_TABLE); put(34, 16, O.ZN2_FLAG); put(42, 16, O.ZN2_FLAG); put(34, 21, O.ZN2_RACK); put(44, 16, O.BED); put(41, 20, O.CHAIR); cont(44, 21, O.CHEST, 3, Z.zn_b_fu);
  // 巡城司：鐵柵牢房、辦公的桌、證物箱、市令的床
  rect(48, 18, 52, 18, (x, y) => { if (x !== 50) put(x, y, O.ZX_IRON); }); put(52, 16, O.BED); put(48, 16, O.JL_PAIL); put(51, 20, O.TABLE); put(48, 21, O.BED); cont(52, 21, O.CHEST, 3, Z.zn_jail, { evid: 1 });
  // 赤銅器行、天星商號
  put(60, 16, O.ZN2_COPPER); put(64, 16, O.ZN2_COPPER); put(65, 19, O.BED); put(60, 19, O.TABLE);
  put(69, 16, O.SHELF); put(71, 16, O.SHELF); put(73, 16, O.ZN2_COPPER); put(76, 16, O.SHELF); put(79, 16, O.BED); cont(79, 20, O.CHEST, 2, Z.zn_b_star);
  // 客店：堂屋（北）、客房（南，通鋪）
  put(40, 39, O.TABLE); put(41, 39, O.CHAIR); put(42, 38, O.BED); put(34, 38, O.BARREL); for (const x of [35, 39, 41]) put(x, 43, O.BED);
  // 破曉分營、民居、神龕
  put(80, 42, O.BED); put(74, 38, O.RACK); put(77, 42, O.TABLE);
  put(69, 26, O.BED); put(71, 26, O.BED); put(73, 26, O.BED);
  put(34, 54, O.BED); put(37, 54, O.BED); put(41, 54, O.BED); put(44, 54, O.BED);
  put(50, 53, O.ZN2_SHRINE); put(52, 54, O.BED); put(48, 52, O.TABLE); put(46, 50, O.ZN2_PORRIDGE);
  put(61, 54, O.BED); put(63, 53, O.BED); put(65, 54, O.BED); put(69, 54, O.BED); put(73, 54, O.BED);
  // 城裡的桂樹（將軍府前的園子）
  for (const [x, y, v] of [[34, 26, 0], [37, 29, 1], [42, 26, 0], [44, 30, 1], [35, 31, 1], [77, 26, 0], [80, 29, 1]]) put(x, y, O.ZN2_GUI, v);
  sign(59, 44, `「夜市街」\n酉時（${hhmm(ZNC.mkt[0] * 60)}）開市，寅時（${hhmm(ZNC.mkt[1] * 60)}）收。\n不許動刀，不許強買。扒手送巡城司。\n—— 夜市市令`);
  sign(48, 25, `「鎮南城」\n城門不關，夜裡最熱鬧。\n正中擂台，南邊夜市街。\n火器、投軍找朱雀（南門外朱雀營、將軍府）。\n—— 朱雀軍`);
  // 夜市：十二個攤；燈籠柱兩兩一對
  for (const [x, y, t] of ZN2_STALLS) put(x, y, O.ZN2_STALL, t * 2);
  ZN2_STR = [];
  for (const [ax, ay, bx, by] of ZN2_LAMP_PAIRS) { if (free(ax, ay) && free(bx, by)) { put(ax, ay, O.ZN2_LPOST, 0); put(bx, by, O.ZN2_LPOST, 0); ZN2_STR.push([ax, ay, bx, by]); } }
  // 城外的路：北門（往鎮西，封著）、西門（義莊、柢山）、東門（成山村，往炎州）、南門（朱雀營、往招搖鎮）
  rect(55, 0, 57, 11, road); rect(14, 33, 29, 35, road); rect(13, 36, 13, 41, road); rect(14, 18, 15, 32, road);
  rect(85, 33, MW - 1, 35, road); rect(98, 32, 98, 32, road); rect(104, 36, 104, 43, road);
  rect(55, 59, 57, MH - 1, road); rect(58, 60, 64, 61, road); rect(58, 68, 65, 68, road); rect(45, 64, 54, 64, road);
  for (const x of [55, 56, 57]) put(x, 3, O.CHEVAL); sign(58, 4, '「往鎮西」\n大路塌了，封著。\n往西山要繞炎州。\n—— 朱雀軍');
  sign(58, 77, `「往招搖鎮」\n南下，沿山腳到海邊，約 6 個時辰。\n港口、行情牌樓、往黑水渡的船。\n—— 鎮南城南門`);
  sign(86, 32, `「鎮南城東門」\n西：鎮南城（朱雀軍治所）\n東：成山村，再往東過火口西關到炎州（約 ${ZNC.hours} 個時辰）`);
  // 成山村：兩間屋、田邊的石堆
  for (const [x, y] of [[93, 38], [101, 41], [92, 50]]) put(x, y, O.ZN2_REDROCK, 1);
  // 朱雀營：旗杆、拒馬、校場的木人與箭靶、火器庫、試射場
  for (const [x, y] of [[59, 60], [69, 60], [59, 75], [76, 60]]) put(x, y, O.ZN2_FLAG); put(58, 59, O.CHEVAL); put(54, 59, O.CHEVAL);
  for (const [x, y] of [[72, 63], [74, 63], [76, 63]]) put(x, y, O.DUMMY, x % 2); put(79, 66, O.TARGET); put(79, 70, O.TARGET); put(72, 72, O.RACK);
  put(61, 63, O.ZN2_RACK); put(62, 63, O.ZN2_RACK); put(66, 63, O.ZN2_KEG); put(67, 65, O.ZN2_KEG); put(67, 64, O.BED); put(63, 66, O.TABLE);
  for (const x of [61, 63, 67, 69]) put(x, 73, O.BED); put(62, 70, O.ZN2_RACK);
  put(...ZN2_LAUNCH, O.ZN2_LAUNCH); for (const [x, y] of ZN2_TARGETS) put(x, y, O.ZN2_TARGET, 0); put(46, 63, O.ZN2_KEG);
  sign(47, 65, '「試射場」\n試射時靶場不許站人。\n—— 火器監');
  sign(53, 62, `「朱雀營」\n火器庫：火器監（火器只賣朱雀軍聲望 ${ZNC.need} 以上）。\n押銅、營務找校尉。`);
  // 義莊：一排白幡、停靈屋裡的薄棺
  for (const x of [9, 11, 15, 17, 19, 21]) put(x, 40, O.ZN2_BANNER);
  for (const [x, y] of [[11, 46], [12, 46], [15, 46]]) put(x, y, O.ZX_COFFIN); put(16, 43, O.BED); put(13, 45, O.CANDLE);
  // 柢山：魚形化石散在坡上
  for (let i = 0; i < 12; i++) { const x = 3 + (h2(i, 1, 3815) * 22 | 0), y = 3 + (h2(i, 2, 3815) * 24 | 0); if (free(x, y) && !ROAD[K(x, y)] && GR[K(x, y)] === G.ZN2_SHALE) put(x, y, O.ZN2_FROCK, i % 2); }
  // 猾褢的洞：紅岩一圈、洞口
  rect(4, 63, 16, 66, (x, y) => { if (y === 63 || x === 4 || x === 16 || (y === 64 && h2(x, y, 3816) < .6)) put(x, y, O.ZN2_CLIFF, (x + y) % 3); });
  put(9, 66, O.ZN2_CAVE); put(10, 66, O.WIDE);
  // 南邊山腳：紅岩壁（留南下的路）
  rect(0, 77, MW - 1, MH - 1, (x, y) => { if (x < 55 || x > 57) { if (y > 77 || h2(x, y, 3817) < .7) put(x, y, O.ZN2_CLIFF, (x + y) % 3); } });
  // 野地：竹叢、桂樹、紅石；城、路、營、村子、義莊周圍空著
  const busy = (x, y) => (x >= 28 && x <= 86 && y >= 10 && y <= 60) || (x >= 34 && x <= 82 && y >= 58 && y <= 77) || (x >= 7 && x <= 23 && y >= 36 && y <= 50) || (x >= 90 && x <= 110 && y >= 24 && y <= 56);
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const k = K(x, y), r = h2(x, y, 3818); if (OB[k] || ROAD[k] || ZN[k] >= 0) continue;
    if (x < 1 || x > MW - 2 || y < 1) { if (!(x === MW - 1 && Math.abs(y - 34) <= 1) && !(y === 0 && x >= 55 && x <= 57)) put(x, y, r < .5 ? O.ZN2_BAMBOO : O.ZN2_REDROCK, (r * 7 | 0) % 2); continue; }
    if (busy(x, y) || DIRS.some(([dx, dy]) => inb(x + dx, y + dy) && ROAD[K(x + dx, y + dy)])) continue;
    if (GR[k] === G.ZN2_TERR || GR[k] === G.ZN2_TERRW) continue;
    if (r < .03) put(x, y, O.ZN2_BAMBOO, (r * 1000 | 0) % 2); else if (r < .045) put(x, y, O.ZN2_GUI, (r * 1000 | 0) % 2); else if (r < .065) put(x, y, O.ZN2_REDROCK, (r * 1000 | 0) % 3);
  }
  const natural = (o) => o === O.ZN2_BAMBOO || o === O.ZN2_GUI || o === O.ZN2_REDROCK;
  for (const l of ZN2_LAIRS) { rect(l.x - 2, l.y - 2, l.x + 2, l.y + 2, (x, y) => { if (natural(OB[K(x, y)])) OB[K(x, y)] = 0; }); if (l.tr) put(...l.tr, O.TRACK); }
  for (const d of ZN2_NPCS) for (const q of [d.pos].concat(d.sched.map(s => [s[1], s[2]]))) rect(q[0] - 1, q[1] - 1, q[0] + 1, q[1] + 1, (x, y) => { if (natural(OB[K(x, y)])) OB[K(x, y)] = 0; });
  exitPlace('zhennan');
  placeNodes(ZN2_ENTRY);
  ZN2_KEY = ''; znSync(1);
  LIGHTS.length = 0;
  for (let k = 0; k < MW * MH; k++) { const o = OB[k]; if (o && ODEF[o].l) LIGHTS.push({ x: k % MW, y: (k / MW) | 0, r: ODEF[o].l, o }); }
}
// 日夜：燈籠點不點、攤子開不開、扒手關不關、吵架的人
let ZN2_KEY = '';
function znSync(force) {
  if (!S || (!force && CUR_MAP !== 'zhennan')) return;
  znPPSync(); znBrawlSync();
  const key = (znLamp() ? 'L' : '') + (znMkt() ? 'M' : ''); if (key === ZN2_KEY) return; ZN2_KEY = key;
  for (const [x, y, t] of ZN2_STALLS) OVAR[K(x, y)] = t * 2 + (znMkt() ? 1 : 0);
  for (const [ax, ay, bx, by] of ZN2_STR) { OVAR[K(ax, ay)] = OVAR[K(bx, by)] = znLamp() ? 1 : 0; }
}
function zhennanTick() {
  if (!S.shops.zn_s_star) for (const id of ZN2_SHOPS) { const sp = SHOPS[id]; S.shops[id] = sp.daily ? sp.daily() : sp.stock.map(([i, n]) => ({ id: i, n })); shopCash(id); }
  znS(); znArS(); znSync(); znPPTick(); znBetTick();
  // 擂台打到一半天亮了：對手走了
  const ar = S.zn.ar; if (ar.fight && !znArena() && tnFight() && !tnFight().on) { tnFightEnd(); ar.fight = 0; log('天快亮了，擂台收了。對手打著呵欠下了台。', 'sys'); }
  const h = hour(), st = S.zn;
  if (h === ZNC.mkt[0] && st.mktLog !== znNight()) { st.mktLog = znNight(); log('日頭落了。燈籠一盞一盞點起來，攤販推著車出來——夜市開了。', 'sys'); }
}

/* ---------- 畫面特效：燈籠串、夜市的光暈、熱氣 ---------- */
const ZN2_TMP = [];
function znFx(now, x0, y0, x1, y1, na, post) {
  const at = (tx, ty) => [tx * 16 - camx, ty * 16 - camy], on = znLamp();
  if (!post) {
    // 燈籠串：兩根燈籠柱之間一條紅繩，掛一排小燈籠
    for (const [ax, ay, bx, by] of ZN2_STR) {
      if (Math.max(ax, bx) < x0 - 1 || Math.min(ax, bx) > x1 + 1 || Math.max(ay, by) < y0 - 1 || Math.min(ay, by) > y1 + 1) continue;
      const [sx, sy] = at(ax, ay), [ex, ey] = at(bx, by), n = Math.max(3, Math.round(Math.hypot(bx - ax, by - ay) * 1.5));
      for (let i = 0; i <= 24; i++) { const u = i / 24, x = sx + 8 + (ex - sx) * u, y = sy - 10 + (ey - sy) * u + Math.sin(u * Math.PI) * 6; R(vg, '#5a1a14', x, y, 1, 1); }
      for (let i = 1; i < n; i++) {
        const u = i / n, x = sx + 8 + (ex - sx) * u, y = sy - 10 + (ey - sy) * u + Math.sin(u * Math.PI) * 6 + 1, sw = Math.sin(now / 600 + i) * .8;
        R(vg, OUT, x - 2 + sw, y, 4, 5); R(vg, on ? '#e84a30' : '#9a2a20', x - 1 + sw, y + 1, 2, 3); if (on) { R(vg, '#ffd070', x - 1 + sw, y + 2, 1, 1); LIGHTS.push({ x: (x + camx) / 16, y: (y + camy) / 16 - .3, r: 1.6, o: 0 }); ZN2_TMP.push(1); }
      }
    }
    // 巡街兵的燈籠
    if (na > .2) for (const e of S.ents) {
      if (e.dead || e.k !== 'npc' || e.st === 's' || !DEF[e.def].lantern || e.x < x0 - 4 || e.x > x1 + 4 || e.y < y0 - 4 || e.y > y1 + 4) continue;
      const [ax, ay] = rpos(e, now); LIGHTS.push({ x: ax, y: ay, r: 3, o: 0 }); ZN2_TMP.push(1);
    }
    // 白天：熱氣從青石板上冒
    if (na < .2 && SHL_TIME.weatherHere(S.t) === 'clear') for (let i = 0; i < 16; i++) { const t = (now / 2600 + i / 16) % 1, x = (i * 89) % VW, y = VH - t * VH * .6 - (i * 37) % 120; R(vg, `rgba(255,220,180,${(.08 * Math.sin(t * Math.PI)).toFixed(3)})`, x + Math.sin(t * 9 + i) * 4, y, 2, 10); }
    return;
  }
  LIGHTS.splice(LIGHTS.length - ZN2_TMP.length, ZN2_TMP.length); ZN2_TMP.length = 0;
  // 夜市的暖光：攤子上頭一團團橘色
  if (znMkt() && na > .2) for (const [x, y] of ZN2_STALLS) { if (x < x0 - 2 || x > x1 + 2 || y < y0 - 2 || y > y1 + 2) continue; const [sx, sy] = at(x, y), g = vg.createRadialGradient(sx + 8, sy - 2, 2, sx + 8, sy - 2, 30); g.addColorStop(0, `rgba(255,180,90,${(.28 * na).toFixed(3)})`); g.addColorStop(1, 'rgba(255,180,90,0)'); vg.fillStyle = g; vg.fillRect(sx - 24, sy - 34, 64, 64); }
}

/* ---------- 圖 ---------- */
const ZN2_EXITS = [{ to: 'yanzhou', x: MW - 1, y: 34, hours: ZNC.hours }, { to: 'zhaoyao', x: 56, y: MH - 1, hours: 6 }];
MAPS.zhennan = {
  out: 1, name: '鎮南城', region: 'nanshan', wx: 'zhennan', entry: ZN2_ENTRY, cold: ZNC.cold, spec: ZN2_SPEC,
  desc: `出火口西關往西，沿火山西坡的山道走，約 ${ZNC.hours} 個時辰到鎮南城，朱雀軍的治所。乾糧帶夠。白天熱得冒煙，日頭一落滿城燈籠，夜市、擂台鬧到天亮。`,
  dawn: '天亮了。夜市收了攤，燈籠一盞盞吹滅，街上的人打著呵欠回家睡覺。',
  areas: ZN2_AREAS, lairs: ZN2_LAIRS, layout: ZN2_LAYOUT, exits: ZN2_EXITS,
  marks: [['擂台', 56, 29], ['夜市街', 56, 44], ['朱雀營', 64, 59]],
  town: { id: 'zhennan', name: '鎮南城', rect: ZN2_RECT, gates: ZN2_GATES.n.concat(ZN2_GATES.s, ZN2_GATES.w, ZN2_GATES.e), jail: { pos: ZN2_JAIL, b: 'zn_jail', evid: ZN2_EVID }, inn: ZN2_INN, label: [56, 24], where: znWhere },
  ground: zhennanGround, fx: znFx, tick: zhennanTick, build: buildZhennan,
  init() {
    for (const k in CONT_INIT) { const c = CONT_INIT[k]; S.cont[k] = { items: c.items.map(([id, n]) => ({ id, n: Array.isArray(n) ? ri(n[0], n[1]) : n })), lock: c.lock, lock0: c.lock, z: c.z, free: c.free || 0, holy: c.holy || 0, evid: c.evid || 0 }; }
    znS(); for (const d of ZN2_NPCS) { const e = mkNpc(d); S.ents.push(e); refreshBag(e); }
    zhennanTick(); ZN2_KEY = ''; znSync(); beastInit();
  }
};
TW_NAME.zhennan = '鎮南城';
{ const tw0 = twS; twS = function () {
  const W = tw0();
  if (!W.zhennan) { W.zhennan = { P: 60, O: 75, T: 600, Gnom: 3, Geff: 3, F: 0, debt: 0, rescueCd: 0, taxCut: 0, news: [], lv: '' }; W.zhennan.lv = twLv(W.zhennan); }
  return W;
}; }
{ const bm0 = bigMapURL; bigMapURL = function () {
  const hid = ZN2_BLD.filter(b => b.house), n0 = hid.map(b => b.n);
  if (mapId() === 'zhennan') hid.forEach(b => { b.n = ''; });
  try { return bm0(); } finally { hid.forEach((b, i) => { b.n = n0[i]; }); }
}; }

/* ---------- 朱雀軍的聲望卡（fac_more.js；徽記、3、8 在炎州登過了） ---------- */
facOpen('zhuque', {
  perks: [[ZNC.need, 'zn_rocket', '火器', '鎮南城朱雀營的火器庫肯賣火箭、火藥罐、赤銅甲。'], [ZNC.teach, 'sk_fire', '朱雀翔', '將軍朱凝霜傳〈朱雀翔〉（掃身邊一圈、帶火）。']],
  how: [['a_attack', '鎮南擂台 每勝 +1～2'], ['ui_quest', '夜市巡街 +3'], ['zn_box', '押赤銅 +3'], ['zn_rocket', '試射 +1～2']] });

/* ---------- 炎州：西緣的火口西關（包一層，不改 map_yanzhou.js） ---------- */
MAPS.yanzhou.exits.push({ to: 'zhennan', x: ZN2_YGATE.exit[0], y: ZN2_YGATE.exit[1], hours: ZNC.hours });
{ const B0 = MAPS.yanzhou.build; MAPS.yanzhou.build = function () {
  B0();
  for (let y = 24; y <= 31; y++) for (let x = 0; x <= 12; x++) { const k = K(x, y); if (OB[k] && ODEF[OB[k]] && !ODEF[OB[k]].l && OB[k] !== O.EXIT) OB[k] = 0; }
  for (let x = 0; x <= 12; x++) for (const y of [27, 28]) { const k = K(x, y); OB[k] = 0; GR[k] = G.YZU_BASALT; ROAD[k] = 1; }
  for (const [x, y, o] of [[4, 25, O.ZN2_GTOWER], [4, 30, O.ZN2_GTOWER], [5, 26, O.CHEVAL], [5, 29, O.CHEVAL], [8, 25, O.ZN2_FLAG], [8, 30, O.ZN2_FLAG]]) OB[K(x, y)] = o;
  for (let x = 0; x <= 3; x++) for (const y of [25, 26, 29, 30]) OB[K(x, y)] = O.YZU_CLIFF, OVAR[K(x, y)] = (x + y) % 3;
  const s = K(10, 26); OB[s] = O.SIGN; SIGNS[s] = `「火口西關」\n朱雀令（朱雀軍聲望 ${ZNC.join}）或朱雀腰牌放行；沒有的交 ${ZNC.toll} 兩。\n西去鎮南城，約 ${ZNC.hours} 個時辰。\n—— 朱雀軍`;
  exitPlace('yanzhou');
  for (const [x, y] of [[4, 25], [4, 30]]) LIGHTS.push({ x, y, r: 3, o: O.ZN2_GTOWER });
}; }
{ const I0 = MAPS.yanzhou.init; MAPS.yanzhou.init = function () { I0(); S.ents.push(mkNpc(DEF.zn_yguard)); }; }
{ const T0 = MAPS.yanzhou.tick; MAPS.yanzhou.tick = function (o) { const r = T0(o); if (CUR_MAP === 'yanzhou' && !S.ents.some(e => e.def === 'zn_yguard')) S.ents.push(mkNpc(DEF.zn_yguard)); return r; }; }
// 過關：沒有朱雀令、腰牌的交過關錢
{ const ea0 = exitAsk; exitAsk = function (x, y) {
  const e = exitAt(x, y);
  if (!e || mapId() !== 'yanzhou' || e.to !== 'zhennan' || znPass()) return ea0(x, y);
  UI.choice('火口西關', `${MAPS.zhennan.desc}\n\n守關兵橫過長槍：「沒有朱雀令？過關錢 ${ZNC.toll} 兩。」`, [
    [`交 ${ZNC.toll} 兩，動身（約 ${e.hours} 小時）`, () => { if (P.gold < ZNC.toll) return log('銀兩不足。守關兵不放行。', 'bad'); P.gold -= ZNC.toll; log(`你交了 ${ZNC.toll} 兩過關錢。`, 'sys'); exitGo(e); }],
    ['回頭']]);
}; }
// 炎州說明頁那一列「往西火口西關朱雀軍不放行」改成現在的走法
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(), y = p.find(x => x && x[0] === '炎州');
  if (y && typeof y[1] === 'string') y[1] = y[1].replace('往西火口西關朱雀軍不放行', `往西過火口西關到鎮南城，約 ${ZNC.hours} 小時（朱雀令放行，沒有交 ${ZNC.toll} 兩）`);
  p.push(['鎮南城', kv([
    ['怎麼去', `炎州鎮往西，過赤銅礦場北邊的路到西緣的火口西關，約 ${ZNC.hours} 小時。朱雀軍聲望 ${ZNC.join} 或朱雀腰牌免過關錢，否則 ${ZNC.toll} 兩`],
    ['夜城', `白天熱（寒意一直退），街上沒人、夜市的攤和赤銅器行都關著；${hhmm(ZNC.mkt[0] * 60)} 起滿城燈籠，夜市開到 ${hhmm(ZNC.mkt[1] * 60)}`],
    ['夜市', `辣串、桂花糖、銅件、響炮、雜貨（每天的貨不一樣）；套圈 ${ZNC.quan} 兩三個圈；算命 ${ZNC.ming} 兩，先生說下一場押注哪邊贏（七成準）。人擠的地方小心扒手`],
    ['擂台', `${hhmm(ZNC.arena[0] * 60)}–${hhmm(ZNC.arena[1] * 60)} 找司鼓。連打三場：${ZN2_AR_FOES.map(f => f.n).join('、')}，彩頭 ${ZNC.purse.join('／')} 兩、朱雀聲望；生命到兩成判輸、下台算認輸，不死人。輸了當晚就不能再上。押注每注 ${ZNC.bet} 兩，押中拿回 ${Math.round(ZNC.bet * 1.8)} 兩，一晚 ${ZNC.betMax} 注`],
    ['火器', `朱雀軍聲望 ${ZNC.need}：火器庫賣火箭（六格內一個敵人，打中的地方燒起來）、火藥罐（四格內炸一片）、赤銅甲。放上技能列打鬥中按`],
    ['朱雀軍', `聲望 ${ZNC.join} 找將軍朱凝霜投軍（腰牌：過關免錢、火器九折；炎祝部 −2）；${ZNC.need} 火器；${ZNC.teach} 將軍傳〈朱雀翔〉`],
    ['差事', `夜市巡街（市令：抓一個扒手、勸一場架，${ZNC.patrol.pay} 兩、+${ZNC.patrol.rep}）；押赤銅到火口西關（營裡校尉，${ZNC.esc.pay} 兩、+${ZNC.esc.rep}、炎祝部 −1）；試射（火器監：看靶的遠近配藥）；成山村老農託你除猾褢`],
    ['萬神神龕', '貧民區。施粥一天一碗，義診一天一次（生命回滿）'],
    ['敵人', '長右（柢山，會長吟）、猾褢（西南的洞，很兇）、赤蛇（會下毒）、私銅販子（東南，夜裡）'],
    ['特產', '火箭、鎮南燈籠、赤銅鏡、火藥罐、魚石、桂花糖、辣串']])]);
  return p;
}; }
HELP_CAT['鎮南城'] = 4; HELP_LEAD['鎮南城'] = '南山的朱雀軍城：炎州往西六個時辰。白天熱得沒人，日頭一落滿城燈籠，夜市、擂台鬧到天亮。';
