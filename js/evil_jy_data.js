/* 《山海錄》九幽殿與販人四階、九尾樓（DEV-14；依據 docs/specs/SPEC-EVIL.md v0.2 第 3、5.3、6.5、7、8、9.7 節；SPEC-03 第 7–8 節）— 常數 D.JY、字串 D.JY_STR
 * 載入時掛上去（不改別人的檔）：D.ROUTES.jiuyou 的好處欄、四頭買主補 k／h／暴露率（D.RENLU.BUYERS）、牙行與寄魂鋪的門（成員進得去）、
 *   動作類別（D.NPC.ACT）、兩個新行為、三條門路。九尾樓那一棟在 js/black_data.js 的後巷尾端（houxiang_4）。
 * 要排在 js/renlu_data.js 之後（讀 D.RENLU）。規則在 js/evil_jy.js。
 */
'use strict';

(function () {
  const D = window.SHL_DATA;
  if (!D || !D.RENLU || !D.ROUTES.jiuyou) return;
  const B = D.RENLU.BUYERS;

  D.JY = {
    // 5.3 升正式那一刻：王法、軍規各通邪 +15
    FORMAL_W: 15,
    // 5.3.1 殺手單：寄魂鋪每 3 個 wday 一張；目標只限欠契的人（debtorP：生成時就帶的旗標，用人的編號擲世界骰）；60 兩、門功 外圍 +2／正式 +3
    HIT: { every: 3, days: 3, towns: ['huiyao', 'duyin'], debtorP: 0.15, silver: 60, rep: [2, 3, 3], O: -1, letRep: -1, letHunt: 5, lapseRep: -1, bounty: 30 },
    // 5.3 功績的另一條路：一份＝神骨碎片 ×1＋血苔 ×3；正式要 3 份、獄將要 5 份；每份門功 +1.5（取 D.EVIL.JOB.rep 外圍的數，規格沒寫）
    MAT: { give: { bone_relic: 1, blood_moss: 3 }, need: [3, 5], rep: 1.5 },
    // 9.7 預警：中善、鴉衛聲望 +1、那鎮好感 +2
    WARN: { crow: 1, favor: 2 },
    // 第 7 節 販人四階（數字照 SPEC-03 8.2–8.4、9.3）
    RL: {
      SHIFT: { h: 3, pay: 12, max: 3, near: 0.3, at: ['houxiang', 'duyin', 'GD-49'], up: 9 },
      PENDING: [0, 0, 2, 3, 1],               // 牙行當家每 wday 派給各階的單數（押手 2、掌帳 3、分櫃 1）
      EXPOSE: { shift: 0.03, bing: 0.06, jipin: 0.10, huangu: 0.05, qinglou: 0.05, ledger: 0.03, own: 0.04, cover: 0.5, ql: 0.7 },
      COVER: { orders: 3, heads: 12 },        // cover_guan：白虎軍 ≥3 單且人頭 ≥12
      LEDGER: { cut: 0.1, h: 1, haggle: 0.1, a: 0.5, kKou: 0.05, kShuo: 0.008, lo: 0.1, hi: 0.9 },
      UP: { orders: 10, periods: 6, period: 3 },
      TAU: 0.15, WATCH_WAGE: 24, OWN_DAY: 1,
      POOL: { add: 3, cap: 24 },
      SELF: { price: 0.6, share: 0.2, own: 0.85 },
      HUNT: { priority: 10, free: 20, confess: 20 },
      CAUGHT: { duyin: -40, home: -10, kin: 6 },
      ANLU_H: 10, BOOK: 30, DUE: 2,
    },
    // 第 8 節 九尾樓：留宿 30 兩（照客棧的加價規則，不拒通緝）、黑夜、05:00 醒、之後 12 小時疲累 ×0.8；樓裡自願營生的人 3 位（18 歲以上）
    LOU: { stay: 30, wake: 300, buff: { fat: 0.8, h: 12 }, cold: 1.2, willing: 3, age: [20, 38] },
  };
  // 四頭買主（SPEC-03 第 7 節、SPEC-EVIL 7.1）：k 價格係數、h 路程、押手交接在哪（loc 是地點；bld 是那一棟）
  Object.assign(B.bing, { k: 1.0, h: 1, hand: { loc: 'duyin', bld: 'dy_tower' }, key: 'guan' });
  Object.assign(B.jipin, { k: 1.3, h: 5, hand: { loc: 'jiku' }, key: 'cult', charges: ['traffick', 'consort'] });
  Object.assign(B.huangu, { k: 1.0, h: 0.5, hand: { loc: 'houxiang' }, key: 'bone' });
  Object.assign(B.qinglou, { k: 1.0, h: 0.5, hand: { loc: 'houxiang' }, key: 'ql' });

  // 動作類別（SPEC-CHILD 3.5）：殺手單 hit_order、九尾樓 qiuwei 已是 adult；販人帳本、自帶單照 traffic（adult）
  Object.assign(D.NPC.ACT, { jy_ledger: 'adult', jy_self: 'adult', jy_warn: 'care' });
  ['jy_ledger', 'jy_self'].forEach((a) => { if (!D.NPC.NEVER_CARE.includes(a)) D.NPC.NEVER_CARE.push(a); });

  // 九幽殿成員：牙行、寄魂鋪從偵察變成可以進門（5.3.2 雜役）
  const bid = (name) => Object.keys(D.BUILDINGS).find((b) => D.BUILDINGS[b].place === 'houxiang' && D.BUILDINGS[b].name === name);
  D.JY.YH = bid('牙行'); D.JY.JH = bid('寄魂鋪'); D.JY.HG = bid('換骨暗診'); D.JY.QL = bid('九尾樓');
  [D.JY.YH, D.JY.JH].forEach((b) => { const X = b && D.BUILDINGS[b]; if (X && X.need) X.need = { any: [X.need, { rank: ['jiuyou', 0] }] }; });

  // 5.3.2 好處（字）
  D.ROUTES.jiuyou.perks = [
    [{ kind: 'jy', text: '後巷牙行、寄魂鋪進得了門' }, { kind: 'jy', text: '牙行把風（販人第一階）' }],
    [{ kind: 'jy', text: '契印；被抓時九幽殿撈人' }, { kind: 'jy', text: '牙行押手、掌帳' }],
    [{ kind: 'jy', text: '牙行分櫃：自己開帳' }],
  ];

  // 新行為（SPEC-02 照既有格式）
  Object.assign(D.LAW.DEEDS, {
    warn_hit: { cls: 'good_mid', base: 1.5, play: '已接：預警殺手單的目標（SPEC-EVIL 9.7，js/evil_jy.js）' },
  });
  Object.assign(D.LAW_STR.deed, { warn_hit: '預警' });
  if (D.FAVOR_STR && D.FAVOR_STR.why) Object.assign(D.FAVOR_STR.why, { jy_warn: '預警', jy_caught: '販人被查到' });

  // 門路（SPEC-GUIDE 4.6）：九幽殿一條暗的；九尾樓贖身、殺手單預警各一條。id 取短（門路存檔 4,000 字元的預算）
  const P = 'DEV-14';
  if (D.GUIDE && D.GUIDE.WAYS) Object.assign(D.GUIDE.WAYS, {
    an_jy: {
      life: 'an', sys: 'evil', pack: P, dark: true,
      text: '後巷牙行的門房，只跟名聲壞的人開口。', go: { node: 'houxiang', bld: D.JY.YH },
      need: { known: 'houxiang' },
      how: { rumor: ['牙行的門房說，九幽殿不收乾淨的人。'] },
      done: { ev: 'route.join', where: { f: 'jiuyou' } },
    },
    roam_ql: {
      life: 'roam', sys: 'evil', pack: P,
      text: '後巷有座樓天黑才開門；被賣進去的人，付了贖價就能帶走。', go: { node: 'houxiang', bld: D.JY.QL },
      need: { known: 'houxiang' },
      how: { rumor: ['後巷那座樓的名冊上，有些人不是自己進去的。'] },
      done: { ev: 'jy.redeem' },
    },
    roam_jyw: {
      life: 'roam', sys: 'evil', pack: P,
      text: '鴉巢聽得到寄魂鋪在找誰；先找到那個人，勸他走。', go: { node: 'yachao', bld: 'yc_nest' },
      need: { known: 'houxiang' },
      how: { rumor: ['寄魂鋪每隔幾天就在找一個欠契的人。'] },
      done: { ev: 'jy.warn' },
    },
  });

  D.JY_STR = {
    // 殺手單
    hitHead: '寄魂鋪的單', hitNone: '寄魂鋪牆上沒有單。', hitLine: '{name}（{town}）：{what}。', hitDue: '期限到第 {d} 日', hitOpen: '還沒人接',
    hitTake: '接單', hitTakeNote: '期限 {d} 日・{n} 兩', hitTook: '老婦把單推給你：{name}，住{town}。{d} 日內辦好。',
    hitDo: '辦', hitDoNote: '殺良・重惡', hitDone: '單辦完了。寄魂鋪付了 {n} 兩。', hitNotHere: '{name}住在{town}。',
    hitLet: '放他走', hitLetNote: '告訴他快逃・門功 −1・九幽殿追殺 +5', hitLetDone: '你找到{name}，叫他連夜走。他走了。',
    hitLapse: '殺手單過期作廢了。', hitGone: '單上的人已經不在了，單作廢。', hitWho: '要九幽殿的人，或替九幽殿辦投名狀的人。', hitTaken: '你手上已經有一張單。',
    hitWhat: ['借了寄魂鋪的錢沒還', '拿了寄魂鋪的藥，契上的東西沒交', '在寄魂鋪押了一塊軍牌，人跑了', '簽了契，收了錢，人不認帳'],
    bounty: '懸賞兇手：{name}', bountyWhere: '{name}的家人出錢・找殺他的人',
    mat: '交邪物材料', matNote: '神骨碎片 ×1＋血苔 ×3 算一份・已交 {have}/{need}', matDone: '老婦收下了材料。（{have}/{need} 份）', matLack: '材料不夠一份。', matFeat: '寄魂鋪認了你交的材料，算一件功績。',
    formal: '殿裡給你打上了契印。進城的兵看見了，就是通邪。',
    // 預警
    crowAsk: '問寄魂鋪的事', crowAskNote: '鴉衛的見聞', crowGot: '鴉首說：「寄魂鋪在找{name}，住{town}。」', crowNone: '鴉首說：寄魂鋪這幾天沒在找人。',
    warn: '預警{name}', warnNote: '勸他走・中善', warned: '你找到{name}，把寄魂鋪的事說了。他當夜就搬走了。',
    // 畫面
    town: '九幽殿', townNote: '殺手單、預警、押送、把風', panelTitle: '九幽殿・{at}', panelText: '有些事不能在人多的地方說。', leave: '算了', leaveNote: '什麼也不做', nothing: '這裡沒有要辦的事。',
    ledger: '帳本', ledgerNote: '牙行的帳', ledgerWhere: '帳在牙行。',
    // 四階
    tier: ['沒入線', '把風', '押手', '掌帳', '分櫃'],
    status: '人路：{tier}・把風 {shifts} 班・押送 {orders} 單・帳期 {periods}・人手池 {pool}・白虎軍眼開眼閉：{cover}',
    yes: '是', no: '否',
    join: '入線（把風）', joinNote: '九幽殿雜役以上・惡名或兇名', up: '升為{tier}', upNote: '{why}',
    need: { rank: '九幽殿{rank}', karma: '善惡段是{list}', shifts: '把風 {have}/{n} 班', orders: '押送 {have}/{n} 單', periods: '帳期 {have}/{n}', swallow: '沒有吞帳' },
    joined: '牙行的領班點了點頭：「天黑了來。」',
    upped: '牙行當家把你的名字往上挪了一格：{tier}。',
    // 把風
    shift: '把風', shiftNote: '黑夜・3 小時・12 兩', shiftDay: '天黑了才要人把風。', shiftCap: '一夜最多 3 班。', shiftWhere: '要在後巷口、渡陰關、關外難民營。', shiftTier: '要先入線。',
    shiftDone: '一班把風下來，領了 {n} 兩。', near: '有人朝這邊走過來。', report: '報信', reportNote: '照常', quiet: '不出聲', quietNote: '錢減半・記一次反水', quieted: '你沒出聲。牙行的人什麼也沒聽到，這一班只給一半。',
    // 押手
    pendHead: '牙行當家派的單', pendNone: '今天沒有單派給你。', pend: '{buyer}・{n} 人', take: '帶出', takeNote: '1 小時・人手池 {pool}', takeNoPool: '人手池空了。', took: '名單上的人帶出來了。',
    hand: '交接', handNote: '{at}', handWhere: '交接在{at}。', handDone: '交接。帳結：{n} 兩。', free: '放行', freeNote: '整單放走・重善・九幽殿追殺 +20', freed: '你把人放了。帳上這一單劃掉。',
    lapse: '押送過了期限，名單上的人散了。', moving: '押送中', handAt: { bing: '渡陰關（關樓）', jipin: '沉淵祭窟', huangu: '後巷（換骨暗診）', qinglou: '後巷（九尾樓）' },
    // 掌帳
    keepHead: '帳上湊好的單', keepNone: '帳上沒有湊好的單。', keep: '掌帳', keepNote: '1 小時・議價・抽一成', kept: '帳結：{n} 兩（契價 {p}）。', keepCap: '今天已經掌了 {n} 單。',
    // 分櫃
    ownHead: '開單', own: '開一單：{buyer}', ownHire: '雇人押', ownHireNote: '押手 {a} 兩＋把風 24 兩', ownSelf: '自己押', ownSelfNote: '把風 24 兩', ownCap: '今天已經開過單了。', owned: '開了一單。',
    prio: '牙行當家的優先單：{buyer}・{n} 人', prioNote: '今天要接', prioLapse: '牙行當家的優先單你沒接。九幽殿記下了（追殺 +{n}）。',
    // 自帶單
    selfHead: '你帶來的人', self: '放進帳本：{buyer}', selfNote: '牙行付 {n} 兩', selfNo: '牙行不收這個人。', selfDone: '牙行收下了人。帳上記了一筆：{n} 兩。',
    // 暴露
    exposed: '人路被查到了。', exposeTitle: '人路被查到',
    // 回頭
    backHead: '回頭', back: '退線', backNote: '{why}', backDone: '你退出了人路。帳上的名字還在，記著的事不會消失。',
    backNeed: { turn: '放行過一單', confess: '向破曉或鴉衛交了帳', left: '離開九幽殿', ledger: '交出帳本', cut: '斷掉經手的人路', cutAll: '公開斷掉白虎軍、拜裂教、九尾樓的供貨' },
    cut: '斷線：{buyer}', cutNote: '不再供貨', cutDone: '你斷了{buyer}那一頭。',
    confess: '交出人路的帳', confessNote: '回頭的第一步', confessed: '你把人路的事交了出來，帳本也交了。', confessHunt: '九幽殿知道是你交的帳。',
    // 帳本頁
    page: '第 {i} 頁', pageBuyer: '買主', pageN: '人數', pageP: '契價', pageF: '帳', pageMine: '你的份', pageRoute: '交接', pageDay: '日子', pageState: '狀態',
    kind: { shift: '把風', escort: '押送', keep: '掌帳', own: '自營', self: '自帶' },
    state: { gather: '湊人', move: '押送', done: '交接', paid: '帳結', cut: '劃掉', free: '放行' },
    from: ['關內難民棚', '關外難民營', '驛站難民棚', '渡陰關的無依者'],
    bookNone: '帳上還沒有你的單。',
    // 九尾樓
    qlText: '燈籠掛到巷口。樓裡的人笑著招呼，不問你是誰。', qlShut: '九尾樓天黑才開門。',
    stay: '留宿', stayNote: '{n} 兩・睡到天亮', stayDone: '度過了放鬆又開心的一晚。', stayNone: '樓裡今晚沒有空。', stayDay: '天黑了才留客。',
    ask: '打聽', askNote: '{n} 兩・半個時辰',
    roster: '樓裡的名冊', rosterNone: '名冊上沒有被賣進來的人。', redeem: '贖身・{name}', redeemNote: '{n} 兩',
    buff: '舒坦',
  };
})();
