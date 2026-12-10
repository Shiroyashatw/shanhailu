'use strict';
/* V2-WE 武藝甲：刀劍、長兵、斧錘、弓弩、拳腳的新本事（SPEC-V2-SKILL 7.1、7.6）。登記與效果都在這支，效果用「包一層」接。
 *
 * 新的戰鬥主動（skDef 自帶 run，技能列鍵 bn:<id>）：數字守 SPEC-ATB §9.2，W 表見 docs/specs/SPEC-ATB.md §9.1 末尾「V2-WE」那幾列。
 * 新狀態（都掛在敵人身上，存檔帶著，讀不到就當 0）：
 *   e.weSlow   釘足：行動條慢三成（foeTicks 刻數 ×0.7），按拍倒數（combatBeat）。
 *   e.weDis    繳械（空手入白刃）：對你的傷害 ×0.7，按拍倒數。
 *   e.weJu     拒敵：這個敵人貼上來之後已經出過第一擊（離開貼身就清掉）。
 *   weBreak(e) 打斷蓄力、唸咒，不退條（點槍）；stagger 是打斷＋退條。
 *   weFleeing(e) 「正在逃的敵人」：鎮民嚇跑（st 'f'）、野獸放棄回窩（ret）。
 *   weGuard(kind) 玩家這一邊擋不擋得住某種狀態：'disarm' 繳械、'stagdef' 失衡時照樣防禦（刀不離手）、'knock' 撞退、'pounce' 被獸撲倒（紮馬）。
 *     第二版現在還沒有任何東西會對玩家做這四件事；之後誰做了，先問 weGuard。
 * 玩家這一邊的暫存：P.weFree 收刀勢（下一招不耗疲累）、P.weSure 蓄力（下一擊必中，兩手後清）、P.weArw 省箭（戰後撿回幾支翎羽箭）、P.weHuntTop 圍獵拿過前三名（釘足的師承條件）。
 */

/* ---------- 小工具 ---------- */
const weArmWhy = (D, prof) => {
  if (wuMods().noHands) return MGS.wuLost.both + '，招式使不出來。';
  return weaponType() === prof ? '' : `${D.n}${prof === 'quan' ? '要空手' : '要拿' + PROF[prof].name}。`;
};
const weTgt = (ctx) => (ctx.tgt && ctx.tgt !== P && !ctx.tgt.dead && ctx.tgt.hp > 0 ? ctx.tgt : ctx.foes.find(e => !e.dead && e.hp > 0) || null);
const weAlive = (e) => !!e && !e.dead && e.hp > 0;
const weBeast = (e) => e.k === 'mon' && !!FOE[e.mon].beast;
const weBoss = (e) => e.k === 'mon' && !!(e.boss || FOE[e.mon].boss);
// 硬東西：屍、骨、石、俑這一類（老窯錘法）
const weHard = (e) => e.k === 'mon' && /屍|骨|俑|石|傀|亡卒|墓主/.test(FOE[e.mon].name);
// 空手、短兵：野獸、屍傀妖物、鎮民；拿刀、匕首、拳頭的人（一寸長）
const weShort = (e) => e.k !== 'mon' || !!FOE[e.mon].beast || /屍|傀|蟲|蛭|蟾|妖|魈|殘影|鬥士|刀|殺手|匪|嘍囉|教徒/.test(FOE[e.mon].name);
const weFleeing = (e) => !!e && (e.st === 'f' || !!e.ret);
const weAffOf = (id) => { const e = DEF[id] ? seatEnt(id) : null; return (e && e.aff) || 0; };
const wePitWins = () => { const x = S.eb && S.eb.pit; return (x && x.me && x.me.w) || 0; };
function weGuard(kind) {
  if (kind === 'disarm' || kind === 'stagdef') return weaponType() === 'dao' && hasSk('dao_buli');
  if (kind === 'knock' || kind === 'pounce') return hasSk('qiang_zha');
  return false;
}
// 打斷蓄力、唸咒（不退條）：回傳有沒有打斷
function weBreak(e) {
  if (!e || e.k !== 'mon' || e.dead) return false;
  const pat = FOE[e.mon].pat, pk = pat[e.pi % pat.length], was = e.charged;
  if (was) e.charged = 0; else if (pk === 'charge' || pk === 'chant') nextIntent(e); else return false;
  foeBroke(e, was ? was === 'spell' : pk === 'chant');
  return true;
}
// 背後是牆、門、柵（守隘）：從打你的人那邊看過來，你身後那一格過不去（水不算）
function weBackWall(e) {
  const bx = P.x - Math.sign(e.x - P.x), by = P.y - Math.sign(e.y - P.y), k = K(bx, by);
  if (!inb(bx, by)) return true;
  if (OB[k] === O.DOOR) return true;
  return !passable(bx, by) && ![G.WATER, G.DEEP, G.SHALLOW, G.FORD].includes(GR[k]);
}
// 直接扣血（餘震、借刀之外不走命中的那幾下）
function weRawHit(e, d, label) {
  if (!weAlive(e)) return 0;
  d = Math.max(1, Math.round(d)); e.hp -= d; UI.float(e.x, e.y, '-' + d, '#fff1b0'); UI.flash(e);
  log(`${label}波及${eName(e)}，造成 ${d} 點傷害。`);
  if (e.hp <= 0) { if (downable(e)) knockDown(e, 'fight', 1); else foeDown(e); }
  return d;
}

/* ---------- 登記：刀劍 dao ---------- */
skHow('dao', '用刀劍的招式出手（撩刀、拖刀…打中一樣長，落空也長一點）'); skHow('dao', '鬥坑、比武大會下場');
skDef({ id: 'dao_liao', prof: 'dao', lv: 20, kind: 'act', n: '撩刀', ic: 'sk_slash',
  d: '刀走下路往上一挑：75% 傷害，出手快（後搖 75，比普攻早一步再輪到你）。拿刀劍，技能列上按，對貼身的敵人。冷卻 2 手、疲累 2。',
  cd: 2, fat: 2, hv: 75, can() { return weArmWhy(this, 'dao'); },
  run(ctx) { const t = weTgt(ctx); if (t) ctx.hit(t, 0.75); } });
skDef({ id: 'dao_jiedao', prof: 'dao', lv: 50, way: 'book', n: '借刀卸勢', ic: 'sk_guard',
  d: '拿刀劍防禦時，敵人每出一擊，有四分之一的機會立刻還一刀（50% 傷害，不花你的手）。',
  bk: { n: '刀譜殘本', price: 120, at: ['shutan'], drop: '無名古塚深處的寶箱裡偶爾有一本' } });
skDef({ id: 'dao_tuo', prof: 'dao', lv: 45, kind: 'act', way: 'teach', n: '拖刀', ic: 'sk_dodge',
  d: '先退半步再出刀：120% 傷害，這一手到你下次出手前閃避 +25%。拿刀劍，技能列上按。冷卻 4 手、疲累 4。',
  teach: [{ who: 'role:daoke', whoN: '比武大會的刀客', at: '破曉營比武大會（大會期間贏他一場；平日要跟他熟）', fee: 40, hrs: 4, why: () => '' }],
  cd: 4, fat: 4, hv: 100, can() { return weArmWhy(this, 'dao'); },
  run(ctx) { const t = weTgt(ctx); ctx.eva = 0.25; if (t) ctx.hit(t, 1.2); } });
skDef({ id: 'dao_buli', prof: 'dao', lv: 60, n: '刀不離手', ic: 'sk_hand',
  d: '拿刀劍時不會被繳械；失衡時照樣防得住。' });
skDef({ id: 'dao_shou', prof: 'dao', lv: 75, n: '收刀勢', ic: 'sk_slash',
  d: '拿刀劍了結（打死或打倒）一個敵人之後，下一招不耗疲累。' });
skDef({ id: 'dao_h1', prof: 'dao', lv: 70, hid: 1, way: 'luck', n: '一刀了斷', ic: 'sk_bleed',
  d: '拿刀劍打生命不到三成的敵人，會心機會 +25%。',
  luck: { kind: 'count', n: 10, hint: '用〈奪命〉了結流血中的敵人' } });
skDef({ id: 'dao_h2', prof: 'dao', lv: 50, hid: 1, way: 'luck', kind: 'act', n: '斷水', ic: 'sk_pierce',
  d: '照著墓碑上那道刀痕劈下去：150% 傷害，無視三成護甲。拿刀劍，技能列上按。冷卻 6 手、疲累 6。',
  luck: { kind: 'find', hint: '亂葬崗深處有塊碑，不像是自己裂的' },
  cd: 6, fat: 6, hv: 125, can() { return weArmWhy(this, 'dao'); },
  run(ctx) { const t = weTgt(ctx); if (t) ctx.hit(t, 1.5, { weArm: 0.7 }); } });

/* ---------- 登記：長兵 qiang ---------- */
skHow('qiang', '用長兵的招式出手（點槍、橫掃…打中一樣長，落空也長一點）'); skHow('qiang', '鬥坑、比武大會下場');
skDef({ id: 'qiang_ju', prof: 'qiang', lv: 50, way: 'book', n: '拒敵', ic: 'sk_guard',
  d: '拿長兵時，每個敵人貼上來的第一擊命中 −15%（離開再貼上來又算第一擊）。',
  bk: { n: '槍棒圖說', price: 140, at: ['junxu'], drop: '白虎軍換防那幾天，軍需箱裡有' } });
skDef({ id: 'qiang_dian', prof: 'qiang', lv: 20, kind: 'act', n: '點槍', ic: 'sk_stab',
  d: '槍尖一點：75% 傷害，打中就打斷對方正在蓄的力、唸的咒（不退條）。出手快（後搖 85）。拿長兵，技能列上按。冷卻 3 手、疲累 3。',
  cd: 3, fat: 3, hv: 85, can() { return weArmWhy(this, 'qiang'); },
  run(ctx) { const t = weTgt(ctx); if (!t) return; const d = ctx.hit(t, 0.75); if (d > 0 && weAlive(t)) weBreak(t); } });
skDef({ id: 'qiang_zha', prof: 'qiang', lv: 40, n: '紮馬', ic: 'sk_guard',
  d: '下盤紮實：不會被撞退，不會被獸撲倒。' });
skDef({ id: 'qiang_cun', prof: 'qiang', lv: 60, n: '一寸長', ic: 'sk_stab',
  d: '拿長兵打空手、短兵的敵人（野獸、屍傀、拿刀拿拳頭的人）命中 +10%。' });
skDef({ id: 'qiang_heng', prof: 'qiang', lv: 75, kind: 'act', way: 'teach', n: '橫掃', ic: 'sk_sweep', all: 1,
  d: '槍桿橫掃一圈：身邊每個敵人 70% 傷害。拿長兵，技能列上按（不用選目標）。冷卻 6 手、疲累 6、重招（後搖 110）。',
  teach: [{ who: 'bh_wu', fee: 30, hrs: 4, why: () => ((wlIn() && milS().wr >= 2) || repOf('warlord') >= 25 ? '' : '要在白虎軍當上伍長，或白虎軍聲望 25') }],
  cd: 6, fat: 6, hv: 110, can() { return weArmWhy(this, 'qiang'); },
  run(ctx) { for (const e of ctx.foes) if (weAlive(e)) ctx.hit(e, 0.7); } });
skDef({ id: 'qiang_h1', prof: 'qiang', lv: 70, hid: 1, way: 'luck', kind: 'act', n: '回馬槍', ic: 'sk_stab',
  d: '佯敗回身一槍：130% 傷害，到你下次出手前閃避 +40%。拿長兵，技能列上按。冷卻 5 手、疲累 5。',
  luck: { kind: 'count', n: 3, hint: '撤走之後，一個時辰內回頭打贏同一批敵人' },
  cd: 5, fat: 5, hv: 105, can() { return weArmWhy(this, 'qiang'); },
  run(ctx) { const t = weTgt(ctx); ctx.eva = 0.4; if (t) ctx.hit(t, 1.3); } });
skDef({ id: 'qiang_h2', prof: 'qiang', lv: 50, hid: 1, way: 'luck', n: '守隘', ic: 'sk_wall',
  d: '背後是牆、門、柵時，受的傷 −20%。',
  luck: { kind: 'event', hint: '山君出山那回，有人在灰窯原一個人擋下了一波獸' } });

/* ---------- 登記：斧錘 fu ---------- */
skHow('fu', '用斧錘的招式出手（砸盾、重劈…打中一樣長，落空也長一點）'); skHow('fu', '鬥坑、比武大會下場');
skDef({ id: 'fu_chai', prof: 'fu', lv: 15, n: '劈柴的手', ic: 'sk_hammer',
  d: '拿斧錘撿柴、劈柴快三成，三成的機會多得一份柴。' });
skDef({ id: 'fu_kai', prof: 'fu', lv: 50, way: 'book', n: '開山式', ic: 'sk_smash',
  d: '〈重劈〉不再減命中（原本 −15%）。',
  bk: { n: '開山式', price: 150, at: ['fest', 'guishi'], drop: '鍛劍大會那天洪爐會的老匠攤上有' } });
skDef({ id: 'fu_za', prof: 'fu', lv: 20, kind: 'act', n: '砸盾', ic: 'sk_smash',
  d: '照著盾、兵器砸下去：90% 傷害，對方正在防禦、舉盾的話當場破掉（這一下不減半）。拿斧錘，技能列上按。冷卻 3 手、疲累 4。',
  cd: 3, fat: 4, hv: 100, can() { return weArmWhy(this, 'fu'); },
  run(ctx) { const t = weTgt(ctx); if (!t) return; if (t.guard) { t.guard = 0; UI.float(t.x, t.y, '破防', '#f2b441'); } ctx.hit(t, 0.9, { pierce: 1 }); } });
skDef({ id: 'fu_xu', prof: 'fu', lv: 40, kind: 'act', n: '蓄力', ic: 'sk_burst', tgt: 'self',
  d: '這一手不出手，沉肩蓄力：緊接著的下一擊 +60% 傷害、必中（中間做了別的就散了）。拿斧錘，技能列上按。冷卻 4 手、疲累 2、重招（後搖 110）。',
  cd: 4, fat: 2, hv: 110, can() { return weArmWhy(this, 'fu'); },
  run() { WE_PEND.push(() => { P.next = 1.6; P.weSure = 2; }); log('你沉肩蓄力，斧頭慢慢舉過頭頂。'); UI.float(P.x, P.y, '蓄力', '#f2b441'); } });
skDef({ id: 'fu_yu', prof: 'fu', lv: 60, n: '餘震', ic: 'sk_stun',
  d: '〈震地〉〈重劈〉打中之後，旁邊一個沒挨到的敵人吃那一下兩成的傷害。' });
skDef({ id: 'fu_h1', prof: 'fu', lv: 70, hid: 1, way: 'luck', n: '力劈', ic: 'sk_stun',
  d: '〈重劈〉打出會心時，敵人失衡（退條、停一手；首領也一樣）。',
  luck: { kind: 'count', n: 5, hint: '一擊打掉敵人生命上限一半以上' } });
skDef({ id: 'fu_h2', prof: 'fu', lv: 45, hid: 1, way: 'luck', n: '老窯錘法', ic: 'sk_hammer',
  d: '拿斧錘打屍、骨、石、俑這類硬東西，傷害 +20%。',
  luck: { kind: 'find', hint: '亂葬古窯最裡頭那間窯室，窯壁上有一排舊錘印' } });

/* ---------- 登記：弓弩 gong ---------- */
skHow('gong', '用弓弩的招式出手（速射、釘足…射中一樣長，落空也長一點）'); skHow('gong', '候鳥過境時射水鳥');
skDef({ id: 'gong_ting', prof: 'gong', lv: 50, way: 'book', n: '聽風', ic: 'sk_wind',
  d: '颳風不減弓弩的命中；順風射時射程 +1（7 格）。',
  bk: { n: '射經', price: 120, at: ['shutan'], drop: '圍獵頭名的彩頭' } });
skDef({ id: 'gong_su', prof: 'gong', lv: 20, kind: 'act', n: '速射', ic: 'sk_multi',
  d: '連發兩箭，各 60% 傷害、各自算命中。拿弓弩，技能列上按。冷卻 3 手、疲累 4。',
  cd: 3, fat: 4, hv: 100, can() { return weArmWhy(this, 'gong'); },
  run(ctx) { for (let i = 0; i < 2; i++) { const t = weAlive(ctx.tgt) ? ctx.tgt : weTgt(ctx); if (t) ctx.hit(t, 0.6); } } });
skDef({ id: 'gong_sheng', prof: 'gong', lv: 35, n: '省箭', ic: 'sk_shot',
  d: '射出去的翎羽箭，三成打完架撿得回來。' });
skDef({ id: 'gong_ding', prof: 'gong', lv: 40, kind: 'act', way: 'teach', n: '釘足', ic: 'sk_pierce',
  d: '一箭釘在腳上：90% 傷害，打中後對方行動條慢三成，三息。拿弓弩，技能列上按。冷卻 5 手、疲累 4。',
  teach: [{ who: 'ks_lietou', fee: 0, hrs: 4, why: () => (P.weHuntTop || guildRank('shanlie') >= 2 ? '' : '要在圍獵拿過前三名，或山獵盟老獵') }],
  cd: 5, fat: 4, hv: 100, can() { return weArmWhy(this, 'gong'); },
  run(ctx) { const t = weTgt(ctx); if (!t) return; const d = ctx.hit(t, 0.9); if (d > 0 && weAlive(t)) { t.weSlow = 3; UI.float(t.x, t.y, '釘足', '#9fc3e8'); log(`${eName(t)}的腳被釘住，慢了下來。`, 'good'); } } });
skDef({ id: 'gong_bai', prof: 'gong', lv: 75, n: '百步', ic: 'sk_shot',
  d: '〈先射〉多射一箭（兩箭各算命中）。' });
skDef({ id: 'gong_h1', prof: 'gong', lv: 60, hid: 1, way: 'luck', n: '穿楊', ic: 'sk_eye',
  d: '〈瞄準〉會心機會再 +15%；靠近水邊的鳥群，驚飛的機會減半。',
  luck: { kind: 'count', n: 10, hint: '射下飛鳥' } });
skDef({ id: 'gong_h2', prof: 'gong', lv: 50, hid: 1, way: 'luck', n: '烽燧上的箭', ic: 'sk_mark',
  d: '拿弓弩射正在逃的敵人（嚇跑的人、甩開你回窩的獸）必中，傷害 +30%。',
  luck: { kind: 'find', hint: '北邊的舊烽燧頂上，石縫裡插著一支箭' } });

/* ---------- 登記：拳腳 quan ---------- */
skHow('quan', '空手的招式出手（連環腿、靠打…打中一樣長，落空也長一點）'); skHow('quan', '鬥坑下場');
skDef({ id: 'quan_tie', prof: 'quan', lv: 50, way: 'book', n: '鐵掌', ic: 'sk_fist',
  d: '空手傷害 +2；撬箱、開門不用開鎖針（徒手硬掰，成功率照開鎖算）。',
  bk: { n: '鐵砂掌', price: 150, at: ['guishi', 'heishi'], drop: '' } });
skDef({ id: 'quan_lian', prof: 'quan', lv: 20, kind: 'act', n: '連環腿', ic: 'sk_kick',
  d: '連踢三腿，各 40% 傷害、各自算命中。空手，技能列上按。冷卻 3 手、疲累 4。',
  cd: 3, fat: 4, hv: 100, can() { return weArmWhy(this, 'quan'); },
  run(ctx) { const t = weTgt(ctx); for (let i = 0; i < 3; i++) if (weAlive(t)) ctx.hit(t, 0.4); } });
skDef({ id: 'quan_pi', prof: 'quan', lv: 40, n: '皮糙', ic: 'sk_armor_l',
  d: '身上沒穿甲時護甲 +2。' });
skDef({ id: 'quan_kao', prof: 'quan', lv: 45, kind: 'act', way: 'teach', n: '靠打', ic: 'sk_stun',
  d: '用肩背撞進去：100% 傷害，把人撞得失衡（退條、停一手；首領一半撞得動）；對野獸撞不動。空手，技能列上按。冷卻 5 手、疲累 5、重招（後搖 110）。',
  teach: [{ who: 'role:laoquan', whoN: '鬥坑的老拳師', at: '灰窯鎮骰坊鬥坑', fee: 0, hrs: 4, why: () => (wePitWins() >= 5 ? '' : `要在鬥坑贏過五場（${wePitWins()}／5）`) }],
  cd: 5, fat: 5, hv: 110, can() { return weArmWhy(this, 'quan'); },
  run(ctx) {
    const t = weTgt(ctx); if (!t) return; const d = ctx.hit(t, 1.0);
    if (!(d > 0) || !weAlive(t)) return;
    if (weBeast(t)) { log(`${eName(t)}四腳抓地，撞不動。`); return; }
    if (!weBoss(t) || rnd() < 0.5) { stagger(t); log(`${eName(t)}被撞得失去平衡。`, 'good'); } else log(`${eName(t)}穩住了。`);
  } });
skDef({ id: 'quan_jie', prof: 'quan', lv: 60, n: '借力', ic: 'sk_hand',
  d: '〈擒拿〉打中之後，緊接著的下一擊 +30% 傷害。' });
skDef({ id: 'quan_h1', prof: 'quan', lv: 70, hid: 1, way: 'luck', n: '空手入白刃', ic: 'sk_hand',
  d: '〈擒拿〉打中人（不是野獸）時順手繳械：他對你的傷害 −30%，三息。',
  luck: { kind: 'count', n: 10, hint: '空手打倒拿兵器的人' } });
skDef({ id: 'quan_h2', prof: 'quan', lv: 40, hid: 1, way: 'luck', n: '坑底規矩', ic: 'sk_blood',
  d: '空手時，自己生命不到三成，傷害 +20%。',
  luck: { kind: 'event', hint: '鬥坑裡有人連贏五場不下台' } });

/* ---------- 效果：出手（strike、hitOn、useTech、skUse） ---------- */
let WE_TECH = null, WE_HITS = null;   // 正在出的招式 id、這一招打中了誰（[e, 傷害]）
const WE_PEND = [];                   // 這一手打完、行動條推進之前要做的（招式把 P.next 歸 1 之後才設得上的）
{ const S0 = strike; strike = function (e, o) {
  o = Object.assign({}, o); const wt = weaponType();
  if (P.weSure) o.sure = 1;
  if (wt === 'dao' && hasSk('dao_h1') && e.mhp && e.hp < e.mhp * 0.3) o.crit = (o.crit || 0) + 0.25;
  if (wt === 'qiang' && hasSk('qiang_cun') && weShort(e)) o.hit = (o.hit || 0) + 0.1;
  if (wt === 'fu' && hasSk('fu_h2') && weHard(e)) o.mult = (o.mult || 1) * 1.2;
  if (wt === 'quan' && hasSk('quan_h2') && P.hp < maxHp() * 0.3) o.mult = (o.mult || 1) * 1.2;
  if (wt === 'gong' && hasSk('gong_h2') && weFleeing(e)) { o.sure = 1; o.mult = (o.mult || 1) * 1.3; }
  let forced = 0;   // 力劈：重劈先擲會心，會心了失衡
  if (WE_TECH === 't_cleave' && hasSk('fu_h1') && !o.must) { forced = rnd() < critChance(o.crit) ? 1 : -1; if (forced > 0) o.must = 1; else o.crit = -1; }
  const E = o.weArm && e.k === 'mon' ? FOE[e.mon] : null, a0 = E ? E.armor : 0;   // 斷水：這一下護甲只算七成
  if (E) E.armor = (a0 || 0) * o.weArm;
  let d; try { d = S0(e, o); } finally { if (E) E.armor = a0; }
  if (forced > 0 && d > 0 && weAlive(e)) { stagger(e); log(`${eName(e)}被這一斧劈得站不穩。`, 'good'); }
  return d;
}; }
{ const H0 = hitOn; hitOn = function (e, o) { const d = H0(e, o); if (WE_HITS) WE_HITS.push([e, d]); return d; }; }
// 招式打完之後（行動條推進之前）
function weAfterTech(T, hits) {
  const ok = hits.filter(([e, d]) => d > 0);
  if (T.id === 't_grapple' && ok.length) {
    if (hasSk('quan_jie')) { P.next = 1.3; UI.float(P.x, P.y, '借力', '#f2b441'); }
    if (hasSk('quan_h1')) for (const [e] of ok) if (weAlive(e) && !weBeast(e)) { e.weDis = 3; UI.float(e.x, e.y, '繳械', '#f2b441'); log(`你扭住${eName(e)}的手腕，卸了他的勁。`, 'good'); }
  }
  if ((T.id === 't_cleave' || T.id === 't_quake') && ok.length && hasSk('fu_yu')) {
    const hit = new Set(hits.map(h => h[0])), [e0, d0] = ok[0];
    const n = S.ents.find(o => weAlive(o) && isHostile(o) && !o.follow && !hit.has(o) && (mdist(o, e0) === 1 || mdist(o, P) === 1));
    if (n) weRawHit(n, d0 * 0.2, '餘震');
  }
}
{ const U0 = useTech; useTech = function (T, tgt) {
  if (T.id === 't_cleave' && hasSk('fu_kai')) T = Object.assign({}, T, { hit: 0 });
  if (T.id === 't_aim' && hasSk('gong_h1')) T = Object.assign({}, T, { crit: (T.crit || 0) + 0.15 });
  const free = P.weFree ? (P.weFree = 0, T.cost || 0) : 0;
  const pT = WE_TECH, pH = WE_HITS, hits = []; WE_TECH = T.id; WE_HITS = hits;
  WE_PEND.push(() => { WE_TECH = pT; WE_HITS = pH; weAfterTech(T, hits); });
  try { return U0(T, tgt); } finally { WE_TECH = pT; WE_HITS = pH; if (free) { P.fat = clamp(P.fat - free, 0, 100); log('收刀之勢未盡，這一招不費力。'); } }
}; }
{ const K0 = skUse; skUse = function (id, tgt) {
  const D = SKT[id], free = P.weFree && skFightUse(D) ? (P.weFree = 0, D.fat || 0) : 0;
  try { return K0(id, tgt); } finally { if (free) { P.fat = clamp(P.fat - free, 0, 100); log('收刀之勢未盡，這一招不費力。'); } }
}; }
// passTime：先做這一手的後續；打完架撿箭
{ const T0 = passTime; passTime = function (mins, o) {
  while (WE_PEND.length) WE_PEND.shift()();
  const r = T0(mins, o);
  if (P.weArw > 0 && !S.over && !dangerNear()) { const n = P.weArw; P.weArw = 0; addItem('s3_arrow', n); log(`打完了，你把射出去的箭撿回 ${n} 支。`, 'good'); }
  return r;
}; }
// 每一手開始：蓄力只撐到緊接著的那一手
{ const HS0 = handStart; handStart = function (o, steps) { if (P.weSure && --P.weSure <= 0) { P.weSure = 0; P.next = 1; } return HS0(o, steps); }; }

/* ---------- 效果：挨打（foeAct、attack、hurtMult） ---------- */
let WE_ATK = null;   // 正在打你的人
{ const F0 = foeAct; foeAct = function (e) {
  const adj = !P._away && mdist(e, P) === 1;
  if (!adj) { e.weJu = 0; return F0(e); }
  const k = foeIntent(e), atk = !['guard', 'charge', 'chant'].includes(k);
  let ju = 0; const ev0 = P.evade;
  if (atk && !e.weJu && weaponType() === 'qiang' && hasSk('qiang_ju')) { ju = 1; P.evade = (P.evade || 0) + 0.15; }
  if (atk) e.weJu = 1;
  const pA = WE_ATK; WE_ATK = e;
  let r; try { r = F0(e); } finally { WE_ATK = pA; if (ju) P.evade = ev0; }
  // 借刀卸勢：拿刀劍防禦時，四分之一還一刀
  if (r && atk && P.defend && !S.over && P.hp > 0 && weAlive(e) && weaponType() === 'dao' && hasSk('dao_jiedao') && rnd() < 0.25) {
    UI.bump(P, Math.sign(e.x - P.x), Math.sign(e.y - P.y)); log('你順著來勢一卸，刀鋒轉了回去。', 'good');
    hitOn(e, { mult: 0.5, label: '借刀還擊' });
  }
  return r;
}; }
{ const A0 = attack; attack = function (a, d) { if (d !== P) return A0(a, d); const pA = WE_ATK; WE_ATK = a; try { return A0(a, d); } finally { WE_ATK = pA; } }; }
{ const M0 = hurtMult; hurtMult = function () {
  let m = M0(); const e = WE_ATK;
  if (e) { if (e.weDis > 0) m *= 0.7; if (hasSk('qiang_h2') && weBackWall(e)) m *= 0.8; }
  return m;
}; }
{ const AV0 = armorVal; armorVal = function () { const a = AV0(); return a === 0 && hasSk('quan_pi') ? 2 : a; }; }
{ const W0 = weaponDmg; weaponDmg = function () { const r = W0(); return weaponType() === 'quan' && hasSk('quan_tie') ? [r[0] + 2, r[1] + 2] : r; }; }

/* ---------- 效果：敵人的條與狀態倒數 ---------- */
{ const FT0 = foeTicks; foeTicks = function (e, tk) { return FT0(e, e.weSlow > 0 ? tk * 0.7 : tk); }; }
{ const CB0 = combatBeat; combatBeat = function () {
  const r = CB0();
  for (const e of S.ents) { if (e.weSlow > 0) e.weSlow--; if (e.weDis > 0) e.weDis--; }
  return r;
}; }

/* ---------- 效果：了結（收刀勢） ---------- */
const weFreeOn = () => { if (weaponType() === 'dao' && hasSk('dao_shou') && dangerNear()) P.weFree = 1; };
KILL_HOOKS.push(() => { if (weaponType() === 'dao' && hasSk('dao_shou')) P.weFree = 1; });
{ const KD0 = knockDown; knockDown = function (e, how, knew) { const r = KD0(e, how, knew); if (how === 'fight') weFreeOn(); return r; }; }

/* ---------- 效果：弓弩（先射、聽風、省箭、穿楊） ---------- */
{ const FO0 = fightOpen; fightOpen = function (e, byYou) {
  const r = FO0(e, byYou);
  if (!byYou && weAlive(e) && isBow() && hasSk('gong_first') && hasSk('gong_bai') && mdist(e, P) > 1 && mdist(e, P) <= BOW_RANGE && los(P.x, P.y, e.x, e.y)) strike(e, { mult: 1, label: '先射的第二箭' });
  return r;
}; }
{ const B0 = wxBowAdd; wxBowAdd = function () { const v = B0(); return hasSk('gong_ting') && wxLive() && outdoors() && isBow() ? v - WXW.BOW[wxWindLv()] : v; }; }
// 順風的那一邊多一格：風從 V 那邊來，往 −V 吹；目標在 −V 那一側就是順風
function weDownwind(e) {
  if (!wxLive() || !outdoors()) return false;
  const w = wxWind(); if (!w.level) return false;
  const V = { E: [1, 0], W: [-1, 0], N: [0, -1], S: [0, 1] }[w.dir] || [0, 0];
  return (e.x - P.x) * -V[0] + (e.y - P.y) * -V[1] > 0;
}
{ const R0 = foesInReach; foesInReach = function () {
  const r = R0(); if (!isBow() || !hasSk('gong_ting')) return r;
  return r.concat(S.ents.filter(e => !e.dead && isHostile(e) && !e.follow && mdist(e, P) === BOW_RANGE + 1 && los(P.x, P.y, e.x, e.y) && weDownwind(e)));
}; }
{ const PS0 = playerShoot; playerShoot = function (e) {
  const n0 = countItem('s3_arrow'), r = PS0(e);
  if (countItem('s3_arrow') < n0 && hasSk('gong_sheng') && rnd() < 0.3) P.weArw = (P.weArw || 0) + 1;
  return r;
}; }
{ const FP0 = s3FlushP; s3FlushP = function (x, y) { return FP0(x, y) * (hasSk('gong_h1') ? 0.5 : 1); }; }

/* ---------- 效果：戰鬥外（劈柴的手、鐵掌開鎖） ---------- */
let WE_CHAI = 0;
{ const G0 = gatherWood; gatherWood = function (x, y, go) {
  if (!(weaponType() === 'fu' && hasSk('fu_chai'))) return G0(x, y, go);
  const GW = SHL_DATA.CAMP.GATHER, h0 = GW.h, w0 = countItem('wood'), v0 = countItem('wood_wet'), top = !WE_CHAI;
  if (top) { WE_CHAI = 1; GW.h = h0 * 0.7; }   // 跑條完的那一下會再進來一次，只縮一次
  let r; try { r = G0(x, y, go); } finally { if (top) { WE_CHAI = 0; GW.h = h0; } }
  if (go) { const id = countItem('wood_wet') > v0 ? 'wood_wet' : countItem('wood') > w0 ? 'wood' : null; if (id && rnd() < 0.3) { addItem(id, 1); log('斧頭順手，多劈了一份柴。', 'good'); } }
  return r;
}; }
// 鐵掌：身上沒開鎖針，徒手掰（借一支看不見的針走原本的開鎖，斷針那句改掉）
function weBare(fn) {
  if (!hasSk('quan_tie') || countItem('pick')) return fn();
  const it = { id: 'pick', n: 1, weFake: 1 }; P.inv.push(it);
  try { return fn(); } finally {
    const i = P.inv.indexOf(it); if (i >= 0) P.inv.splice(i, 1);
    const L = S.log[S.log.length - 1]; if (L && /開鎖針斷/.test(L.t)) L.t = '你使勁一掰，鎖扣歪了，沒開。';
  }
}
{ const PL0 = pickLock; pickLock = function (kind, k, go) { return weBare(() => PL0(kind, k, go)); }; }
{ const LP0 = UI.lockPrompt; UI.lockPrompt = function (kind, k, L) { return weBare(() => LP0(kind, k, L)); }; }

/* ---------- 書的掉落、師承條件的記帳 ---------- */
// 無名古塚第三層的寶箱：兩成多放一本《刀譜殘本》（WC 生出 bk_dao_jiedao 才放）
{ const TI0 = tombInit; tombInit = function (f) {
  const r = TI0(f);
  if (f === 3 && ITEMS.bk_dao_jiedao && rnd() < 0.2) { const k = Object.keys(S.cont).find(c => OB[c] === O.CHEST); if (k) S.cont[k].items.push({ id: 'bk_dao_jiedao', n: 1 }); }
  return r;
}; }
// 圍獵唱名：前三名記下（釘足的師承）；頭名另給《射經》
{ const HS1 = flHuntSettle; flHuntSettle = function () {
  const h0 = flHunt(), was = h0 && h0.done, r = HS1(), h = flHunt();
  if (h && h.done && !was && !h.out && h.me) {
    const i = flHuntRank().findIndex(q => q.me);
    if (i >= 0 && i <= 2) P.weHuntTop = 1;
    if (i === 0 && ITEMS.bk_gong_ting) { addItem('bk_gong_ting', 1); log('秤手另塞給你一本翻爛了的《射經》：「頭名的彩頭。」', 'good'); }
  }
  return r;
}; }
// 破陣：長兵 35 才教——門檻由「請教」的小卡擋（skill_teach.js），舊的 milPozhen 入口已拿掉。
