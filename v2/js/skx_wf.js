'use strict';
/* V2-WF 武藝乙：盾防、閃躲、輕甲、重甲的新本事（SPEC-V2-SKILL 7.1、7.6）。登記與效果都在這支；格式見 skill.js 檔頭。
 * 載入：放在 child.js 前面（index.html）。只登記資料、包函式，不在載入時掃 SKT。
 *
 * 新的狀態（都記在 P 上，打完一場就清掉；舊存檔沒有就是沒有）：
 *   P.wfLi     立盾：這一手（到你下一次出手前）受傷再減半。run 設 P._wfLiNext，下一個 handStart 換成 P.wfLi。
 *   P.wfHu     護人：還剩幾息；身邊兩格內同行的人被打，由你持盾擋下（照防禦算），用掉就沒。
 *   P.wfBrace  收束：下一次被打中傷害 −40%（穿輕甲），挨到一下就用掉。
 *   P.wfTie    鐵壁：還剩幾息；護甲 +4、速度 ×0.8。
 *   P.wfStag   你失衡（被撲倒、盾被首領的重擊震開）：下一手後搖 +30（那一手是防禦、又有〈刀不離手〉就不慢）。要輕（V2-XB）：
 *              只有「重的」敵人（首領、「大的」、等級 20 以上的獸）先蓄力（日誌有「蓄力」那一句）再打中才會；一場最多一次；第一次日誌說怎麼避。
 *              野獸的重擊在你沒防禦時打中＝撲倒（'pounce'）；首領的重擊在你防禦時打中＝震開（'knock'）。站得住、不動、紮馬免；別人要免往 WF_KNOCK_SAFE 推 f(kind, why)。
 *   P.wfHeld   你被纏住（沉淵祭蛇的撕咬、沼蛭的吸血打中時纏兩手；防禦時纏不住；每一隻只纏一次）：還剩幾手，這段時間往空地走＝掙一下（花一手）。脫身每手扣 2。
 *   P.wfRead   料敵：閃過一擊之後，下一次打中必定會心。
 *   e.wfDull   鈍人兵刃：這個敵人下一擊傷害 ×0.8。
 * 另：game.js attack 會心時叫 wfCritIn()（只加這一行），讓順勢卸認得「會心」。
 * 甲與扒竊（V2-XB 改成只加不減）：沒穿甲（布衣、棉襖這類護甲 6 以下也算）扒竊得手 +5%；輕甲照舊，學了〈貼身〉也 +5%；重甲照舊。野獸察覺不看甲（只有〈夜行〉縮短）。 */

const WF = {
  STAG_W: 30,            // 失衡：下一手後搖 +30
  HELD: 2,               // 被纏幾手
  HOLD_BY: { serpent: 'bleed', serpent_e: 'bleed', leech: 'drain', leech_e: 'drain', wjbig_leech: 'drain', wjbig_leech_e: 'drain' },
  MARCH: 30,             // 穿甲趕路：每 30 步長一點輕甲／重甲（練到 40 左右就不太長了）
  STEAL: 0.05,           // 沒穿甲、輕甲學了貼身：扒竊 +5%
  HEAVY_LV: 20           // 撲倒：等級到這裡的獸才撲得倒你（山豬 15 不算；首領、「大的」都算）
};
const WF_KNOCK_SAFE = [(k) => typeof weGuard === 'function' && weGuard(k)];   // 「不會失衡」：f(kind 'pounce'|'knock', why) 回 true 就免。預設接〈紮馬〉（skx_we.js weGuard）
let WF_ATK = null, WF_K = null, WF_CRIT = 0, WF_GUARD = 0, WF_DEFER = null;
const wfChest = () => (eqItem('chest') || {}).ac || '';
const wfLight = () => wfChest() === 'light', wfHeavy = () => wfChest() === 'heavy';
const wfShieldF = () => clamp(0.4 - profLv('dun') * 0.002, 0.2, 0.4);   // 持盾防禦的受傷倍率（combat.js foeAct 同一式）
const wfMates = () => S.ents.filter(f => f.follow && !f.dead && !f.down && mdist(f, P) <= 2);
const wfMany = () => S.ents.filter(e => !e.dead && isHostile(e) && !e.follow && (e.k !== 'mon' || e.aw) && mdist(e, P) <= 6).length >= 3;
const wfAff = (who) => { const e = S.ents.find(x => x.def === who && !x.dead); return e ? e.aff || 0 : 0; };
const WF_KNOWN = () => (SHL_DATA.REL && SHL_DATA.REL.TIERS ? SHL_DATA.REL.TIERS.known : 15);
const wfNeedShield = () => (hasShield() ? '' : '要持盾。');
const wfAdj = () => foesInReach().filter(e => mdist(e, P) === 1);

/* ---------- 登記：盾防 dun ---------- */
skHow('dun', '立盾、推盾、護人');
skDef({ id: 'dun_jia', prof: 'dun', lv: 10, n: '架擋', ic: 'sk_guard',
  d: '持盾防禦時多擋一成傷害（盾防 0 時從擋六成變成擋七成；盾防越高擋得越多，照樣再多一成）。' });
skDef({ id: 'dun_tui', prof: 'dun', lv: 30, kind: 'act', use: 'fight', n: '推盾', ic: 'sk_shield', cd: 4, fat: 4, hv: 90,
  d: '持盾，打鬥中對貼身的敵人用：盾面一頂，60% 傷害，把人推開——野外的敵人行動條歸零（重新起跑），人被推退一格。輕招（後搖 90）。冷卻 4、疲累 +4。',
  can: () => wfNeedShield() || (isBow() ? '拿著弓弩推不了盾。' : ''),
  run(ctx) {
    const e = ctx.tgt; if (!e || mdist(e, P) !== 1) return log('推盾要貼身。');
    const d = ctx.hit(e, 0.6); gainProf('dun', 5, foeLv(e));
    if (d <= 0 || e.dead || e.hp <= 0) return;
    if (e.k === 'mon') { e.bar = Math.min(e.bar || 0, 0); log(`你用盾把${eName(e)}頂了出去，牠得重新起步。`, 'good'); }
    else { const nx = e.x + Math.sign(e.x - P.x), ny = e.y + Math.sign(e.y - P.y); if (passable(nx, ny, e) && !entAt(nx, ny)) moveEnt(e, nx, ny); log(`你用盾把${eName(e)}推開一步。`, 'good'); }
    UI.float(e.x, e.y, '推開', '#9fc3e8');
  } });
skDef({ id: 'dun_lidun', prof: 'dun', lv: 40, kind: 'act', use: 'fight', way: 'teach', tgt: 'self', n: '立盾', ic: 'sk_wall', cd: 5, fat: 4, hv: 200,
  d: '持盾，打鬥中用：把盾立在身前，之後兩息不出手（後搖 200），這段時間照防禦算、受的傷再減半（反震照算）。冷卻 5、疲累 +4。',
  teach: [{ who: 'np_huo', fee: 30, hrs: 4, why: () => (repOf('dawn') < 15 ? '要破曉聲望 15' : '') }],
  can: wfNeedShield,
  run(ctx) { ctx.def = 1; P._wfLiNext = 1; gainProf('dun', 2); log('你把盾往地上一頓，整個人縮在盾後。'); UI.float(P.x, P.y, '立盾', '#9fc3e8'); } });
skDef({ id: 'dun_hu', prof: 'dun', lv: 50, kind: 'act', use: 'fight', way: 'teach', tgt: 'self', n: '護人', ic: 'sk_guard', cd: 5, fat: 3, hv: 80,
  d: '持盾，打鬥中用：之後三息內，身邊兩格內同行的人（護送的、跟著你的）要挨打時，你搶上去用盾替他擋下那一擊（照持盾防禦算傷害），擋一次。身邊沒有同行的人用不了。後搖 80、冷卻 5、疲累 +3。',
  teach: [{ who: 'np_huo', hrs: 4, why: () => (repOf('dawn') < 20 ? '要破曉聲望 20' : '') }],
  can: () => wfNeedShield() || (wfMates().length ? '' : '身邊沒有同行的人（護送的、跟著你的）。'),
  run() { P.wfHu = 3; const m = wfMates()[0]; log(`你橫盾站到${m ? eName(m) : '同伴'}身前。`); UI.float(P.x, P.y, '護人', '#9fc3e8'); } });
skDef({ id: 'dun_bi', prof: 'dun', lv: 60, n: '盾不離臂', ic: 'sk_shield', d: '持盾時，箭與弩（弩手、機關弩）、落石（地城陷阱、坑道）的傷害 −30%。' });
skDef({ id: 'dun_h1', prof: 'dun', lv: 60, hid: 1, way: 'luck', n: '不動', ic: 'sk_wall', luck: { kind: 'count', n: 3, hint: '持盾擋下首領的重擊' },
  d: '持盾防禦時，首領蓄力的重擊震不動你：不會失衡（下一手不會慢三成），唸咒、吟唱也不會被打斷。' });
skDef({ id: 'dun_h2', prof: 'dun', lv: 40, hid: 1, way: 'luck', n: '城頭', ic: 'sk_wall', luck: { kind: 'event', hint: '換防或獸潮那幾天，接下守牆（守柵）的差事並守完一夜' },
  d: '身邊 6 格內盯上你的敵人有三個以上時，護甲 +2。' });

/* ---------- 登記：閃躲 shan ---------- */
skHow('shan', '墊步');
skDef({ id: 'shan_ce', prof: 'shan', lv: 10, n: '側步', ic: 'sk_dodge', d: '敵人蓄過力的那一記重擊，打中你的機會 −10%（閃避 +10%）。' });
skDef({ id: 'shan_dian', prof: 'shan', lv: 35, kind: 'act', use: 'fight', tgt: 'self', n: '墊步', ic: 'sk_wind', cd: 4, fat: 3, hv: 70,
  d: '打鬥中用：腳下一墊，到你下一手之前閃避 +30%，這一手只花七成的時間（後搖 70，行動條往前拉 30%）。冷卻 4、疲累 +3。',
  run(ctx) { ctx.eva = 0.3; gainProf('shan', 4); log('你腳下一墊，身子往旁邊讓了半步。'); UI.float(P.x, P.y, '墊步', '#9fd3f0'); } });
skDef({ id: 'shan_gun', prof: 'shan', lv: 40, way: 'teach', n: '滾地', ic: 'sk_dodge',
  d: '落石、陷阱（地城、古墓的機關、盜洞竹籤、坑道落石）的傷害減半。',
  teach: [{ who: 'gs_k1', fee: 25, hrs: 4, why: () => (wfAff('gs_k1') < WF_KNOWN() ? `要跟他熟識（好感 ${WF_KNOWN()}）` : '') },
    { who: 'hs_sk1', fee: 25, hrs: 4, why: () => (wfAff('hs_sk1') < WF_KNOWN() ? `要跟他熟識（好感 ${WF_KNOWN()}）` : '') }] });
skDef({ id: 'shan_tuo', prof: 'shan', lv: 50, n: '脫身', ic: 'sk_hand', d: '被纏住（祭蛇纏身、沼蛭吸住，原本兩手走不開）時掙脫快一倍：一手就掙開。' });
skDef({ id: 'shan_qing', prof: 'shan', lv: 75, n: '身輕', ic: 'sk_wind', d: '每閃過一擊，疲累 −3。' });
skDef({ id: 'shan_h1', prof: 'shan', lv: 60, hid: 1, way: 'luck', n: '料敵', ic: 'sk_eye', luck: { kind: 'count', n: 5, hint: '一場架裡連閃三擊' },
  d: '閃過一擊之後，你下一次打中必定會心。' });
skDef({ id: 'shan_h2', prof: 'shan', lv: 45, hid: 1, way: 'luck', n: '霧裡', ic: 'sk_moon', luck: { kind: 'event', hint: '紅霧潮（或大潮的霧）裡，在野外打贏一場' },
  d: '在戶外起霧、下雪與夜裡（21 時到 6 時），閃避 +10%。' });

/* ---------- 登記：輕甲 qing ---------- */
skHow('qing', '穿著輕甲趕路（每 30 步，練到 40 左右）'); skHow('qing', '收束');
skDef({ id: 'qing_shu', prof: 'qing', lv: 10, n: '束緊', ic: 'sk_armor_l', d: '穿輕甲時，疲累到 85 才開始拖慢手腳（原本 80 起：速度、腳程 −15%，命中 −15%）。' });
skDef({ id: 'qing_shou', prof: 'qing', lv: 30, kind: 'act', use: 'fight', tgt: 'self', n: '收束', ic: 'sk_guard', cd: 5, fat: 2, hv: 80,
  d: '穿輕甲，打鬥中用：把甲扣緊，下一次被打中的傷害 −40%（這場打完還沒挨打就散）。後搖 80、冷卻 5、疲累 +2。',
  can: () => (wfLight() ? '' : '要穿輕甲。'),
  run() { P.wfBrace = 1; gainProf('qing', 2); log('你把甲帶一緊，肩背收攏。'); UI.float(P.x, P.y, '收束', '#9fd3f0'); } });
skDef({ id: 'qing_xie', prof: 'qing', lv: 40, n: '順勢卸', ic: 'sk_armor_l', d: '穿輕甲時，挨到重擊或會心一擊的傷害 −25%。' });
skDef({ id: 'qing_tie', prof: 'qing', lv: 50, way: 'book', book: 'bk_qing_tie', bk: { n: '甲冑修補', price: 80, at: ['pipu'] }, n: '貼身', ic: 'sk_armor_l',
  d: '穿輕甲扒竊跟沒穿甲一樣手輕：得手 +5%（布衣、棉襖本來就算沒穿甲）。' });
skDef({ id: 'qing_ye', prof: 'qing', lv: 60, way: 'teach', n: '夜行', ic: 'sk_moon', d: '穿輕甲時，夜裡（21 時到 6 時）野獸察覺你的距離 −2。',
  teach: [{ who: 'yc_crow', fee: 30, hrs: 4, why: () => (wfAff('yc_crow') < WF_KNOWN() ? `要跟他熟識（好感 ${WF_KNOWN()}）` : '') }] });
skDef({ id: 'qing_h2', prof: 'qing', lv: 50, hid: 1, way: 'luck', n: '蛇蛻', ic: 'sk_poison', luck: { kind: 'find', hint: '瘴澤裡一張掛在樹上、比人還長的蛇蛻，披過一回' },
  d: '穿輕甲時，瘴氣累積 −25%、瘴氣陷阱染上瘴病的機會 −25%，被咬中毒有四分之一甩得掉。' });

/* ---------- 登記：重甲 zhong ---------- */
skHow('zhong', '穿著重甲趕路（每 30 步，練到 40 左右）'); skHow('zhong', '鐵壁、撞');
skDef({ id: 'zhong_zhan', prof: 'zhong', lv: 10, n: '站得住', ic: 'sk_armor_h', d: '穿重甲時，不會被大獸蓄力的重擊撲倒（撲倒：下一手慢三成）。' });
skDef({ id: 'zhong_tie', prof: 'zhong', lv: 40, kind: 'act', use: 'fight', tgt: 'self', n: '鐵壁', ic: 'sk_wall', cd: 6, fat: 4, hv: 80,
  d: '穿重甲，打鬥中用：三息內護甲 +4，但你的速度 −20%（行動條慢兩成）。後搖 80、冷卻 6、疲累 +4。',
  can: () => (wfHeavy() ? '' : '要穿重甲。'),
  run() { P.wfTie = 3; gainProf('zhong', 2); log('你沉肩落胯，甲片一片片壓實。（護甲 +4，三息）'); UI.float(P.x, P.y, '鐵壁', '#c9d4de'); } });
skDef({ id: 'zhong_xing', prof: 'zhong', lv: 50, way: 'teach', n: '負甲行軍', ic: 'sk_boot', d: '身上重甲的重量只算一半（負重輕了，腳程、疲累都跟著輕）。',
  teach: [{ who: 'bh_wu', hrs: 4, why: () => (milF() === 'wl' || repOf('warlord') >= 10 ? '' : '要在白虎軍服役，或白虎軍聲望 10') }] });
skDef({ id: 'zhong_zhuang', prof: 'zhong', lv: 50, kind: 'act', use: 'fight', way: 'teach', n: '撞', ic: 'sk_stun', cd: 5, fat: 5, hv: 110,
  d: '穿重甲，打鬥中對貼身的敵人用：用身子撞過去，傷害是一般出手的（護甲÷25）倍——最少五成、最多十成；撞中讓對方失衡一息（首領五成穩住）。後搖 110、冷卻 5、疲累 +5。',
  teach: [{ who: 'bh_wu', hrs: 4, why: () => (milF() === 'wl' || repOf('warlord') >= 15 ? '' : '要在白虎軍服役，或白虎軍聲望 15') }],
  can: () => (!wfHeavy() ? '要穿重甲。' : inFight() && isBow() && !wfAdj().length ? '撞要貼身。' : ''),
  run(ctx) {
    let e = ctx.tgt; if (!e || mdist(e, P) !== 1) e = wfAdj()[0]; if (!e) return log('撞要貼身。');
    const m = clamp(armorVal() / 25, 0.5, 1), d = ctx.hit(e, m, { label: '撞' }); gainProf('zhong', 5, foeLv(e));
    if (d <= 0 || e.dead || e.hp <= 0) return;
    if (e.k === 'mon' && FOE[e.mon].boss && rnd() < 0.5) return log(`${eName(e)}穩住了。`);
    stagger(e); log(`${eName(e)}被你撞得失去平衡。`, 'good'); UI.float(e.x, e.y, '失衡', '#f2b441');
  } });
skDef({ id: 'zhong_dun', prof: 'zhong', lv: 60, n: '鈍人兵刃', ic: 'sk_armor_h', d: '穿重甲挨打時，兩成讓那個敵人下一擊的傷害 −20%。' });
skDef({ id: 'zhong_h2', prof: 'zhong', lv: 50, hid: 1, way: 'luck', n: '鐵人', ic: 'sk_heart', luck: { kind: 'event', hint: '在前線穿重甲打完一場守陣沒倒下' },
  d: '穿重甲、生命不到一半時，護甲 +2。' });

// 行動條的後搖表（SPEC-ATB §9.1 W 表各補了一列）：跑道、預測讀得到
Object.assign(SHL_DATA.ATB.ACT, { dun_tui: { w: 90 }, dun_lidun: { w: 200 }, dun_hu: { w: 80 }, shan_dian: { w: 70 }, qing_shou: { w: 80 }, zhong_tie: { w: 80 }, zhong_zhuang: { w: 110 } });

/* ---------- 效果：挨打的那一下 ---------- */
// 會心（game.js attack 叫）：順勢卸認得
function wfCritIn() { WF_CRIT = 1; }
{ const H0 = hurtMult; hurtMult = function () {
  let m = H0();
  if (WF_GUARD) m *= wfShieldF() * (hasSk('dun_jia') ? (wfShieldF() - 0.1) / wfShieldF() : 1);   // 護人：你替人擋，照持盾防禦算
  else if (P.defend && hasShield() && hasSk('dun_jia')) m *= (wfShieldF() - 0.1) / wfShieldF();   // 架擋：持盾防禦多擋一成（防禦的倍率在 foeAct 裡另乘）
  if (P.wfLi) m *= 0.5;
  if (P.wfBrace && wfLight()) { m *= 0.6; P.wfBrace = 0; log('甲扣得緊，這一下卸掉了四成。', 'good'); }
  if ((WF_K === 'heavy' || WF_CRIT) && wfLight() && hasSk('qing_xie')) m *= 0.75;
  if (WF_ATK && WF_ATK.wfDull) m *= 0.8;
  if (WF_ATK && WF_K === 'spell' && WF_ATK.k === 'mon' && /箭|弩/.test(FOE[WF_ATK.mon].spell.name) && hasShield() && hasSk('dun_bi')) m *= 0.7;
  return m;
}; }
// 失衡（撲倒、震開）：下一手後搖 +30；一場一次，第一次說怎麼避
const wfBigFoe = (e) => { const E = FOE[e.mon]; return !!(E.boss || e.boss || isBigBeast(e) || E.lv >= WF.HEAVY_LV); };
function wfKnock(why, kind) {
  if (P.wfStag || P.wfStagN || S.over) return false;
  if (WF_KNOCK_SAFE.some(f => f(kind, why))) return false;
  P.wfStag = P.wfStagN = 1; log(`${why}：你下一手慢了三成。`, 'bad'); UI.float(P.x, P.y, '失衡', '#f2b441');
  if (!P.wfStagTold) { P.wfStagTold = 1; log(kind === 'pounce' ? '（大獸蓄力那一下最兇：舉起防禦、或退開一步讓牠撲空，就撲不倒你。）' : '（首領蓄力的重擊硬接會被震開：退開一步讓它落空，就不會。）', 'sys'); }
  return true;
}
function wfDodged() {
  if (hasSk('shan_qing') && P.fat > 0) { P.fat = clamp(P.fat - 3, 0, 100); UI.float(P.x, P.y - 0.5, '疲累 −3', '#9fd3f0'); }
  if (hasSk('shan_h1')) P.wfRead = 1;
}
// 被打中之後：鈍人兵刃、撲倒、震開、纏住、蛇蛻甩毒
function wfHurt(e, k, o) {
  if (e && wfHeavy() && hasSk('zhong_dun') && rnd() < 0.2) { e.wfDull = 1; log(`${eName(e)}的兵刃砸在甲上，一時發麻。（下一擊 −20%）`, 'good'); }
  if (!e || e.k !== 'mon' || S.over) return;
  const E = FOE[e.mon];
  if (k === 'heavy' && o.charged && wfBigFoe(e)) {   // 先蓄力（有預兆）的重擊才會
    if (o.def) { if ((E.boss || e.boss) && !(hasShield() && hasSk('dun_h1'))) wfKnock(`${E.name}的重擊把你的架勢震開了`, 'knock'); }
    else if (E.beast && !(wfHeavy() && hasSk('zhong_zhan'))) wfKnock(`${E.name}把你撲倒在地`, 'pounce');
  }
  if (WF.HOLD_BY[e.mon] === k && !o.def && !e.wfHeldN && !(P.wfHeld > 0)) { e.wfHeldN = P.wfHeld = WF.HELD; log(`${E.name}${k === 'drain' ? '吸在你身上' : '纏住了你'}，一時走不開。（往外走＝掙扎，${hasSk('shan_tuo') ? 1 : WF.HELD} 手；照樣能出手，防禦時牠纏不住）`, 'bad'); UI.float(P.x, P.y, '被纏', '#c79bff'); }
  if (P.poison > o.poison && wfLight() && hasSk('qing_h2') && rnd() < 0.25) { P.poison = o.poison; log('毒順著甲縫滑開了，沒滲進來。', 'good'); }
}
{ const FA0 = foeAct; foeAct = function (e) {
  const k = foeIntent(e), charged = !!e.charged, hp0 = P.hp, o = { def: !!P.defend, poison: P.poison || 0, charged };
  let ev = 0; if (k === 'heavy' && charged && hasSk('shan_ce')) { ev = 0.1; P.evade = (P.evade || 0) + ev; }
  const A = WF_ATK, K0 = WF_K; WF_ATK = e; WF_K = k; let r;
  try { r = FA0(e); } finally { WF_ATK = A; WF_K = K0; if (ev) P.evade = Math.max(0, (P.evade || 0) - ev); }
  if (!r || ['guard', 'charge', 'chant'].includes(k)) return r;
  if (e.wfDull) delete e.wfDull;   // 出過手就用掉
  if (/^你閃過了/.test(lastLog())) wfDodged();
  else if (P.hp < hp0) wfHurt(e, k, o);
  return r;
}; }
{ const AT0 = attack; attack = function (a, d) {
  if (d && d !== P && d.follow && a !== P && !d.dead && P.wfHu > 0 && hasShield() && mdist(d, P) <= 2) {   // 護人
    P.wfHu = 0; log(`你搶上一步，用盾替${eName(d)}擋下${eName(a)}這一下。`, 'good'); UI.float(P.x, P.y, '護人', '#9fc3e8'); gainProf('dun', 4, a.lvl);
    WF_GUARD = 1; try { return AT0(a, P); } finally { WF_GUARD = 0; }
  }
  if (d !== P || a === P) return AT0(a, d);
  const hp0 = P.hp, o = { def: !!P.defend, poison: P.poison || 0 }, A = WF_ATK; WF_ATK = a; WF_CRIT = 0; let r;
  try { r = AT0(a, d); } finally { WF_ATK = A; WF_CRIT = 0; }
  if (a.wfDull) delete a.wfDull;
  if (!r && /躲開了/.test(lastLog())) wfDodged(); else if (P.hp < hp0) wfHurt(a, 'atk', o);
  return r;
}; }
// 不動：持盾防禦時吟唱不被打斷（吟唱中本來就舉不了盾，這裡只是保險）
{ const C0 = chantHurt; chantHurt = function (d, heavy) { if (P.defend && hasShield() && hasSk('dun_h1')) return; return C0(d, heavy); }; }
// 料敵：下一次打中必定會心
{ const S0 = strike; strike = function (e, o) { if (!(P.wfRead && hasSk('shan_h1'))) return S0(e, o); const d = S0(e, Object.assign({}, o, { must: 1 })); if (d > 0) P.wfRead = 0; return d; }; }

/* ---------- 效果：護甲、閃避、速度、疲累 ---------- */
{ const AV0 = armorVal; armorVal = function () {
  let a = AV0();
  if (P.wfTie > 0 && wfHeavy()) a += 4;   // 鐵壁
  if (wfHeavy() && hasSk('zhong_h2') && P.hp < maxHp() / 2) a += 2;   // 鐵人
  if (hasSk('dun_h2') && wfMany()) a += 2;   // 城頭
  return a;
}; }
const wfFogNight = () => outdoors() && (/fog|snow|blizzard/.test(wxHere()) || isNight());
{ const D0 = dodgeChance; dodgeChance = function () { return D0() + (hasSk('shan_h2') && wfFogNight() ? 0.1 : 0); }; }
// 束緊：疲累 80–84 當作 79 算（速度、腳程、命中）
const wfShu = (f) => function () { if (!(P.fat >= 80 && P.fat < 85 && wfLight() && hasSk('qing_shu'))) return f.apply(this, arguments); const v = P.fat; P.fat = 79; try { return f.apply(this, arguments); } finally { P.fat = v; } };
{ const PS0 = playerSpeed; playerSpeed = function () { const v = wfShu(PS0)(); return P.wfTie > 0 ? Math.round(v * 0.8 * 10) / 10 : v; }; }
hitChance = wfShu(hitChance);
{ const SM0 = wfShu(stepMins); stepMins = function () {
  const ac = wfChest();
  if ((ac === 'light' || ac === 'heavy') && outdoors() && !inTown(P.x, P.y) && (P.wfMarch = (P.wfMarch || 0) + 1) >= WF.MARCH) { P.wfMarch = 0; gainProf(ac === 'light' ? 'qing' : 'zhong', 1, 25); }   // 穿甲趕路
  return SM0();
}; }
// 負甲行軍：重甲的重量算一半
{ const CN0 = carryNow; carryNow = function () {
  let w = CN0(); if (!hasSk('zhong_xing')) return w;
  for (const s of EQ_SLOTS) { const I = eqItem(s); if (I && I.ac === 'heavy') w -= (I.w || 0) / 2; }
  return w;
}; }

/* ---------- 效果：每一手、每一息、打完 ---------- */
{ const HS0 = handStart; handStart = function (o, steps) {
  HS0(o, steps);
  if (o.chant) return;
  P.wfLi = P._wfLiNext ? 1 : 0; P._wfLiNext = 0;
  if (P.wfHeld > 0) P.wfHeld = Math.max(0, P.wfHeld - (hasSk('shan_tuo') ? 2 : 1));
}; }
{ const PT0 = passTime; passTime = function (mins, o) {
  if (o && o.w && P.wfStag) {
    P.wfStag = 0;
    if (o.def && typeof weGuard === 'function' && weGuard('stagdef')) log('你刀不離手，架勢沒散。', 'good');   // 刀不離手：失衡時照樣防得住
    else o = Object.assign({}, o, { w: o.w + WF.STAG_W });
  }
  return PT0(mins, o);
}; }
{ const CB0 = combatBeat; combatBeat = function () {
  CB0();
  if (P.wfTie > 0 && --P.wfTie === 0) log('鐵壁的勁散了。');
  if (P.wfHu > 0) P.wfHu--;
}; }
// 打完一場（身邊沒有敵人）：暫時的狀態都清掉
{ const TP0 = tickPlayer; tickPlayer = function (o) {
  TP0(o);
  if ((P.wfTie || P.wfHu || P.wfBrace || P.wfStag || P.wfStagN || P.wfHeld || P.wfRead || P.wfLi) && !dangerNear()) P.wfTie = P.wfHu = P.wfBrace = P.wfStag = P.wfStagN = P.wfHeld = P.wfRead = P.wfLi = 0;
}; }
// 被纏住：往空地走＝掙扎一下（花一手）
{ const TM0 = tryMove; tryMove = function (dx, dy, atk) {
  if (P.wfHeld > 0 && !atk && !S.over && !entAt(P.x + dx, P.y + dy) && dangerNear()) {
    const left = P.wfHeld - (hasSk('shan_tuo') ? 2 : 1);
    log(left > 0 ? `你掙了一下，還沒掙開（再 ${left} 手）。` : '你一扭身，掙開了。'); endTurn(); return true;
  }
  return TM0(dx, dy, atk);
}; }

/* ---------- 效果：落石、陷阱、箭（滾地、盾不離臂） ---------- */
// 地城、古墓的陷阱：觸發時換一份傷害打過折的資料（落石、機關弩也吃盾不離臂；屍毒刺、瘴氣、絆索只吃滾地）
{ const TS0 = trapSpring; trapSpring = function (kind) {
  const T = TRAPS[kind]; if (!T || !(T.hp || T.hpPct)) return TS0(kind);
  const m = (hasSk('shan_gun') ? 0.5 : 1) * ((kind === 'rock' || kind === 'bolt') && hasShield() && hasSk('dun_bi') ? 0.7 : 1);
  if (m >= 1) return TS0(kind);
  TRAPS[kind] = Object.assign({}, T, T.hp ? { hp: T.hp * m } : {}, T.hpPct ? { hpPct: T.hpPct * m } : {});
  try { return TS0(kind); } finally { TRAPS[kind] = T; }
}; }
// 盜洞的竹籤（古墓入口）
{ const TE0 = tombEnter; tombEnter = function (f, hole) {
  if (!hole || !hasSk('shan_gun')) return TE0(f, hole);
  const h = GZ_HOLE.hp; GZ_HOLE.hp = h * 0.5; try { return TE0(f, hole); } finally { GZ_HOLE.hp = h; }
}; }
// 坑道落石（gather.js）：傷害直接扣在裡面，先把倒下延後、扣完再退回折掉的那一份
{ const PD0 = playerDie; playerDie = function (cause) { if (WF_DEFER) { WF_DEFER.push(cause); return; } return PD0(cause); }; }
{ const GM0 = gatherMishap; gatherMishap = function (area, kind) {
  const W = SHL_DATA.WILDS[AREA_ID[area]], A = W && W.ambush, m = (hasSk('shan_gun') ? 0.5 : 1) * (hasShield() && hasSk('dun_bi') ? 0.7 : 1);
  if (!A || A.on !== kind || A.enemy || m >= 1) return GM0(area, kind);
  const hp0 = P.hp; WF_DEFER = []; let r;
  try { r = GM0(area, kind); } finally {
    const dd = WF_DEFER; WF_DEFER = null;
    const lost = hp0 - P.hp, back = lost > 0 ? lost - Math.max(1, Math.ceil(lost * m)) : 0;
    if (back > 0) { P.hp += back; log(`你${hasSk('shan_gun') ? '就地一滾' : '舉盾一擋'}，卸掉了 ${back} 點。`, 'good'); UI.float(P.x, P.y - 0.5, '+' + back, '#8fd07f'); }
    if (dd.length && P.hp <= 0) PD0(dd[0]);
  }
  return r;
}; }

/* ---------- 效果：瘴與毒（蛇蛻） ---------- */
{ const MT0 = miasmaTick; miasmaTick = function (o) {
  const z = S.zz, p0 = z ? z.p : 0; MT0(o);
  if (z && S.zz === z && z.p > p0 && wfLight() && hasSk('qing_h2')) z.p = p0 + (z.p - p0) * 0.75;
}; }
{ const SC0 = sickCatch; sickCatch = function (id, p, how) { return SC0(id, id === 'zhang' && how === 'trap' && p < 1 && wfLight() && hasSk('qing_h2') ? p * 0.75 : p, how); }; }

/* ---------- 甲與扒竊（只加不減）、夜行 ---------- */
// 沒穿甲（布衣、棉襖這類護甲 6 以下也算）手輕 +5%；輕甲學了貼身也一樣；重甲照舊
const wfLightHand = () => { const I = eqItem('chest') || {}; return !(I.armor >= 6) || (I.ac === 'light' && hasSk('qing_tie')); };
{ const SP0 = stealP; stealP = function (sleeping) { const p = SP0(sleeping); return wfLightHand() ? Math.min(STEAL.hi, p + WF.STEAL) : p; }; }
{ const N0 = notices; notices = function (e) {
  const r = N0(e); if (!r || !(wfLight() && hasSk('qing_ye') && outdoors() && isNight()) || !playerOut()) return r;
  const d = mdist(e, P);
  return d > HEAR && d > Math.max(1, seeRange() - 2) && !(typeof seZhe === 'function' && seZhe(e)) ? false : r;
}; }
