// 這個檔是 tools/folk/folk.py 產生的，不要手改。要改人物請改 tools/folk/folk.py，再重新產生：python3 tools/folk/folk.py export <repo 根目錄>
// 居民圖集 img/iso/folk.png（240×2668，同一個指令產生，也不要手改）：每格 40×58，一列一個人，每列六格＝
//   正面站、正面跨步 A、正面跨步 B、背面站、背面跨步 A、背面跨步 B。腳底貼著格子最下面一列，身體中線在 x=20，背景透明。
// kinds＝五種人形各有哪幾列（路人）；who＝有名字的人固定用哪一列。
//   列  0：pc　主角
//   列  1：np_shigan　石敢（鐵匠）（模板：鐵匠）
//   列  2：np_qian　錢四海（天星分號掌櫃）（模板：商人）
//   列  3：np_liu　柳三娘（老窯客棧老闆）（模板：婦人）
//   列  4：np_baizhu　白朮（回春藥鋪藥師）（模板：郎中）
//   列  5：np_zhou　周里正（模板：商人）
//   列  6：np_yabo　啞伯（窯神廟祝）（模板：老翁）
//   列  7：np_pijiang　皮匠（模板：獵戶）
//   列  8：np_miner　老礦工（模板：窯工）
//   列  9：np_hy_butcher　秦屠戶（肉攤）（模板：鐵匠）
//   列 10：np_hy_veg　賣菜的桂嫂（菜攤）（模板：婦人）
//   列 11：np_hy_fish　賣魚的老何（魚攤）（模板：老翁）
//   列 12：np_gd12_0　窯工婆子（棚戶小攤）（模板：老婦）
//   列 13：np_gd12_1　老窯工（棚戶通鋪）（模板：老翁）
//   列 14：man　路人（模板：窯工）
//   列 15：man　路人（模板：窯工）
//   列 16：man　路人（模板：窯工）
//   列 17：man　路人（模板：獵戶）
//   列 18：man　路人（模板：小二）
//   列 19：man　路人（模板：書生）
//   列 20：man　路人（模板：商人）
//   列 21：man　路人（模板：鐵匠）
//   列 22：woman　路人（模板：婦人）
//   列 23：woman　路人（模板：婦人）
//   列 24：woman　路人（模板：姑娘）
//   列 25：woman　路人（模板：姑娘）
//   列 26：woman　路人（模板：女俠）
//   列 27：woman　路人（模板：婦人）
//   列 28：woman　路人（模板：婦人）
//   列 29：woman　路人（模板：姑娘）
//   列 30：elder　路人（模板：老翁）
//   列 31：elder　路人（模板：老婦）
//   列 32：elder　路人（模板：老翁）
//   列 33：elder　路人（模板：老婦）
//   列 34：elder　路人（模板：老翁）
//   列 35：elder　路人（模板：老婦）
//   列 36：child　路人（模板：孩童）
//   列 37：child　路人（模板：女童）
//   列 38：child　路人（模板：孩童）
//   列 39：child　路人（模板：女童）
//   列 40：child　路人（模板：孩童）
//   列 41：child　路人（模板：女童）
//   列 42：soldier　路人（模板：衛兵）
//   列 43：soldier　路人（模板：衛兵）
//   列 44：soldier　路人（模板：衛兵）
//   列 45：soldier　路人（模板：衛兵）
(window.SHL_ISO_DATA = window.SHL_ISO_DATA || {}).folk = { w: 40, h: 58, cols: 6, src: 'img/iso/folk.png',
  kinds: { man: [14, 15, 16, 17, 18, 19, 20, 21], woman: [22, 23, 24, 25, 26, 27, 28, 29], elder: [30, 31, 32, 33, 34, 35], child: [36, 37, 38, 39, 40, 41], soldier: [42, 43, 44, 45] },
  who: { pc: 0, np_shigan: 1, np_qian: 2, np_liu: 3, np_baizhu: 4, np_zhou: 5, np_yabo: 6, np_pijiang: 7, np_miner: 8, np_hy_butcher: 9, np_hy_veg: 10, np_hy_fish: 11, np_gd12_0: 12, np_gd12_1: 13 } };
