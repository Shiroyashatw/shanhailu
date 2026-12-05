/* 《山海錄》P-08 音樂設定（依據：mumi 21:54 決定與 P-08 方案）。要調的數字、曲目、對照規則都在這一檔；播放在 js/audio.js。
 * 曲目 id 與 audio/README.md 的包內 id 一致。這裡沒有、也不得有任何音檔網址：src 是來源「網頁」。 */
(function () {
  'use strict';
  const OGA = 'OpenGameArt', OT = 'OpenTracks（舊 DOVA-SYNDROME）', BY = 'https://creativecommons.org/licenses/by/3.0/';
  const by = (name, who, src) => name + ' by ' + who + ', licensed under CC BY 3.0 (' + BY + '). 來源：' + OGA + '（' + src + '）。';
  const line = (name, who, tail) => '「' + name + '」／' + who + '／' + tail;
  const T = (id, pack, name, by_, src, lic, credit, extra) => Object.assign({ id, pack, name, by: by_, src, lic, credit }, extra);
  const TRACKS = [
    T('title_oriental', 'boot', 'Oriental', 'Shadowfire452', 'https://opengameart.org/content/oriental', 'CC0 1.0', line('Oriental', 'Shadowfire452', OGA + '（CC0）')),
    T('death_zannen', 'boot', '残念でした…', 'のる', 'https://opentracks.com/bgm/detail/18061', 'OpenTracks 音源利用ライセンス', line('残念でした…', 'のる', OT)),
    T('town_chugokucha', 'town', '中国茶', 'Merry bad ending', 'https://opentracks.com/bgm/detail/20310', 'OpenTracks', line('中国茶', 'Merry bad ending', OT)),
    T('town_garando', 'town', '伽藍道', 'かずち', 'https://opentracks.com/bgm/detail/9516', 'OpenTracks', line('伽藍道', 'かずち', OT)),
    T('event_han', 'town', '中華料理屋のハンさん', 'MAKOOTO', 'https://opentracks.com/bgm/detail/13232', 'OpenTracks', line('中華料理屋のハンさん', 'MAKOOTO', OT)),
    T('city_chinese_trad', 'town', 'Chinese Traditional', 'AtlasAudio', 'https://pixabay.com/music/chinese-traditional-617551/', 'Pixabay Content License', line('Chinese Traditional', 'AtlasAudio', 'Pixabay Content License'), { unused: true }), // 暫不使用：包照打、不播
    T('town_night_liyan', 'town', 'Liyan', 'elerya', 'https://opengameart.org/content/liyan', 'CC BY 3.0', by('Liyan', 'elerya', 'https://opengameart.org/content/liyan'), { licUrl: BY }),
    T('travel_jade_throne', 'travel', 'Views From Atop the Jade Kings Throne', 'Hitctrl', 'https://opengameart.org/content/views-from-atop-the-jade-kings-throne', 'CC BY 3.0', by('Views From Atop the Jade Kings Throne', 'Hitctrl', 'https://opengameart.org/content/views-from-atop-the-jade-kings-throne'), { licUrl: BY }),
    T('wild_night_darkforest', 'travel', 'Dark Forest Theme', 'cynicmusic', 'https://opengameart.org/content/dark-forest-theme', 'CC0 1.0', line('Dark Forest Theme', 'cynicmusic', OGA + '（CC0）')),
    T('battle_longtaiko', 'combat', '龍太鼓', '伊藤ケイスケ', 'https://opentracks.com/bgm/detail/23222', 'OpenTracks', line('龍太鼓', '伊藤ケイスケ', OT)),
    T('battle_thunder_road', 'combat', 'Chinese Thunder Road', 'F3', 'https://opentracks.com/bgm/detail/5915', 'OpenTracks', line('Chinese Thunder Road', 'F3', OT)),
    T('battle_yuanyangdao', 'combat', '鴛鴦刀', '秦暁', 'https://opentracks.com/bgm/detail/14220', 'OpenTracks', line('鴛鴦刀', '秦暁', OT)),
    T('dungeon_loopable', 'dungeon', 'Loopable Dungeon Ambience', 'JaggedStone', 'https://opengameart.org/content/loopable-dungeon-ambience', 'CC0 1.0', line('Loopable Dungeon Ambience', 'JaggedStone', OGA + '（CC0）')),
  ];
  const C = {
    TRACKS,
    // 「音樂署名」的三段與順序（必須署名的兩首最前）
    CREDITS: [
      ['必須署名（CC BY 3.0）', ['town_night_liyan', 'travel_jade_throne']],
      ['OpenTracks', ['town_chugokucha', 'town_garando', 'event_han', 'battle_longtaiko', 'battle_thunder_road', 'battle_yuanyangdao', 'death_zannen']],
      ['CC0／Pixabay', ['title_oriental', 'wild_night_darkforest', 'dungeon_loopable', 'city_chinese_trad']],
    ],
    VOLUME: { master: 1, music: 0.8, muted: false }, // 預設音量；實際音量＝靜音 ? 0 : master × music
    // 場景對曲目
    MAP: {
      title: 'title_oriental', death: 'death_zannen', dungeon: 'dungeon_loopable', fest: 'event_han',
      townDay: ['town_chugokucha', 'town_garando'], townNight: 'town_night_liyan',
      travelDay: 'travel_jade_throne', travelNight: 'wild_night_darkforest',
      battle: ['battle_longtaiko', 'battle_thunder_road', 'battle_yuanyangdao'],
    },
    PRELOAD: ['travel', 'combat', 'dungeon'], // town 載好、進遊戲後在空檔依這個順序預載（一次一包）
    TITLE_SCENES: ['origin', 'naming'],
    EXPLORE_SCENES: ['town', 'map', 'wild'],   // 節慶只蓋這幾個；event、loot 與沒列到的場景（dynsite 等）不換曲
    DUNGEON_LOCS: ['fenchang'],                // 窯外墳場：野外子場景，用地城曲
    FESTS: ['fest_newyear', 'fest_12_spring', 'fest_12_summer', 'fest_12_autumn', 'fest_12_winter', 'rit_kiln', 'rit_shanshen', 'rit_guanqian'],
    // 淡入淡出（秒）：out＝舊曲淡出、in＝新曲淡入、delay＝新曲晚多久才起
    FADE: {
      scene: { out: 1.8, in: 1.8 }, dayNight: { out: 2.5, in: 2.5 },
      toCombat: { out: 0.7, in: 0.5 }, fromCombat: { out: 1.2, in: 1.2 },
      toDeath: { out: 0.3, in: 0, delay: 0.3 },
    },
    LOOP_XFADE: 1.5,  // 循環：尾端重疊幾秒接回開頭（equal-power）
    TITLE_TAIL: 1.5,  // 標題曲：尾端幾秒淡出到靜音，再從頭播
  };
  C.byId = (id) => TRACKS.find((t) => t.id === id) || null;
  // 播法：once＝播一次不循環；title＝尾端淡出再重播；其餘＝尾端交叉接回開頭
  C.modeOf = (id) => (id === C.MAP.death ? 'once' : id === C.MAP.title ? 'title' : 'loop');

  /* 選曲（純函式，node 可測）。
   * c：{ scene, night, loc, day, fest, dead }——scene＝S.scene（趕路演出中傳 'map'）；night＝phase 'night'（20:00–05:00）；fest＝節慶進行中（且人在場）
   * m：呼叫端保存的記憶（一開始給 {}），這裡會改它；m.fade＝這次若要換曲該用的淡入淡出
   * rnd：0–1 亂數（戰鬥抽曲用；不用遊戲的 S.rng）
   * 回傳曲目 id；null＝不換（繼續目前的） */
  C.pick = function (c, m, rnd) {
    const M = C.MAP, F = C.FADE;
    if (c.dead) { m.fade = F.toDeath; m.fight = false; m.inTown = false; m.last = 'dead'; return M.death; }
    const sc = c.scene;
    if (sc === 'event' || sc === 'loot') { m.fight = false; return null; } // 不換曲；戰鬥到此算打完（下一場重抽）
    let id;
    if (C.TITLE_SCENES.indexOf(sc) >= 0) id = M.title;
    else if (sc === 'combat') {
      if (!m.fight) { const pool = M.battle.filter((x) => x !== m.battle); m.battle = pool[Math.floor((rnd || Math.random)() * pool.length) % pool.length]; }
      id = m.battle;
    } else if (sc === 'dungeon' || (sc === 'wild' && C.DUNGEON_LOCS.indexOf(c.loc) >= 0)) id = M.dungeon;
    else if (C.EXPLORE_SCENES.indexOf(sc) < 0) return null;
    else if (sc === 'town') {
      // 進鎮或跨日換一首（節慶、黑夜時也照算，回到白天就是換過的那首）
      if (!m.inTown || m.day !== c.day) m.town = m.town == null ? 0 : (m.town + 1) % M.townDay.length;
      id = c.fest ? M.fest : c.night ? M.townNight : M.townDay[m.town];
    } else id = c.fest ? M.fest : c.night ? M.travelNight : M.travelDay;
    m.fade = sc === 'combat' ? F.toCombat : m.last === 'combat' ? F.fromCombat : m.last === sc && m.night !== !!c.night ? F.dayNight : F.scene;
    m.fight = sc === 'combat'; m.inTown = sc === 'town'; m.day = c.day; m.night = !!c.night; m.last = sc;
    return id;
  };

  if (typeof window !== 'undefined') window.SHL_AUDIO_CONFIG = C;
  if (typeof module !== 'undefined') module.exports = C;
})();
