// 鎮民行為的共用入口（第 51 批）。新行為只登記自己的函式，不要再各包一層 npcTurn（已經五十幾層）。
// game.js npcTurn 在「睡覺、照作息走」之前問 npcAct(e, d)，動物那一段問 aniAct(e, d)；回 true＝這一拍已經處理。
// 會走到這裡的人：不是敵人、不是跟隨者、沒倒下、不是差役正在辦事、沒在逃也沒在打、不是路上的行商。睡著的（e.st === 's'）也會問到。
const NPC_ACT = [], ANI_ACT = [];
// pri 小的先問：10 看見與反應、20 人跟人、30 一天裡的插曲
function npcActAdd(pri, f, ani) { const L = ani ? ANI_ACT : NPC_ACT; L.push({ pri, f }); L.sort((a, b) => a.pri - b.pri); }
function npcAct(e, d) { if (window.WN_OFF) return false; for (const a of NPC_ACT) if (a.f(e, d)) return true; return false; }
function aniAct(e, d) { if (window.WN_OFF) return false; for (const a of ANI_ACT) if (a.f(e, d)) return true; return false; }
// 每人自己的鐘點（npcTurn 拿它查作息與睡覺）；預設就是世界的鐘點
function folkHour(d) { return hour(); }
// 性情：表外的寫法（proud、cold…）與沒寫的都落到八種之一，查表不會落空
function folkTemper(d) { const t = d.temper; return FK.TEMPERS.includes(t) ? t : FK.TEMPERS[strH('temper:' + d.id) % FK.TEMPERS.length]; }
// 嗜好：不存檔、照代號算。pious 虔誠、food 嘴饞、crowd 愛熱鬧、loner 孤僻、plain 沒有特別的
const FOLK_HOBBY = ['pious', 'food', 'crowd', 'loner', 'plain', 'plain'];
function folkHobby(d) { return d.hobby || FOLK_HOBBY[strH('hobby:' + d.id) % FOLK_HOBBY.length]; }
