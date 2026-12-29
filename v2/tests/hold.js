// 定住：同一個種子每次走得一模一樣。用法（goto 之前）：await require('./hold')(p, 種子);
// 為什麼光固定 Math.random 不夠：畫面迴圈（input.js frame）在兩次 evaluate 之間跑幾格每次不同，每格的 npcSync、天上的鳥、飄的東西都會擲骰子、動到狀態；
// pet.js 的 PW_RS、ferry 之類還吃 Date.now。所以把鐘停住：performance.now、Date、計時器、requestAnimationFrame 全停（Playwright 的假鐘），
// 要讓畫面跑幾格就在測試裡叫 await p.clock.runFor(毫秒)。
// 要量真的花了多久（效能門檻）：用 HOLD_NOW()，performance.now() 停住了量到的都是 0。
// 換種子：SEED=數字 node 名字.js（預設種子寫在各支測試裡）；敗了會照同一個種子再敗一次。
module.exports = async (p, seed) => {
  const s = +(process.env.SEED || seed || 4242), T = 1.8e12;
  await p.context().addInitScript(() => { window.HOLD_NOW = performance.now.bind(performance); });
  await p.clock.install({ time: T }); await p.clock.pauseAt(T + 1000);
  await p.addInitScript((s) => { Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }, s);
  return s;
};
