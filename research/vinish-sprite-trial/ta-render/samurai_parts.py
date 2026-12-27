"""samurai_parts.py - split chibi-samurai.glb into render classes inside Blender (4.2).
Use:  import samurai_parts as sp; S = sp.setup(glb_path, helmet=False)
Classes (each a separate mesh object, all keep the Armature modifier + vertex weights, so they follow the Walk clip):
  BODY   everything except face parts, hair (and helmet when helmet=False)
  FACE   Eye_White Eye_Dark Shine Eye_Brown Mouth Blush + the 6 small eyebrow islands of Hair_Black   -> HIDE for blank face
  HAIR_F front half of the hair dome (rest-pose y < HAIR_SPLIT_Y; Blender -Y is the character's front)
  HAIR_B back half of the hair dome
  PROP   the katana: Steel blade + Gold/Black islands mostly Hand_R-weighted (guard, grip wrap); dropped unless props=True (a blacksmith should not carry a sword)
  HELMET kabuto: Lacquer_Red / Gold / Black islands whose vertices are mostly Head-weighted (hidden when helmet=False, else part of BODY)
Coordinates: Blender, Z up, character front = -Y (glTF +Z), origin under the feet.
"""
import bpy, bmesh, math
from collections import Counter

FACE_MATS = ['Eye_White','Eye_Dark','Shine','Eye_Brown','Mouth','Blush']
HELMET_MATS = ['Lacquer_Red','Gold','Black']
HAIR_MAT = 'Hair_Black'
HAIR_SPLIT_Y = -0.01      # head centre y (skin head bbox y -0.233..0.207); tune with TA
LASH_MAX_TRIS = 1000      # Hair_Black islands smaller than this are the eyebrows, not hair
FACE_ANCHOR_BIND = (0.0, -0.233, 0.785)   # head-front point between eyes and mouth, bind pose, Blender coords

def _islands(bm, mat_index):
    seen=set(); out=[]
    for f in bm.faces:
        if f.material_index!=mat_index or f.index in seen: continue
        st=[f]; seen.add(f.index); comp=[]
        while st:
            c=st.pop(); comp.append(c)
            for e in c.edges:
                for n in e.link_faces:
                    if n.material_index==mat_index and n.index not in seen:
                        seen.add(n.index); st.append(n)
        out.append(comp)
    return out

def classify(body):
    """returns {face_index: class_name} (classes: FACE, HAIR_F, HAIR_B, HELMET, BODY)"""
    me=body.data; vg={g.index:g.name for g in body.vertex_groups}
    dom={}
    for v in me.vertices:
        if v.groups: dom[v.index]=vg[max(v.groups,key=lambda x:x.weight).group]
    bm=bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table()
    cls={f.index:'BODY' for f in bm.faces}
    names=[m.name for m in me.materials]
    for f in bm.faces:
        if names[f.material_index] in FACE_MATS: cls[f.index]='FACE'
    hi=names.index(HAIR_MAT)
    for comp in _islands(bm,hi):
        for f in comp:
            if len(comp)<LASH_MAX_TRIS: cls[f.index]='FACE'
            else:
                cy=sum(v.co.y for v in f.verts)/len(f.verts)
                cls[f.index]='HAIR_F' if cy<HAIR_SPLIT_Y else 'HAIR_B'
    for m in HELMET_MATS:
        for comp in _islands(bm,names.index(m)):
            vs={v for f in comp for v in f.verts}
            share=sum(1 for v in vs if dom.get(v.index)=='Head')/len(vs)
            if share>0.5:
                for f in comp: cls[f.index]='HELMET'
    for m in ['Steel','Gold','Black']:
        for comp in _islands(bm,names.index(m)):
            vs={v for f in comp for v in f.verts}
            if sum(1 for v in vs if dom.get(v.index)=='Hand_R')/len(vs)>0.5:
                for f in comp: cls[f.index]='PROP'
    bm.free(); return cls

def _extract(body,cls,keep,name):
    ob=body.copy(); ob.data=body.data.copy(); ob.name=name
    bpy.context.scene.collection.objects.link(ob)
    bm=bmesh.new(); bm.from_mesh(ob.data); bm.faces.ensure_lookup_table()
    kill=[f for f in bm.faces if cls[f.index] not in keep]
    bmesh.ops.delete(bm,geom=kill,context='FACES')
    bm.to_mesh(ob.data); bm.free()
    return ob

def setup(glb, helmet=False, props=False, split_y=None):
    global HAIR_SPLIT_Y
    if split_y is not None: HAIR_SPLIT_Y=split_y
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=glb)
    for o in list(bpy.data.objects):          # importer adds an 'Icosphere' bone-shape object: remove
        if o.name.startswith('Icosphere'): bpy.data.objects.remove(o,do_unlink=True)
    body=bpy.data.objects['Samurai_Body']; arm=bpy.data.objects['Armature']
    cls=classify(body)
    keep_body={'BODY'}|({'HELMET'} if helmet else set())|({'PROP'} if props else set())
    S={'arm':arm}
    S['BODY']=_extract(body,cls,keep_body,'BODY')
    S['FACE']=_extract(body,cls,{'FACE'},'FACE')
    S['HAIR_F']=_extract(body,cls,{'HAIR_F'},'HAIR_F')
    S['HAIR_B']=_extract(body,cls,{'HAIR_B'},'HAIR_B')
    bpy.data.objects.remove(body,do_unlink=True)
    S['counts']=Counter(cls.values())
    # ROOT empty at the feet: rotate ROOT about Z to face S/E/N/W (parts are NOT parented to the armature in the glb)
    root=bpy.data.objects.new('ROOT',None); bpy.context.scene.collection.objects.link(root); S['root']=root
    for k in ('BODY','FACE','HAIR_F','HAIR_B'): S[k].parent=root
    arm.parent=root
    # face anchor empty bound to the Head bone (bind-pose offset), evaluate per frame with .matrix_world
    e=bpy.data.objects.new('FACE_ANCHOR',None); bpy.context.scene.collection.objects.link(e)
    e.parent=arm; e.parent_type='BONE'; e.parent_bone='Head'
    hb=arm.data.bones['Head']
    # bone-local = inverse(bone rest matrix in armature space) @ point ; parent_bone uses bone TAIL as origin offset, so correct for it
    from mathutils import Vector, Matrix
    p=Vector(FACE_ANCHOR_BIND)
    local=hb.matrix_local.inverted() @ p
    tail_off=Matrix.Translation((0,hb.length,0))
    e.matrix_parent_inverse=Matrix.Identity(4)
    e.location=local-Vector((0,hb.length,0))
    S['anchor']=e
    return S
