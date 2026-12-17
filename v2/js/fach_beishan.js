'use strict';
/* 第 39 批 9L 北山與崑崙的勢：玄武軍（鎮北城）、北海冰部（寒淵）、鴉衛（三危祖地）、合獸門（百獸窟）、飲霧宗（霧宮）。
 * 每家：總壇門口一塊差事牌（再掛一位管事的人身上）、四件以上差事樣板、兩件事件（逃獸是合獸門對破曉，兩家對上）、
 *   一件大件地標、一種當地的地面點綴、一段定時的事（到了時辰人走過去做，旁邊看得到動作、聽得到一兩句；不擋路、不開面板）。
 * 差事與事件照 9B 的底（facq.js、face.js），建築件照 9C（facdress.js）；圖在 art_fach_beishan.js。各圖的檔不動：包一層 MAPS[圖].build / fx。
 * 自己的痕跡（9B 的 fx 只有價錢、貨、哨兵）：S.fh = { fx: [{ k: 'beast' 牆外的獸摸進中關前場 | 'rumor' 傳聞變多, m, until }] }；舊檔沒有就補。
 * 測試鉤：window.FH_RIT_OFF 關掉定時的事。 */
const FH_FACS = ['xuanwu', 'beihai', 'crow', 'heshou', 'yinwu'];
const fhS = () => { const X = S.fh || (S.fh = {}); if (!X.fx) X.fx = []; return X; };
const fhFx = (k, m) => (S && S.fh ? S.fh.fx.find(x => x.k === k && (!m || x.m === m) && x.until >= day()) : null);
const fhFxAdd = (k, m, days) => { const X = fhS(); X.fx = X.fx.filter(x => x.until >= day() && !(x.k === k && x.m === m)); X.fx.push({ k, m, until: day() + days - 1 }); };
Object.assign(ITEMS, {
  fq_xw_grain: { n: '配給糧袋', t: 'quest', v: 0, w: 2, ic: 'hs_bundle', desc: '玄武配給所封的糧袋，袋口蓋著青色的龜蛇印。送上烽燧，交給守台的兵。' },
  fq_bh_fat: { n: '冰部的鯨脂桶', t: 'quest', v: 0, w: 3, ic: 'hyn_cargo', desc: '冰部熬好的鯨脂，封在樺皮桶裡。送到蔓聯村熬脂棚。' },
  fq_cw_scroll: { n: '密卷', t: 'quest', v: 0, w: 0, ic: 'hs_letter', desc: '一截封了蠟的竹筒，裡頭的紙是密寫的，看不見字。塞進說好的地方就走，別回頭。' },
  fq_cw_note: { n: '記下的傳聞', t: 'quest', v: 0, w: 0, ic: 'hs_letter', desc: '你替鴉衛記下的一則傳聞，摺成小條。湊滿數交回鴉衛。' },
  fq_yw_lead: { n: '一包霧引', t: 'quest', v: 0, w: 0, ic: 'wg3_lead', desc: '紅線拴著的霧晶丸，三顆包在一起。送到霧裡等著的霧客手上。' }
});
// 事件留下的哨兵（9B 的 guard 痕跡）：五家各一個
Object.assign(FE_GUARD, {
  xuanwu: { n: '玄武的哨兵', role: '玄武・加崗', look: { head: 'helmet', hair: '#222', skin: 1, body: 'leather', cloth: '#16222a', trim: '#6ab89a', pants: '#2a2a30', hand: 'spear' }, lines: ['「這幾天加了一班。」', '「站遠點，別擋著牆。」'] },
  beihai: { n: '冰部的守望', role: '冰部・守著', look: { head: 'furcap', hat: '#e8f4f8', hair: '#1a1a1e', skin: 2, body: 'furcoat', cloth: '#2a4a5a', pants: '#3a3430', hand: 'spear' }, lines: ['「……」', '「這裡有冰部的人看著。」'] },
  crow: { n: '鴉衛的哨', role: '鴉衛・看著', look: { head: 'hat', hat: '#2a2626', hair: '#222', skin: 2, body: 'robe', cloth: '#2a2234', trim: '#b9a6d8', pants: '#2a2622' }, lines: ['「鴉都看見了。」', '「走你的路。」'] },
  heshou: { n: '合獸門的看獸人', role: '合獸門・看著', look: { head: 'band', hair: '#2a1a12', skin: 2, body: 'leather', cloth: '#5a2414', pants: '#3a2418', hand: 'club' }, lines: ['「離欄遠一點。」', '「咬了你，不賠。」'] },
  yinwu: { n: '守霧的紗衛', role: '飲霧宗・守著', look: { head: 'veil', hat: '#f0e8e4', hair: '#222', skin: 1, body: 'robe', cloth: '#3a1a24', trim: '#e86a7a', pants: '#2a1a20' }, lines: ['「……」', '「霧裡的事，別問。」'] }
});

/* ---------- 差事牌：總壇門口一塊，管事的人身上一塊 ---------- */
fqBoard('fq_xw_gate', { f: 'xuanwu', m: 'zhenbei', x: 53, y: 10, n: '中關前場的玄武差事牌' });
fqBoard('fq_xw_cap', { f: 'xuanwu', m: 'zhenbei', who: 'zb_captain', n: '牆頭校尉' });
fqBoard('fq_bh_gate', { f: 'beihai', m: 'hanyuan', x: 62, y: 53, n: '冰部營帳西門外的牌子' });
fqBoard('fq_bh_guard', { f: 'beihai', m: 'hanyuan', who: 'hyn_guard', n: '守營門的冰部人' });
fqBoard('fq_cw_crack', { f: 'crow', m: 'sanwei', x: 31, y: 22, n: '岩縫外的鴉衛差事牌' });
fqBoard('fq_cw_post', { f: 'crow', m: 'sanwei', who: 'sw3_post', n: '三危鴉樁・烏七' });
fqBoard('fq_hs_mouth', { f: 'heshou', m: 'kunlun', x: 64, y: 73, n: '百獸窟洞口的差事牌' });
fqBoard('fq_yw_camp', { f: 'yinwu', m: 'kunlun', x: 16, y: 65, n: '霧客營的差事牌' });
fqBoard('fq_yw_k0', { f: 'yinwu', m: 'kunlun', who: 'wg3_k0', n: '霧客營・引路的霧客' });
// 地上的牌子用 9B 的 O.FQ_BOARD（主線依 FDS_SET 給每家樣子）；這個 clone 的 art_facq 還只有三家，先借破曉的樣子，主線有了就不動
for (const f of FH_FACS) if (FQ_BOARD_V[f] == null) FQ_BOARD_V[f] = FQ_BOARD_V.dawn;
// 帶人回牌子（lead）：9B 只有破曉的傷兵，這裡照哪一家換人
DEF.fh_lead_xuanwu = { id: 'fh_lead_xuanwu', n: '凍傷的哨兵', role: '玄武的哨兵', job: 'soldier', temper: 'mild', lvl: 3, per: 2, map: 'zhenbei', look: { head: 'helmet', hair: '#222', skin: 1, body: 'leather', cloth: '#16222a', trim: '#6ab89a', pants: '#2a2a30' },
  pos: [0, 0], sched: [[0, 0, 0, 0]], lines: ['「腳……腳沒知覺了。」', '「烽燧的火滅了，我下來找柴，就迷了。」', '「謝了。回去喝口熱的。」'] };
DEF.fh_lead_yinwu = { id: 'fh_lead_yinwu', n: '走丟的霧客', role: '霧客', job: 'drifter', temper: 'quiet', lvl: 3, per: 2, map: 'kunlun', look: { head: 'veil', hat: '#f0e8e4', hair: '#222', skin: 1, body: 'robe', cloth: '#5a2030', pants: '#2a1a20' },
  pos: [0, 0], sched: [[0, 0, 0, 0]], lines: ['「……霧裡有人叫我。」', '「燈在哪？我看不見燈。」', '「……」'] };
{ const L0 = fqLead; fqLead = function (q) { const id = 'fh_lead_' + q.f, d0 = DEF.fq_hurt; if (!DEF[id]) return L0(q); DEF.fq_hurt = DEF[id]; try { return L0(q); } finally { DEF.fq_hurt = d0; } }; }
const fhAt = (c, L, mk) => { const [m, x, y, n] = c.pick(L); return { at: { m, x, y, n }, mk, alts: null }; };

/* ---------- 玄武軍：牆、烽燧、配給 ---------- */
fqTpl('xw_grain', { f: 'xuanwu', n: '送配給糧上烽燧', kind: 'carry', mk: 'sacks', w: 3, pay: 14, rep: 2, days: 2, need: 2,
  say: '「烽燧上的兵三天沒下來了。兩袋糧扛上去，放在台下就行。」', note: '帶著兩袋配給糧，放到烽燧下的記號那裡，再回玄武交差。',
  gen: (c) => Object.assign(fhAt(c, [['zhenbei', 15, 14, '西烽燧下'], ['zhenbei', 97, 14, '東烽燧下']], 'sacks'), { item: 'fq_xw_grain', title: '送配給糧上烽燧' }),
  doneLine: '糧放下了，台上的兵探頭喊了一聲謝。回玄武交差。' });
fqTpl('xw_brick', { f: 'xuanwu', n: '搬冰磚補牆', kind: 'at', mk: 'stake', w: 3, pay: 16, rep: 2, days: 2, act: '搬冰磚', hrs: 2, fat: 3, prof: 'fuz',
  say: '「冰牆下又凍裂了一道。冰磚堆在那，一塊一塊抬上去，縫裡灌水，一夜就凍死了。」', note: '到牆下的記號那裡搬兩小時，累。',
  gen: (c) => Object.assign(fhAt(c, [['zhenbei', 24, 6, '中關前場西段'], ['zhenbei', 86, 6, '中關前場東段']], 'stake'), { title: '搬冰磚補牆' }),
  doneLine: '冰磚砌上去了，縫裡的水正在結冰。回玄武交差。' });
fqTpl('xw_walk', { f: 'xuanwu', n: '巡牆一段', kind: 'at', mk: 'lamp', w: 2, min: 3, pay: 18, rep: 2, days: 2, act: '巡牆', hrs: 2, fat: 2, prof: 'zong',
  say: '「今晚西段缺一個人。從瞭望口走到弩台，來回兩趟。看見影子別喊，回來報。」', note: '入夜（20:00 以後）到牆頭的記號那裡巡兩小時。',
  gen: (c) => Object.assign(fhAt(c, [['zhenbei', 43, 2, '冰牆頭西段'], ['zhenbei', 70, 2, '冰牆頭東段']], 'lamp'), { night: 1, title: '巡牆一段' }),
  doneLine: '兩趟巡完，牆外只有風。回玄武交差。' });
fqTpl('xw_frost', { f: 'xuanwu', n: '找凍傷的哨兵', kind: 'lead', mk: 'hurt', w: 2, pay: 18, rep: 3, days: 2, act: '搓熱手腳', hrs: 0.5,
  say: '「西口的哨兵一夜沒回來。人要是還在，凍得走不動了。找到了扶回來。」', note: '到記號那裡替他搓熱手腳，他會跟著你；帶回中關前場的差事牌旁邊。',
  gen: (c) => { const [m, x, y, n] = c.pick([['zhenbei', 15, 33, '西口雪道'], ['zhenbei', 38, 70, '牆根雪原']]); return { at: { m, x, y, n }, to: 'fq_xw_gate', title: '找凍傷的哨兵' }; } });

/* ---------- 北海冰部：冰下獵、冰洞、鯨脂、雪橇、換東西（冰部不收銀兩，給的多半是東西） ---------- */
fqTpl('bh_seal', { f: 'beihai', n: '冰下獵', kind: 'give', w: 3, pay: 6, rep: 2, days: 3, gift: ['hyn_fat', 2],
  say: '「營裡的肉不夠過冬。去漁場的冰洞下餌，拉一頭海獸上來。」', note: '冰部漁場（淵東岸）的冰洞下餌拉海獸，拉上一頭交回來。',
  gen: () => ({ item: 'hyn_seal', need: 1, title: '冰下獵一頭海獸', where: '冰部漁場的冰洞', go: { m: 'hanyuan', x: 75, y: 33, n: '冰部漁場' } }) });
fqTpl('bh_hole', { f: 'beihai', n: '鑿新的冰洞', kind: 'at', mk: 'stake', w: 2, pay: 8, rep: 2, days: 2, act: '鑿冰', hrs: 2, fat: 3, gift: ['hyn_urchin', 2], prof: 'kuang',
  say: '「舊洞凍死了。往東再鑿一個，鑿到看見黑水就停，別再往下。」', note: '到漁場東邊的記號那裡鑿兩小時。',
  gen: (c) => Object.assign(fhAt(c, [['hanyuan', 86, 34, '漁場東邊的冰面'], ['hanyuan', 63, 34, '漁場西邊的冰面']], 'stake'), { title: '鑿一個新的冰洞' }),
  doneLine: '冰洞鑿通了，黑水在底下晃。回冰部交差。' });
fqTpl('bh_fat', { f: 'beihai', n: '送鯨脂到蔓聯村', kind: 'carry', mk: 'sacks', w: 2, pay: 8, rep: 2, days: 2, need: 2, gift: ['hyn_fat', 1],
  say: '「兩桶鯨脂，送到蔓聯村的熬脂棚。田錨認得冰部的桶。」', note: '帶著兩桶鯨脂，放到熬脂棚的記號那裡，再回冰部交差。',
  gen: (c) => Object.assign(fhAt(c, [['hanyuan', 36, 64, '蔓聯村熬脂棚']], 'sacks'), { item: 'fq_bh_fat', title: '送兩桶鯨脂到蔓聯村' }),
  doneLine: '鯨脂桶放下了，熬脂的漢子拍了拍桶蓋。回冰部交差。' });
fqTpl('bh_sled', { f: 'beihai', n: '找回漂走的雪橇', kind: 'at', mk: 'stake', w: 2, min: 3, pay: 10, rep: 3, days: 3, act: '拖雪橇', hrs: 1, fat: 2, gift: ['hyn_hide', 1],
  say: '「昨夜起風，一架雪橇從營邊滑走了，順著冰一路往東。橇上的皮子不要緊，橇要回來。」', note: '到記號那裡把雪橇拖回來，一小時。',
  gen: (c) => Object.assign(fhAt(c, [['hanyuan', 96, 31, '淵東的冰邊'], ['hanyuan', 46, 33, '淵西的冰邊']], 'stake'), { title: '找回漂走的雪橇' }),
  doneLine: '雪橇拖回來了，橇上的皮子凍成了一塊。回冰部交差。' });
fqTpl('bh_want', { f: 'beihai', n: '換來一件東西', kind: 'give', w: 2, pay: 4, rep: 2, days: 4,
  say: '「冰上長不出這個。拿你們那邊的東西來換。」', note: '冰部不收銀兩。湊齊了交回來，換冰部的東西。',
  gen: (c) => { const [item, need, gift] = c.pick([['wood', 6, 'hyn_fat'], ['salt', 3, 'hyn_urchin'], ['tea', 2, 'hyn_fat'], ['herb_zx', 4, 'hyn_urchin']].filter(([i]) => ITEMS[i]));
    return { item, need, title: `換${ITEMS[item].n} ×${need}`, where: '湊齊了交回冰部' }; } });

/* ---------- 鴉衛：異象、密卷、盯人、收傳聞 ---------- */
fqTpl('cw_omen', { f: 'crow', n: '查異象', kind: 'at', mk: 'post', w: 3, pay: 18, rep: 2, days: 4, act: '看異象', hrs: 1, prof: 'tan',
  say: '「鴉回來說那邊有東西不對。去站一會兒，看清楚了回來說，別碰。」', note: '到別張圖的記號那裡看一小時，回鴉衛回報。',
  gen: (c) => Object.assign(fhAt(c, [['kunlun', 30, 49, '霧原上的合獸爪印'], ['zhenbei', 41, 10, '冰牆下的黑霜'], ['hanyuan', 86, 38, '子神裂口邊']], 'post'), { title: '查一處異象' }),
  doneLine: '看清楚了：地上的痕跡是新的，往霧裡去。回鴉衛回報。' });
fqTpl('cw_scroll', { f: 'crow', n: '送密卷', kind: 'carry', mk: 'stake', w: 2, min: 3, pay: 20, rep: 2, days: 4, foe: { hs: 1 },
  say: '「這截竹筒塞進說好的地方，自然有人來取。黑水也在找這種東西，路上別讓人看見你停下來。」', note: '帶著密卷，塞進記號那裡，再回鴉衛交差。',
  gen: (c) => Object.assign(fhAt(c, [['zhenbei', 92, 47, '義莊後牆的磚縫'], ['kunlun', 72, 32, '破曉最前線的旗杆下'], ['hanyuan', 27, 66, '蔓聯村外的石堆']], 'stake'), { item: 'fq_cw_scroll', title: '送一截密卷' }),
  doneLine: '竹筒塞好了，你沒有回頭。回鴉衛交差。' });
fqTpl('cw_tail', { f: 'crow', n: '盯一個人', kind: 'at', mk: 'tea', w: 2, min: 5, pay: 24, rep: 3, days: 3, act: '盯人',
  say: '「這個人這幾天見了誰、去了哪，記下來。他不能知道有人在看他。」', note: '遠遠盯著要一整天（8 小時）；湊近了聽快，但有一半會被他認出來，差事就砸了。',
  pickText: '你要盯的人坐在那裡喝茶，眼睛不時往四周掃。', pick: [
    ['遠遠盯著・8 小時', (q) => actRing(480, '盯人', () => { if (!passTime(480, { fat: 2 })) return log('被打斷了。', 'bad'); gainProf('zong', 6); fqDone(q, '他一整天見了三個人，你都記下了。回鴉衛交差。'); })],
    ['湊近了聽・2 小時・可能被認出來', (q) => actRing(120, '偷聽', () => { if (!passTime(120, {})) return; if (rnd() < 0.5) return fqFail(q, '被他認出來了，砸了'); gainProf('tan', 4); fqDone(q, '他沒發覺，話都聽到了。回鴉衛交差。'); })]],
  gen: (c) => Object.assign(fhAt(c, [['zhenbei', 40, 49, '鎮北客店門口・黑水的賬房'], ['kunlun', 80, 34, '破曉最前線・新來的軍需'], ['hanyuan', 30, 56, '蔓聯村・天星的收貨人']], 'tea'), { title: '盯一個人' }) });
fqTpl('cw_rumor', { f: 'crow', n: '收三則傳聞', kind: 'give', w: 2, pay: 15, rep: 3, days: 5,
  say: '「客棧、市集、茶桌，人嘴裡的話都是鴉要的。聽來三則，記下來交給我。」', note: '接下以後，每聽到一則新傳聞（客棧打聽、閒聊）就記一條，湊滿三條交回來。',
  gen: () => ({ item: 'fq_cw_note', need: 3, title: '收三則傳聞', where: '各地客棧、市集聽來的' }) });
{ const R0 = rumorNew; rumorNew = function () { const r = R0.apply(this, arguments); if (r && fqAll().some(q => q.fq === 'cw_rumor' && countItem('fq_cw_note') < q.need)) { addItem('fq_cw_note', 1); log('你把這則傳聞記下來，替鴉衛收了一條。', 'good'); } return r; }; }

/* ---------- 合獸門：活獸、獸料、馴獸；善的路是偷偷放走 ---------- */
fqTpl('hs_catch', { f: 'heshou', n: '抓一頭活獸', kind: 'kill', w: 3, pay: 30, rep: 2, days: 3,
  say: '「門主要一頭會跑會咬的。打到牠趴下就行，別打死，捆好了我們自己去拖。」', note: '打倒一頭就算捉到（牠趴下沒斷氣，門裡的人會去拖）。',
  gen: (c) => { const [foe, n] = c.pick([['kl_tulou', '土螻'], ['kl_qinyuan', '欽原']].filter(([f]) => FOE[f])); return { foes: [foe], m: 'kunlun', title: `抓一頭活的${n}`, go: fqLairGo('kunlun', foe), where: `崑崙丘・${n}的窩` }; },
  doneLine: '牠趴在地上喘，你把四隻腳捆在一起。回合獸門交差。' });
fqTpl('hs_mat', { f: 'heshou', n: '找一樣獸料', kind: 'give', w: 3, rep: 2, days: 3,
  say: '「合獸台上缺料。這一樣，要新鮮的。」', note: '湊齊了交到百獸窟洞口。',
  gen: (c) => { const [item, need] = c.pick([['hide', 3], ['meat', 5], ['kl_feather', 2]].filter(([i]) => ITEMS[i])); return { item, need, pay: Math.round((ITEMS[item].v || 4) * need * 1.6) + 8, title: `收${ITEMS[item].n} ×${need}`, where: '湊齊了交到百獸窟洞口' }; } });
fqTpl('hs_tame', { f: 'heshou', n: '馴一頭鬧事的', kind: 'at', mk: 'stake', w: 2, min: 3, pay: 26, rep: 3, days: 2, act: '馴獸',
  say: '「第三欄那頭這兩天撞欄，咬傷了一個。進去磨牠，磨到肯吃你手上的肉。」', note: '馴服要兩小時；欄門就在手邊，你也可以偷偷放牠走（合獸門會記仇）。',
  pickText: '欄裡那頭豬身狼頭的東西盯著你，兩個鼻子一起噴白氣。欄門的鎖鏈就掛在你手邊。', pick: [
    ['馴服牠・2 小時', (q) => actRing(120, '馴獸', () => { if (!passTime(120, { fat: 3 })) return log('被打斷了。', 'bad'); gainProf('bo', 4); fqDone(q, '牠低下頭，吃了你手上的肉。回合獸門交差。'); })],
    ['偷偷打開欄門・合獸門聲望 −5・破曉聲望 +2', (q) => { fqFail(q, '那頭獸從欄門鑽出去，往山裡跑了'); fqRepAdd('heshou', -4, '放走了欄裡的獸'); fqRepAdd('dawn', 2, '放走了合獸門的獸'); addKarma(2); }]],
  gen: () => ({ at: { m: 'kunlun', x: 73, y: 74, n: '洞外第三欄' }, mk: 'stake', title: '馴一頭鬧事的獸' }) });
fqTpl('hs_meat', { f: 'heshou', n: '收一批肉', kind: 'give', w: 2, pay: 18, rep: 1, days: 3,
  say: '「欄裡的一天吃掉一頭牛。肉，越多越好。」', note: '生肉湊齊了交到百獸窟洞口。',
  gen: () => ({ item: 'meat', need: 6, title: '收生肉 ×6', where: '湊齊了交到百獸窟洞口' }) });

/* ---------- 飲霧宗：霧露、霧引、守坐霧的人、找走丟的霧客 ---------- */
fqTpl('yw_dew', { f: 'yinwu', n: '取霧露', kind: 'at', mk: 'lamp', w: 3, pay: 16, rep: 2, days: 2, act: '收霧露', hrs: 1, gift: ['kl_mistgem', 1],
  say: '「霧最濃的地方，石頭上會結紅色的露。用這個瓶子，一滴一滴收。」', note: '到霧裡的記號那裡收一小時（霧裡待久了侵蝕會漲）。',
  gen: (c) => Object.assign(fhAt(c, [['kunlun', 22, 46, '霧原西邊的石頭'], ['kunlun', 20, 30, '血霧邊上']], 'lamp'), { title: '取一瓶霧露' }),
  doneLine: '瓶底積了一層紅的。回飲霧宗交差。' });
fqTpl('yw_lead', { f: 'yinwu', n: '送霧引', kind: 'carry', mk: 'lamp', w: 2, pay: 14, rep: 2, days: 2, need: 1, foe: { dawn: 1 },
  say: '「霧裡有人在等這一包。放在燈下，他會來拿。」', note: '帶著霧引放到記號那裡，再回霧客營交差。破曉不喜歡有人替霧宮跑腿。',
  gen: (c) => Object.assign(fhAt(c, [['kunlun', 40, 42, '霧原上的一盞燈'], ['kunlun', 36, 58, '遺址邊的一盞燈']], 'lamp'), { item: 'fq_yw_lead', title: '送一包霧引' }),
  doneLine: '霧引放下了，回頭再看，燈下已經空了。回飲霧宗交差。' });
fqTpl('yw_guard', { f: 'yinwu', n: '守著坐霧的人', kind: 'at', mk: 'post', w: 2, min: 3, pay: 20, rep: 3, days: 2, act: '守著', hrs: 3, fat: 2,
  say: '「師兄在霧裡坐霧，三個鐘頭。有人走近，別讓他出聲。」', note: '到記號那裡守三小時。',
  gen: (c) => Object.assign(fhAt(c, [['kunlun', 26, 70, '霧客營南邊'], ['kunlun', 30, 56, '霧客營東邊']], 'post'), { title: '守著一個坐霧的人' }),
  doneLine: '他睜開眼，朝你點了一下頭。回飲霧宗交差。' });
fqTpl('yw_find', { f: 'yinwu', n: '找回走進霧裡的霧客', kind: 'lead', mk: 'hurt', w: 2, pay: 22, rep: 3, days: 2, act: '叫醒他', hrs: 0.5,
  say: '「有一個坐著坐著，起身往霧裡走了。霧客走丟了不會自己回來。帶他回燈下。」', note: '到記號那裡叫醒他，他會跟著你；帶回霧客營的差事牌旁邊。',
  gen: (c) => { const [m, x, y, n] = c.pick([['kunlun', 34, 46, '霧原深處'], ['kunlun', 24, 40, '血霧邊上']]); return { at: { m, x, y, n }, to: 'fq_yw_camp', title: '找回走丟的霧客' }; } });

/* ---------- 事件 ---------- */
const fhP = (v) => [O.FH_PROP, FH_PROP_V[v]];
for (const o of [O.FH_PROP, O.FH_WHALE, O.FH_BEAST]) Object.assign(ODEF[o], {   // 事件擺設：照 face.js 的 FE_PROP
  use(x, y) { const c = feCellEv(x, y); if (!c) return; const D = FE[c[0].key]; if (D.use) D.use(c[0], c[1], x, y); else UI.info(D.n, D.what); },
  hint(k, x, y) { const c = feCellEv(x, y); if (!c) return null; const D = FE[c[0].key]; return (D.hint && D.hint(c[0], c[1])) || { how: '撞上去', act: '看看', t: '', st: `${D.n}・還有 ${feLeft(c[0])} 天`, off: false }; }
});
const FHL = {
  xw: { head: 'helmet', hair: '#222', skin: 1, body: 'leather', cloth: '#16222a', trim: '#6ab89a', pants: '#2a2a30', hand: 'spear' },
  xwc: { head: 'hat', hair: '#3a3028', skin: 1, body: 'robe', cloth: '#3a4a54', trim: '#6ab89a', hat: '#1a2228', hand: 'book' },
  folk: { head: 'furcap', hat: '#6a5a4a', hair: '#3a3028', skin: 1, body: 'furcoat', cloth: '#6a5a44', pants: '#3a3540' },
  bh: { head: 'furcap', hat: '#e8f4f8', hair: '#1a1a1e', skin: 2, body: 'furcoat', cloth: '#2a4a5a', pants: '#3a3430', hand: 'spear' },
  cw: { head: 'hat', hat: '#2a2626', hair: '#222', skin: 2, body: 'robe', cloth: '#2a2234', trim: '#b9a6d8', pants: '#2a2622' },
  hs: { head: 'band', hair: '#2a1a12', skin: 2, body: 'leather', cloth: '#6a3a24', pants: '#3a2418', hand: 'club' },
  dawn: { head: 'helmet', hair: '#2a2622', skin: 2, body: 'leather', cloth: '#6a4a2a', pants: '#3a2e24', hand: 'spear' },
  yw: { head: 'veil', hat: '#f0e8e4', hair: '#222', skin: 1, body: 'robe', cloth: '#3a1a24', trim: '#e86a7a', pants: '#2a1a20' }
};
const fhGive = (id, n) => { if (countItem(id) < n) return false; takeItems(id, n); return true; };
// 玄武：冰牆裂口（搶修；沒修好那幾天牆外的獸摸得進中關前場）
feDef('fe_xw_crack', { f: ['xuanwu'], n: '冰牆裂口', w: 2, days: 2, what: '冰牆下凍裂了一道口子，玄武在搶修，缺人搬冰磚。', rumor: '鎮北的冰牆裂了一道口',
  at: { zhenbei: [40, 7] },
  props: [[-2, -2, ...fhP('crack')], [0, -2, ...fhP('crack')], [2, -1, ...fhP('bricks')]],
  crew: [['xwfix', -1, 1, { n: '修牆的什長', role: '冰牆裂口', job: 'soldier', temper: 'frank', look: FHL.xw, lines: ['「縫裡灌水！灌完了拍實！」', '「天黑前補不上，今晚就有東西進來。」'] }],
    ['xwfix2', 2, 1, { n: '搬冰磚的兵', role: '冰牆裂口', job: 'soldier', temper: 'mild', look: FHL.xw, lines: ['「這一塊比我還沉。」', '「手凍得沒知覺了。」'] }]],
  acts: (ev, e) => e.def.startsWith('fe_xwfix_') ? [
    { label: '搬冰磚搶修', extra: '3 小時・玄武聲望 +2', fn: (ev) => { feBusy(ev, 180, '搬冰磚', () => { fqRepAdd('xuanwu', 2, '搶修冰牆'); log('最後一塊冰磚砌上去，什長往縫裡潑了一桶水。', 'good'); feEnd(ev, 'help'); }); return ''; } },
    { label: '出錢買冰磚', extra: P.gold >= 20 ? '20 兩・玄武聲望 +1' : '要 20 兩，銀兩不夠', dis: P.gold < 20, fn: (ev) => { if (P.gold < 20) return '銀兩不夠。'; P.gold -= 20; fqRepAdd('xuanwu', 1, '出錢補牆'); feEnd(ev, 'pay'); return '「有錢買磚，人手就夠了。」'; } }] : [],
  end: (ev) => (ev.res ? { line: `${feMapN(ev.m)}冰牆的裂口補上了。這幾天牆下多站一班哨。`, fx: [{ k: 'guard', f: 'xuanwu', m: ev.m, days: 3 }] }
    : (fhFxAdd('beast', ev.m, 3), { line: `${feMapN(ev.m)}冰牆的裂口沒補上。這幾天牆外的東西摸得進中關前場。` })) });
// 玄武：大雪封關（配給減半，城裡人有話說）
feDef('fe_xw_snow', { f: ['xuanwu'], n: '大雪封關', w: 2, days: 3, what: '大雪封了西口，糧車上不來。配給所這幾天配給減半，排隊的人有話說。', rumor: '鎮北大雪封關，配給減半',
  at: { zhenbei: [77, 44] },
  props: [[-2, 0, ...fhP('grain')], [2, 0, ...fhP('grain')]],
  crew: [['xwclerk', 0, 2, { n: '配給書吏', role: '大雪封關', job: 'trader', temper: 'stingy', look: FHL.xwc, lines: ['「一人一塊，多的沒有。」', '「我也只領一塊。」'] }],
    ['xwwife', -3, 2, { n: '排隊的婦人', role: '大雪封關', job: 'drifter', temper: 'frank', look: FHL.folk, lines: ['「一塊磚，家裡三張嘴。」', '「將軍府裡也只吃一塊？我不信。」'] }],
    ['xwvet', 3, 2, { n: '排隊的老兵', role: '大雪封關', job: 'soldier', temper: 'proud', look: FHL.xw, lines: ['「當年守牆，半個月沒糧也守下來了。」', '「少說兩句，雪總會停。」'] }]],
  acts: (ev, e) => e.def.startsWith('fe_xwclerk_') ? [
    { label: '找天星分號調一批糧', extra: P.gold >= 30 ? '30 兩・玄武聲望 +1・天星聲望 +1' : '要 30 兩，銀兩不夠', dis: P.gold < 30, fn: (ev) => { if (P.gold < 30) return '銀兩不夠。'; P.gold -= 30; fqRepAdd('xuanwu', 1, '調糧'); fqRepAdd('star', 1, '跟天星調糧'); feEnd(ev, 'star'); return '「天星的糧進城了！一人多一塊！」'; } },
    { label: '把乾糧分一份出去', extra: feFood() >= 2 ? '兩份吃的・玄武聲望 +2' : '身上吃的不到兩份', dis: feFood() < 2, fn: (ev) => { if (feFood() < 2) return '身上吃的不夠。'; feGiveFood(2); fqRepAdd('xuanwu', 2, '大雪時分了糧'); ev.res = 'help'; return '「……好，這兩份給排最後的。」'; } }] : [],
  end: (ev) => (ev.res ? { line: `${feMapN(ev.m)}的雪停了，糧車進了城，配給照舊。`, fx: [{ k: 'guard', f: 'xuanwu', m: ev.m, days: 2 }] }
    : { line: `${feMapN(ev.m)}的雪停了。這幾天糧價還貴著。`, fx: feShop('star', ev.m) ? [{ k: 'price', shop: feShop('star', ev.m), mult: 1.2, days: 3 }] : [] }) });
{ const R0 = zbRation; zbRation = function () { const d0 = zbS().ration, r = R0.apply(this, arguments); const ev = feAt('zhenbei');
  if (ev && ev.key === 'fe_xw_snow' && zbS().ration === day() && d0 !== day() && countItem('zb_zhuan')) { takeItems('zb_zhuan', 1); log('大雪封關，配給減半：只發一塊軍糧磚。', 'bad'); return '「封關了，減半。一塊，拿好。」'; } return r; }; }
// 冰部：鯨落（照冰部的規矩分；外人守不守規矩有後果）
feDef('fe_bh_whale', { f: ['beihai'], n: '鯨落', w: 2, days: 3, what: '一頭鯨擱在淵東的冰邊。冰部照規矩分肉：先祀北海，再分各帳，外人排在最後。', rumor: '寒淵冰邊擱了一頭鯨',
  at: { hanyuan: [85, 34] },
  props: [[-1, -1, O.FH_WHALE, 0], [0, -1, O.WIDE, 0], [1, -1, O.WIDE, 0]],
  crew: [['bhcut', -3, 1, { n: '分鯨老手', role: '鯨落', job: 'hunter', temper: 'proud', look: FHL.bh, lines: ['「頭一刀給北海。第二刀給各帳。外人等著。」', '「規矩是海定的，不是我定的。」'] }],
    ['bhkid', 3, 1, { n: '割肉的人', role: '鯨落', job: 'hunter', temper: 'frank', look: FHL.bh, lines: ['「這頭鯨夠全營吃一冬。」', '「脂要先割，肉凍了就割不動了。」'] }]],
  acts: (ev, e) => e.def.startsWith('fe_bhcut_') ? [
    { label: '照規矩排隊領一份', extra: '1 小時・鯨脂 ×2・冰部聲望 +1', fn: (ev) => { feBusy(ev, 60, '排隊', () => { addItem('hyn_fat', 2); fqRepAdd('beihai', 1, '照規矩領鯨'); ev.res = 'rule'; log('輪到你了。老獵手割了兩塊脂給你，點了點頭。', 'good'); }); return ''; } },
    { label: '幫著割肉分肉', extra: '3 小時・鯨脂 ×1・冰部聲望 +3', fn: (ev) => { feBusy(ev, 180, '割肉', () => { addItem('hyn_fat', 1); fqRepAdd('beihai', 3, '幫著分鯨'); log('你跟冰部的人一起割到天黑，手上的油怎麼也洗不掉。', 'good'); feEnd(ev, 'help'); }); return ''; } },
    { label: '趁亂多割一大塊', extra: '鯨脂 ×5・冰部聲望 −5', cls: 'danger', fn: (ev) => { addItem('hyn_fat', 5); fqRepAdd('beihai', -5, '壞了分鯨的規矩'); log('你抱著一大塊脂往回走，背後的冰部人全停了刀。', 'crime'); feEnd(ev, 'grab'); return '「……外人。」'; } }] : [],
  end: (ev) => (ev.res === 'grab' ? { line: `${feMapN(ev.m)}的鯨分完了。冰部這幾天派人守著，見了外人就盯。`, fx: [{ k: 'guard', f: 'beihai', m: ev.m, days: 3 }] }
    : { line: `${feMapN(ev.m)}的鯨分完了。天星的收貨棧收了一批鯨脂。`, fx: SHOPS.hyn_star ? [{ k: 'stock', shop: 'hyn_star', id: 'hyn_fat', n: 4, days: 4 }] : [] }) });
// 冰部：冰舌裂開（祭壇要搬）
feDef('fe_bh_tongue', { f: ['beihai'], n: '冰舌裂開', w: 1, days: 2, what: '寒淵的冰舌裂了兩道縫，祭壇站不住了。冰部的人在把供器往岸上抬。', rumor: '寒淵的冰舌裂了，祭壇要搬',
  at: { hanyuan: [54, 23] },
  props: [[-3, 0, ...fhP('crack')], [3, 0, ...fhP('crack')]],
  crew: [['bhlift', -2, 2, { n: '抬供器的人', role: '冰舌裂開', job: 'hunter', temper: 'quiet', look: FHL.bh, lines: ['「別踩縫邊。」', '「北海神不能泡進黑水裡。」'] }],
    ['bhlift2', 2, 2, { n: '抬供器的人', role: '冰舌裂開', job: 'hunter', temper: 'timid', look: FHL.bh, lines: ['「冰在響。你聽見沒有？」', '「快一點，快一點。」'] }]],
  acts: (ev, e) => e.def.startsWith('fe_bhlift_') ? [
    { label: '幫著把供器抬上岸', extra: '2 小時・冰部聲望 +2', fn: (ev) => { feBusy(ev, 120, '抬供器', () => { fqRepAdd('beihai', 2, '幫著搬祭壇'); log('供器一件一件抬上了岸，祀者在新的地方插下三根骨樁。', 'good'); feEnd(ev, 'help'); }); return ''; } },
    { label: '拿鯨脂點燈守著冰縫', extra: countItem('hyn_fat') ? '鯨脂 ×1・冰部聲望 +1' : '身上沒有鯨脂', dis: !countItem('hyn_fat'), fn: (ev) => { if (!fhGive('hyn_fat', 1)) return '身上沒有鯨脂。'; fqRepAdd('beihai', 1, '點燈守冰縫'); ev.res = 'lamp'; return '「有燈，夜裡就看得見縫在哪。」'; } }] : [],
  end: (ev) => ({ line: ev.res ? `${feMapN(ev.m)}的祭壇往岸邊挪了二十步，冰縫邊插了三根骨樁。` : `${feMapN(ev.m)}的冰舌塌了一角，兩件供器掉進了淵裡。冰部這幾天守著冰舌。`, fx: [{ k: 'guard', f: 'beihai', m: ev.m, days: 3 }] }) });
// 鴉衛：大放鴉（接下來幾天閒聊更常聽到傳聞）
feDef('fe_cw_release', { f: ['crow'], n: '大放鴉', w: 2, days: 2, what: '鴉衛在鴉樁大放鴉，上百隻鴉要放往各地。接下來幾天，到處都聽得到消息。', rumor: '三危的鴉衛在大放鴉',
  at: { sanwei: [22, 49] },
  props: [[-2, -2, ...fhP('cage')], [0, -2, ...fhP('cage')], [2, -2, ...fhP('cage')]],
  start: (ev) => { fhFxAdd('rumor', '', ev.d1 - day() + 3); return []; },
  crew: [['cwrel', 0, 1, { n: '放鴉的鴉衛', role: '大放鴉', job: 'drifter', temper: 'quiet', look: FHL.cw, lines: ['「這一籠往北，那一籠往東海。」', '「鴉記得路，人記不住。」'] }]],
  acts: (ev) => [
    { label: '幫著把鴉籠抬上樁', extra: '1 小時・鴉衛聲望 +1', fn: (ev) => { feBusy(ev, 60, '抬鴉籠', () => { fqRepAdd('crow', 1, '幫著放鴉'); ev.res = 'help'; log('籠門一開，黑壓壓一片鴉撲上天。', 'good'); }); return ''; } },
    { label: '託一隻鴉替你打聽', extra: P.gold >= 10 ? '10 兩・聽一則傳聞・鴉衛聲望 +1' : '要 10 兩，銀兩不夠', dis: P.gold < 10, fn: (ev) => { if (P.gold < 10) return '銀兩不夠。'; P.gold -= 10; fqRepAdd('crow', 1, '託鴉打聽'); const r = rumorNew(); ev.res = 'ask'; return r ? `「鴉剛回來。」他念給你聽：${r.text}` : '「這幾天各地都靜。」'; } }],
  end: (ev) => ({ line: `${feMapN(ev.m)}的鴉放完了。這幾天各地的消息特別多。`, fx: [{ k: 'guard', f: 'crow', m: ev.m, days: 2 }] }) });
// 放鴉後幾天：閒聊每天可聽兩則、機會三成（原本一天一則、一成）
{ const F0 = rumorChat; rumorChat = function () { if (!fhFx('rumor')) return F0.apply(this, arguments); if ((S.fh.chat || 0) >= 2 && S.fh.cday === day() || rnd() >= 0.3) return null; const r = rumorNew(); if (!r) return null; S.fh.chat = S.fh.cday === day() ? (S.fh.chat || 0) + 1 : 1; S.fh.cday = day(); gainProf('tan', 3); log(`閒聊中聽到一則${RUMOR_NAME[r.kind]}傳聞：${r.text}${rumorJudge(r)}`, 'good'); return r.text; }; }
// 鴉衛：霧漲（紅霧海漲上崖，要撤下面的石堆）
feDef('fe_cw_fog', { f: ['crow'], n: '霧漲', w: 1, days: 2, what: '紅霧海漲上了望霧崖，崖下鴉衛做記號的石堆快被霧吞了，要往上撤。', rumor: '三危望霧崖的紅霧漲上來了',
  at: { sanwei: [98, 58] },
  props: [[-1, 1, ...fhP('cairn')], [2, 1, ...fhP('cairn')], [4, -1, ...fhP('cairn')], [1, -2, ...fhP('altar')]],
  crew: [['cwfog', -2, -1, { n: '守崖的鴉衛', role: '霧漲', job: 'drifter', temper: 'alert', look: FHL.cw, lines: ['「石堆底下壓著三十年的記號。」', '「霧漲到腳背就撤，別逞強。」'] }]],
  acts: (ev) => [
    { label: '幫著把石堆往上搬', extra: '2 小時・鴉衛聲望 +2', fn: (ev) => { feBusy(ev, 120, '搬石堆', () => { fqRepAdd('crow', 2, '撤石堆'); log('石堆一塊一塊搬上了崖頂，底下壓著的骨牌一塊沒少。', 'good'); feEnd(ev, 'help'); }); return ''; } },
    { label: '舀一瓶漲上來的霧', extra: '霧晶 ×1・飲霧宗聲望 +1・鴉衛聲望 −1', fn: (ev) => { addItem('kl_mistgem', 1); fqRepAdd('yinwu', 1, '收了漲上來的霧'); fqRepAdd('crow', -1, '霧漲時舀霧'); ev.res = 'jar'; return '「……飲霧宗的人才幹這種事。」'; } }],
  end: (ev) => ({ line: ev.res === 'help' ? `${feMapN(ev.m)}的霧退了，石堆搬上了崖頂。` : `${feMapN(ev.m)}的霧退了，崖下少了三座石堆。鴉衛這幾天守著崖口。`, fx: [{ k: 'guard', f: 'crow', m: ev.m, days: 3 }] }) });
// 合獸門對破曉：逃獸（破曉要殺，門裡要活的）
feDef('fe_hs_escape', { f: ['heshou', 'dawn'], n: '逃獸', w: 2, days: 2, what: '合獸門的一頭合獸跑出了欄，躲在崑崙丘東邊。破曉的兵要殺，合獸門要活的，兩邊都不讓。', rumor: '合獸門跑了一頭合獸，破曉在追',
  at: { kunlun: [92, 61] },
  props: [[0, -1, O.FH_BEAST, 0], [-3, 0, ...fhP('broken')], [3, 0, ...fhP('pole')]],
  crew: [['hsdawn', -2, 2, { n: '破曉的什長', role: '逃獸', job: 'soldier', temper: 'hot', look: FHL.dawn, lines: ['「這種東西留著，明天就咬死人。」', '「讓開，槍不長眼。」'] }],
    ['hstamer', 2, 2, { n: '合獸門的馴獸師', role: '逃獸', job: 'hunter', temper: 'proud', look: FHL.hs, lines: ['「這頭是門主的，死了你們賠不起。」', '「網拉開，別嚇著牠。」'] }]],
  acts: (ev) => [
    { label: '幫破曉殺了牠', extra: '1 小時・破曉聲望 +3・合獸門聲望 −3', fn: (ev) => { feBusy(ev, 60, '圍獵', () => { fqRepAdd('dawn', 3, '逃獸時幫破曉'); fqRepAdd('heshou', -3, '殺了門裡的獸'); log('合獸倒下了。馴獸師看著你，一句話沒說。', 'good'); feEnd(ev, 'dawn'); }); return ''; } },
    { label: '幫合獸門活捉', extra: '2 小時・合獸門聲望 +3・破曉聲望 −3', fn: (ev) => { feBusy(ev, 120, '下網', () => { fqRepAdd('heshou', 3, '幫著捉回逃獸'); fqRepAdd('dawn', -3, '替合獸門捉獸'); log('網收緊了，合獸被拖回了窟裡。什長朝地上啐了一口。', 'good'); feEnd(ev, 'heshou'); }); return ''; } },
    { label: '把牠往山裡趕', extra: '1 小時・兩家聲望各 −1・善惡 +2', fn: (ev) => { feBusy(ev, 60, '趕獸', () => { fqRepAdd('dawn', -1, '放跑了逃獸'); fqRepAdd('heshou', -1, '放跑了逃獸'); addKarma(2); log('牠鑽進了山溝，再也沒回頭。兩邊的人都瞪著你。', 'good'); feEnd(ev, 'free'); }); return ''; } }],
  end: (ev) => (ev.res === 'heshou' ? { line: `${feMapN(ev.m)}的逃獸捉回去了。合獸門這幾天在欄邊加了人。`, fx: [{ k: 'guard', f: 'heshou', m: ev.m, days: 3 }] }
    : ev.res === 'free' ? { line: `${feMapN(ev.m)}的逃獸進了山。兩家都沒撈著。` }
    : { line: `${feMapN(ev.m)}的逃獸${ev.res ? '被破曉殺了' : '自己被合獸門拖回去了'}。破曉這幾天在營外加了哨。`, fx: [{ k: 'guard', f: 'dawn', m: ev.m, days: 3 }] }) });
// 合獸門：洞口收料（價比別處好；破曉看了不高興）
feDef('fe_hs_buy', { f: ['heshou'], n: '洞口收料', w: 1, days: 2, what: '合獸門的收料人在百獸窟外擺了攤，皮、肉、羽都收，價比別處好。', rumor: '百獸窟外在收獸料',
  at: { kunlun: [82, 66] },
  props: [[-1, 1, ...feP('crate')], [2, -1, ...fhP('pole')]],
  crew: [['hsbuy', 0, 1, { n: '合獸門的收料人', role: '洞口收料', job: 'trader', temper: 'stingy', look: FHL.hs, lines: ['「皮要整張的。」', '「破曉的人看什麼看？不賣就走。」'] }]],
  acts: (ev) => [
    { label: '去破曉報信', extra: '破曉聲望 +2・合獸門聲望 −3', fn: (ev) => { fqRepAdd('dawn', 2, '報了合獸門收料'); fqRepAdd('heshou', -3, '去破曉報信'); feEnd(ev, 'report'); return '「……你記著。」'; } },
    { label: '賣他三張獸皮', extra: countItem('hide') >= 3 ? '36 兩・合獸門聲望 +1' : '身上的獸皮不到三張', dis: countItem('hide') < 3, fn: (ev) => { if (!fhGive('hide', 3)) return '獸皮不夠。'; P.gold += 36; fqRepAdd('heshou', 1, '賣獸料'); ev.res = 'sell'; return '「好皮。下回還有，還找我。」'; } }],
  end: (ev) => (ev.res === 'report' ? { line: `${feMapN(ev.m)}的收料攤被破曉掀了。破曉這幾天在洞口加了哨。`, fx: [{ k: 'guard', f: 'dawn', m: ev.m, days: 3 }] }
    : { line: `${feMapN(ev.m)}的收料人收了一車料，回窟裡去了。` }) });
// 飲霧宗：霧宮開壇
feDef('fe_yw_altar', { f: ['yinwu'], n: '霧宮開壇', w: 1, days: 2, what: '飲霧宗在霧客營外開壇講霧，霧燈點了一圈，誰都可以坐下來聽。', rumor: '霧宮在霧客營外開壇',
  at: { kunlun: [20, 58] },
  props: [[-2, -1, O.FH_YW_LAMP, 0], [2, -1, O.FH_YW_LAMP, 0], [0, -2, ...fhP('altar')]],
  crew: [['ywpre', 0, 1, { n: '開壇的紗衛', role: '霧宮開壇', job: 'priest', temper: 'quiet', look: FHL.yw, lines: ['「霧不是毒。霧是還沒說出口的話。」', '「坐下。閉眼。聽。」'] }]],
  acts: (ev) => [
    { label: '坐下聽一回', extra: '1 小時・飲霧宗聲望 +1・侵蝕 +1', fn: (ev) => { feBusy(ev, 60, '聽霧', () => { fqRepAdd('yinwu', 1, '聽了一回霧'); corruptAdd(1, '聽霧'); ev.res = 'listen'; log('你聽完了，嘴裡有一股鐵鏽味。', 'good'); }); return ''; } },
    { label: '往壇上撒一把鹽', extra: '破曉聲望 +2・飲霧宗聲望 −4', cls: 'danger', fn: (ev) => { fqRepAdd('dawn', 2, '攪了霧宮的壇'); fqRepAdd('yinwu', -4, '攪了壇'); feEnd(ev, 'break'); return '「……」紗衛看著鹽落進霧裡，什麼也沒說。'; } }],
  end: (ev) => ({ line: ev.res === 'break' ? `${feMapN(ev.m)}的壇被攪了，紗衛這幾天守在營口。` : `${feMapN(ev.m)}的壇收了。霧燈一盞一盞滅了。`, fx: ev.res === 'break' ? [{ k: 'guard', f: 'yinwu', m: ev.m, days: 3 }] : [] }) });
// 飲霧宗：霧客失蹤
feDef('fe_yw_lost', { f: ['yinwu'], n: '霧客失蹤', w: 1, days: 2, what: '霧客營少了一個人，有人看見他往霧原深處走了。營裡的霧客站在燈下等，不肯進去找。', rumor: '霧客營有人走進霧裡沒回來',
  at: { kunlun: [32, 58] },
  props: [[1, -1, O.FH_YW_LAMP, 0]],
  crew: [['ywseek', 0, 1, { n: '等人的霧客', role: '霧客失蹤', job: 'drifter', temper: 'timid', look: FHL.yw, lines: ['「他說聽見有人叫他。」', '「霧裡叫人的……不是人。」'] }]],
  acts: (ev) => [
    { label: '進霧裡找他', extra: '2 小時・飲霧宗聲望 +2・侵蝕 +1', fn: (ev) => { feBusy(ev, 120, '找人', () => { fqRepAdd('yinwu', 2, '找回走丟的霧客'); corruptAdd(1, '進霧裡找人'); log('你在一塊石頭邊找到他，他坐著，眼睛睜著。你把他背了回來。', 'good'); feEnd(ev, 'help'); }); return ''; } },
    { label: '給他一盞燈籠', extra: countItem('lantern') ? '燈籠 ×1・飲霧宗聲望 +1' : '身上沒有燈籠', dis: !countItem('lantern'), fn: (ev) => { if (!fhGive('lantern', 1)) return '身上沒有燈籠。'; fqRepAdd('yinwu', 1, '給霧客一盞燈'); ev.res = 'lamp'; return '「……有燈，他就看得見。」'; } }],
  end: (ev) => ({ line: ev.res === 'help' ? `${feMapN(ev.m)}走丟的霧客找回來了，蹲在燈下一句話也不說。` : `${feMapN(ev.m)}走丟的霧客沒回來。霧客營多點了一盞燈。`, fx: [{ k: 'guard', f: 'yinwu', m: ev.m, days: 2 }] }) });
// 牆外的獸：冰牆裂口沒補上的那幾天，到中關前場就有兩頭狼
// shortcut: 只在進鎮北城那一下放狼（人一直待在城裡不會再補），要「夜裡才摸進來」再改成 mapTick 看時辰放
{ const G0 = gotoMap; gotoMap = function (id) { const r = G0.apply(this, arguments); if (fhFx('beast', id) && !S.ents.some(e => e.fhWall && !e.dead)) for (const [x, y] of [[38, 8], [43, 9]]) { const p = freeNear(x, y); if (p) spawnFoe('dh_wolf', p[0], p[1]).fhWall = 1; } return r; }; }

/* ---------- 地標與當地的點綴（各圖每次蓋好就擺上） ---------- */
// 每處：[圖, 物件, x, y, 寬幾格, 樣子]；光：[圖, x, y, 半徑, 'r,g,b', 只在夜裡亮的條件]
const FH_SITES = [
  ['zhenbei', O.FH_XW_STATUE, 45, 22, 2], ['zhenbei', O.FH_XW_BEACON, 61, 2, 2],
  ['hanyuan', O.FH_BH_GATE, 76, 46, 5],
  ['sanwei', O.FH_CW_RACK, 20, 16, 3],
  ['kunlun', O.FH_HS_BONES, 78, 65, 3]
];
const FH_RING = [24, 61], FH_RING_AT = [[-2, -1, 0], [2, -1, 1], [-2, 1, 2], [2, 1, 0], [0, -2, 1]];   // 霧客營的霧燈與坐霧的人（南邊 [0, 2] 空著，坐霧時有人走過來坐）
const FH_LIGHT = { zhenbei: [[61, 2, 7, '255,160,80']], hanyuan: [[54, 17, 3.6, '150,240,220']] };
function fhBuild(m) {
  for (const [mm, o, x, y, w] of FH_SITES) if (mm === m) { OB[K(x, y)] = o; delete OVAR[K(x, y)]; for (let i = 1; i < w; i++) OB[K(x + i, y)] = O.WIDE; }
  if (m === 'hanyuan') OB[K(80, 46)] = O.WIDE;   // 鯨骨門的右腳（原本的鯨骨門柱）
  if (m === 'kunlun') { OB[K(FH_RING[0], FH_RING[1])] = O.FH_YW_LAMP; for (const [dx, dy, v] of FH_RING_AT) { const k = K(FH_RING[0] + dx, FH_RING[1] + dy); OB[k] = O.FH_YW_SIT; OVAR[k] = v; } LIGHTS.push({ x: FH_RING[0], y: FH_RING[1], r: ODEF[O.FH_YW_LAMP].l, o: O.FH_YW_LAMP, c: '255,90,110' }); }
  for (const [x, y, r, c] of FH_LIGHT[m] || []) LIGHTS.push({ x, y, r, c, fh: 1 });
  if (FDS_SITES.some(s => s.map === m)) fdsApply(m);   // 9C 的旗與燈照擺好的東西再挑一次格子
}
for (const m of ['zhenbei', 'hanyuan', 'sanwei', 'kunlun']) { const B0 = MAPS[m].build; MAPS[m].build = function () { const r = B0.apply(this, arguments); fhBuild(m); return r; }; }
// 烽火台：入夜（18:00–06:00）點著
{ const V0 = variantOf; variantOf = function (o, x, y, k) { if (o === O.FH_XW_BEACON) return hour() >= 18 || hour() < 6 ? 1 : 0; return V0.apply(this, arguments); }; }
// 9C 的套組：五家總壇門口
facDressAdd({ fac: 'xuanwu', map: 'zhenbei', door: [39, 21], b: 'zb_b_fu', skip: ['mark2'] });
facDressAdd({ fac: 'beihai', map: 'hanyuan', door: [66, 56], face: 'w', slots: { flag: [[2, -2], [2, 2]], mark: [[3, 2], [3, -2]], lamp: [[2, 3], [2, -3]] } });
facDressAdd({ fac: 'crow', map: 'sanwei', door: [28, 20], face: 'e', slots: { flag: [[2, -2], [2, 2]], lamp: [[2, -3], [3, -2]], mark2: [[4, -2]] } });
facDressAdd({ fac: 'heshou', map: 'kunlun', door: [67, 76], face: 'n', slots: { flag: [[2, -3], [2, 3], [3, -3]], mark: [[3, 3], [4, 3]], lamp: [[2, 4], [3, 4]], mark2: [[4, -3]] } });
facDressAdd({ fac: 'yinwu', map: 'kunlun', door: [WG3_OUT[0] - 1, WG3_OUT[1]], face: 'e', slots: { flag: [[2, 2], [4, 2], [3, -3]], mark: [[3, 2]], lamp: [[3, -2]], mark2: [[4, -2]] } });
// 地面：玄武將軍府前的龜甲紋石板、冰部營帳當中刻的鯨紋、鴉衛祖地滿地的黑羽與鴉糞、百獸窟獸欄外的血草與爪痕、霧燈底下一圈紅紋
function fhFloor(g) {
  const ok = (x, y) => inb(x, y) && ZN[K(x, y)] < 0 && !isWallObj(OB[K(x, y)]) && GR[K(x, y)] !== G.WATER && GR[K(x, y)] !== G.DEEP;
  const each = (x0, y0, x1, y1, fn) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (ok(x, y)) fn(x * 16, y * 16, x, y); };
  if (CUR_MAP === 'zhenbei') {   // 龜甲紋：每格一塊六角石板
    const tile = (px, py) => { R(g, '#4a565a', px, py, 16, 16); R(g, '#5c686c', px + 1, py + 1, 14, 14); g.fillStyle = '#2e383c';
      g.beginPath(); g.moveTo(px + 4, py + 1); g.lineTo(px + 12, py + 1); g.lineTo(px + 15, py + 8); g.lineTo(px + 12, py + 15); g.lineTo(px + 4, py + 15); g.lineTo(px + 1, py + 8); g.closePath(); g.lineWidth = 1; g.strokeStyle = '#2e383c'; g.stroke();
      R(g, '#6ab89a', px + 7, py + 7, 2, 2); R(g, 'rgba(255,255,255,.1)', px + 4, py + 2, 8, 1); };
    each(44, 22, 50, 23, tile); each(47, 14, 50, 21, tile);
  } else if (CUR_MAP === 'hanyuan') {   // 營帳當中：冰上刻的一圈浪紋與一條鯨
    const [cx, cy] = [78 * 16 + 8, 55 * 16 + 8]; g.save(); g.strokeStyle = 'rgba(42,74,90,.45)'; g.lineWidth = 2;
    for (const r of [34, 46]) { g.beginPath(); for (let a = 0; a <= 64; a++) { const t = a / 64 * Math.PI * 2, rr = r + Math.sin(t * 12) * 2; g.lineTo(cx + Math.cos(t) * rr, cy + Math.sin(t) * rr * .8); } g.stroke(); }
    g.fillStyle = 'rgba(42,74,90,.35)'; g.beginPath(); g.ellipse(cx, cy - 40, 14, 4, 0, 0, Math.PI * 2); g.fill(); g.fillRect(cx + 12, cy - 44, 6, 3); g.fillRect(cx + 12, cy - 39, 6, 3); g.restore();
  } else if (CUR_MAP === 'sanwei') {   // 祖地：黑羽、鴉糞
    each(13, 10, 27, 22, (px, py, x, y) => { const r = h2(x, y, 7461); if (r < .35) { R(g, '#1a1622', px + (r * 40 | 0) % 12, py + (r * 90 | 0) % 12, 3, 1); R(g, '#3a3248', px + (r * 40 | 0) % 12 + 3, py + (r * 90 | 0) % 12, 1, 1); } if (r > .7) R(g, 'rgba(232,228,218,.8)', px + (r * 70 | 0) % 14, py + (r * 30 | 0) % 14, 2, 1); });
  } else if (CUR_MAP === 'kunlun') {
    each(55, 61, 77, 75, (px, py, x, y) => { const r = h2(x, y, 7462); if (OB[K(x, y)] || ROAD[K(x, y)]) return; if (r < .3) { R(g, 'rgba(138,106,58,.7)', px + 2, py + 9, 9, 1); R(g, 'rgba(138,106,58,.6)', px + 5, py + 6, 1, 7); } if (r > .78) R(g, 'rgba(106,36,24,.6)', px + 4, py + 5, 5, 3); if (r > .5 && r < .56) for (let i = 0; i < 3; i++) R(g, 'rgba(40,24,20,.5)', px + 4 + i * 3, py + 3, 1, 8); });
    const [cx, cy] = [FH_RING[0] * 16 + 8, FH_RING[1] * 16 + 8]; g.save(); g.strokeStyle = 'rgba(232,106,122,.35)'; g.lineWidth = 2; for (const r of [22, 40]) { g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke(); } g.restore();
  }
}
{ const F0 = floorPass; floorPass = function (g) { const r = F0.apply(this, arguments); fhFloor(g); return r; }; }

/* ---------- 定時的事：到了時辰，這家的人走過去做；旁邊的人看得到動作、聽得到一兩句 ---------- */
// { id, m, at: [開始分, 結束分]（一天裡的分鐘）, crew: [[代號, 從 x, y, 到 x, y, DEF 欄位]], act 飄的字, col, lines }
const FH_RIT = [
  { id: 'xw_sweep', m: 'zhenbei', at: [300, 360], act: '沙——', col: '#e8f4fa', lines: ['「一夜的雪，又是半尺。」', '「掃乾淨了好開門。」', '「晨鼓響了，手腳快點。」'],
    crew: [['sw1', 55, 15, 54, 10, { n: '掃雪兵', r: '掃雪的玄武兵', hand: 'broom' }], ['sw2', 57, 15, 58, 10, { n: '掃雪兵', r: '掃雪的玄武兵', hand: 'broom' }]] },
  { id: 'xw_drum', m: 'zhenbei', at: [1240, 1280], act: '咚！', col: '#f2b04a', lines: ['「關城門——」', '「宵禁了！街上的回家！」', '「咚——咚——咚——」'],
    crew: [['dr1', 60, 38, 58, 36, { n: '擂鼓兵', r: '擂鼓的玄武兵', hand: 'club' }]] },
  { id: 'bh_aurora', m: 'hanyuan', at: [1320, 1410], act: '～', col: '#a8f0d8', lines: ['「北海在上——」', '「光下來了，海聽見了。」', '「別看水。看光。」'],
    crew: [['au1', 58, 30, 51, 22, { n: '祭光人', r: '祭光的冰部人' }], ['au2', 59, 30, 57, 22, { n: '祭光人', r: '祭光的冰部人' }], ['au3', 60, 30, 54, 26, { n: '祭光人', r: '祭光的冰部人', hand: 'staff' }]] },
  { id: 'cw_dusk', m: 'sanwei', at: [1080, 1140], act: '嘎——', col: '#c8b0f8', lines: ['「回——來——」', '「十九隻……二十隻。齊了。」', '「東邊那群晚了，霧大。」'],
    crew: [['du1', 14, 13, 19, 18, { n: '收鴉的鴉衛', hand: 'staff' }]] },
  { id: 'hs_feed', m: 'kunlun', at: [420, 480], act: '吼——！', col: '#ff9a6a', lines: ['「開飯了！別搶！」', '「撲什麼撲，欄是鐵的。」', '「這塊給三欄那頭，牠今天乖。」'],
    crew: [['fd1', 67, 74, 68, 65, { n: '餵獸師', r: '餵獸的馴獸師', hand: 'club' }], ['fd2', 66, 74, 64, 68, { n: '提桶門人', r: '提肉桶的門人', hand: 'basket' }]] },
  { id: 'hs_feed2', m: 'kunlun', at: [1020, 1080], act: '吼——！', col: '#ff9a6a', lines: ['「晚飯了！」', '「千鈞那份先留著。」'],
    crew: [['fd3', 67, 74, 68, 65, { n: '餵獸師', r: '餵獸的馴獸師', hand: 'club' }]] },
  { id: 'yw_sit', m: 'kunlun', at: [890, 930], still: [900, 915], act: '……', col: '#ff8090', lines: ['（他閉上眼，不出聲了。）', '「坐霧。」', '（霧燈的光一下亮了起來。）'],
    crew: [['si1', 14, 63, 24, 63, { n: '坐霧門人', r: '來坐霧的門人' }]] }
];
const FH_RIT_IDS = new Set();
for (const R0 of FH_RIT) for (const [ci, [c, x0, y0, x1, y1, d]] of R0.crew.entries()) {
  const id = `fh_r_${c}`, F = { zhenbei: FHL.xw, hanyuan: FHL.bh, sanwei: FHL.cw, kunlun: R0.id === 'yw_sit' ? FHL.yw : FHL.hs }[R0.m];
  FH_RIT_IDS.add(id); DEF[id] = { id, n: d.n, role: d.r || d.n, job: 'soldier', temper: 'quiet', lvl: 5, per: 3, brave: 1, map: R0.m, look: Object.assign({}, F, d.hand ? { hand: d.hand } : null), pos: [x0, y0], sched: [[0, x1, y1, 0]], lines: R0.lines.filter((_, i) => i % R0.crew.length === ci), fhRit: R0.id };
}
const fhMin = () => S.t % 1440;
const fhRitOn = (R0) => !window.FH_RIT_OFF && R0.m === CUR_MAP && fhMin() >= R0.at[0] && fhMin() < R0.at[1];
function fhRitSync() {
  const want = new Set(); for (const R0 of FH_RIT) if (fhRitOn(R0)) for (const c of R0.crew) want.add(`fh_r_${c[0]}`);
  for (const e of S.ents.slice()) if (FH_RIT_IDS.has(e.def) && !want.has(e.def) && !(HEAD && HEAD.e === e)) S.ents.splice(S.ents.indexOf(e), 1);
  for (const id of want) if (!S.ents.some(e => e.def === id)) { const n = mkNpc(DEF[id]); n.id = id; S.ents.push(n); placeNear(n, DEF[id].pos[0], DEF[id].pos[1]); }
}
{ const fs0 = festSync; festSync = function () { fs0(); if (!S || !P || !OB) return; fhRitSync(); }; }
// 坐霧：那一刻鐘裡霧宮的人、霧客營的人都不動
const fhStill = () => FH_RIT.some(R0 => R0.still && fhMin() >= R0.still[0] && fhMin() < R0.still[1]) && (mapId() === 'wugong' || mapId() === 'kunlun');
{ const NT0 = npcTurn; npcTurn = function (e) { if (e.k === 'npc' && !e.follow && e.st === 'n' && fhStill() && (mapId() === 'wugong' || /^(wg3_|fh_r_si)/.test(e.def)) && !(e.def === 'fh_r_si1' && (e.x !== 24 || e.y !== 63))) return; return NT0(e); }; }
// 動作：每 10 分鐘，人在 12 格內就飄一個字、說一句
function fhRitTick() {
  for (const R0 of FH_RIT) {
    if (!fhRitOn(R0)) continue;
    const es = S.ents.filter(e => DEF[e.def] && DEF[e.def].fhRit === R0.id && !e.dead); if (!es.some(e => mdist(e, P) <= 12)) continue;
    for (const e of es) { const d = DEF[e.def], there = e.x === d.sched[0][1] && e.y === d.sched[0][2]; if (there) UI.float(e.x, e.y, R0.act, R0.col); }
    if (R0.id.startsWith('hs_feed')) for (let k = 0; k < MW * MH; k++) if (OB[k] === O.BS3_PENBEAST && mdist({ x: k % MW, y: (k / MW) | 0 }, P) <= 12 && rnd() < .5) UI.float(k % MW, (k / MW) | 0, '撲欄！', '#ff9a6a');
    const sp = es[(S.t / 10 | 0) % es.length]; if (sp && (S.t / 10 | 0) % 2 === 0) say(sp, pick(R0.lines));
  }
}
{ const M0 = mapTick; mapTick = function (o) { M0(o); if (S && S.t % 10 === 0) fhRitTick(); }; }

/* ---------- 畫面上的：三危黃昏歸巢的鴉群、霧客營霧燈的光穿過霧、寒淵祭光時神像的光暈 ---------- */
function fhDraw(now, x0, y0, x1, y1, na, post) {
  if (!post) return;
  const m = fhMin();
  if (CUR_MAP === 'sanwei' && m >= 1075 && m < 1145) {   // 鴉群：從東南的霧上飛回西北的鴉舍
    const t = (m - 1075) / 70, tx = 9 * 16 - camx, ty = 6 * 16 - camy;
    for (let i = 0; i < 26; i++) {
      const u = ((t * 2.2 + i * 0.037) % 1), sx = VW + 40 - (VW + 40 - tx) * u + Math.sin(i * 7.1) * 60 * (1 - u), sy = VH * .9 - (VH * .9 - ty) * u + Math.cos(i * 3.3) * 40 * (1 - u) - Math.sin(u * Math.PI) * 30;
      const w = ((now / 120 + i) | 0) % 2; R(vg, '#14101c', sx - 3, sy, 7, 2); R(vg, '#14101c', sx - (w ? 4 : 3), sy - (w ? 2 : -1), 2, 2); R(vg, '#14101c', sx + (w ? 3 : 2), sy - (w ? 2 : -1), 2, 2);
    }
  }
  // shortcut: 只看 x ≤ 44（霧客營那一帶），霧原再往東擺東西要放寬這個範圍
  if (CUR_MAP === 'kunlun') {   // 霧原上事件的擺設（開壇、霧客失蹤）也畫在霧上面，不然一格外就看不見
    vg.globalAlpha = .75; const fr = ((now / 500) | 0) % 2;
    for (let y = Math.max(0, y0); y <= Math.min(MH - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(44, x1); x++) { const k = K(x, y), o = OB[k]; if (o !== O.FH_PROP && !(o === O.FH_YW_LAMP && k !== K(FH_RING[0], FH_RING[1]))) continue; const sp = OBJSPR[o], v = sp.v[OVAR[k] | 0] || sp.v[0]; vg.drawImage(v[fr] || v[0], x * 16 + sp.ox - camx, y * 16 + sp.oy - camy); }
    vg.globalAlpha = 1;
  }
  if (CUR_MAP === 'kunlun') {   // 霧燈：霧再濃也看得見那一圈（燈與坐霧的人畫在霧上面）
    const [lx, ly] = FH_RING; if (lx < x0 - 6 || lx > x1 + 6 || ly < y0 - 6 || ly > y1 + 6) return;
    const sit = FH_RIT.some(R0 => R0.still && m >= R0.still[0] && m < R0.still[1]), cx = lx * 16 + 8 - camx, cy = ly * 16 - camy, r = (sit ? 70 : 46) * (1 + Math.sin(now / 400) * .06);
    const gr = vg.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, `rgba(255,120,140,${sit ? .5 : .32})`); gr.addColorStop(1, 'rgba(255,120,140,0)'); vg.fillStyle = gr; vg.fillRect(cx - r, cy - r, r * 2, r * 2);
    vg.globalAlpha = .8; const fr = ((now / 500) | 0) % 2;
    for (const [dx, dy, v] of FH_RING_AT) { const sp = OBJSPR[O.FH_YW_SIT]; vg.drawImage(sp.v[v][0], (lx + dx) * 16 + sp.ox - camx, (ly + dy) * 16 + sp.oy - camy); }
    const lp = OBJSPR[O.FH_YW_LAMP]; vg.drawImage(lp.v[0][fr], lx * 16 + lp.ox - camx, ly * 16 + lp.oy - camy); vg.globalAlpha = 1;
  }
  if (CUR_MAP === 'hanyuan' && na > .2) {   // 北海神像：夜裡在極光下泛光，祭光時更亮
    const on = m >= 1320 && m < 1410, cx = 54 * 16 + 8 - camx, cy = 17 * 16 - 14 - camy, r = (on ? 60 : 36) * (1 + Math.sin(now / 700) * .08);
    const gr = vg.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, `rgba(160,250,220,${on ? .42 : .22})`); gr.addColorStop(1, 'rgba(160,250,220,0)'); vg.globalCompositeOperation = 'lighter'; vg.fillStyle = gr; vg.fillRect(cx - r, cy - r, r * 2, r * 2); vg.globalCompositeOperation = 'source-over';
  }
}
for (const m of ['sanwei', 'kunlun', 'hanyuan']) { const F0 = MAPS[m].fx; MAPS[m].fx = function () { if (F0) F0.apply(this, arguments); fhDraw(...arguments); }; }
