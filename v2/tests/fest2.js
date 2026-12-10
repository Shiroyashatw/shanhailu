// V2-SC 全大陸的節：十二神祭擴到三鎮與村子、歲除三鎮、新正（拜年、壓歲、賑米）、神墜日（休市、門燈、罪加一等、拜裂教、見聞）、
// 放燈夜（放燈處、替熟人放燈記在親屬身上、漂燈）、日曆提示、「歲時」頁、FEST_EXTRA、存讀檔、溪口村不過節
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  const r = await p.evaluate(() => {
    closePanel(); const out = {}, fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    const at = (s, d, h, y) => ((y || 0) * 120 + s * 30 + d - 1) * 1440 + Math.round(h * 60);
    const frame = () => draw(performance.now());
    const go = (m, x, y) => { if (mapId() !== m) gotoMap(m, x, y); P.x = x; P.y = y; frame(); };
    const btns = () => [...hmEl.querySelectorAll('[data-act="c"]')].map(x => x.textContent);
    const click = (re) => { const i = btns().findIndex(t => re.test(t)); if (i < 0) return false; hmEl.querySelector(`[data-act="c"][data-arg="${i}"]`).click(); return true; };
    const ids = (t, pl) => festsOf(t, pl).map(f => f.F.id);

    // 1. 日子：分鎮、村子、溪口村不過；元年不過新正
    ok(ids(at(0, 15, 10), 'zhenxi').includes('fest_12_spring') && ids(at(0, 15, 10), 'cun').includes('fest_12_spring') && ids(at(0, 15, 10), 'duyin').includes('fest_12_spring'), '十二神祭沒擴到別的鎮與村子');
    ok(ids(at(3, 30, 18), 'zhenxi').includes('fest_newyear') && ids(at(3, 30, 18), 'duyin').includes('fest_newyear'), '歲除沒擴到渡陰關、鎮西城');
    ok(!ids(at(0, 1, 10), 'huiyao').includes('fest_xinzheng') && ids(at(0, 1, 10, 1), 'huiyao').join() === 'fest_xinzheng,fest_newyear', '新正的日子不對（元年不過、隔年春 1 日接歲除）');
    ok(ids(at(1, 28, 10), 'cun').includes('fest_shenzhui') && ids(at(2, 15, 21), 'duyin').includes('fest_fangdeng'), '神墜日、放燈夜沒有');
    ok(festOf(at(2, 15, 10), 'huiyao').F.id === 'fest_12_autumn' && festOf(at(2, 15, 21), 'huiyao').F.id === 'fest_fangdeng', '秋 15 日白天十二神祭、晚上放燈夜');
    go('xikou', 47, 46); S.t = at(0, 15, 10); frame(); ok(!festOf(S.t) && !Object.keys(OB).some(k => OB[k] === O.FTABLE), '溪口村過節了');

    // 2. 休市：歲除三鎮、新正春 2 日開市、神墜日白天
    ok(!isOpen('zx_market', at(3, 30, 18)) && !isOpen('dy_market', at(3, 30, 18)) && isOpen('zx_inn', at(3, 30, 18)), '歲除鎮西城、渡陰關沒休市');
    ok(!isOpen('zx_market', at(0, 1, 12, 1)) && isOpen('zx_market', at(0, 2, 9, 1)), '新正休市不對（春 1 日休、春 2 日開）');
    ok(!isOpen('hy_market', at(1, 28, 10)) && !isOpen('zx_apoth', at(1, 28, 10)) && isOpen('hy_market', at(1, 28, 19)) && isOpen('hy_market', at(1, 27, 10)), '神墜日白天沒休市');
    out.shut = festShut('hy_market', at(1, 28, 10));

    // 3. 十二神祭：鎮西城鐘鼓樓前、渡陰關關市廣場、村子小供桌；白虎營衛兵上香、鎮民聚過去
    go('zhenxi', 53, 39); S.t = at(0, 15, 10); frame();
    ok(OB[K(54, 36)] === O.FTABLE && OVAR[K(54, 36)] === 0 && OB[K(51, 35)] === O.FSTALL, '鎮西城沒擺供桌、祭攤');
    ok(JSON.stringify(festAnchor(DEF.zx_fg2)) === '[0,55,37,0]', '白虎營沒派人上香');
    const zxFolk = Object.values(DEF).filter(d => d.map === 'zhenxi' && !d.guard && !d.shop && !d.inn && d.sched);
    out.zxGather = zxFolk.filter(d => { const a = festAnchor(d); return a && a[1] === 54; }).length;
    ok(out.zxGather >= 3, '鎮西城的人沒聚到鐘鼓樓前');
    addItem('incense', 4); const k0 = P.karma; P.x = 54; P.y = 37; interactObj(54, 36);
    ok(btns().some(t => /協助/.test(t)) && click(/^1?上供/), '鎮西城供桌沒有上供、協助'); ok(P.karma > k0, '鎮西城上供沒效果'); closePanel();
    go('guandao', 31, 35); frame(); ok(OB[K(31, 33)] === O.FTABLE && LIGHTS.some(L => L.fest), '渡陰關十二神祭沒擺設');
    go('xibei', 75, 61); frame(); ok(OB[K(75, 59)] === O.FTABLE && OVAR[K(75, 59)] === 2 && OB[K(30, 38)] === O.FTABLE, '北郊兩個村子沒有小供桌');
    interactObj(75, 59); ok(!btns().some(t => /協助/.test(t)) && btns().some(t => /上供/.test(t)), '村子的小供桌不該有協助'); closePanel();
    go('zhangze', 59, 12); frame(); ok(OB[K(59, 10)] === O.FTABLE, '瘴口村沒有小供桌');
    // 暗路：摸供品（看見的人照褻瀆算）
    go('wild', 83, 26); frame(); const kc = P.karma, cake = countItem('fs_cake'); interactObj(87, 24); click(/摸走供品/); closePanel();
    ok(countItem('fs_cake') === cake + 2 && P.karma < kc, '摸供品沒效果'); out.stealK = P.karma - kc;
    S.t = at(0, 16, 10); frame(); ok(OB[K(87, 24)] !== O.FTABLE, '十二神祭隔天沒收');

    // 4. 歲除：渡陰關流水席（年夜飯、施捨、擲骰）
    go('guandao', 31, 35); S.t = at(3, 30, 19); frame(); ok(OB[K(31, 33)] === O.FTABLE && OVAR[K(31, 33)] === 1, '渡陰關歲除沒有流水席');
    P.gold = 200; interactObj(31, 33); out.nyOpts = btns();
    ok(click(/年夜飯/) && P.fWarm > S.t, '渡陰關年夜飯沒效果');
    const g1 = P.gold; interactObj(31, 33); click(/施捨/); ok(P.gold === g1 - SHL_DATA.SEASON.FEST_DO.newyear.alms, '施捨沒扣錢');
    const g2 = P.gold; interactObj(31, 33); click(/擲骰/); ok(Math.abs(P.gold - g2) === 5, '擲骰沒輸贏'); closePanel();

    // 5. 新正（第 2 年春 1–3 日）：拜年、壓歲錢、賑米
    go('wild', 83, 22); S.t = at(0, 2, 10, 1); frame();
    ok(OB[K(86, 20)] === O.FZHEN, '鎮衙門口沒有賑米桶');
    const adult = S.ents.find(e => e.k === 'npc' && !e.dead && tyAdult(e) && !DEF[e.def].guard), kid = S.ents.find(e => e.k === 'npc' && !e.dead && isKid(e));
    adult.aff = 2; let o = talkOpts(adult).find(x => x.act === 'fj_bai'); ok(o && o.dis, '不熟的人也能拜年');
    adult.aff = 20; o = talkOpts(adult).find(x => x.act === 'fj_bai'); ok(o && !o.dis, '熟人沒有拜年');
    WK_ON.fj_bai.call({}, adult); ok(adult.aff === 21 && talkOpts(adult).find(x => x.act === 'fj_bai').dis, '拜年沒加好感或可以拜兩次');
    o = talkOpts(kid).find(x => x.act === 'fj_ya'); ok(o && o.dis && /缺紅封/.test(o.extra), '沒紅封時沒說缺什麼');
    addItem('fs_hongbao', 1); const ka = kid.aff || 0; WK_ON.fj_ya.call({}, kid); ok(kid.aff === ka + 2 && !countItem('fs_hongbao'), '壓歲錢沒效果');
    const ring = talkOpts(adult).map(hbIcon); ok(new Set(ring).size === ring.length, '拜年那一圈圖示重複：' + ring.join());
    const mil = countItem('bread'); interactObj(86, 20); click(/^1?領賑米/); ok(countItem('bread') === mil + 2 && fjNy().zhen, '賑米沒領到');
    interactObj(86, 20); ok(btns().some(t => /冒領/.test(t)), '沒有冒領的暗路'); closePanel();
    ok(objHint(K(86, 20)).act === '領賑米', '賑米桶沒有說明');
    S.t = at(0, 5, 10, 1); frame(); ok(OB[K(86, 20)] !== O.FZHEN, '新正過了賑米桶沒收');

    // 6. 神墜日：入夜門燈、燈攤、傳教的人、罪加一等、擾祭、見聞
    S.t = at(1, 28, 10); frame(); ok(!Object.keys(OB).some(k => OB[k] === O.FDOORLAMP), '神墜日白天就點門燈');
    S.t = at(1, 28, 21); frame(); const lamps = Object.keys(OB).filter(k => OB[k] === O.FDOORLAMP); out.lamps = lamps.length;
    ok(lamps.length >= 8 && LIGHTS.some(L => L.o === O.FDOORLAMP), '神墜日入夜沒有一條街的門燈');
    ok(OB[K(86, 27)] === O.FSTALL, '神墜日入夜沒有燈攤');
    const preach = S.ents.find(e => e.def === 'fj_preach_wild'); ok(preach, '神墜日入夜沒有傳教的人');
    const ci = cS().inc; WK_ON.fj_preach.call({}, preach); ok(cS().inc === ci + 1 && festSt().preach === fjYear(), '聽傳教沒算門路');
    const lk = +lamps[0], lh = objHint(lk); ok(lh && /缺素燭/.test(lh.need), '門燈沒說缺素燭');
    addItem('fs_candle', 1); P.x = lk % MW; P.y = ((lk / MW) | 0) + 1; interactObj(lk % MW, (lk / MW) | 0);
    ok(!countItem('fs_candle') && (S.codex || []).includes('c_sz_lamp'), '門燈默哀沒效果');
    ok(STIR.rite.p() === 0.6 || !jeAuto(), '神墜日擾祭沒加大'); ok(CULT.RAID.p === 0.6, '神墜日砸壇沒加大');
    ok(JW_TALK.some(x => x[1] === 'c_sz_crack') && STR.talk.fest_shenzhui.some(l => l.includes('十二神是這一天掉下來的')), '神墜日的見聞沒接上閒話');
    lawSt(); const w0 = lawSt().w; addW('assault', null); const dw = lawSt().w - w0; clearW(0);
    S.t = at(1, 27, 21); const w1 = lawSt().w; addW('assault', null); const dw2 = lawSt().w - w1; clearW(0);
    ok(dw > 0 && Math.abs(dw - dw2 * 2) < 1e-6, `神墜日動手沒罪加一等 ${dw} / ${dw2}`);
    S.t = at(1, 29, 10); frame(); ok(!S.ents.some(e => e.def === 'fj_preach_wild') && !Object.keys(OB).some(k => OB[k] === O.FDOORLAMP), '神墜日過了沒收');

    // 6b. 村子也過神墜日（V2-UD）：白天供桌、攤子歇市；入夜家家門燈（夜光照）；供桌拿素燭；閒話
    go('xibei', 74, 62); S.t = at(1, 28, 12); frame();
    ok(OB[K(75, 59)] === O.FTABLE && OB[K(30, 38)] === O.FTABLE && !Object.keys(OB).some(k => OB[k] === O.FDOORLAMP), '村子神墜日白天沒擺供桌，或白天就點門燈');
    ok(!isOpen('xb_grain') && !isOpen('xb_salt') && isOpen('xb_grain', at(1, 27, 12)), '村攤神墜日沒歇市');
    S.t = at(1, 28, 21); frame(); const cl = Object.keys(OB).filter(k => OB[k] === O.FDOORLAMP); out.cunLamps = cl.length;
    ok(cl.length >= 10 && LIGHTS.filter(L => L.o === O.FDOORLAMP).length === cl.length, '枯柳村、鹽井村入夜沒點門燈 ' + cl.length);
    ok(UD_DOORS.xibei().every(([x, y, dx, dy]) => OB[K(x + dx, y + dy)] !== O.FDOORLAMP), '門燈擋了門口');
    ok(/村口/.test(objHint(+cl[0]).need), '村子的門燈沒說素燭在哪拿');
    const c0 = countItem('fs_candle'); interactObj(75, 59); click(/素燭/); closePanel(); interactObj(75, 59); click(/素燭/); closePanel();
    ok(countItem('fs_candle') === c0 + 1, '村口供桌的素燭不是一人一支');
    let cunTalk = 0; for (let i = 0; i < 60; i++) if (UD_CUN_TALK.includes(festTalk())) cunTalk++; ok(cunTalk > 0, '村民沒有神墜日的話');
    go('zhangze', 56, 12); S.t = at(1, 28, 21); frame(); ok(Object.keys(OB).filter(k => OB[k] === O.FDOORLAMP).length === 4 && !isOpen(ZZ_SHOP, at(1, 28, 12)), '瘴口村神墜日沒點門燈或沒歇市');
    go('zhenxi', 101, 31); S.t = at(1, 28, 21); frame(); ok(BLD.filter(b => /^zx_s/.test(b.id)).every(b => DIRS.some(([dx, dy]) => [1, 2].some(r => OB[K(b.doors[0][0] + dx * r, b.doors[0][1] + dy * r + (b.doors[0][1] === b.y ? -1 : 1))] === O.FDOORLAMP))), '東郊棚屋沒點門燈');

    // 7. 放燈夜：替死去的熟人放燈，好感記在同姓親屬身上；漂燈；撈銅錢
    go('guandao', 51, 34); S.t = at(2, 15, 21); frame(); ok(OB[K(51, 33)] === O.FBANK, '渡陰關河邊沒有放燈處');
    if (!tyHeld('np_qian')) seatFill('np_qian');   // 前面跳過一百多天，換日照常抽人病故、遷走：錢四海的位子可能正空著
    const sid = 'np_qian', kinE = tyEnt(sid), sur = surOf(DEF[sid].n);
    S.npc.graves.push({ id: 'gt1', n: sur + '老大', seat: '測試', born: -5000, died: 10, cause: 'old', dug: 0, goods: 'poor', sid, aff: 30 });
    P.gold = 50; interactObj(51, 33); click(/買河燈/); ok(countItem('fs_hedeng') === 1 && P.gold === 48, '渡陰關河燈價錢不對（寄魂鋪 2 兩）');
    const f0 = kinE.aff || 0; interactObj(51, 33); ok(btns().some(t => t.includes(sur + '老大') && t.includes(DEF[sid].n)), '放燈沒列出死去的熟人與親屬'); click(new RegExp(sur + '老大'));
    ok(kinE.aff === f0 + 1 && fjFdSt().done.gt1 && !countItem('fs_hedeng'), '替熟人放燈沒記在親屬身上');
    const gf = P.gold; interactObj(51, 33); click(/撈/); closePanel(); ok(P.gold > gf, '撈銅錢沒拿到錢');
    const g0 = S.npc.graves.at(-1); seatLeave('np_qian', 'death', 'old'); const ng = S.npc.graves.at(-1); ok(ng !== g0 && ng.sid === 'np_qian' && ng.aff !== undefined, '新的墳沒記下職位與熟識');   // 關外的墳只留最近 40 筆（graveCap）：新墳看最後一筆
    frame(); out.floatOk = typeof FJ_WATER === 'object' && FJ_WATER && FJ_WATER.L.length > 20; ok(out.floatOk, '放燈夜沒有漂燈的水面');

    // 7b. 鎮西城放燈在南門外的小河（V2-UD）：放燈處在北岸、漂燈在河上、岸邊有放燈的人，過了就走
    go('zhenxi', 54, 74); S.t = at(2, 15, 21); frame();
    ok(OB[K(54, 75)] === O.FBANK && GR[K(54, 76)] === G.WATER && GR[K(50, 76)] === G.BRIDGE && passable(50, 77), '南門外沒有小河、橋或放燈處');
    ok(['ud_fd1', 'ud_fd2'].every(id => S.ents.some(e => e.def === id)), '岸邊沒有放燈的人');
    frame(); ok(FJ_WATER.m === 'zhenxi' && FJ_WATER.L.length > 50 && FJ_WATER.L.every(([x, y]) => y >= 76), '鎮西城的漂燈不在小河上');
    S.t = at(2, 16, 10); frame(); ok(!S.ents.some(e => e.udTemp), '放燈夜過了放燈的人沒走');

    // 7c. 各地的節：同一片地區（那張圖、相鄰的戶外圖）節前三天、當天都看得到，滑鼠說明（V2-UD）
    go('zhenxi', 60, 40); S.t = at(0, 9, 10); refreshHUD(); out.near = $('c-date').textContent; ok(/再 3 天是(開秤・鹽井村|祭旗・破曉營)/.test(out.near), '相鄰的圖沒提示各地的節：' + out.near);
    go('xibei', 50, 60); S.t = at(0, 12, 10); refreshHUD(); out.today = $('c-date').textContent; ok(out.today.endsWith('・開秤') && !out.today.includes('是開秤'), '各地的節當天沒寫節名：' + out.today);
    ok(/06:00–18:00/.test(statTip('fl:kaicheng')) && /粗鹽/.test(statTip('fl:kaicheng')), '各地的節沒有滑鼠說明');
    go('nanhuang', 40, 2); S.t = at(0, 9, 10); refreshHUD(); ok(!/開秤|祭旗/.test($('c-date').textContent), '離很遠也看得到各地的節');

    // 8. 日曆提示、「歲時」頁、FEST_EXTRA（畫的當下才讀）
    FEST_EXTRA.push({ id: 'test_x', n: '測試節', where: '某處', map: 'wild', at: [2, 26], days: 3, night: false });   // 秋 20 是圍獵，挑一天沒有節的
    S.t = at(2, 23, 10); refreshHUD(); out.date = $('c-date').textContent; ok(out.date.includes('再 3 天是測試節'), '節前三天沒提示：' + out.date);
    S.t = at(1, 25, 10); refreshHUD(); ok($('c-date').textContent.includes('再 3 天是神墜日'), '神墜日前三天沒提示');
    S.t = at(2, 1, 10); facPanel(); PANEL.pg = FAC_TABS.indexOf('歲時'); renderPanel(); const html = panelEl.innerHTML;
    ok(/歲時/.test(html) && html.includes('測試節') && html.includes('放燈夜') && html.includes('歲除') && /十二神祭・夏<\/b><\/td><td>[^<]*<\/td><td>今年已過/.test(html) && /放燈夜<\/b><\/td><td>[^<]*<\/td><td>還有 14 天/.test(html)
      && FL_IDS.every(id => html.includes(FLX[id].n)), '「歲時」頁沒列出全年的節、今年已過／還有幾天');
    closePanel(); FEST_EXTRA.length = 0;
    ok(helpPages().some(x => x[0] === '歲時' && /神墜日/.test(x[1])) && HELP_LEAD['歲時'] && helpCatOf('歲時') === 1, '說明沒有「歲時」頁');

    // 9. 存讀檔：新欄位留著；舊存檔（沒有 ny、fd）照讀
    go('wild', 83, 26); S.t = at(0, 2, 10, 1); fjNy().bai.np_qian = 1; loadState(serialize()); ok(fjNy().bai.np_qian === 1, '讀檔後拜年紀錄不見');
    delete S.fest.ny; delete S.fest.fd; ok(loadState(serialize()) && fjNy().zhen === 0 && fjFdSt().n === 0, '舊存檔讀不了');
    out.fail = fail; return out;
  });
  console.log(JSON.stringify(r));
  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  const bad = r.fail.length || errs.length;
  console.log(bad ? 'FAIL ' + JSON.stringify(r.fail) : 'OK');
  await b.close();
  process.exit(bad ? 1 : 0);
})();
