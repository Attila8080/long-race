# Makes Fool's Gold's pictures as 3D models, photographed: the hoard on the start screen, the table, the baubles, the heart, the claw, the coal and Madame Magpie.
# Needs Python 3.13 and `pip install bpy pillow` (Blender). The small helpers are the ones in src/cold/art.py.
#   python src/gold/art.py                 every picture, into art/ (several minutes)
#   python src/gold/art.py start 960 24    one of them to look at, with its width and samples. Goes to /tmp/art
import bpy, math, sys, os, random
from mathutils import Vector
ALL=['start','table','bauble','coal','heart','claw','pie_shut','pie_talk','pie_blink']
HERE=os.path.dirname(os.path.abspath(__file__)); ART=os.path.join(HERE,'..','..','art')
if len(sys.argv)<2:
    import subprocess
    for w in ALL: subprocess.run([sys.executable,__file__,w,'full'],check=True)
    sys.exit()
WHAT=sys.argv[1]; FULL=len(sys.argv)>2 and sys.argv[2]=='full'; WIDTH=int(sys.argv[2]) if len(sys.argv)>2 and not FULL else 960; SAMPLES=int(sys.argv[3]) if len(sys.argv)>3 else 24
WIDE=WHAT in('start','table'); random.seed(11)
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene

def rgb(h,k=1):
    c=[int(h[i:i+2],16)/255 for i in(1,3,5)]; return tuple(((x/12.92 if x<=.04045 else((x+.055)/1.055)**2.4)*k) for x in c)+(1,)
mats={}
def mat(name,col='#888888',rough=.7,metal=0,glow=None,power=0,bump=0,scale=6,mix=None,trans=0,brick=False,ior=1.45,sss=0):
    if name in mats: return mats[name]
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; b=n.get('Principled BSDF')
    if not b: n.clear(); b=n.new('ShaderNodeBsdfPrincipled'); o=n.new('ShaderNodeOutputMaterial'); l.new(b.outputs[0],o.inputs[0])
    b.inputs['Base Color'].default_value=rgb(col); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal; b.inputs['IOR'].default_value=ior
    if trans: b.inputs['Transmission Weight'].default_value=trans
    if sss: b.inputs['Subsurface Weight'].default_value=sss; b.inputs['Subsurface Radius'].default_value=(.3,.12,.08)
    if glow: b.inputs['Emission Color'].default_value=rgb(glow); b.inputs['Emission Strength'].default_value=power
    if bump or mix:
        t=n.new('ShaderNodeTexCoord'); no=n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=scale; no.inputs['Detail'].default_value=8; l.new(t.outputs['Object'],no.inputs['Vector']); h=no.outputs[0]
        if mix:
            r=n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.35; r.color_ramp.elements[1].position=.68; r.color_ramp.elements[0].color=rgb(col); r.color_ramp.elements[1].color=rgb(mix); l.new(h,r.inputs[0]); l.new(r.outputs[0],b.inputs['Base Color'])
        if bump: u=n.new('ShaderNodeBump'); u.inputs['Strength'].default_value=bump; u.inputs['Distance'].default_value=.08; l.new(h,u.inputs['Height']); l.new(u.outputs[0],b.inputs['Normal'])
    mats[name]=m; return m
def put(o,m,smooth=False,bevel=0):
    if m: o.data.materials.append(m)
    if bevel: x=o.modifiers.new('b','BEVEL'); x.width=bevel; x.segments=2
    if smooth:
        for p in o.data.polygons: p.use_smooth=True
    return o
def box(x,y,z,a,b,c,m,bevel=.02,rot=(0,0,0)): bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z),rotation=rot); o=bpy.context.object; o.scale=(a,b,c); bpy.ops.object.transform_apply(location=False,rotation=False); return put(o,m,False,bevel)
def ball(x,y,z,r,m,sc=(1,1,1),rot=(0,0,0)): bpy.ops.mesh.primitive_uv_sphere_add(segments=40,ring_count=24,radius=r,location=(x,y,z),rotation=rot); o=bpy.context.object; o.scale=sc; return put(o,m,True)
def cyl(x,y,z,r,h,m,r2=None,v=40,rot=(0,0,0),smooth=True): bpy.ops.mesh.primitive_cone_add(vertices=v,radius1=r,radius2=r if r2 is None else r2,depth=h,location=(x,y,z),rotation=rot); o=put(bpy.context.object,m); [setattr(p,'use_smooth',smooth and len(p.vertices)==4 or (r2==0)) for p in o.data.polygons]; return o
def tube(pts,r,m,taper=None):
    c=bpy.data.curves.new('t','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=5; c.use_fill_caps=True; s=c.splines.new('NURBS'); s.points.add(len(pts)-1); s.use_endpoint_u=True; s.order_u=4 if len(pts)>3 else len(pts)
    for i,p in enumerate(pts): s.points[i].co=(*p,1); s.points[i].radius=1 if not taper else 1+(taper-1)*i/(len(pts)-1)
    o=bpy.data.objects.new('t',c); S.collection.objects.link(o); (o.data.materials.append(m) if m else 0); return o
def lamp(kind,x,y,z,power,col,size=1,rot=(0,0,0)): d=bpy.data.lights.new('l',kind); d.energy=power; d.color=rgb(col)[:3]; o=bpy.data.objects.new('l',d); o.location=(x,y,z); o.rotation_euler=rot; S.collection.objects.link(o); (setattr(d,'size',size) if kind=='AREA' else setattr(d,'shadow_soft_size',size) if kind!='SUN' else setattr(d,'angle',size)); return o
def camera(at,to,lens): d=bpy.data.cameras.new('c'); d.lens=lens; o=bpy.data.objects.new('c',d); o.location=at; o.rotation_euler=(Vector(to)-Vector(at)).to_track_quat('-Z','Y').to_euler(); S.collection.objects.link(o); S.camera=o; return d
def sky(col,k): w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; b=w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground'); b.inputs[0].default_value=rgb(col); b.inputs[1].default_value=k; return w

gold=lambda: mat('gold','#ffbe3c',.15,1); dull=lambda: mat('dull','#dca03a',.34,1,bump=.25,scale=40); velvet=lambda: mat('velvet','#5a0f22',.85,bump=.25,scale=14,mix='#7a1a30',sss=.1); ink=lambda: mat('ink','#07070c',.1)
def focus(d,dist,stop): d.dof.use_dof=True; d.dof.focus_distance=dist; d.dof.aperture_fstop=stop
def bauble(x,y,z,r,m=None,lean=(0,0,0)):
    """a glass ball with its cap and ring"""
    from mathutils import Euler
    R=Euler(lean).to_matrix(); up=lambda k: Vector((x,y,z))+R@Vector((0,0,r*k)); ball(x,y,z,r,m or gold()); a=up(1.03); cyl(*a,r*.2,r*.22,dull(),v=24,rot=lean); b=up(1.27); bpy.ops.mesh.primitive_torus_add(major_radius=r*.13,minor_radius=r*.025,location=b,rotation=(math.pi/2+lean[0],lean[1],lean[2])); put(bpy.context.object,dull(),True)
def coal(x,y,z,r,seed=1,hot=False):
    q=random.Random(seed); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=r,location=(x,y,z)); o=bpy.context.object
    for v in o.data.vertices: v.co*=q.uniform(.76,1.12)
    put(o,mat('coal','#0b0a0f',.3,bump=.9,scale=7,mix='#25222c'),False,r*.04)
    if hot: lamp('POINT',x,y-r*1.6,z-r*1.5,70*r*r,'#ff3a10',.1)
    return o
def coin(x,y,z,r,rot): o=cyl(x,y,z,r,r*.16,gold(),v=36,rot=rot); return o
def lights(n,seed,far=9,cx=0,tall=8,wide=3.4):
    """a Christmas tree a long way out of focus"""
    q=random.Random(seed); cols=['#ff9a20','#ff8a1a','#ffb040','#ff2a20','#2a8aff','#28d060']
    for i in range(n):
        h=1-math.sqrt(q.random()); a=q.uniform(-1,1); x=cx+a*wide*(1-h)*(1+.12*math.sin(h*40)); c=cols[min(5,int(q.random()**1.6*6))]; ball(x,far-3.4+q.uniform(-.6,.6),-.2+h*tall,q.uniform(.035,.05),mat('l'+c,c,glow=c,power=26))
    for i in range(12): cyl(cx,far+1,-.4+i*tall/12+.6,wide*(1.05-i/12),tall/9,mat('fir','#0c3320',.9,bump=.5,scale=5),r2=wide*(.7-i/16) if i<11 else 0,v=24)
def magpie(x,y,z,k,face='shut',turn=0,prize=True):
    """she is built round the origin, facing the camera, and then moved"""
    before=set(bpy.data.objects); blk=mat('feather','#0a0b14',.33,bump=.35,scale=22,mix='#141a30'); blue=mat('sheen','#123a8a',.22,.55,bump=.3,scale=18,mix='#0f6a7a'); wht=mat('white','#eef0f6',.8,bump=.35,scale=24,sss=.2)
    ball(0,.12,-.75,.62,wht,(.98,.95,1.12)); ball(0,.26,-.6,.63,blk,(1.02,.92,1.2)); ball(0,-.08,-.12,.42,blk,(1.05,.95,1)); ball(0,0,.42,.5,blk,(1,1,.95))
    for s in(-1,1): ball(s*.56,.22,-.72,.5,blue,(.42,.85,1.35),(.18,s*.16,0)); ball(s*.6,.02,-.42,.26,wht,(.5,.8,1.1),(.2,s*.2,0)); [ball(s*(.62-.02*i),.38+.1*i,-1.12-.16*i,.27,blk,(.24,.5,1.25),(.35,s*.1,0)) for i in range(3)]
    for i in range(5): box(-.16+.08*i,1.0+.05*abs(i-2),-1.35-.1*abs(i-2),.12,1.9,.035,blue if i%2 else blk,.03,(.5,0,(i-2)*-.06))
    # beak
    beak=mat('beak','#14141c',.25); up=.16 if face=='talk' else 0; cyl(0,-.72,.4+up*.3,.17,.62,beak,r2=.012,rot=(math.pi/2-(.1 if up else -.06),0,0)); o=cyl(0,-.64,.3-up*.55,.13,.5,beak,r2=.012,rot=(math.pi/2+(.42 if up else .1),0,0))
    if up: ball(0,-.58,.31,.09,mat('tongue','#d0475c',.5),(1,1.6,.4))
    for s in(-1,1):
        if face=='blink': tube([(s*.37,-.33,.52),(s*.29,-.43,.48),(s*.19,-.45,.52)],.022,mat('lid','#c9a4ff',.4))
        else: ball(s*.26,-.355,.52,.13,mat('iris','#ffb01e',.15,glow='#ff9a10',power=.35)); ball(s*.275,-.45,.525,.07,ink()); ball(s*.25,-.505,.56,.02,mat('shine','#ffffff',glow='#ffffff',power=3)); ball(s*.27,-.33,.6,.15,mat('lash','#7a4ac0',.35,.4),(1.05,1,.6),(.3,s*.28,0))
        for i in range(3): tube([(s*(.33+.03*i),-.42,.57+.02*i),(s*(.43+.03*i),-.45,.62+.04*i),(s*(.47+.02*i),-.44,.7+.05*i)],.012,ink(),.3) if face!='blink' else None
        # ear-rings, and pearls
        bauble(s*.5,-.1,.02,.085,mat('ruby','#c01228',.1))
    for i in range(15): a=math.pi*(i/14)*1.02-.03; ball(math.cos(a)*.43,-.12-math.sin(a)*.36,-.1-math.sin(a)*.2,.052,mat('pearl','#fff3e2',.18,sss=.3))
    # a tiara
    for i in range(7): a=(i-3)*.27; ball(math.sin(a)*.4,-.14-math.cos(a)*.06,.86+math.cos(a)*.05,.03,gold()); cyl(math.sin(a)*.42,-.14-math.cos(a)*.06,.95+math.cos(a)*.1,.035,.2+.14*(math.cos(a*1.6)),gold(),r2=.006,v=12)
    ball(0,-.23,.98,.055,mat('ruby','#c01228',.1))
    e=bpy.data.objects.new('e',None); S.collection.objects.link(e)
    for o in set(bpy.data.objects)-before:
        if o!=e: o.parent=e
    e.location=(x,y,z); e.scale=(k,k,k); e.rotation_euler=(0,0,turn)

def hoard(cx,cy,n,seed,spread):
    q=random.Random(seed)
    for i in range(n):
        a=q.uniform(0,6.28); d=spread*math.sqrt(q.random()); x=cx+math.cos(a)*d; y=cy+math.sin(a)*d*.6; h=max(0,(1-d/spread))*1.15; coin(x,y,h*q.uniform(.55,1)+.05,q.uniform(.13,.18),(q.uniform(-.6,.6),q.uniform(-.6,.6),0))
def start():
    sky('#141a44',.35); d=camera((-.4,-10.2,2.3),(-.55,0,2.25),34); focus(d,9.7,.09)
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=160,y_subdivisions=90,size=1,location=(0,1,0)); g=bpy.context.object; g.scale=(26,13,1); bpy.ops.object.transform_apply()
    for v in g.data.vertices: x,y=v.co.x,v.co.y; v.co.z=.05*math.sin(x*1.7+y*.8)+.05*math.sin(y*2.3-x*.6)+.03*math.sin(x*4+math.sin(y*2))-.04
    put(g,velvet(),True); lights(300,5,10,.3,8.4,3.6); lamp('AREA',-3,4,6,500,'#ffb060',4,(math.radians(70),0,math.radians(10)))
    hoard(2.5,.4,150,4,2.5); q=random.Random(8)
    for x,y,z,r,l in((1.05,-.5,.62,.6,(.1,-.3,0)),(3.9,-.35,.68,.66,(.1,.35,0)),(2.45,.1,1.25,.72,(0,.05,0)),(1.55,.75,1.35,.6,(0,-.2,0)),(3.4,.8,1.4,.62,(0,.25,0)),(4.75,.5,.5,.5,(.2,.8,0)),(.15,.45,.42,.42,(.2,-.9,0)),(2.2,-1.35,.4,.38,(.5,-.4,0)),(5.5,-.7,.3,.3,(.3,.6,0))): bauble(x,y,z,r,gold(),l)
    # the one that isn't gold: broken open, and coal inside
    sh=ball(3.15,-1.65,.52,.52,gold()); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.bisect(plane_co=(3.15,-1.8,.66),plane_no=(-.15,-.75,.62),clear_outer=True); bpy.ops.object.mode_set(mode='OBJECT'); m=sh.modifiers.new('s','SOLIDIFY'); m.thickness=.03; coal(3.13,-1.78,.56,.38,3,True); lamp('POINT',3.1,-2.3,.9,26,'#ff5a1c',.15)
    for i in range(7): coin(q.uniform(-1.6,.6),q.uniform(-1.9,-.6),.05,.16,(q.uniform(-.12,.12),q.uniform(-.12,.12),0))
    magpie(2.45,.2,2.95,.92,'shut',-.5)
    lamp('AREA',-3.5,-5,6,620,'#ffcf96',3,(math.radians(42),0,math.radians(-36))); lamp('AREA',7,-1,4,420,'#7a86ff',3,(math.radians(70),0,math.radians(70))); lamp('AREA',2,5,6,520,'#ffb45a',4,(math.radians(-42),0,0)); lamp('AREA',2.6,-6,.8,60,'#ffd9b0',2,(math.radians(85),0,0))
def table():
    sky('#141a44',.3); d=camera((0,-10,3.1),(0,0,2.25),34); focus(d,9.5,.1)
    bpy.ops.mesh.primitive_cylinder_add(vertices=128,radius=6.2,depth=.3,location=(0,-1.2,-.2)); put(bpy.context.object,velvet(),False,.1); bpy.context.object.scale=(1.15,.72,1)
    bpy.ops.mesh.primitive_torus_add(major_radius=6.2,minor_radius=.1,major_segments=128,location=(0,-1.2,-.06)); o=put(bpy.context.object,gold(),True); o.scale=(1.15,.72,1); box(0,2,-2.6,40,40,.2,mat('floor','#0e0c1c',.3)); lights(320,9,10,0,7.6,3.8); lamp('AREA',0,3.5,6,600,'#ffb060',4,(math.radians(75),0,0))
    # the curtains that frame it
    for s in(-1,1):
        for i in range(9): cyl(s*(7.1+i*.42),5.6-.12*(i%2),3,.3,11,mat('curtain','#7a1430',.8,bump=.2,scale=3))
    q=random.Random(2)
    for i in range(16): a=q.uniform(0,6.28); coin(math.cos(a)*q.uniform(4.4,5.9)*1.1,-1.2+math.sin(a)*q.uniform(3,3.9),-.01,.16,(q.uniform(-.1,.1),q.uniform(-.1,.1),0))
    lamp('SPOT',0,-3,9,5200,'#ffdca6',.8,(math.radians(13),0,0)); lamp('AREA',-6,-4,5,900,'#ff9a5a',3,(math.radians(60),0,math.radians(-60))); lamp('AREA',6,-4,5,900,'#6a7aff',3,(math.radians(60),0,math.radians(60)))
def studio(k=1):
    S.render.film_transparent=True; sky('#6a4a3a',.55); lamp('AREA',-3,-4,3.5,360*k,'#ffe6c0',2.2,(math.radians(52),0,math.radians(-38))); lamp('AREA',3.4,-2,1,210*k,'#93a4ff',2,(math.radians(80),0,math.radians(62))); lamp('AREA',0,2.4,4,260*k,'#ffcf9a',2,(math.radians(-35),0,0)); lamp('AREA',0,-3,-3,90*k,'#ff8a3a',2,(math.radians(140),0,0))
def one():
    camera((0,-7,.12),(0,0,.12),{'heart':80,'claw':66,'coal':72}.get(WHAT,70)); studio(1.5)
    if WHAT=='bauble': bauble(0,0,0,1.18,mat('rich','#ffab08',.24,.72,glow='#ff8a00',power=.07))
    elif WHAT=='coal': coal(0,0,.1,1.25,5,True)
    elif WHAT=='heart':
        o=[ball(0,0,-.12,.5,None,(1,.95,1.2))]
        for i in(-1,1): o.append(ball(i*.53,0,.4,.62,None,(1,.8,.96))); o.append(tube([(i*.6,0,.26),(i*.4,0,-.34),(0,0,-1.02)],.55,None,.16))
        bpy.ops.object.select_all(action='DESELECT'); [q.select_set(True) for q in o]; bpy.context.view_layer.objects.active=o[0]; bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); o=bpy.context.object; bpy.ops.object.transform_apply(); o.data.materials.clear()
        m=o.modifiers.new('r','REMESH'); m.mode='VOXEL'; m.voxel_size=.035; bpy.ops.object.modifier_apply(modifier='r'); m=o.modifiers.new('s','SMOOTH'); m.iterations=16; bpy.ops.object.modifier_apply(modifier='s'); put(o,mat('rich','#ffab08',.22,.72,glow='#ff8a00',power=.07),True)
    else: # a bird's foot, closing
        sk=mat('foot','#3a2436',.4,bump=.8,scale=12,mix='#6a3a56'); nail=mat('nail','#c4142c',.15); ball(0,.1,.55,.4,sk,(1.1,.9,.8)); tube([(0,.15,.6),(.05,.3,1.1),(0,.4,1.7)],.24,sk)
        for a,l in((-.95,1),(-.32,1.12),(.32,1.12),(.95,1)): p=[(math.sin(a)*.2,-.1,.5),(math.sin(a)*1.02,-.3,.42),(math.sin(a)*1.3*l,-.55,-.2),(math.sin(a)*1.02*l,-.62,-.72)]; tube(p,.17,sk,.72); [ball(*p[i],.19-.02*i,sk) for i in(1,2)]; tube([p[3],(math.sin(a)*.8*l,-.64,-1.02),(math.sin(a)*.42*l,-.6,-1.26)],.13,nail,.08)
        lamp('POINT',0,-1.8,-1.4,60,'#ff2a3a',.3)
def pie(): camera((0,-8.2,.1),(0,0,-.16),86); studio(1.15); magpie(0,0,.05,1.02,WHAT[4:],-.42)

{'start':start,'table':table}.get(WHAT,pie if WHAT[:3]=='pie' else one)()
if FULL: WIDTH=1920 if WIDE else 560 if WHAT[:3]=='pie' else 420; SAMPLES=80 if WIDE else 64
S.render.engine='CYCLES'; c=S.cycles; c.samples=SAMPLES; c.use_denoising=True; c.max_bounces=6; c.use_adaptive_sampling=True
R=S.render; R.resolution_x=WIDTH; R.resolution_y=WIDTH*9//16 if WIDE else WIDTH*(9 if WHAT[:3]=='pie' else 8)//8; R.resolution_percentage=100; R.image_settings.file_format='PNG'; R.image_settings.color_mode='RGB' if WIDE else 'RGBA'
S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'
os.makedirs('/tmp/art',exist_ok=True); R.filepath='/tmp/art/%s.png'%WHAT; bpy.ops.render.render(write_still=True)
if FULL:
    from PIL import Image
    im=Image.open(R.filepath)
    if WIDE: im.convert('RGB').save(os.path.join(ART,{'start':'S2_gold','table':'S2_gold_table'}[WHAT]+'.jpg'),quality=86,optimize=True,progressive=True)
    else: im.save(os.path.join(ART,'B1_gold_'+WHAT+'.webp'),quality=88,method=6)
