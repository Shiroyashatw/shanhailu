/* 《山海錄》名聲的常數與字串（DEV-FAME-a；依據 docs/specs/SPEC-FAME.md 第 3–5、9.1 節）
 * 三條：武名、匠名、醫名（Q1 定案，沒有臭名）。名字、名號、稱呼全是暫名，待 LOC。
 * 須在 js/law_data.js 之後載入；規則在 js/fame.js。 */
'use strict';

(function () {
  const D = window.SHL_DATA;
  if (!D) return;
  D.FAME = {
    LINES: ['wu', 'jiang', 'yi'],
    NAMES: { wu: '武名', jiang: '匠名', yi: '醫名' },
    SHORT: { wu: '武', jiang: '匠', yi: '醫' },
    TIERS: [[0, '無名'], [20, '小有名氣'], [80, '一方知名'], [200, '名震一山'], [500, '天下聞名']],
    MAX: 1000,
    DIST: { same: 1, mount: 0.5, far: 0.25 },             // 3.3
    SMALL_CAP: [[80, 1], [200, 0.25], [Infinity, 0]],      // 4.1 小事的天花板（看事情發生那一區的有效值）
    DECAY: { idle: 30, every: 10, k: 0.98, floor: 0.5 },   // 4.6
    // 4.2–4.4：[條, 值, 'S' 小事 | 'L' 大事]；壞事不在這張表（4.5）
    SRC: {
      hold_tide: ['wu', 1.5, 'S'], clear_camp: ['wu', 2, 'S'], beast_rare: ['wu', 2, 'S'],
      boss_s: ['wu', 0.5, 'S'], boss_m: ['wu', 1.5, 'S'], boss_l: ['wu', 3, 'S'], deep_m: ['wu', 3, 'L'], deep_l: ['wu', 8, 'L'],
      foe: ['wu', 0, 'L'],                                 // 打倒有名的人：值＝對方武名 × FOE.k，最多 FOE.max
      forge_blue: ['jiang', 0.3, 'S'], forge_rare: ['jiang', 2, 'S'], order: ['jiang', 0.5, 'S'], order_q: ['jiang', 1, 'S'], fu_sold: ['jiang', 0.1, 'S'], // fu_sold：DEV-FIX-PLAY 自己畫的符賣出，每張〔暫〕
      heal: ['yi', 0.2, 'S'], heal_sev: ['yi', 0.5, 'S'], plague_cure: ['yi', 0.3, 'S'], plague_held: ['yi', 15, 'L'], save_life: ['yi', 0.5, 'S'],
    },
    FOE: { min: 20, k: 0.1, max: 30 },
    BOSS: { '低': 'boss_s', '中': 'boss_m', '高': 'boss_l', '極高': 'boss_l' }, // 地城風險 → 王的大小（SPEC-DUN 改版前的對照）
    ORDER_F: ['honglu', 'pijiang'],                       // 訂製單算匠名的行會
    DAY_CAP: { yi: 1 },
    UNSIGNED: 0.5,
    LOG_MAX: 10,
    EFFECT: {                                              // 第 5 節（索引＝檔 0–4）
      detect: [1, 1.03, 1.07, 1.12, 1.18], hunter: [1, 1.1, 1.2, 1.3, 1.4],
      worth: [1, 1.05, 1.10, 1.15, 1.20], challenge: [0, 0.5, 1, 1.5, 2], arenaFee: [1, 1.1, 1.25, 1.5, 2],
      order: [0, 15, 10, 7, 5], patients: [0, 0, 1, 1, 2],
    },
    NPC_CAP: 60,
    // 3.6 風評：由上往下第一個成立的（不存檔）
    REPUTE: [
      { id: 'bounty', W: 3, name: '榜上有名', call: '懸賞令上那個人' },
      { id: 'dread', F: 1, K: ['xiong'], name: '人人怕他', call: '煞星' },
      { id: 'bad', F: 1, K: ['bad'], name: '名聲不好', call: '那個狠角色' },
      { id: 'good', F: 1, K: ['yi', 'good'], name: '有口碑', call: { wu: '俠士', jiang: '師傅', yi: '先生' } },
    ],
    // 3.5 名號：取該條累積最多的來源（暫名）
    TITLE: {
      hold_tide: '鐵壁', clear_camp: '平寇', beast_rare: '獵異', boss_s: '探窯', boss_m: '破塚', boss_l: '斬淵', deep_m: '深淵客', deep_l: '深淵客', foe: '踢館',
      forge_blue: '好火候', forge_rare: '百煉手', order: '老字號', order_q: '老字號', fu_sold: '畫符匠',
      heal: '妙手', heal_sev: '回春手', plague_cure: '疫棚郎中', plague_held: '疫中郎中', save_life: '活人手',
    },
    TITLE_DEF: { wu: '好身手', jiang: '巧手', yi: '郎中' }, // 該條沒有記名的來源時（例如全是不落款的作品）
    // 小有名氣時別人說「你就是那個……的？」的那一段
    KNOWN: {
      hold_tide: '守過獸潮', clear_camp: '剿了匪寨', beast_rare: '獵過異獸', boss_s: '下過古窯', boss_m: '進過古塚', boss_l: '下過淵底', deep_m: '下過深層', deep_l: '下過深層', foe: '打倒過高手',
      forge_blue: '打出好刀', forge_rare: '打出稀罕兵器', order: '接訂製單', order_q: '接訂製單', fu_sold: '畫的符有人買',
      heal: '會看病', heal_sev: '救過重症', plague_cure: '在疫棚看病', plague_held: '壓住時疫', save_life: '救過人',
    },
    // ---- DEV-FAME-b 作者名（第 7 節、8.1）----
    // 職位現任的預設名聲（不存檔；一有變動才寫進 S.fame.npc）
    SEAT_FAME: { seat_hy_smith: { jiang: 30 }, seat_dy_smith: { jiang: 40 }, seat_px_drill: { wu: 60 }, seat_dy_recruit: { wu: 50 },
      seat_px_medic: { yi: 40 }, seat_hy_apoth: { yi: 30 }, seat_dy_apoth: { yi: 25 } },
    // 作坊：官造只記作坊（軍需帳的店貨寫 sign.ws；從軍的制式裝備直接讀 eq.bound，不另存）；石記、軍械坊的店貨另記買下那一刻的現任（by、an）
    WORKS: { dawn: '破曉軍坊', warlord: '白虎軍坊', shiji: '石記', junxie: '軍械坊' },
    OFFICIAL: ['dawn', 'warlord'],
    SHOP_WS: { hy_smith: 'shiji', dy_smith: 'junxie', px_quarter: 'dawn' },
    ANCIENT: { blue: 0.3, rare: 0.6 },                     // 7.1 掉落、賭貨帶古匠名的機率
    ANCIENT_N: 4096,                                       // 古匠種子 sign.as 的範圍
  };
  D.FAME_MASTERS = {                                       // 7.5 傳奇的名匠（暫名）
    yuan: { name: '淵叟', legend: '鎮淵古刃', line: '天裂以前在西山打刀的老匠，刀上不刻字，只刻一道水紋。' },
    lin: { name: '鱗娘', legend: '沉淵鱗甲', line: '傳說她拿祭蛇的鱗片一片片縫上去。' },
    gu: { name: '無名骨師', legend: '山海骨符', line: '骨頭上的字不是這一朝的。' },
  };
  D.FAME_STR = {
    tab: '名聲',
    head: '沒見過你的人聽說過你什麼。記在得名的地方，越遠越淡；日常的小事只能讓你一方知名，再往上要靠大事。',
    none: '還沒有人聽說過你。',
    repute: '風評',
    title: '名號',
    recent: '最近的變動',
    place: '地方',
    tierUp: '{region}的人開始{how}了。',
    how: ['不再提起你', '打聽你是誰', '叫你「{title}」', '叫你「{title}」，外地人也叫得出', '叫你「那位{title}」'],
    tagLine: '{tier}（{line}）',
    known: '你就是那個{what}的？',
    called: '人稱「{title}」',
    calledTop: '那位「{title}」',
    bountyAfter: '{title}，懸賞令上那個',
    greet: '（打量你）{call}',
    rumor: '{who}說：「聽說{name}{what}，人稱「{title}」。」',
    epi: '生前{line}{tier}（{v}）',
    epiTitle: '人稱「{title}」',
    epiRepute: '風評：{name}',
    why: {
      hold_tide: '守住獸潮', clear_camp: '剿匪', beast_rare: '獵到異獸', boss_s: '打倒窯底的王', boss_m: '打倒古塚的王', boss_l: '打倒淵底的王', deep_m: '打倒深層中王', deep_l: '打倒深層大王', foe: '打倒有名的對手',
      forge_blue: '打出良品', forge_rare: '打出稀有', order: '訂製單交件', order_q: '良品訂製單交件',
      heal: '行醫治好一位', heal_sev: '治好重症', plague_cure: '疫棚治好一位', plague_held: '控住時疫', save_life: '路上救命', test: '測試',
    },
    // DEV-FAME-b 提示卡（9.5）、對白（7.4②，待 LOC）、墓誌銘（7.4⑤）
    by: { you: '{name}打造・{mark}', unsigned: '無名作（你打的，沒有落款）', npc: '{ws}{name}打造', famed: '（名匠）', works: '{ws}造', ancient: '古匠{name}所造', master: '{name}所鑄' },
    worth: '（名匠之作 ×{m}）',
    said: { mine: '這是我打的。用得還順手吧？', elder: '這是我師父那一輩打的，現在打不出這種火候了。', yours: '你的手藝。', famed: '{name}打的？難得。' },
    epiWorks: '留在世上的作品 {n} 件',
    epiBest: '最有名的一件：{name}',
  };
})();
