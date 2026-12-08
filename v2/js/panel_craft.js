'use strict';
/* V2-R「製作」面板：煉藥、烹食、打造共用。左邊從行囊選材料（打造先選圖樣），右邊即時預覽成品、成功率、時間。規則在 craft.js。
 * 鍵盤：數字鍵＝左邊的選項（打造是圖樣，其餘是材料），Enter 製作，Backspace 清空，Esc 關閉。 */
const fxText = (id, I = ITEMS[id]) => [itemInfo(I).replace(/ · 價值 \d+$/, '').replace(/^價值 \d+$/, ''), I.cure ? '解毒' : '', I.cold ? '寒意 ' + (I.cold > 0 ? '+' : '−') + Math.abs(I.cold) : '', I.t === 'tool' ? ((SHL_DATA.ITEMS[id] || {}).desc || TYPE_NAME[I.t]).replace(/。.*$/, '') : ''].filter(Boolean).join(' · ');
function craftPanel(sk, place) {
  const T = CK[sk];
  openPanel({ live: 1, c: craftNew(sk, place), msg: '',
    render() {
      const c = this.c, pl = craftPlan(c), st = pl.st, res = pl.res, ico = (id) => `<img src="${itemIconURL(id)}" alt="">`;
      const mat = (k) => { const [id, q] = matOf(k); return { id, q }; };   // 材料一個品級一列（鍵見 craft.js matKey）
      const propTxt = (list) => list.map(([p, v]) => T.props[p].name + ' ' + (Math.round(v * 10) / 10)).join('、');
      // 左：圖樣（打造）、行囊裡的材料
      let left = '';
      const pw = sk === 'pi' ? '版型' : '圖樣';
      if (T.pickRecipe) {
        const pats = craftRecipes(sk).filter(R => craftKnown(sk, R)).map(R => optHTML({ act: 'rec', arg: R.id, cls: R.id === c.pick ? 'on' : '', label: ico(craftOut(sk, R)) + esc(R.name), extra: `${sk === 'pi' ? '皮料' : '礦料'} ${R.minCount}${R.items ? '・' + Object.keys(R.items).map(k => ITEMS[k].n + R.items[k]).join('・') : ''}${R.yield > 1 ? '・一次 ' + R.yield + ' 個' : ''}` }));
        left += `<h3 class="sec">${pw}</h3><div class="opts">${pats.join('')}</div>`;
      }
      const mats = Object.keys(T.mats).flatMap(id => GRADE_ORDER.filter(q => countItem(id, q) > 0).map(q => {
        const k = matKey(id, q), n = countItem(id, q) - (c.input[k] || 0), gm = SHL_CRAFT_DATA.GRADES[q].mult;
        return optHTML({ act: 'add', arg: k, dis: n <= 0, cls: qCls({ id, q }).trim(), label: ico(id) + ITEMS[id].n, extra: `${q === 'white' ? '' : gradeName(q) + '・'}剩 ${n}・${propTxt(T.mats[id].map(([p, v]) => [p, v * gm]))}` });
      }));
      left += `<h3 class="sec">行囊裡的材料<small>點一下放一件</small></h3><div class="opts list">${mats.join('') || `<div class="empty">行囊裡沒有能${T.verb}的材料。</div>`}</div>`;
      // 右：放進去的、引子、工法、預覽、方子
      const inp = Object.keys(c.input).filter(k => c.input[k] > 0);
      let right = `<h3 class="sec">放進去的<small>${inp.length}/${st.slots} 格・${res.count}/${st.cap} 件・點一下拿回</small></h3><div class="list">${inp.map(k => `<button class="it${qCls(mat(k))}" type="button" data-act="take" data-arg="${k}">${ico(mat(k).id)}<span>${itemName(mat(k))}</span><span class="q">×${c.input[k]}</span><span class="p"></span></button>`).join('') || '<div class="empty">還沒放材料。</div>'}</div>`;
      if (sk !== 'duan') {
        right += `<div class="tabs"><span class="tl">${T.leadWord}</span>${T.leadOrder.map(id => `<button class="tab${c.lead === id ? ' on' : ''}${leadOk(sk, id) ? '' : ' dim'}" type="button" data-act="lead" data-arg="${id}">${T.leads[id].name}${T.leads[id].form ? '→' + T.forms[T.leads[id].form].name : ''}</button>`).join('')}</div>`;
        right += `<div class="tabs"><span class="tl">${T.methodWord}</span>${craftMethods(c).map(id => `<button class="tab${c.method === id ? ' on' : ''}" type="button" data-act="method" data-arg="${id}" title="${esc(T.methods[id].note || '')}">${T.methods[id].name}</button>`).join('')}</div>`;
      }
      const I = pl.out && ITEMS[pl.out], how = pl.learn ? (sk === 'fu' ? '悟出新符譜' : '悟出新方子') : pl.R ? (T.pickRecipe ? '照' + pw : `照${sk === 'fu' ? '符譜' : '方子'}「${pl.R.name}」`) : '自由配・沒有名字';
      const pts = T.pickRecipe ? '' : `<p class="desc">${T.propWord}：${propTxt(T.order.filter(p => res.pts[p]).map(p => [p, res.pts[p]])) || '—'}${res.main ? `<br>主性：${T.props[res.main].name}（${res.tier}）${res.subs.length ? '・副性 ' + res.subs.map(p => T.props[p].name).join('、') : ''}` : res.count ? `<br>沒有${T.propWord}到 ${T.mainMin} 點` : ''}</p>`;
      const det = I ? `<div class="dt-h">${ico(pl.out)}<b>${I.n}${pl.n > 1 ? ' ×' + pl.n : ''}</b><small>${how}</small></div>${pts}<p class="desc">${esc(fxText(pl.out))}</p>`
        : `<div class="dt-h"><b>${T.pickRecipe ? '選一張' + pw : '放材料進去'}</b></div>${pts}`;
      const cost = `${I ? '品級 ' + oddsText(pl.odds) + '・' : ''}成功 ${Math.round(pl.pOk * 100)}%${pl.pOk < 1 ? `（失手：${pl.bad ? ITEMS[pl.bad].n : '材料打廢'}）` : ''}・${pl.hours} 小時・疲累 +${pl.fat}${pl.fee ? `・${pl.fee} 兩` : ''}`;
      right += `<div class="detail" data-out="${pl.out || ''}">${det}<p class="note">${cost}</p>${pl.why.length ? `<p class="note bad">${esc(pl.why.join('；'))}</p>` : ''}</div>`;
      right += `<div class="acts"><button class="btn" type="button" data-act="make"${pl.why.length ? ' disabled' : ''}>${T.verb}（Enter）</button><button class="btn ghost" type="button" data-act="clear">清空</button></div>`;
      if (!T.pickRecipe) {
        const recs = craftRecipes(sk).filter(R => craftKnown(sk, R)).map(R => `<button class="tab${pl.R === R ? ' on' : ''}" type="button" data-act="rec" data-arg="${R.id}" title="${esc(R.eff + '・' + Object.keys(recMats(R)).map(k => ITEMS[k].n + recMats(R)[k]).join(' '))}">${R.name}</button>`);
        right += `<div class="tabs"><span class="tl">${sk === 'fu' ? '符譜' : '方子'}</span>${recs.join('')}</div>`;
      }
      const teach = craftTeachable(c).map(R => `<button class="tab" type="button" data-act="learn" data-arg="${R.id}" title="${esc(R.eff || '')}">學「${R.name}」${R.src.teach.cost} 兩</button>`);
      if (teach.length) right += `<div class="tabs"><span class="tl">${sk === 'duan' ? '買圖樣' : '學'}</span>${teach.join('')}</div>`;
      return { title: `${T.name}<small>${esc(st.name)}</small>`, cls: 'wide craft', body: `${this.msg ? `<p class="say me">${esc(this.msg)}</p>` : ''}<div class="cp"><div>${left}</div><div>${right}</div></div>` };
    },
    key(code) {
      if (code === 'Enter' || code === 'NumpadEnter') { this.on.make.call(this); renderPanel(); return true; }
      if (code === 'Backspace') { this.on.clear.call(this); renderPanel(); return true; }
      return false;
    },
    on: {
      add(k) { const c = this.c, st = craftStation(c), kinds = Object.keys(c.input).filter(x => c.input[x] > 0);
        this.msg = !c.input[k] && kinds.length >= st.slots ? `${st.name}只有 ${st.slots} 格。` : Object.values(c.input).reduce((a, n) => a + n, 0) >= st.cap ? `${st.name}最多放 ${st.cap} 件。` : '';
        if (!this.msg) c.input[k] = (c.input[k] || 0) + 1; },
      take(k) { const c = this.c; if (c.input[k] > 0 && --c.input[k] === 0) delete c.input[k]; this.msg = ''; },
      lead(id) { this.c.lead = id; },
      method(id) { this.c.method = id; },
      rec(id) { craftFill(this.c, id); this.msg = ''; },
      learn(id) { craftLearn(this.c, id); this.msg = lastLog(); },
      clear() { this.c.input = {}; this.msg = ''; },
      make() { const n = S.log.length; craftMake(this.c); this.msg = S.log.slice(n).map(m => m.t).join('') || lastLog(); }
    } });
}
