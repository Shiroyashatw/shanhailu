# -*- coding: utf-8 -*-
"""寫出 stage1/params/stage1-params.json（TA 參數交接；不是遊戲程式）。估＝TA 估值，src＝出處。"""
import json, math, os
OUT = os.path.join(os.path.dirname(__file__), '..', 'params', 'stage1-params.json')
yaw, pitch = 45, 30
HH = 5.745; LRW, LRH = 265, 173; DIV = 3
px_u = LRH * DIV / (2 * HH)                     # 45.17
cam_dir = (round(math.sin(math.radians(yaw)) * math.cos(math.radians(pitch)), 4), round(math.sin(math.radians(pitch)), 4), round(math.cos(math.radians(yaw)) * math.cos(math.radians(pitch)), 4))
P = {
 'schema': 'shl-stage1-params/1', 'version': '1.0', 'date': '2026-12-02（台北）',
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
   'thin_planes': '直立薄片（旗、板、架、晾衣、告示）只 rotation.y=yaw，不後仰；垂直方向會壓成 0.866，貼圖高度要 ×1/0.866 繪或接受',
   'anchor': '腳底中心＝格中心；螢幕位置吸整數低解析 px', 'alpha': 'alphaTest 0.5；不寫半透明', 'foot_shadow': '腳影一張貼片（橢圓 0.7×0.35 單位，乘 0.6），不進陰影圖',
   'occluded_silhouette': '只主角：被擋時畫剪影（沿用 ghostOf），其他人不畫'},
 'goods_billboard': {'orientation': '直立平面，rotation.y=yaw，不後仰', 'px_per_unit_v': round(px_u * math.cos(math.radians(pitch)), 2),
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
     '朱': ['#4a0e08', '#ffc8b8'], '琥珀': ['#3a2200', '#ffe08a'], '斜線': ['#111111', '#f4efe4'],
     'worst_ratio': {'朱': 3.48, '琥珀': 3.66, '斜線': 4.49}, 'ref': 'contrast-results.json；tools/contrast_calc.py'},
   'stairs': '階梯格貼高度（照 heightmap）'},
 'dimensions': {'wall_thickness': 0.375, 'wall_h_1f': 2.61, 'wall_h_1f_px': 102, 'door_h': 2.07, 'door_h_px': 81, 'door_clear_w': 1.0, 'door_leaf_thick': 0.06,
   'door_states_deg': {'closed': 0, 'half': 50, 'open': 100}, 'hinge_default': '南門西框、東門北框；石記鐵鋪改東框（見 questions）',
   'roof_lift': {'buildings': ['hy_smith'], 'roof_alpha': 0, 'cut_walls': ['S', 'E'], 'cut_h': 0.54, 'fade_s': 0.25, 'door_leaf_cut': 0.54},
   'fade_others': {'alpha': 0.32, 'max_at_once': 2, 'click_through_below_alpha': 0.5},
   'src': 'art-refs-e3-stage1.md:222-263；NOTES.md:387-436'},
 'performance': {
   'fps': {'real_gpu_avg': 60, 'no_gpu': '能玩：平均 ≥30、最低 ≥20（e3-slice-spec.md:87）', 'frame_ms_soft': 22},
   'baseline_stage0': {'yaw45_soft_avg_fps': 14.0, 'min_fps': 3.8, 'calls': 239, 'tris': 8521, 'src': 'engineer-estimate.md:2084；stage0/measure.txt'},
   'draw_calls_max': 150, 'draw_calls_breakdown_est': {
     '地皮＋街＋廣場（合併）': 3, '階地＋石階（合併）': 2, '13 棟外殼（跨棟同材質合併：牆 4、屋頂 3、門窗框 3、匾額 1）': 11,
     '門扇（13 片，Instanced）': 1, '道具（窯 3、井、牌坊、稅卡、爐棚、橫木、委託板，同材質合併）': 8, '柵欄（Instanced）': 1,
     '燈柱＋燈籠（Instanced）': 2, '光池貼片（合併）': 1, '人物立牌（圖集合批）': 3, '腳影（Instanced）': 1, '樹／薄片立牌（Instanced）': 4,
     '石記鐵鋪室內': 12, '陰影 pass（靜態，不每幀重畫）': 0, '後製': 4, '視野格': 1, '保留給 UI／特效': 20},
   'draw_calls_est_total': 74, 'triangles_max': 30000, 'triangles_est': '12k–18k（白模 2.6k＋細節，估）',
   'textures_max': {'count': 150, 'mb': 20, 'src': 'e3-slice-spec.md:87'}, 'render_targets_mb_est': {'shadow_2048_depth': 16, 'lowres_rt_halffloat': 0.37, 'quarter_x2': 0.05},
   'part_tri_max': {'forge_v1': 160, 'anvil_v1': 96, 'shelf_v1_3tier': 120, 'shelf_v1_2tier': 100, 'counter_v1': 72, 'bucket_v1': 96, 'building_shell_each': 600, 'standee': 2, 'door_leaf': 12},
   'smith_interior': {'calls_max': 12, 'tris_max': 1500, 'whitebox_tris': 586},
   'measure': '同機、同鏡位、走動 20 秒；renderer.info 分類 call（e3-slice-spec.md:82,87）'},
}
os.makedirs(os.path.dirname(OUT), exist_ok=True)
json.dump(P, open(OUT, 'w'), ensure_ascii=False, indent=1)
print('wrote', OUT, P['camera']['px_per_unit_h'], P['camera']['px_per_unit_v'], P['camera']['half_width'], cam_dir, P['goods_billboard']['height_24px_units'])
