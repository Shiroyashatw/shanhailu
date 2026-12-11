'use strict';
/* 第 33 批 SF 窮奇洞（窮奇寨總寨）：鎮西北郊北坡劫道口瞭望台東邊，一條上坡小路盡頭的岩洞。
 * 裡頭是大山洞裡搭的木寨：寨門木柵、聚義堂（虎皮椅、背後一幅窮奇大畫、火塘、長桌、賭桌）、西邊酒窖、東邊贓物庫、東北的牢、西北的通鋪。吵、亂、熱、酒氣。
 * 談：拜山錢、入夥（照 evil.js 窮奇寨的投名狀）、帳房銷贓（比黑攤好）與買路牌、賭大小、二當家派劫車的活（白虎軍糧車、天星貨車）、
 *     牢裡綁著一個天星行商等贖金：代付贖金或打進去救（天星聲望）。學配石灰包。
 * 打：嘍囉、弓手、二當家與牢頭兩個頭目、寨主。 */

/* ---------- 東西 ---------- */
Object.assign(ITEMS, {
  qq3_pass: { n: '買路牌', t: 'goods', v: 40, w: 0, ic: 'qq3_pass', desc: '一塊黑木牌，燒著窮奇寨的虎頭印。帶在身上，北坡劫道口的嘍囉不伏擊你。' },
  qq3_wine: { n: '窮奇燒', t: 'food', v: 10, w: 1, ic: 'qq3_wine', sat: 6, fat: -15, desc: '寨裡自己燒的烈酒，一口下去從喉嚨燒到肚子。疲累 −15。' },
  qq3_lime: { n: '石灰包', t: 'drug', v: 14, w: 0, ic: 'qq3_lime', throw: { stag: 1, stagTurns: 2 }, desc: '油紙包著一團石灰，往臉上一撒，對方兩手都顧著揉眼睛。撒向身邊的敵人：失衡兩手。' },
  qq3_grain: { n: '白虎軍糧包', t: 'goods', v: 30, w: 3, ic: 'qq3_grain', desc: '麻袋裝的軍糧，印著白虎軍的字號。' },
  qq3_goods: { n: '天星貨包', t: 'goods', v: 45, w: 2, ic: 'qq3_goods', desc: '藍布包著的貨，封著天星商會的金星封記。' }
});
Object.assign(SHL_DATA.ENEMIES, {
  qq3_archer: { name: '窮奇弓手', g: '弓', lv: 30, hp: 34, dmg: [5, 8], spd: 10, armor: 1, pat: ['spell', 'atk', 'spell', 'guard'], spell: { name: '冷箭', dmg: [9, 13] }, verbs: { spell: '放冷箭' }, silver: [4, 9] },
  qq3_head: { name: '窮奇頭目', g: '頭', lv: 40, hp: 70, dmg: [9, 13], heavy: [20, 26], spd: 10, armor: 4, pat: ['atk', 'charge', 'guard', 'bleed'], silver: [15, 25] },
  qq3_chief: { name: '窮奇寨主', g: '寨', lv: 50, hp: 160, dmg: [11, 15], heavy: [26, 32], spd: 11, armor: 5, pat: ['atk', 'charge', 'atk', 'guard', 'charge'], silver: [50, 80], boss: true, verbs: { heavy: '虎撲' } },
  qq3_bh: { name: '押糧的白虎兵', g: '兵', lv: 35, hp: 46, dmg: [7, 10], heavy: [15, 20], spd: 9, armor: 4, pat: ['atk', 'guard', 'charge', 'atk'], silver: [3, 8] },
  qq3_star: { name: '天星護衛', g: '衛', lv: 32, hp: 40, dmg: [6, 10], spd: 10, armor: 3, pat: ['atk', 'guard', 'atk', 'bleed'], silver: [5, 10] }
});
const QQ3_LOOK = {
  chief: { head: 'wild', hair: '#1a1410', skin: 3, body: 'furcoat', cloth: '#e0a030', trim: '#1a1410', pants: '#3a2a1a', hand: 'saber' },
  second: { head: 'band', hair: '#2a2018', skin: 2, body: 'vest', cloth: '#6a4a2e', trim: '#e0a030', pants: '#2a2420' },
  ledger: { head: 'cap', hair: '#3a3028', skin: 1, body: 'robe', cloth: '#5a4a3a', trim: '#e0a030', hand: 'abacus' },
  brewer: { head: 'bald', hair: '#2a2018', skin: 3, body: 'apron', cloth: '#8a6a44', pants: '#3a3028', hand: 'ladle' },
  jailer: { head: 'beard', hair: '#1a1410', skin: 2, body: 'leather', cloth: '#4a3220', pants: '#2a2420', hand: 'club' },
  lou: { head: 'short', hair: '#2a2018', skin: 3, body: 'tunic', cloth: '#6a5a40', pants: '#3a3028', trim: '#e0a030' },
  archer: { head: 'kerchief', hair: '#2a2018', skin: 2, body: 'tunic', cloth: '#5a4a32', pants: '#2a2420', trim: '#e0a030', hand: 'bow' },
  bh: { head: 'helmet', hair: '#2a2622', skin: 2, body: 'armor', cloth: '#dfe6ee', pants: '#3a4048', hand: 'spear' },
  star: { head: 'short', hair: '#2a2622', skin: 2, body: 'armor', cloth: '#2f4a7a', pants: '#24406a', trim: '#d9b45a' }
};
Object.assign(FOE_SPR, { qq3_archer: QQ3_LOOK.archer, qq3_head: QQ3_LOOK.second, qq3_chief: QQ3_LOOK.chief, qq3_bh: QQ3_LOOK.bh, qq3_star: QQ3_LOOK.star });
Object.assign(THREAT, { qq3_archer: ['「看箭！」', '「別讓他靠過來！」'], qq3_head: ['「敢在寨裡撒野？」', '「兄弟們，抄傢伙！」'], qq3_chief: ['「窮奇寨，今天開葷！」', '「官軍的狗？還是天星的狗？」'],
  qq3_bh: ['「劫軍糧？殺頭的罪！」', '「列陣！」'], qq3_star: ['「天星的貨也敢動？」', '「護住車！」'] });

/* ---------- 人：寨主、二當家、帳房、酒頭、牢頭，三個嘍囉；牢裡一個被綁的行商 ---------- */
const QQ3_SAY = {
  chief: ['老子是窮奇投的胎。這山上，老子說了算。', '官軍拿了百姓的，我拿回來。天經地義。', '進了這個門，就是兄弟。出了門，誰知道？', '你看什麼？誰派你來的？',
    '喝！這碗乾了，什麼都好說。', '那幅畫是我爹畫的。誰碰一下，剁手。', '白虎軍算什麼東西？三百人，不敢上這坡。'],
  second: ['有一票大的。敢不敢接。', '白虎軍的糧車，每旬過一趟。', '天星的人，看錢比命重。', '這條胳膊，替寨主擋的。他記不記得，兩說。',
    '等。', '嘍囉吵，是因為酒多。酒少了，就聽話了。', '石墩是我帶上山的。他只聽我的。'],
  ledger: ['有記號的貨？拿來，我收。六成五，不還價。', '買路牌四十兩，北坡的兄弟就認得你。', '帳一筆一筆記著，誰也賴不掉。', '這寨子裡，識字的就我一個。豎子不足與謀。',
    '醉七又賒酒。三十七罈，一罈沒還。', '寨主不識字，畫倒是看得懂。', '骰子劉，欠帳十二兩，利滾利。'],
  brewer: ['窮奇燒，喝一口暖三天。十兩一罈！', '石灰包，往臉上一撒，誰都睜不開眼。', '酒窖裡不准打架。要打出去打。', '二當家昨夜在寨主門口站了半宿。醉話，醉話。',
    '算盤吳說我欠三十七罈？是三十六罈。', '大鍋肉要配窮奇燒。鐵鍋的肉，我的酒。', '馬三碗？三碗是他的量，倒是三碗就倒。'],
  jailer: ['柵門鑰匙在我腰上。睡覺也不解。', '我以前是伙頭軍。燉肉，三個時辰起鍋。', '大鍋肉十二兩一碗。肉是大塊的。', '看人跟看火一樣。火太大，肉就柴。',
    '寨主當年是我手下的兵。現在我聽他的。', '醉七的酒，燉肉正好。喝就算了。', '牢這邊沒你的事。要吃肉，去火塘。'],
  l1: ['寨主說了算。二當家也說了算。', '別擋道。寨門我守。', '我以前在鹽井村挑鹽，一擔三十斤。', '鹽頭扣我工錢，我給了他一扁擔。就上來了。', '拜山錢十兩。我不收，交給帳房。'],
  l2: ['喝！今天沒巡哨！', '我叫馬三碗，三碗不倒。四碗倒。', '以前在北口關送公文。喝醉了，丟了一份。', '丟公文要殺頭的。我就上山了，哈哈。', '醉七的酒比關上的好。關上的摻水。'],
  l3: ['四五六……不對，是三四五。', '押大押小？別問我，我十把輸九把。', '家裡的地，三把骰子輸光了。', '算盤吳又要我還帳。我、我先贏回來。', '別、別站我後頭，擋財氣。'],
  hostage: ['「我是天星的行商……家裡人會來贖我的吧？」', '「他們不打我，就是不放我。」', '「求你了，帶個信出去。」']
};
// 熟了以後：寨主叫兄弟還是要問、二當家拉你站邊、算盤吳唸詩、醉七漏消息、鐵鍋留一碗；三個嘍囉說自己的事
const QQ3_WARM = {
  chief: ['兄弟，坐老子旁邊。……你不是官軍派的吧？', '這寨子裡，我只信醉七。他醉了也不說謊。', '老二最近話少。話少的人，心裡話多。'],
  second: ['寨子遲早要換人。你站哪邊，想好。', '那年要不是我推他一把，倒下的是他。', '你辦事俐落。等我坐上那把椅子，你當三當家。'],
  ledger: ['我考過三回。第三回，卷子讓雨淋花了。', '給你唸一句：「月照虎皮椅，何人是窮奇。」', '寨主的帳，我替他記了十年。他一筆都沒看過。'],
  brewer: ['跟你說個事：糧車下旬改走南邊。醉話，醉話。', '我爹在北郊住，不知道還在不在。醉話。', '寨主那幅畫是他爹畫的？他爹連筆都沒拿過。醉話。'],
  jailer: ['鍋底給你留了一碗，帶骨的。', '寨主以前偷我的鍋巴吃。別說出去。', '我這輩子就一口鍋。走哪背哪。'],
  l1: ['我娘還在鹽井村。你要是路過，別說我在這。', '二當家帶我上山的。他話少，對我不壞。'],
  l2: ['那份公文寫什麼，我到現在都不知道。', '跟你喝，我少喝一碗。給你面子。'],
  l3: ['我發誓，這是最後一把。說了三年了。', '你手氣好，摸摸我的骰子。']
};
LW_REG.qiongqi = { c: ['#6a4a2e', '#8a6a44', '#5a4a32', '#6a5a40', '#4a3220'], p: ['#3a3028', '#2a2420'], y: ['#e0a030', '#6a4a2e'], h: [], b: [], dirty: .4 };
const QQ3_NPCS = [
  { id: 'qq3_chief', n: '寨主・雷萬山', role: '窮奇寨寨主', job: 'soldier', temper: 'proud', lvl: 10, look: QQ3_LOOK.chief, pos: [27, 18], sched: [[0, 27, 18, 1], [19, 27, 20, 2], [23, 27, 18, 1]], lines: QQ3_SAY.chief, warm: QQ3_WARM.chief, foe: 'qq3_chief', boss: 1 },
  { id: 'qq3_second', n: '二當家・獨臂秦', role: '窮奇寨二當家', job: 'soldier', temper: 'alert', lvl: 8, look: QQ3_LOOK.second, pos: [21, 23], jobs: ['grain', 'star'], sched: [[0, 21, 23, 1], [12, 28, 33, 1], [16, 21, 23, 1], [19, 26, 19, 0], [21, 21, 23, 1]], lines: QQ3_SAY.second, warm: QQ3_WARM.second, foe: 'qq3_head' },
  { id: 'qq3_ledger', n: '帳房・算盤吳', role: '窮奇寨帳房', job: 'trader', temper: 'stingy', lvl: 4, look: QQ3_LOOK.ledger, pos: [39, 22], shop: 'qq3_fence', sched: [[0, 39, 22, 1], [18, 37, 25, 0], [20, 39, 22, 1]], lines: QQ3_SAY.ledger, warm: QQ3_WARM.ledger, foe: 'zz_bandit' },
  { id: 'qq3_brewer', n: '酒頭・醉七', role: '窮奇寨酒頭', job: 'trader', temper: 'frank', lvl: 5, look: QQ3_LOOK.brewer, pos: [8, 20], shop: 'qq3_jiu', sched: [[0, 8, 20, 1], [20, 26, 21, 1], [23, 8, 20, 1]], lines: QQ3_SAY.brewer, warm: QQ3_WARM.brewer, foe: 'zz_bandit' },
  { id: 'qq3_jailer', n: '牢頭・鐵鍋', role: '窮奇寨牢頭', job: 'soldier', temper: 'alert', lvl: 7, look: QQ3_LOOK.jailer, pos: [48, 9], sched: [[0, 48, 9, 1]], lines: QQ3_SAY.jailer, warm: QQ3_WARM.jailer, foe: 'qq3_head' },
  { id: 'qq3_l1', n: '嘍囉・石墩', role: '守寨門的嘍囉', job: 'soldier', temper: 'frank', lvl: 3, look: QQ3_LOOK.lou, pos: [26, 33], sched: [[0, 26, 33, 1]], lines: QQ3_SAY.l1, warm: QQ3_WARM.l1, foe: 'zz_bandit' },
  { id: 'qq3_l2', n: '嘍囉・馬三碗', role: '喝酒的嘍囉', job: 'soldier', temper: 'frank', lvl: 3, look: QQ3_LOOK.lou, pos: [33, 23], sched: [[0, 33, 23, 2], [2, 7, 7, 1], [9, 33, 23, 2], [15, 10, 20, 1], [18, 33, 23, 2]], lines: QQ3_SAY.l2, warm: QQ3_WARM.l2, foe: 'zz_bandit' },
  { id: 'qq3_l3', n: '嘍囉・骰子劉', role: '擲骰的嘍囉', job: 'soldier', temper: 'timid', lvl: 3, look: QQ3_LOOK.lou, pos: [37, 27], sched: [[0, 37, 27, 1], [3, 9, 6, 1], [10, 37, 27, 1]], lines: QQ3_SAY.l3, warm: QQ3_WARM.l3, foe: 'zz_bandit' },
  { id: 'qq3_hostage', n: '被綁的行商', role: '被綁的天星行商', job: 'trader', temper: 'timid', lvl: 2, look: LOOK.trader, pos: [49, 4], sched: [[0, 49, 4, 0]], lines: QQ3_SAY.hostage, hostage: 1 }
];
for (const d of QQ3_NPCS) { DEF[d.id] = Object.assign({ map: 'qiongqi', sfl: 'qiongqi', brave: 1, fence: 1 }, d); AFF_GIFT[d.id] = GIFT_JOB.soldier; }
DEF.qq3_hostage.fence = 0;
const QQ3K = { toll: 10, ransom: 40, thanks: 20, teach: 15, dice: [10, 50], fence: [0.65, 0.75] };

/* ---------- 店：帳房（收贓、買路牌）、酒頭 ---------- */
SHOPS.qq3_fence = { n: '窮奇寨帳房', buys: [], fence: 1, stock: [['qq3_pass', 2, 40], ['qq3_wine', 2, 12]], sflNeed: { qq3_pass: 1 } };
SHOPS.qq3_jiu = { n: '窮奇寨酒窖', buys: [], stock: [['qq3_wine', 6, 10], ['qq3_lime', 4, 14], ['fm_ash', 4, 3]].filter(r => ITEMS[r[0]]) };
SHOP_CASH.qq3_fence = 400; SHOP_CASH.qq3_jiu = 60;
// 帳房收贓比黑攤好：六成五，自己人七成五
{ const BM0 = buysMult; buysMult = function (sh, it) { if (sh === 'qq3_fence' && it.st) return QQ3K.fence[sflTier('qiongqi') >= 2 ? 1 : 0]; return BM0(sh, it); }; }
{ const SN0 = stallNote; stallNote = function (sh) { return sh === 'qq3_fence' ? '；窮奇寨的帳房收贓六成五（自己人七成五）' : SN0(sh); }; }

/* ---------- 勢力卡與見聞 ---------- */
facOpen('qiongqi', { col: '#e0a030', emblem: SFL_EMB.qiongqi,
  perks: [[SFLC.regular, 'ui_coin', '熟客', '免拜山錢；帳房肯賣買路牌；二當家派劫天星貨車的活；寨主肯收你入夥。']],
  how: [['ui_coin', '在窮奇洞買賣、賭'], ['ui_quest', '劫車 +3']] });
SHL_LORE.CODEX.c_sfl_qq3 = { cat: '地理', title: '窮奇洞', text: '鎮西北郊北坡劫道口東邊的岩洞，窮奇寨的總寨。洞裡搭著木寨，聚義堂上一張虎皮椅，背後畫著一頭生翅的虎。寨主自稱窮奇投胎，講義氣、恨官軍。劫道口的嘍囉、灰窯原的斷路幫，都聽他的。' };

/* ---------- 登記進三巢的框架 ---------- */
const QQ3_OUT = [72, 14];   // 洞口前一格（鎮西北郊）
SFL.qiongqi = {
  n: '窮奇洞', fac: 'qiongqi', map: 'qiongqi', out: ['xibei', QQ3_OUT[0], QQ3_OUT[1]], inside: [27, 38], lore: 'c_sfl_qq3',
  t: {
    near: '瞭望台後頭一條上坡小路，盡頭的岩壁上插著一面虎頭黑旗。這是窮奇寨的地盤。',
    war: '洞裡的吆喝聲停了，只剩火把劈啪響。', razed: '洞口的虎頭旗倒在地上，被人踩了好幾腳。',
    enter: '一股酒氣與油煙撲面而來，洞裡吵得像趕集。', inWar: '「抄傢伙！」寨門裡一片刀出鞘的聲音。', inRazed: '窮奇洞空了。火塘裡只剩灰。', leave: '你走出洞口，山風一吹，酒氣散了。',
    raze: '寨主倒下了，虎皮椅翻在一邊。剩下的嘍囉一鬨而散。窮奇洞端掉了。', noLearn: '案上一袋袋石灰。你不會配，先找酒頭學。'
  },
  rule: {
    text: (tr) => tr >= 2 ? '守寨門的嘍囉朝你抱了抱拳：「自家兄弟！」' : tr === 1 ? '守寨門的嘍囉認得你：「進去吧，別鬧事。」' : `寨門木柵上掛著一塊木牌：「拜山錢 ${QQ3K.toll} 兩。寨裡不准動刀。」`,
    shut: (tr) => tr === 0 && P.gold < QQ3K.toll ? `身上不夠 ${QQ3K.toll} 兩拜山錢。` : '',
    label: (tr) => tr >= 1 ? '進寨' : `交拜山錢（${QQ3K.toll} 兩）`,
    pay(tr) { if (tr === 0) { P.gold -= QQ3K.toll; log(`交了 ${QQ3K.toll} 兩拜山錢。`, 'sys'); UI.refresh(); } return true; }
  },
  war: [['qq3_archer', 16, 17], ['qq3_archer', 39, 17], ['qq3_archer', 20, 28], ['qq3_archer', 35, 28], ['zz_bandit', 7, 8], ['zz_bandit', 9, 6]],
  jobs: {
    grain: { n: '劫白虎軍糧車', kind: 'raid', map: 'xibei', foes: ['qq3_bh', 'qq3_bh', 'qq3_bh'], cargo: 'qq3_grain', mark: 'guan', pay: 60, rep: 3, deed: 'sfl_rob', how: '糧車走鎮西北郊的土路', tier: 0,
      give: '「白虎軍的糧車今天走北郊的土路，三個兵押著。把糧包帶回來。」', wait: '「糧包呢？」', paid: '「好！」二當家把糧包往地上一扔：「今晚加菜！」',
      after() { facRep('warlord', -4, '劫了白虎軍的糧車'); qq3Rob(); } },
    star: { n: '劫天星貨車', kind: 'raid', map: 'xibei', foes: ['qq3_star', 'qq3_star'], cargo: 'qq3_goods', mark: 'star', pay: 70, rep: 3, deed: 'sfl_rob', how: '貨車走鎮西北郊的土路', tier: 1,
      give: '「天星的貨車今天從北郊過，兩個護衛。貨包帶回來。」', wait: '「貨呢？」', paid: '「天星的人看錢比命重。這回他們心疼了。」',
      after() { facRep('star', -4, '劫了天星的貨車'); qq3Rob(); } }
  },
  acts: ['qq3_join', 'qq3_ransom', 'qq3_teach', 'qq3_ask'],
  opts(e, s, tr) {
    const o = [], id = e.def, E = evS();
    if (id === 'qq3_chief') {
      o.push({ act: 'qq3_ask', label: '問窮奇', extra: '寨主的話' });
      if (evIn() === 'qq') o.push({ act: 'qq3_join', label: '入夥', extra: '已經是寨裡的兄弟', dis: true });
      else if (evIn()) o.push({ act: 'qq3_join', label: '入夥', extra: '你是別家的人', dis: true });
      else if (E.left.qq) o.push({ act: 'qq3_join', label: '入夥', extra: '叛過寨的不收', dis: true });
      else if (E.oath && E.oath.id === 'qq') o.push({ act: 'qq3_join', label: '交投名狀', extra: E.oath.rob ? `${EVIL.qq.oath.give.silver} 兩` : '先去劫一趟', dis: !E.oath.rob, cls: 'crime' });
      else o.push({ act: 'qq3_join', label: '入夥', extra: tr < 1 ? '熟客才收' : '投名狀：劫一趟、交錢', dis: tr < 1, cls: 'crime' });
    }
    if (id === 'qq3_jailer' && qq3Hostage()) o.push({ act: 'qq3_ransom', label: '代付贖金', extra: `${QQ3K.ransom} 兩・放行商走`, dis: P.gold < QQ3K.ransom });
    if (id === 'qq3_brewer') o.push({ act: 'qq3_teach', label: '學配石灰包', extra: s.learn ? '學過了' : tr < 1 ? '熟客才教' : `${QQ3K.teach} 兩`, dis: !!s.learn || tr < 1 });
    return o;
  },
  act(e, a, s) {
    if (a === 'qq3_ask') return pick(['「窮奇吃的是惡人？呸，那是書上亂寫。牠吃的是官。」', '「這幅畫是我爹畫的。他說我生下來那天，山上有虎叫。」', '「天星的、白虎軍的，搶他們不算搶。」']);
    if (a === 'qq3_join') {
      const E = evS();
      if (E.oath && E.oath.id === 'qq') return evOathGive('silver');
      if (evIn() || E.left.qq) return '「不收。」';
      evOath('qq'); return '「想入夥？先去路上劫一趟，再拿買路錢來。」';
    }
    if (a === 'qq3_ransom') {
      if (P.gold < QQ3K.ransom) return `「${QQ3K.ransom} 兩。」`;
      P.gold -= QQ3K.ransom; qq3Free('ransom'); return '「錢到人放。」牢頭開了柵門：「滾吧，別再走北郊。」';
    }
    if (a === 'qq3_teach') {
      if (s.learn) return '「學過了。」';
      if (P.gold < QQ3K.teach) return `「${QQ3K.teach} 兩。」`;
      P.gold -= QQ3K.teach; s.learn = 1; UI.refresh(); log(`學會了配石灰包：在酒窖的石灰案上做（${SFL_RX.qq3_lime.need.map(([i, n]) => ITEMS[i].n + ' ' + n).join('、')}）。`, 'good');
      return '「草木灰拌粗鹽，油紙包緊。撒的時候站上風。」';
    }
  },
  member: () => evIn() === 'qq',
  onWar() { if (evIn() === 'qq') evLeave(false); },
  open: () => qq3Open(),
  raze(e) { facRep('warlord', 4, '端了窮奇洞'); facRep('star', 3, '端了窮奇洞'); if (e) { e.inv.push({ id: 'qq3_wine', n: 2 }); e.gold += 120; } },
  dark: { amb: 40, tint: [12, 8, 4], glow: 'rgba(255,170,80,.2)' }
};
SFL_RX.qq3_lime = { lair: 'qiongqi', n: '配石灰包', need: ITEMS.salt ? [['fm_ash', 2], ['salt', 1]] : [['fm_ash', 3]], out: ['qq3_lime', 2], mins: 30, note: '草木灰拌粗鹽，油紙包緊。' };
function qq3Rob() { const o = S.evil && S.evil.oath; if (o && o.id === 'qq' && !o.rob) { o.rob = 1; log('投名狀的貨到手了。回去交給當家的。', 'crime'); } if (evIn() === 'qq') evMerit(2, '劫車'); }
const qq3Hostage = () => S.ents.find(e => e.def === 'qq3_hostage' && !e.dead);
function qq3Free(how) {
  const h = qq3Hostage(); if (!h) return;
  S.ents.splice(S.ents.indexOf(h), 1); sflSt('qiongqi').freed = how;
  facRep('star', 3, how === 'ransom' ? '代付贖金救出行商' : '救出被綁的行商'); lawDeed('sfl_free', true);
  if (how !== 'ransom') { P.gold += QQ3K.thanks; log(`行商塞給你 ${QQ3K.thanks} 兩：「天星記得你。」他一路跑出了洞。`, 'good'); }
  else log('行商千恩萬謝地跑出了洞。', 'good');
  UI.refresh();
}
// 被綁的行商：寨裡翻臉、端掉了，或牢頭倒了，就能放他出來
{ const to0 = talkOpts; talkOpts = function (e, sub, atk) {
  if (e.def !== 'qq3_hostage' || sub) return to0(e, sub, atk);
  const s = sflSt('qiongqi'), j = S.ents.some(x => x.def === 'qq3_jailer' && !x.dead), ok = s.war || s.razed || !j;
  return [{ act: 'talk', label: '交談' }, { act: 'qq3_free', label: '打開柵門放他走', extra: ok ? '天星聲望 +3' : '牢頭在，打不開', dis: !ok }];
}; }
{ const ip0 = interactPanel; interactPanel = function (e, line) { ip0(e, line); if (HEAD && HEAD.e === e && e.def === 'qq3_hostage') HEAD.on.qq3_free = function () { qq3Free('free'); headClose(); }; }; }
// 劫車：人在鎮西北郊時，路上來一隊押車的；打倒了貨掉在地上（帶記號）
SFL_TICKS.push(() => {
  const s = S.sfl && S.sfl.qiongqi, j = s && s.job; if (!j || P._away) return; const J = SFL.qiongqi.jobs[j.k];
  if (!J || J.kind !== 'raid' || j.sp || mapId() !== J.map) return;
  j.sp = 1; const y = P.y > 44 ? 30 : 58, x = xbRoadX(y);
  J.foes.forEach((f, i) => { const e = spawnFoe(f, x - 1 + i, y + (i % 2)); placeNear(e, e.x, e.y); e.hx = e.x; e.hy = e.y; e.sflRaid = 1; if (!i) e.inv.push({ id: J.cargo, n: 1, st: J.mark }); });
  log(`${J.n.slice(1)}來了：${y < P.y ? '北' : '南'}邊的土路上，${J.foes.length} 個人押著車。`, 'crime'); UI.stopAuto();
});

/* ---------- 圖 ---------- */
function qq3Open() { if (CUR_MAP !== 'qiongqi') return; for (const y of [19, 20]) if (OB[K(43, y)] === O.QQ3_VAULT) mapSet(K(43, y), 0); }
function buildQiongqi() {
  const RK = G.QQ3_ROCK, WD = G.WOOD;
  sflBlank(O.QQ3_WALL, RK);
  sflBlob(27.5, 35, 7, 3.2, RK, 2501); sflRect(26, 36, 29, 38, RK); sflRect(19, 30, 36, 32, RK);   // 洞口、寨門
  sflRect(14, 14, 41, 29, WD);   // 聚義堂（木台）
  sflBlob(7, 19, 5, 4.5, RK, 2502); sflRect(11, 19, 13, 20, RK);   // 酒窖
  sflBlob(49, 19, 5, 4.5, RK, 2503); sflRect(42, 19, 44, 20, RK);   // 贓物庫
  sflBlob(49, 6.5, 5, 3.8, RK, 2504); sflDig([[40, 14], [42, 11], [45, 9]], RK, 2);   // 牢
  sflBlob(7, 7, 5, 3.5, RK, 2505); sflDig([[15, 14], [12, 10], [10, 8]], RK, 2);   // 通鋪
  // 寨門木柵（中間兩格是門）、洞口
  for (let x = 19; x <= 36; x++) if (x !== 27 && x !== 28) sflPut(x, 31, O.PALISADE, x % 2);
  sflWide(27, 39, O.QQ3_EXIT, 2); sflPut(24, 33, O.QQ3_TORCH); sflPut(31, 33, O.QQ3_TORCH); sflPut(29, 30, O.QQ3_FLAG);
  // 聚義堂
  sflWide(26, 14, O.QQ3_MURAL, 3); sflWide(27, 16, O.QQ3_THRONE, 2); sflPut(15, 14, O.QQ3_FLAG); sflPut(40, 14, O.QQ3_FLAG);
  for (const [x, y] of [[14, 18], [41, 18], [14, 25], [41, 25], [23, 15], [32, 15]]) sflPut(x, y, O.QQ3_TORCH);
  sflPut(27, 22, O.QQ3_FIRE); sflWide(18, 20, O.QQ3_TABLE, 2); sflWide(18, 25, O.QQ3_TABLE, 2); sflWide(34, 20, O.QQ3_TABLE, 2); sflWide(34, 25, O.QQ3_TABLE, 2); sflWide(36, 28, O.QQ3_DICE, 2);
  for (const [x, y, v] of [[16, 28, 0], [24, 28, 1], [39, 16, 0]]) sflPut(x, y, O.QQ3_LOOT, v);
  // 酒窖、石灰案
  for (const [x, y, v] of [[4, 16, 0], [5, 16, 1], [8, 15, 0], [3, 19, 1], [11, 22, 0]]) if (!OB[K(x, y)]) sflPut(x, y, O.QQ3_CASK, v);
  sflWide(4, 22, O.QQ3_BENCH, 2); sflPut(10, 17, O.QQ3_TORCH);
  // 贓物庫
  sflPut(43, 19, O.QQ3_VAULT); sflPut(43, 20, O.QQ3_VAULT);
  for (const [x, y, v] of [[47, 16, 0], [48, 16, 1], [51, 16, 0], [53, 18, 1], [52, 22, 0], [47, 23, 1]]) if (!OB[K(x, y)]) sflPut(x, y, O.QQ3_LOOT, v);
  sflPut(50, 21, O.CHEST); CONT_INIT[K(50, 21)] = { items: [{ id: 'gold', n: 80 }, { id: 'qq3_goods', n: 1, st: 'star' }, { id: 'qq3_wine', n: 2 }], lock: 3, z: -1 }; sflPut(46, 19, O.QQ3_TORCH);
  // 牢：一排木柵隔開，行商關在裡頭
  for (let x = 43; x <= 55; x++) if (!OB[K(x, 6)]) sflPut(x, 6, O.QQ3_BARS);
  sflPut(52, 4, O.QQ3_STRAW, 0); sflPut(45, 9, O.QQ3_TORCH);
  // 通鋪
  for (const [x, y, v] of [[4, 6, 0], [6, 5, 1], [9, 5, 0], [4, 8, 1], [8, 9, 0]]) if (!OB[K(x, y)]) sflPut(x, y, O.QQ3_STRAW, v); sflPut(11, 6, O.QQ3_FIRE);
  if (S && S.sfl && S.sfl.qiongqi && (S.sfl.qiongqi.war || sflTier('qiongqi') >= 2)) for (const y of [19, 20]) OB[K(43, y)] = 0;
  sflLights();
}
MAPS.qiongqi = { name: '窮奇洞', build: buildQiongqi, key: () => 'qiongqi', ground: qq3Ground,
  spec: ['qq3_pass', 'qq3_wine', 'qq3_lime', 'qq3_grain', 'qq3_goods'],
  init() { for (const d of QQ3_NPCS) { const e = mkNpc(DEF[d.id]); S.ents.push(e); refreshBag(e); } for (const id of ['qq3_fence', 'qq3_jiu']) { if (!S.shops[id]) S.shops[id] = SHOPS[id].stock.map(([i, n]) => ({ id: i, n })); shopCash(id); } } };

/* ---------- 物件 ---------- */
Object.assign(ODEF[O.QQ3_EXIT], { use() { sflLeave('qiongqi'); }, hint() { return { how: '走上去', act: '出洞', t: '回北郊', st: '', off: false }; } });
Object.assign(ODEF[O.QQ3_VAULT], {
  use() { const s = sflSt('qiongqi'); if (s.war || sflTier('qiongqi') >= 2) { qq3Open(); return log('贓物庫的門推開了。', 'sys'); } UI.info('贓物庫的門', '厚木門，鐵鏈鎖著。門上畫著一顆虎頭。\n（寨裡的兄弟才進得去：找寨主入夥。）'); },
  hint() { const s = S && S.sfl && S.sfl.qiongqi, ok = s && (s.war || sflTier('qiongqi') >= 2); return sflHint('推門', ok ? '' : '自家兄弟才進', '贓物庫', !ok); }
});
Object.assign(ODEF[O.QQ3_DICE], {
  use() {
    const s = sflSt('qiongqi'); if (s.war || s.razed) return UI.info('賭桌', '骰子滾了一地，沒人搖了。');
    const [a, b] = QQ3K.dice;
    UI.choice('賭桌', `莊家搖三顆骰子：十一點以上是大，三顆一樣算莊家贏。押中一賠一。（身上 ${P.gold} 兩）`,
      [[`押大（${a} 兩）`, P.gold >= a ? () => qq3Dice(a, 1) : null], [`押小（${a} 兩）`, P.gold >= a ? () => qq3Dice(a, 0) : null], [`押大（${b} 兩）`, P.gold >= b ? () => qq3Dice(b, 1) : null], [`押小（${b} 兩）`, P.gold >= b ? () => qq3Dice(b, 0) : null]]);
  },
  hint() { const s = S && S.sfl && S.sfl.qiongqi; return sflHint('賭大小', s && (s.war || s.razed) ? '沒人搖了' : `${QQ3K.dice[0]} 或 ${QQ3K.dice[1]} 兩一把`); }
});
function qq3Dice(bet, big) {
  if (P.gold < bet) return log('錢不夠。', 'bad');
  const d = [0, 1, 2].map(() => 1 + Math.floor(rnd() * 6)), sum = d[0] + d[1] + d[2], tri = d[0] === d[1] && d[1] === d[2], win = !tri && (sum >= 11) === !!big;
  P.gold += win ? bet : -bet; facRep('qiongqi', 0.2, '賭', 1);
  log(`骰子：${d.join('、')}，${sum} 點${tri ? '（豹子，莊家通吃）' : sum >= 11 ? '，大' : '，小'}。你${win ? '贏了 ' : '輸了 '}${bet} 兩。`, win ? 'good' : 'bad');
  UI.float(P.x, P.y, (win ? '+' : '−') + bet + ' 兩', win ? '#f2b441' : '#ff8a7a'); passTime(4, { safe: 1 }); UI.refresh();
  return win;
}
Object.assign(ODEF[O.QQ3_BARS], { use() { const h = qq3Hostage(); if (h && mdist(h, P) <= 3) UI.interact(h); else UI.info('牢柵', ODEF[O.QQ3_BARS].t); }, hint() { return sflHint(qq3Hostage() ? '跟柵裡的人說話' : '看', '', '牢'); } });
Object.assign(ODEF[O.QQ3_BENCH], { use() { sflBench('qiongqi', '石灰案'); }, hint() { return sflHint('配石灰', S.sfl && S.sfl.qiongqi && S.sfl.qiongqi.learn ? '' : '還沒學'); } });
Object.assign(ODEF[O.QQ3_MURAL], { use() { UI.info('窮奇大畫', '整面岩壁上畫著一頭生翅的虎，張著嘴，翅膀撐滿了半個洞頂。底下題了四個字：「替天吃官」。'); }, hint() { return sflHint('看大畫'); } });
Object.assign(ODEF[O.QQ3_MOUTH], {
  use() { sflDoor('qiongqi'); },
  hint() { const s = S && S.sfl && S.sfl.qiongqi; return sflHint(s && s.razed ? '進去看看' : s && s.war ? '闖進去' : '進寨', s && s.razed ? '端掉了' : s && s.war ? '翻臉了' : `窮奇寨・拜山錢 ${QQ3K.toll} 兩`, '窮奇洞'); }
});
for (const o of [O.QQ3_THRONE, O.QQ3_TORCH, O.QQ3_CASK, O.QQ3_LOOT, O.QQ3_TABLE, O.QQ3_FLAG, O.QQ3_FIRE, O.QQ3_CRAG]) Object.assign(ODEF[o], { use() { UI.info(ODEF[o].n, ODEF[o].t); }, hint() { return sflHint('看'); } });
Object.assign(HB, { qq3_join: ['qq3_pass', '入夥'], qq3_ransom: ['ui_coin', '付贖金'], qq3_teach: ['qq3_lime', '學手藝'], qq3_ask: ['ui_rumor', '問窮奇'], qq3_free: ['a_retreat', '放人'], sflj_grain: ['qq3_grain', '劫糧車'], sflj_star: ['qq3_goods', '劫貨車'] });

/* ---------- 外面：鎮西北郊瞭望台東邊的上坡小路、洞口、岩壁 ---------- */
{ const B0 = MAPS.xibei.build; MAPS.xibei.build = function () {
  B0(); const [x, y] = QQ3_OUT;
  for (const [px, py] of [[65, 16], [66, 16], [67, 15], [68, 15], [69, 15], [70, 14], [71, 14], [72, 14]]) { const k = K(px, py); if (OB[k] && OB[k] !== O.WIDE) OB[k] = 0; GR[k] = G.PATH; }
  OB[K(x - 1, y - 1)] = O.QQ3_MOUTH; OB[K(x, y - 1)] = O.WIDE;
  for (const [dx, dy, v] of [[-3, -1, 0], [-2, -1, 1], [2, -1, 0], [3, -1, 1], [-3, -2, 1], [3, -2, 0], [-1, -2, 0], [0, -2, 1], [1, -2, 0], [-2, -2, 0], [2, -2, 1]]) { const k = K(x + dx, y + dy); if (!OB[k]) { OB[k] = O.QQ3_CRAG; OVAR[k] = v; } }
  const f = K(x + 2, y); if (!OB[f]) { OB[f] = O.QQ3_FLAG; }
  const sg = K(x - 3, y + 1); if (!OB[sg]) { OB[sg] = O.SIGN; SIGNS[sg] = '木牌上燒著一顆虎頭：\n「窮奇寨。過此上山，拜山錢十兩。」\n底下用刀刻了一行：「官軍免進。」'; }
}; }
MAPS.xibei.marks.push(['窮奇洞', QQ3_OUT[0], QQ3_OUT[1] - 2]);
// 帶著買路牌、或是寨裡的兄弟：北坡劫道口不伏擊你（翻臉了就不算）
{ const XA0 = xbAmbush; xbAmbush = function () {
  if ((countItem('qq3_pass') || evIn() === 'qq') && !(S.sfl && S.sfl.qiongqi && S.sfl.qiongqi.war)) return log(countItem('qq3_pass') ? '坡上的人影看見你腰上的買路牌，又縮了回去。' : '坡上的嘍囉朝你吹了聲口哨：自家兄弟，過吧。', 'sys');
  return XA0();
}; }
