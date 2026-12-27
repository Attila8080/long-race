# Makes the ladder and everything round it as 3D pictures: rails, rungs, lamps, presents, hearts, clouds, the clock and the snow on the signs.
# Needs Python 3.13 and `pip install bpy pillow` (Blender).
#   python src/moon/kit.py            all of them, into art/C8_moon_<name>.webp (about three minutes)
#   python src/moon/kit.py heart 8    one of them, to look at, with so many samples. Goes to /tmp/kit
import sys, os, math, random, subprocess
HERE=os.path.dirname(os.path.abspath(__file__)); ART=os.path.join(HERE,'..','..','art')
# name: width and height of the picture in pixels, and how much of the scene it takes in across
SIZE={'rail':(56,336,1.0),'rung':(300,54,5.2),'step':(440,190,7.4),'steplit':(440,190,7.4),'present0':(190,200,2.7),'present1':(190,200,2.7),'present2':(190,200,2.7),'heart':(120,112,2.35),'gold':(120,112,2.35),
      'cloud0':(720,290,9.6),'cloud1':(720,290,9.6),'clock':(260,260,2.75),'snowcap':(700,96,12),'bamboo':(190,190,2.6),'snowball':(190,190,2.6),'stottie':(190,190,2.6),'foot':(560,170,10),'lantern':(110,150,1.95),'lanternlit':(110,150,1.95)}
if len(sys.argv)<2:
    from PIL import Image; import tempfile; tmp=tempfile.mkdtemp(); os.environ['KIT']=tmp
    for n in SIZE: subprocess.run([sys.executable,__file__,n,'48'],check=True,stdout=subprocess.DEVNULL); Image.open(f'{tmp}/{n}.png').save(f'{ART}/C8_moon_{n}.webp',quality=86,method=6)
    sys.exit()
import bpy
from mathutils import Vector
name=sys.argv[1]; S=int(sys.argv[2]) if len(sys.argv)>2 else 16; OUT=os.environ.get('KIT','/tmp/kit'); os.makedirs(OUT,exist_ok=True); PW,PH,SPAN=SIZE[name]; random.seed(name)
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
def lin(h): v=[int(h[i:i+2],16)/255 for i in (1,3,5)]; return [c/12.92 if c<.04045 else ((c+.055)/1.055)**2.4 for c in v]+[1]
mats={}
def mat(h,rough=.4,metal=0,coat=0,emit=0,sss=0,bump=0,scale=9,glass=0):
    k=(h,rough,metal,coat,emit,sss,bump,scale,glass)
    if k in mats: return mats[k]
    m=bpy.data.materials.new('m'); m.use_nodes=True; n=m.node_tree.nodes; I=[x for x in n if x.type=='BSDF_PRINCIPLED'][0].inputs; I['Base Color'].default_value=lin(h); I['Roughness'].default_value=rough; I['Metallic'].default_value=metal; I['Coat Weight'].default_value=coat; I['Coat Roughness'].default_value=.05
    if emit: I['Emission Color'].default_value=lin(h); I['Emission Strength'].default_value=emit
    if glass: I['Alpha'].default_value=1-glass
    if sss: I['Subsurface Weight'].default_value=sss; I['Subsurface Radius'].default_value=(.3,.35,.5); I['Subsurface Scale'].default_value=.4
    if bump: L=m.node_tree.links; t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=scale; t.inputs['Detail'].default_value=4; b=n.new('ShaderNodeBump'); b.inputs['Strength'].default_value=bump; b.inputs['Distance'].default_value=.05; L.new(t.outputs[0],b.inputs['Height']); L.new(b.outputs[0],I['Normal'])
    mats[k]=m; return m
def give(o,m,smooth=True):
    o.data.materials.append(m)
    if smooth:
        for p in o.data.polygons: p.use_smooth=True
    return o
def ball(x,y,z,a,b,c,m,rot=(0,0,0)): bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=32,location=(x,y,z),rotation=rot); o=bpy.context.object; o.scale=(a,b,c); return give(o,m)
def tube(pts,r,m,taper=None):
    cu=bpy.data.curves.new('t','CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=8; cu.use_fill_caps=True; cu.resolution_u=12; s=cu.splines.new('NURBS'); s.points.add(len(pts)-1)
    for i,p in enumerate(pts): s.points[i].co=(*p,1); s.points[i].radius=taper[i] if taper else 1
    s.use_endpoint_u=True; s.order_u=min(4,len(pts)); o=bpy.data.objects.new('t',cu); sc.collection.objects.link(o); cu.materials.append(m); return o
def drum(x,y,z,r,h,m,rot=(0,0,0),bev=.05,r2=None,seg=64):
    bpy.ops.mesh.primitive_cone_add(vertices=seg,radius1=r,radius2=r if r2 is None else r2,depth=h,location=(x,y,z),rotation=rot); o=bpy.context.object; b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=4; b.limit_method='ANGLE'; b.angle_limit=.7; return give(o,m)
def box(x,y,z,a,b,c,m,bev=.08,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z),rotation=rot); o=bpy.context.object; o.scale=(a,b,c); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); v=o.modifiers.new('b','BEVEL'); v.width=bev; v.segments=5; return give(o,m)
def torus(x,y,z,R,r,m,rot=(0,0,0)): bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=r,major_segments=72,minor_segments=18,location=(x,y,z),rotation=rot); return give(bpy.context.object,m)
def blob(els,m,res=.07):
    mb=bpy.data.metaballs.new('b'); mb.resolution=mb.render_resolution=res; mb.threshold=.35; o=bpy.data.objects.new('b',mb); sc.collection.objects.link(o)
    for x,y,z,a,b,c in els: e=mb.elements.new(type='ELLIPSOID'); e.co=(x,y,z); e.size_x,e.size_y,e.size_z=a,b,c; e.radius=1.35; e.stiffness=2
    mb.materials.append(m); return o
H=math.pi/2; gold=mat('#ffbe32',.2,1); gold2=mat('#e08a18',.28,1); red=mat('#d3122a',.22,0,1); snow=mat('#d5e0f8',.85,sss=.3,bump=.3,scale=5); green=mat('#1f8a4c',.3,0,.7)
warm=mat('#ffb038',.4,emit=1.5); cold=mat('#8a7a5c',.3,glass=.2)
def lantern(x,y,z,k,lit):
    drum(x,y,z-.62*k,.42*k,.14*k,gold,bev=.04*k,seg=6); drum(x,y,z+.42*k,.46*k,.34*k,gold,bev=.03*k,r2=.12*k,seg=6); torus(x,y,z+.72*k,.13*k,.035*k,gold,(H,0,0)); drum(x,y,z-.1*k,.3*k,.92*k,warm if lit else mat('#5a4a3c',.25,0,1),bev=.02,seg=6)
    for i in range(6): a=i*math.pi/3; tube([(x+.35*k*math.cos(a),y+.35*k*math.sin(a),z-.58*k),(x+.35*k*math.cos(a),y+.35*k*math.sin(a),z+.3*k)],.035*k,gold)
def cap(els): blob(els,snow,.05)
if name=='rail':
    # two turns of the gold ribbon round the red pole is exactly the height of the picture, so it joins up with itself
    turn=PH/PW*SPAN; drum(0,0,0,.36,turn*5,red,bev=0); tube([(.37*math.cos(a),.37*math.sin(a),turn/2*a/math.tau) for a in [i*math.tau/40 for i in range(-140,141)]],.1,gold)
elif name=='rung':
    drum(0,0,0,.2,4.6,gold,(0,H,0),.05)
    for s in (-1,1): drum(s*2.12,0,0,.33,.26,gold2,(0,H,0),.06); drum(s*1.86,0,0,.26,.16,gold,(0,H,0),.05)
    drum(0,0,0,.27,.5,red,(0,H,0),.08); [drum(s*.3,0,0,.29,.09,gold,(0,H,0),.03) for s in (-1,1)]
    cap([(-1.5+i*.28,-.02,.2+.03*random.random(),.2,.16,.07+.05*random.random()) for i in range(5)]+[(.8+i*.26,-.02,.2,.2,.16,.07+.05*random.random()) for i in range(4)])
elif name in('step','steplit'):
    lit=name=='steplit'; box(0,-.1,-.1,5.9,.95,.34,red,.12); box(0,-.1,.1,6.05,1.05,.1,gold,.04); box(0,-.1,-.3,6.05,1.05,.1,gold,.04); [ball(-2.5+i*.5,-.62,-.1,.075,.05,.075,warm if lit else gold2) for i in range(11)]
    cap([(-2.75+i*.36,-.15,.24+.05*random.random(),.3,.42,.12+.1*random.random()) for i in range(6)]+[(1.0+i*.34,-.15,.24,.3,.42,.12+.1*random.random()) for i in range(6)])
    for s in (-1,1): tube([(s*2.9,0,.1),(s*3.1,0,.55),(s*3.3,0,.5),(s*3.3,0,.3)],.05,gold); lantern(s*3.3,-.1,-.42,.88,lit)
elif name[:7]=='present':
    c,r=[('#8b5cf0','#ffd257'),('#ff5f57','#fff3d8'),('#2fae66','#ffd257')][int(name[7])]; pm=mat(c,.35,0,.6); rm=mat(r,.3,0,.5); rot=(0,0,.38)
    box(0,0,-.35,1.55,1.55,1.3,pm,.1,rot); box(0,0,.38,1.72,1.72,.34,pm,.09,rot); box(0,0,-.35,.34,1.6,1.33,rm,.04,rot); box(0,0,-.35,1.6,.34,1.33,rm,.04,rot); box(0,0,.38,.36,1.78,.37,rm,.04,rot); box(0,0,.38,1.78,.36,.37,rm,.04,rot)
    for s in (-1,1): o=torus(s*.34,-.05,.8,.27,.1,rm,(H,0,0)); o.scale=(1.15,.8,1.5); o.rotation_euler=(H,s*.5,.2)
    ball(0,-.1,.66,.17,.17,.15,rm)
elif name in('heart','gold'):
    m=mat('#ff3355',.18,0,1) if name=='heart' else gold; o=[]
    for i in (-1,1): o.append(ball(i*.44,0,.3,.52,.42,.5,m)); o.append(tube([(i*.5,0,.18),(i*.32,0,-.3),(0,0,-.82)],.46,m,[1,.78,.16]))
    bpy.ops.object.select_all(action='SELECT'); bpy.context.view_layer.objects.active=o[0]; bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); o=bpy.context.object; bpy.ops.object.transform_apply(); v=o.modifiers.new('r','REMESH'); v.mode='VOXEL'; v.voxel_size=.03; v.use_smooth_shade=True; q=o.modifiers.new('s','SMOOTH'); q.factor=.6; q.iterations=60
elif name[:5]=='cloud':
    e=[]
    for i in range(17): x=-3.7+i*.46; k=1-abs(x)/4.3; e.append((x,random.uniform(-.5,.4),-.45+k*random.uniform(.1,.95),.55+.55*k*random.random()+.15,.7,.42+.62*k))
    blob(e,mat('#cfd9f6',.95,sss=.4),.07)
elif name=='clock':
    drum(0,.1,0,1.2,.35,red,(H,0,0),.12); torus(0,-.1,0,1.13,.13,gold,(H,0,0)); drum(0,-.1,0,1.02,.1,mat('#fff6df',.35,0,.6),(H,0,0),.03); [ball(1.13*math.cos(a),-.24,1.13*math.sin(a),.05,.05,.05,warm) for a in [i*math.tau/12 for i in range(12)]]
elif name=='snowcap':
    cap([(-5.7+i*.42,0,-.28+.12*math.sin(i*.9)+random.uniform(0,.14),.5,.5,.24+.16*random.random()) for i in range(28)])
elif name=='foot': cap([(-4+i*.42,random.uniform(-.4,.2),-.75+.55*(1-abs(-4+i*.42)/4.2),.62,.6,.5+.4*random.random()) for i in range(20)])
elif name=='bamboo':
    g1=mat('#7fcf3f',.35,0,.5); g2=mat('#c9f07c',.35,0,.4); d=Vector((.42,0,.9)).normalized(); r=(0,math.atan2(.42,.9),0)
    for i in(-1,0,1): drum(*(d*i*.68),.24,.62,g1,r,.07); 
    for i in(-1.5,-.5,.5,1.5): drum(*(d*i*.68),.27,.09,g2,r,.04)
    lf=mat('#2e9a3a',.4,0,.4)
    for x,z,a in((.62,.3,-.5),(.75,.62,.1),(-.62,-.12,2.6),(-.78,-.4,3.2)): o=ball(x,-.1,z,.42,.05,.14,lf,(0,a,0))
elif name=='snowball': o=ball(0,0,0,.95,.95,.95,mat('#cddaf6',.85,sss=.3,bump=.9,scale=4))
elif name=='stottie': o=ball(0,0,-.1,1.12,1.12,.62,mat('#d8944a',.7,bump=.3,scale=3),(.5,0,0)); ball(0,-.18,.2,.86,.86,.4,mat('#f4d49a',.85,bump=.35,scale=7),(.5,0,0)); ball(0,-.42,.52,.13,.13,.06,mat('#9a5c22',.8),(.6,0,0))
elif name[:7]=='lantern': lantern(0,0,-.02,1.05,name.endswith('lit'))
def area(loc,size,power,col):
    l=bpy.data.lights.new('a','AREA'); l.size=size; l.energy=power; l.color=col; o=bpy.data.objects.new('a',l); sc.collection.objects.link(o); o.location=loc; o.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler()
if name=='rail': area((-5,-6,0),4,520,(1,.95,.88)); area((6,-3,0),4,260,(.7,.8,1)) # nothing from above, or the joins would show
else: area((-4,-6,5),3.4,640,(1,.94,.85)); area((5,-5,0),4,230,(.72,.82,1)); area((3,4,5),4,420,(.8,.88,1)); area((-5,3,1),3,200,(1,.75,.85))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; N=w.node_tree.nodes; bg=N['Background']; bg.inputs[1].default_value=.6; g=N.new('ShaderNodeTexGradient'); c=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); rp=N.new('ShaderNodeValToRGB'); mp.inputs['Rotation'].default_value=(0,H if name!='rail' else 0,0); mp.inputs['Location'].default_value=(.5,0,0)
rp.color_ramp.elements[0].color=lin('#39408a'); rp.color_ramp.elements[1].color=lin('#fff1d0'); L=w.node_tree.links; L.new(c.outputs['Generated'],mp.inputs[0]); L.new(mp.outputs[0],g.inputs[0]); L.new(g.outputs[0],rp.inputs[0]); L.new(rp.outputs[0],bg.inputs[0])
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co; cam.type='ORTHO'; cam.ortho_scale=SPAN*max(1,PH/PW); up=0 if name=='rail' else 1.6 if name not in('clock','heart','gold') else .6; co.location=(0,-12,up); co.rotation_euler=(Vector((0,0,0))-co.location).to_track_quat('-Z','Y').to_euler()
r=sc.render; r.engine='CYCLES'; r.resolution_x=PW; r.resolution_y=PH; r.film_transparent=True; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'; sc.cycles.samples=S; sc.cycles.use_denoising=True; sc.cycles.max_bounces=5; sc.view_settings.view_transform='Standard'; r.filepath=f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True)
