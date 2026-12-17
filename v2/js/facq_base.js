'use strict';
/* 第 39 批 9B 破曉營、天星商號、黑水盟三家的差事牌、差事樣板與事件（框架在 facq.js、face.js）。
 * 黑水盟的聲望就是 evil_hs.js 的黑水聲望（hsRep／hsRepAdd）。黑水的差事、事件只碰貨、賬、消息。 */
fqFac('hs', { n: '黑水盟', ic: 'hs_seal', rep: () => hsRep(), add: (n, why) => hsRepAdd(n, why) });
Object.assign(ITEMS, {
  fq_letter: { n: '軍報', t: 'quest', v: 0, w: 0, ic: 'hs_letter', desc: '破曉的軍報，封口蓋著營裡的印。送到指定的分營，交給管事的人。' },
  fq_cargo: { n: '天星貨箱', t: 'quest', v: 0, w: 3, ic: 'nsa_cargo', desc: '天星封好的一箱貨，箱角貼著金星封條。三箱一件都不能少。' },
  fq_pkg: { n: '黑水的包', t: 'quest', v: 0, w: 1, ic: 'hs_goods', desc: '一包封好的貨，袋口一道水紋。過城門被查到會被扣下，自己扛。' },
  fq_sack: { n: '封好的貨袋', t: 'quest', v: 0, w: 2, ic: 'hs_bundle', desc: '黑水封好的兩袋貨。搬到說好的貨點放下就走。' }
});

/* ---------- 差事牌：現有的每一處分營、分號、黑水的點 ---------- */
fqBoard('fq_dawn_hy', { f: 'dawn', m: 'wild', x: 86, y: 19, n: '灰窯鎮衙旁的破曉差事牌' });
[['np_han', 'guandao', '破曉募兵處'], ['np_suanpan', 'guandao', '破曉營軍需帳'], ['zx_medic', 'zhenxi', '鎮西破曉分營'], ['zn_dawn', 'zhennan', '鎮南破曉分營', 1],
  ['zb_dawnsgt', 'zhenbei', '鎮北破曉分營', 1], ['zd_dawnsgt', 'zhendong', '鎮東破曉分營', 1]].forEach(([who, m, n, far]) => fqBoard('fq_dawn_' + who, { f: 'dawn', who, m, n, far }));
[['np_qian', 'wild', '灰窯天星分號'], ['np_jia', 'guandao', '天星關市'], ['zx_star', 'zhenxi', '鎮西天星商號'], ['zn_star', 'zhennan', '鎮南天星商號', 1], ['zb_star', 'zhenbei', '天星商號鎮北分號', 1],
  ['zd_star', 'zhendong', '鎮東天星商號', 1], ['zy_star', 'zhaoyao', '招搖天星貨棧', 1], ['hyn_star', 'hanyuan', '寒淵天星收貨棧', 1], ['hs2_star', 'heishui', '黑水渡天星碼頭', 1],
  ['qg_star', 'qigong', '奇肱天星管事', 1], ['dh_star', 'danhu', '單狐天星貨攤', 1]].forEach(([who, m, n, far]) => fqBoard('fq_star_' + who, { f: 'star', who, m, n, far }));
[['gs_ya', 'guandao', '渡陰關鬼市'], ['hs_yt', 'guandao', '鹽驢棚'], ['hs2_ghost', 'heishui', '黑水渡鬼市'], ['zy_ghost', 'zhaoyao', '南山鬼市'], ['hst_acct', 'hstan', '黑水盟總壇賬房', 1]]
  .forEach(([who, m, n, far]) => fqBoard('fq_hs_' + who, { f: 'hs', who, m, n, far }));
// 送東西的目的地：只挑西山一帶（far 的不挑），一兩天走得到
{ const O0 = fqOther; fqOther = function (f, notMap, u) { const L = fqBoardsOf(f).filter(B => B.m !== notMap && !B.far); return L.length ? L[Math.floor(u * L.length) % L.length] : O0(f, notMap, u); }; }
const fqLairGo = (m, foe) => { const l = (MAPS[m].lairs || []).find(x => x.m === foe); return l ? { m, x: l.x, y: l.y, n: FOE[foe].name + '的窩' } : null; };
const fqAt = (c, L, mk) => { const [m, x, y, n] = c.pick(L); return { at: { m, x, y, n }, mk, alts: L }; };

/* ---------- 破曉營 ---------- */
fqTpl('d_watch', { f: 'dawn', n: '夜哨', kind: 'at', mk: 'post', w: 3, pay: 18, rep: 2, days: 2, act: '守夜哨', dawnEnd: 1, prof: 'ying', fat: 2,
  say: '「今晚那個點缺一個哨。天黑以後去，站到天亮，看見什麼都記著。」', note: '入夜（20:00 以後）到記號那裡，守到 05:00。',
  gen: (c) => Object.assign(fqAt(c, [['guandao', 46, 53, '廢烽台'], ['wild', 86, 58, '野徑岔口'], ['zhenbei', 56, 66, '牆根雪原'], ['zhennan', 28, 56, '紅土坡'], ['zhendong', 97, 69, '枯草坡']], 'post'), { night: 1, title: '夜哨' }),
  doneLine: '天亮了，夜哨守完。回破曉交差。' });
fqTpl('d_tag', { f: 'dawn', n: '追回軍牌', kind: 'kill', w: 2, pay: 22, rep: 2, days: 3,
  say: '「又跑了一個，軍牌也帶走了。人追不追得回來不要緊，牌子得拿回來。」', note: '逃兵夜裡才出窩。打倒一個就算拿回軍牌。',
  gen: (c) => ({ foes: ['deserter'], title: '追回逃兵的軍牌', go: c.pick([fqLairGo('wild', 'deserter'), { a: '野徑岔口' }].filter(Boolean)), where: '灰窯原、官道的逃兵（夜裡出沒）' }),
  doneLine: '從逃兵身上搜出了軍牌。回破曉交差。' });
fqTpl('d_hurt', { f: 'dawn', n: '護送傷兵', kind: 'lead', mk: 'hurt', w: 2, pay: 16, rep: 2, days: 2, act: '包紮', hrs: 0.5,
  say: '「巡邏的弟兄傷了腿，躺在外頭等人。去替他包一包，扶他回營。」', note: '到記號那裡包紮，他會跟著你走；帶到分營管事的人旁邊。',
  gen: (c) => { const L = [['guandao', 56, 61, '河谷', 'fq_dawn_np_suanpan'], ['zhennan', 97, 38, '成山村', 'fq_dawn_zn_dawn'], ['zhenbei', 15, 35, '西口雪道', 'fq_dawn_zb_dawnsgt'],
    ['zhendong', 25, 71, '青溪南岸', 'fq_dawn_zd_dawnsgt'], ['zhenxi', 101, 31, '東郊雜居巷', 'fq_dawn_zx_medic'], ['wild', 84, 50, '南門外的野徑', 'fq_dawn_hy']], [m, x, y, n, to] = c.pick(L); return { at: { m, x, y, n }, to, alts: L, title: '護送傷兵' }; } });
fqTpl('d_den', { f: 'dawn', n: '清獸巢', kind: 'kill', w: 2, rep: 2, days: 3,
  say: '「那一帶的窩越來越大，過路的人被咬了兩個。去清一清。」',
  gen: (c) => { const den = ([m, foe, need]) => ({ foes: [foe], m, need, pay: 8 + need * 5, title: `清${FOE[foe].name}的窩 ×${need}`, go: fqLairGo(m, foe), where: `${MAPS[m].name}・${FOE[foe].name}的窩` });
    const L = [['wild', 'wolf', 4], ['wild', 'boar', 3], ['fuzhao', 'leech', 4], ['zhennan', 'zn_snake', 3], ['zhenbei', 'zb_yayu', 2], ['zhendong', 'zd_pirate', 2], ['xibei', 'zz_toad', 3]].filter(([m, f]) => MAPS[m] && FOE[f]);
    // 在哪塊牌子接，就清那附近的窩
    const near = { wild: 'wild', guandao: 'wild', zhennan: 'zhennan', zhenbei: 'zhenbei', zhendong: 'zhendong', zhenxi: 'xibei' }, loc = {};
    for (const bm in near) { const o = L.filter(x => x[0] === near[bm]); if (o.length) loc[bm] = den(c.pick(o, bm.length)); }
    return Object.assign(den(c.pick(L)), { loc }); },
  doneLine: '窩清乾淨了。回破曉交差。' });
fqTpl('d_report', { f: 'dawn', n: '送軍報', kind: 'carry', w: 2, min: 3, pay: 16, rep: 2, days: 4,
  say: '「這封軍報送到別的分營，親手交給管事的。路上別拆。」', note: '交到目的地那一處分營，在那裡就算交差。',
  gen: (c) => ({ item: 'fq_letter', to: fqOther('dawn', null, c.r(3)).id, title: '送軍報' }) });

/* ---------- 天星商號 ---------- */
fqTpl('s_convoy', { f: 'star', n: '押貨', kind: 'carry', w: 2, min: 5, pay: 40, rep: 3, days: 4, need: 3,
  say: '「三箱貨押到那邊的分號，一箱都不能少。路上有人盯，自己小心。」', note: '先付押金，交貨時退。三箱一起交；換到野外的圖可能被劫道的盯上。',
  gen: (c) => ({ item: 'fq_cargo', to: fqOther('star', null, c.r(3)).id, dep: 20, ambush: 1, title: '押三箱貨' }) });
fqTpl('s_buy', { f: 'star', n: '收購缺貨', kind: 'give', w: 3, rep: 2, days: 3,
  say: '「這幾天缺這一樣，收的價比平常高一截。湊齊了送來。」',
  gen: (c) => { const [item, need] = c.pick([['hide', 3], ['ore_cu', 3], ['herb_zx', 5], ['meat', 5], ['salt', 4], ['ration', 4]].filter(([i]) => ITEMS[i]));
    return { item, need, pay: Math.round((SHL_DATA.PRICES.huiyao[item] || 3) * need * 2) + 6, title: `收購${ITEMS[item].n} ×${need}`, where: '湊齊了送回任何一家天星' }; } });
fqTpl('s_fake', { f: 'star', n: '查假貨', kind: 'at', mk: 'stall', w: 2, pay: 15, rep: 2, days: 2, act: '查貨', hrs: 1, prof: 'jian', foe: { hs: 2 },
  say: '「有人掛我們的金星封條賣次貨。去那攤看一看，記下貨從哪來。」', note: '到記號那裡查一小時。查的是黑水那條線上的貨。',
  gen: (c) => Object.assign(fqAt(c, [['wild', 83, 22, '灰窯市集'], ['guandao', 22, 40, '渡陰關市'], ['zhenxi', 73, 39, '鎮西東市'], ['zhennan', 70, 24, '鎮南商號門外']], 'stall'), { title: '查假貨' }),
  doneLine: '封條是仿的，貨從黑水那條線上來。回天星交差。' });
const fqDebt = (who) => [['好好講・2 小時・拿回八成', (q) => actRing(120, '講道理', () => { if (!passTime(120, {})) return; gainProf('shuo', 4); fqDone(q, `${who}答應先還八成。回去交差。`); })],
  ['嚇唬他・馬上・全數拿回、多 8 兩', (q) => { q.t.bonus = 8; lawDeed('extort', false); fqDone(q, `${who}抖著手把錢全掏了出來。`); }]];
fqTpl('s_debt', { f: 'star', n: '追爛賬', kind: 'at', mk: 'door', w: 2, pay: 18, rep: 2, days: 3, act: '討賬',
  say: '「賒了三個月，人還在，錢沒了。去他門口坐一坐。」', note: '好好講要兩小時；嚇唬他快，但算勒索。', pickText: '欠天星錢的那一家。門虛掩著，裡面有人。', pick: fqDebt('欠錢的'),
  gen: (c) => Object.assign(fqAt(c, [['wild', 69, 29, '灰窯鎮上'], ['zhenxi', 58, 52, '鎮西南城'], ['zhennan', 60, 44, '鎮南城裡'], ['zhenbei', 59, 44, '鎮北城中'], ['zhendong', 59, 47, '鎮東城中']], 'door'), { title: '追一筆爛賬' }) });
fqTpl('s_route', { f: 'star', n: '試新商路', kind: 'at', mk: 'stake', w: 1, min: 3, pay: 30, rep: 3, days: 5, act: '記路況', hrs: 0.5, prof: 'jiao',
  say: '「想開一條新路。你走一趟，到那頭釘個樁，回來說說路好不好走。」', note: '走到記號那裡記下路況。',
  gen: (c) => Object.assign(fqAt(c, [['xibei', 56, 40, '北郊荒地'], ['fuzhao', 56, 32, '腐骨沼淺水帶'], ['nanhuang', 56, 40, '南荒'], ['zhangze', 56, 40, '瘴澤']].filter(([m]) => MAPS[m]), 'stake'), { title: '試一條新商路', alts: null }),
  doneLine: '路況記下了。回天星交差。' });

/* ---------- 黑水盟：只碰貨、賬、消息 ---------- */
fqTpl('h_smuggle', { f: 'hs', n: '夾帶', kind: 'carry', w: 2, min: 3, pay: 35, rep: 3, days: 4, foe: { dawn: 1 },
  say: '「這一包帶到那邊的點。過城門被翻出來，你自己扛，盟裡不認。」', note: '包上有黑水的記號，城門查驗會被扣下。',
  gen: (c) => ({ item: 'fq_pkg', st: 'hs', to: fqOther('hs', null, c.r(3)).id, title: '夾帶一包貨' }) });
fqTpl('h_collect', { f: 'hs', n: '收賬', kind: 'at', mk: 'door', w: 3, pay: 20, rep: 2, days: 3, act: '收賬',
  say: '「水票到期了。好好講也行，嚇他也行，錢回來就行。」', note: '好好講要兩小時；嚇唬他快，但算勒索。', pickText: '欠黑水水票的那一家。門口白粉畫著一個圈。', pick: fqDebt('欠水票的'),
  gen: (c) => Object.assign(fqAt(c, [['guandao', 24, 59, '渡陰關後巷'], ['heishui', 56, 34, '黑水渡'], ['zhaoyao', 75, 65, '招搖後碼頭'], ['wild', 62, 8, '灰窯鎮北']], 'door'), { title: '收一筆賬' }) });
fqTpl('h_news', { f: 'hs', n: '探消息', kind: 'at', mk: 'tea', w: 2, pay: 15, rep: 2, days: 2, act: '坐著聽', hrs: 1, prof: 'tan', foe: { star: 1 },
  say: '「天星那邊這幾天要走什麼貨，坐在茶桌邊聽一聽。別問，聽就好。」', note: '到記號那裡坐一小時。',
  gen: (c) => Object.assign(fqAt(c, [['guandao', 72, 41, '官道驛站'], ['wild', 84, 25, '灰窯市集'], ['zhenxi', 82, 42, '鎮西東市'], ['zhennan', 89, 36, '鎮南東門外'], ['heishui', 91, 37, '天星水路碼頭']], 'tea'), { title: '探一個消息' }),
  doneLine: '聽到了天星下一批貨的日子。回黑水交差。' });
fqTpl('h_watch', { f: 'hs', n: '望風', kind: 'at', mk: 'lamp', w: 2, pay: 14, rep: 2, days: 2, act: '望風', hrs: 3,
  say: '「今晚鬼市開，巷口缺一雙眼睛。有巡的來，把燈壓低。」', note: '入夜（20:00 以後）到記號那裡站三小時。',
  gen: (c) => Object.assign(fqAt(c, [['guandao', 20, 57, '鬼市巷口'], ['heishui', 25, 15, '黑水渡鬼市口'], ['zhaoyao', 76, 66, '南山鬼市口']], 'lamp'), { night: 1, title: '替鬼市望風' }),
  doneLine: '一夜沒出事。回黑水交差。' });
fqTpl('h_move', { f: 'hs', n: '搬貨', kind: 'carry', mk: 'sacks', w: 2, pay: 18, rep: 2, days: 2, need: 2,
  say: '「兩袋貨，搬到那個點放下。有人問，就說是鹽。」', note: '貨袋帶著黑水的記號。放到記號那裡就算辦好，再回黑水交差。',
  gen: (c) => Object.assign(fqAt(c, [['guandao', 30, 50, '關前空地'], ['heishui', 18, 65, '黑水灘'], ['zhaoyao', 54, 68, '南灘'], ['wild', 14, 70, '枯骨獸徑']], 'sacks'), { item: 'fq_sack', st: 'hs', title: '搬兩袋貨' }),
  doneLine: '貨放下了。回黑水交差。' });

/* ---------- 事件 ---------- */
const FE_SHOP = { star: { wild: 'hy_market', guandao: 'dy_market', zhenxi: 'zx_market', zhennan: 'zn_s_star', zhenbei: 'zb_starshop', zhendong: 'zd_starshop', zhaoyao: 'zy_starshop' },
  hs: { guandao: 'gui_dy', heishui: 'hs2_ghost', zhaoyao: 'zy_ghost' } };
const feShop = (f, m) => (FE_SHOP[f] || {})[m] || null;
const feP = (v) => [O.FE_PROP, FE_PROP_V[v]], feG = (v) => [O.FE_GLOW, FE_GLOW_V[v]];
const feBusy = (ev, mins, label, fn) => actRing(mins, label, () => { if (!passTime(mins, { fat: 1 })) return log('被打斷了。', 'bad'); fn(); UI.refresh(); });
const LK = {
  sgt: { head: 'helmet', hair: '#2a2622', skin: 2, body: 'leather', cloth: '#6a4a2a', pants: '#3a2e24', hand: 'spear' },
  rec: { head: 'short', hair: '#3a3028', skin: 1, body: 'tunic', cloth: '#7a6a4a', pants: '#4a4038' },
  poor: { head: 'hat', hair: '#888', skin: 2, body: 'tunic', cloth: '#6a5a44', pants: '#3a3540' },
  poor2: { head: 'bun', hair: '#4a3a2a', skin: 1, body: 'robe', cloth: '#7a6a5a', trim: '#5a4a3a' },
  star: { head: 'hat', hair: '#3a3028', skin: 1, body: 'robe', cloth: '#3f5a7a', trim: '#d9b45a', hat: '#2a2733' },
  porter: { head: 'band', hair: '#222', skin: 3, body: 'bare', pants: '#3a3430' },
  hs: { head: 'hood', hair: '#222', skin: 2, body: 'tunic', cloth: '#24343c', pants: '#2a2622' }
};
// 破曉：募兵操演
feDef('fe_drill', { f: ['dawn'], n: '募兵操演', w: 2, days: 2, what: '破曉在營外募兵操演，教頭找人下場陪新兵練一回。', rumor: '破曉在招新兵，營外天天操演',
  at: { guandao: [78, 16], zhenxi: [26, 28], zhennan: [88, 29], zhenbei: [72, 48], zhendong: [29, 41] },
  props: [[-2, -1, ...feP('dummy')], [0, -1, ...feP('dummy')], [2, -1, ...feP('dummy')], [3, 1, ...feP('rack')]],
  crew: [['dsgt', -3, 1, { n: '破曉的教頭', role: '募兵操演', job: 'soldier', temper: 'frank', look: LK.sgt, lines: ['「腰沉下去！槍是推出去的，不是甩！」', '「誰來陪他們練一回？」', '「站好了再喘。」'] }],
    ['drec1', -1, 1, { n: '新兵', role: '募兵操演', job: 'soldier', temper: 'timid', look: LK.rec, lines: ['「手都磨破了。」', '「教頭說三天就能上牆。」'] }],
    ['drec2', 1, 1, { n: '新兵', role: '募兵操演', job: 'soldier', temper: 'frank', look: LK.rec, lines: ['「我家三兄弟，就我一個出來了。」', '「這槍比鋤頭沉。」'] }]],
  acts: (ev, e) => e.def.startsWith('fe_dsgt') ? [{ label: '下場練一回', extra: '2 小時・長兵熟練・破曉聲望 +1', fn: (ev) => { feBusy(ev, 120, '操練', () => { gainProf('qiang', 8); gainProf('dun', 4); fqRepAdd('dawn', 1, '陪新兵操練'); ev.res = 'help'; log('你陪新兵練了一回，教頭點了點頭。', 'good'); }); return ''; } }] : [],
  end: (ev) => ({ line: `${feMapN(ev.m)}的募兵操演收了。新兵這三天在營外站崗。`, fx: [{ k: 'guard', f: 'dawn', m: ev.m, days: 3 }] }) });
// 破曉：營外來了一批難民
const feFood = () => P.inv.filter(it => ITEMS[it.id] && ITEMS[it.id].t === 'food' && !it.st).reduce((s, it) => s + it.n, 0);
function feGiveFood(n) { for (const it of P.inv.slice()) { if (n <= 0) break; if (!ITEMS[it.id] || ITEMS[it.id].t !== 'food' || it.st) continue; const k = Math.min(n, it.n); n -= k; removeItem(P.inv.indexOf(it), k); } }
feDef('fe_refugee', { f: ['dawn'], n: '難民安置', w: 2, days: 3, what: '營外來了一批逃荒的人，破曉的兵在搭棚安置，缺人手也缺吃的。', rumor: '營外來了一批逃荒的人',
  at: { guandao: [72, 22], zhenbei: [62, 48], zhennan: [89, 38] },
  props: [[-2, -1, ...feP('tent')], [2, -1, ...feP('tent')], [0, 1, ...feP('pot')]],
  crew: [['dref', 0, 2, { n: '管安置的兵', role: '難民安置', job: 'soldier', temper: 'mild', look: LK.sgt, lines: ['「先搭棚，再分粥。」', '「人多，鍋少。」'] }],
    ['dref1', -3, 0, { n: '逃荒的老漢', role: '難民', job: 'drifter', temper: 'mild', look: LK.poor, lines: ['「地旱了兩年，種不出東西。」', '「有口熱的就好。」'] }],
    ['dref2', 3, 0, { n: '逃荒的婦人', role: '難民', job: 'drifter', temper: 'timid', look: LK.poor2, lines: ['「走了半個月了。」', '「破曉的人肯收，就留下。」'] }]],
  acts: (ev, e) => e.def.startsWith('fe_dref_') ? [
    { label: '送三份吃的', extra: feFood() >= 3 ? '破曉聲望 +2' : '身上吃的不到三份', dis: feFood() < 3, fn: (ev) => { feGiveFood(3); fqRepAdd('dawn', 2, '送吃的給難民'); ev.res = 'help'; return '「好，這鍋能多分三碗。」'; } },
    { label: '幫著搭棚', extra: '1 小時・破曉聲望 +1', fn: (ev) => { feBusy(ev, 60, '搭棚', () => { fqRepAdd('dawn', 1, '幫難民搭棚'); ev.res = 'help'; log('棚搭起來了，老人家坐進去歇腳。', 'good'); }); return ''; } }] : [],
  end: (ev) => ev.res ? { line: `${feMapN(ev.m)}的難民安頓下來了，幾個年輕的留在營裡幫忙站崗。`, fx: [{ k: 'guard', f: 'dawn', m: ev.m, days: 3 }] }
    : { line: `${feMapN(ev.m)}的難民往別處去了，沿路把糧買得貴了一成。`, fx: feShop('star', ev.m) ? [{ k: 'price', shop: feShop('star', ev.m), mult: 1.1, days: 3 }] : [] } });
// 天星：商隊進城特賣三天
feDef('fe_caravan', { f: ['star'], n: '商隊進城', w: 2, days: 3, what: '天星的大商隊進城了，分號特賣三天，管事在找人卸貨。', rumor: '天星的大商隊到了，分號在特賣',
  at: { wild: [79, 23], guandao: [66, 43], zhenxi: [76, 40], zhennan: [76, 9], zhaoyao: [61, 54] },
  props: [[-2, -1, ...feP('wagon')], [1, -1, ...feP('wagon')], [3, 0, ...feP('crate')]],
  crew: [['scar', -1, 1, { n: '天星商隊的管事', role: '商隊進城', temper: 'stingy', look: LK.star, lines: ['「卸貨要快，貨要輕放。」', '「特賣三天，晚來就沒了。」'] }],
    ['spor', 2, 1, { n: '腳夫', role: '商隊進城', job: 'miner', temper: 'frank', look: LK.porter, lines: ['「這箱比上一箱沉。」', '「卸完了有酒喝。」'] }]],
  start: (ev) => (feShop('star', ev.m) ? [{ k: 'price', shop: feShop('star', ev.m), mult: 0.85 }] : []),
  acts: (ev, e) => e.def.startsWith('fe_scar') && !ev.st.did ? [{ label: '幫著卸貨', extra: '2 小時・12 兩・天星聲望 +1', fn: (ev) => { feBusy(ev, 120, '卸貨', () => { ev.st.did = 1; P.gold += 12; fqRepAdd('star', 1, '幫商隊卸貨'); log('貨卸完了，管事數了 12 兩給你。', 'good'); }); return ''; } }] : [],
  end: (ev) => ({ line: `${feMapN(ev.m)}的天星商隊走了，分號架上留下幾張好皮子。`, fx: feShop('star', ev.m) ? [{ k: 'stock', shop: feShop('star', ev.m), id: 'hide_fine', n: 2, days: 3 }] : [] }) });
// 天星：貨棧失火
const FE_FIRE_CR = [2, 3, 4];
feDef('fe_fire', { f: ['star'], n: '貨棧失火', w: 1, days: 1, what: '天星的貨棧起火了，夥計在喊人幫忙把貨搶出來。', rumor: '天星的貨棧著了火',
  at: { zhaoyao: [61, 54], zhenbei: [50, 52], guandao: [66, 43], heishui: [90, 41] },
  props: (ev) => [[-2, -1, ...feG('fire')], [1, -2, ...feG('fire')]].concat(FE_FIRE_CR.map((i, j) => ((ev.st.cr || 0) >> j & 1 ? null : [-1 + j * 2, 1, ...feP('crate')]))),
  crew: [['sfire', -3, 2, { n: '天星的夥計', role: '貨棧失火', temper: 'timid', look: LK.star, lines: ['「貨！先搶貨！」', '「水！誰去提水！」'] }]],
  hint: (ev, i) => (FE_FIRE_CR.includes(i) ? { how: '撞上去', act: '搶救貨箱', t: '20 分鐘', st: '天星的貨，火快燒過來了', off: false } : { how: '', act: '看看', t: '', st: '火燒得正旺，靠不過去', off: true }),
  use: (ev, i, x, y) => {
    const j = FE_FIRE_CR.indexOf(i); if (j < 0) return UI.info('火', '火燒得正旺，靠不過去。');
    const done = (kept) => { ev.st.cr = (ev.st.cr || 0) | (1 << j); if (kept) ev.st.saved = (ev.st.saved || 0) + 1; if (ev.st.cr === 7) feEnd(ev, ev.st.saved >= 2 ? 'help' : 'mess'); UI.refresh(); };
    UI.choice('冒煙的貨箱', '箱角已經燒黑了。', [['搶出來・20 分鐘・5 兩・天星聲望 +1', () => feBusy(ev, 20, '搶救', () => { P.gold += 5; fqRepAdd('star', 1, '搶救貨箱'); done(1); })],
      ['趁亂摸走・天星聲望 −3', () => { addItem('salt', 3, 'star'); fqRepAdd('star', -3, '趁亂摸了天星的貨'); lawDeed('steal', false); log('你抱起一箱就往暗處走。', 'crime'); done(0); }]]);
  },
  end: (ev) => (ev.res === 'help' ? { line: `${feMapN(ev.m)}天星貨棧的火滅了，貨多半搶了出來。` }
    : { line: `${feMapN(ev.m)}天星貨棧燒掉了一批貨，這幾天東西貴了一成半。`, fx: feShop('star', ev.m) ? [{ k: 'price', shop: feShop('star', ev.m), mult: 1.15, days: 4 }] : [] }) });
// 黑水：鬼市加開一夜
const feNight = () => hour() >= 20 || hour() < 4;
feDef('fe_ghost', { f: ['hs'], n: '鬼市加開', w: 1, days: 1, what: '黑水的鬼市今晚加開一夜，貨比平常便宜一成，巷口缺人望風。', rumor: '鬼市今晚加開一夜',
  at: { guandao: [32, 56], heishui: [27, 18], zhaoyao: [83, 68] },
  props: [[-2, 0, ...feP('mat')], [2, 0, ...feP('mat')], [-3, -1, ...feG('lamp')], [3, -1, ...feG('lamp')]],
  crew: [['hlook', 0, 2, { n: '黑水的望風人', role: '鬼市加開', temper: 'quiet', look: LK.hs, lines: ['「今晚貨多。」', '「巡的來了，燈就滅。」'] }]],
  start: (ev) => (feShop('hs', ev.m) ? [{ k: 'price', shop: feShop('hs', ev.m), mult: 0.9 }] : []),
  acts: (ev) => [
    { label: '替他們望風', extra: feNight() ? '3 小時・10 兩・黑水聲望 +2' : '入夜（20:00 以後）才開', dis: !feNight() || ev.st.did, fn: (ev) => { feBusy(ev, 180, '望風', () => { ev.st.did = 1; P.gold += 10; fqRepAdd('hs', 2, '替鬼市望風'); log('一夜沒出事，望風人塞了 10 兩給你。', 'good'); }); return ''; } },
    { label: '去報官', extra: '破曉聲望 +2・黑水聲望 −4', cls: 'danger', fn: (ev) => { fqRepAdd('dawn', 2, '報了鬼市'); fqRepAdd('hs', -4, '報了官'); feEnd(ev, 'report'); return '「……你記住了。」'; } }],
  end: (ev) => (ev.res === 'report' ? { line: `${feMapN(ev.m)}的鬼市被官兵掃了，破曉這幾天在巷口加了崗。`, fx: [{ k: 'guard', f: 'dawn', m: ev.m, days: 4 }] }
    : { line: `${feMapN(ev.m)}的鬼市收了，天亮前人散得乾乾淨淨。` }) });
// 兩家對上：天星與黑水搶同一批貨
const FE_SIDE = { star: '天星', hs: '黑水' };
feDef('fe_grab', { f: ['star', 'hs'], n: '兩家搶貨', w: 2, days: 2, what: '一批沒人認的貨卡在路邊，天星和黑水都說是自己的，兩邊的人都不肯走。', rumor: '天星跟黑水為一批貨槓上了',
  at: { guandao: [66, 43], zhaoyao: [59, 30], wild: [79, 23] },
  props: [[0, -1, ...feP('cargo')]],
  crew: [['gstar', -2, 1, { n: '天星的夥計', role: '兩家搶貨', temper: 'proud', look: LK.star, lines: ['「貨單上寫的是天星。」', '「我們等官府來斷。」'] }],
    ['ghs', 2, 1, { n: '黑水的腳夫', role: '兩家搶貨', job: 'miner', temper: 'hot', look: LK.porter, lines: ['「貨在我們手上三天了。」', '「誰先伸手，誰先挨打。」'] }]],
  acts: (ev) => [
    { label: '幫天星', extra: '天星聲望 +3・黑水聲望 −3', fn: (ev) => { fqRepAdd('star', 3, '搶貨時站天星'); fqRepAdd('hs', -3, '搶貨時站天星'); feEnd(ev, 'star'); return '「好！貨歸天星。」'; } },
    { label: '幫黑水', extra: '黑水聲望 +3・天星聲望 −3', fn: (ev) => { fqRepAdd('hs', 3, '搶貨時站黑水'); fqRepAdd('star', -3, '搶貨時站黑水'); feEnd(ev, 'hs'); return '「夠意思。貨扛走。」'; } },
    { label: '說和', extra: P.gold >= 30 ? '墊 30 兩茶錢・兩家聲望各 +1' : '要墊 30 兩茶錢，銀兩不夠', dis: P.gold < 30, fn: (ev) => { P.gold -= 30; fqRepAdd('star', 1, '說和'); fqRepAdd('hs', 1, '說和'); feEnd(ev, 'peace'); return '「一家一半，茶錢有人出了，散了吧。」'; } }],
  end: (ev) => {
    const w = ev.res === 'star' || ev.res === 'hs' ? ev.res : ev.res === 'peace' ? null : (wr('fe:grab', ev.d0, 0) < 0.5 ? 'star' : 'hs'), l = w && (w === 'star' ? 'hs' : 'star'), fx = [];
    if (w && feShop(w, ev.m)) fx.push({ k: 'price', shop: feShop(w, ev.m), mult: 0.9, days: 3 });
    if (l && feShop(l, ev.m)) fx.push({ k: 'price', shop: feShop(l, ev.m), mult: 1.1, days: 3 });
    return { line: w ? `${feMapN(ev.m)}那批貨歸了${FE_SIDE[w]}。${FE_SIDE[w]}這幾天賣得便宜，${FE_SIDE[l]}賣得貴。` : `${feMapN(ev.m)}那批貨一家一半，兩邊都散了。`, fx };
  } });
