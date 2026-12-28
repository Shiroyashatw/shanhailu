// 頁面載入前跑：固定種子的 Math.random，種子在 window.SD
window.SD = 7; Math.random = () => { window.SD = (window.SD + 0x6D2B79F5) | 0; let t = window.SD; t = Math.imul(t ^ (t >>> 15), 1 | t); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
