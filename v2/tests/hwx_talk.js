// 第 36 批 VF：海內・海外四張圖的人說話——要角六句以上、熟了三句、情境話十個以上（各區的事都有態度）；一般住戶四句、熟了兩句、情境話五個；
// 每句三十字內、同一張圖不重複；各圖有自己的話（LN_REG）；一搭一唱各圖六對指名、六對家常、每件事兩對，十八字內；心事、大事的態度真的說得出口
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const r = await p.evaluate(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); }; closePanel(); window.CHAT_OFF = 1;
    const len = (s) => [...s.replace(/[「」（）]/g, '')].length;
    const MAJ = {
      heishui: ['hs2_fw', 'hs2_inn', 'hs2_wine', 'hs2_fish', 'hs2_gear', 'hs2_herb', 'hs2_porter', 'hs2_star'],
      qigong: ['qg_boss', 'qg_plan', 'qg_test', 'qg_scribe', 'qg_inn', 'qg_cook', 'qg_birdshop', 'qg_yi'],
      sanshen: ['ss3_lord', 'ss3_doc', 'ss3_acct', 'ss3_smith', 'ss3_check', 'ss3_inn', 'ss3_old', 'ss3_mute'],
      hstan: ['hst_lord', 'hst_acct', 'hst_ya', 'hst_gui', 'hst_host']
    };
    const EVT = { heishui: ['hwx_feud', 'hwx_tide'], qigong: ['hwx_haywire', 'hwx_flee'], sanshen: ['hwx_flee', 'hwx_haywire'], hstan: [] };
    const FEST = { heishui: 'hwx_lamp', qigong: 'hwx_feiche', sanshen: 'hwx_same' };
    const pre = { heishui: /^hs2_/, qigong: /^qg_/, sanshen: /^ss3_/, hstan: /^hst_/ };
    out.n = {};
    for (const m of Object.keys(MAJ)) {
      const ids = Object.keys(DEF).filter(id => pre[m].test(id) && DEF[id].lines && DEF[id].n && !/^hs2_(pirate|ling|crab|leech)/.test(id));
      const seen = {}; out.n[m] = ids.length;
      for (const id of ids) {
        const d = DEF[id], maj = MAJ[m].includes(id), g = /^hst_g/.test(id);
        const L = d.lines.concat(d.warm || []), np = Object.keys(LN_NP[id] || {});
        ok(d.lines.length >= (g ? 3 : maj ? 6 : 4), id + ' 平常話太少 ' + d.lines.length);
        if (!g) ok((d.warm || []).length >= (maj ? 3 : 2), id + ' 熟了的話太少');
        if (!g) ok(np.length >= (maj ? 10 : 5), id + ' 情境話太少 ' + np.length);
        for (const s of L.concat(...Object.values(LN_NP[id] || {}))) {
          ok(len(s) <= 30, id + ' 這句太長 ' + s);
          if (L.includes(s)) { ok(!seen[s], m + ' 重複的話 ' + s); seen[s] = 1; }
        }
        if (maj) {
          ok(np.filter(k => /^you\./.test(k)).length >= 2, id + ' 對你的話不到兩種');
          ok(np.filter(k => /^wx\./.test(k)).length >= 2, id + ' 天氣的話不到兩種');
          for (const ev of EVT[m]) ok(np.includes('revt.' + ev + '.on'), id + ' 對 ' + ev + ' 沒態度');
          if (m === 'hstan') ok(np.includes('revt.on'), id + ' 對外頭的事沒態度');
          if (FEST[m]) ok(np.includes('fest.' + FEST[m] + '.on'), id + ' 沒有節慶的話');
        }
      }
    }
    ok(LN_REG.haine && LN_REG.haiwai && LN_REG.heishui && LN_REG.qigong && LN_REG.sanshen && LN_REG.hstan, '各區各圖的話缺了');
    for (const k of ['spring', 'summer', 'autumn', 'winter']) ok(LN_REG.haine[k] && LN_REG.haiwai[k], '海內／海外缺季節 ' + k);
    // 一搭一唱
    for (const m of Object.keys(MAJ)) {
      const D = CHAT_DUO.filter(c => c[4] === m);
      const named = D.filter(c => c[3] && c[3].includes('>')), plain = D.filter(c => !c[3]);
      ok(named.length >= 6 && plain.length >= 6, m + ' 一搭一唱不夠 ' + [named.length, plain.length]);
      for (const c of D) ok(len(c[1]) <= 18 && len(c[2]) <= 18, m + ' 一搭一唱太長 ' + c[1] + '／' + c[2]);
      for (const c of named) for (const id of c[3].split('>')) ok(DEF[id], m + ' 一搭一唱的人不存在 ' + id);
      for (const ev of EVT[m].slice(0, m === 'sanshen' || m === 'qigong' ? 2 : 2)) ok(D.filter(c => c[0] === 'rv_' + ev).length >= 2, m + ' ' + ev + ' 的一搭一唱不到兩對');
    }
    // 真的說得出口：火併那天的尉遲渡岸、巢長生站邊；奇肱的同一句話不會在黑水出現
    gotoMap('heishui', 60, 40); window.REVT_FORCE = { id: 'hwx_feud', day: Math.floor(S.t / 1440) - 1 };
    const raw = (id) => { const e = S.ents.find(x => x.def === id); return e ? lnLines(e, lnCtx()).map(x => x.raw) : []; };
    const st = raw('hs2_star'), po = raw('hs2_porter'); out.feud = [st.length, po.length];
    ok(st.includes(LN_NP.hs2_star['revt.hwx_feud.on'][0]) && po.includes(LN_NP.hs2_porter['revt.hwx_feud.on'][0]), '火併那天兩個頭說不出態度');
    window.REVT_FORCE = null;
    // 心事：每圖四到六（總壇二到三）、有兩段的、四種都有、跨圖的兩個以上；東西、敵人、人都存在；要去的地方走得到；放著／了結的話都有
    const HM = { heishui: /^hs2_/, qigong: /^qg_/, sanshen: /^ss3_/, hstan: /^hst_/ }, home = (id) => Object.keys(HM).find(m => HM[m].test(id));
    for (const m in HM) {
      const hs = Object.keys(HEART).filter(id => HM[m].test(id)), segs = hs.flatMap(id => { const L = []; for (let H = HEART[id]; H; H = H.next) L.push([id, H]); return L; });
      ok(m === 'hstan' ? hs.length >= 2 && hs.length <= 3 : hs.length >= 4 && hs.length <= 6, m + ' 心事數不對 ' + hs.length);
      if (m !== 'hstan') ok(hs.some(id => HEART[id].next), m + ' 沒有兩段的心事');
      const types = new Set(segs.map(([, H]) => Object.keys(H.want).find(k => ['give', 'tell', 'kill', 'at'].includes(k))));
      if (m !== 'hstan') ok(types.size === 4, m + ' 心事四種沒齊 ' + [...types]);
      const cross = segs.filter(([, H]) => (H.want.tell && home(H.want.tell) !== m) || (H.want.at && H.want.at[0] !== m) || (H.want.give && !MAPS[m].spec.includes(H.want.give) && ['hwx_kelp', 'dh_pelt', 'hwx_eel', 'qg_spring', 'r_hwx_puffpot'].includes(H.want.give)) || (H.want.kill && !new RegExp(HM[m].source).test(H.want.kill)));
      if (m !== 'hstan') ok(cross.length >= 2, m + ' 跨圖的心事不到兩個');
      for (const [id, H] of segs) {
        const w = H.want; ok(!w.give || ITEMS[w.give], id + ' 要的東西不存在'); ok(!w.kill || FOE[w.kill], id + ' 要打的不存在'); ok(!w.tell || DEF[w.tell], id + ' 帶話的人不存在');
        ok(H.gift === undefined || !H.gift.item || ITEMS[H.gift.item[0]], id + ' 謝禮不存在');
        ok((LN_NP[id] || {})['heart.wait'] && (LN_NP[id] || {})['heart.done'] && LN_NP[id]['heart.done'].length >= 2, id + ' 沒有心事放著／了結的話');
      }
    }
    for (const [id, H] of Object.entries(HEART).filter(([id]) => /^(hs2_|qg_|ss3_|hst_)/.test(id))) for (let h = H; h; h = h.next) if (h.want.at) {
      const [m, x, y] = h.want.at, r0 = h.want.r || 2; gotoMap(m, x, y);
      let near = false; for (let dy = -r0; dy <= r0 && !near; dy++) for (let dx = -r0; dx <= r0; dx++) if (Math.abs(dx) + Math.abs(dy) <= r0 && passable(x + dx, y + dy)) { near = true; break; }
      ok(near, id + ' 要去的地方走不到 ' + h.want.at);
    }
    // 走一遍：石嫂（給蘿蔔燉肉 → 到黑水帶話給單錦雲 → 回奇肱說）
    gotoMap('qigong', 50, 40); const sh = () => S.ents.find(e => e.def === 'qg_inn'), stand = (e) => { e.st = 'n'; P.x = e.x; P.y = e.y + 1; };
    let E = sh(); E.aff = 20; stand(E); interactPanel(E); headDo('ht_hear'); addItem('r_ck_luobo', 1); interactPanel(E); headDo('ht_done');
    ok(heartSt('qg_inn') === 'part', '石嫂第一段沒了結 ' + heartSt('qg_inn'));
    E.aff = 40; interactPanel(E); headDo('ht_hear'); gotoMap('heishui', 44, 33); const dn = S.ents.find(e => e.def === 'hs2_inn'); stand(dn);
    ok(talkOpts(dn, 0).some(o => o.act === 'ht_tell'), '單錦雲頭上沒有帶話'); interactPanel(dn); headDo('ht_tell'); ok(HEAD.line.includes('碗'), '單錦雲回的話不對');
    gotoMap('qigong', 50, 40); E = sh(); stand(E); interactPanel(E); headDo('ht_done'); ok(heartSt('qg_inn') === 'done', '石嫂整條沒了結');
    ok(lnLines(E, lnCtx()).some(x => LN_NP.qg_inn['heart.done'].includes(x.raw)), '石嫂了結後沒有 heart.done 的話');
    headClose(); closePanel();
    // 名字：老鍾、啞姑、白嫂、石嫂、樓衛、打手都不重名
    const names = Object.keys(DEF).filter(id => /^(hs2_|qg_|ss3_|hst_|hwx_)/.test(id) && DEF[id].n && DEF[id].lines).map(id => DEF[id].n);
    const dup = names.filter((n, i) => names.indexOf(n) !== i && n !== '？' && !/^(水賊|陵魚|船蛭|蟹)/.test(n)); ok(!dup.length, '重名 ' + dup);
    return { fail, out };
  });
  console.log(JSON.stringify(r.out)); const bad = r.fail.concat(errs);
  if (bad.length) { console.log('FAIL\n' + bad.join('\n')); process.exitCode = 1; } else console.log('PASS hwx_talk');
  await b.close();
})();
