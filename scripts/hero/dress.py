"""Tailor a skinned expedition outfit on the CC0 base. Run with Blender 4.3."""
import bpy, bmesh, os, math
from math import sin, cos, pi, atan2, exp
from mathutils import Vector
from pathlib import Path
bpy.ops.wm.read_factory_settings(use_empty=True)
def load(name):
    bpy.ops.import_scene.gltf(filepath=os.path.abspath(name+'.gltf'), bone_heuristic='BLENDER')
    return bpy.context.selected_objects[:]
load('Superhero_Male_FullBody')
arm=bpy.data.objects['Armature']
body=bpy.data.objects['SuperHero_Male']
for h in ('Hair_SimpleParted','Hair_Beard'):
    parts=load(h)
    for o in parts:
        if o.type=='MESH':
            o.parent=arm
            o.modifiers[0].object=arm
            o.data.materials[0]=bpy.data.materials['MI_Hair_1']
    for o in parts:
        if o.type=='ARMATURE':bpy.data.objects.remove(o,do_unlink=True)
for img in bpy.data.images:
    if img.size[0]>512:
        size=1024 if 'Superhero' in img.name and 'Dark' in img.name else 512
        img.scale(size,size)
        img.pack()
def dye(code):
    return [int(code[s:s+2],16)**2.2/255**2.2 for s in (0,2,4)]+[1]
palette={}
def material(name,color,metal=0):
    palette[name]=dye(color)
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    nd=m.node_tree.nodes; link=m.node_tree.links.new
    shader=nd.get("Principled BSDF")
    shader.inputs['Metallic'].default_value=metal
    hide = name.startswith('Cuir')
    def texture(key):
        tex=nd.new('ShaderNodeTexImage')
        tex.image=bpy.data.images.load(os.path.abspath(key+'.png'),check_existing=True)
        if key not in ('thread','leather'):tex.image.colorspace_settings.name='Non-Color'
        return tex.outputs[0]
    mult=nd.new('ShaderNodeMixRGB'); mult.blend_type='MULTIPLY'; mult.inputs[0].default_value=1
    link(texture('leather' if hide else 'thread'),mult.inputs[1]);mult.inputs[2].default_value=dye(color)
    link(mult.outputs[0],shader.inputs['Base Color'])
    normal=nd.new('ShaderNodeNormalMap')
    link(texture('grain' if hide else 'normal'),normal.inputs['Color']); normal.inputs['Strength'].default_value=.55 if metal==0 else .19
    link(normal.outputs[0],shader.inputs['Normal'])
    if metal<.5: link(texture('patina' if hide else 'rough'),shader.inputs['Roughness'])
    else: shader.inputs['Roughness'].default_value=.34
    return m
shirt=material('Lin écru','ffe8ad')
pants=material('Serge ardoise','344650')
leather=material('Cuir fauve','a15a32')
brown=material('Cuir tanné','572c21')
black=material('Cuir ciré','251e21')
gold=material('Laiton','ffca67',.68)
scarf=material('Étoffe vermillon','ff4022')
jade=material('Turquoise','16fff8',.36)
jade.node_tree.nodes.get('Principled BSDF').inputs['Emission Color'].default_value=(.01,.8,.68,1)
jade.node_tree.nodes.get('Principled BSDF').inputs['Emission Strength'].default_value=2.8
# Fit garments by offsetting anatomical normals and adding diagonal fold bands.
mesh=body.data
mesh.materials.append(shirt)
mesh.materials.append(pants)
bm=bmesh.new();bm.from_mesh(mesh)
bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.z < .195],context='VERTS')
bm.to_mesh(mesh);bm.free()
for p in mesh.polygons:
    x,y,z=p.center
    if z<1.064:p.material_index=2
    elif z<1.535 and abs(x)<.4:p.material_index=1
normals=[v.normal.copy() for v in mesh.vertices]
for v,normal in zip(mesh.vertices,normals):
    x,y,z=v.co; a=abs(x)
    if z<1.07:
        w=atan2(y-.04,a-.11)
        crease=.005*sin(z*96+w*2)+.004*sin(z*156+sin(w)*4)
        buf=.019 + .006*sin(z*24)+crease
        v.co+=Vector([normal.x,normal.y,normal.z*.5])*buf
    elif a<.402 and z<1.545:
        w=atan2(y-.05,z-1.45)
        crease=.006*sin(a*95+sin(w)*4) if a>.2 else .006*sin(z*76+x*26+sin(x*42))
        v.co+=normal*(.017+crease+.009*exp(-((z-1.137)/.062)**2))
# Profile lofts with their own longitudinal UVs. Skin all seams explicitly.
verts=[]; faces=[]; mats=[]; uvs=[]; weights=[]
def sp(x,n): return math.copysign(abs(x)**n,x)
def loft(bone,mat,rows,axis='z',power=1,n=20,twist=None):
    base=len(verts)
    for j,(d,cx,cy,rx,ry) in enumerate(rows):
        for i in range(n):
            angle=2*pi*i/n
            x,y=cx+rx*sp(cos(angle),power),cy+ry*sp(sin(angle),power)
            p=Vector((x,y,d) if axis=='z' else ((d,x,y) if axis=='x' else (y,d,x)))
            if twist:p=twist(p,angle,j)
            verts.append(p)
            weights.append(bone(p) if callable(bone) else {bone:1})
            if j:
                a=base+(j-1)*n+i
                b=base+(j-1)*n+(i+1)%n
                faces.append((a,b,b+n,a+n));mats.append(mat)
                t=j*.21; s=i/n
                uvs.append([(s,t-.21),(s+1/n,t-.21),(s+1/n,t),(s,t)])
    for flip in (0,1):
        ids=[base+flip*(len(rows)-1)*n+i for i in range(n)]
        if not flip:ids.reverse()
        faces.append(ids);mats.append(mat)
        uvs.append([(cos(2*pi*i/n)*.5+.5,sin(2*pi*i/n)*.5+.5) for i in range(n)])

def band(b,m,x,y,z,rx,ry,h,p=.7,axis='z',**other):
    loft(b,m,[(z+h*f,x,y,rx*r,ry*r)for f,r in [(-.5,.9),(-.39,1),(.4,1),(.5,.91)]],axis,p,**other)
def disc(b,m,x,y,z,r,depth,n=20):
    band(b,m,z,x,y,r,r,depth,1,axis='y',n=n)
P='pelvis';S='spine_03';H='Head'
# Handblocked felt travel hat, rolled brim, contrast ribbon and pin.
def brim(p,a,j):
    p.z += abs(cos(a))**4*.027 + .011*sin(a)+.002*cos(3*a)
    return p
loft(H,leather,[(1.743,0,.013,.067,.079),(1.736,0,.013,.151,.185),(1.737,0,.013,.174,.198),(1.745,0,.013,.173,.198),(1.749,0,.013,.146,.178),(1.755,0,.013,.084,.093)],n=44,twist=brim)
loft(H,leather,[(1.742,0,.013,.102,.127),(1.792,0,.013,.105,.113),(1.841,0,.014,.1,.105),(1.86,0,.015,.089,.092),(1.87,0,.015,.078,.084),(1.862,0,.015,.055,.064),(1.849,0,.014,.036,.056)],power=.86,n=36,twist=lambda p,a,i:p+Vector((0,.007*cos(a*3),.009*sin(a)*i*.25)))
band(H,brown,0,.013,1.77,.11,.125,.043,.93,n=32)
band(H,gold,0,.013,1.786,.111,.123,.005,.93,n=32)
disc(H,gold,0,.143,1.768,.017,.007,8)
# Soft pleated neck wrap.
for i in range(5):
    band(S,scarf,0,.036,1.515+i*.017,.128-i*.005,.144-i*.008,.051,.87,n=28,twist=lambda p,a,j:p+Vector((0,0,.014*sin(2*a+i*.9)+.023*sin(a))))
# Waistband and brass buckle
band(P,brown,0,.018,1.059,.192,.15,.082,.86,n=32)
for z in [1.035,1.088]:band(P,leather,0,.018,z,.195,.152,.008,.87,n=32)
band(P,gold,0,-.139,1.058,.047,.012,.061,.16)
band(P,brown,0,-.151,1.058,.034,.007,.042,.16)
for s in [-1,1]:
    side='l' if s==1 else 'r'
    upper='upperarm_'+side;lower='lowerarm_'+side;calf='calf_'+side;foot='foot_'+side;thigh='thigh_'+side
    # Short rolled cuffs and arm wraps
    for i in range(3):
        band(upper,shirt,.062,1.451,s*(.347+i*.029),.093-i*.002,.092-i*.002,.048,.94,axis='x',twist=lambda p,a,j:p+Vector((.004*cos(a*3),.002*sin(a*5),.003*cos(a*4))))
    for i in range(4):
        band(lower,brown if i==0 else leather,.064,1.451,s*(.623+i*.023),.054-i*.002,.055-i*.003,.042,.86,axis='x')
    band(lower,gold,.064,1.451,s*.658,.055,.053,.013,.86,axis='x')
    # Contoured hiking boots, soles, gusseted calves and twin buckles
    x=s*.127
    band(foot,black,x,.005,.011,.073,.165,.031,.61)
    for k in range(7):
        band(foot,black,x,.005+.042*(k-3),-.006,.063-.003*abs(k-3),.015,.014,.61,n=8)
    band(foot,brown,x,.005,.027,.074,.166,.012,.62)
    loft(foot,brown,[(.012,x,.003,.073,.163),(.043,x,.004,.072,.16),(.066,x,.005,.068,.142),(.078,x,.009,.063,.12),(.101,x,.053,.06,.085),(.141,x,.081,.063,.072)],power=.68)
    loft(calf,brown,[(.091,x,.076,.064,.073),(.157,x,.082,.067,.072),(.23,x,.092,.074,.081),(.298,x,.087,.089,.095),(.34,x,.082,.093,.099)],power=.9)
    for z,r in [(.14,.071),(.273,.089),(.32,.096)]:
        band(calf,leather,x,.083,z,r,r+.009,.032,.91)
        band(calf,gold,x+.055*s,.138+.18*z,z,.015,.012,.023,.34,n=10)
    band(calf,brown,x,.083,.34,.101,.112,.026,.87)
    # Hip pouches and webbing
    band(P,brown,.157*s,.088,1.009,.055,.065,.132,.29)
    band(P,leather,.157*s,.105,1.032,.053,.062,.07,.27)
    disc(P,gold,.157*s,.169,1.018,.011,.007,10)
    if s>0:band(thigh,brown,.107*s,.02,.779,.113,.126,.041,.88)
    if s>0:band(thigh,leather,.204*s,.034,.773,.041,.067,.137,.35)
    if s>0:band(thigh,brown,.204*s,.034,.811,.044,.069,.056,.35)
    # Shoulder harness
    loft(S,brown,[(1.202,s*.084,-.085,.024,.021),(1.334,s*.13,-.11,.031,.023),(1.439,s*.137,-.09,.031,.021),(1.508,s*.151,-.053,.03,.021),(1.551,s*.149,.035,.032,.073),(1.566,s*.149,.057,.032,.074)],power=.38)
    band(S,gold,s*.133,-.128,1.36,.031,.012,.042,.21)
    band(S,brown,s*.133,-.139,1.36,.02,.009,.022,.28)
# Expedition pack, scalloped tab, binding and brass compass inlay
loft(S,brown,[(1.151,0,.205,.117,.05),(1.163,0,.209,.151,.076),(1.215,0,.214,.153,.082),(1.409,0,.225,.151,.088),(1.47,0,.22,.141,.071),(1.482,0,.207,.126,.055)],power=.38,n=28)
band(S,leather,0,.283,1.283,.135,.034,.203,.27)
loft(S,leather,[(1.289,0,.301,.073,.023),(1.324,0,.302,.138,.027),(1.354,0,.3,.151,.029),(1.448,0,.247,.155,.077),(1.484,0,.218,.14,.08),(1.492,0,.208,.119,.052)],power=.29,n=28)
for s in [-1,1]:
    band(S,brown,s*.095,.32,1.311,.018,.017,.24,.31)
    band(S,gold,s*.095,.34,1.285,.022,.008,.043,.23)
    band(S,brown,s*.095,.348,1.284,.013,.006,.02,.22)
    for z in [1.414,1.214]:
        disc(S,gold,s*.095,.34,z,.009,.007,10)
    band(S,leather,.095*s,.341,1.24,.02,.006,.02,.24,n=10)
    band(S,leather,.095*s,.341,1.389,.02,.006,.017,.24,n=10)
for i,(mat,r) in enumerate([(brown,.068),(gold,.057),(black,.049),(gold,.036),(jade,.022)]):
    disc(S,mat,0,.329+i*.008,1.346,r*1.08,.014,4 if i>=3 else 24)
for i in range(8):
    a=2*pi*i/8
    disc(S,gold,.04*cos(a),.354,1.346+.04*sin(a),.004,.008,7)
# Rolled canvas and bindings, high on the shoulders
band(S,shirt,.258,1.48,0,.054,.054,.399,.94,'x')
for s in [-1,1]:
    band(S,brown,.258,1.48,.113*s,.059,.059,.033,.95,'x')
    band(S,gold,.258,1.48,.13*s,.06,.06,.007,.95,'x')
    band(S,leather,.258,1.48,.20*s,.038,.038,.007,.96,'x')
    band(S,shirt,.258,1.48,.204*s,.022,.022,.005,.96,'x')
# A short cloth chain with linear weights. The solver in src/hero.ts keeps
# the tail trailing on the left shoulder during running, with a delayed wave.
bpy.ops.object.select_all(action='DESELECT')
bpy.context.view_layer.objects.active=arm
arm.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
edit=arm.data.edit_bones
for k in range(4):
    b=edit.new(f'tail{k}')
    b.head=(-.091,.122+k*.16,1.571)
    b.tail=(-.091,.122+(k+1)*.16,1.571)
    b.parent=edit[f'tail{k-1}'] if k else edit[S]
bpy.ops.object.mode_set(mode='OBJECT')
def silk(p):
    t=max(0,min(2.999,(p.y-.122)/.16-.5))
    i=int(t)
    return {f'tail{i}':1-(t-i),f'tail{i+1}':t-i}
def fold(p,a,j):
    t=j/32
    p.z+=.013*sin(t*16+a*1.25)+.028*sin(a)*sin(2+t*9)
    p.y-=.051*(1-abs(sin(a))) * t**4
    return p
loft(silk,scarf,[(.122+i*.02,1.576+.014*sin(i*.36),-.092-.009*i,.009,.047+i*.00042)for i in range(33)],axis='y',power=.66,n=12,twist=fold)
details=bpy.data.meshes.new("Trousseau")
details.from_pydata(verts,[],faces)
gear=bpy.data.objects.new('Accessoires',details);bpy.context.collection.objects.link(gear)
unique=list(dict.fromkeys(mats))
for m in unique:details.materials.append(m)
layer=details.uv_layers.new()
for p,m,uv in zip(details.polygons,mats,uvs):
    p.material_index=unique.index(m)
    p.use_smooth=len(p.vertices)==4
    for index,value in zip(p.loop_indices,uv):layer.data[index].uv=value
gear.parent=arm;gear.modifiers.new('Rig','ARMATURE').object=arm
for bone in arm.data.bones:
    g=gear.vertex_groups.new(name=bone.name)
    for i,w in enumerate(weights):
        if bone.name in w and w[bone.name] > 0:g.add([i],w[bone.name],'REPLACE')
# Merge garments and footwear to keep material calls bounded.
bpy.ops.object.select_all(action='DESELECT')
for o in bpy.data.objects:
    if o.type=='MESH':o.select_set(True)
bpy.context.view_layer.objects.active=body
bpy.ops.object.join()
body.name='Iskar'
bpy.ops.export_scene.gltf(filepath=os.path.abspath('costume.glb'), export_format='GLB', export_image_format='JPEG',export_jpeg_quality=87,export_animations=False)

import json
Path('palette.json').write_text(json.dumps(palette))
