# 用法：blender -b --factory-startup --python-exit-code 1 --python probe_scene.py -- <ENGINE> <輸出.png>
# ENGINE: WORKBENCH | CYCLES | EEVEE
# 場景：Suzanne + 地板 + 一盞 Sun 燈 + 相機，512x512。
import sys, time, bpy

argv = sys.argv[sys.argv.index("--") + 1:]
engine, out = argv[0].upper(), argv[1]
t0 = time.time()

bpy.ops.wm.read_factory_settings(use_empty=True)
scn = bpy.context.scene

bpy.ops.mesh.primitive_plane_add(size=10, location=(0, 0, 0))
bpy.ops.mesh.primitive_monkey_add(location=(0, 0, 1))
bpy.ops.object.shade_smooth()
bpy.context.active_object.rotation_euler = (0, 0, 0.5)

bpy.ops.object.light_add(type='SUN', location=(4, -4, 8))
bpy.context.active_object.data.energy = 3.0
bpy.context.active_object.rotation_euler = (0.6, 0.2, 0.8)

bpy.ops.object.camera_add(location=(0, -6, 3.2), rotation=(1.2, 0, 0))
scn.camera = bpy.context.active_object

world = bpy.data.worlds.new("W")
world.color = (0.05, 0.05, 0.06)
scn.world = world

r = scn.render
r.resolution_x = r.resolution_y = 512
r.resolution_percentage = 100
r.image_settings.file_format = 'PNG'
r.filepath = out

if engine == "WORKBENCH":
    r.engine = 'BLENDER_WORKBENCH'
elif engine == "CYCLES":
    r.engine = 'CYCLES'
    scn.cycles.device = 'CPU'
    scn.cycles.samples = 32
elif engine == "EEVEE":
    ids = [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items]
    print("available engines:", ids)
    r.engine = 'BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in ids else 'BLENDER_EEVEE'
else:
    raise SystemExit("unknown engine " + engine)

print(f"PROBE engine={r.engine} setup={time.time()-t0:.2f}s")
t1 = time.time()
bpy.ops.render.render(write_still=True)
print(f"PROBE engine={r.engine} render_seconds={time.time()-t1:.2f} total_seconds={time.time()-t0:.2f} out={out}")
