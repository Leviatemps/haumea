from pathlib import Path
exec(Path(__file__).with_name('review.py').read_text().split('coord=dict')[0])
sc.cycles.samples=24
sc.render.resolution_x=1600
sc.render.resolution_y=950
for i,k in enumerate(['serpent','golem','dragon','leviathan']):
    bpy.ops.import_scene.gltf(filepath=str(src/(k+'.glb')))
    for obj in bpy.context.selected_objects:
        if not obj.parent:
            obj.location=((-5 if i%2==0 else 5),0,3.55 if i<2 else -2.6)
bpy.ops.object.camera_add(location=(0,-32,1))
cam=bpy.context.object
cam.data.type="ORTHO"
cam.data.ortho_scale=23
cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler()
sc.camera=cam
sc.render.filepath='/tmp/guardians.png'
bpy.ops.render.render(write_still=True)
