'use strict';
/* 第 42 批 2F 深入與回來（總設計 docs/specs/batch42/README.md「深入與回來」）。只包別人的函式，不改各座地城的玩法：
 * 一、樓梯口把賭注攤開：站在往下的樓梯上或身邊（hintText 包一層），提示列多一句「再往下是第 3 層（凶險）：光還撐 2 小時、吃的 1 天、傷藥 1 份，收穫值 86 兩。」
 *     只列跟這座有關的（暗的才提光、有毒的才提解毒、冷的禦寒不夠才提）；有重傷開頭加「你身上有重傷，」；最底層沒有往下的樓梯就不出。洞口（TP_DUN 的 at）出「進去是〈名字〉（吃力）…」。
 * 二、見好就收的手段第一次說一次（S.flags.dpScroll／dpRest 記第一次的時刻，之後 DP.ONCE 分鐘內在提示列）：回程卷軸（生命低於一半或光快沒了）、休息房（dunInRest）。
 * 三、回到鎮上（tpEndAdd）：S.dp.back 記這一趟是哪一種（清了／帶傷／滿載／空手），當天在那個鎮撞到 DP_TALK 裡的人，開口那一句換成照這一趟說的（每人一趟一次）；
 *     清了一座：記一條傳聞、這個鎮的人緣 +DP.FAV（同一輪只一次，S.dp.clr）；帶著重傷：這張圖上的大夫（WN_DOC）頭上亮一下，訊息列說他在哪。
 * 存檔 S.dp = { back: { d 哪天, m 哪張圖, k 'c'|'w'|'r'|'e', n 清了的地城名, said [說過的人] } | null, clr { 地城代號: 那一輪 } }；舊存檔沒有＝空。 */

/* ---------- 數字（第三波 2J 實走再調） ---------- */
const DP = {
  SAY: 0.8,        // 回來那天撞到鎮上的人，開口照這一趟說的機率（沒說到下次撞再擲；每人一趟一次）
  RICH: 60,        // 收穫值這麼多兩以上算「滿載」（灰窯原一趟打怪撿柴大約 20–40 兩）
  POOR: 10,        // 收穫不到這麼多兩算「空手」；中間的不特別說
  FAV: 1,          // 清了一座地城：回到的那個鎮人緣 +1（同一輪只一次；favorAdd 每天正的最多 +3）
  HP_LOW: 0.5,     // 回程卷軸：生命低於一半
  LIGHT_LOW: 1,    // 回程卷軸：暗的地城裡光撐不到 1 小時
  ONCE: 60,        // 「說一次」的那一句留在提示列多久（分鐘）
  MARK_MS: 6000,   // 大夫頭上的記號亮多久（毫秒）
  SCROLL: ['guyao', 'jiku', 'rift', 'nsbwb', 'nsbcu', 'klxd', 'klxnest']   // 讀得了回程卷軸的地城（dun_room.js、dun_abyss.js、dun_rift.js、nsb_dun.js、klx_dun.js 各自接了 dunScroll）
};
// 往下（往深處）的那一格：古窯、塚與狐塚與神道與動態小地城、祭窟、裂口、凍兵道、沉船灣與私銅地道、帝之下都、試煉塔（往上才是深處）、廢料井
const DP_DN = ['DSTAIR_DN', 'DYDN', 'JK_DN', 'RK_DN', 'BSX_DN', 'NSB_DN', 'KLX_DN', 'HWX_TUP', 'HWX_WDN'].map(n => O[n]).filter(o => o !== undefined);
const dpS = () => S.dp || (S.dp = { back: null, clr: {} });

/* ---------- 一、樓梯口與洞口 ---------- */
const dpNear = (f) => [[0, 0]].concat(DIRS).some(([dx, dy]) => inb(P.x + dx, P.y + dy) && f(P.x + dx, P.y + dy));
// 提示列只有一行、左邊會被訊息列蓋住一截：整句壓在四十來個字，滿一天的只說幾天
const dpH = (h) => (h >= 24 ? `${Math.floor(h / 24)} 天` : h >= 1 ? `${Math.floor(h)} 小時` : '不到 1 小時');
// 這座地城的賭注：光（暗的才提）、吃的、傷藥、解毒（有毒的才提）、禦寒（冷而不夠才提）；收穫；重傷
function dpStake(D) {
  const L = kbLeft(), a = [];
  if (D.dark) a.push(L.light > 0 ? `光還撐 ${dpH(L.light)}` : '沒有光');
  a.push(L.food > 0 ? `吃的 ${dpH(L.food)}` : '沒有吃的');
  a.push(L.med ? `傷藥 ${L.med} 份` : '沒有傷藥');
  if (D.poison) a.push(L.anti ? `解毒 ${L.anti} 份` : '沒有解毒的');
  if (D.cold && !L.warm.ok) a.push('禦寒不夠');
  const v = tpHaulVal();
  return (typeof wnBad === 'function' && wnBad() ? '你身上有重傷，' : '') + a.join('、') + (v ? `，收穫值 ${v} 兩` : '') + '。';
}
function dpStairLine() {
  const d = tpDun();
  if (d) return d.f < d.def.floors && dpNear((x, y) => DP_DN.includes(OB[K(x, y)])) ? `再往下是第 ${d.f + 1} 層（${TP_RISK_N[tpRisk(d.id)]}）：${dpStake(d.def)}` : '';
  if (!outdoors()) return '';
  const id = Object.keys(TP_DUN).find(i => { const at = TP_DUN[i].map === mapId() && TP_DUN[i].at; return at && dpNear((x, y) => x === at[0] && y === at[1]); });
  return id ? `進去是${TP_DUN[id].n}（${TP_RISK_N[tpRisk(id)]}）：${dpStake(TP_DUN[id])}` : '';
}
/* ---------- 二、見好就收：第一次用得上時說一次 ---------- */
const dpScrollOk = () => { const d = tpDun(); return !!d && DP.SCROLL.includes(d.id) && countItem('scroll_back') > 0 && (P.hp < maxHp() * DP.HP_LOW || (d.def.dark && kbLeft().light < DP.LIGHT_LOW)); };
const dpRestOk = () => !!tpDun() && typeof dunInRest === 'function' && dunInRest();
const DP_ONCE = {
  dpScroll: [dpScrollOk, '身上有回程卷軸：在背包裡點它，念完（10 分鐘）就回到地面，收穫都留著；念到一半被碰上會斷'],
  dpRest: [dpRestOk, '這間能歇：外頭的東西不容易摸進來。歇腳消疲累，生火睡一覺回生命；傷只有包紮過的輕皮肉傷睡得好，其他的要回鎮上睡床或看診']
};
function dpOnceCheck() { for (const k in DP_ONCE) if (!S.flags[k] && DP_ONCE[k][0]()) S.flags[k] = S.t || 1; }
const dpOnceLines = () => Object.keys(DP_ONCE).filter(k => S.flags[k] && S.t - S.flags[k] <= DP.ONCE && DP_ONCE[k][0]()).map(k => DP_ONCE[k][1]);
// 提示列每格都在算：同一步、同一格、同一包東西就用上一次的
let DP_MEMO = ['', ''];
{ const H0 = hintText; hintText = function () {
  const t = H0.apply(this, arguments); if (!S || !P || S.tut) return t;
  const key = [mapId(), P.x, P.y, S.t, P.hp, P.inv.length, P.inv.reduce((s, i) => s + i.n, 0)].join(',');
  if (DP_MEMO[0] !== key) DP_MEMO = [key, [dpStairLine()].concat(dpOnceLines()).filter(Boolean).join('　｜　')];
  // 面前只有那道樓梯（洞口）時，按鍵縮成「F 下樓梯・」放在這一句前頭，免得整列太長被截掉、又看得到按哪個鍵
  const f = DP_MEMO[1] && t.match(/^F 面前：([^　｜]*)$/);
  return f ? `F ${f[1]}・${DP_MEMO[1]}` : [DP_MEMO[1], t].filter(Boolean).join('　｜　');
}; }
{ const rh0 = refreshHUD; refreshHUD = function () { const r = rh0.apply(this, arguments); if (S && P && !S.over && !S.tut) dpOnceCheck(); return r; }; }

/* ---------- 三、回到鎮上 ---------- */
// 每個鎮常在的三個人，照這一趟說的一句：e 空手、r 滿載、w 帶傷、c 清了一座（{dun} 換成地城名）。口氣照各區 *_talk.js 的人設
const DP_TALK = {
  wild: {   // 灰窯鎮
    np_liu: { e: '喲，空著手回來？先喝碗熱的，帳記著。', r: '喲，背得這麼沉，今晚的酒錢不怕你賴了。', w: '喲，帶著傷還笑？去白朮那兒，別倒在我店裡。', c: '喲，{dun}讓你清了？今晚的酒算我一半。' },
    np_baizhu: { e: '空手不要緊，人回來就好，人回來就好。', r: '東西多了，也別忘了睡，記得睡，記得睡。', w: '傷口給我看看，坐下，坐下。', c: '{dun}的首領倒了？那邊能睡個好覺了，好覺了。' },
    guard_g1: { e: '回來了。空手。記下了。', r: '背上什麼？報上來。……行，進去。', w: '傷哪兒了？報上來。藥鋪往裡走。', c: '{dun}清了？記下了。這事要報給里正。' }
  },
  guandao: {   // 渡陰關
    np_ge: { e: '空手。坐。粥一碗，三文。', r: '背得沉。先放下，酒一壺。', w: '傷了。先喝粥，再去苦參那兒。', c: '{dun}清了？這壺不收錢。就這壺。' },
    np_kushen: { e: '空手回來的，這個月第……不記了，活著就好。', r: '東西不少。人沒少什麼吧？我得記一筆……', w: '有傷口的我都會治。這是第幾道……先坐下。', c: '{dun}的首領倒了？我記下來……這不歸我記。' },
    np_jia: { e: '貴客這一趟兩手空空，敝號下回替您留意。', r: '貴客背回來的，敝號都看得上，價錢好商量。', w: '貴客有傷在身，買賣不急，敝號等您。', c: '{dun}的事傳到關上了，敝號替貴客記上一筆。' }
  },
  zhenxi: {   // 鎮西城
    zx_innk: { e: '空手回來？房錢我先收，說笑的……也收。', r: '滿載而歸！好房給你，房錢多一兩，不說笑。', w: '帶著傷？床給你鋪軟點，血別沾了被子。', c: '{dun}讓你清了？我跟軍爺說去，客房讓你一間。' },
    zx_herb: { e: '空手也好，少走冤枉路，省得多抓一帖藥。', r: '收穫多，夜裡別貪，先睡足了再算帳。', w: '傷要先洗，三遍清水，一遍鹽水。進來吧。', c: '{dun}清了？總社聽了，要多備一倍金創藥。' },
    zx_toll1: { e: '空著手進城？過路費照收，一文不少。', r: '擔子這麼沉？打開看看，城裡的規矩。', w: '帶傷的？別把血滴在城門口。進去吧。', c: '{dun}清了？鄉下人也有兩下子。錢照收。' }
  },
  zhenbei: {   // 鎮北城
    zb_innkeep: { e: '空手也得睡炕。炕燙著，比澡堂的水熱。', r: '背了這麼多？靠窗的鋪給你，東西擱炕頭。', w: '傷了？炕燒熱點。別去澡堂泡，傷口會爛。', c: '{dun}清了？今晚的炕我多燒一把柴。' },
    zb_star: { e: '空手。天星照樣開門。', r: '有貨？拿來，照價收。', w: '傷了也照價。先去治。', c: '{dun}清了。那邊的貨要多了，價要落。' },
    zb_dawnsgt: { e: '空手回來！命還在就不虧！', r: '背了一大包！破曉的都沒你能扛！', w: '帶傷回來？先睡一夜！牆不會跑！', c: '{dun}清了！好！該請你喝一碗！' }
  },
  zhendong: {   // 鎮東城
    zd_innkeep: { e: '空手回來，鞋倒磨薄了。這一站歇歇再說。', r: '馱子這麼沉，跟跑了一趟馬幫似的。卸了吧。', w: '腳步拖著，傷在哪？先上床，鞋我替你補。', c: '{dun}那一站你走通了？跑馬幫的都要羨慕。' },
    zd_doctor: { e: '空手回來也好，不用我縫。', r: '帶了東西回來？先洗手，再算錢。', w: '傷要看。進藥局，箴魚湯先喝一碗。', c: '{dun}清了？藥局這幾天能少熬一鍋。' },
    zd_star: { e: '空手啊？天星的貨架倒是滿的，看看？', r: '帶回來的好東西，天星收，價比鎮上高一點。', w: '傷了還來看貨？先去梅河那兒。', c: '{dun}清了？廟群的人一定說是哪位神保佑。' }
  },
  zhennan: {   // 鎮南城
    zn_innkeep: { e: '回來就好。碗底說你今天空手，沒說錯。', r: '碗底的茶渣聚成一堆，我就知道你滿載。', w: '碗底紅紅的，你帶傷了吧。先坐，別走遠。', c: '{dun}清了？那個人要是也這樣回來就好了。' },
    zn_star: { e: '空手。這個月第三個空手回來的。', r: '帶回來的，我數數……天星收，報個數。', w: '傷了。這個月第七個，先治傷再算帳。', c: '{dun}清了？名冊上記一筆，頭一筆。' },
    zn_drum: { e: '咚——你幾更出去的我記著，空手也記著。', r: '咚咚！背得這麼重，夜裡出去值了。', w: '咚……帶傷了？今晚我少敲兩下，讓你睡。', c: '{dun}清了？咚咚咚！這事值得敲三下。' }
  },
  qingqiu: {   // 青丘鎮
    qq2_inn: { e: '空著手回來呢？熱湯還在灶上呢。', r: '背了好多呢，東西先寄我這兒，丟不了呢。', w: '受傷了呢……床鋪好了，先躺下呢。', c: '{dun}清了呢？今晚給你多添一道菜呢。' },
    qq2_pawner: { e: '空手。沒得當。', r: '拿來。七折。', w: '帶傷來當東西的，我不壓價。這次。', c: '{dun}清了？那邊的東西要漲。先拿來看。' },
    qq2_lamp: { e: '回來了，第十二盞燈還亮著，給你留的。', r: '背這麼多走夜路？我多點了一盞，看見沒？', w: '帶著傷走黑路……下回跟我說，多點兩盞。', c: '{dun}清了？那底下黑不黑？我想都不敢想。' }
  },
  yanzhou: {   // 炎州鎮
    yzu_inn: { e: '空手回來？成家的人可不能這樣，成家沒？', r: '帶這麼多，騙你我讓火不認，這就是聘禮。', w: '傷成這樣，家裡有人等沒？先在我這兒躺。', c: '{dun}清了？騙你我讓火不認，這種人好說媒。' },
    yzu_waterman: { e: '空手回來？水照價，一囊不少。', r: '收穫多就買兩囊，路上渴的都是錢。', w: '傷口要洗，水給你多灌一口，不收錢。', c: '{dun}清了？今天這一囊，九折。' },
    yzu_cap: { e: '空手回來。人齊就好，我手下天天這樣。', r: '收穫不少。過關老實報，別讓我為難。', w: '帶傷的先進來，關上有布有水。', c: '{dun}清了？我那張調令要是也這麼好清。' }
  },
  zhaoyao: {   // 招搖鎮
    zy_inn: { e: '空手回來？吃了沒？先吃，潮水還會再來。', r: '背得滿滿的，跟退潮撿貝一樣。吃了沒？', w: '傷了也得吃。粥給你多放一把乾貝。', c: '{dun}清了？今晚的粥不收錢，吃了再說。' },
    zy_crier: { e: '空手回來嘞——下一潮再去哎。', r: '好貨嘞！拿到牌樓，我替你唱個好價哎！', w: '帶傷回來嘞，貨先放著，人先看大夫哎。', c: '{dun}清了嘞！我得在牌樓上唱一嗓子哎！' },
    zy_star: { e: '您空手回來，敝號也一樣敬您。', r: '您這一趟收穫豐厚，敝號的收價必讓您滿意。', w: '您受了傷，敝號不敢多留，先去歇著吧。', c: '{dun}清了？敝號替您道賀，往後多關照。' }
  },
  heishui: {   // 黑水渡
    hs2_inn: { e: '空手回來，今晚水聲輕，睡得著的。', r: '東西多，夜裡怕人惦記。睡得著嗎？', w: '帶著傷，夜裡會疼。窗我關上，水聲小些。', c: '{dun}清了？今晚的水聲也像鬆了口氣。' },
    hs2_herb: { e: '空手先別急，先吃飯，再想下一趟。', r: '東西先放下，再讓我看看手上有沒有口子。', w: '先坐下，再脫衣裳。我先燒水，再縫。', c: '{dun}清了？先歇三天，再說下一座。' },
    hs2_fw: { e: '空手。船費照收，兩文。上船。', r: '貨重，船費加一文。說好了。上船。', w: '帶傷的坐中間，船穩。上船。', c: '{dun}清了？這一趟不收錢。上船。' }
  },
  qigong: {   // 奇肱國
    qg_inn: { e: '空手？這邊說再造一個，黑水說下回，一樣。', r: '背這麼多？這邊要拆開看，黑水要問價。吃飯。', w: '傷了？這邊只會修木頭，人得自己顧。', c: '{dun}清了？在黑水能吹三年，這邊沒人聽。' },
    qg_parts: { e: '空手，零斤零兩零釐。', r: '秤上來，一釐都不差你的。', w: '傷了？人不歸我秤，去看大夫。', c: '{dun}清了？這消息我秤過，夠分量。' },
    qg_star: { e: '空手啊？我也是，在總閣門口又碰了灰。', r: '有貨？總算有人肯賣給天星了！', w: '傷了？唉，這地方，處處碰釘子。', c: '{dun}清了？你辦成的，比我半年辦的多。' }
  },
  sanshen: {   // 三身國
    ss3_inn: { e: '空手回來，那就好好睡一覺吧。', r: '帶這麼多回來，今晚睡得著嗎？', w: '傷著呢，朝海的房留給你，那邊安靜。', c: '{dun}清了？那今晚該睡得最沉了。' },
    ss3_doc: { e: '乖，空手不要緊，人整整齊齊就好。', r: '乖，東西放下，讓我看看手腳都在。', w: '乖，坐好，疼就說，我輕一點。', c: '{dun}清了？乖，做得好，可別每次都拚命。' },
    ss3_pawn: { e: '空手？收什麼？什麼都。空手不收。', r: '帶回來的，收。什麼都。', w: '傷收不了。別的，什麼都。', c: '{dun}的東西？收。什麼都。' }
  }
};
// 這一趟算哪一種：清了一座（這一趟到過、這一輪首領倒了）＞帶傷＞滿載＞空手；中間的不說
function dpKind(T) {
  const c = Object.keys(T.dun || {}).find(id => TP_DUN[id] && TP_DUN[id].boss());
  if (c) return { k: 'c', id: c };
  if (typeof wnList === 'function' && wnList().length) return { k: 'w' };
  return T.val >= DP.RICH ? { k: 'r' } : T.val < DP.POOR ? { k: 'e' } : null;
}
const dpRound = (D) => (D.reset ? tpCyc(D.reset) : 0);
function dpBack(T) {
  const X = dpS(), K0 = dpKind(T);
  X.back = K0 ? { d: day(), m: mapId(), k: K0.k, n: K0.id ? TP_DUN[K0.id].n : '', said: [] } : null;
  if (K0 && K0.id && X.clr[K0.id] !== dpRound(TP_DUN[K0.id])) {   // 清了：傳聞、人緣，同一輪只一次
    const D = TP_DUN[K0.id]; X.clr[K0.id] = dpRound(D);
    if (S.npc && S.npc.heard) { S.npc.heard.push({ d: day(), kind: 'fame', text: `聽說${P.name || '有個外地人'}從${D.n}回來，這一輪裡頭的首領已經倒了。` }); if (S.npc.heard.length > 30) S.npc.heard.shift(); }
    if (townHere()) favorAdd(DP.FAV, `清了${D.n}`, townHere().id);
    else log(`${T.to || '鎮上'}的人在傳：${D.n}這一輪清了，是你。`, 'good');
  }
  if (typeof wnBad === 'function' && wnBad()) dpDoc();
}
// 帶著重傷進鎮：這張圖上會治傷的大夫頭上亮一下，訊息列說他在哪；這裡沒有就說去睡床
function dpDoc() {
  const e = S.ents.find(x => x.k === 'npc' && !x.dead && WN_DOC.includes(x.def));
  if (!e) return log('你身上有重傷。這裡沒有會治傷的大夫：在客棧的床上睡一夜，每處傷好一級。', 'bad');
  markOn(e, 'dpdoc', DP.MARK_MS);
  const sh = DEF[e.def].shop && SHOPS[DEF[e.def].shop], dx = e.x - P.x, dy = e.y - P.y;
  log(`你身上有重傷：${eName(e)}${sh ? `在${sh.n}` : ''}（往${whDir(dx, dy)} ${Math.abs(dx) + Math.abs(dy)} 格）能治，當場好一級。`, 'bad');
}
GLYPH.dpdoc = [['..#..', '..#..', '#####', '..#..', '..#..'], '#7ee08a'];   // 綠十字：會治傷的大夫
tpEndAdd(function dpEnd(T) { dpBack(T); });
// 撞到人：回來那天、在回到的那個鎮、名單上的人，開口那一句照這一趟說（每人一次）
function dpLine(e) {
  const B = S.dp && S.dp.back, L = B && B.d === day() && B.m === mapId() && DP_TALK[mapId()] && DP_TALK[mapId()][e.def];
  if (!L || B.said.includes(e.def) || e.st === 's' || P.wanted || P.karma <= -30 || chR() >= DP.SAY) return '';
  B.said.push(e.def); return L[B.k].replace('{dun}', B.n);
}
// 開口那一句（interactPanel 的 greetLine）換掉；新手要教的那一段（teach.js tcGreet）先講，這次不換也不算說過
{ const IP0 = interactPanel; interactPanel = function (e, line) {
  IP0.apply(this, arguments);
  if (line || !HEAD || HEAD.e !== e || HEAD.kind !== 'ent' || e.k !== 'npc' || (typeof TEACH !== 'undefined' && Object.values(TEACH).some(T => T.say === HEAD.line))) return;
  const t = dpLine(e); if (t) { HEAD.line = t; headRender(); }
}; }
