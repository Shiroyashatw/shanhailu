/* 《山海錄》DEV-UI2-c 對人能做的事：分組與對照表（SPEC-UI2 7.1）
 * js/ppl.js 的「收集器」把各系統現有的按鈕讀成項目，照這張表分組、補上動作類別（給 SHL_NPC.canTarget）。
 * MAP：[testid（結尾 * ＝前綴）, 組, 動作類別]；照順序比對，先中先算。動作類別寫 null ＝用按鈕自己的 data-act，沒有就當 normal（孩童不出現）。
 * 新系統要加對人的動作：照舊在自己的檔產生按鈕並在 D.NPC.ACT 登記類別，再在這裡加一行；或直接 SHL_PPL.reg(fn)。
 */
'use strict';
(function () {
  const D = window.SHL_DATA;
  D.PPL = {
    GRP: ['talk', 'ask', 'trade', 'favor', 'hand'],
    GNAME: { talk: '說話', ask: '打聽', trade: '交易', favor: '人情', hand: '下手' },
    MAP: [
      ['btn-talk', 'talk', 'talk'], ['folk-talk', 'talk', 'talk'], ['gd-yes', 'talk', 'talk'], ['gd-no', 'talk', 'talk'], ['kid-talk', 'talk', null],
      ['btn-cheap-rumor', 'ask', 'give_coin'], ['ev-b2:crow:*', 'ask', 'expose'],
      ['bounty-*', 'trade', null], ['talk-shop', 'trade', null],
      ['kid-*', 'favor', null], ['route-open-*', 'favor', null], ['mg-learn-*', 'favor', null], ['rel-*', 'favor', null], ['btn-sf-*', 'favor', null],
      ['ev-b2:gift:*', 'favor', 'bribe'], ['ev-b2:rec:*', 'favor', 'recommend'], ['ev-b2:exam:*', 'favor', 'recommend'], ['ev-b2:expose:*', 'favor', 'expose'],
      ['hand-act', 'hand', 'rob'], ['ev-b2:night:kill', 'hand', 'kill'], ['ev-b2:night:till', 'hand', 'rob'], ['ev-b2:night:drug', 'hand', 'kidnap'], ['ev-b2:night:*', 'hand', 'assault'],
      ['black-pick', 'hand', 'pickpocket'], ['black-pickDrug', 'hand', 'pickpocket'], ['hand-pass', 'hand', 'rob'],
    ],
    NOTE: { 'hand-act': '搶、打昏、帶走…（點了再選）', 'btn-talk': '聽他說兩句', 'btn-cheap-rumor': '一文錢換一則傳聞' }, // 原本的鈕沒寫說明的，面板上補一行（只是字）
    LABEL: { 'hand-act': '動手…' }, // DEV-UI2-f：原本的鈕字跟組名一樣（「下手／下手」），面板與場景選單上換個說法（鈕本身不改）
    OTHER: 'favor', // 表上沒有的（新外掛沒登記）：先放人情組，類別照 data-act 或 normal
    STR: {
      leave: '離開', leaveKey: 'Esc', more: '更多…', moreNote: '對話面板', talkOpen: '說話…',
      shop: '看貨・買賣', shopNote: '到店裡的買賣',
      off: '眼下做不了', none: '眼下沒有能對他做的事。', keys: '1–9 選・Tab 移動・Esc 離開',
      fam: '交情', qing: '人情', chou: '仇', debt: '欠帳', place: '地方', up: '上級', age: '{n} 歲', you: '當你是{call}',
      kid: '孩子', walker: '路人', walkerNote: '街上來往的人',
      panel: '打點',
    },
  };
})();
