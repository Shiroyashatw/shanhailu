# -*- coding: utf-8 -*-
"""寫出 stage1/params/stage1-params.json（TA 參數交接；不是遊戲程式）。估＝TA 估值，src＝出處。"""
import json, math, os
OUT = os.path.join(os.path.dirname(__file__), '..', 'params', 'stage1-params.json')
# ---- 色值單一出處：AD 色票檔（改色只改那個檔，或改下面 PALETTE，再重跑本腳本 → 所有 JSON／Blender 腳本／對比計算都跟著變）
AD_PAL_PATH = '/workspace/shanhailu-art/stage1-trial/src/palette_stage1.json'
try:
    AP = json.load(open(AD_PAL_PATH))
except Exception:
    AP = {}
def ap(k, d): return AP.get(k, d)
_acc = ap('accent', {})
SCENE_PAL = {   # 場景材質（每種 4 色：暗→亮）；有 AD 色票的直接讀 AD 檔
    'stone': ap('stone', ['#55524c', '#625e57', '#6f6a62', '#7c766d']), 'stone_dark': ['#47423c', '#55524c', '#625e57', '#6f6a62'],
    'soot': ['#1f2126', '#2e2218', '#2e2218', '#3c414a'], 'fire': ['#e0863a', '#e0863a', '#f2c46a', '#f2c46a'], 'fire_core': ['#f2c46a'] * 4,
    'iron': ['#1f2126', '#2c2e32', '#2c2e32', '#3c414a'], 'wood': ap('wood', ['#3a2a1e', '#4a3626', '#5a442e', '#6a5238']),
    'wood_dark': ['#2e2218', '#3a2a1e', '#4a3626', '#4a3626'], 'plank': ap('plank', ['#2e2218', '#3c2c1e', '#4a3726', '#5a442e']),
    'plank_light': ['#3c2c1e', '#4a3726', '#5a442e', '#5a442e'], 'water': ['#363c44', '#444c56', '#444c56', '#7e8a94'],
    'floor_smith': ['#47423c', '#625e57', '#625e57', '#77716a'], 'wall_smith': ap('stone', ['#55524c', '#6f6a62', '#6f6a62', '#7c766d']),
    'wallcap': [_acc.get('edge_highlight', '#aea48f')] * 4, 'smokeband': ['#2e2218'] * 4, 'beam': ['#3a2a1e'] * 4,
    'grout': [ap('mortar_grout', '#47423c')] * 4,
    'wb_ground': ['#fbfaf7'] * 4, 'wb_street': ['#d3d2cb'] * 4, 'wb_plaza': ['#c4c3bb'] * 4, 'wb_lane': ['#eceae4'] * 4,
    'wb_terrace': ['#f1f0ec'] * 4, 'wb_cliff': ['#c5c4be'] * 4, 'wb_wall': ['#e4e4e1'] * 4, 'wb_roof': ['#ffffff'] * 4,
    'wb_wallB': ['#cfcfcb'] * 4, 'wb_roofB': ['#e9e9e6'] * 4, 'wb_rep': ['#1f6fd1'] * 4, 'wb_prop': ['#cbcbc6'] * 4,
    'wb_fence': ['#3a3a36'] * 4, 'wb_door': ['#2b2b29'] * 4, 'wb_lamp': ['#f0a800'] * 4, 'wb_stair': ['#d6d5cf'] * 4,
    'wb_skirt': ['#e6e4de'] * 4, 'wb_rail': ['#3a3a36'] * 4,
}
SCENE_PAL.update({'earth': ap('earth', ['#4c3f33', '#5a4a3b', '#665443', '#725f4b', '#7e6a54']), 'ash': ap('ash', ['#5f5b56', '#6e6a64', '#7e7972', '#8e8880', '#9c968d']),
                  'slab_floor': ap('slab_floor', ['#6a655d', '#77716a', '#837d74', '#8f887e']), 'paper_plaster': ap('paper_plaster', ['#8f8370', '#a0937e', '#ada08a', '#b9ac95'])})
# 材質槽：JSON 裡每個物件引用的槽名 → 來源。palette＝本檔色票產生 32×32 程式佔位；game_texture＝遊戲既有程式貼圖（stage3d_data.js），之後都可換 AD 貼圖
GAME_TEX = {'mud': '土牆', 'plaster': '白灰牆', 'red': '紅牆', 'thatch': '草頂', 'tile': '瓦頂', 'green': '綠瓦', 'clay': '陶瓦', 'road': '街', 'lane': '後巷', 'plaza': '廣場', 'lamp_glow': '燈籠自發光'}
MATERIAL_SLOTS = {k: dict(kind='palette', colors=v, texture='32×32 程式佔位（色票＋雜訊＋Bayer 4×4），NearestFilter、Repeat；之後換 AD 貼圖') for k, v in SCENE_PAL.items()}
MATERIAL_SLOTS.update({k: dict(kind='game_texture', name=v, texture='沿用 stage3d_data.js 既有程式貼圖（32×32，2×2 單位）；之後換 AD 貼圖') for k, v in GAME_TEX.items()})
SCENE_ACCENT = {'edge_highlight': _acc.get('edge_highlight', '#aea48f'), 'door_slit_glow': _acc.get('glow_emissive_only', '#ffb060'),
                'night_lamp': '#ffb060', 'forge_outer': '#e0863a', 'forge_core': '#f2c46a', 'smoke_hood': '#2e2218', 'grout': ap('mortar_grout', '#47423c')}
# A7：雙色外框與 hover 用另一套 overlay／UI 調色盤（不和場景共用）；全部「色值待 AD 定」
OVERLAY_UI_PAL = {
    'vision_red': {'dark': '#4a0e08', 'light': '#ffc8b8', 'line': 'solid'},
    'vision_amber': {'dark': '#3a2200', 'light': '#ffe08a', 'line': 'dashed'},
    'vision_hatch': {'dark': '#111111', 'light': '#f4efe4', 'line': 'hatch'},
    'hover_person': '#6aa585', 'hover_goods': '#c9a24a',
    'status': '佔位，色值待 AD 定（A7）；朱／琥珀／斜線 UIUX U8 已接受形狀；hover 色出自 UIUX U7'}
yaw, pitch = 45, 30
HH = 5.745; LRW, LRH = 265, 173; DIV = 3
px_u = LRH * DIV / (2 * HH)                     # 45.17
cam_dir = (round(math.sin(math.radians(yaw)) * math.cos(math.radians(pitch)), 4), round(math.sin(math.radians(pitch)), 4), round(math.cos(math.radians(yaw)) * math.cos(math.radians(pitch)), 4))
P = {
 'schema': 'shl-stage1-params/1', 'version': '1.1', 'date': '2026-12-02（台北）',
 'legend': {'估': 'TA 估值，切片量測後再調', 'src': '出處檔案:行'},
 'coords': {'grid': '44×36；c 往東、r 往南', 'world': 'x=c-22、z=r-18（格西北角）；y 上；1 格=1 單位', 'level_h': 0.54},
 'camera': {
   'type': 'OrthographicCamera', 'pitch_deg': pitch, 'yaw_deg': yaw, 'rotate': False,
   'placement': '鏡頭在目標東南上方、看西北', 'src': 'PR #49 ui_local3d.js:754；e3-slice-spec.md:58',
   'offset_dir_world': cam_dir, 'offset_dist': 40.3, 'near': 1.0, 'far': 140.0,
   'half_height': HH, 'half_width': round(HH * LRW / LRH, 3),
   'lowres_rt': [LRW, LRH], 'div': DIV, 'output': [LRW * DIV, LRH * DIV], 'stage': [796, 520],
   'stage_note': '795×519 畫進 796×520，餘 1 px；上緣 1 px 黑線要修（stage0-review.md:18）',
   'px_per_unit_h': round(px_u, 2), 'px_per_unit_v': round(px_u * math.cos(math.radians(pitch)), 2),
   'lowres_px_per_unit': round(px_u / DIV, 3),
   'grid_cell_screen_px': [round(2 * px_u * math.cos(math.radians(45)), 2), round(2 * px_u * math.cos(math.radians(45)) * math.sin(math.radians(pitch)), 2)],
   'grid_cell_note': '格在螢幕上約 63.9×31.9 px；低解析 21.3×10.6，不是整數 → 格線 ±1 px 不均（e3-slice-spec.md:58，已知）',
   'zoom_steps': [1], 'zoom_note': '第 1 段只開 1×'},
 'asset_ppu': {'master_ppu': 16, 'src': 'stage3d_data.js:8；art-refs AD :271；e3-slice-spec.md:277', 'texture_filter': 'NearestFilter（mag/min），不產 mipmap',
   'uv_rule': '世界對齊：每單位 16 texel；母檔 32×32＝2×2 單位重複', 'note': '低解析 15.06 px/單位 vs 母檔 16：貼圖約 0.94:1 縮小，磚縫偶有 1 px 跳動；第 1 段接受，不改 PPU（e3-slice-spec.md:277）'},
 'follow': {'dead_zone_px': [160, 96], 'dead_zone_lowres_px': [round(160 / 3, 1), 32], 'dead_zone_world': '以主角螢幕位置相對畫面中心判斷（輸出 px）',
   'ease': 'pos += (goal - pos) * (1 - exp(-7*dt))', 'k': 7.0, 'settle_ms': '約 150（95%：430 ms）',
   'clamp': '先把 goal 夾進 camera_clamp，再緩動', 'snap': '鏡頭在鏡頭空間 (右, 上) 吸到 1 低解析 px＝1/15.06 單位；深度不吸',
   'src': 'e3-slice-spec.md:29；NOTES.md:257'},
 'camera_clamp': {'ref': 'layout/huiyao-44x36-layout.json → camera_clamp', 'view_radius_cells': 14.35,
   'target_c': [6.35, 37.65], 'target_r': [6.35, 29.65], 'target_world_x': [-15.65, 15.65], 'target_world_z': [-11.65, 11.65],
   'ground_plane': '60×52（c-8..52、r-8..44，地圖外 8 格補地皮）', 'rule': '畫面四角落地點必須落在地皮內；地圖外 8 格只畫地皮＋遠景色，不可走'},
 'standee': {'size_units': [1.06, 1.59], 'sprite_px': [48, 72], 'src': 'e3-slice-spec.md:15；engineer-estimate.md:2045',
   'orientation': 'rotation.order=YXZ；rotation.y=yaw(45°)；rotation.x=-pitch(30°) 後仰正對鏡頭 → 48×72 一比一（1.06×45.17、1.59×45.17）',
   'thin_planes': 'AD A5：自由立牌向鏡頭傾斜正對；貼牆薄面（招牌、門片、牆上掛件）照 0.866 不補；細節見 thin_planes_rule',
   'thin_planes_rule': {'rule': 'AD A5（2026-12-02）：貼圖一律照原尺寸畫，不預先拉高',
     'free_standing': '自由立牌（旗、委託板、告示立牌、晾衣架等落地、不貼牆的）：rotation.order=YXZ、y=yaw、x=-pitch，向鏡頭傾斜正對鏡頭 → 一比一',
     'wall_mounted': '掛牆薄片（招牌、匾、牆上告示）：只 rotation.y＝牆向，不傾斜；垂直壓成 0.866，AD 接受'},
   'lowres_rule': '立牌、貨品和場景一起畫進低解析 RT（265×173），再 nearest ×3（DIV=3）放大：1 貼圖 px＝1 低解析 px＝螢幕 3×3 輸出 px',
   'source_px': {'person': [16, 24], 'person_screen': [48, 72], 'goods_long_side': 8, 'goods_screen': 24, 'spear': [20, 3], 'spear_screen': [60, 9], 'small_item_min': 6, 'small_item_screen_min': 18},
   'anchor': '腳底中心＝格中心；螢幕位置吸整數低解析 px', 'alpha': 'alphaTest 0.5；不寫半透明', 'foot_shadow': '腳影一張貼片（橢圓 0.7×0.35 單位，乘 0.6），不進陰影圖',
   'occluded_silhouette': '只主角：被擋時畫剪影（沿用 ghostOf），其他人不畫；牌坊柱（4.20）擋到主角時也只畫剪影，不淡出整座牌坊（UIUX U3）'},
 'goods_billboard': {'orientation': '直立平面，rotation.y=yaw，不後仰；平面高度已 ×1/0.866（24 px＝0.613 單位），在正交鏡頭下和「傾斜正對」一樣一比一（A5 等效）', 'source_px_long_side': 12, 'spear_source_px': [20, 5], 'shelf_icon_src_px': '約 12–14（含 1 px 描邊）；直立高度 M ≤9、W ≤11；櫃檯、平放不限', 'detail_view': {'size_px': [48, 24], 'trigger': 'hover 或點擊', 'layer': '大圖走 UI 層，不進 RT.low', 'render_cost': '約 0', 'display': 'UIUX 定', 'long_side_24_rule': '「長邊 ≥24 px」只適用大圖，已從場景規則拿掉'}, 'decision': '已定（mumi D 案，2026-12-02 17:59）：架上小圖原圖約 12–14 px（仍受直立高度 M ≤9、W ≤11），hover 或點擊跳 48×24 大圖；大圖走 UI 層，不進 RT.low，渲染成本約 0', 'px_per_unit_v': round(px_u * math.cos(math.radians(pitch)), 2),
   'height_24px_units': round(24 / (px_u * math.cos(math.radians(pitch))), 3), 'ref': 'interior/gd05-smith-interior.json → goods'},
 'post': {
   'passes': [
     {'id': 'P1', 'name': '降採樣 1/4', 'in': 'lowres RT 265×173', 'out': '67×44', 'filter': 'linear（只這一步用 linear）'},
     {'id': 'P2', 'name': '模糊 H', 'kernel': '5-tap 高斯，sigma 1.2（估）'},
     {'id': 'P3', 'name': '模糊 V', 'kernel': '同 P2'},
     {'id': 'P4', 'name': '合成', 'does': ['移軸景深：mix(場景, 模糊, dof * smoothstep(band, band+0.18, |y-焦點y|))，焦點＝主角螢幕 y（估 0.18）',
        '泛光：+ max(模糊 - 0.78, 0) * bloom（門檻 0.78 估）', '調色：lift/gamma/gain 照 MOOD', '暈影：vig', '輸出 nearest ×3 放大到舞台']}],
   'removed': ['亮部抽出', '泛光模糊 H', '泛光模糊 V'], 'src': 'e3-slice-spec.md:20,301', 'from_to': '7 → 4 道',
   'outdoor': {'dof': 0.6, 'band': 0.32, 'bloom': {'day': 0.28, 'dusk': 0.6, 'night': 1.1}, 'vig': 0.36, 'src': 'e3-slice-spec.md:163-172'},
   'interior': {'dof': 0.35, 'band': 0.32, 'bloom': {'day': 0.196, 'dusk': 0.6, 'night': 1.1}, 'vig': 0.46, 'grade': '偏暖：gain R+0.03 B-0.03（估）', 'ground_fog': False, 'rain_snow': '室內範圍丟掉', 'lerp_s': 0.25, 'src': 'e3-slice-spec.md:163-172'},
   'switches': {'dof': True, 'bloom': True, 'grade': True, 'vignette': True},
   'presets': {'high': 'P1–P4 全開', 'low': '只 P4（無景深、無泛光；調色＋暈影留），陰影圖 1024²、無 PCF；沿用 stage3d.js:108 level 1', 'auto_drop': '連續 2 秒平均幀 > 22 ms 降到 low（估；沿用 PERF_MS 概念）'},
   'overlay_order': ['場景', '光池／陰影', '後製 P1–P4', '視野格（滿解析，後製之後）', '名牌（DOM）'],
 },
 'night_lighting': {
   'tiers': {'1.0': '燈下：照明色全亮', '0.5': '微光：亮度 ×0.55（估）', '0': '暗：環境 ×0.22（估）'},
   'method': '每格 lit 烘成 44×36 RGBA8 DataTexture（R＝lit 0/128/255）；地面、牆腳以 nearest 讀格值；格邊 0.25 格寬的帶內用 2×2 有序抖色（閾值 1/8、5/8、7/8、3/8）在低解析 px 上混相鄰兩級',
   'why': '原本整片 2×2 量化網點在 ×3 下太明顯（stage0-review.md:84）；改成格內平塗、只在邊緣抖，網點只出現在 0.25 格寬帶，三級一眼可讀',
   'dither_band_cells': 0.25, 'dither_matrix': [[0, 2], [3, 1]], 'dither_space': '低解析 px（不是輸出 px）',
   'ref': 'layout night_lit（310 格非零）；interior lit_map'},
 'main_light': {'dir_to_light': [-0.664, 0.707, 0.242], 'elevation_deg': 45.0, 'src': 'art-refs-e3-stage1.md:19-53', 'fixed': True,
   'time_of_day': '只改色與強度，不改方向', 'face_brightness': {'top': 1.0, 'lit_side': 0.53, 'shade_side': 0.35, 'src': 'art-refs-e3-stage1.md:19-53'},
   'shadow_map': {'size': 2048, 'type': 'PCF 1 tap（像素風）', 'autoUpdate': False, 'update_when': '只在建場景、天氣改變時；掀頂用透明度、不改 castShadow（e3-slice-spec.md:163）',
     'casters': '建築、牆、階地、大道具；家具與人物不投影（人用腳影）'}},
 'shadow_rules': {
   'src': 'UIUX 草稿 NOTES.md:387-436；hy_shadow.py',
   'R1_door_mask': {'cells': '門前格＋外一格（layout door.cell_front、cell_front_out）', 'min_brightness': 0.85, 'impl': 'DataTexture G 通道＝該格陰影下限（預設 0.70，門前 0.85）'},
   'R2_shadow_floor': {'ground_min': 0.70, 'meaning': '地面受影處直射光扣掉後總亮度 ≥ 受光的 70%（線性光）', 'visual_only': True},
   'R3_max_reach': {'cells': 3.0, 'impl': '陰影圖深度差 d（光線方向）→ 地面距離 run=d×cos45°；fade=1-smoothstep(2.75,3.0,run)', 'note': '太陽固定 45°：單層牆影 2.61 格、本來就 <3；只有客棧二層 5.22 會被截'},
   'R4_east_door': {'edge': '東門門框兩側＋門楣 1 低解析 px 亮邊 #aea48f', 'night_slit': '夜裡門縫 1 低解析 px 自發光 #ffb060，強度 0.5', 'applies_to': ['hy_shrine', 'hy_relief', 'hy_apoth', 'hy_leather', 'hy_house_h3', 'hy_house_h6']}},
 'vision_overlay': {'draw': '後製之後、滿解析（輸出 px），一張 44×36 格色 DataTexture、1 draw call', 'line_px': 3,
   'tiers': {'朱': 'A≥0.30', '琥珀': '0<A<0.30', '斜線': 'A=0'}, 'src': 'crime-formula.md:133；NOTES.md:149-152',
   'outline_old': {'朱': '#8a1f12', '琥珀': '#5e3a06', '斜線': '#222222', 'result': '3D 灰窯地面上最高只有 2.26:1（朱）→ 不過 3:1'},
   'outline_new_two_tone': {'rule': '外 1 低解析 px 深色＋內 1 低解析 px 亮色；對比取兩者較大者',
     '朱': [OVERLAY_UI_PAL['vision_red']['dark'], OVERLAY_UI_PAL['vision_red']['light']], '琥珀': [OVERLAY_UI_PAL['vision_amber']['dark'], OVERLAY_UI_PAL['vision_amber']['light']],
     '斜線': [OVERLAY_UI_PAL['vision_hatch']['dark'], OVERLAY_UI_PAL['vision_hatch']['light']],
     'worst_ratio': {'朱': 3.48, '琥珀': 3.66, '斜線': 4.49}, 'ref': 'contrast-results.json；tools/contrast_calc.py'},
   'stairs': '階梯格貼高度（照 heightmap）',
   'line_style': {'src': 'UIUX U8（2026-12-02）：只靠顏色分不出朱／琥珀（亮色互比 1.15:1；在夜燈 #ffb060、爐核 #f2c46a 上只剩 1.22／1.26）→ 加形狀',
     '朱': '實線（雙色框連續）', '琥珀': '虛線：沿格邊量，實 5 px／空 4 px（輸出 px；格邊螢幕長 35.7 px＝每邊 4 段）；段心對準格角，角上成 L 形；雙色兩圈同相位',
     'amber_dash_px': [5, 4], 'amber_dash_per_cell_edge': 4, 'amber_dash_shader': '沿邊參數 t∈[0,1)：fract(4t+0.28) < 0.56 才畫（=段心在格角）', '斜線': '維持斜線填充＋雙色外框'},
   'palette_ref': 'palette.overlay_ui（A7：另一套 overlay／UI 色盤）', 'status': '色值待 AD 定；夜景實圖未驗'},
 'interaction': {
   'src': 'UIUX U7、U10、U11（2026-12-02）；NOTES.md:449',
   'click_priority': ['人物', '貨品', '架子／櫃檯', '腳下格'],
   'person_hit': {'rule': '點擊範圍＝立牌不透明像素（alpha ≥0.5）∪ 軀幹最小框；透明區讓給貨品；玩家自己的立牌不接點擊',
     'torso_box_px': [24, 40], 'torso_box_center_above_foot_px': 44, 'torso_note': '起點：輸出 px，框心在腳底上方 44 px（軀幹約原圖 8×13 px）；未驗實際立牌'},
   'hover': {'person': '玉色 2 px 描邊（沿不透明輪廓）＋頭上名牌', 'goods': '金色 2 px 框（沿點擊框）', 'one_at_a_time': '同一像素只亮目前選到的那一個',
     'colors_ref': 'palette.overlay_ui.hover_person／hover_goods（色值待 AD 定）'},
   'goods_hit': {'min_px': 32, 'center_dist_min_px': 32, 'box_rule': '寬＝max(32, 圖寬)、高＝max(32, 圖高)，底邊貼層板／櫃面往上長（2026-12-02；置中會讓 M 架上下層互疊）', 'size_status': '已定（mumi D 案，2026-12-02 17:59）：架上小圖原圖約 12–14 px（仍受直立高度 M ≤9、W ≤11），hover 或點擊跳 48×24 大圖；大圖走 UI 層，不進 RT.low，渲染成本約 0', 'ref': 'interior.goods[].click_poly_px'},
   'roof_lift_front_rows': {'rule': '掀頂時，前兩排（j=2、3）高於 0.6 的物件（W 架 1.52、櫃檯 0.80）若擋到人物或貨品，淡到 0.32；貨品本身不淡、仍可點', 'alpha': 0.32,
     'click_through_below_alpha': 0.5, 'ref': 'interior.roof_lift.front_row_fade'},
   'blocked_cells_keep': '(32,22) 全擋測試格保留（M 架北牆伸到 j=1，不算前兩排）'},
 'dimensions': {'wall_thickness': 0.375, 'wall_h_1f': 2.61, 'wall_h_1f_px': 102, 'door_h': 2.07, 'door_h_px': 81, 'door_clear_w': 1.0, 'door_leaf_thick': 0.06,
   'door_states_deg': {'closed': 0, 'half': 50, 'open': 100}, 'door_half_note': '半開 50° 純畫面；判定固定規則縫 0.5 置中（數值 N5）。AD 偏好 60°，由 UIUX 定（A2 待定）',
   'hinge_default': '南門西框、東門北框；石記鐵鋪改東框（AD A3 同意），門片貼圖左右鏡像',
   'roof_lift': {'buildings': ['hy_smith'], 'roof_alpha': 0, 'cut_walls': ['S', 'E'], 'cut_h': 0.54, 'fade_s': 0.25, 'door_leaf_cut': 0.54, 'door_leaf_cap': '掀頂時門片頂面沿用牆帽材質 wallcap（佔位 #aea48f，AD A4）'},
   'fade_others': {'alpha': 0.32, 'max_at_once': 2, 'click_through_below_alpha': 0.5},
   'src': 'art-refs-e3-stage1.md:222-263；NOTES.md:387-436'},
 'material_slots': MATERIAL_SLOTS,
 'palette': {'note': 'AD：調色盤可能變（灰漿、陰影偏暖）→ 色值集中在這裡；shl_geom.py、contrast_calc.py 都讀這一節，改色只改一處再重跑',
   'ad_source': AD_PAL_PATH, 'ad_source_loaded': bool(AP), 'scene': SCENE_PAL, 'scene_accent': SCENE_ACCENT, 'overlay_ui': OVERLAY_UI_PAL,
   'ad_banned_cool_conflict': '注意：AD 色票 banned_cool 含 #2e2218（鐵鋪牆地木不准用），A1 卻指定煙罩佔位 #2e2218；煙罩是煙／鐵器、不算牆地木，先照 A1，請 AD 確認'},
 'masonry_texture': {'src': 'AD 2026-12-02', 'master_px': 32, 'course_h_px_allowed': [4, 8, 16], 'stone_widths_sum_per_course': 32,
   'grout': ap('mortar_grout', '#47423c'), 'grout_ref': AD_PAL_PATH + ' → mortar_grout（色值有變就以該檔為準）',
   'whitebox_impl': 'shl_geom.tex_pixels：wall_smith 用層高 8、每層石寬 [12,10,10]／[6,12,10,4] 交錯，縫 1 px'},
 'performance': {
   'fps': {'real_gpu_avg': 60, 'no_gpu': '能玩：平均 ≥30、最低 ≥20（e3-slice-spec.md:87）', 'frame_ms_soft': 22},
   'baseline_stage0': {'yaw45_soft_avg_fps': 14.0, 'min_fps': 3.8, 'calls': 239, 'tris': 8521, 'src': 'engineer-estimate.md:2084；stage0/measure.txt'},
   'draw_calls_max': 150, 'draw_calls_breakdown_est': {
     '地皮＋街＋廣場（合併）': 3, '階地＋石階（合併）': 2, '13 棟外殼（跨棟同材質合併：牆 4、屋頂 3、門窗框 3、匾額 1）': 11,
     '門扇（13 片，Instanced）': 1, '道具（窯 3、井、牌坊、稅卡、爐棚、橫木、委託板，同材質合併）': 8, '柵欄（Instanced）': 1,
     '燈柱＋燈籠（Instanced）': 2, '光池貼片（合併）': 1, '人物立牌（圖集合批）': 3, '腳影（Instanced）': 1, '樹／薄片立牌（Instanced）': 4,
     '石記鐵鋪室內': 5, '陰影 pass（靜態，不每幀重畫）': 0, '後製': 4, '視野格': 1, '保留給 UI／特效': 20},
   'draw_calls_est_total': 67, 'triangles_max': 30000, 'triangles_est': '12k–18k（白模 2.8k＋細節，估）',
   'measured_pr50': {'src': 'PR #50（e6aafe3）雲端 Blender 4.2.23 Cycles；工程師回報', 'town_tris': 2594, 'interior_tris': 586, 'textures': '30 張 32×32，約 120 KB',
     'interior_primitives': 54, 'interior_materials': 16, 'town_primitives': 257, 'town_primitives_merged_est': 30, 'note': '室內 54 primitive 超過 12 call 上限 → v1.1 改 atlas'},
   'expected_v11': {'src': 'three.js 直建合併後的目標（第 1 段不用 Blender，mumi 2026-12-02 17:44 決定）；三角形照 furniture-parts.json＋layout 算',  'interior_tris': 596, 'interior_primitives': 5, 'interior_calls_target': 8, 'town_calls_target_merged': 30, 'interior_textures': '4 張：floor_smith、wall_smith 32×32＋atlas_props 256×128＋atlas_emit 256×64（GPU 約 200 KB）',
     'town_tris': 2796, 'town_primitives_unmerged': 330, 'town_primitives_merged': 20, 'delta': '+202 三角：T2 欄杆／坡邊約 +130、街道改不重疊頂面、門片牆帽 +10；call：室內 54→目標 ≤8（atlas 估 5），全鎮 257→目標 ≈30（估 20）'},
   'textures_max': {'count': 150, 'mb': 20, 'src': 'e3-slice-spec.md:87'}, 'render_targets_mb_est': {'shadow_2048_depth': 16, 'lowres_rt_halffloat': 0.37, 'quarter_x2': 0.05},
   'part_tri_max': {'forge_v1': 160, 'anvil_v1': 96, 'shelf_v1_3tier': 120, 'shelf_v1_2tier': 100, 'counter_v1': 72, 'bucket_v1': 96, 'building_shell_each': 600, 'standee': 2, 'door_leaf': 12},
   'smith_interior': {'calls_max': 12, 'calls_target': 8, 'tris_max': 1500, 'whitebox_tris': 596},
   'measure': '同機、同鏡位、走動 20 秒；renderer.info 分類 call（e3-slice-spec.md:82,87）'},
}
os.makedirs(os.path.dirname(OUT), exist_ok=True)
json.dump(P, open(OUT, 'w'), ensure_ascii=False, indent=1)
print('wrote', OUT, P['camera']['px_per_unit_h'], P['camera']['px_per_unit_v'], P['camera']['half_width'], cam_dir, P['goods_billboard']['height_24px_units'])
