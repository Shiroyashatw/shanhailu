'use strict';
/* V2-HC 引導與門路的資料（照舊版 js/guide_data.js、guide_data2.js 的條目改寫成第二版真的有的玩法；第二版沒有的不列）
 * 去哪（go）：{ b: 建築代號 } 或 { a: 地點名（任一張戶外圖的 areas） } 或 { m: 圖, x, y, n: 名字 }。
 * 一條門路（GDATA.WAYS）：
 *   life 活法（GDATA.LIFE 的鍵）、t 短名（門路頁）、text 一句話（滑鼠停留、眼下）、go、dark 暗路（沒聽說時門路頁整組不顯示、眼下不拿來建議）
 *   need() 什麼時候才會聽說；done() 做到了沒（每次結算輪詢）；next [做到後接著聽說的]
 *   來源：see { b | a, m | fn } 自己看見；talk { npc, line } 跟那人交談時帶一句；rumor [傳聞的句子]；visit { who, line } 那人走過來跟你說
 * 別的玩法登記新的一條：Object.assign(GDATA.WAYS, { 代號: {...} })，載入順序在 guide_data.js 之後就行。 */
const gdProf = (id) => !!(P.prof[id] && (P.prof[id].lv > 0 || P.prof[id].xp > 0));
const gdEv = (k) => !!(S.guide && S.guide.ev && S.guide.ev[k]);
const gdRank = (f) => (typeof guildRank === 'function' ? guildRank(f) : -1);
const gdMil = () => (typeof milRank === 'function' ? milRank() : -1);
const gdBlk = () => (S.black && S.black.deals) || 0;
const gdGrave = () => !!((S.grave && (S.grave.yard || []).some(y => y.dug)) || (S.npc && (S.npc.graves || []).some(g => g && g.dug)));
const gdIn = (b) => { const z = ZN[K(P.x, P.y)]; return z === BIDX[b] && bldOn(BLD[z]); };
const gdWarm = () => P.inv.some(it => { const B = SHL_DATA.BASES[it.id]; return B && B.warm > 0; }) || warmPts() > 0;

const GDATA = {
  LIFE: { live: ['過日子', 'bread'], roam: ['闖蕩', 'ui_quest'], yi: ['行醫', 'herb_zx'], jiang: ['匠作', 'ore_fe'], lie: ['山獵', 'hide'], jun: ['從軍', 'dogtag'], shang: ['跑商', 'salt'], an: ['暗路', 'o_dagger'] },
  OPT: ['全開', '安靜', '只留頁'],
  OPT_NOTE: ['醒來面板、眼下、上門、傳聞帶路都開', '不出醒來面板與眼下；上門、傳聞照舊', '只留說明裡的門路頁：沒人上門、傳聞不帶路'],
  // 上門的節流（舊版 VISIT）：一天一次（頭三天兩次）、兩次至少隔八小時、22–5 點不來
  VISIT: { perDay: 1, perDayEarly: 2, earlyDays: 3, gapMin: 480, quiet: [22, 5], range: 14 },
  // 傳聞帶路：跟別的題材一起擲時的權重（舊版 early 70、late 35，題材合計約 100）
  RUMOR: { early: 0.41, late: 0.26, earlyDays: 10, darkFrom: 7 },
  // 醒來面板：三件事、六條活法的第一步（不放暗路）
  WAKE: {
    worry: [
      { k: '吃', ic: 'bread', text: '乾餅撐不了幾天。老窯客棧一碗熱湯 3 兩，天星分號有乾糧。', go: { b: 'hy_inn' } },
      { k: '住', ic: 'bedroll', text: '天黑以前找地方睡。客棧住一晚 8 兩；鎮外要先撿柴，生火的火折子到天星分號買。', go: { b: 'hy_inn' } },
      { k: '錢', ic: 'ui_coin', text: '六十兩花得很快。鎮衙門口的委託榜天天補到三張。', go: { b: 'hy_board' } }
    ],
    lives: [
      { way: 'yi_cai', life: 'yi', plan: '去藥林採藥', ic: 'herb_zx', text: '進青霧藥林採止血草，賣給回春藥鋪；交六株就能入懸壺社。', go: { a: '青霧藥林' } },
      { way: 'jiang_ore', life: 'jiang', plan: '去廢礦挖鐵', ic: 'ore_fe', text: '去赤石廢礦挖鐵礦，賣給石記鐵鋪；老礦工的窯幫在收人。', go: { a: '赤石廢礦' } },
      { way: 'lie_hunt', life: 'lie', plan: '去獸徑打獵', ic: 'hide', text: '在枯骨獸徑追獸跡打獵，自己剝皮，皮子拿去皮匠鋪。', go: { a: '枯骨獸徑' } },
      { way: 'roam_board', life: 'roam', plan: '揭鎮衙的委託', ic: 'ui_quest', text: '揭鎮衙門口委託榜上的差事：採集、討伐、送貨。', go: { b: 'hy_board' } },
      { way: 'jun_dawn', life: 'jun', plan: '去渡陰關從軍', ic: 'dogtag', text: '往西走官道到渡陰關，破曉募兵處收人，管飯。', go: { b: 'dy_board' } },
      { way: 'shang_run', life: 'shang', plan: '跑兩鎮的買賣', ic: 'salt', text: '把灰窯的鹽和生鐵背到渡陰關的天星關市賣，那邊缺。', go: { b: 'dy_market' } }
    ]
  },
  // 「眼下」四個小目標（做到時日誌一行）、四種紅字提醒（每種每天最多一次）
  GOALS: [
    { text: '天黑前找個地方睡。', done: '天亮了。昨晚總算睡了個安穩覺。', near: 'inn' },
    { text: '找一條能吃飯的路。', done: '總算有一條能吃飯的路了。' },
    { text: '攢點過冬的底子。', tip: '乾糧十份、柴五根、一件厚衣', done: '過冬的底子攢下了。', near: 'market' },
    { text: '活過第一個冬天。', done: '第一個冬天過去了。' }
  ],
  WARN: {
    food: { text: '肚子空了，身上沒吃的。', near: 'inn' },
    cold: { text: '冷得發抖，得生火或進屋。', near: 'inn' },
    bed: { text: '天快黑了，今晚睡哪？', near: 'inn' },
    money: { text: '錢快見底了。', near: 'board' }
  },
  NEAR: { huiyao: { inn: 'hy_inn', board: 'hy_board', market: 'hy_market' }, duyin: { inn: 'dy_inn', board: 'dy_board', market: 'dy_market' } },
  // 里程碑：達成時日誌一行、出橫幅；門路頁每組寫走到哪
  MILE: {
    live_1: { n: '活過第一夜', ok: () => day() >= 2 },
    live_2: { n: '第一次露宿', ok: () => gdEv('camp') },
    live_3: { n: '活過第一個冬天', ok: () => day() >= 121 },
    live_5: { n: '活過三年', ok: () => day() >= 361 },
    roam_1: { n: '交出第一張委託', ok: () => (S.stats.bounties || 0) >= 1 },
    roam_2: { n: '下過亂葬古窯', ok: () => gdEv('map_guyao1') },
    roam_4: { n: '破曉軍團認得你了', ok: () => repOf('dawn') >= 20 },
    yi_1: { n: '煉出第一爐藥', ok: () => gdProf('yao') },
    yi_2: { n: '採藥人', ok: () => gdRank('xuanhu') >= 0 },
    yi_4: { n: '社徒', ok: () => gdRank('xuanhu') >= 1 },
    yi_5: { n: '藥師', ok: () => gdRank('xuanhu') >= 2 },
    jiang_1: { n: '挖出第一塊礦', ok: () => gdProf('kuang') },
    jiang_2: { n: '窯工・爐丁', ok: () => Math.max(gdRank('yaobang'), gdRank('honglu')) >= 0 },
    jiang_4: { n: '把頭・匠徒', ok: () => Math.max(gdRank('yaobang'), gdRank('honglu')) >= 1 },
    jiang_5: { n: '窯頭・爐匠', ok: () => Math.max(gdRank('yaobang'), gdRank('honglu')) >= 2 },
    lie_1: { n: '剝下第一張皮', ok: () => gdProf('bo') },
    lie_2: { n: '跟獵・學徒', ok: () => Math.max(gdRank('shanlie'), gdRank('pijiang')) >= 0 },
    lie_4: { n: '獵手・皮匠', ok: () => Math.max(gdRank('shanlie'), gdRank('pijiang')) >= 1 },
    lie_5: { n: '老獵・老師傅', ok: () => Math.max(gdRank('shanlie'), gdRank('pijiang')) >= 2 },
    jun_1: { n: '入了破曉的名冊', ok: () => gdMil() >= 0 },
    jun_3: { n: '兵卒', ok: () => gdMil() >= 1 },
    jun_4: { n: '伍長', ok: () => gdMil() >= 2 },
    shang_2: { n: '天星商會認得你了', ok: () => repOf('star') >= 10 },
    shang_3: { n: '手上有過三百兩', ok: () => (S.guide.mx || 0) >= 300 },
    shang_5: { n: '手上有過一千兩', ok: () => (S.guide.mx || 0) >= 1000 },
    an_1: { n: '第一次得手', ok: () => (S.stats.stolen || 0) >= 1 },
    an_2: { n: '鬼市開門', ok: () => gdBlk() >= 2 },
    an_4: { n: '挖開第一座墳', ok: () => gdGrave() }
  },
  WAYS: {
    // ---- 過日子 ----
    live_bed: { life: 'live', t: '客棧住一晚', text: '天黑前找地方睡：老窯客棧住一晚 8 兩，客房的床睡到天亮，生命回滿。', go: { b: 'hy_inn' },
      see: { b: 'hy_inn' }, done: () => gdEv('bed') },
    live_camp: { life: 'live', t: '野外露宿', text: '鎮外按 R 露宿：先撞樹撿柴，用火折子生火（開局沒帶，天星分號有賣），再睡到天亮；沒有火會凍醒。', go: { b: 'hy_market' },
      see: { fn: () => outdoors() && !inTown(P.x, P.y) && !!townHere() }, rumor: ['野外過夜，柴要先撿夠，火一滅人就凍醒。'], done: () => gdEv('camp') },
    live_cook: { life: 'live', t: '烤熟再吃', text: '生肉別直接啃：客棧的爐子、營火都能烹食。', go: { b: 'hy_inn' }, need: () => countItem('meat') > 0,
      talk: { npc: 'np_liu', line: '生肉別直接啃，上回有個啃了三天沒下床。灶在後頭，自己去。' }, done: () => gdProf('peng') },
    live_sick: { life: 'live', t: '病了看診', text: '病了去回春藥鋪看診，症狀對了，藥才好得快。', go: { b: 'hy_apoth' },
      see: { fn: () => sickList().length > 0 }, talk: { npc: 'np_baizhu', line: '身上不舒服就來，看症狀下藥，比亂吃強。' }, done: () => gdEv('diag') },
    live_winter: { life: 'live', t: '入冬前囤貨', text: '入冬前囤乾糧、柴和厚衣；冬天野外冷得快，柴也難撿。', go: { b: 'hy_market' }, need: () => day() >= 70,
      rumor: ['入冬以後野外冷得快，柴要先囤夠。'], visit: { who: 'np_qian', line: '入冬前多備些乾糧和柴，冬天的路不好走。' },
      done: () => feelFoodSum() >= 100 && countItem('wood') >= 5 },
    live_friend: { life: 'live', t: '跟鎮民熟起來', text: '多跟人交談、送禮，鎮民會跟你熟起來；熟了店家算你便宜。', need: () => day() >= 2,
      rumor: ['常來的熟客，掌櫃都會多抹個零頭。'], done: () => S.ents.some(e => e.k === 'npc' && e.aff >= 40) },
    // ---- 闖蕩 ----
    roam_board: { life: 'roam', t: '委託榜', text: '鎮衙門口的委託榜天天補到三張：採集、討伐、送貨。', go: { b: 'hy_board' },
      see: { b: 'hy_board' }, talk: { npc: 'np_zhou', line: '榜上的差事天天有，做得好，鎮上記著你。' }, done: () => (S.stats.bounties || 0) >= 1 },
    roam_rumor: { life: 'roam', t: '客棧打聽', text: '在老窯客棧請一輪酒打聽傳聞；每天第一則免費。', go: { b: 'hy_inn' },
      talk: { npc: 'np_liu', line: '想聽新鮮事？請一輪酒，我讓他們說。頭一則不收錢。' }, done: () => !!(S.npc && S.npc.heard && S.npc.heard.length) },
    roam_dun: { life: 'roam', t: '亂葬古窯', text: '鎮外北邊的亂葬古窯，裡頭漆黑，要帶燈或火把；每天換一座。', go: { a: '亂葬古窯' },
      rumor: ['古窯那邊夜裡有光，聽說裡頭有人摸到過好東西。'], done: () => gdEv('map_guyao1') },
    roam_crow: { life: 'roam', t: '鴉巢', text: '野徑岔口北邊塌了的烽燧，黃昏到清晨有鴉衛線人收見聞。', go: { a: '野徑岔口' },
      see: { fn: () => !!(S.facx && S.facx.nest) }, done: () => repOf('crow') > 0 },
    roam_mist: { life: 'roam', t: '紅霧過後', text: '紅霧潮過後，枯骨獸徑長出血苔，懸壺社收。', go: { a: '枯骨獸徑' },
      rumor: ['紅霧散了以後，獸徑那邊長出紅色的苔，藥鋪搶著收。'], done: () => countItem('blood_moss') > 0 },
    roam_road: { life: 'roam', t: '官道西段', text: '灰窯原往西的官道通到渡陰關；南門外的驛站有乘黃車（四站互通，連鎮西城），也賣馬。', need: () => day() >= 2,
      rumor: ['官道往西走一天就到渡陰關，懶得走的坐南門外驛站的乘黃車，有錢的買匹馬自己騎。'], done: () => gdEv('map_guandao') },
    // ---- 行醫 ----
    yi_cai: { life: 'yi', t: '採藥', text: '青霧藥林的止血草、清心葉，回春藥鋪收；撞採集點就採。', go: { a: '青霧藥林' },
      see: { b: 'hy_apoth' }, talk: { npc: 'np_baizhu', line: '藥林的止血草，採來我收。一株一株拔，根別斷。' }, done: () => gdProf('cai'), next: ['yi_lu'] },
    yi_lu: { life: 'yi', t: '借桌煉藥', text: '回春藥鋪的桌子借人煉藥，兩株止血草熬一瓶金創藥水。', go: { b: 'hy_apoth' }, need: () => countItem('herb_zx') >= 2,
      visit: { who: 'np_baizhu', line: '草帶回來了？桌子空著，自己熬一瓶看看。火別太大。' }, done: () => gdProf('yao'), next: ['yi_she'] },
    yi_she: { life: 'yi', t: '入懸壺社', text: '交六株止血草入懸壺社；藥鋪收藥材給好價。', go: { b: 'hy_apoth' }, need: () => gdProf('cai'),
      visit: { who: 'np_baizhu', line: '手還算穩。社裡缺採藥的，六株止血草當見面禮，我替你記名。' }, done: () => gdRank('xuanhu') >= 0, next: ['yi_jiu'] },
    yi_jiu: { life: 'yi', t: '替病人下藥', text: '社徒以上能替藥鋪裡的病人看症狀、餵藥，收診金。', go: { b: 'hy_apoth' },
      rumor: ['回春藥鋪門口排了一早上的人，大夫一個人看不過來。'], done: () => gdRank('xuanhu') >= 1 },
    // ---- 匠作 ----
    jiang_ore: { life: 'jiang', t: '挖礦', text: '赤石廢礦的礦點撞上去挖（兩小時），石記鐵鋪收鐵礦。', go: { a: '赤石廢礦' },
      see: { a: '赤石廢礦' }, talk: { npc: 'np_miner', line: '廢礦裡還有鐵，帶把鎬子去，別往塌的地方鑽。' }, done: () => gdProf('kuang'), next: ['jiang_yao'] },
    jiang_yao: { life: 'jiang', t: '入窯幫', text: '交六塊鐵礦入窯幫，鐵鋪收礦料給好價。', go: { b: 'hy_smith' }, need: () => gdProf('kuang'),
      visit: { who: 'np_miner', line: '你挖的礦還行。湊六塊來，窯幫給你記個名字。' }, done: () => gdRank('yaobang') >= 0 },
    jiang_forge: { life: 'jiang', t: '借爐打造', text: '石記鐵鋪的鐵砧、鍛爐開門時借人用；洪爐會收爐丁。', go: { b: 'hy_smith' },
      see: { b: 'hy_smith' }, talk: { npc: 'np_shigan', line: '爐子空著的時候可以借你，料自己帶。' }, done: () => gdRank('honglu') >= 0 },
    // ---- 山獵 ----
    lie_hunt: { life: 'lie', t: '追獸跡', text: '枯骨獸徑的獸跡撞上去追蹤，就知道野獸往哪去；打死了自己剝皮。', go: { a: '枯骨獸徑' },
      see: { a: '枯骨獸徑' }, done: () => gdProf('zong') || gdProf('bo'), next: ['lie_meng'] },
    lie_meng: { life: 'lie', t: '入山獵盟', text: '交四張獸皮入山獵盟（市集肉攤的獵戶管事）。',
      rumor: ['肉攤那個獵戶說，山獵盟在收人，四張皮就行。'], done: () => gdRank('shanlie') >= 0 },
    lie_pi: { life: 'lie', t: '皮匠行', text: '皮匠鋪收皮、硝皮；皮匠行收學徒。', go: { b: 'hy_leather' },
      see: { b: 'hy_leather' }, talk: { npc: 'np_pijiang', line: '皮子要剝得完整，破了洞就不值錢。' }, done: () => gdRank('pijiang') >= 0 },
    // ---- 從軍 ----
    jun_dawn: { life: 'jun', t: '從軍', text: '往西走官道到渡陰關，破曉募兵處收人，管飯。', go: { b: 'dy_board' },
      see: { b: 'dy_board' }, rumor: ['渡陰關的破曉募兵處在收人，管吃管住。'], done: () => gdMil() >= 0, next: ['jun_ord'] },
    jun_ord: { life: 'jun', t: '接軍令', text: '入了破曉，到破曉營的軍令牌接軍令；做得好升階、領餉。', go: { a: '破曉營' }, done: () => gdMil() >= 1 },
    // ---- 跑商 ----
    shang_run: { life: 'shang', t: '兩鎮的買賣', text: '灰窯的鹽、生鐵在渡陰關賣得貴；天星關市收。', go: { b: 'dy_market' },
      see: { b: 'hy_market' }, visit: { who: 'np_qian', line: '渡陰關那邊鹽鐵缺得緊，背一擔過去，價錢翻著算。' }, done: () => gdIn('dy_market') },
    shang_star: { life: 'shang', t: '天星商會', text: '在天星的店買賣、替他們送貨，天星商會認得你了就打折。', go: { b: 'hy_market' },
      need: () => day() >= 3, rumor: ['天星的掌櫃記帳記得細，常客買東西有折扣。'], done: () => repOf('star') >= 10 },
    // ---- 暗路 ----
    an_steal: { life: 'an', dark: 1, t: '下手', text: '撞人點最後一顆「下手」：扒竊、威嚇、下藥。被看見就是案子。', need: () => day() >= 3,
      rumor: ['市集人多的時候，錢袋最好摸。'], done: () => (S.stats.stolen || 0) > 0, next: ['an_fence'] },
    an_fence: { life: 'an', dark: 1, t: '黑攤銷贓', text: '野徑岔口的黑攤收贓物，也能洗貨。', go: { a: '野徑岔口' }, need: () => day() >= 7,
      rumor: ['岔口那個攤子什麼都收，不問來路。'], done: () => gdBlk() > 0, next: ['an_ghost'] },
    an_ghost: { life: 'an', dark: 1, t: '鬼市', text: '在黑攤做過兩筆以後，渡陰關夜裡後巷掛起紅燈籠，鬼市的黑水牙郎收贓。', go: { m: 'guandao', x: 24, y: 58, n: '渡陰關後巷' },
      need: () => gdBlk() >= 2, done: () => gdEv('alley') },
    an_grave: { life: 'an', dark: 1, t: '盜墓', text: '灰窯原的舊墳夜裡沒人看著；挖開有東西，被看見就是案子。', go: { m: 'wild', x: 49, y: 31, n: '義莊墳地' }, need: () => day() >= 7,
      rumor: ['義莊那邊的舊墳，聽說有人夜裡去挖過。'], done: () => gdGrave() }
  }
};
