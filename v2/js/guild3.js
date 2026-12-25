'use strict';
/* V2-9W 洪爐會、皮匠行的外區分會：鎮北、鎮東、鎮南各一處，掛進 guild2.js 的 XZ_BR，階級、熟不熟、掌事、小帳都走那一套。牌子畫在 art_guild3.js。
 * 差事多一種 yw＝跑一趟（帶著 use 的東西去找 to 那個人，再回來交差），行會之間的往來都用它；mg 沿用 guild2.js 的小遊戲與檢定，use＝動手時用掉的料。
 * hot：[什麼時候, 換成的標題]，那陣子酬銀 ×YW.HOT、聲望 +1（季節或 evt_out.js 的大事）。沒有新的存檔欄位。 */
const YW = { HOT: 1.5, BOTH: 1.1 };
const YW_G = ['honglu', 'pijiang'], ywSea = (n) => () => SHL_TIME.seasonOf(S.t) === n, ywEvt = (m) => () => !!ygOf(m);
Object.assign(XZ_BR, {
  honglu: [
    { id: 'bei', map: 'zhenbei', n: '鎮北分會', who: 'zb_smith', at: '甲坊', sign: [74, 30],
      say: ['「會裡來的？袖子捲起來，牆上的鐵件等著呢。」', '「又是你。上回那根鐵栓，風颳三天沒鬆。」', '「自己人，爐子你隨便用。先看看今天的活。」'],
      qg: '「三隻眼的？好，歪半分的榫頭就交給你看。」',
      jobs: [
        ['order', 'xr_ti', 1, 0, 2, { title: '替鎮北驛打蹄鐵 ×1' }],
        ['mg', 'yw_wall', 1, 0, 2, { title: '修城頭：釘牢弩機的鐵件', h: 2, pay: { g: 18, rep: 2 }, hot: [ywSea(3), '急：城頭的弩機凍裂了'] }],
        ['supply', 'hyn_stone', 2, 0, 2, { title: '墊爐腳的寒淵黑石 ×2', race: ['kuafu', '扛石頭墊爐腳', '別人兩個人抬一塊，你一手一塊，爐腳墊得穩穩的。'] }],
        ['yw', null, 1, 0, 2, { title: '拿錘柄皮繩：找皮匠行', to: 'xc_qiuk', tsay: '「皮繩？早搓好了。跟甲坊說，濕了要晾，別烤。」', pay: { g: 12, rep: 1 } }]] },
    { id: 'dong', map: 'zhendong', n: '鎮東分會', who: 'zd_quarter', at: '青龍軍需處', sign: [72, 37],
      say: ['「洪爐會的活也歸我記帳。修船、修犁，都算工錢。」', '「你來了。上回那條錨鍊，船家說沒再鏽。」', '「熟手來了，帳我都先替你寫好一行。」'],
      qg: '「你那隻手自己做的？那船上的滑輪你一定會修。」',
      jobs: [
        ['order', 'hoe', 1, 0, 2, { title: '給屯田兵打鋤頭 ×1' }],
        ['mg', 'yw_ship', 1, 0, 2, { title: '修船：接好斷掉的錨鍊', h: 2, pay: { g: 18, rep: 2 }, hot: [ywEvt('zhendong'), '急：霉雨把錨鍊鏽斷了'] }],
        ['mg', 'yw_ore', 1, 0, 2, { title: '認料：挑出含鐵多的礦', h: 1, pay: { g: 10, rep: 1 }, race: ['maomin', '聞出受潮的礦', '你湊近聞一聞，哪筐在雨裡放過、哪筐是乾的，一筐也沒說錯。'] }],
        ['yw', null, 1, 0, 2, { title: '送錐子和釦子到皮匠行', to: 'yw_geng', tsay: '「錐子尖，釦子亮，正好。我這雙手又能開工了。」', pay: { g: 12, rep: 1 } }]] },
    { id: 'nan', map: 'zhennan', n: '鎮南分會', who: 'xd_tong', at: '叮噹銅鋪', sign: [85, 16],
      say: ['「噹！聽見沒？這聲音才叫好銅。會裡的活在這兒。」', '「噹噹！是你啊。上回補的壺，一滴也沒漏。」', '「老搭檔來了！錘子給你留了順手的那把。」'],
      qg: '「噹！你那隻手一動，聲音比我的銅還清。」',
      jobs: [
        ['order', 'blade_short', 1, 0, 2, { title: '割甘蔗的短刃 ×1' }],
        ['mg', 'yw_pot', 1, 0, 2, { title: '補銅壺：壺底一個洞', h: 2, pay: { g: 16, rep: 2 }, hot: [ywSea(1), '急：涼茶攤的壺燒穿了'] }],
        ['supply', 'yzu_ore', 3, 0, 2, { title: '鑄銅鈴的赤銅礦 ×3', race: ['yanhuo', '空手撥炭看爐火', '你把手伸進爐口撥了撥炭，火色一下就勻了。秦師傅看得忘了敲。'] }],
        ['yw', null, 1, 0, 2, { title: '合做馬具：送赤銅 ×2 到皮匠行', use: { ore_cu: 2 }, to: 'yw_meng', tsay: '「銅夠了，我來鑲釦子。這副馬具，兩家的印都打上。」', pay: { g: 32, rep: 2 } }]] }
  ],
  pijiang: [
    { id: 'bei', map: 'zhenbei', n: '鎮北分會', who: 'xc_qiuk', at: '裘衣鋪', sign: [84, 19],
      say: ['「行裡來的？先伸手，我看看繭子長在哪裡。」', '「又來了。你上回鞣的那張，兵爺摸了都不肯放手。」', '「針線籃在老地方，自己拿。今天活多。」'],
      qg: '「三隻眼好，針腳歪一絲你都瞧得見。」',
      jobs: [
        ['mg', 'yw_wolf', 1, 0, 2, { title: '鞣雪狼皮 ×1', use: { dh_pelt: 1 }, h: 3, pay: { g: 36, rep: 2 } }],
        ['order', 'boots', 1, 1, 2, { title: '牆頭兵的雪靴：行旅靴 ×1', hot: [ywSea(3), '急：雪深了，趕行旅靴 ×1'] }],
        ['supply', 'hyn_hide', 1, 0, 1.5, { title: '做防水襪的海獸皮 ×1', race: ['baimin', '替馱馬量鞍圍', '你拍拍馬脖子，牠就站著不動，一圈量下來，一寸也沒差。'] }],
        ['yw', null, 1, 0, 2, { title: '拿釦子和錐子：找洪爐會', to: 'zb_smith', tsay: '「釦子一盒，錐子三根。跟裘衣鋪說，斷了拿回來換。」', pay: { g: 12, rep: 1 } }]] },
    { id: 'dong', map: 'zhendong', n: '鎮東分會', who: 'yw_geng', at: '大同乾貨行', sign: [97, 9],
      say: ['「皮匠行的？往裡站，別碰著魚乾。活都在這兒。」', '「是你啊。水囊那批，船家說裝酒都不漏。」', '「你來了，我就能喝口茶。皮子你挑，我放心。」'],
      qg: '「三隻眼？那你替我看看，這孔是不是打歪了。」',
      jobs: [
        ['mg', 'yw_bag', 1, 0, 2, { title: '縫水囊：熟皮 ×1', use: { leather_t: 1 }, h: 2, pay: { g: 32, rep: 2 }, race: ['yumin', '聽風試水囊', '你把水囊鼓滿風貼在耳邊，哪裡漏氣，一聽就聽出來。'] }],
        ['order', 'xr_an', 1, 1, 2, { title: '給鎮東驛做軟鞍 ×1', pay: { g: 46, rep: 3 } }],
        ['mg', 'yw_look', 1, 0, 2, { title: '收皮驗貨：一捆羊皮', h: 1, pay: { g: 10, rep: 1 }, hot: [ywEvt('zhendong'), '急：霉雨天，挑掉發霉的皮'] }],
        ['yw', null, 1, 0, 2, { title: '送磨刀皮帶到洪爐會', to: 'zd_quarter', tsay: '「磨刀皮帶一條，記上了。刀磨亮，兵的心也亮。」', pay: { g: 12, rep: 1 } }]] },
    { id: 'nan', map: 'zhennan', n: '鎮南分會', who: 'yw_meng', at: '赤銅器行', sign: [60, 22],
      say: ['「皮上釘銅，才耐看。行裡來的？坐，活在這兒。」', '「又見面了。你縫的面巾，巡山的人搶著要。」', '「這盒新釦子我捨不得用，等你來挑。」'],
      qg: '「你那隻銅手真好看！榫頭借我描個樣子。」',
      jobs: [
        ['mg', 'yw_snake', 1, 0, 2, { title: '鞣赤蛇皮：蛇蛻 ×2', use: { snake_skin: 2 }, h: 2, pay: { g: 32, rep: 2 } }],
        ['order', 'xr_dai', 1, 1, 2, { title: '給鎮南驛做鞍袋 ×1', pay: { g: 50, rep: 3 } }],
        ['mg', 'yw_mask', 1, 0, 2, { title: '縫防瘴面巾', h: 2, pay: { g: 16, rep: 2 }, hot: [ywEvt('zhennan'), '急：瘴潮來了，趕縫面巾'], race: ['fox', '替面巾配花色', '你挑的顏色擺出去，半小時就賣光了。'] }],
        ['yw', null, 1, 0, 2, { title: '合做馬具：送熟皮 ×1 到洪爐會', use: { leather_t: 1 }, to: 'xd_tong', tsay: '「噹！皮子厚薄剛好。銅件我來敲，好了兩家一起賣。」', pay: { g: 34, rep: 2 } }]] }
  ]
});
for (const f of YW_G) {
  for (const B of XZ_BR[f]) xzReg(f, B, O.YW_SIGN, YW_G.indexOf(f));
  // 掌事管的帳：有了分會就跟懸壺社一樣，到分會接
  const p = GUILD[f].perks[3].find(p => p.t.includes('總會鋪面')); if (p) p.t = p.t.replace('總會鋪面', '一處分會');
}
// 鎮東乾貨行的牌子東邊剩一格死角，堆一箱封住
{ const B0 = MAPS.zhendong.build; MAPS.zhendong.build = function () { const r = B0.apply(this, arguments); OB[K(98, 9)] = O.CRATE; return r; }; }
// 分會借的是人家的鋪子：行裡的鋪子好處也算（買價、收皮）
Object.assign(PERK_AT, { zb_armor: 'hy_smith', xd_s_tong: 'hy_smith', xc_qiu: 'hy_leather' });
// 懸壺社、山獵盟、窯幫各一件跨行會的（在總會接）
GUILD.xuanhu.jobs.push(['yw', null, 1, 0, 1.5, { title: '拿藥碾：找洪爐會', to: 'np_shigan zx_smith', tsay: '「藥碾磨好了，輪子一推就走。叫藥鋪別拿來壓核桃。」', pay: { g: 12, rep: 1 } }]);
GUILD.shanlie.jobs.push(['yw', null, 1, 0, 1.5, { title: '交獸皮 ×3 給皮匠行', use: { hide: 3 }, to: 'np_pijiang', tsay: '「盟裡的皮就是乾淨。三張，收了。」', pay: { g: 40, rep: 2 } }]);
GUILD.yaobang.jobs.push(['yw', null, 1, 0, 1.5, { title: '拿爐條：找洪爐會', to: 'np_shigan', tsay: '「新爐條兩根，小心，還燙著。」', pay: { g: 12, rep: 1 } }]);

/* ---------- 今天的差事：季節與大事加價、兩家都熟加價 ---------- */
// 這座城的兩家分會都做滿 3 件：差事酬銀多一成，借爐、借皮架不收錢
function ywBoth(m) { return YW_G.every(f => { const B = XZ_BR[f].find(B => B.map === m); return B && guildRank(f) >= 0 && xzTier(f, B) >= 1; }); }
{ const F0 = xzOffers; xzOffers = function (f, B) {
  const L = F0.apply(this, arguments), k = YW_G.includes(f) && ywBoth(B.map) ? YW.BOTH : 1;
  for (const j of L) {
    const H = j.hot; delete j.hot;
    // 換成某一族的做法：不用帶東西
    if (j.kind === 'work') { delete j.use; delete j.h; }
    else if (H && H[0]()) { j.title = H[1]; j.pay.g = Math.round(j.pay.g * YW.HOT); j.pay.rep++; }
    j.pay.g = Math.round(j.pay.g * k);
  }
  return L;
}; }

/* ---------- 跑一趟 ---------- */
const ywTo = (j) => j.to.split(' ');
XZ_TODO.yw = (j) => `還沒去找${ywTo(j).map(id => DEF[id].n).join('或')}${j.use ? `（帶${itemsTxt(j.use)}）` : ''}`;
const ywErr = (id) => { for (const f of guildIn()) { const j = gd(f).jobs.find(j => j.kind === 'yw' && j.prog < j.n && ywTo(j).includes(id)); if (j) return [f, j]; } return null; };
HB.yw_err = ['ui_quest', '辦差事'];
WK_TALK.push((e) => { const h = ywErr(e.def), l = h && h[1].use && lackOf(h[1].use); return h ? [{ act: 'yw_err', label: '辦差事', extra: `${GUILD[h[0]].n}：${l ? '還差' + l : h[1].title}`, dis: !!l }] : []; });
WK_ON.yw_err = function (e) {
  const h = ywErr(e.def); if (!h) return; const [f, j] = h;
  if (j.use && lackOf(j.use)) { this.line = `「東西不夠，還差${lackOf(j.use)}。」`; return; }
  for (const k in j.use) takeItems(k, j.use[k]);
  j.prog = j.n; this.line = j.tsay; UI.float(e.x, e.y, '辦好了', '#ffe27a'); log(`${GUILD[f].n}差事「${j.title}」辦好了，回去交差。`, 'good'); UI.refresh();
};

/* ---------- 分會的活：三錘、照著裁；沒有 tip 的是檢定 ---------- */
Object.assign(XZ_MG, {
  yw_wall: { n: '修城頭', tip: '鐵栓一根一根敲進石縫，三下。', r: { 好: '弩機推一下，紋絲不動。牆頭兵豎了拇指。', 普: '釘牢了，有一根栓子略斜。', 差: '敲彎了兩根栓子，鐵匠嘆口氣又拿了新的。' } },
  yw_ship: { n: '修錨鍊', tip: '燒紅的鐵環敲合，三下。', r: { 好: '鐵環合得看不見縫，船家當場就把錨拋了。', 普: '接上了，環口留著一道印子。', 差: '環口沒合緊，又回爐燒了一次。' } },
  yw_pot: { n: '補銅壺', tip: '銅片貼著壺底敲薄，三下。', r: { 好: '補得跟新的一樣，敲一下，叮——好久才停。', 普: '不漏了，壺底鼓了個小包。', 差: '敲過了頭，又多補了一塊。' } },
  yw_ore: { n: '認料', r: { 好: '含鐵多的全挑出來了，一塊也沒看走眼。', 普: '差點看走眼，又多看一遍，挑對了。', 差: '有兩塊只是石頭，白費了炭。' } },
  yw_wolf: { n: '鞣雪狼皮', tip: '照著箭頭把皮刮勻，毛別傷著。', r: { 好: '皮板軟得能對摺，白毛蓬得像剛下的雪。', 普: '鞣好了，邊上有點硬。', 差: '刮薄了一塊，只好裁去做手套。' } },
  yw_bag: { n: '縫水囊', tip: '照著箭頭走針，密一點才不漏。', r: { 好: '灌滿水倒提著甩，一滴也沒漏。', 普: '不漏，塞子緊了點。', 差: '底下滲水，又補了一圈線。' } },
  yw_snake: { n: '鞣赤蛇皮', tip: '順著鱗推，照箭頭來。', r: { 好: '鱗片一片沒掉，對著光紅得發亮。', 普: '鞣好了，尾巴那段皺了些。', 差: '推反了方向，掉了一排鱗。' } },
  yw_mask: { n: '縫面巾', tip: '夾一層艾草，照著箭頭縫。', r: { 好: '戴上去服服貼貼，只聞得到艾草香。', 普: '縫好了，帶子一邊長一邊短。', 差: '艾草漏了一地，重縫了一條。' } },
  yw_look: { n: '驗皮', r: { 好: '有蟲眼的、發霉的，全挑出來了。', 普: '差點漏掉一張，又翻了一遍，挑乾淨了。', 差: '漏了一張有蟲眼的，被退了回來。' } }
});
for (const k of ['yw_wall', 'yw_ship', 'yw_pot']) MGAME_KIND['xz_' + k] = 'hammer';
for (const k of ['yw_wolf', 'yw_bag', 'yw_snake', 'yw_mask']) MGAME_KIND['xz_' + k] = 'cut';
// 奇肱人手巧：在這兩家做壞了也補得回來
{ const F0 = xzDone; xzDone = function (e, id, res) {
  if (res === '差' && P.race === 'qigong' && YW_G.includes(id.split(':')[0])) { res = '普'; log('三隻眼一湊，哪裡歪了馬上看出來，補了回來。', 'good'); }
  return F0(e, id, res);
}; }
{ const F0 = xzSay; xzSay = function (f) { const B = YW_G.includes(f) && P.race === 'qigong' && xzHere(f); return B && !xzTier(f, B) ? B.qg : F0(f); }; }

/* ---------- 皮匠行分會借得到皮架與鞣皮桶（洪爐會那三處的鐵砧 gear2.js 已經有了） ---------- */
const ywRack = () => { const B = xzHere('pijiang'); return B && 'yw_' + B.id; };
for (const B of XZ_BR.pijiang) PLACE_ST.pi['yw_' + B.id] = 'rack';
{ const C0 = craftStation; craftStation = function (c) {
  const B = c.sk === 'pi' && XZ_BR.pijiang.find(B => 'yw_' + B.id === c.place); let st;
  if (B) {
    const e = S.ents.find(x => x.def === B.who), ok = e && !e.dead && !(e.ko > S.t) && e.st === 'n';
    st = Object.assign({}, CK.pi.stations[0], { name: B.n + '的皮架', why: guildRank('pijiang') < 1 ? '皮架與鞣皮桶要升到皮匠才借得到' : ok ? '' : `${DEF[B.who].n}不在，借不了` }); guildStation(c, st);
  } else st = C0(c);
  if ((c.sk === 'duan' || c.sk === 'pi') && ywBoth(mapId())) st.fee = 0;
  return st;
}; }
{ const F0 = tanWhy; tanWhy = function () { const p = ywRack(); return p ? craftStation({ sk: 'pi', place: p }).why || (countItem('hide') < TAN.n ? `獸皮不夠（${countItem('hide')}/${TAN.n}）` : '') : F0(); }; }
WK_GUILD.push((f) => {
  if (f !== 'pijiang' || !ywRack()) return [];
  const w = craftStation({ sk: 'pi', place: ywRack() }).why, t = tanWhy();
  if (guildRank(f) < 1) return [{ act: 'wk', arg: 'yw_rack', label: '借皮架、硝皮', extra: '升到皮匠才借得到', dis: true }];
  return [{ act: 'wk', arg: 'yw_rack', label: '借皮架做皮件', extra: w || (ywBoth(mapId()) ? '兩家都熟，不收錢' : ''), dis: !!w }, { act: 'wk', arg: 'yw_tan', label: `硝皮：獸皮 ×${TAN.n} 換熟皮`, extra: t || `${TAN.hours} 小時`, dis: !!t }];
});
WK_GDO.yw_rack = () => { const w = craftStation({ sk: 'pi', place: ywRack() }).why; if (w) return w + '。'; craftPanel('pi', ywRack()); return ''; };
WK_GDO.yw_tan = () => { const w = tanWhy(); if (w) return w + '。'; closePanel(); tanGo([P.x, P.y]); return ''; };

/* ---------- 兩位新來的管事 ---------- */
Object.assign(DEF, {
  yw_geng: { id: 'yw_geng', n: '耿水囊', role: '皮匠行師傅', job: 'trader', temper: 'frank', sex: 'm', lvl: 5, per: 6, lookAsIs: 1, pos: [94, 4], sched: [[0, 94, 4, 0]],
    look: { head: 'band', hair: '#4a3a2e', skin: 2, build: 'stout', body: 'apron', cloth: '#6a8a9a', trim: '#8a5a34', beardStyle: 'stubble' },
    lines: ['皮子跟魚乾掛一塊，貓天天來。', '海大同租我一個角，房錢拿水囊抵。', '海風鹹，皮子要多上兩遍油。', '水囊好不好，倒提著甩三下就知道。', '梅雨天我不收皮，收了也是餵霉。'],
    warm: ['給你縫了個小的，揣懷裡不佔地方。', '你的包帶快斷了，擱這兒，我順手。'] },
  yw_meng: { id: 'yw_meng', n: '孟銅釦', role: '皮匠行師傅', job: 'trader', temper: 'mild', sex: 'f', lvl: 5, per: 6, lookAsIs: 1, pos: [61, 17], sched: [[0, 61, 17, 0]],
    look: { head: 'bun', hair: '#2e2420', skin: 2, body: 'vest', cloth: '#b8643a', trim: '#e8c060', fem: 1, blush: 1 },
    lines: ['皮帶扣一響，就知道是我做的。', '掌櫃賣銅，我用銅，誰也不搶誰的生意。', '南邊濕，皮子要薄、要透氣。', '夜市的燈一亮，釦子也跟著亮。', '蛇皮好看，就是貓看了會炸毛。'],
    warm: ['這顆釦子刻了花，專門留給你的。', '你走路聲音輕，靴底該換了。'] }
});
for (const id of ['yw_geng', 'yw_meng']) AFF_GIFT[id] = GIFT_JOB.trader;
Object.assign(LN_NP, lnBook({
  yw_geng: { 'wx.rain': '下雨了，先把皮子往裡挪。', 'wx.clear': '日頭好，水囊都掛出去晾。', summer: '一到梅雨，我連自己都怕發霉。', winter: '冬天皮子硬，要先焐一焐。', night: '點著燈還能縫兩個，你別擋光。', noon: '海大同喊吃飯了，又是魚乾。' },
  yw_meng: { 'wx.rain': '雨聲叮叮咚咚，像釦子撒了一地。', 'wx.clear': '日頭曬得銅釦燙手，小心。', summer: '夏天縫面巾，縫到夢裡都是艾草。', winter: '鎮南的冬天，剛好坐得住。', night: '夜市那盞紅燈籠，照得皮子也好看。', noon: '正午歇手，眼睛也要歇。' }
}));
WK_SYNC.push(() => {
  if (!S || !P || P._away) return; const B = xzHere('pijiang'), d = B && B.who.startsWith('yw_') && DEF[B.who];
  if (!d || S.ents.some(e => e.def === d.id)) return;
  const e = mkNpc(d); S.ents.push(e); placeNear(e, ...d.pos);
});

/* ---------- 牌子、說明 ---------- */
Object.assign(ODEF[O.YW_SIGN], { use: ODEF[O.XZ_SIGN].use, hint: ODEF[O.XZ_SIGN].hint });
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0.apply(this, arguments), a = p.find(q => q[0] === '行會與節慶');
  if (a) a[1] += kv([['行會往來', '洪爐會與皮匠行互相送料、合做馬具；懸壺社、山獵盟、窯幫也會派人跑一趟。差事寫找誰，就去跟他說「辦差事」，再回來交差'],
    ['兩家都熟', '同一座城的洪爐會、皮匠行分會各做滿 3 件：兩家的差事酬銀再多一成，借爐、借皮架不收錢'],
    ['急件', '標題寫「急」的是趕季節或大事的活，酬銀多一半'], ['奇肱人', '在這兩家做壞了活也補得回來']]);
  return p;
}; }
