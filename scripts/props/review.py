"""Contact sheet of GLBs with Blender. Run blender -b --factory-startup --python review.py"""
import bpy,math,mathutils
from pathlib import Path
src=Path(__file__).resolve().parents[2]/"public/assets/models"
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine="CYCLES"
sc.cycles.samples=6
sc.cycles.use_denoising=False
sc.cycles.max_bounces=2
sc.world=bpy.data.worlds.new("Sky")
sc.world.use_nodes=True
sc.world.node_tree.nodes.get('Background').inputs[0].default_value=(.24,.33,.36,1)
sc.world.node_tree.nodes.get('Background').inputs[1].default_value=1.2
sc.render.resolution_x=1400
sc.render.resolution_y=1180
sc.render.resolution_percentage=100
sc.view_settings.view_transform="AgX"
sc.view_settings.look="AgX - Medium High Contrast"
def light(origin,color,power):
    bpy.ops.object.light_add(type="AREA",location=origin)
    l=bpy.context.object
    l.data.color=color
    l.data.energy=power
    l.data.shape="DISK"
    l.data.size=6
    l.rotation_euler=(-mathutils.Vector(origin)).to_track_quat('-Z','Y').to_euler()
light((-4,-7,7),(1,.87,.7),1150)
light((6,2,7),(.45,.94,1),2060)
coord=dict(rock=(-6,1.9),pillar=(-3.25,1.86),gate=(2.84,1.8),branch=(3.91,-2.14),root=(-3.81,-2.61),log=(-3.81,-1.13))
for i,k in enumerate(['coin','gem','double','magnet','shield','boost','star']):
    coord[k]=((i-3)*2.12,5.48)
for k in ['obstacles','pickups','guardian']:
    f=src/(k+'.glb')
    if not f.exists():continue
    bpy.ops.import_scene.gltf(filepath=str(f))
    for obj in bpy.context.selected_objects:
        if obj.parent is not None:continue
        x,z=coord.get(obj.name,(0,-4.41))
        obj.location=(x,0,z)
        if k=='pickups':obj.scale=(2.42,)*3 if obj.name=='coin' else (1.92,)*3
        if k=='guardian':obj.scale=(1.68,)*3
        if obj.name=='pillar':obj.rotation_euler.z=.22
        if obj.name=='rock':obj.rotation_euler.z=-.66
bpy.ops.object.camera_add(location=(0,-24,5.5))
cam=bpy.context.object
cam.data.type="ORTHO"
cam.data.ortho_scale=15.28
cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler()
sc.camera=cam
sc.render.filepath=str(Path.cwd()/"review.png")
bpy.ops.render.render(write_still=True)
