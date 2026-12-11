// 第 37 批 7O 文字：抽出頁面載入的每一支 js 裡的中文字串，查
//   1. 顯示不出來的字（第二平面、擴充 A 區、相容區）與簡體字；
//   2. 不用的叫法（台詞檔、lines/warm/say 這類欄位、「」裡人說的話除外）：銀兩不足、N 個時辰；
//   3. 訊息（log 的字面值）不超過 72 字（展開的紀錄一句最多兩行）；
//   4. 頁面上：舊資料換了叫法（wording.js）、做壞了說得出手感、閃掉術法說得出是哪一招、地城裡的「眼下」不指向外頭、
//      塔裡的學徒只說自己的話、看不到的人倒下不講、說明頁寫了第 37 批的操作。用法：node v2/tests/text.js
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..'), fail = [], ok = (c, m) => { if (!c) fail.push(m); };

// ---------- 抽字串（簡單的掃描：註解、字串、樣板、正規式） ----------
function lits(file) {
  const t = fs.readFileSync(file, 'utf8'), out = []; let i = 0, line = 1, prev = '';
  while (i < t.length) { const c = t[i];
    if (c === '\n') { line++; i++; continue; }
    if (c === '/' && t[i + 1] === '/') { while (i < t.length && t[i] !== '\n') i++; continue; }
    if (c === '/' && t[i + 1] === '*') { i += 2; while (i < t.length && !(t[i] === '*' && t[i + 1] === '/')) { if (t[i] === '\n') line++; i++; } i += 2; continue; }
    if (c === '"' || c === "'" || c === '`') { const l = line, s0 = i + 1; let d = 0; i++;
      while (i < t.length) { if (t[i] === '\\') { i += 2; continue; } if (c === '`' && t[i] === '$' && t[i + 1] === '{') { d++; i += 2; continue; } if (c === '`' && d && t[i] === '}') { d--; i++; continue; } if (!d && t[i] === c) break; if (t[i] === '\n') line++; i++; }
      out.push({ line: l, s: t.slice(s0, i), pre: t.slice(Math.max(0, s0 - 300), s0 - 1) }); i++; prev = 'a'; continue; }
    if (c === '/' && (!prev || /[(,=:\[!&|?{};+\-*%<>~^]/.test(prev))) { i++; let cls = 0; while (i < t.length) { if (t[i] === '\\') { i += 2; continue; } if (t[i] === '[') cls = 1; else if (t[i] === ']') cls = 0; else if (t[i] === '/' && !cls) break; else if (t[i] === '\n') break; i++; } i++; prev = 'a'; continue; }
    if (!/\s/.test(c)) prev = c; i++; }
  return out;
}
const html = fs.readFileSync(path.join(ROOT, 'v2/index.html'), 'utf8');
const files = [...html.matchAll(/<script[^>]*src="([^"]+)"/g)].map(m => path.resolve(ROOT, 'v2', m[1])).filter(f => fs.existsSync(f));
const RARE = /[\u{20000}-\u{3FFFF}㐀-䶿豈-﫿]/u;
// 常見的簡體字（繁體裡沒有的寫法）
const SIMP = new Set([...'这们来说对会过还没发见长东车门问间开关书买卖认让识语话请钱银飞马鸟鱼龙气时国个为从实现应该当头两样边进运连远选听读记讲谢错铁锁针钟镇闭阳阴陈队际随难风饭饮饱饿馆鸡鸭麦黄齐齿龟岁农军办务动劳势历压县参双变叶号叹吗员响团园围图坏坚块坛执场夺妇妈孙宁宝宫审宽寻导层岛币师帐带帮库庙废广庄弃张弹归录径忆忧怀态总恶悬惊惧惨惯战扑扩扫扬扰护报担拥择挂挡挣挤挥损换据摆摇数断无旧显晒晓晕暂机杀杂权条极构枪柜标栏树桥梦检楼欢残毁毕汇汉汤沟泪泽洁浅浇测济浑浓涛润涨渊渐渔温湾湿满滚灭灯灵灾炉点炼烂烛烟热爱爷牵犹状独狮猎猪献环电画疗疯盏盐监盖盘矿码砖确礼祸离种积称稳穷窃竖笔笼筑签简粮纠红约级纪纯纱纲纳纵纸纹线练组细织终经绑结绕绘给络绝统绣继续绳维绵绿缓编缘缠缩网罗罚职联肤肿胀胆胜胶脏脑脱脸艰艺节药获营虑虽虾蚀蚁蛮蜡补袄袜装观规视觉触计订讨训议讯许论设访证评诉诊词译试诗诚询详误诱诸课谁调谈谋谎谜谣贝负贡财责贤败账货质贩贪贫购贯贴贵贷费贺贼资赌赏赔赚赛赢赶跃踪轨转轮软轴轻载较辆辈输辞达迁违迟适递遗邮邻酱酿释钉钓钢钥钩钻铃铜铲销锄锅锋锐锤锦锯锻镜闪闯闲闹闻阁阅阔阵阶陆险隐雾页顶项顺须顾顿预领颗题颜额飘饥饰饲饼驱驴驶驻驼驾骂骑骗鲁鲜鲸鳞鸣鸦鸽鹅鹰']);
const TALKF = /_talk\.js$|[/]lines\.js$|chatter\.js$|heart\.js$|npc_names\.js$|npc_data\.js$|npcb_data\.js$|folk_data\.js$|lore\.js$|audio_config\.js$/;
const DLG = /\b(lines|warm|say|line|bark|greet|chat|reply)\s*(:|=)\s*\[?[^\]]*$/;   // 台詞欄位裡的字面值
const BAN = [[/銀兩不足/, '銀兩不足（改「銀兩不夠」）'], [/(\d|\})\s*個時辰/, 'N 個時辰（改「N 小時」）'], [/[一二兩三四五六七八九十]個時辰/, '幾個時辰（改「N 小時」）'],
  [/撞上去直接採/, '撞上去直接採（第一下只說明）'], [/可以互動/, '互動（改「按 F」「打交道」）']];
// 人說的話（不在 lines 欄位裡、掃描認不出來的）：認檔名＋那句話裡的一段字（原本認行號，別的工項在同一支檔前面加一行就錯位）
const ALLOW = [['map_guandao.js', '到鎮西三個時辰'], ['map_guandao.js', '三個時辰。'], ['map_camp.js', '一個時辰換一'], ['map_qiongqi.js', '三個時辰起鍋'], ['map_zhenxi.js', '站了六個時辰了'], ['map_zhenxi.js', '往東三個時辰到官'], ['map_zhenxi.js', '北郊兩個時辰'],
  ['map_sanshen.js', '十個時辰'], ['season3.js', '一睡一個時辰'], ['map_fusang.js', '約八個時辰'], ['bsx_fest.js', '站了兩個時辰沒動']];
const allowed = (rel, str) => ALLOW.some(([f, t]) => rel.endsWith('/' + f) && str.includes(t));
let nStr = 0;
for (const f of files) {
  const rel = path.relative(ROOT, f);
  for (const L of lits(f)) {
    if (!/[㐀-鿿]|[\u{20000}-\u{3FFFF}]/u.test(L.s)) continue; nStr++;
    const where = rel + ':' + L.line;
    const r = L.s.match(RARE); ok(!r, `顯示不出來的字「${r && r[0]}」${where}`);
    if (!/audio_config/.test(rel)) { const s = [...L.s].find(ch => SIMP.has(ch)); ok(!s, `簡體字「${s}」${where}：${L.s.slice(0, 30)}`); }
    if (TALKF.test(rel) || allowed(rel, L.s) || !rel.startsWith('v2/') || DLG.test(L.pre.split(/[)};]\s*\n/).pop()) || /\b(say|chSay)\(\s*[^,()]*,\s*$/.test(L.pre)) continue;
    const sys = L.s.replace(/「[^」]*」/g, '');
    for (const [re, m] of BAN) ok(!re.test(sys), `不用的叫法：${m} ${where}：${L.s.slice(0, 40)}`);
    if (/\blog\(\s*$/.test(L.pre)) { const n = [...L.s.replace(/\$\{[^}]*\}/g, '〇〇')].length; ok(n <= 72, `訊息太長（${n} 字）${where}：${L.s.slice(0, 30)}`); }
  }
}
ok(nStr > 30000, '抽出來的字串太少：' + nStr);
// 跳過台詞的判斷會漏：再對 v2/js 的原文直接找一次；程式裡比對訊息的正規式也要跟著新字
for (const f of fs.readdirSync(path.join(ROOT, 'v2/js'))) { const t = fs.readFileSync(path.join(ROOT, 'v2/js', f), 'utf8'); if (f !== 'wording.js' && /銀兩不足/.test(t)) ok(false, '不用的叫法：銀兩不足 v2/js/' + f); if (/\/[^/\n]*個時辰[^/\n]*\/\.test/.test(t)) ok(false, '程式還在比對「個時辰」的舊字 v2/js/' + f); }

(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  const r = await p.evaluate(() => {
    const out = {}; closePanel();
    // 舊資料換了叫法
    let bad = []; const seen = new WeakSet(), walk = (o, k0) => { if (!o || typeof o !== 'object' || seen.has(o)) return; seen.add(o); for (const k in o) { const v = o[k]; if (typeof v === 'string') { if (/銀兩不足|行囊放不下|氣不足/.test(v)) bad.push(k0 + '.' + k); } else walk(v, k0 + '.' + k); } };
    walk(SHL_DATA, 'SHL_DATA'); out.oldBad = bad.slice(0, 5);
    // 物品都有說明
    out.noDesc = Object.keys(ITEMS).filter(id => ITEMS[id].n && !String(ITEMS[id].desc || (SHL_DATA.ITEMS[id] || {}).desc || (SHL_DATA.BASES[id] || {}).desc || itemInfo(ITEMS[id]) || '').trim()).slice(0, 20);
    // 做壞了：手忙腳亂寫進結果
    const logs = (n) => S.log.slice(-n).map(l => l.t).join('｜');
    P.prof.peng = { lv: 30, xp: 0 }; addItem('meat', 2); const c = craftNew('peng', 'hy_inn'); c.input = { meat: 1 };
    MGAME_CUR = '差'; try { craftMake(c); } finally { MGAME_CUR = null; } out.craftBad = logs(2);
    addItem('meat', 1); c.input = { meat: 1 }; MGAME_CUR = '好'; try { craftMake(c); } finally { MGAME_CUR = null; } out.craftGood = logs(2);
    // 閃掉術法：寫是哪一招
    gotoMap('zhenbei', 60, 30); S.ents = S.ents.filter(e => e.k === 'npc');
    const m = mkMon('zb_shanhui', P.x + 2, P.y, 'T7O'); S.ents.push(m); m.charged = 'spell'; m.aw = 1; P.evade = 1; foeAct(m); P.evade = 0; out.dodge = logs(3);
    // 看不到的人倒下不講；看得到的講
    const far = mkMon('wolf', P.x + 30, P.y, 'T7O2'); S.ents.push(far); const n0 = S.log.length; killEnt(far, null); out.farKill = S.log.slice(n0).map(l => l.t).join('');
    const near = mkMon('wolf', P.x + 1, P.y + 1, 'T7O3'); S.ents.push(near); const n1 = S.log.length; killEnt(near, null); out.nearKill = S.log.slice(n1).map(l => l.t).join('');
    // 塔裡的學徒：只說自己的話
    gotoMap('hwx_t4', ...hwxTDoor(4, 'D')); const ap = S.ents.find(e => e.def === 'hwx_appr'); const say = new Set(); for (let i = 0; i < 30; i++) { const s = chatLine(ap, chatCtx()); if (s) say.add(s); }
    out.appr = [...say].filter(s => !DEF.hwx_appr.lines.includes(s));
    // 地城裡的「眼下」：不指向別張圖
    gotoMap('wild', 60, 40); dunEnter(); out.dunMap = mapId(); out.dunNow = gdNow().filter(x => x.go && (gdWhere(x.go) || {}).m !== mapId()).map(x => x.text);
    // 說明頁
    out.help = helpPages().map(x => x[1]).join('');
    out.bench = ODEF[O.BENCH].t;
    return out;
  });
  ok(!r.oldBad.length, '舊資料還有不用的叫法：' + r.oldBad);
  ok(!r.noDesc.length, '物品沒有說明：' + r.noDesc);
  ok(/手忙腳亂/.test(r.craftBad), '小遊戲手忙腳亂，訊息看不出來：' + r.craftBad);
  ok(/得心應手/.test(r.craftGood), '小遊戲得心應手，訊息看不出來：' + r.craftGood);
  ok(/你閃過了山揮的〈擲石〉/.test(r.dodge), '閃掉術法還寫成攻擊：' + r.dodge);
  ok(!/倒下了/.test(r.farKill), '看不到的人倒下也講：' + r.farKill); ok(/倒下了/.test(r.nearKill), '身邊的人倒下沒講：' + r.nearKill);
  ok(!r.appr.length, '塔裡的學徒說了城裡的話：' + r.appr);
  ok(/^guyao/.test(r.dunMap) && !r.dunNow.length, '地城裡的眼下還指向外頭：' + r.dunNow);
  ok(/人物誌/.test(r.help) && /第一下只說明/.test(r.help) && /快三成/.test(r.help) && /展開紀錄/.test(r.help) && /自己舀一碗/.test(r.help), '說明頁沒寫第 37 批的操作');
  ok(r.bench && [...r.bench].length <= 8, '長椅的說明太長：' + r.bench);
  ok(!errs.length, '頁面錯誤：' + errs.slice(0, 3));
  console.log(fail.length ? 'FAIL\n' + fail.slice(0, 40).join('\n') + (fail.length > 40 ? `\n…共 ${fail.length} 條` : '') : `text ok（${nStr} 條字串）`);
  await b.close(); process.exit(fail.length ? 1 : 0);
})();
