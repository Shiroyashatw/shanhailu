'use strict';
/* 第 39 批 9M 東山與海內海外的勢：青龍軍（鎮東城）、萬神教（扶桑坡萬神堂）、千機閣（奇肱國）、換骨樓（三身國）、黑水盟總壇（黑水渡）。
 * 每家三件事：
 *   樣子：9C 的共用件套到總壇門口（facDressAdd）；一件大件地標（青龍營門的水紋柱、神木下的布條燈繩、千機大風車與銅地齒輪、巨像腳下的冷燈與夜裡發光的眼縫、總壇前的黑篷船陣與水紋燈）；
 *         一種地面或牆的點綴（青龍營南牆刻經、營門前水紋石板；神木下落了一地的布條；銅地齒輪；三身城門前白粉寫的門號；總壇棧橋上描的水紋）；
 *         一段定時的事（FDM_RITE：青龍營 06:00 晨鐘誦經、下雨有人巡渠；萬神堂 05:00 晨禮補上人的動作；奇肱國正午機關報時；三身國整點全城停一息；黑水渡子時點賬、船燈一盞一盞亮）。
 *   差事：用 9B 的底（fqTpl／fqBoard），每家的差事牌是地上一塊牌子，擺在總壇門口。千機閣借天工盟的聲望登成 qianji；黑水盟總壇登成 hst（聲望就是黑水聲望），只有總壇門口的牌子發。
 *   事件：用 9B 的底（feDef），每家兩件；兩家對上的三件：青龍軍查萬神教的神龕、千機閣的圖紙失竊（查得出是千機閣自己的學徒賣給換骨樓）、朱雀稅關來查黑水。
 * 痕跡 flood（渠堤沒補，鎮東南坊半條街淹水三天）是這裡加的一種：存在 S.face.fx，到期 face.js 自己收。
 * 存檔 S.fdm = { r: { 圖: 哪天看過那裡的定時的事 } }；舊檔沒有就補。
 * 內容紅線：不碰販人、擄人；黑水只碰貨、賬、消息。 */

/* ---------- 勢力、物品 ---------- */
fqFac('qianji', { n: '千機閣', ic: FAC.tiangong ? FAC.tiangong.ic : 'ui_rep', rep: () => repOf('tiangong'), add: (n, why) => facRep('tiangong', n, why) });
fqFac('hst', { n: '黑水盟總壇', ic: 'hs_seal', rep: () => hsRep(), add: (n, why) => hsRepAdd(n, why) });
Object.assign(ITEMS, {
  fdm_plan: { n: '封好的圖紙', t: 'quest', v: 0, w: 0, ic: (ITEMS.qg_plan || {}).ic || 'hs_letter', desc: '千機閣封了蠟的一卷圖紙。送到碼頭的驗貨木人旁邊，交給等著的匠人。' },
  fdm_bathpack: { n: '藥浴料', t: 'quest', v: 0, w: 1, ic: (ITEMS.ss3_bath || {}).ic || 'hs_bundle', desc: '換骨工坊配好的藥浴料，一包一池。送到浴場。' }
});
const fdmS = () => { const X = S.fdm || (S.fdm = {}); if (!X.r) X.r = {}; return X; };
const fdmDone = (id, line) => { const q = fqAll().find(q => q.fq === id && !q.ok); if (q) fqDone(q, line); };

/* ---------- 差事牌：總壇門口一塊 ---------- */
fqBoard('fq_ql_gate', { f: 'qinglong', m: 'zhendong', x: 75, y: 33, n: '青龍營門外的差事牌' });
fqBoard('fq_ws_hall', { f: 'wanshen', m: 'fusang', x: 77, y: 40, n: '萬神殿門口的差事牌' });
fqBoard('fq_qj_hall', { f: 'qianji', m: 'qigong', x: 74, y: 36, n: '千機總閣門口的差事牌' });
fqBoard('fq_hg_door', { f: 'huangu', m: 'sanshen', x: 58, y: 34, n: '換骨工坊門口的差事牌' });
fqBoard('fq_hst_pier', { f: 'hst', m: 'heishui', x: 82, y: 21, n: '黑水盟總壇門口的差事牌' });

/* ---------- 青龍軍：文與雨 ---------- */
fqTpl('q_copy', { f: 'qinglong', n: '抄一卷經', kind: 'at', mk: 'tea', w: 3, pay: 12, rep: 2, days: 2, act: '抄經', hrs: 2, prof: 'shuo', gift: ['zd_tuo', 1],
  say: '「經閣有一卷舊經蟲蛀了，照著抄一份新的。字要端正，一筆不能少。」', note: '到經閣外的書桌抄兩小時。交差另給一張經文拓本。',
  gen: (c) => Object.assign(fqAt(c, [['zhendong', 45, 25, '經閣外的書桌']], 'tea'), { title: '抄一卷經' }), doneLine: '一卷經抄完了，墨還沒乾。回青龍營交差。' });
fqTpl('q_canal', { f: 'qinglong', n: '搬石修渠', kind: 'at', mk: 'sacks', w: 3, pay: 14, rep: 2, days: 2, act: '搬石', hrs: 2, fat: 3,
  say: '「南坊那段渠岸塌了幾塊石頭，雨一來就漏。去把石頭搬回去砌好。」', note: '到渠邊的記號那裡搬兩小時，很累。',
  gen: (c) => Object.assign(fqAt(c, [['zhendong', 60, 48, '南坊渠岸'], ['zhendong', 61, 40, '營前渠岸']], 'sacks'), { title: '搬石修渠' }), doneLine: '石頭砌回去了，縫用灰漿抹平。回青龍營交差。' });
fqTpl('ql_escort', { f: 'qinglong', n: '護送學官', kind: 'at', mk: 'post', w: 2, min: 3, pay: 18, rep: 3, days: 3, act: '護送', hrs: 1.5,
  say: '「學官要去東山驛搭車回府城，路上不太平。你陪他走到茶棚，看他上了車再回來。」', note: '到西門外東山驛茶棚的記號那裡（陪學官走一段，一個半小時）。',
  gen: (c) => Object.assign(fqAt(c, [['zhendong', 10, 34, '東山驛茶棚']], 'post'), { title: '護送學官到茶棚' }), doneLine: '學官上了車，朝你拱了拱手。回青龍營交差。' });
fqTpl('q_book', { f: 'qinglong', n: '查禁書', kind: 'at', mk: 'stall', w: 2, pay: 16, rep: 2, days: 2, act: '查書攤', hrs: 1, prof: 'tan', foe: { star: 1 },
  say: '「城裡有人在賣拜裂教的小冊子，夾在天星的貨裡進來。去書攤翻一翻，有就收了。」', note: '到記號那裡查一小時。貨是天星運進來的，天星會不高興。',
  gen: (c) => Object.assign(fqAt(c, [['zhendong', 52, 36, '天星商號外的書攤']], 'stall'), { title: '查禁書' }), doneLine: '翻出三本拜裂教的小冊子，收了。回青龍營交差。' });
fqTpl('q_ferry', { f: 'qinglong', n: '橋淹時擺渡', kind: 'at', mk: 'post', w: 2, pay: 14, rep: 2, days: 2, act: '撐渡', hrs: 2, prof: 'ying',
  say: '「矮石板橋一下雨就淹，過渠的人得靠一條小船。替船家撐兩個小時，他的手凍壞了。」', note: '到營前渠邊的記號那裡撐兩小時。下雨天橋淹了，人特別多。',
  gen: (c) => Object.assign(fqAt(c, [['zhendong', 61, 27, '營前的渡口']], 'post'), { title: '替船家撐渡' }), doneLine: '來回撐了十幾趟，送過去的人都道了謝。回青龍營交差。' });

/* ---------- 萬神教：救苦（現成的施粥、背人、立神格改掛到牌上：照現成的做完也算） ---------- */
fqTpl('w_dole', { f: 'wanshen', n: '施粥', kind: 'at', mk: 'stall', w: 3, pay: 8, rep: 2, days: 2, act: '幫著施粥', hrs: 2, gift: ['fsg_zhou', 1],
  say: '「施粥棚缺一雙手。一鍋粥有限，老的弱的先給。」', note: '到施粥棚的記號那裡幫兩小時；找粥婆自己分完一鍋也算。',
  gen: (c) => Object.assign(fqAt(c, [['fusang', 50, 45, '施粥棚']], 'stall'), { title: '幫著施粥' }), doneLine: '一鍋粥分完了。回萬神殿交差。' });
fqTpl('w_carry', { f: 'wanshen', n: '背人', kind: 'at', mk: 'hurt', w: 2, pay: 12, rep: 2, days: 2, act: '背他上坡', hrs: 1, fat: 3,
  say: '「坡下溝裡躺著一個走不動的，救苦隊的人手不夠。背他上來。」', note: '到坡下的記號那裡把人背上來；跟韓直出一趟救苦也算。',
  gen: (c) => Object.assign(fqAt(c, [['fusang', 22, 70, '坡下的溝'], ['fusang', 12, 52, '坡下的亂石堆']], 'hurt'), { title: '背一個人上坡' }), doneLine: '人背上來了，交給了醫棚。回萬神殿交差。' });
fqTpl('w_god', { f: 'wanshen', n: '立神格', kind: 'at', mk: 'stake', w: 1, min: 3, pay: 10, rep: 3, days: 3, act: '擦牌位、上香', hrs: 1,
  say: '「萬神殿的架上又添了幾位沒名字的神。替他們擦擦牌位、上一炷香，名字慢慢會有人來說。」', note: '到萬神殿的記號那裡做一小時；自己替一位家鄉小神立了神格也算。',
  gen: (c) => Object.assign(fqAt(c, [['fusang', 73, 30, '萬神殿的無名神位']], 'stake'), { title: '替無名神上香' }), doneLine: '牌位擦乾淨了，香也點上了。回萬神殿交差。' });
fqTpl('w_med', { f: 'wanshen', n: '送藥到難民棚', kind: 'at', mk: 'sacks', w: 2, pay: 10, rep: 2, days: 2, act: '分藥', hrs: 1, prof: 'yao',
  say: '「醫棚熬好了一鍋退熱的藥，送到難民棚，一家一碗，看著他們喝下去。」', note: '到難民棚的記號那裡分一小時。',
  gen: (c) => Object.assign(fqAt(c, [['fusang', 31, 50, '難民棚']], 'sacks'), { title: '送藥到難民棚' }), doneLine: '藥分完了，孩子們皺著臉喝了下去。回萬神殿交差。' });
fqTpl('w_fight', { f: 'wanshen', n: '勸一場架', kind: 'at', mk: 'tea', w: 2, pay: 8, rep: 2, days: 1, act: '勸架',
  say: '「難民棚為了一塊鋪位吵起來了，兩家都有孩子。去勸一勸，別動手。」', note: '好好勸要兩小時；把人拉開快，但兩家都不服氣。',
  pickText: '兩個漢子揪著領子，一個說鋪位是他先占的，一個說他家孩子病著。',
  pick: [['好好勸・2 小時・說話熟練', (q) => actRing(120, '勸架', () => { if (!passTime(120, {})) return; gainProf('shuo', 4); fqDone(q, '兩家各讓半張草蓆，孩子睡中間。回萬神殿交差。'); })],
    ['把人拉開・馬上', (q) => fqDone(q, '你把兩人拉開，各推回各的棚子。架是不打了，臉還臭著。回萬神殿交差。')]],
  gen: (c) => Object.assign(fqAt(c, [['fusang', 37, 55, '難民棚邊']], 'tea'), { title: '勸一場架' }) });
fqTpl('w_cloth', { f: 'wanshen', n: '替舊神龕換布條', kind: 'at', mk: 'stake', w: 2, pay: 10, rep: 2, days: 2, act: '換布條', hrs: 1,
  say: '「西口坡道那座舊神龕的布條褪成白的了。帶新的去換上，舊的收回來燒。」', note: '到坡道邊的記號那裡換一小時。',
  gen: (c) => Object.assign(fqAt(c, [['fusang', 10, 37, '西口坡道的舊神龕']], 'stake'), { title: '替舊神龕換布條' }), doneLine: '新布條繫上了，風一吹，五個顏色一起動。回萬神殿交差。' });
if (typeof fsgDoleEnd === 'function') { const F0 = fsgDoleEnd; fsgDoleEnd = function () { const r = F0.apply(this, arguments); const D = fsgSt().dole; if (D && D.done) fdmDone('w_dole', '一鍋粥分完了，萬神教的差事算辦好了。回差事牌交差。'); return r; }; }
if (typeof fsgSet === 'function') { const F0 = fsgSet; fsgSet = function (id) { const r = F0.apply(this, arguments); if (fsgGod(id).st === 's') fdmDone('w_god', '立了一位神格，萬神教的差事算辦好了。回差事牌交差。'); return r; }; }
if (typeof fsgAct === 'function') { const F0 = fsgAct; fsgAct = function () { const r = F0.apply(this, arguments); const R0 = fsgSt().res; if (R0 && R0.st === 'done' && R0.d === day()) fdmDone('w_carry', '人交給韓直了，萬神教的差事算辦好了。回差事牌交差。'); return r; }; }

/* ---------- 千機閣：零件與機關 ---------- */
fqTpl('k_part', { f: 'qianji', n: '找一樣零件', kind: 'give', w: 3, rep: 2, days: 3, gift: ['qg_spring', 1],
  say: '「工房斷了料，缺這一樣。機關林裡的木人身上拆得到，零件鋪也有，湊齊了送來。」',
  gen: (c) => { const [item, need] = c.pick([['qg_gear', 3], ['qg_spring', 2]].filter(([i]) => ITEMS[i])); return { item, need, pay: 10 + need * 4, title: `找${ITEMS[item].n} ×${need}`, where: '湊齊了送回總閣門口的差事牌' }; } });
fqTpl('k_test', { f: 'qianji', n: '試一件機關', kind: 'at', mk: 'stall', w: 3, pay: 16, rep: 2, days: 2, act: '試機關',
  say: '「新做的機關擱在試機場，到底轉不轉得動，總得有人上手試。」', note: '照圖紙慢慢試要兩小時；會解齒輪盤面的，解開就算。',
  pickText: '一台還沒上漆的機關，齒輪一層疊一層。旁邊壓著一張圖紙。',
  pick: [['照圖紙一步步試・2 小時・百工熟練', (q) => actRing(120, '試機關', () => { if (!passTime(120, {})) return; gainProf('gong', 4); fqDone(q, '機關轉起來了，咔噠咔噠一圈不停。回總閣交差。'); })],
    ['看一眼就上手・馬上', (q) => { q.reward = Math.ceil(q.reward / 2); fqDone(q, '你一扳就轉了——可是轉反了。匠人嘆口氣，自己調回來。賞錢只給一半。'); }]],
  gen: (c) => Object.assign(fqAt(c, [['qigong', 56, 58, '試機場']], 'stall'), { title: '試一件機關' }) });
fqTpl('k_lamp', { f: 'qianji', n: '修三盞路燈', kind: 'at', mk: 'lamp', w: 2, pay: 14, rep: 2, days: 2, act: '上弦、換燈芯', hrs: 1.5, prof: 'gong',
  say: '「城西那條街的三盞發條燈都不亮了，發條鬆了。去一盞一盞擰緊。」', note: '到記號那裡修一個半小時（三盞挨在一起）。',
  gen: (c) => Object.assign(fqAt(c, [['qigong', 49, 40, '城西的發條燈']], 'lamp'), { title: '修三盞路燈' }), doneLine: '三盞燈都亮了，燈芯裡的小輪滴溜溜轉。回總閣交差。' });
fqTpl('k_plan', { f: 'qianji', n: '送圖紙', kind: 'carry', mk: 'sacks', w: 2, pay: 12, rep: 2, days: 2, foe: { huangu: 1 },
  say: '「這卷圖紙送到碼頭，交給等船的匠人。別讓三身國來的人看見，換骨樓最愛打聽。」', note: '圖紙送到碼頭的記號那裡就算辦好，再回總閣交差。換骨樓會知道你替千機閣送圖紙。',
  gen: (c) => Object.assign(fqAt(c, [['qigong', 89, 43, '奇肱碼頭']], 'sacks'), { item: 'fdm_plan', title: '送一卷圖紙到碼頭' }), doneLine: '圖紙交到匠人手上了。回總閣交差。' });
fqTpl('k_bot', { f: 'qianji', n: '抓跑掉的木人', kind: 'kill', w: 2, min: 5, pay: 24, rep: 3, days: 3,
  say: '「一個巡林木人的發條上過頭，跑進機關林不回來了。打趴它，拖回來也行，拆了也行。」', note: '機關林的巡林木人，打倒一個就算。',
  gen: (c) => ({ foes: ['qg_patrol'], title: '抓跑掉的巡林木人', go: c.pick([fqLairGo('qigong', 'qg_patrol'), { m: 'qigong', x: 30, y: 30, n: '機關林' }].filter(Boolean)), where: '奇肱國・機關林' }),
  doneLine: '木人趴下了，發條還在嗡嗡響。回總閣交差。' });

/* ---------- 換骨樓：藥材與義肢 ---------- */
fqTpl('hg_herb', { f: 'huangu', n: '找一樣藥材', kind: 'give', w: 3, rep: 2, days: 3,
  say: '「工坊的藥櫃空了一格。湊齊了送來，價錢比外面好三成。」',
  gen: (c) => { const [item, need] = c.pick([['ss3_shell', 1], ['hs2_clam', 3], ['herb_zx', 4]].filter(([i]) => ITEMS[i])); return { item, need, pay: Math.min(40, Math.max(12, Math.round((ITEMS[item].v || 4) * need * 1.3))), title: `找${ITEMS[item].n} ×${need}`, where: '湊齊了送回工坊門口的差事牌' }; } });
fqTpl('g_bath', { f: 'huangu', n: '送藥浴料', kind: 'carry', mk: 'sacks', w: 3, pay: 10, rep: 2, days: 2, need: 2, gift: ['ss3_bath', 1],
  say: '「兩包藥浴料，送到浴場給阿湯。路不遠，別淋濕了。」', note: '放到浴場門口的記號那裡就算辦好，再回工坊交差。',
  gen: (c) => Object.assign(fqAt(c, [['sanshen', 73, 29, '浴場門口']], 'sacks'), { item: 'fdm_bathpack', title: '送兩包藥浴料' }), doneLine: '藥浴料放下了，阿湯在裡頭喊了聲謝。回工坊交差。' });
fqTpl('g_limb', { f: 'huangu', n: '試一條義肢', kind: 'at', mk: 'stake', w: 2, pay: 14, rep: 2, days: 1, act: '停錶',
  say: '「新做的腿架要人試。綁上它，從這裡跑到外村口的木樁。一小時內跑到，多給八兩。」', note: '接下就開始算時間：一小時內跑到外村口的記號，多給 8 兩。',
  took: (q) => { q.t.t0 = S.t; },
  pickText: '你扶著木樁喘氣，腿架咔噠咔噠還在動。',
  pick: [['停錶', (q) => { const m = S.t - (q.t.t0 || S.t); if (m <= 60) q.t.bonus = 8; fqDone(q, m <= 60 ? `跑到了，花了 ${m} 分鐘，在一小時內。回工坊交差，多給 8 兩。` : `跑到了，花了 ${m} 分鐘，慢了。回工坊交差。`); }]],
  gen: (c) => Object.assign(fqAt(c, [['sanshen', 90, 36, '外村口的木樁']], 'stake'), { title: '試一條義肢（限時）' }) });
fqTpl('g_old', { f: 'huangu', n: '收回舊義肢', kind: 'at', mk: 'door', w: 2, pay: 12, rep: 2, days: 2, act: '收舊義肢', hrs: 1, foe: { wanshen: 1 },
  say: '「外村有人的舊義肢該換了，裡頭的骨膠會壞。去收回來，換給他一副新的。」', note: '到外村的記號那裡收一小時。萬神教看不慣換骨，會不高興。',
  gen: (c) => Object.assign(fqAt(c, [['sanshen', 96, 40, '外村的長屋']], 'door'), { title: '收回一副舊義肢' }), doneLine: '舊的收回來了，新的他試了三遍才肯讓你走。回工坊交差。' });

/* ---------- 黑水盟總壇：只有總壇門口的牌子發，碰貨、賬、消息 ---------- */
// 對賬：兩張單子，找出不對的那一行（三選一；選錯了賞錢少一半，賬房自己找出來）
const FDM_TALLY = [['鹽 四十包', '鹽 四十包'], ['魚乾 十二擔', '魚乾 十二擔'], ['船繩 八捆', '船繩 六捆'], ['黑珍珠 三顆', '黑珍珠 三顆']];
fqTpl('t_tally', { f: 'hst', n: '對一筆賬', kind: 'at', mk: 'tea', w: 2, min: 5, pay: 18, rep: 2, days: 2, act: '對賬', gift: ['hst_tea', 1],
  say: '「招搖那邊送來的賬，跟碼頭的出貨單對不上。你坐下來對一對，看是哪一行。」', note: '到總壇賬房的記號那裡，看兩張單子挑出不對的那一行。挑錯了賞錢少一半。',
  pickText: `碼頭出貨單：${FDM_TALLY.map(r => r[0]).join('、')}。\n招搖收貨賬：${FDM_TALLY.map(r => r[1]).join('、')}。`,
  pick: [0, 1, 2].map(i => [`第 ${i + 1} 行不對（${FDM_TALLY[i + 1][0].split(' ')[0]}）`, (q) => { const ok = i === 1; if (!ok) q.reward = Math.ceil(q.reward / 2); fqDone(q, ok ? '船繩少了兩捆，是碼頭上有人摸走的。回差事牌交差。' : '大賬房瞄了一眼，自己指出是船繩少了兩捆。賞錢只給一半。'); }]),
  gen: (c) => Object.assign(fqAt(c, [['hstan', 9, 15, '總壇賬房']], 'tea'), { title: '替總賬房對一筆賬' }) });
fqTpl('t_boat', { f: 'hst', n: '夜裡引一條船進港', kind: 'at', mk: 'lamp', w: 2, pay: 20, rep: 3, days: 2, act: '打燈引船', hrs: 2, prof: 'ying',
  say: '「今晚有條船不點燈進港。你站在棧橋頭，看見三短一長的燈就回三短一長。」', note: '入夜（20:00 以後）到記號那裡打兩小時的燈。',
  gen: (c) => Object.assign(fqAt(c, [['heishui', 90, 22, '總壇棧橋頭']], 'lamp'), { night: 1, title: '夜裡引一條船進港' }), doneLine: '船悄沒聲地靠了岸，卸下的東西你沒看。回差事牌交差。' });
fqTpl('t_watch', { f: 'hst', n: '盯稅關的人', kind: 'at', mk: 'tea', w: 2, pay: 16, rep: 2, days: 2, act: '盯著', hrs: 2, prof: 'tan', foe: { zhuque: 1 },
  say: '「朱雀稅關派了個人在西渡口問東問西。坐在那兒盯著，他問了誰、記了什麼，回來說。」', note: '到西渡口的記號那裡坐兩小時。朱雀軍會知道有人盯他。',
  gen: (c) => Object.assign(fqAt(c, [['heishui', 11, 40, '西渡口的茶攤']], 'tea'), { title: '盯稅關的人' }), doneLine: '他問了船價、問了鬼市幾時開，記在一本藍皮冊子上。回差事牌交差。' });

/* ---------- 事件 ---------- */
Object.assign(FE_GUARD, Object.assign({
  qinglong: { n: '青龍軍的哨兵', role: '青龍・加崗', look: { head: 'helmet', hair: '#222', skin: 2, body: 'armor', cloth: '#2e7a78', hand: 'spear' }, lines: ['「這幾天加了崗。」', '「經上說，水來土掩。」'] },
  wanshen: { n: '萬神教的執事', role: '萬神・照看', look: { head: 'bun', hair: '#4a3a2a', skin: 1, body: 'robe', cloth: '#e8dcb8', trim: '#8a4aa8' }, lines: ['「這幾天人多，慢慢走。」', '「喝碗熱的再走。」'] },
  qianji: { n: '千機閣的巡匠', role: '千機・看著', look: { head: 'band', hair: '#222', skin: 2, body: 'tunic', cloth: '#5a3a24', pants: '#3a2e24' }, lines: ['「別碰那個。」', '「這幾天閣裡盯得緊。」'] },
  huangu: { n: '換骨樓的白衣人', role: '換骨・看著', look: { head: 'short', hair: '#ddd', skin: 0, body: 'robe', cloth: '#e8ecec', trim: '#3a4a5a' }, lines: ['「……」', '「走你的路。」'] },
  zhuque: { n: '朱雀軍的稅丁', role: '朱雀・稅關', look: { head: 'helmet', hair: '#222', skin: 2, body: 'leather', cloth: '#b5382c', hand: 'spear' }, lines: ['「貨單拿出來。」', '「這幾天船都要查。」'] }
}, FE_GUARD));
const FDMK = {
  ql: { head: 'helmet', hair: '#222', skin: 2, body: 'armor', cloth: '#2e7a78', hand: 'spear' },
  qlo: { head: 'futou', hair: '#222', skin: 1, body: 'robe', cloth: '#1e5a4a', trim: '#a8e0c8' },
  stu: { head: 'short', hair: '#2a2420', skin: 1, body: 'robe', cloth: '#8a8a7a', trim: '#5a5a4a' },
  ws: { head: 'bun', hair: '#4a3a2a', skin: 1, body: 'robe', cloth: '#e8dcb8', trim: '#8a4aa8' },
  wsb: { head: 'band', hair: '#3a2a20', skin: 2, body: 'tunic', cloth: '#c8b890', pants: '#5a4a3a' },
  qj: { head: 'band', hair: '#222', skin: 2, body: 'tunic', cloth: '#5a3a24', pants: '#3a2e24' },
  hg: { head: 'short', hair: '#ddd', skin: 0, body: 'robe', cloth: '#e8ecec', trim: '#3a4a5a' },
  hs: { head: 'hood', hair: '#222', skin: 2, body: 'tunic', cloth: '#24343c', pants: '#2a2622' },
  acc: { head: 'hat', hair: '#222', skin: 1, body: 'robe', cloth: '#1c2a34', trim: '#5ec8d0' },
  zq: { head: 'helmet', hair: '#222', skin: 2, body: 'leather', cloth: '#b5382c', hand: 'spear' }
};
const fdmRep = (o, why) => { for (const f in o) fqRepAdd(f, o[f], why); };
const fdmRepTxt = (o) => Object.entries(o).map(([f, n]) => `${fqName(f)}聲望 ${n > 0 ? '+' : '−'}${Math.abs(n)}`).join('・');
// 兩家對上：幫 A、幫 B、說和（各 +1）。end 照誰贏留痕跡
const fdmSides = (a, b, why, peace) => (ev) => [
  { label: `幫${fqName(a)}`, extra: fdmRepTxt({ [a]: 3, [b]: -3 }), fn: (ev) => { fdmRep({ [a]: 3, [b]: -3 }, why); feEnd(ev, a); return '「好，你站這邊。」'; } },
  { label: `幫${fqName(b)}`, extra: fdmRepTxt({ [b]: 3, [a]: -3 }), fn: (ev) => { fdmRep({ [b]: 3, [a]: -3 }, why); feEnd(ev, b); return '「夠意思。」'; } },
  { label: peace[0], extra: peace[1](), dis: !!peace[2](), fn: (ev) => { peace[3](); fdmRep({ [a]: 1, [b]: 1 }, '說和'); feEnd(ev, 'peace'); return '「……就這樣吧，散了。」'; } }];
const fdmWin = (ev, a, b) => (ev.res === a || ev.res === b ? ev.res : ev.res === 'peace' ? null : (wr('fe:' + ev.key, ev.d0, 0) < 0.5 ? a : b));
const fdmShopOf = (who) => (DEF[who] && DEF[who].shop) || null;
// 青龍：大考
feDef('fe_ql_exam', { f: ['qinglong'], n: '大考', w: 2, days: 2, what: '青龍營加開一場大考，經閣的老典籍出題，前三名有賞。', rumor: '青龍營加開大考，前三名有賞',
  at: { zhendong: [72, 28] },
  props: [[-2, 0, O.FDM_DESK, FDM_DESK_V.exam], [2, 0, O.FDM_DESK, FDM_DESK_V.exam]],
  crew: [['qlexam', 0, 1, { n: '主考的典籍官', role: '大考', job: 'scholar', temper: 'proud', look: FDMK.qlo, lines: ['「坐下，題目只念一遍。」', '「字寫歪了也算錯。」', '「青龍軍不只要拿槍的手。」'] }],
    ['qlstu', -3, 2, { n: '應考的書生', role: '大考', job: 'scholar', temper: 'timid', look: FDMK.stu, lines: ['「十日那一段我背了三晚上。」', '「考過了就能進營。」'] }]],
  acts: (ev, e) => e.def.startsWith('fe_qlexam') && !ev.st.took ? [
    { label: '下場應考', extra: '2 小時・照名次給賞：第一名 20 兩、青龍軍聲望 +3', fn: (ev) => { feBusy(ev, 120, '應考', () => {
      const sc = (typeof zdS === 'function' && zdS().exam ? 2 : 0) + wr('fe:exam', ev.d0, 1) * 3, rk = sc >= 3.5 ? 1 : sc >= 2.5 ? 2 : sc >= 1.5 ? 3 : 4;
      ev.st.took = 1; ev.st.rk = rk; ev.res = 'exam'; P.gold += [20, 12, 6, 0][rk - 1]; fqRepAdd('qinglong', [3, 2, 1, 1][rk - 1], `大考第 ${rk} 名`);
      log(rk <= 3 ? `放榜前典籍官先告訴你：第 ${rk} 名，賞銀 ${[20, 12, 6][rk - 1]} 兩。` : '這回沒進前三。典籍官說：「字是好的，書讀少了。」', rk <= 3 ? 'good' : 'sys'); }); return ''; } },
    { label: '替考生磨墨', extra: '1 小時・青龍軍聲望 +1', fn: (ev) => { feBusy(ev, 60, '磨墨', () => { fqRepAdd('qinglong', 1, '大考時幫著磨墨'); ev.res = ev.res || 'help'; log('一池墨磨得又黑又亮，書生們寫得飛快。', 'good'); }); return ''; } }] : [],
  end: (ev) => ({ line: `鎮東城的大考放榜了，榜貼在營門口。${ev.st.rk ? (ev.st.rk <= 3 ? `你的名字在第 ${ev.st.rk} 個。` : '榜上沒有你。') : ''}青龍營這幾天在門口多站了一個兵看榜。`, fx: [{ k: 'guard', f: 'qinglong', m: ev.m, days: 3 }] }) });
// 青龍：渠堤潰口（沒補，南坊半條街淹三天）
const FDM_FLOOD_AT = { zhendong: [[58, 47], [59, 47], [58, 48], [59, 48], [58, 49], [59, 49], [58, 50], [59, 50], [58, 51], [59, 51]] };
feDef('fe_ql_dike', { f: ['qinglong'], n: '渠堤潰口', w: 2, days: 2, what: '南坊的渠堤潰了一個口，水往街上漫，巡渠的兵在找人扛沙包。', rumor: '鎮東城南坊的渠堤潰了口',
  at: { zhendong: [60, 50] },
  props: [[0, -1, O.FDM_SANDBAG, 0], [1, -2, O.FDM_SANDBAG, 0]],
  crew: [['qldike', -1, 1, { n: '巡渠的兵', role: '渠堤潰口', job: 'soldier', temper: 'frank', look: FDMK.ql, lines: ['「沙包！再來兩包！」', '「這口子不堵，明天半條街都是水。」'] }]],
  acts: (ev) => [
    { label: '扛沙包堵口', extra: '2 小時・很累・青龍軍聲望 +2', fn: (ev) => { feBusy(ev, 120, '扛沙包', () => { P.fat = Math.min(100, P.fat + 10); fqRepAdd('qinglong', 2, '扛沙包堵渠堤'); log('最後一包壓上去，水聲小了。巡渠的兵一屁股坐在泥裡。', 'good'); feEnd(ev, 'help'); }); return ''; } },
    { label: '出錢雇人', extra: P.gold >= 20 ? '20 兩・青龍軍聲望 +1' : '要 20 兩，銀兩不夠', dis: P.gold < 20, fn: (ev) => { P.gold -= 20; fqRepAdd('qinglong', 1, '出錢雇人補堤'); feEnd(ev, 'pay'); return '「有錢就有人，我這就去叫。」'; } }],
  end: (ev) => (ev.res ? { line: '鎮東城南坊的渠堤補好了，水沒漫上街。' }
    : { line: '鎮東城南坊的渠堤沒人補，水漫上了半條街，這三天只剩靠房子那半邊走得過。', fx: [{ k: 'flood', m: ev.m, days: 3 }] }) });
// 兩家對上：青龍軍來查萬神教的神龕
feDef('fe_qlws_shrine', { f: ['qinglong', 'wanshen'], n: '查神龕', w: 2, days: 2, what: '青龍軍來查貧民坊的萬神神龕，說有人在龕裡藏拜裂教的東西；萬神教的執事攔著不讓翻。', rumor: '青龍軍在查萬神教的神龕',
  at: { zhendong: [76, 53] },
  props: [[3, -2, ...feP('crate')]],
  crew: [['qlck', -2, 0, { n: '青龍軍的查驗官', role: '查神龕', job: 'soldier', temper: 'proud', look: FDMK.ql, lines: ['「軍令，城裡的龕都要查。」', '「藏了什麼，翻開就知道。」'] }],
    ['wsck', 2, 0, { n: '萬神教的執事', role: '查神龕', job: 'priest', temper: 'mild', look: FDMK.ws, lines: ['「龕裡只有神位和供米。」', '「翻可以，別把神位摔了。」'] }]],
  acts: fdmSides('qinglong', 'wanshen', '查神龕時選邊', ['說和：一起抄一份神龕名錄', () => '2 小時・兩家聲望各 +1', () => 0, () => passTime(120, {})]),
  end: (ev) => { const w = fdmWin(ev, 'qinglong', 'wanshen');
    return w === 'qinglong' ? { line: '鎮東城的神龕翻過了一遍，什麼也沒找到。青龍軍這幾天在貧民坊多站了一個兵。', fx: [{ k: 'guard', f: 'qinglong', m: ev.m, days: 3 }] }
      : w === 'wanshen' ? { line: '青龍軍沒翻成神龕。萬神教派了一個執事這幾天守在龕邊。', fx: [{ k: 'guard', f: 'wanshen', m: ev.m, days: 3 }] }
        : { line: '鎮東城的神龕抄了一份名錄交到營裡，兩邊都沒再說什麼。' }; } });
// 萬神：迎新神位（領頭的執事白天抬著繞坡一圈，可以跟著走）
feDef('fe_ws_parade', { f: ['wanshen'], n: '迎新神位', w: 2, days: 2, what: '萬神教迎來一位新神位，要抬著神轎繞坡一圈再立進萬神殿，跟轎的人越多越好。', rumor: '萬神堂在迎新神位，要繞坡一圈',
  at: { fusang: [66, 40] },
  props: [[0, 0, O.FDM_PALAN, 0]],
  crew: [['wslead', 2, 0, { n: '領頭的執事', role: '迎新神位', job: 'priest', temper: 'mild', look: FDMK.ws, lines: ['「跟著走，一步一步，不急。」', '「新來的這位，是海邊人供的潮神。」'] }],
    ['wsbear', -1, 1, { n: '抬轎的', role: '迎新神位', job: 'drifter', temper: 'frank', look: FDMK.wsb, lines: ['「不重，就是不能晃。」'] }],
    ['wsbear2', 1, 1, { n: '抬轎的', role: '迎新神位', job: 'drifter', temper: 'quiet', look: FDMK.wsb, lines: ['「……」', '「繞完這圈就能喝粥了。」'] }]],
  acts: (ev, e) => e.def.startsWith('fe_wslead') && !ev.st.did ? [
    { label: '跟著繞坡一圈', extra: '2 小時・精神好一點・萬神教聲望 +2', fn: (ev) => { feBusy(ev, 120, '跟轎', () => { ev.st.did = 1; ev.res = 'walk'; P.fat = Math.max(0, P.fat - 10); fqRepAdd('wanshen', 2, '跟著迎新神位'); log('你跟著神轎從殿前走到坡下，繞過難民棚，又爬回神木下。一路上有人往轎上繫布條。', 'good'); }); return ''; } },
    { label: '替他們抬一段', extra: '1 小時・累・萬神教聲望 +3', fn: (ev) => { feBusy(ev, 60, '抬轎', () => { ev.st.did = 1; ev.res = 'bear'; P.fat = Math.min(100, P.fat + 8); fqRepAdd('wanshen', 3, '替人抬神轎'); log('竹槓壓在肩上，你一步也不敢晃。', 'good'); }); return ''; } }] : [],
  end: (ev) => (ev.res ? { line: '新神位立進了萬神殿。跟轎的人多，坡上這幾天多了一個執事照看。', fx: [{ k: 'guard', f: 'wanshen', m: ev.m, days: 3 }] }
    : { line: '新神位抬進了萬神殿，跟轎的沒幾個人。' }) });
DEF.fe_wslead_fusang.sched = [[0, 68, 40, 0], [8, 56, 42, 1], [10, 80, 42, 1], [12, 88, 28, 1], [14, 68, 40, 0]];   // 白天抬著繞一圈
// 千機：新機關試車（成了城裡多一樣方便、炸了要賠）
feDef('fe_qj_trial', { f: ['qianji'], n: '新機關試車', w: 2, days: 2, what: '千機閣在試機場試一台新的機關車，缺人幫著推。成了，城裡多一樣方便；炸了，誰在旁邊誰賠。', rumor: '千機閣在試新機關車',
  at: { qigong: [62, 57] },
  props: [[-1, 0, ...feP('wagon')], [2, -1, ...feP('crate')]],
  crew: [['qjtr', 0, 2, { n: '試車的匠人', role: '新機關試車', job: 'smith', temper: 'frank', look: FDMK.qj, lines: ['「這回齒比改小了，應該不會再炸。」', '「應該。」'] }]],
  acts: (ev, e) => e.def.startsWith('fe_qjtr') && !ev.st.did ? [
    { label: '幫著推車試一回', extra: '1 小時・成了千機閣聲望 +2；炸了賠 10 兩、聲望 +1', fn: (ev) => { feBusy(ev, 60, '推車', () => {
      ev.st.did = 1; const ok = wr('fe:qjtr', ev.d0, 0) < 0.6; ev.res = ok ? 'ok' : 'boom';
      if (ok) { fqRepAdd('qianji', 2, '幫著試車'); log('車輪咔啦啦轉起來，自己繞了試機場一圈。匠人跳起來拍你的肩。', 'good'); }
      else { const g = Math.min(10, P.gold); P.gold -= g; fqRepAdd('qianji', 1, '試車炸了也沒跑'); log(`轟的一聲，車頭冒出黑煙，油濺了你一身。照規矩，在旁邊的人賠——你賠了 ${g} 兩。`, 'bad'); } }); return ''; } }] : [],
  end: (ev) => { const ok = ev.res ? ev.res === 'ok' : wr('fe:qjtr', ev.d0, 0) < 0.6, sh = fdmShopOf('qg_parts');
    return ok ? { line: '奇肱國的新機關車試成了，零件鋪這幾天擺出了新的發條燈。', fx: sh ? [{ k: 'stock', shop: sh, id: 'qg_lamp', n: 2, days: 4 }] : [] }
      : { line: '奇肱國的新機關車試炸了，試機場燒黑一片，千機閣這幾天派人守著。', fx: [{ k: 'guard', f: 'qianji', m: ev.m, days: 3 }] }; } });
// 兩家對上：圖紙失竊——線索指向換骨樓；真相是千機閣自己的學徒肱小七把圖紙賣給換骨樓，換一條手臂的錢
const FDM_CLUES = { 0: ['牆根的腳印', '一串腳印沾著白石粉——三身國的街是白石鋪的。腳印不大，走得很急。'], 1: ['撕下的一角圖紙', '背面是換骨樓的收貨單：「飛車圖一卷，收訖。」簽的是「肱小七」——千機閣的學徒。'], 2: ['空的圖紙筒', '筒上的蠟是從裡面撬開的，撬的人知道機關鎖怎麼開。'] };
const fdmClueN = (ev) => [0, 1, 2].filter(i => (ev.st.c || 0) >> i & 1).length;
feDef('fe_qjhg_theft', { f: ['qianji', 'huangu'], n: '圖紙失竊', w: 2, days: 3, what: '千機總閣的圖紙庫丟了一卷飛車圖，管事一口咬定是換骨樓的人偷的；換骨樓的收貨人剛好在奇肱國。', rumor: '千機閣丟了圖紙，說是換骨樓偷的',
  at: { qigong: [58, 50] },
  props: [[-3, 0, O.FDM_CLUE, FDM_CLUE_V.step], [6, 1, O.FDM_CLUE, FDM_CLUE_V.scrap], [-1, 1, ...feP('cargo')]],
  crew: [['qjth', -2, 2, { n: '千機閣的管事', role: '圖紙失竊', job: 'smith', temper: 'hot', look: FDMK.qj, lines: ['「除了換骨樓，誰還要飛車圖？」', '「地上的東西別踩，我還沒看完。」'] }],
    ['hgth', 3, 2, { n: '換骨樓的收貨人', role: '圖紙失竊', job: 'trader', temper: 'quiet', look: FDMK.hg, lines: ['「我們收貨，從來是有人送上門。」', '「你們該問問自己的人。」'] }]],
  hint: (ev, i) => ({ how: '撞上去', act: '看一看', t: '', st: FDM_CLUES[i][0] + ((ev.st.c || 0) >> i & 1 ? '・看過了' : ''), off: false }),
  use: (ev, i) => { ev.st.c = (ev.st.c || 0) | (1 << i); UI.info(FDM_CLUES[i][0], FDM_CLUES[i][1] + `\n（找到的線索 ${fdmClueN(ev)}／3）`); UI.refresh(); },
  acts: (ev) => { const n = fdmClueN(ev);
    return [{ label: '指認換骨樓收了圖紙', extra: n >= 2 ? '有證據・千機閣聲望 +3・換骨樓聲望 −3' : '證據不夠，只算一半・千機閣聲望 +1・換骨樓聲望 −3', fn: (ev) => { fdmRep({ qianji: n >= 2 ? 3 : 1, huangu: -3 }, '圖紙的事指認換骨樓'); feEnd(ev, 'qianji'); return '「我就知道！」'; } },
      { label: '替換骨樓瞞下', extra: '換骨樓聲望 +3・千機閣聲望 −3', fn: (ev) => { fdmRep({ huangu: 3, qianji: -3 }, '圖紙的事替換骨樓瞞下'); feEnd(ev, 'huangu'); return '「……多謝。」'; } },
      { label: '說出真相：是學徒賣的', extra: n >= 2 ? '兩家聲望各 +2・學徒自己去認錯' : `還沒查清楚：先看地上的痕跡（${n}／3）`, dis: n < 2, fn: (ev) => { fdmRep({ qianji: 2, huangu: 2 }, '查出圖紙失竊的真相'); feEnd(ev, 'truth'); return '「肱小七……他想換一條手臂，攢不夠錢。」'; } }]; },
  end: (ev) => ev.res === 'truth' ? { line: '奇肱國的圖紙找到了：學徒肱小七自己去閣主那裡認了錯，換骨樓把圖紙退了回來。' }
    : fdmWin(ev, 'qianji', 'huangu') === 'qianji' ? { line: '奇肱國的圖紙從換骨樓追了回來。千機閣這幾天在總閣外多派了一個人看著。', fx: [{ k: 'guard', f: 'qianji', m: ev.m, days: 3 }] }
      : { line: '奇肱國的圖紙沒追回來，換骨樓的收貨人搭船走了。三身國的義肢鋪這幾天多了一樣新貨。', fx: fdmShopOf('ss3_limb') && ITEMS.ss3_legbrace ? [{ k: 'stock', shop: fdmShopOf('ss3_limb'), id: 'ss3_legbrace', n: 1, days: 4 }] : [] } });
// 換骨：十三號的門開了一夜
feDef('fe_hg_door13', { f: ['huangu'], n: '十三號開門', w: 1, days: 1, what: '三身城封死的十三號，今晚那塊白石裂開了一道縫，裡頭透出光。一個白衣人守在旁邊。', rumor: '三身城的十三號今晚開了',
  at: { sanshen: [72, 45] },
  props: [[0, -1, O.FDM_DOOR13, 0]],
  crew: [['hg13', 2, 0, { n: '守門的白衣人', role: '十三號', job: 'trader', temper: 'quiet', look: FDMK.hg, lines: ['「進去的人，出來就不一樣了。」', '「天亮前就封上。」'] }]],
  acts: (ev, e) => e.def.startsWith('fe_hg13') && !ev.st.did ? [
    { label: '替他守門到天亮', extra: '3 小時・10 兩・換骨樓聲望 +2', fn: (ev) => { feBusy(ev, 180, '守門', () => { ev.st.did = 1; ev.res = 'guard'; P.gold += 10; fqRepAdd('huangu', 2, '替十三號守門'); log('你背對著那道縫站了三個小時，沒回頭看。白衣人數了十兩給你。', 'good'); }); return ''; } },
    { label: '進去看一看', extra: '代價先講明：一夜不睡（疲累 +40）・換骨樓聲望 −2・帶得出一片龜甲', fn: (ev) => { feBusy(ev, 240, '走進十三號', () => { ev.st.did = 1; ev.res = 'in'; P.fat = Math.min(100, P.fat + 40); fqRepAdd('huangu', -2, '闖進了十三號'); if (ITEMS.ss3_shell) addItem('ss3_shell', 1);
      log('裡面是一排排空著的玻璃缸，每一個都貼著名字，有的名字劃掉了。最裡面一張桌上擱著一片龜甲，你把它帶了出來。', 'bad'); }); return ''; } }] : [],
  end: (ev) => (ev.res === 'in' ? { line: '三身城的十三號天亮前又封上了。你進去過的事，換骨樓記著，這幾天街上多了一個白衣人。', fx: [{ k: 'guard', f: 'huangu', m: ev.m, days: 3 }] }
    : ev.res ? { line: '三身城的十三號天亮前封上了，白衣人說你守得好。' } : { line: '三身城的十三號開了一夜，天亮前又封上了。沒人知道裡面是什麼。' }) });
// 換骨：藥浴堂停水
feDef('fe_hg_dry', { f: ['huangu'], n: '藥浴堂停水', w: 2, days: 2, what: '三身國的浴場停水了，藥浴泡不成，夥計在找人挑水、查水管。', rumor: '三身國的浴場停水了',
  at: { sanshen: [74, 29] },
  props: [[1, 0, O.FDM_BUCKET, 0], [2, 0, O.FDM_BUCKET, 0]],
  crew: [['hgbath', -1, 0, { n: '浴場的夥計', role: '藥浴堂停水', job: 'trader', temper: 'timid', look: FDMK.hg, lines: ['「池子乾了，藥料泡不開。」', '「水管是從山上引下來的，不知道哪裡斷了。」'] }]],
  acts: (ev) => [
    { label: '挑水', extra: '2 小時・8 兩・換骨樓聲望 +2', fn: (ev) => { feBusy(ev, 120, '挑水', () => { P.gold += 8; fqRepAdd('huangu', 2, '替浴場挑水'); log('一擔一擔挑滿了一池，夥計把藥料倒了進去。', 'good'); feEnd(ev, 'help'); }); return ''; } },
    { label: '去查水管', extra: '1 小時・百工熟練・換骨樓聲望 +1', fn: (ev) => { feBusy(ev, 60, '查水管', () => { gainProf('gong', 4); fqRepAdd('huangu', 1, '修好浴場的水管'); log('山腳下那截竹管被螃蟹夾裂了，你用骨膠補上，水又來了。', 'good'); feEnd(ev, 'fix'); }); return ''; } }],
  end: (ev) => { const sh = fdmShopOf('ss3_bath') || fdmShopOf('ss3_herb');
    return ev.res ? { line: '三身國的浴場又有水了。' } : { line: '三身國的浴場停了兩天水，藥浴包這幾天貴了一成。', fx: sh ? [{ k: 'price', shop: sh, mult: 1.1, days: 3 }] : [] }; } });
// 黑水：點賬夜（各地的賬都送來，路上有人想劫）
feDef('fe_hs_tally', { f: ['hs'], n: '點賬夜', w: 2, days: 1, what: '各地的賬今晚都送進黑水盟總壇，賬箱停在棧橋上等人護送；聽說有人想半路劫賬。', rumor: '黑水盟今晚點賬，各地的賬都往總壇送',
  at: { heishui: [80, 22] },
  props: [[-1, 0, O.FDM_CHEST, 0], [1, 0, O.FDM_CHEST, 0]],
  crew: [['hsacc', 0, 1, { n: '送賬的賬房先生', role: '點賬夜', job: 'trader', temper: 'stingy', look: FDMK.acc, lines: ['「兩箱，一箱也不能少。」', '「天亮前要點完。」'] }]],
  acts: (ev, e) => e.def.startsWith('fe_hsacc') && !ev.st.did ? [
    { label: '護送賬箱進總壇', extra: '2 小時・可能有人劫・15 兩・黑水聲望 +3', fn: (ev) => { feBusy(ev, 120, '護送賬箱', () => {
      ev.st.did = 1; ev.res = 'help'; P.gold += 15; fqRepAdd('hs', 3, '點賬夜護送賬箱');
      if (wr('fe:hstally', ev.d0, 0) < 0.5) { let n = 0; for (const [dx, dy] of [[3, 1], [-3, 1]]) { const p = freeNear(P.x + dx, P.y + dy); if (p) { spawnFoe('bandit', p[0], p[1]); n++; } } if (n) log('賬箱進了門，棧橋那頭卻竄出兩個人，盯著你的錢袋。', 'bad'); }
      else log('一路上只有水聲。賬箱進了總壇，賬房數了 15 兩給你。', 'good'); }); return ''; } },
    { label: '幫著點賬', extra: '1 小時・黑水聲望 +1', fn: (ev) => { feBusy(ev, 60, '點賬', () => { ev.st.did = 1; ev.res = 'count'; fqRepAdd('hs', 1, '幫著點賬'); gainProf('shuo', 2); log('算盤打得飛快，你只負責唸數目。', 'good'); }); return ''; } }] : [],
  end: (ev) => (ev.res ? { line: '黑水渡的點賬夜過去了，各地的賬都進了總壇。渡口這幾天多了一個黑水的眼線。', fx: [{ k: 'guard', f: 'hs', m: ev.m, days: 3 }] }
    : { line: '黑水渡的點賬夜過去了。聽說有一箱賬半路被劫，鬼市這幾天東西貴了一成。', fx: feShop('hs', ev.m) ? [{ k: 'price', shop: feShop('hs', ev.m), mult: 1.1, days: 3 }] : [] }) });
// 兩家對上：朱雀稅關來查黑水
feDef('fe_hszq_tax', { f: ['hs', 'zhuque'], n: '稅關來查', w: 2, days: 2, what: '朱雀稅關派了稅吏到黑水渡，說黑水的船這半年沒繳過一文稅，要查賬；黑水的管事擋在桌前。', rumor: '朱雀稅關到黑水渡查賬',
  at: { heishui: [70, 42] },
  props: [[-2, 0, O.FDM_DESK, FDM_DESK_V.tax], [2, 0, ...feP('crate')]],
  crew: [['zqtax', -2, 1, { n: '朱雀的稅吏', role: '稅關來查', job: 'soldier', temper: 'proud', look: FDMK.zq, lines: ['「船過朱雀的水，就要繳朱雀的稅。」', '「賬本拿來。」'] }],
    ['hstax', 2, 1, { n: '黑水的管事', role: '稅關來查', job: 'trader', temper: 'hot', look: FDMK.hs, lines: ['「這是黑水的水，不是朱雀的。」', '「要賬本？問渡主要去。」'] }]],
  acts: fdmSides('zhuque', 'hs', '稅關查賬時選邊', ['說和：墊一筆茶錢', () => (P.gold >= 30 ? '墊 30 兩・兩家聲望各 +1' : '要墊 30 兩，銀兩不夠'), () => P.gold < 30, () => { P.gold -= 30; }]),
  end: (ev) => { const w = fdmWin(ev, 'zhuque', 'hs'), sh = feShop('hs', ev.m);
    return w === 'zhuque' ? { line: '朱雀的稅吏在黑水渡掛了一塊稅牌，鬼市這幾天東西貴了一成，渡口站著朱雀的稅丁。', fx: (sh ? [{ k: 'price', shop: sh, mult: 1.1, days: 3 }] : []).concat([{ k: 'guard', f: 'zhuque', m: ev.m, days: 3 }]) }
      : w === 'hs' ? { line: '朱雀的稅吏空手走了。黑水這幾天在碼頭加了眼線。', fx: [{ k: 'guard', f: 'hs', m: ev.m, days: 3 }] }
        : { line: '黑水渡的稅吏收了一筆茶錢，兩邊各退一步。' }; } });
// 事件裡用到這裡的擺設：撞上去照事件的 use／hint（face.js 只接了 FE_PROP、FE_GLOW）
for (const o of [O.FDM_PALAN, O.FDM_DESK, O.FDM_SANDBAG, O.FDM_CHEST, O.FDM_CLUE, O.FDM_DOOR13, O.FDM_BUCKET]) Object.assign(ODEF[o], {
  use(x, y) { const c = feCellEv(x, y); if (!c) return UI.info(ODEF[o].n, ODEF[o].t || ''); const D = FE[c[0].key]; if (D.use) D.use(c[0], c[1], x, y); else UI.info(D.n, D.what); },
  hint(k, x, y) { const c = feCellEv(x, y); if (!c) return null; const D = FE[c[0].key]; return (D.hint && D.hint(c[0], c[1])) || { how: '撞上去', act: '看看', t: '', st: `${D.n}・還有 ${feLeft(c[0])} 天`, off: false }; }
});
// 痕跡 flood：渠堤沒補，那張圖的半條街擺上淹水（到期 face.js 收掉 fx，這裡跟著收）
{ const fs0 = festSync; festSync = function () { fs0(); if (!S || !P || !OB) return; const L = FDM_FLOOD_AT[CUR_MAP];
  hwxObjs('fdm_flood', L && feFxNow('flood').some(x => x.m === CUR_MAP) ? L.map(([x, y]) => [x, y, O.FDM_FLOOD, 0]) : []); }; }

/* ---------- 樣子：共用件套到總壇門口 ---------- */
facDressAdd({ fac: 'qinglong', map: 'zhendong', door: [70, 32], face: 's', slots: { post: [[1, -3], [2, -3], [1, -4], [2, -4], [1, -5], [2, -5]] } });   // 青龍營營門（門外已有兩面青龍旗；預設的立牌位被水紋柱與差事牌佔了）
facDressAdd({ fac: 'wanshen', map: 'fusang', door: [72, 38], face: 's' });   // 萬神殿南面的大門（門額是萬神教自己的）
facDressAdd({ fac: 'qianji', map: 'qigong', door: [70, 40], face: 'e', slots: { post: [[2, 2], [1, 2], [3, 2], [2, 3]] } });   // 千機總閣東門（立牌放南側，北側留給大風車）
facDressAdd({ fac: 'huangu', map: 'sanshen', door: [56, 36], face: 'n' });   // 換骨工坊（醫館）北門
facDressAdd({ fac: 'heishui', map: 'heishui', door: [87, 19], face: 's' });   // 黑水盟總壇那扇沒招牌的大門

/* ---------- 大件地標：每次蓋好那張圖就擺（每一格都查：空的、不擋路、不把路夾成一格寬、不佔鎮民站的地方） ---------- */
// 每張圖：[[物件, x, y, 樣子, 選項]]；opt.water 擺在水上；opt.foot [[x, y]] 一起擋住的腳；opt.any 不查擋路（不擋路的物件）
const FDM_LOOK = {
  zhendong: [[O.FDM_PILLAR, 69, 31], [O.FDM_PILLAR, 72, 31]],
  fusang: [[O.FDM_RIBLINE, 84, 23], [O.FDM_RIBLINE, 86, 27], [O.FDM_RIBLINE, 93, 25], [O.FDM_RIBLINE, 97, 27], [O.FDM_RIBLINE, 82, 28], [O.FDM_RIBLINE, 90, 28]],
  qigong: [[O.FDM_MILL, 76, 38, 0, { foot: [[75, 38], [77, 38]] }], [O.FDM_GEAR, 59, 40, 0, { any: 1 }], [O.FDM_GEAR, 63, 40, 0, { any: 1 }], [O.FDM_GEAR, 61, 37, 0, { any: 1 }], [O.FDM_GEAR, 61, 43, 0, { any: 1 }]],
  sanshen: [[O.FDM_SSLAMP, 53, 17], [O.FDM_SSLAMP, 58, 18]],
  heishui: [[O.FDM_BOAT, 76, 25, 0, { water: 1 }], [O.FDM_BOAT, 80, 26, 0, { water: 1 }], [O.FDM_BOAT, 93, 25, 0, { water: 1 }], [O.FDM_BOAT, 97, 26, 0, { water: 1 }], [O.FDM_BOAT, 101, 25, 0, { water: 1 }],
    [O.FDM_WLAMP, 76, 21], [O.FDM_WLAMP, 80, 21], [O.FDM_WLAMP, 78, 23], [O.FDM_WLAMP, 89, 23]]
};
const FDM_PUT = {};   // 圖 → [[物件, x, y]]（實際擺上的；測試與夜裡的燈看）
const FDM_LIGHT = { [O.FDM_PILLAR]: '110,230,180', [O.FDM_RIBLINE]: '255,220,150', [O.FDM_SSLAMP]: '200,235,255', [O.FDM_WLAMP]: '90,200,210' };
function fdmBan(m) {
  const ban = new Set();
  for (let k = 0; k < MW * MH; k++) if (OB[k] === O.DOOR) for (const [dx, dy] of DIRS) { const x = k % MW + dx, y = ((k / MW) | 0) + dy; if (inb(x, y)) ban.add(K(x, y)); }
  for (const id in DEF) { const d = DEF[id]; if ((d.map || 'wild') !== m) continue; for (const s of [d.pos, d.bed].concat((d.sched || []).map(s => [s[1], s[2]]))) if (s && inb(s[0], s[1])) ban.add(K(s[0], s[1])); }
  for (const B of Object.values(FQ_B)) if (B.m === m && B.x != null) ban.add(K(B.x, B.y));
  return ban;
}
function fdmApply(m) {
  for (let i = LIGHTS.length - 1; i >= 0; i--) if (LIGHTS[i].fm) LIGHTS.splice(i, 1);
  const L = FDM_LOOK[m]; if (!L) return; const put = FDM_PUT[m] = [], ban = fdmBan(m); let cuts = fdsCuts();
  const ok1 = (x, y, o) => { if (!inb(x, y) || x < 1 || y < 1 || x > MW - 2 || y > MH - 2) return false; const k = K(x, y); if (OB[k] || ban.has(k)) return false;
    const wet = GR[k] === G.WATER || GR[k] === G.DEEP; return o.water ? wet : !wet; };
  for (const [ob, x, y, v, o0] of L) {
    const o = o0 || {}, cells = [[x, y]].concat(o.foot || []);
    if (!cells.every(([a, b]) => ok1(a, b, o))) continue;
    if (!o.water && !o.any && ODEF[ob].b && cells.some(([a, b]) => cuts[K(a, b)] || fdsSqueeze(a, b))) continue;
    cells.forEach(([a, b], i) => { OB[K(a, b)] = i ? O.FDM_FOOT : ob; if (!i && v) OVAR[K(a, b)] = v; });
    if (!o.water && !o.any && ODEF[ob].b) { const c2 = fdsCuts(); let more = false; for (let i = 0; i < c2.length && !more; i++) if (c2[i] && !cuts[i]) more = true;
      if (more) { cells.forEach(([a, b]) => { OB[K(a, b)] = 0; delete OVAR[K(a, b)]; }); continue; } cuts = c2; }
    put.push([ob, x, y]);
    if (ODEF[ob].l) LIGHTS.push({ x, y, r: ODEF[ob].l, o: ob, c: FDM_LIGHT[ob], fm: 1 });
  }
}
for (const m in FDM_LOOK) { const B0 = MAPS[m].build; MAPS[m].build = function () { const r = B0.apply(this, arguments); fdmApply(m); return r; }; }
Object.assign(ODEF[O.FDM_FOOT], { use() { log(ODEF[O.FDM_MILL].t); } });

/* ---------- 地面與牆的點綴：畫進地表（floorPass）與牆面（M.fx 第一層） ---------- */
function fdmFloor(g) {
  const m = CUR_MAP, ok = (x, y) => inb(x, y) && !isWallObj(OB[K(x, y)]) && GR[K(x, y)] !== G.WATER && GR[K(x, y)] !== G.DEEP;
  if (m === 'zhendong') {   // 營門前的水紋石板：青石底、三道白水紋
    for (let y = 33; y <= 34; y++) for (let x = 66; x <= 75; x++) { if (!ok(x, y)) continue; const px = x * 16, py = y * 16;
      R(g, 'rgba(46,106,90,.3)', px + 1, py + 1, 14, 14); for (let i = 0; i < 3; i++) { const yy = py + 4 + i * 4, o = (x + i) % 2 ? 2 : 0; R(g, 'rgba(200,240,224,.42)', px + 2 + o, yy, 4, 1); R(g, 'rgba(200,240,224,.42)', px + 6 + o, yy - 1, 4, 1); R(g, 'rgba(200,240,224,.42)', px + 10 + o, yy, 3, 1); } }
  } else if (m === 'fusang') {   // 神木下落了一地的布條
    const C = ['#c84a3a', '#e8c040', '#3a8a5a', '#3a5aa8', '#e8e4da', '#8a4aa8'];
    for (let y = 20; y <= 31; y++) for (let x = 80; x <= 101; x++) { if (!ok(x, y) || OB[K(x, y)] === O.FSG_TRUNK) continue; const h = h2(x, y, 939); if (h > 0.35) continue;
      const px = x * 16 + ((h * 97) % 10 | 0), py = y * 16 + ((h * 53) % 12 | 0), c = C[(h * 600 | 0) % C.length]; R(g, c, px, py, 4, 1); R(g, c, px + 3, py + 1, 2, 1); }
  } else if (m === 'sanshen') {   // 三身城門前用白粉寫的門號：一個方框，裡頭幾橫幾豎
    for (let k = 0; k < MW * MH; k++) { if (OB[k] !== O.DOOR) continue; const x = k % MW, y = ((k / MW) | 0) + 1; if (!ok(x, y) || ZN[K(x, y)] >= 0) continue;
      const px = x * 16, py = y * 16, n = 1 + (x * 7 + y) % 4; R(g, 'rgba(250,250,246,.85)', px + 3, py + 4, 10, 1); R(g, 'rgba(250,250,246,.85)', px + 3, py + 12, 10, 1); R(g, 'rgba(250,250,246,.85)', px + 3, py + 4, 1, 9); R(g, 'rgba(250,250,246,.85)', px + 12, py + 4, 1, 9);
      for (let i = 0; i < n; i++) R(g, 'rgba(120,130,140,.8)', px + 5 + i * 2, py + 6, 1, 5); }
  } else if (m === 'heishui') {   // 總壇棧橋上描的水紋
    for (let y = 21; y <= 23; y++) for (let x = 74; x <= 90; x++) { if (!ok(x, y) || (x + y) % 3) continue; const px = x * 16, py = y * 16 + 7;
      R(g, 'rgba(94,200,208,.45)', px + 2, py, 4, 1); R(g, 'rgba(94,200,208,.45)', px + 6, py - 1, 4, 1); R(g, 'rgba(94,200,208,.45)', px + 10, py, 4, 1); }
  }
}
{ const F0 = floorPass; floorPass = function (g) { const r = F0.apply(this, arguments); fdmFloor(g); return r; }; }
// 青龍營南牆（營門兩側）嵌一排刻經的石板
const FDM_SUTRA = { y: 32, x: [64, 65, 66, 67, 68, 69, 72, 73, 74, 75, 76, 77, 78, 79] };
function fdmWallFx() {
  for (const x of FDM_SUTRA.x) { const k = K(x, FDM_SUTRA.y); if (!isWallObj(OB[k])) continue; const sx = x * 16 - camx, sy = FDM_SUTRA.y * 16 - camy;
    if (sx < -16 || sx > VW || sy < -16 || sy > VH + 16) continue;
    R(vg, OUT, sx + 2, sy - 3, 12, 11); R(vg, '#c8ccc4', sx + 3, sy - 2, 10, 9); R(vg, '#e8ece4', sx + 3, sy - 2, 10, 1);
    for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) if (h2(x, r * 3 + c, 77) > 0.25) R(vg, '#5a6a66', sx + 4 + c * 3, sy + r * 2, 2, 1);
    R(vg, '#2e6a5a', sx + 3, sy + 6, 10, 1); }
}
// 千機正午：路燈、風車、驗貨木人一起冒一下白汽、閃一下；黑水子時：黑篷船的燈一盞一盞亮；三身巨像夜裡眼縫發白光
const fdmNoon = () => mapId() === 'qigong' && hour() === 12 && S.t % 60 < 20;
const FDM_NOON_O = () => [O.QG_LAMP, O.QG_MILL, O.QG_INSPECT, O.QG_CRANE, O.FDM_MILL].filter(Boolean);
const fdmBoatLit = (i) => { const h = hour(), mm = S.t % 60; return h === 0 ? mm >= i * 8 : h >= 1 && h < 4; };
{ const V0 = variantOf; variantOf = function (o, x, y, k) { if (o === O.FDM_BOAT) { const L = (FDM_PUT.heishui || []).filter(p => p[0] === O.FDM_BOAT), i = L.findIndex(p => p[1] === x && p[2] === y); return fdmBoatLit(Math.max(0, i)) ? 1 : 0; } return V0.apply(this, arguments); }; }
function fdmFx(now, x0, y0, x1, y1, na, pass) {
  const m = CUR_MAP;
  if (m === 'zhendong' && !pass) fdmWallFx();
  if (m === 'qigong' && pass && fdmNoon()) { const want = new Set(FDM_NOON_O()), t = (now / 120 | 0) % 4;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { if (!want.has(OB[K(x, y)])) continue; const sx = x * 16 - camx, sy = y * 16 - camy - (OB[K(x, y)] === O.FDM_MILL ? 70 : 26);
      vg.fillStyle = `rgba(250,250,245,${0.6 - t * 0.13})`; for (const [dx, r] of [[-3, 2 + t], [2, 3 + t], [6, 2 + t]]) { vg.beginPath(); vg.arc(sx + 8 + dx, sy - t * 2, r, 0, Math.PI * 2); vg.fill(); }
      R(vg, 'rgba(255,240,180,.9)', sx + 7, sy + 5, 2, 2); } }
  if (m === 'sanshen' && pass && na > 0.25) { const c = (FDM_PUT.sanshen || []).length ? 1 : 0, a = 0.5 + Math.sin(now / 400) * 0.2; if (c) {
    const px = 55 * 16 - camx, py = 16 * 16 + 16 - 84 - camy; R(vg, `rgba(220,245,255,${a})`, px + 19, py + 13, 4, 1); R(vg, `rgba(220,245,255,${a})`, px + 25, py + 13, 4, 1);
    R(vg, `rgba(200,235,255,${a * 0.35})`, px + 17, py + 11, 14, 5); } }
  if (m === 'heishui' && pass) (FDM_PUT.heishui || []).filter(p => p[0] === O.FDM_BOAT).forEach((p, i) => { if (!fdmBoatLit(i) || na < 0.2) return;
    const sx = p[1] * 16 - camx + 25, sy = p[2] * 16 - camy - 4, gr = vg.createRadialGradient(sx, sy, 0, sx, sy, 18);
    gr.addColorStop(0, 'rgba(122,224,230,.45)'); gr.addColorStop(1, 'rgba(122,224,230,0)'); vg.fillStyle = gr; vg.fillRect(sx - 18, sy - 18, 36, 36); });
}
for (const m of ['zhendong', 'qigong', 'sanshen', 'heishui']) { const F0 = MAPS[m].fx; MAPS[m].fx = function () { if (F0) F0.apply(this, arguments); fdmFx.apply(this, arguments); }; }

/* ---------- 定時的事：到了時辰，這家的人走過去做，玩家在旁邊看得到動作、聽得到一兩句 ---------- */
// at：誰站到哪一格（不寫就是現成的作息，例：萬神堂晨禮由 map_fusang.js 聚人）；c：中心（玩家離這裡 14 格內才說）
const FDM_RITE = {
  zhendong: { n: '晨鐘誦經', on: () => hour() === 6, c: [71, 25], at: { zd_bellman: [76, 23], zd_pat1: [67, 24], zd_pat2: [69, 24], zd_bearer: [71, 24] },
    log: '【青龍營】晨鐘響了三下，兵在長廊前坐成一排，跟著念經。', lines: ['「天裂之年，十日並出……」', '「水往低處走，兵往前頭站。」', '「念完這段，才准吃早飯。」', '（鐘聲嗡——嗡——）'] },
  zd_rain: { map: 'zhendong', n: '巡渠', on: () => typeof zdRain === 'function' && zdRain() && hour() !== 6 && hour() >= 7 && hour() < 20, c: [61, 44], at: { zd_pat2: () => [[61, 41], [60, 46], [61, 51], [60, 46]][((S.t / 30) | 0) % 4] },
    log: '【鎮東城】下雨了，一個青龍兵披著蓑衣沿著渠岸巡過去。', lines: ['「水漲到第二塊石頭了。」', '「矮橋淹了，走石拱橋。」'] },
  fusang: { n: '破曉晨禮', on: () => hour() === 5, c: [92, 26], at: {},
    log: '【萬神堂】鐘響了五下。坡上的人一個一個走到神木下，雙手合十，彎下腰去。', lines: ['（合十，彎腰）', '「願今天有粥，願明天也有。」', '「家鄉的神，也請一起聽著。」', '（布條在頭頂嘩嘩響）'] },
  qigong: { n: '正午報時', on: fdmNoon, c: [62, 40], at: {},
    log: '【奇肱國】正午了。全城的發條燈一起閃，大風車咔一聲換了檔，碼頭的木人抬了一下手。', lines: ['「正午——」', '「上弦了，上弦了。」', '（咔噠、咔噠、咔噠）'] },
  sanshen: { n: '整點停一息', on: () => S.t % 60 < 2, c: [56, 30], at: {},
    log: '【三身國】整點了。街上的人同時停下腳步，停一息，又往前走。', lines: ['（停住）', '「……」'] },
  heishui: { n: '子時點賬', on: () => hour() === 0, c: [86, 23], at: { hs2_gate: [83, 22] },
    log: '【黑水渡】子時了。總壇門口點賬，黑篷船上的燈一盞一盞亮起來。', lines: ['「一、二、三……」', '「招搖的賬到了。」', '「燈亮一盞，賬到一處。」'] }
};
const fdmRiteOf = (m) => Object.entries(FDM_RITE).filter(([k, R]) => (R.map || k) === m);
const fdmAnchor = (d) => { if (!d || !S || !d.map) return null;
  for (const [, R] of fdmRiteOf(d.map)) { const a = R.at[d.id]; if (a && R.on()) { const p = typeof a === 'function' ? a() : a; return [0, p[0], p[1], 0]; } } return null; };
{ const A0 = anchorOf; anchorOf = function (d, h) { return fdmAnchor(d) || A0(d, h); }; }
// 三身國：整點那兩分鐘，城裡的人都停在原地
{ const N0 = npcTurn; npcTurn = function (e) { if (e.k === 'npc' && CUR_MAP === 'sanshen' && S.t % 60 < 2 && !e.follow && e.st === 'n' && DEF[e.def] && DEF[e.def].map === 'sanshen') return; return N0.apply(this, arguments); }; }
function fdmRiteTick() {
  if (!S || !P || PANEL) return;
  for (const [k, R] of fdmRiteOf(CUR_MAP)) {
    if (!R.on() || mdist(P, { x: R.c[0], y: R.c[1] }) > 14) continue;
    const X = fdmS(), who = S.ents.filter(e => e.k === 'npc' && !e.dead && e.st !== 's' && DEF[e.def] && DEF[e.def].map === CUR_MAP && mdist(e, P) <= 10 && (R.at[e.def] || !Object.keys(R.at).length));
    if (X.r[k] !== day()) { X.r[k] = day(); log(R.log, 'sys'); who.slice(0, 3).forEach((e, i) => say(e, R.lines[i % R.lines.length])); }
    else if (who.length && S.t % 20 === 0) { const e = who[(S.t / 20 | 0) % who.length]; if (k === 'sanshen') UI.emote(e, '…'); else say(e, R.lines[(S.t / 20 | 0) % R.lines.length]); }
  }
}
{ const M0 = mapTick; mapTick = function (o) { M0(o); if (S && S.t % 10 === 0) fdmRiteTick(); }; }
