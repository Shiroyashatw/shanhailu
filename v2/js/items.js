'use strict';
/* 物品與店鋪貨表 */
const ITEMS = {
  gold: { n: '金幣', t: 'gold', v: 1, w: 0, ic: 'coin' },
  bread: { n: '麵包', t: 'food', v: 8, w: 1, sat: 25, ic: 'bread' },
  apple: { n: '蘋果', t: 'food', v: 4, w: 1, sat: 12, ic: 'apple' },
  cheese: { n: '起司', t: 'food', v: 10, w: 1, sat: 20, ic: 'cheese' },
  stew: { n: '燉肉湯', t: 'food', v: 18, w: 2, sat: 45, heal: 6, ic: 'stew' },
  fish: { n: '烤魚', t: 'food', v: 14, w: 1, sat: 30, ic: 'fish' },
  berry: { n: '野莓', t: 'food', v: 3, w: 0, sat: 8, ic: 'berry' },
  egg: { n: '雞蛋', t: 'food', v: 3, w: 0, sat: 10, ic: 'egg' },
  ale: { n: '麥酒', t: 'food', v: 6, w: 1, sat: 6, heal: 2, ic: 'ale' },
  mushroom: { n: '蘑菇', t: 'food', v: 5, w: 0, sat: 6, ic: 'mushroom' },
  heal: { n: '治療藥水', t: 'potion', v: 40, w: 1, heal: 35, ic: 'potion', c: '#e2574c' },
  shadow: { n: '影行藥水', t: 'potion', v: 90, w: 1, buff: 'shadow', ic: 'potion', c: '#8a63d2' },
  dagger: { n: '小刀', t: 'weapon', v: 30, w: 1, atk: 3, ic: 'dagger' },
  ssword: { n: '短劍', t: 'weapon', v: 90, w: 2, atk: 5, ic: 'sword' },
  isword: { n: '鐵劍', t: 'weapon', v: 220, w: 3, atk: 8, ic: 'sword', c: '#eef1f8' },
  club: { n: '木棍', t: 'weapon', v: 8, w: 2, atk: 2, ic: 'club' },
  halberd: { n: '守衛長戟', t: 'weapon', v: 300, w: 4, atk: 10, ic: 'halberd' },
  leather: { n: '皮甲', t: 'armor', v: 80, w: 3, def: 2, ic: 'armor', c: '#a9744a' },
  chain: { n: '鎖子甲', t: 'armor', v: 260, w: 4, def: 5, ic: 'armor', c: '#b9bcc9' },
  pick: { n: '開鎖針', t: 'tool', v: 15, w: 0, ic: 'pick' },
  ring: { n: '銀戒指', t: 'valuable', v: 60, w: 0, gift: 8, ic: 'ring' },
  necklace: { n: '金項鍊', t: 'valuable', v: 180, w: 0, gift: 15, ic: 'necklace' },
  gem: { n: '寶石', t: 'valuable', v: 250, w: 0, gift: 15, ic: 'gem' },
  candle: { n: '銀燭台', t: 'valuable', v: 120, w: 2, ic: 'candle' },
  book: { n: '古書', t: 'valuable', v: 45, w: 1, gift: 5, ic: 'book' },
  perfume: { n: '香水', t: 'valuable', v: 70, w: 0, gift: 12, ic: 'potion', c: '#e9a0b8' },
  watch: { n: '懷錶', t: 'valuable', v: 150, w: 0, gift: 10, ic: 'watch' },
  crest: { n: '奧倫家徽', t: 'valuable', v: 400, w: 1, ic: 'crest' },
  herb: { n: '藥草', t: 'material', v: 6, w: 0, ic: 'herb' },
  jelly: { n: '史萊姆凝膠', t: 'material', v: 8, w: 0, ic: 'jelly' },
  pelt: { n: '狼皮', t: 'material', v: 30, w: 2, ic: 'pelt' },
  wheat: { n: '小麥', t: 'material', v: 3, w: 0, ic: 'wheat' },
  flower: { n: '鮮花', t: 'material', v: 2, w: 0, gift: 5, ic: 'flower' },
  bone: { n: '骨頭', t: 'material', v: 4, w: 0, ic: 'bone' },
  parcel: { n: '包裹', t: 'quest', v: 0, w: 1, ic: 'parcel' }
};
const TYPE_NAME = { food: '食物', potion: '藥水', weapon: '武器', armor: '防具', tool: '工具', valuable: '貴重品', material: '素材', quest: '任務', gold: '金錢' };

const SHOPS = {
  general: { n: '雜貨店', stock: [['bread', 6], ['apple', 8], ['cheese', 4], ['egg', 6], ['ale', 4], ['pick', 3], ['club', 1]] },
  smith: { n: '鐵匠鋪', stock: [['dagger', 2], ['ssword', 2], ['isword', 1], ['leather', 2], ['chain', 1]] },
  inn: { n: '睡鈴亭', stock: [['stew', 5], ['ale', 10], ['bread', 5], ['fish', 3]] },
  herbs: { n: '藥草舖', stock: [['heal', 4], ['shadow', 1], ['herb', 5]] },
  flowers: { n: '花攤', stock: [['flower', 10], ['apple', 5], ['berry', 6], ['perfume', 1]] },
  fence: { n: '黑市', stock: [['pick', 6], ['shadow', 3], ['dagger', 1], ['heal', 2]], fence: 1 }
};
