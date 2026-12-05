/* 《山海錄》P-08 音樂 — 純 node 單元測試（不開瀏覽器）
 * 用法：node tests/unit-p08bgm.js
 * 依據：mumi 21:54 決定與 P-08 方案。涵蓋：選曲對照表（CFG.pick）、audio/bgm-*.bin 解包（格式見 audio/README.md）、repo 沒有裸音檔與音檔網址。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const CFG = require('../js/audio_config.js');

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const F = CFG.FADE;
// 依序餵 context，回傳每一步 [id, fade]
const run = (steps, m, rnd) => { m = m || {}; return steps.map((c) => { const id = CFG.pick(Object.assign({ night: false, day: 1, loc: 'huiyao', fest: false, dead: false }, c), m, rnd); return [id, id ? m.fade : null]; }); };
const ids = (steps, m, rnd) => run(steps, m, rnd).map((x) => x[0]);

// ================= 1. 對照表 =================
check('[表] 13 首、id 不重複、每首有包名／曲名／作者／來源頁／授權／署名文字', CFG.TRACKS.length === 13 && new Set(CFG.TRACKS.map((t) => t.id)).size === 13 && CFG.TRACKS.every((t) => t.pack && t.name && t.by && /^https:\/\//.test(t.src) && t.lic && t.credit));
check('[表] 預設音量：主音量 1、音樂 0.8、不靜音', eq(CFG.VOLUME, { master: 1, music: 0.8, muted: false }));
check('[表] 淡入淡出秒數：一般 1.8、日夜 2.5、進戰鬥 0.7／0.5、出戰鬥 1.2、進死亡 0.3、標題尾端 1.5、循環交叉 1.5',
  eq([F.scene, F.dayNight, F.toCombat, F.fromCombat, F.toDeath, CFG.TITLE_TAIL, CFG.LOOP_XFADE], [{ out: 1.8, in: 1.8 }, { out: 2.5, in: 2.5 }, { out: 0.7, in: 0.5 }, { out: 1.2, in: 1.2 }, { out: 0.3, in: 0, delay: 0.3 }, 1.5, 1.5]));
check('[表] city_chinese_trad 保留一筆、標暫不使用，任何規則都不會選到', CFG.byId('city_chinese_trad').unused === true && JSON.stringify(CFG.MAP).indexOf('city_chinese_trad') < 0);
check('[表] 播法：標題曲＝尾端淡出再重播、死亡短曲＝只播一次、其餘（含中国茶）＝尾端交叉循環',
  CFG.modeOf('title_oriental') === 'title' && CFG.modeOf('death_zannen') === 'once' && CFG.TRACKS.filter((t) => ['title_oriental', 'death_zannen'].indexOf(t.id) < 0).every((t) => CFG.modeOf(t.id) === 'loop'));

{
  const packs = Array.from(new Set(CFG.TRACKS.map((t) => t.pack)));
  check('[預載] PRELOAD＝travel→combat→dungeon：不含開局就等的 boot／town，加上這兩包正好涵蓋全部五包', eq(CFG.PRELOAD, ['travel', 'combat', 'dungeon']) && eq(['boot', 'town'].concat(CFG.PRELOAD).sort(), packs.sort()), CFG.PRELOAD);
  const src = fs.readFileSync(path.join(ROOT, 'js/audio.js'), 'utf8');
  check('[預載] audio.js：town 載好（packs.town＝ready）才開始預載；用 requestIdleCallback（沒有就 setTimeout）；一包接一包（reduce 串 Promise）', /!preStarted && packs\.town === 'ready'/.test(src) && /requestIdleCallback/.test(src) && /setTimeout\(f,/.test(src) && /CFG\.PRELOAD\.reduce\(\(p, name\) => p\.then/.test(src));
}
check('[選曲] origin、naming → title_oriental', eq(ids([{ scene: 'origin' }, { scene: 'naming' }]), ['title_oriental', 'title_oriental']));
check('[選曲] 黑夜的標題流還是標題曲（不分日夜、不被節慶蓋）', eq(ids([{ scene: 'origin', night: true, fest: true }]), ['title_oriental']));
{
  const r = ids([{ scene: 'town' }, { scene: 'town' }, { scene: 'map' }, { scene: 'town' }, { scene: 'town', day: 2 }, { scene: 'town', day: 2 }, { scene: 'wild', day: 2 }, { scene: 'town', day: 2 }]);
  check('[選曲] town 白天：第一次進鎮中国茶；同一次停留不換；出鎮再進換伽藍道；跨日換回中国茶；再進鎮又換', eq(r, ['town_chugokucha', 'town_chugokucha', 'travel_jade_throne', 'town_garando', 'town_chugokucha', 'town_chugokucha', 'travel_jade_throne', 'town_garando']), r);
}
check('[選曲] town 黑夜 → town_night_liyan；小據點（yizhan、duyin、poxiao、shigu、yachao）沿用鎮上這套',
  eq(ids([{ scene: 'town', night: true }]), ['town_night_liyan']) && ['yizhan', 'duyin', 'poxiao', 'shigu', 'yachao'].every((loc) => eq(ids([{ scene: 'town', loc }, { scene: 'town', loc, night: true }]), ['town_chugokucha', 'town_night_liyan'])));
{
  const r = ids([{ scene: 'town' }, { scene: 'event' }, { scene: 'town' }, { scene: 'loot' }, { scene: 'town' }]);
  check('[選曲] event、loot 不換曲（回傳 null）；鎮上出事件再回來不算重新進鎮', eq(r, ['town_chugokucha', null, 'town_chugokucha', null, 'town_chugokucha']), r);
}
check('[選曲] map、wild 白天 → travel_jade_throne；黑夜 → wild_night_darkforest',
  eq(ids([{ scene: 'map' }, { scene: 'wild', loc: 'qingwu' }, { scene: 'map', night: true }, { scene: 'wild', loc: 'qingwu', night: true }]), ['travel_jade_throne', 'travel_jade_throne', 'wild_night_darkforest', 'wild_night_darkforest']));
check('[選曲] dungeon → dungeon_loopable；窯外墳場（wild＋loc fenchang）也是，日夜、節慶都一樣',
  eq(ids([{ scene: 'dungeon' }, { scene: 'wild', loc: 'fenchang' }, { scene: 'wild', loc: 'fenchang', night: true, fest: true }, { scene: 'dungeon', night: true, fest: true }]), ['dungeon_loopable', 'dungeon_loopable', 'dungeon_loopable', 'dungeon_loopable']));
check('[選曲] 沒列到的場景（dynsite）不換曲', eq(ids([{ scene: 'map' }, { scene: 'dynsite' }]), ['travel_jade_throne', null]));
check('[選曲] 節慶蓋 town、map、wild → event_han；不蓋戰鬥、地城、死亡、標題流',
  eq(ids([{ scene: 'town', fest: true }, { scene: 'map', fest: true }, { scene: 'wild', loc: 'qingwu', fest: true, night: true }]), ['event_han', 'event_han', 'event_han'])
  && CFG.MAP.battle.indexOf(ids([{ scene: 'combat', fest: true }])[0]) >= 0 && eq(ids([{ scene: 'dungeon', fest: true }, { scene: 'naming', fest: true }, { scene: 'town', fest: true, dead: true }]), ['dungeon_loopable', 'title_oriental', 'death_zannen']));
check('[選曲] 節慶結束回原曲（同一次停留，還是原來那首）', eq(ids([{ scene: 'town' }, { scene: 'town', fest: true }, { scene: 'town' }]), ['town_chugokucha', 'event_han', 'town_chugokucha']));
check('[選曲] 死亡 → death_zannen（S.dead 優先於場景）；重開回 origin → title_oriental', eq(ids([{ scene: 'combat' }, { scene: 'combat', dead: true }, { scene: 'dead', dead: true }, { scene: 'origin' }]).slice(1), ['death_zannen', 'death_zannen', 'title_oriental']));
{
  // 戰鬥：一場一首，場中不換；連打 300 場不連用、三首都出現
  const m = {}, seq = [];
  for (let i = 0; i < 300; i++) {
    const a = CFG.pick({ scene: 'combat', day: 1 }, m), b = CFG.pick({ scene: 'combat', day: 1 }, m), c = CFG.pick({ scene: 'combat', day: 1, night: true }, m);
    if (a !== b || b !== c) seq.push('換曲');
    seq.push(a); CFG.pick({ scene: i % 2 ? 'loot' : 'map', day: 1 }, m);
  }
  const rep = seq.filter((x, i) => i && x === seq[i - 1]).length, cnt = {}; seq.forEach((x) => (cnt[x] = (cnt[x] || 0) + 1));
  check('[戰鬥] 連抽 300 場：場中不換曲、不連用同一首、三首都出現（中間隔 loot 或 map 都一樣）', rep === 0 && !cnt['換曲'] && eq(Object.keys(cnt).sort(), CFG.MAP.battle.slice().sort()), cnt);
  const first = new Set(); for (let i = 0; i < 200; i++) first.add(CFG.pick({ scene: 'combat' }, {}));
  check('[戰鬥] 第一場任選（200 次新開局三首都抽得到）；亂數可注入（rnd＝0 → 第一首、0.99 → 最後一首）', first.size === 3 && CFG.pick({ scene: 'combat' }, {}, () => 0) === 'battle_longtaiko' && CFG.pick({ scene: 'combat' }, {}, () => 0.99) === 'battle_yuanyangdao');
}
{
  const r = run([{ scene: 'origin' }, { scene: 'town' }, { scene: 'map' }, { scene: 'map', night: true }, { scene: 'map' }, { scene: 'combat' }, { scene: 'loot' }, { scene: 'map' }, { scene: 'dungeon' }, { scene: 'combat' }, { scene: 'combat', dead: true }, { scene: 'origin' }]).map((x) => x[1]);
  check('[淡入淡出] 一般切換 1.8；同場景日夜切換 2.5；進戰鬥 0.7／0.5；戰鬥→loot→地圖 1.2；進死亡 0.3 淡出、新曲等 0.3 秒不淡入；重開 1.8',
    eq(r, [F.scene, F.scene, F.scene, F.dayNight, F.dayNight, F.toCombat, null, F.fromCombat, F.scene, F.toCombat, F.toDeath, F.scene]), r);
}

// ================= 2. bin 解包 =================
const KEY = Buffer.from('shanhailu-bgm-v1', 'ascii');
const SIZE = { boot: 260742, town: 4868368, travel: 3405287, combat: 3670279, dungeon: 1047676 };
const seen = [];
Object.keys(SIZE).forEach((pack) => {
  const bad = []; let n = 0;
  try {
    const buf = fs.readFileSync(path.join(ROOT, 'audio', 'bgm-' + pack + '.bin'));
    if (buf.length !== SIZE[pack]) bad.push('大小 ' + buf.length);
    if (buf.toString('ascii', 0, 4) !== 'SHLB') bad.push('魔術字');
    if (buf.readUInt16LE(4) !== 1) bad.push('版本');
    if (buf.readUInt16LE(6) !== 0) bad.push('保留欄');
    const N = buf.readUInt32LE(8), dir = JSON.parse(buf.toString('utf8', 12, 12 + N)), data = buf.subarray(12 + N);
    if (dir.v !== 1) bad.push('目錄 v');
    let end = 0;
    dir.tracks.forEach((t) => {
      n++; seen.push(t.id);
      if (t.off !== end) bad.push(t.id + ' off'); end = t.off + t.len;
      const b = Buffer.from(data.subarray(t.off, t.off + t.len));
      for (let i = 0; i < b.length; i++) b[i] ^= KEY[i % KEY.length];
      if (b.length !== t.len || b.toString('ascii', 0, 4) !== 'OggS') bad.push(t.id + ' OggS');
      if (crypto.createHash('sha256').update(b).digest('hex') !== t.sha256) bad.push(t.id + ' sha256');
      if (!(t.dur > 0)) bad.push(t.id + ' dur');
      const T = CFG.byId(t.id); if (!T || T.pack !== pack) bad.push(t.id + ' 設定表的包名');
    });
    if (end !== data.length) bad.push('資料區長度');
    if (!eq(dir.tracks.map((t) => t.id), CFG.TRACKS.filter((t) => t.pack === pack).map((t) => t.id))) bad.push('包內曲目與設定表不一致');
  } catch (e) { bad.push(String(e)); }
  check('[包] bgm-' + pack + '.bin：大小、SHLB、版本 1、目錄、' + n + ' 首 sha256 對得上、解混淆後前 4 位元組 OggS、曲目 id 與設定表一致', bad.length === 0, bad);
});
check('[包] 五包合計 13 首，與設定表的 13 個 id 一一對應', seen.length === 13 && eq(seen.slice().sort(), CFG.TRACKS.map((t) => t.id).sort()));

// ================= 3. repo 沒有裸音檔、沒有音檔網址 =================
const files = execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, maxBuffer: 1 << 26 }).toString().split('\0').filter(Boolean);
const AUD = /\.(mp3|ogg|wav)$/i;
check('[repo] git ls-files 沒有 .mp3／.ogg／.wav', files.filter((f) => AUD.test(f)).length === 0, files.filter((f) => AUD.test(f)).slice(0, 5));
{
  const URL = /(?:https?:)?\/\/[^\s"'`<>()（）\\]+/gi, hit = [];
  files.filter((f) => /\.(js|css|html|md|json)$/i.test(f) && fs.existsSync(path.join(ROOT, f))).forEach((f) => {
    (fs.readFileSync(path.join(ROOT, f), 'utf8').match(URL) || []).forEach((u) => { if (/\.(mp3|ogg|wav)(?:[?#].*)?$/i.test(u.replace(/[.,;:。，、]+$/, ''))) hit.push(f + ': ' + u); });
  });
  check('[repo] js／css／html／md／json 內沒有以 .mp3／.ogg／.wav 結尾的網址', hit.length === 0, hit.slice(0, 5));
  const src = ['js/audio.js', 'js/audio_config.js', 'css/audio.css'].map((f) => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n');
  check('[repo] 音樂的程式與設定裡沒有 .mp3／.ogg／.wav 字樣，也沒有 <audio> 或 new Audio', !/\.(mp3|ogg|wav)\b/i.test(src) && !/<audio|new Audio\(/.test(src));
}
{
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), g = html.indexOf('js/game.js'), c = html.indexOf('js/audio_config.js'), a = html.indexOf('js/audio.js'), u = html.indexOf('js/ui.js');
  check('[接線] index.html：audio_config.js、audio.js 在 game.js 之後、ui.js 之前', g > 0 && g < c && c < a && a < u);
}

const fail = results.filter((r) => !r.ok).length;
console.log('\n結果：' + (results.length - fail) + '/' + results.length + ' PASS' + (fail ? '，' + fail + ' FAIL' : ''));
process.exit(fail ? 1 : 0);
