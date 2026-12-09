'use strict';
/* 術的畫面：技能欄的格子與說明、狀態卡的標籤、角色面板的「術」頁（放上技能欄、打坐）、啞伯教祝、吟唱的推進。規則在 magic.js。 */
const SCHOOL_NAME = MGS.school;
const knowsAny = () => (P.spells || []).length + (P.skills || []).length > 0;
// 角色面板的頁籤：學會第一個術或殘卷技能才多一頁「術」（舊版第五頁）
const profTabs = () => SHL_DATA.PROF_GROUPS.concat(S && knowsAny() ? [MG.GROUP] : []);

/* ---------- 技能欄的一格 ---------- */
function magicSlotView(s) {
  const cd = (P.cds || {})[s.id] || 0;
  if (s.k === 'skill') {
    const K = SHL_DATA.SKILLS[s.id], T = SKILL_TECH[s.id];
    return { url: icoURL(K.ic), name: K.name, cd, tip: `<b>${K.name}</b>　<small>殘卷技能</small>\n${K.desc}\n<small>疲累 +${T.cost}・冷卻 ${T.cd} 手・後搖 ${actW(s.id)}・對貼身的敵人${cd ? `・還要 ${cd} 手` : ''}</small>` };
  }
  if (SP[s.id].school === 'wu') return wuSlotView(s);   // 禁術（forbid.js）
  const sp = SP[s.id], fight = inFight(), ch = P._chant && P._chant.id === s.id ? P._chant : null;
  const q = fight || !sp.when.field ? spCost(s.id) : spCost(s.id, sp.when.field.use), C = spCast(s.id), pk = bkPeek(s.id);
  const F = sp.when.field, field = sp.desc.includes('戰外') ? '' : F ? (F.as === 'kindle' ? `戰外：不用火折子生火（氣 ${spCost(s.id, F.use)}）` : `戰外：唸 ${F.steps * MG.STEP} 分鐘`) : '只能在打鬥中放';
  const tip = `<b>${sp.name}</b>　<small>${SCHOOL_NAME[sp.school]}・${PROF[spProf(s.id)].name} ${profLv(spProf(s.id))}・術力 ${spPower(s.id)}</small>\n${sp.desc}`
    + `\n<small>${sp.when.combat ? `打鬥中：氣 ${spCost(s.id)}・${C ? `吟唱 ${C}（約 ${Math.ceil(C / CHANT_STEP)} 步）` : '立刻出手'}・冷卻 ${sp.cd || 0} 手・後搖 ${actW(s.id)}${sp.target === 'foe' ? `・${SP_RANGE} 格內` : ''}` : ''}${field ? '\n' + field : ''}${pk ? '\n' + pk : ''}${cd ? `・還要 ${cd} 手` : ''}</small>`;
  return { url: icoURL(sp.ic), name: sp.name, em: q, dim: (P.qi || 0) < q, on: !!ch, cd: ch ? '吟' + Math.ceil(ch.left / CHANT_STEP) : cd, tip };
}

/* ---------- 狀態卡的標籤：吟唱、反噬、掌燈、借命 ---------- */
function magicTags() {
  let t = '';
  const c = P._chant;
  if (c) { const n = Math.ceil(c.left / CHANT_STEP), all = Math.ceil(c.all / CHANT_STEP); t += `<span class="tag" style="color:#f2d45c"${tipAt('chant')}>吟唱〈${SP[c.id].name}〉${'●'.repeat(all - n)}${'○'.repeat(n)} 還要 ${n} 步</span>`; }
  const v = Math.round(bkNow());
  if (v) { const tr = curseTier(); t += `<span class="tag" style="color:${tr >= 2 ? 'var(--danger)' : tr ? '#f0a04b' : 'var(--muted)'}"${tipAt('bk')}>反噬 ${v}/${burstAt()}</span>`; }
  if (lendV()) t += `<span class="tag" style="color:#f0a04b"${tipAt('lend')}>借命 ${lendV()}</span>`;
  if (P.light > S.t) t += `<span class="tag" style="color:#f2d45c"${tipAt('glow')}>掌燈 ${Math.ceil((P.light - S.t) / 6) / 10} 時</span>`;
  return t;
}

/* ---------- 角色面板「術」頁 ---------- */
function magicTabHTML() {
  const row = (key, ic, name, sub, desc) => `<div class="it"><img src="${icoURL(ic)}" alt=""><span>${name} <small>${sub}</small><br><small>${esc(desc)}</small></span><span></span>`
    + (key ? `<button class="mini" type="button" data-act="mbar" data-arg="${key}">${onBar(key) ? '從技能欄取下' : '放上技能欄'}</button>` : '<span></span>') + '</div>';
  const sp = P.spells.map(id => row('sp:' + id, SP[id].ic, SP[id].name, SCHOOL_NAME[SP[id].school], SP[id].desc));
  const sk = P.skills.map(k => { const K = SHL_DATA.SKILLS[k]; return row(SKILL_TECH[k] ? 'sk:' + k : '', K.ic, K.name, K.kind === '被' ? '被動' : '主動', K.desc); });
  const sit = qiOn() ? `<div class="acts">${optHTML({ act: 'sit', label: '打坐', extra: `1 小時・氣 +${Math.round(MG.REGEN.sit * 100 * (hasSkill('xi') ? MG.REGEN.sitXi : 1))}%・疲累 −3` })}</div><p class="note">氣 ${Math.floor(P.qi)}／${maxQi()}：醒著每小時 +0.5、睡床回滿、露宿 +50%（沒火 30%）、打鬥中待機 +2。</p>` : '';
  return `${sit}<div class="sec" style="margin-top:6px">會的術與技能</div>${sp.concat(sk).join('')}`;
}

/* ---------- 教祝（對話面板「學祝」）：啞伯教掌燈祝、老礦工教祝火、白朮大夫教止血祝（magic.js ZHU_TEACH） ---------- */
const ZHU_SAY = {
  np_yabo: ['（啞伯不說話，拿炭條在供桌的木板上寫：）\n「祝，是對窯神說的話。氣從心裡來，唸得誠，火就肯出來。」', '（啞伯一筆一筆寫給你看，你照著唸了幾遍。）'],
  np_miner: ['「窯裡的火是求來的。窯幫的人，進坑前都要唸那幾句。」', '（老礦工壓低嗓子唸了三遍，要你跟著唸。）'],
  np_baizhu: ['「止血的祝是社裡傳下來的，手到之前，話先到。」', '（白朮大夫按著你的手腕，教你一句一句唸。）']
};
function zhuTeachPanel(e) {
  const ids = ZHU_TEACH[e.def], [hi, done] = ZHU_SAY[e.def];
  openPanel({ live: 1, e, msg: '',
    render() {
      const o = ids.map(id => { const why = teachWhy(id); return optHTML({ act: 'learn', arg: id, label: '學' + SP[id].name, extra: `${zhuSrc(id).cost} 兩${why ? '・' + why : ''}`, dis: !!why }); }).join('');
      return { title: whoHTML(e), body: `<p class="say">${esc(this.msg || hi)}</p><p class="note">${ids.map(id => `${SP[id].name}：${SP[id].desc}`).join('<br>')}</p><div class="opts">${o}${optHTML({ act: 'back', label: '回去' })}</div>` };
    },
    on: { learn(id) { const why = teachZhu(id); this.msg = why || `${done}\n學會了〈${SP[id].name}〉。`; }, back() { interactPanel(e); } } });
}

/* ---------- 吟唱自己往前走：每 0.38 秒一小段，開著面板時停 ---------- */
setInterval(() => { if (S && P && P._chant && !PANEL && !S.arrest) chantStep(); }, 380);
