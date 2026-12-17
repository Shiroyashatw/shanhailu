'use strict';
/* 第 39 批 9K 南山的勢：朱雀軍（鎮南城）、炎祝部（炎州火山祝壇）、射日宗（甘淵射日崖）、招搖的天星貨棧與南山鬼市。
 * 每家：樣子（9C 的門面＋一件大件地標＋地上的點綴＋一段定時的事）、差事牌與樣板（9B 的底）、事件（9B 的底）。圖在 art_fach_nanshan.js。
 * 現成的固定差事改掛到差事牌（原來給差事的人頭上只留一句「改到差事牌」；做到一半的舊差事照舊做完）：
 *   朱雀：夜市巡街（S.zn.q1）、押赤銅（q2）、試射（q3）、猾褢（q4）；炎祝：護送祝火（S.yzu.esc）；射日：巡崖射鵰（S.gy2.pat）、替弓房找料（S.gy2.mat）。
 *   掛上牌的差事照舊用原來的玩法（扒手、勸架、試射台、火種燈），做完回差事牌交差；原來的工錢不再另給。
 * 定時的事（不是事件，每天照時辰）：朱雀營 20:00 試炮（試射場一團火光、全城訊息列一句）、炎祝 06:00 火卜（火色定今天炎州一個小好處或小壞處，寫在火卜牌上）、
 *   射日 05:00 迎日（全宗上觀日台，05:30 宗主射第一箭）。人照時辰走過去（anchorOf 包一層），玩家在旁邊看得到人與話。
 * 存檔 S.nk = { boom 試過炮的那天, sun 迎過日的那天, bu 說過火卜的那天 }（缺了補）；火卜的火色照世界種子與日子擲，不存。
 * 測試鉤：window.NK_BU（固定今天的火色 0–3）。 */
const nkS = () => { if (!S.nk) S.nk = {}; return Object.assign(S.nk, Object.assign({ boom: -1, sun: -1, bu: -1 }, S.nk)); };

/* ---------- 勢力、物品 ---------- */
fqFac('sheri', { n: '射日宗（天工盟）', ic: FAC.tiangong ? FAC.tiangong.ic : 'ui_rep', rep: () => repOf('tiangong'), add: (n, why) => facRep('tiangong', n, why) });   // 射日宗的聲望記在天工盟
Object.assign(ITEMS, {
  nk_powder: { n: '火藥桶', t: 'quest', v: 0, w: 3, ic: 'zn_bomb', desc: '朱雀營封了火漆的小火藥桶。離火遠一點，送到指定的地方交給朱雀的人。' },
  nk_firepot: { n: '祝火盆', t: 'quest', v: 0, w: 2, ic: 'yzu_ember', desc: '炎祝部分出來的一盆祝火，蓋著銅蓋，底下墊著黑炭。送到村裡的火塘倒進去。' },
  nk_arrows: { n: '一捆白羽箭', t: 'quest', v: 0, w: 2, ic: 'gy2_arrow', desc: '射日宗弓房紮好的一捆白羽箭，五十支，箭桿上烙著日輪。朱雀營訂的。' }
});

/* ---------- 差事牌 ---------- */
const NK_ZQ = { board: [53, 61], pillar: [51, 61], torch: [[54, 63], [54, 67], [54, 71], [54, 75], [59, 64], [59, 66], [59, 71], [59, 73]], rack: [[52, 64], [52, 66]], scorch: ZN2_TARGETS, boom: [40, 70] };
const NK_YZ = { board: [82, 34], col: [81, 36], bu: [78, 38] };
const NK_SR = { board: [62, 13] };
fqBoard('fq_zq_camp', { f: 'zhuque', m: 'zhennan', x: NK_ZQ.board[0], y: NK_ZQ.board[1], n: '朱雀營門口的差事牌' });
fqBoard('fq_zq_yguard', { f: 'zhuque', m: 'yanzhou', who: 'zn_yguard', n: '火口西關' });
fqBoard('fq_zq_zytax', { f: 'zhuque', m: 'zhaoyao', who: 'zy_tax', n: '招搖稅關' });
fqBoard('fq_yz_hall', { f: 'yanzhu', m: 'yanzhou', x: NK_YZ.board[0], y: NK_YZ.board[1], n: '祝火大殿前的差事牌' });
fqBoard('fq_sr_hall', { f: 'sheri', m: 'ganyuan', x: NK_SR.board[0], y: NK_SR.board[1], n: '射日大殿前的差事牌' });
const nkQ = (id) => fqAll().find(q => q.fq === id) || null;   // 某一種掛牌的差事（接了的）

/* ---------- 朱雀軍：改掛的四件（巡街、押銅、試射、猾褢）＋押火藥、查私硝、夜守城樓 ---------- */
fqTpl('zq_patrol', { f: 'zhuque', n: '夜市巡街', kind: 'at', mk: 'lamp', w: 3, pay: 12, rep: 3, days: 2, act: '巡街', hrs: 1,
  say: '「今晚人多。在夜市裡走兩圈：扒手有兩個生面孔，你走近了就看得出來；哪裡吵起來了去勸開。」', note: '夜市（18:00 起）抓一個扒手、勸一場架。記號在夜市街口。',
  gen: () => ({ at: { m: 'zhennan', x: 56, y: 45, n: '夜市街口' }, title: '夜市巡街' }),
  took(q) { const st = znS(), b = ZN2_BRAWL_AT[znNight() % ZN2_BRAWL_AT.length]; st.q1 = { st: 'on', n: znNight(), pp: 0, brawl: 0, bx: b[0], by: b[1], fq: q.id }; znBrawlSync(); },
  use(q) { const p = znS().q1; log(`夜市巡街：扒手 ${p ? p.pp || 0 : 0}／1、勸架 ${p && p.brawl ? 1 : 0}／1。夜市 18:00 開，在攤子間走動，看見了就上去。`, 'sys'); },
  tfin(q) { Object.assign(znS().q1, { pp: 1, brawl: 1 }); nkTick(); } });
fqTpl('zq_copper', { f: 'zhuque', n: '押赤銅', kind: 'carry', w: 2, pay: 16, rep: 3, days: 3, foe: { yanzhu: 1 }, ambush: 1,
  say: '「這箱赤銅是炎州營的稅銅，要送回火口西關入帳。東門出去往東，約六個時辰。祝部的人看見會擺臉色，不用理。」', note: '交給火口西關的守關兵。換到野外的圖可能被劫道的盯上。',
  gen: () => ({ item: 'zn_box', to: 'fq_zq_yguard', ambush: 1, title: '押一箱赤銅到火口西關' }) });
fqTpl('zq_fire', { f: 'zhuque', n: '試射', kind: 'at', mk: 'post', w: 2, pay: 8, rep: 2, days: 1, act: '試射',
  say: '「新配的一批火藥。試射台在營西，靶分近、中、遠。近的少放藥，中的放一半，遠的放滿。三發。」', note: '撞試射台（或記號）一發一發打；中一發多 4 兩。',
  gen: () => ({ at: { m: 'zhennan', x: ZN2_LAUNCH[0] + 1, y: ZN2_LAUNCH[1] + 1, n: '試射台' }, title: '替火器監試射' }),
  took(q) { const f = znF('range'); znS().q3 = { st: 'on', i: 0, hits: 0, d: f ? f.slice(0, 3) : [ri(0, 2), ri(0, 2), ri(0, 2)], fq: q.id }; },
  use(q) { const p = znS().q3; if (p && p.st === 'on') znShot(p.i); },
  tfin(q) { Object.assign(znS().q3, { st: 'done', hits: 2 }); nkTick(); } });
fqTpl('zq_hua', { f: 'zhuque', n: '猾褢', kind: 'kill', w: 1, pay: 14, rep: 2, days: 3, gift: ['zn_candy', 3],
  say: '「成山村的人又來報：夜裡梯田邊有東西刨土，像人，背上一溜豬鬃。見了牠就要徵夫，營裡不想徵。西南紅土坡的洞。」', note: '打倒猾褢就算。成山村的人會塞幾塊桂花糖。',
  gen: () => ({ foes: ['zn_huahuai'], m: 'zhennan', title: '打掉紅土坡的猾褢', go: fqLairGo('zhennan', 'zn_huahuai'), where: '鎮南・紅土坡的洞' }), doneLine: '猾褢倒下了。回朱雀營交差。' });
fqTpl('zq_powder', { f: 'zhuque', n: '押火藥', kind: 'carry', w: 2, min: 5, pay: 22, rep: 3, days: 3, foe: { yanzhu: 1 },
  say: '「兩桶火藥送到招搖稅關，雷伍長那邊的響炮用完了。路上別抽菸，也別讓祝部的人碰。」', note: '交給招搖稅關的伍長。換到野外的圖可能被劫道的盯上。',
  gen: () => ({ item: 'nk_powder', need: 2, to: 'fq_zq_zytax', ambush: 1, title: '押兩桶火藥到招搖稅關' }) });
fqTpl('zq_niter', { f: 'zhuque', n: '查私硝', kind: 'at', mk: 'stall', w: 2, pay: 15, rep: 2, days: 2, act: '查私硝', hrs: 1, prof: 'jian', foe: { hs: 1 },
  say: '「有人私賣硝石，配得出火藥的東西不許私賣。去那攤看看，查出來就扣下。」', note: '到記號那裡查一小時。私硝多半走黑水那條線。',
  gen: (c) => Object.assign(fqAt(c, [['zhennan', 69, 48, '夜市雜貨攤'], ['zhaoyao', 84, 52, '招搖魚市'], ['yanzhou', 56, 30, '炎州街上']], 'stall'), { title: '查私硝' }),
  doneLine: '扣下一包私硝，賣的人說是黑水的貨。回朱雀交差。' });
fqTpl('zq_wall', { f: 'zhuque', n: '夜守城樓', kind: 'at', mk: 'post', w: 2, pay: 16, rep: 2, days: 2, act: '守城樓', dawnEnd: 1, prof: 'ying', fat: 2,
  say: '「南門城樓今晚缺一個。看著南邊的路，招搖那頭上來的火光都記下。」', note: '入夜（20:00 以後）到南門城樓下，守到 05:00。',
  gen: () => ({ at: { m: 'zhennan', x: 53, y: 59, n: '南門城樓下' }, night: 1, title: '夜守南門城樓' }), doneLine: '天亮了，城樓守完。回朱雀交差。' });

/* ---------- 炎祝部：護送祝火（改掛）、採火山硫、請一盆火到村裡、抄火卜辭 ---------- */
fqTpl('yz_ember', { f: 'yanzhu', n: '護送祝火', kind: 'at', mk: 'lamp', w: 3, pay: 12, rep: 3, days: 1, act: '倒火種',
  say: '「大殿的祝火分一盞火種，送到記號那裡。灰落多了火就悶，記得添炭、躲棚子。」', note: '接下就拿到火種燈；路上落灰壓火，背包裡點黑炭添火。火滅了就算沒辦成。出了炎州火就滅。',
  gen: (c) => { const [x, y, n, to] = c.pick([[68, 36, '鎮上的祝火台', 'tai'], [39, 62, '基山村的火塘', 'cun']]); return { at: { m: 'yanzhou', x, y, n }, to2: to, title: `護送祝火到${n}` }; },
  took(q) { const s = yzuS(); s.esc = { to: q.t.to2, f: 100, warn: 0, fq: q.id }; takeItems('yzu_ember', 9); addItem('yzu_ember', 1); log(`司火夾出一塊紅炭放進銅燈：「送到${YZU_DEST[q.t.to2][0]}。」`, 'sys'); },
  use(q) { nkEmberArrive(q.t.to2); },
  tfin(q) { nkEmberArrive(q.t.to2); } });
fqTpl('yz_sulfur', { f: 'yanzhu', n: '採火山硫', kind: 'give', w: 2, pay: 14, rep: 2, days: 3,
  say: '「藏火窟的硫磺見底了。噴氣孔邊刮得到，臭，但祝火要它。」', note: '赤銅礦場、祝融山的噴氣孔邊採得到硫磺。湊齊了送回大殿前的差事牌。',
  gen: () => ({ item: 'yzu_sulfur', need: 4, title: '採四份硫磺', where: '赤銅礦場、祝融山的噴氣孔' }) });
fqTpl('yz_pot', { f: 'yanzhu', n: '請一盆火', kind: 'carry', mk: 'sacks', w: 2, min: 3, pay: 20, rep: 3, days: 4, foe: { zhuque: 1 },
  say: '「那個村的火塘冷了三天，派人來請一盆祝火。蓋子別掀，到了倒進火塘。」', note: '帶著祝火盆走到記號那裡（村裡的火塘邊）倒進去，再回炎祝交差。朱雀軍不喜歡祝部的火往外送。',
  gen: (c) => Object.assign(fqAt(c, [['zhennan', 97, 36, '成山村的火塘'], ['zhaoyao', 78, 17, '長右村的灶'], ['qingqiu', 88, 40, '堂庭村的火塘'], ['yanzhou', 41, 61, '基山村的火塘']].filter(([m]) => MAPS[m]), 'sacks'), { item: 'nk_firepot', alts: null, title: '請一盆祝火到村裡' }),
  doneLine: '火塘「呼」地一聲燒起來了。回炎祝交差。' });
fqTpl('yz_copy', { f: 'yanzhu', n: '抄火卜辭', kind: 'at', mk: 'tea', w: 2, pay: 10, rep: 2, days: 2, act: '抄卜辭', hrs: 2, fat: 2,
  say: '「卜祝一年燒的骨頭，裂紋都要抄進冊子。坐在火卜台邊抄兩個時辰，字寫正。」', note: '到火卜台邊的記號坐兩小時。',
  gen: () => ({ at: { m: 'yanzhou', x: 82, y: 40, n: '火卜台邊' }, title: '抄火卜辭' }), doneLine: '一冊卜辭抄完了，墨還沒乾。回炎祝交差。' });

/* ---------- 射日宗：送箭到朱雀營、找當季的弓材（改掛找料）、試新弓、獵一隻指定的鳥（改掛巡崖） ---------- */
fqTpl('sr_arrows', { f: 'sheri', n: '送箭到朱雀營', kind: 'carry', w: 2, min: 3, pay: 24, rep: 3, days: 5, foe: { yanzhu: 1 },
  say: '「朱雀營訂了一捆白羽箭。送到鎮南城南門外的營門口，交給差事牌那邊的人就算。」', note: '在朱雀營門口的差事牌交。炎祝部跟射日宗有十日的仇，看見了不高興。',
  gen: () => ({ item: 'nk_arrows', to: 'fq_zq_camp', title: '送一捆白羽箭到朱雀營' }) });
fqTpl('sr_mat', { f: 'sheri', n: '找當季的弓材', kind: 'give', w: 2, pay: 14, rep: 2, days: 3,
  say: '「弓房這一季缺的料，湊齊了送來。不是這一季的料，膠不黏、角會裂。」', note: '湊齊了送回射日大殿前的差事牌。',
  gen: () => { const [item, need] = gy2MatToday(); return { item, need, title: `找弓材：${ITEMS[item].n} ×${need}`, where: '弓戶村、甘淵一帶' }; } });
fqTpl('sr_bow', { f: 'sheri', n: '試新弓', kind: 'at', mk: 'post', w: 2, pay: 10, rep: 2, days: 2, act: '試弓', hrs: .5,
  say: '「弓房新上的一張弓，弦還沒走順。到箭場射位樁射三箭，記下中了幾箭。中得多，弓房多給。」', note: '到箭場射位樁邊的記號，射三箭（半小時）。中一箭多 4 兩。',
  pickText: '新弓的弦繃得很緊，箭靶在三十步外。', pick: [['射三箭・半小時', (q) => nkTryBow(q)]],
  gen: () => ({ at: { m: 'ganyuan', x: 56, y: 54, n: '箭場射位樁' }, title: '試新弓' }) });
fqTpl('sr_bird', { f: 'sheri', n: '獵一隻指定的鳥', kind: 'kill', w: 2, pay: 16, rep: 3, days: 3, gift: ['gy2_arrow', 3],
  say: '「崖上這一季又有偷雛的。不用多，射下指定的那一種一隻，羽毛帶回來做箭。」', note: '打倒一隻指定的鳥就算。',
  gen: (c) => { const [m, foe] = c.pick([['ganyuan', 'gy2_diao'], ['ganyuan', 'gy2_quru']].filter(([m, f]) => FOE[f])); return { foes: [foe], m, title: `射下一隻${FOE[foe].name}`, go: fqLairGo(m, foe), where: `${MAPS[m].name}・${FOE[foe].name}` }; },
  doneLine: '鳥射下來了，羽毛收好。回射日宗交差。' });
function nkTryBow(q) {
  actRing(30, '試弓', () => {
    if (!passTime(30, { fat: 1 })) return log('被打斷了。', 'bad');
    const p = Math.min(.85, .35 + profLv('gong') * .02); let n = 0; for (let i = 0; i < 3; i++) if (rnd() < p) n++;
    q.t.bonus = n * 4; gainProf('gong', 4);
    fqDone(q, `三箭中了 ${n} 箭。${n >= 2 ? '新弓的弦走順了。' : '弦還有點澀。'}回射日宗交差。`);
  });
}

/* ---------- 改掛的接線：舊玩法做完 → 差事辦好；原來給差事的人只說「改到差事牌」 ---------- */
function nkEmberArrive(to) {
  const s = yzuS(), E = s.esc; if (!E || !E.fq || E.to !== to) return false;
  const q = fqAll().find(x => x.id === E.fq); s.esc = null; takeItems('yzu_ember', 9); s.last = 'esc_ok';
  if (q) { if (E.f >= 60) q.t.bonus = 5; fqDone(q, `你把火種倒進${YZU_DEST[to][0]}，火「呼」地一聲竄起來。回炎祝交差${E.f >= 60 ? '（火還旺，多給 5 兩）' : ''}。`); }
  return true;
}
{ const A0 = yzuEscArrive; yzuEscArrive = function (to) { const E = S.yzu && S.yzu.esc; return E && E.fq ? nkEmberArrive(to) : A0.apply(this, arguments); }; }
{ const F0 = yzuEscFail; yzuEscFail = function (why) { const E = S.yzu && S.yzu.esc; if (!E || !E.fq) return F0.apply(this, arguments);
  const q = fqAll().find(x => x.id === E.fq); S.yzu.esc = null; takeItems('yzu_ember', 9); S.yzu.last = 'esc_fail'; log(why, 'bad'); if (q) fqFail(q, '火種滅了'); UI.refresh(); }; }
function nkTick() {
  if (!S || !S.quests) return;
  const st = S.zn;
  const qp = nkQ('zq_patrol'), p = st && st.q1;
  if (qp && !qp.ok) {
    if (!p || p.fq !== qp.id) qp.t.lost = 1;
    else if (p.pp >= 1 && p.brawl) { p.st = 'paid'; fqDone(qp, '扒手抓了、架也勸了，夜市安生了。回朱雀營交差。'); }
    else if (p.n !== znNight()) { const b = ZN2_BRAWL_AT[znNight() % ZN2_BRAWL_AT.length]; Object.assign(p, { n: znNight(), brawl: 0, bx: b[0], by: b[1] }); }   // 一夜沒巡完：下一夜接著巡
  }
  const qf = nkQ('zq_fire'), f = st && st.q3;
  if (qf && !qf.ok && f && f.fq === qf.id && f.st === 'done') {
    qf.t.bonus = ZNC.fire.hit * f.hits; st.q3 = null; for (const [x, y] of ZN2_TARGETS) if (OVAR[K(x, y)]) OVAR[K(x, y)] = 0;
    fqDone(qf, `三發打完，中了 ${f.hits} 發。回朱雀營交差。`);
  }
}
{ const M0 = mapTick; mapTick = function (o) { M0(o); if (S && S.t % 5 === 0) nkTick(); }; }
// 舊的人頭上那顆鈕：沒有做到一半的舊差事就改成一句指路（灰的）
const NK_MOVED = {
  zn_shiling: ['zn_q1', '夜市巡街', '朱雀營門口的差事牌', () => { const q = S.zn && S.zn.q1; return q && q.st === 'on' && !q.fq && q.n === znNight(); }],
  zn_xiaowei: ['zn_q2', '押赤銅', '朱雀營門口的差事牌', () => { const q = S.zn && S.zn.q2; return q && q.st === 'on'; }],
  zn_huoqi: ['zn_q3', '試射', '朱雀營門口的差事牌', () => { const q = S.zn && S.zn.q3; return q && !q.fq && (q.st === 'on' || q.st === 'done'); }],
  zn_farmer: ['zn_q4', '田邊的東西', '朱雀營門口的差事牌', () => { const q = S.zn && S.zn.q4; return q && q.st !== 'done'; }],
  yzu_sihuo: ['yzu_esc', '護送祝火', '大殿前的差事牌', () => { const E = S.yzu && S.yzu.esc; return E && !E.fq; }],
  gy2_disc: ['gy2_pat', '巡崖射鵰', '射日大殿前的差事牌', () => { const p = S.gy2 && S.gy2.pat; return p && p.d === day() && !p.got; }],
  gy2_bowyer: ['gy2_mat', '找弓材', '射日大殿前的差事牌', () => false]
};
{ const to0 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = to0(e, sub, atk), M = e && NK_MOVED[e.def]; if (!M || sub) return o;
  const i = o.findIndex(x => x.act === M[0]); if (i < 0 || M[3]()) return o;
  o[i] = { act: M[0], label: M[1], extra: `改到${M[2]}`, dis: true }; return o;
}; }

/* ---------- 朱雀軍的事件：火藥庫走水、夜市大比 ---------- */
const NK_LK = {
  zq: { head: 'helmet', hair: '#2a2622', skin: 2, body: 'armor', cloth: '#b5382c', trim: '#f2c04a', pants: '#3a2e24', hand: 'spear' },
  zq2: { head: 'band', hat: '#b5382c', hair: '#222', skin: 2, body: 'leather', cloth: '#8a3a2a', pants: '#3a2e24' },
  zhu: { head: 'hood', hair: '#2a2420', skin: 2, body: 'robe', cloth: '#2a1a1a', trim: '#e07a2a', hand: 'staff' },
  sr: { head: 'topknot', hair: '#2a2420', skin: 1, body: 'short', cloth: '#f0e6c8', trim: '#c84a2a', pants: '#5a5048', back: 'bow' },
  star: { head: 'hat', hair: '#3a3028', skin: 1, body: 'robe', cloth: '#3f5a7a', trim: '#d9b45a', hat: '#2a2733' },
  porter: { head: 'band', hair: '#222', skin: 3, body: 'bare', pants: '#3a3430' },
  hs: { head: 'hood', hair: '#222', skin: 2, body: 'tunic', cloth: '#24343c', pants: '#2a2622' },
  boy: { head: 'short', hair: '#2a2420', skin: 2, body: 'tunic', cloth: '#7a6a4a', pants: '#4a4038' }
};
Object.assign(FE_GUARD, {
  zhuque: { n: '朱雀的哨兵', role: '朱雀・加崗', look: NK_LK.zq, lines: ['「這幾天加了崗。」', '「火器庫那邊別靠近。」', '「走你的路。」'] },
  yanzhu: { n: '守火的祝者', role: '炎祝・守火', look: NK_LK.zhu, lines: ['「祝火不能滅。」', '「灰大，蒙上口鼻。」'] },
  sheri: { n: '射日宗的弟子', role: '射日・巡崖', look: NK_LK.sr, lines: ['「這幾天宗裡加了巡。」', '「崖邊風大，站穩。」'] }
});
const nkCrew = (e, r) => e.def.startsWith('fe_' + r + '_');
feDef('fe_nk_arsenal', { f: ['zhuque'], n: '火藥庫走水', w: 1, days: 1, what: '朱雀營火器庫外的火藥堆走水了，兵在喊人搶火藥。', rumor: '朱雀營的火藥庫走水了',
  at: { zhennan: [73, 66] },
  props: [[-3, 0, ...feG('fire')], [3, 0, ...feG('fire')], [-1, -1, ...feP('crate')], [1, -1, ...feP('crate')]],
  crew: [['nkars', 0, 1, { n: '火器庫的兵', role: '火藥庫走水', job: 'soldier', temper: 'hot', look: NK_LK.zq2, lines: ['「火藥！先把火藥搬開！」', '「別往火裡潑水，用沙！」'] }]],
  acts: (ev, e) => nkCrew(e, 'nkars') ? [
    { label: '搶救火藥', extra: '1 小時・8 兩・朱雀軍聲望 +2', fn: (ev) => { feBusy(ev, 60, '搬火藥', () => { P.gold += 8; fqRepAdd('zhuque', 2, '搶救火藥庫'); feEnd(ev, 'help'); log('火藥桶一桶一桶搬到了沙堆後面。火器監數了 8 兩給你。', 'good'); }); return ''; } },
    { label: '趁亂摸一罐', extra: '火藥罐 ×1・朱雀軍聲望 −3・算偷', cls: 'danger', fn: (ev) => { addItem('zn_bomb', 1); fqRepAdd('zhuque', -3, '趁亂摸了火藥'); lawDeed('steal', false); feEnd(ev, 'loot'); return '（你抱起一罐就往暗處走。）'; } }] : [],
  end: (ev) => (ev.res === 'help' ? { line: '朱雀營的火撲滅了，火藥一桶沒少。營門這三天加了崗。', fx: [{ k: 'guard', f: 'zhuque', m: ev.m, days: 3 }] }
    : { line: '朱雀營燒掉了一批火藥，火器庫這幾天的火器貴兩成。', fx: [{ k: 'price', shop: 'zn_s_ars', mult: 1.2, days: 4 }] }) });
const nkNight = () => hour() >= 18 || hour() < 4;
feDef('fe_nk_bigfight', { f: ['zhuque'], n: '夜市大比', w: 1, days: 2, what: '鎮南城夜市大比，擂台加開，誰都能上去打一場，台下押注。', rumor: '鎮南城夜市在辦大比，擂台加開',
  at: { zhennan: [69, 40] },
  props: [[-2, -1, ...feP('rack')], [2, -1, ...feG('lamp')]],
  crew: [['nkbig', 0, 0, { n: '大比的司鼓', role: '夜市大比', job: 'soldier', temper: 'frank', look: NK_LK.zq2, lines: ['「加開的台！誰上？」', '「押紅押黑，押了不悔！」'] }],
    ['nkbig2', 1, 1, { n: '看熱鬧的', role: '夜市大比', job: 'drifter', temper: 'mild', look: NK_LK.boy, lines: ['「上回那個使雙刀的，三下就下來了。」'] }]],
  acts: (ev, e) => nkCrew(e, 'nkbig') ? [
    { label: '上台打一場', extra: !nkNight() ? '入夜（18:00）才開' : ev.st.fought ? '今晚打過了' : '報名 5 兩・贏了 25 兩・朱雀軍聲望 +1', dis: !nkNight() || !!ev.st.fought || P.gold < 5, fn: (ev) => {
      P.gold -= 5; ev.st.fought = 1; const win = rnd() < .3 + Math.min(.45, maxHp() / 400);   // 身子越壯越有勝算
      if (win) { P.gold += 25; fqRepAdd('zhuque', 1, '夜市大比打贏了'); ev.res = 'win'; log('你三招把對手推下台，台下一片叫好。司鼓數了 25 兩給你。', 'good'); return '「好！今晚的彩頭是你的！」'; }
      P.hp = Math.max(1, P.hp - 8); log('你被對手一個掃腿放倒，認了輸。報名錢沒了。', 'bad'); return '「下回再來！」'; } },
    { label: '押一注', extra: !nkNight() ? '入夜（18:00）才開' : P.gold < 10 ? '銀兩不夠' : '10 兩・押中拿回 18 兩', dis: !nkNight() || P.gold < 10, fn: (ev) => {
      P.gold -= 10; if (rnd() < .5) { P.gold += 18; log('你押的那一邊贏了，拿回 18 兩。', 'good'); return '「眼光不錯！」'; } log('你押的那一邊輸了，10 兩沒了。', 'bad'); return '「下一場再押！」'; } }] : [],
  end: (ev) => ({ line: ev.res === 'win' ? '鎮南城夜市大比收了，你的名字寫上了擂台榜。朱雀營這兩天在擂台邊加了崗。' : '鎮南城夜市大比收了。朱雀營這兩天在擂台邊加了崗。', fx: [{ k: 'guard', f: 'zhuque', m: ev.m, days: 2 }] }) });

/* ---------- 炎祝部的事件：火山異動；兩家對上：朱雀軍要管祝火的規矩 ---------- */
feDef('fe_nk_volcano', { f: ['yanzhu'], n: '火山異動', w: 1, days: 3, what: '祝融山在悶響，落灰一天比一天重，熱漲得快三成；祝部要人把祝火送上山口鎮山。', rumor: '祝融山在悶響，炎州的灰落得厲害',
  at: { yanzhou: [92, 38] },
  props: [[-2, -1, ...feG('fire')], [2, -1, ...feP('pot')]],
  crew: [['nkvol', 0, 1, { n: '大殿的祝者', role: '火山異動', job: 'priest', temper: 'alert', look: NK_LK.zhu, lines: ['「山在叫。祝火要上山口。」', '「灰重了，炭也不夠。」'] }]],
  acts: (ev, e) => nkCrew(e, 'nkvol') ? [
    { label: '送祝火上山', extra: '3 小時・12 兩・炎祝部聲望 +3', fn: (ev) => { feBusy(ev, 180, '送祝火上山', () => { P.gold += 12; fqRepAdd('yanzhu', 3, '送祝火上山鎮山'); feEnd(ev, 'help'); log('你捧著祝火爬上山口，把火倒進石龕。山的悶響慢慢停了。', 'good'); }); return ''; } },
    { label: '捐五塊黑炭', extra: countItem('yzu_coal') >= 5 ? '炎祝部聲望 +2' : `身上黑炭 ${countItem('yzu_coal')}／5`, dis: countItem('yzu_coal') < 5, fn: (ev) => { takeItems('yzu_coal', 5); fqRepAdd('yanzhu', 2, '捐黑炭鎮山'); ev.st.coal = 1; return '「好，祝火今晚不會悶。」'; } }] : [],
  end: (ev) => (ev.res === 'help' ? { line: '祝融山靜下來了。礦工又下了礦，赤銅坊這幾天便宜一成。', fx: [{ k: 'price', shop: 'yzu_forge', mult: 0.9, days: 3 }] }
    : { line: '祝融山悶了幾天才停，灰把水井壓了，炎州水鋪這幾天貴兩成。', fx: [{ k: 'price', shop: 'yzu_water', mult: 1.2, days: 3 }] }) });
feDef('fe_nk_firerule', { f: ['zhuque', 'yanzhu'], n: '祝火的規矩', w: 2, days: 2, what: '朱雀軍要祝火台的火也歸營裡管，祝部的人不肯，兩邊在台前僵著。', rumor: '朱雀軍跟炎祝部為祝火的規矩槓上了',
  at: { yanzhou: [68, 37] },
  props: [[-3, 0, ...feP('rack')], [3, 0, ...feG('fire')]],
  crew: [['nkrzq', -2, 1, { n: '朱雀的軍吏', role: '祝火的規矩', job: 'soldier', temper: 'proud', look: NK_LK.zq, lines: ['「火藥、火種，凡是火都要登冊。」', '「營裡的規矩，不是商量。」'] }],
    ['nkryz', 2, 1, { n: '祝火台的守火人', role: '祝火的規矩', job: 'priest', temper: 'hot', look: NK_LK.zhu, lines: ['「祝火燒了三百年，輪不到你們登冊。」', '「誰碰火，誰先燙手。」'] }]],
  acts: (ev, e) => (nkCrew(e, 'nkrzq') || nkCrew(e, 'nkryz') ? [
    { label: '幫朱雀', extra: '朱雀軍聲望 +3・炎祝部聲望 −3', fn: (ev) => { fqRepAdd('zhuque', 3, '祝火登冊時站朱雀'); fqRepAdd('yanzhu', -3, '祝火登冊時站朱雀'); feEnd(ev, 'zhuque'); return '「好，火種一盞一盞登冊。」'; } },
    { label: '幫炎祝', extra: '炎祝部聲望 +3・朱雀軍聲望 −3', fn: (ev) => { fqRepAdd('yanzhu', 3, '替祝火說話'); fqRepAdd('zhuque', -3, '替祝火說話'); feEnd(ev, 'yanzhu'); return '「祝火歸祝火。軍吏，請回。」'; } },
    { label: '說和', extra: P.gold >= 30 ? '墊 30 兩茶錢・兩家聲望各 +1' : '要墊 30 兩茶錢，銀兩不夠', dis: P.gold < 30, fn: (ev) => { P.gold -= 30; fqRepAdd('zhuque', 1, '說和祝火的規矩'); fqRepAdd('yanzhu', 1, '說和祝火的規矩'); feEnd(ev, 'peace'); return '「火藥登冊，祝火不登。各退一步。」'; } }] : []),
  end: (ev) => {
    const w = ev.res === 'zhuque' || ev.res === 'yanzhu' ? ev.res : ev.res === 'peace' ? null : (wr('fe:nkrule', ev.d0, 0) < 0.5 ? 'zhuque' : 'yanzhu');
    if (!w) return { line: '祝火的事說和了：火藥登冊，祝火不登。兩邊都散了。' };
    return w === 'zhuque' ? { line: '祝火台的火也登了冊。朱雀軍這三天在祝火台邊站了崗，祝部的人一句話也不說。', fx: [{ k: 'guard', f: 'zhuque', m: ev.m, days: 3 }] }
      : { line: '朱雀的軍吏退了。祝部這三天在祝火台邊加了守火的人，赤銅坊對朱雀的人愛賣不賣。', fx: [{ k: 'guard', f: 'yanzhu', m: ev.m, days: 3 }] };
  } });

/* ---------- 射日宗的事件：射日小比、弓材被盜 ---------- */
feDef('fe_nk_contest', { f: ['sheri'], n: '射日小比', w: 1, days: 2, what: '射日宗在箭場辦小比，外人也能下場，三箭定輸贏，彩頭是一筒白羽箭。', rumor: '射日宗在箭場辦小比，外人也能下場',
  at: { ganyuan: [58, 51] },
  props: [[-2, -1, ...feP('rack')], [2, -1, ...feP('dummy')]],
  crew: [['nkcon', 0, 0, { n: '小比的裁判', role: '射日小比', job: 'drifter', temper: 'frank', look: NK_LK.sr, lines: ['「三箭。中靶心的多，就是你的。」', '「腳站穩，再拉弦。」'] }]],
  acts: (ev, e) => nkCrew(e, 'nkcon') && !ev.st.shot ? [
    { label: '下場比一回', extra: '報名 5 兩・贏了白羽箭 ×10、15 兩・射日宗聲望 +2', dis: P.gold < 5, fn: (ev) => {
      P.gold -= 5; ev.st.shot = 1; gainProf('gong', 6); const p = Math.min(.85, .3 + profLv('gong') * .02); let n = 0; for (let i = 0; i < 3; i++) if (rnd() < p) n++;
      if (n >= 2) { P.gold += 15; addItem('gy2_arrow', 10); fqRepAdd('sheri', 2, '射日小比贏了'); ev.res = 'win'; log(`三箭中了 ${n} 箭，裁判把一筒白羽箭和 15 兩交到你手上。`, 'good'); return '「好箭！」'; }
      log(`三箭中了 ${n} 箭。宗裡的弟子贏了。`, 'bad'); return '「再練練。」'; } }] : [],
  end: (ev) => ({ line: ev.res === 'win' ? '射日小比收了。弓戶村都在說外人贏了一筒箭，弓鋪這幾天多擺了幾張好弓。' : '射日小比收了。弓鋪這幾天多擺了幾張好弓。', fx: [{ k: 'stock', shop: 'gy2_bowshop', id: 'bow', n: 2, days: 3 }] }) });
const NK_THIEF = [['崖上的大鵰', '鵰巢裡全是撕開的牛角和筋，弓材是被鵰叼走的。', null], ['炎祝部的挑夫', '腳印沾著黑灰，一路往西口，是炎祝部的挑夫順走的。', 'yanzhu'], ['崖道的山賊', '山溝裡丟了半截膠條，是崖道的山賊摸上來偷的。', null]];
feDef('fe_nk_theft', { f: ['sheri'], n: '弓材被盜', w: 1, days: 3, what: '射日宗弓房晾著的一批牛角和筋夜裡不見了，老師傅在門口跺腳，想找人查是誰。', rumor: '射日宗弓房丟了一批弓材',
  at: { ganyuan: [56, 13] },
  props: [[-2, 1, ...feP('rack')], [2, 1, ...feP('mat')]],
  crew: [['nkthf', 0, 1, { n: '弓房的師傅', role: '弓材被盜', job: 'drifter', temper: 'hot', look: NK_LK.sr, lines: ['「晾了一季的角！一夜就沒了！」', '「誰拿的，我要他的手指頭——開玩笑的。」'] }]],
  acts: (ev, e) => { if (!nkCrew(e, 'nkthf')) return []; const T = NK_THIEF[Math.floor(wr('fe:nkthf', ev.d0, 0) * 3) % 3];
    return ev.st.clue ? [{ label: '追回弓材', extra: `2 小時・找${T[0]}・射日宗聲望 +3${T[2] ? '・炎祝部聲望 −2' : ''}`, fn: (ev) => { feBusy(ev, 120, '追弓材', () => { P.gold += 10; fqRepAdd('sheri', 3, '追回弓材'); if (T[2]) fqRepAdd(T[2], -2, '弓材的事被查出來'); feEnd(ev, 'found'); log(`弓材從${T[0]}那裡追回來了。老師傅塞了 10 兩給你。`, 'good'); }); return ''; } }]
      : [{ label: '查一查', extra: '1 小時・看腳印、問人・射日宗聲望 +1', fn: (ev) => { feBusy(ev, 60, '查腳印', () => { ev.st.clue = 1; fqRepAdd('sheri', 1, '幫弓房查弓材'); log(T[1], 'sys'); }); return ''; } }]; },
  end: (ev) => (ev.res === 'found' ? { line: '弓房的弓材追回來了。弓房的弓這幾天便宜一成。', fx: [{ k: 'price', shop: 'gy2_sect', mult: 0.9, days: 3 }] }
    : { line: '弓房的弓材沒找回來，這一季的弓少做了幾張，弓房的東西貴兩成。', fx: [{ k: 'price', shop: 'gy2_sect', mult: 1.2, days: 4 }] }) });

/* ---------- 招搖：大船入港（天星）、鬼市暗標（黑水） ---------- */
const NK_SHIP = ['hide_fine', 'zn_mirror', 'yzu_obsid', 'qq2_jade', 'hs2_pearl'];
feDef('fe_nk_ship', { f: ['star'], n: '大船入港', w: 1, days: 2, what: '一艘從海外回來的大船靠了招搖港，天星在碼頭卸貨，先到的人可以搶先買一箱。', rumor: '招搖港進了一艘海外回來的大船',
  at: { zhaoyao: [88, 57] },
  props: [[-2, -1, ...feP('cargo')], [2, 0, ...feP('crate')]],
  crew: [['nkship', 0, 1, { n: '天星的碼頭管事', role: '大船入港', job: 'trader', temper: 'stingy', look: NK_LK.star, lines: ['「輕放！海外的貨，碎了賠不起。」', '「先到先挑，一人一箱。」'] }],
    ['nkship2', -2, 1, { n: '卸貨的腳夫', role: '大船入港', job: 'miner', temper: 'frank', look: NK_LK.porter, lines: ['「這船吃水深，貨多。」'] }]],
  acts: (ev, e) => nkCrew(e, 'nkship') ? [
    { label: '幫著卸貨', extra: ev.st.did ? '卸過了' : '2 小時・14 兩・天星聲望 +1', dis: !!ev.st.did, fn: (ev) => { feBusy(ev, 120, '卸貨', () => { ev.st.did = 1; P.gold += 14; fqRepAdd('star', 1, '幫大船卸貨'); ev.res = 'help'; log('貨卸完了，管事數了 14 兩給你。', 'good'); }); return ''; } },
    { label: '搶先買一箱', extra: ev.st.buy ? '一人一箱，買過了' : P.gold < 25 ? '25 兩，銀兩不夠' : '25 兩・箱裡是什麼開了才知道', dis: !!ev.st.buy || P.gold < 25, fn: (ev) => {
      P.gold -= 25; ev.st.buy = 1; const L = NK_SHIP.filter(i => ITEMS[i]), id = L[Math.floor(rnd() * L.length)]; addItem(id, 1); log(`箱子撬開，裡頭是一件${ITEMS[id].n}。`, 'good'); return '「下一位！」'; } }] : [],
  end: (ev) => ({ line: '大船裝了新貨出港了。天星貨棧這幾天多了幾張好皮子。', fx: [{ k: 'stock', shop: 'zy_starshop', id: 'hide_fine', n: 2, days: 3 }] }) });
const NK_BID = [['一面赤銅鏡', 'zn_mirror'], ['一顆合浦珠', 'hs2_pearl'], ['一塊火山玻璃', 'yzu_obsid'], ['一箱碎瓦片', null], ['一捆爛麻繩', null], ['半罈發酸的酒', null]];
feDef('fe_nk_blind', { f: ['hs'], n: '鬼市暗標', w: 1, days: 1, what: '南山鬼市今晚有暗標：幾箱蓋著布的貨，出價最高的拿走，可能是寶，也可能是破爛。', rumor: '南山鬼市今晚有暗標',
  at: { zhaoyao: [80, 67] },
  props: [[-2, 0, ...feP('cargo')], [2, 0, ...feP('crate')], [-3, -1, ...feG('lamp')]],
  crew: [['nkbid', 0, 1, { n: '喊標的牙人', role: '鬼市暗標', job: 'trader', temper: 'quiet', look: NK_LK.hs, lines: ['「蓋著的，不許掀。」', '「價高者得，落槌不悔。」'] }]],
  acts: (ev, e) => { if (!nkCrew(e, 'nkbid') || ev.st.bid) return []; const night = hour() >= 20 || hour() < 2, bid = (n, good) => ({ label: `出價 ${n} 兩`, extra: !night ? '晚潮後（20:00）才開' : P.gold < n ? '銀兩不夠' : `${Math.round(good * 100)} 成是寶`.replace(/(\d+) 成/, (m, x) => `約 ${x / 10} 成`), dis: !night || P.gold < n,
    fn: (ev) => { P.gold -= n; ev.st.bid = 1; fqRepAdd('hs', 1, '在鬼市出了暗標'); const L = rnd() < good ? NK_BID.slice(0, 3) : NK_BID.slice(3), [nm, id] = L[Math.floor(rnd() * L.length)]; if (id && ITEMS[id]) addItem(id, 1); ev.res = id ? 'gem' : 'junk';
      log(`你掀開布——${nm}。${id ? '值了。' : '白花了。'}`, id ? 'good' : 'bad'); return id ? '「好眼力。」' : '「落槌不悔。」'; } });
    return [bid(20, .4), bid(40, .7)]; },
  end: (ev) => ({ line: '鬼市的暗標收了。這兩天鬼七那邊的貨便宜一成。', fx: [{ k: 'price', shop: 'zy_ghost', mult: 0.9, days: 2 }] }) });

/* ---------- 樣子：各家總壇的門面（9C）、大件地標、燈 ---------- */
facDressAdd({ fac: 'zhuque', map: 'zhennan', door: [39, 23], b: 'zn_b_fu' });
facDressAdd({ fac: 'zhuque', map: 'zhennan', door: [65, 69], b: 'zn_b_barr', skip: ['mark2'] });
facDressAdd({ fac: 'yanzhu', map: 'yanzhou', door: [86, 33], b: 'yzu_hall' });
facDressAdd({ fac: 'zhuque', map: 'yanzhou', door: [36, 30], face: 'n', skip: ['mark2'] });
facDressAdd({ fac: 'sheri', map: 'ganyuan', door: [64, 11], b: 'gy2_hall', skip: ['post'] });
facDressAdd({ fac: 'sheri', map: 'ganyuan', door: [52, 37], face: 's', skip: ['mark2'] });
// 每張圖蓋好以後：地標、燈（光色）
const NK_BUILD = {
  zhennan() {
    const [px, py] = NK_ZQ.pillar; OB[K(px, py)] = O.NK_PHOENIX; LIGHTS.push({ x: px, y: py - 2, r: 5, o: O.NK_PHOENIX, c: '255,110,60' });
    for (const [x, y] of NK_ZQ.torch) if (!OB[K(x, y)]) facDressPut('zhuque', 'lamp', x, y);
    for (const [x, y] of NK_ZQ.rack) if (!OB[K(x, y)]) facDressPut('zhuque', 'mark', x, y, 1);
  },
  yanzhou() {
    const [cx, cy] = NK_YZ.col; OB[K(cx, cy)] = O.NK_FIRECOL; LIGHTS.push({ x: cx, y: cy - 2, r: 7, o: O.NK_FIRECOL, c: '255,90,30' });
    OB[K(NK_YZ.bu[0], NK_YZ.bu[1])] = O.NK_BUBOARD;
  },
  ganyuan() {
    for (const [x, y] of [[49, 37], [54, 37]]) LIGHTS.push({ x, y: y - 1, r: 3.2, o: O.GY2_PILLAR, c: '255,214,120' });
    LIGHTS.push({ x: 64, y: 5, r: 3.6, o: O.GY2_BIGBOW, c: '255,214,120' });
  },
  zhaoyao() {
    for (const [x, y, v] of [[59, 45, 0], [59, 48, 1], [74, 46, 1], [74, 49, 0]]) if (!OB[K(x, y)] && !OB[K(x + 1, y)]) { OB[K(x, y)] = O.NK_CARGO; OVAR[K(x, y)] = v; OB[K(x + 1, y)] = O.WIDE; }
    for (const x of [54, 58]) LIGHTS.push({ x, y: 36, r: 3.4, o: O.ZY_BOARD, c: '255,200,120' });   // 行情牌樓兩根柱子上的燈
    NK_WL.length = 0;
    for (let x = 66; x <= 90; x += 4) for (let y = 69; y <= 73; y++) { const k = K(x, y); if (GR[k] === G.WATER || GR[k] === G.DEEP) { if (!OB[k]) { OB[k] = O.NK_WLAMP; NK_WL.push([x, y]); } break; } }
  }
};
const NK_WL = [];   // 後碼頭的水紋燈：晚潮開市才點
for (const m in NK_BUILD) { const B0 = MAPS[m].build; MAPS[m].build = function () { const r = B0.apply(this, arguments); NK_BUILD[m](); return r; }; }
const nkGhost = () => hour() >= 20 || hour() < 2;
{ const V0 = variantOf; variantOf = function (o, x, y, k) { if (o === O.NK_WLAMP) return nkGhost() ? 1 : 0; if (o === O.NK_BUBOARD) return S && hour() >= 6 ? nkBu() : nkBuOf(nkBuDay() - 1); return V0.apply(this, arguments); }; }
function nkWlampSync() {
  if (CUR_MAP !== 'zhaoyao') return; const on = nkGhost(), has = LIGHTS.some(L => L.nkw);
  if (on && !has) for (const [x, y] of NK_WL) LIGHTS.push({ x, y, r: 2.6, o: O.NK_WLAMP, c: '120,220,230', nkw: 1 });
  if (!on && has) for (let i = LIGHTS.length - 1; i >= 0; i--) if (LIGHTS[i].nkw) LIGHTS.splice(i, 1);
}
// 撞上去
Object.assign(ODEF[O.NK_PHOENIX], { use() { UI.info('朱雀柱', '三丈高的赤漆石柱，柱頂一隻赤銅朱雀張開兩翼，翅尖上的火盆一年到頭不熄。\n朱雀軍的人說：南門外看得到朱雀，就是到了營。'); }, hint() { return { how: '撞上去', act: '看', t: '', st: '朱雀營的營柱', off: false }; } });
Object.assign(ODEF[O.NK_FIRECOL], { use() { UI.info('長明火柱', '黑石柱頂一口大銅盆，祝火從沒熄過。夜裡整片祝壇都映成紅的。\n門祝說：「火柱滅的那一天，祝融山就醒了。」'); }, hint() { return { how: '撞上去', act: '看', t: '', st: '祝火大殿前的長明火', off: false }; } });
Object.assign(ODEF[O.NK_CARGO], { use(x, y, k) { UI.info('貨堆', OVAR[k] ? '麻包一落一落壓著，最上面一捆藍布貨包，封條上一顆金星。' : '天星的貨箱疊得比人高，箱角都貼著金星封條。'); }, hint() { return { how: '撞上去', act: '看', t: '', st: '天星貨棧的貨', off: false }; } });
Object.assign(ODEF[O.NK_WLAMP], { use() { UI.info('水紋燈', nkGhost() ? '荷葉托著一盞小燈浮在水上，一圈一圈的水紋往外散。鬼市開了。' : '荷葉燈收著火，浮在水上。晚潮（20:00）鬼市開了才點。'); }, hint() { return { how: '撞上去', act: '看', t: '', st: nkGhost() ? '鬼市開著' : '晚潮後才點', off: false }; } });
Object.assign(ODEF[O.NK_BUBOARD], { use() { UI.info('火卜牌', nkBuText()); }, hint() { return { how: '撞上去', act: '看今天的火卜', t: '', st: NK_BU[nkBu()][0], off: false }; } });

/* ---------- 定時的事 ---------- */
// 火卜：清晨 06:00 卜一次，管到隔天 06:00
const NK_BU = [['赤火・吉', '今天在炎州，熱漲得慢兩成。'], ['青火・吉', '今天炎州赤銅坊便宜一成。'], ['白火・凶', '今天在炎州，熱漲得快兩成。'], ['黑火・凶', '今天灰重，炎州水鋪貴一成。']];
const nkBuDay = () => Math.floor((S.t - 360) / 1440);
const nkBuOf = (d) => (window.NK_BU != null ? window.NK_BU : Math.floor(wr('nk:bu', d, 0) * 4) % 4);
const nkBu = () => nkBuOf(nkBuDay());
const nkBuText = () => `今天的火卜：${NK_BU[nkBu()][0]}。\n${NK_BU[nkBu()][1]}\n\n（每天清晨六點，卜祝在火卜台把卜骨投進火裡，看火色定吉凶。）`;
{ const H0 = yzuHeatRate; yzuHeatRate = function () { let r = H0.apply(this, arguments); if (r > 0) { const b = nkBu(); if (b === 0) r *= 0.8; else if (b === 2) r *= 1.2; const v = feAt('yanzhou'); if (v && v.key === 'fe_nk_volcano') r *= 1.3; } return r; }; }
PRICE_MULTS.push((e) => { const sh = e && shopOf(e); if (!S || mapId() !== 'yanzhou') return 1; const b = nkBu(); return sh === 'yzu_forge' && b === 1 ? 0.9 : sh === 'yzu_water' && b === 3 ? 1.1 : 1; });
// 誰在什麼時辰站到哪（分鐘）：[圖, 從, 到, [[人, x, y], …], 開始時那一句（訊息列）, 人說的話]
const NK_RITE = [
  { m: 'zhennan', a: 19 * 60 + 30, b: 20 * 60 + 40, who: [['zn_huoqi', 45, 63], ['zn_xiaowei', 46, 65]], lines: ['「藥填好了。退後三步。」', '「點火！」'] },
  { m: 'yanzhou', a: 6 * 60, b: 7 * 60, who: [['yzu_sihuo', 78, 40], ['yzu_menzhu', 81, 41], ['yzu_dazhu', 79, 37]], lines: ['「火啊，說話。」', '「看火色。」'] },
  { m: 'ganyuan', a: 5 * 60, b: 6 * 60 + 10, who: [['gy2_coach', 78, 10], ['gy2_disc', 82, 10], ['gy2_bowyer', 78, 13]], lines: ['「迎日！」', '「拉滿，別抖。」'] }
];
const nkRiteNow = (d) => { const t = S.t % 1440; return NK_RITE.find(r => t >= r.a && t < r.b && r.who.some(w => w[0] === d.id)); };
{ const A0 = anchorOf; anchorOf = function (d, h) { const r = S && d && nkRiteNow(d); if (r) { const w = r.who.find(w => w[0] === d.id); return [0, w[1], w[2], 0]; } return A0.apply(this, arguments); }; }
function nkRiteTick() {
  if (!S || !P || P._away) return; const t = S.t % 1440, X = nkS(), m = mapId(), d = day();
  // 朱雀營試炮：20:00 一響，全城都聽得到；試射場冒一團火光（半小時）
  if (m === 'zhennan' && t >= 20 * 60 && t < 20 * 60 + 30 && X.boom !== d) { X.boom = d; log('營南「轟」的一聲，火光沖天，滿城的狗都叫了——朱雀營入夜試炮。', 'sys'); if (mdist(P, { x: NK_ZQ.boom[0], y: NK_ZQ.boom[1] }) < 14 && typeof edgeFlash === 'function') edgeFlash('rgba(255,150,60,.35)'); }
  // 炎祝火卜：06:00
  if (m === 'yanzhou' && t >= 6 * 60 && t < 7 * 60 && X.bu !== d) { X.bu = d; log(`火卜台上，卜祝把卜骨投進火裡——${NK_BU[nkBu()][0].split('・')[0]}。${NK_BU[nkBu()][1]}`, 'sys'); }
  // 射日迎日：05:30 宗主射第一箭
  if (m === 'ganyuan' && t >= 5 * 60 + 30 && t < 6 * 60 + 10 && X.sun !== d) { X.sun = d; log('觀日台上，宗主拉滿了弓，第一箭射向東邊的雲海。全宗齊聲：「迎日！」', 'sys'); UI.float(80, 11, '迎日', '#ffd84a'); }
  // 人在旁邊：一個時辰裡各說一句
  for (const r of NK_RITE) { if (r.m !== m || t < r.a || t >= r.b) continue;
    r.who.forEach(([id], i) => { const e = S.ents.find(x => x.def === id && !x.dead); if (e && mdist(e, P) <= 8 && mdist(e, { x: r.who[i][1], y: r.who[i][2] }) <= 1 && e._nkSaid !== d * 10 + i) { e._nkSaid = d * 10 + i; say(e, r.lines[i % r.lines.length]); } }); }
}
// 試炮的火光：20:00–20:30 擺在試射場（照 hwx_fest.js hwxObjs）
function nkSync() { const t = S.t % 1440; hwxObjs('nk', CUR_MAP === 'zhennan' && t >= 20 * 60 && t < 20 * 60 + 30 ? [[NK_ZQ.boom[0], NK_ZQ.boom[1], O.NK_BOOM, 0]] : []); nkWlampSync(); }
{ const fs0 = festSync; festSync = function () { fs0(); if (!S || !P || !OB) return; nkSync(); }; }
{ const M0 = mapTick; mapTick = function (o) { M0(o); if (S) nkRiteTick(); }; }
