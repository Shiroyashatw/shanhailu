/* 《山海錄》FIX-SURV 野外活得下去：兩組玩家的存活率（製作人目標：不進城的玩家準備充足時能過冬；不準備仍然會死）
 * 用法：node tools/audit_surv.js [組=prep,lodge,naive,xiongNaive] [種子數=200] [天數=120] [輸出 JSON 路徑]
 *   曆法一年 120 天（一季 30 天，冬季＝第 91–120 日），所以「120 天」就是「活過第一年、過完第一個冬天」。
 * 載入清單照 tools/audit_lib.js（含生病與流浪商人；不含動態地點，理由見 audit_lib.js）。種子清單同數值抽查。
 *
 * 組（每組都是同一批種子）：
 *   prep        兇名、不進城（不在城裡過夜：客棧不收）、準備充足。以 DEV-BAL2 的借宿策略為底（audit_lodge.js 的 xiongLodge：
 *               兩天一輪，一晚在撿骨師的棚子借宿、一晚在野徑岔口生火露宿；白天在灰窯鎮的天星分號賣貨補貨），再加上：
 *               柴補到 10（秋末與冬天 20）、火折子 5、乾餅 10（兩格）；身上有 50 兩就買油布棚、鋪蓋（各一次）；金創藥水不到 2 瓶時，傍晚改走官道經驛站找天星行商買，再到岔口露宿；
 *               病了吃對症的藥；餓了沒熟食只生吃野菜、山藥、石菇（快斷糧才吃生肉）；野外碰到流浪商人只買缺的（不把藥草賣給他）；
 *               野營 50 看得出前兆以後，看到颶風、寒流的前兆或來襲就去撿骨師的棚子住到過去（sim_sick.js 的 SickPlayer 改寫）。
 *   lodge       對照：DEV-BAL2 的兇名借宿策略（audit_lodge.js 的 xiongLodge；每天進灰窯鎮的天星分號買賣，不會治病）
 *   prepCotton  DEV-SEASON-2：prep 再加「秋末買棉襖」（秋 26 日起回灰窯的傍晚，身上沒有棉襖、錢夠（留 10 兩）就在天星分號買一件穿上）
 *   naive       不準備：平民「不規劃」（audit_agent.js 的 naive：隨機去一個野外地點，餓了才吃、冷了才想生火、不治病）
 *   w2／w2Grace DEV-FAVOR-b：通緝第 2 檔、準備充足；w2Grace 是窯工棚戶恩人（Q5 收留），每晚回棚戶借宿（見 PrepW2）
 *   xiongNaive  不準備：兇名簡易版（audit_agent.js 的 dayXiong：火折子 2、乾餅 3，每三天回鎮一次，晚上一律野外，不治病）
 */
'use strict';
const A = require('./audit_lib');
const P = require('./audit_agent');
const { Lodger } = require('./audit_lodge');
const { SickPlayer } = require('./sim_sick');

const SELL = ['herb_zx', 'leaf_qx', 'vine_du', 'blood_moss', 'leech_gland', 'hide', 'hide_fine', 'ore_fe', 'ore_cu', 'ore_xs', 'bog_iron', 'dogtag', 'beast_core', 'wood_wet', 'ye_cai', 'mush_stone', 'wood_hard'];

class Prep extends SickPlayer {
  // 借 Lodger 的動作層與兩天一輪的日程（super 都指到 Player，兩邊相同）
  gatherHere(kinds, untilHour) { return Lodger.prototype.gatherHere.call(this, kinds, untilHour); }
  lodge() { return Lodger.prototype.lodge.call(this); }
  makeCampOrWait() { return Lodger.prototype.makeCampOrWait.call(this); }
  // 準備充足的人不隨便生吃：生肉、河魚、異獸肉（腹疾 25–50%）留著上火烤，只生吃野菜、山藥、石菇（5%）；快斷糧（飽食 < 10）才什麼都吃
  rawEat(thr) {
    const RAW = this.W.SHL_SICK_DATA.RAW;
    for (let g = 0; g < 6 && this.S.food < thr && !this.dead(); g++) {
      const ok = (x) => x && RAW[x.k] && x.k !== 'ghost_mush' && (RAW[x.k].p <= 0.05 || this.S.food < 10);
      const i = this.S.pack.findIndex(ok); if (i < 0) return;
      this.G.useItem(i); this.rec.raw = (this.rec.raw || 0) + 1; this.settle();
    }
  }
  // 流浪商人：只買缺的（乾餅、藥水、解毒丸、火折子），不把藥草七成賣給他（進城賣比較划算）
  peddle() {
    const PD = this.PD, G = this.G; if (!PD || !PD.here()) return;
    this.rec.peddlerMet = (this.rec.peddlerMet || 0) + 1;
    [['bread', 6], ['pot_hp', 2], ['antidote', 1], ['tinder', 2]].forEach(([k, n]) => {
      for (let g = 0; g < 10 && G.countItem(k) < n; g++) {
        const rows = PD.rows(), i = rows.findIndex((r) => r.k === k); if (i < 0 || this.S.silver < rows[i].price + 10) break;
        if (!G._k.canAdd({ k, n: 1 })) this.freeSlotFor(k);
        const s0 = this.S.silver; if (!PD.buy(i, 1)) break; this.tag('spend', 'ped_' + k, s0 - this.S.silver); this.rec.pedBuy = (this.rec.pedBuy || 0) + 1;
      }
    });
    if (this.S.overlay) this.S.overlay = null;
  }
  // 看天色（野營 50 才看得出前兆；skyInfo 與按「看天色」同一個純函式）：颶風、寒流的前兆或來襲，就去撿骨師的棚子住到過去
  stormSeen() { const I = this.G.skyInfo(), e = this.ev(); const bad = (k) => k === 'typhoon' || k === 'cold'; return bad(I.omen) || bad(I.strike) || (e && e.kind === 'typhoon' && e.phase === 'strike'); }
  hideOut() {
    if (this.S.loc !== 'shigu') { if (this.S.loc !== 'kugu') this.go('kugu', true); this.go('shigu', true); }
    if (this.dead()) return;
    if (this.S.loc === 'shigu' && this.inTown()) { for (let i = 0; i < 6 && this.hour() < 18 && !this.dead(); i++) this.waitPhase(); if (this.lodge()) { this.rec.hid = (this.rec.hid || 0) + 1; return; } }
    if (this.S.scene === 'wild') this.makeCamp({ fire: true }); else if (this.inTown()) this.makeCampOrWait();
  }
  dayPrep() {
    this.treat();
    if (this.stormSeen() && (this.S.scene === 'wild' || this.S.loc === 'shigu')) { this.dayMark(); this.hideOut(); return; }
    Lodger.prototype.dayXiongLodge.call(this); if (!this.dead()) this.treat();
  }
  // 回灰窯的傍晚：賣貨、補足；藥水不夠就經驛站（天星行商）再去岔口露宿
  townEveningX() {
    const G = this.G;
    this.sellAll('market', SELL);
    const late = this.season() === 3 || (this.season() === 2 && this.day() >= 80);
    [['tinder', 5], ['wood', late ? 20 : 10], ['bread', 10]].forEach(([k, n]) => { if (G.countItem(k) < n) this.buy('market', k, n - G.countItem(k), k); });
    [['tarp', 50], ['bedroll', 50]].forEach(([k, keep]) => { if (!G.countItem(k) && this.S.silver >= keep) this.buy('market', k, 1, k); }); // 錢夠（留 30 多兩生活費）就買油布棚、鋪蓋，各一次
    if (G.countItem('pot_hp') < 2 && !this.stormDay() && this.go('yizhan')) {
      const T = P.TOWN_BLD; T.yizhan = { market: 'yz_peddler' };
      try { this.sellAll('market', SELL); this.buy('market', 'pot_hp', 2 - G.countItem('pot_hp'), 'pot_hp'); if (G.countItem('antidote') < 1) this.buy('market', 'antidote', 1, 'antidote'); } finally { delete T.yizhan; }
      this.eat(60);
      if (this.go('chakou')) this.makeCamp({ fire: true });
      return;
    }
    for (let i = 0; i < 4 && this.hour() < 19 && !this.dead(); i++) this.waitPhase();
    this.eat(60);
    if (this.stormDay()) return;
    if (this.go('chakou')) this.makeCamp({ fire: true });
  }
}

class PrepCotton extends Prep {
  townEveningX() { this.cotton(); return super.townEveningX(); }
  cotton() {
    const G = this.G, S = this.S, bid = this.bld('market'); if ((S.equip.chest && S.equip.chest.base === 'cotton') || !bid || !G.isOpen(bid)) return;
    const i = (S.shops[bid] || []).findIndex((r) => r.it.k === 'eq' && r.it.eq.base === 'cotton'); if (i < 0 || !this.enter(bid)) return;
    if (S.silver >= G.buyPrice(G.shopRows()[i]) + 10) {
      if (!S.pack.some((x) => !x)) { const keep = ['tinder', 'wood', 'pot_hp', 'ration', 'bread', 'tarp', 'bedroll', 'stove']; let bi = -1, bv = Infinity; S.pack.forEach((it, j) => { if (it && !keep.includes(it.k) && it.k !== 'eq') { const v = (G.sellPrice(it) || 0) * (it.n || 1); if (v < bv) { bv = v; bi = j; } } }); if (bi >= 0) S.pack[bi] = null; } // 騰一格（同 freeSlotFor 的丟法）
      G.selectShop(i); const s0 = S.silver; G.buy(); this.tag('spend', 'cotton', s0 - S.silver);
      const j = S.pack.findIndex((x) => x && x.k === 'eq' && x.eq.base === 'cotton');
      if (j >= 0) { const old = S.equip.chest; G.useItem(j); this.rec.cotton = (this.rec.cotton || 0) + 1; const k = S.pack.findIndex((x) => x && x.k === 'eq' && x.eq === old); if (k >= 0) G.sell(k, 1); } // 換下來的那件當場賣回（行囊只有 10 格，留著會少一格放貨）
    }
    G.setTab(null);
  }
}

// DEV-FAVOR-b（SPEC-FAVOR 待驗算第 4 項）：通緝第 2 檔（善惡常人；王法 W 每天釘在 22（一天淡不到 20 以下），城門罰 10 兩；釘在 30 罰 18 兩，兩組都在 7 日內餓死，量不出差別）、準備充足。客棧不收，撿骨師營地照收。
//   w2       照 prep 的日程（兩天一輪，一晚撿骨師營地、一晚岔口露宿）
//   w2Grace  窯工棚戶（gd12，灰窯旁的末端點）是恩人：Q5 收留通緝第 2 檔，每晚都回棚戶借宿（每 3 日一晚免費）；白天岔口、青霧藥林採到 14:00，回灰窯賣貨補貨（一天進一次城門）
class PrepW2 extends Prep {
  pin() {
    const S = this.S, L = this.W.SHL_LAW;
    if (!S.wanted.wang) L.addW('wang', 'steal', { dw: 12 });
    if (S.wanted.wang) Object.assign(S.wanted.wang, { w: 22, tier: 2 });
    if (this.o.grace) { const f = this.W.SHL_FAVOR.F(); f.v.gd12 = 80; f.peak.gd12 = 'grace'; }
  }
  lodge() { return this.o.grace && this.S.loc === 'gd12' ? Lodger.prototype.lodge.call(this, 'gd12', 'gd12_1') : super.lodge(); }
  dayPrep() {
    this.pin();
    if (!this.o.grace) return super.dayPrep();
    this.treat();
    if (this.inTown()) this.settle();
    this.dayMark(); if (this.dead()) return;
    if (this.stormSeen() && this.S.loc === 'gd12') { for (let i = 0; i < 6 && this.hour() < 18 && !this.dead(); i++) this.waitPhase(); if (!this.lodge()) this.makeCampOrWait(); return; }
    if (this.go('chakou')) { this.gatherHere(['herb'], 11); if (this.go('qingwu')) this.gatherHere(['herb'], 14); } // 從棚戶直接走（經過灰窯不進城，不過城門）
    if (this.dead()) return;
    if (this.go('chakou') && this.go('huiyao')) {
      const G = this.G; this.sellAll('market', SELL);
      const late = this.season() === 3 || (this.season() === 2 && this.day() >= 80);
      [['tinder', 5], ['wood', late ? 20 : 10], ['bread', 10]].forEach(([k, n]) => { if (G.countItem(k) < n) this.buy('market', k, n - G.countItem(k), k); });
      [['tarp', 50], ['bedroll', 50]].forEach(([k, keep]) => { if (!G.countItem(k) && this.S.silver >= keep) this.buy('market', k, 1, k); });
      if (G.countItem('pot_hp') < 2) this.buy('apoth', 'pot_hp', 2 - G.countItem('pot_hp'), 'pot_hp');
      this.eat(60);
    }
    if (this.dead()) return;
    if (this.go('gd12') && this.lodge()) return;
    if (this.S.scene === 'wild') this.makeCamp({ fire: true }); else this.makeCampOrWait();
  }
}

const GROUPS = {
  prep: (sd) => { const p = new Prep(sd, { xiong: true, lodge: true }); p.dayXiongCare = p.dayPrep; return [p, 'xiong']; },
  prepCotton: (sd) => { const p = new PrepCotton(sd, { xiong: true, lodge: true }); p.dayXiongCare = p.dayPrep; return [p, 'xiong']; },
  lodge: (sd) => { const p = new Lodger(sd, { xiong: true, lodge: true }); p.dayXiongCare = p.dayXiongLodge; return [p, 'xiong']; },
  w2: (sd) => { const p = new PrepW2(sd, { lodge: true }); p.dayXiongCare = p.dayPrep; return [p, 'xiong']; },
  w2Grace: (sd) => { const p = new PrepW2(sd, { lodge: true, grace: true }); p.dayXiongCare = p.dayPrep; return [p, 'xiong']; },
  naive: (sd) => [new P.Player(sd, {}), 'naive'],
  xiongNaive: (sd) => [new P.Player(sd, { xiong: true }), 'xiongNaive'],
};
module.exports = { Prep, PrepCotton, GROUPS };
if (require.main === module) main();
function main() {
  const groups = (process.argv[2] || 'prep,lodge,naive,xiongNaive').split(','), N = +(process.argv[3] || 200), DAYS = +(process.argv[4] || 120), OUT = process.argv[5];
  const quiet = console.error; console.error = () => {};
  const t0 = Date.now(), ALL = {};
  groups.forEach((g) => {
    ALL[g] = A.seeds(N).map((sd) => {
      const [p, st] = GROUPS[g](sd);
      p.TM.on('sick.onset', (e) => { if (e.how !== 'worse') p.rec.sickN = (p.rec.sickN || 0) + 1; });
      const r = p.run(st, DAYS); delete r.events;
      r.sickEnd = p.W.SHL_SICK ? p.W.SHL_SICK.list().map((c) => c.id + ':' + c.sev).join(',') : '';
      return r;
    });
  });
  console.error = quiet;
  if (OUT) require('fs').writeFileSync(OUT, JSON.stringify(ALL));
  console.log('# FIX-SURV 存活率（' + N + ' 種子 × ' + DAYS + ' 天；一年 120 天）\n');
  console.log('| 組 | 30 天 | 60 天 | 90 天 | ' + DAYS + ' 天 | 死亡日 p10／中位／p90 | 死在冬季 | 死因（佔全部種子） | 借宿／有火露宿／沒火露宿（每局平均夜） | 得病次數（每局） | 死時身上有重症 | 腳本例外 |');
  console.log('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
  groups.forEach((g) => {
    const R = ALL[g], alive = (d) => R.filter((r) => !r.dead || r.deathDay > d).length, dd = R.filter((r) => r.dead).map((r) => r.deathDay);
    const cause = {}; R.filter((r) => r.dead).forEach((r) => { const c = P.causeGroup(r.cause); cause[c] = (cause[c] || 0) + 1; });
    const avg = (f) => Math.round(A.mean(R.map(f)) * 10) / 10;
    const win = R.filter((r) => r.dead && r.deathDay >= 91).length;
    console.log('| ' + g + ' | ' + [30, 60, 90, DAYS].map((d) => A.pct(alive(d), N) + '%').join(' | ') + ' | ' + (dd.length ? A.quant(dd, 0.1) + '／' + A.quant(dd, 0.5) + '／' + A.quant(dd, 0.9) : '—')
      + ' | ' + win + ' | ' + (Object.keys(cause).map((c) => c + ' ' + A.pct(cause[c], N) + '%').join('、') || '無') + ' | ' + avg((r) => r.nights.lodge || 0) + '／' + avg((r) => r.nights.campFire) + '／' + avg((r) => r.nights.campNoFire)
      + ' | ' + avg((r) => r.sickN || 0) + ' | ' + R.filter((r) => r.dead && /severe/.test(r.sickEnd)).length + ' | ' + R.filter((r) => r.error).length + ' |');
  });
  console.log('\n（耗時 ' + Math.round((Date.now() - t0) / 1000) + ' 秒）');
}
