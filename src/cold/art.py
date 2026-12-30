# Makes Cold Hearts' pictures as 3D models, photographed: the castle, the great hall, the courtyard, the two hearts and Sir Antlers. Needs Python 3.13 and
# `pip install bpy pillow` (Blender).
#   python src/cold/art.py                 every picture, into art/ (several minutes)
#   python src/cold/art.py hall 960 24     one of them to look at, with its width and samples. Goes to /tmp/art
import bpy, math, sys, os, random
from mathutils import Vector
ALL=['castle','hall','yard','ember','ice','stag_shut','stag_talk','stag_blink']
HERE=os.path.dirname(os.path.abspath(__file__)); ART=os.path.join(HERE,'..','..','art')
if len(sys.argv)<2:
    import subprocess
    for w in ALL: subprocess.run([sys.executable,__file__,w,'full'],check=True)
    sys.exit()
WHAT=sys.argv[1]; FULL=len(sys.argv)>2 and sys.argv[2]=='full'; WIDTH=int(sys.argv[2]) if len(sys.argv)>2 and not FULL else 960; SAMPLES=int(sys.argv[3]) if len(sys.argv)>3 else 24
WIDE=WHAT in('castle','hall','yard'); random.seed(11)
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
def nightsky(low,high,k):
    w=sky(high,k); n=w.node_tree.nodes; l=w.node_tree.links; b=n.get('Background'); t=n.new('ShaderNodeTexCoord'); s=n.new('ShaderNodeSeparateXYZ'); r=n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color=rgb(low); r.color_ramp.elements[1].color=rgb(high); r.color_ramp.elements[0].position=.02; r.color_ramp.elements[1].position=.42; l.new(t.outputs['Generated'],s.inputs[0]); l.new(s.outputs[2],r.inputs[0]); l.new(r.outputs[0],b.inputs[0])

stone=lambda: mat('stone','#4a4c60',.9,bump=.8,scale=3,mix='#74748a'); snow=lambda: mat('snow','#eef3ff',.6,bump=.25,scale=2.2,sss=.15); warm=lambda p=14: mat('window','#ffb455',.5,glow='#ff9b35',power=p)
def pine(x,y,z,h,seed=0):
    r=random.Random(seed); cyl(x,y,z+h*.08,h*.03,h*.2,mat('trunk','#2b1a18',.9))
    for i in range(6):
        k=1-i/6.6; cyl(x,y,z+h*(.2+i*.135),h*.24*k+.02,h*.26,mat('pine','#12302f',.85,bump=.9,scale=9),r2=0,v=11,smooth=False,rot=(0,0,r.random()*3)); cyl(x+h*.012,y-h*.012,z+h*(.262+i*.135),h*.135*k+.02,h*.17,mat('dust','#b9c6ea',.7),r2=0,v=11,smooth=False,rot=(r.random()*.16-.05,r.random()*.12,r.random()*3))
def window(x,y,z,w,h,m,face=0,frame=True):
    """an arched window in a wall facing the camera (-y)"""
    box(x,y,z,w,.06,h,m,0); cyl(x,y+.006,z+h/2,w/2,.06,m,rot=(math.pi/2,0,0))
    if frame: box(x,y-.03,z+h*.1,.035*w/.4,.05,h*1.5,mat('lead','#15121c',.6),0); box(x,y-.03,z,w,.05,.035*w/.4,mat('lead'),0)
def tower(x,y,z,r,h,roof,wins=(),cap=True):
    cyl(x,y,z+h/2,r,h,stone()); cyl(x,y,z+h,r*1.16,r*.3,stone())
    for i in range(12): a=i*math.pi/6; box(x+math.cos(a)*r*1.12,y+math.sin(a)*r*1.12,z+h+r*.28,r*.3,r*.3,r*.32,stone(),.02,(0,0,a))
    if cap: cyl(x,y,z+h+r*.15+roof/2,r*1.02,roof,mat('slate','#23304f',.6,bump=.6,scale=7),r2=0,v=28); cyl(x,y,z+h+r*.2+roof*.54,r*.93,roof*.93,snow(),r2=0,v=10,smooth=False); ball(x,y,z+h+roof+r*.2,r*.07,mat('gold','#e8b657',.25,1))
    for a,b,w in wins: window(x+a,y-math.sqrt(max(.01,r*r-a*a))-.01,z+b,w,w*1.6,warm())

def castle():
    nightsky('#6d6fb0','#070b24',.55); camera((-1.5,-20.5,2.8),(-2.7,0,5.1),28)
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=120,y_subdivisions=120,size=70,location=(0,8,0)); g=bpy.context.object
    for v in g.data.vertices:
        x,y=v.co.x,v.co.y+8; hill=1.9*math.exp(-((x-3.4)**2/38+(y-2)**2/42)); v.co.z=hill+.18*math.sin(x*.7)*math.cos(y*.5)-.1+(.9*max(0,(-x-7)/6) if y<5 else 0)
    put(g,snow(),True)
    z=1.5; box(3.4,2.2,z+1.7,6.4,2.4,3.6,stone()); [box(.4+i*.62,.95,z+3.6,.36,.24,.34,stone()) for i in range(11)]; box(3.4,.95,z+3.82,6.4,.3,.09,snow(),.04)
    box(3.9,3.4,z+3.1,3.6,2.2,5.6,stone()); bpy.ops.mesh.primitive_cone_add(vertices=4,radius1=3,radius2=.9,depth=1.8,location=(3.9,3.4,z+6.7),rotation=(0,0,math.pi/4)); put(bpy.context.object,snow()); bpy.context.object.scale=(.95,.65,1)
    tower(-.1,1.5,z-.3,.95,5.2,2.6,[(0,1.6,.3),(.1,3.4,.3)]); tower(6.9,1.5,z-.3,1.05,4.5,2.5,[(-.1,1.7,.32),(-.2,3.3,.3)]); tower(5.9,4,z,1.1,8.2,3.3,[(-.2,5.6,.36),(-.1,7,.36)]); tower(1.7,3.6,z,.72,7,2.7,[(0,5.6,.26),(0,6.4,.22)]); tower(3.4,.6,z-.3,.55,3.4,0,(),False)
    for x,zz in((1.1,1.9),(1.9,1.9),(5,1.9),(5.7,1.9),(1.1,2.9),(5.7,2.9),(1.9,2.9)): window(x,.98,z+zz,.27,.46,warm() if (x,zz)!=(5,1.9) else mat('dark','#0c1230',.2))
    for x in(2.9,3.7,4.5): window(x,2.28,z+4.7,.3,.62,warm(9))
    box(3.4,.02,z+.85,.98,.12,1.5,mat('door','#3a1d16',.7,bump=.6)); cyl(3.4,.02,z+1.6,.49,.12,mat('door'),rot=(math.pi/2,0,0)); lamp('POINT',3.4,-.7,z+1.4,90,'#ff9b45',.2)
    for x in(2.62,4.18): ball(x,-.1,z+1.5,.1,mat('flame','#ffd28a',glow='#ff9130',power=40)); lamp('POINT',x,-.5,z+1.5,45,'#ff9130',.1)
    for i in range(26): r=random.Random(i); x=r.uniform(-17,16); y=r.uniform(6,15) if i<17 else r.uniform(-7,1); 
    for i in range(30):
        r=random.Random(i+5); back=i<18; x=r.uniform(-16,17); y=r.uniform(8,16) if back else r.uniform(-6,1)
        if not back and -4.6<x<9.4: x=-8-r.random()*5 if i%2 else 10+r.random()*3
        pine(x,y,(1.9*math.exp(-((x-3.4)**2/38+(y-2)**2/42)))-.2,r.uniform(2.4,4.6),i)
    pine(9.1,-6.5,-.1,4.8,3); pine(-9.2,-8.5,.2,5.2,8)
    # one set of footprints, leaving
    for i in range(22): t=i/21; ball(3.4-2.6*t+math.sin(t*5)*.5+(.09 if i%2 else -.09),-.5-t*13,1.62-1.45*t**1.1,.09,mat('foot','#33406e',.9),(1,1.6,.25))
    ball(-3.2,26,14.2,2.0,mat('moon','#fff4dc',glow='#ffe9c4',power=2.6)); lamp('SUN',-5,-9,12,1.1,'#9fb4ff',.05,(math.radians(48),0,math.radians(-28))); lamp('AREA',-6,20,12,1500,'#8ea2ff',9,(math.radians(-60),0,0))
    m=mat('star','#ffffff',glow='#dfe8ff',power=5)
    for i in range(170): r=random.Random(i+99); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=r.uniform(.02,.055),location=(r.uniform(-34,34),34,r.uniform(5,26))); bpy.context.object.data.materials.append(m)

def candle(x,y,z,h=.22): cyl(x,y,z+h/2,.035,h,mat('wax','#f6e6c4',.5,sss=.3)); ball(x,y,z+h+.055,.028,mat('flame','#ffd28a',glow='#ff9a3a',power=45),(1,1,2.1))
def hall():
    sky('#56609c',.55); d=camera((0,-9.2,2.35),(0,0,2.62),30)
    wall=mat('wall','#77718c',.92,bump=.35,scale=5,mix='#a097b4'); mort=.05; r=random.Random(3)
    box(0,.62,3,16,.4,8,mat('mortar','#3a364a',.95),0)
    z=-.2; k=0
    while z<6.6:
        h=.44; x=-7.6+(k%2)*.4
        while x<7.6:
            w=r.uniform(.6,1.05); 
            if not(abs(x+w/2)<1.35 and z<1.9): box(x+w/2,.4+r.uniform(-.025,.025),z+h/2,w-mort,.3,h-mort,wall,.035)
            x+=w
        z+=h; k+=1
    # the fire
    dk=mat('hearth','#221d26',.9,bump=.6,scale=6,mix='#3a3038'); box(-1.55,.1,.95,.5,.75,2.1,stone(),.05); box(1.55,.1,.95,.5,.75,2.1,stone(),.05); box(0,.05,2.15,3.9,.95,.42,stone(),.06); box(0,-.02,2.42,4.2,1.1,.12,mat('oak','#4a2a1b',.55,bump=.4,scale=4,mix='#6b3f26'),.03); box(0,.95,.9,2.7,.1,2.2,dk,0)
    for i,(x,y,a) in enumerate(((-.35,.35,.25),(.35,.3,-.3),(0,.45,.05),(.05,.22,.5))): cyl(x,y,.2+.1*i,.12,1.2,mat('log','#2c1710',.9,bump=1,scale=8),rot=(math.pi/2*.98,0,math.pi/2+a))
    fl=mat('fire','#ffb04a',glow='#ff6a14',power=7); hot=mat('hot','#fff0b0',glow='#ffb23d',power=11)
    for i in range(15): a=random.uniform(-.75,.75); h=(.95-abs(a)*.7)*random.uniform(.7,1.25); cyl(a,random.uniform(.2,.5),.38+h/2,.14,h,fl if i%3 else hot,r2=0,v=14,rot=(random.uniform(-.1,.1),random.uniform(-.2,.2),0))
    lamp('POINT',0,-.25,.9,330,'#ff8c38',.35); lamp('POINT',0,-1.9,.6,130,'#ff8c38',.5)
    # tall windows on the snow, and banners
    for s in(-1,1):
        window(s*5.35,.2,3.15,1.15,2.5,mat('night','#32478c',.3,glow='#4a68c8',power=1.15),frame=False); box(s*5.35,.12,3.3,.05,.08,3.4,mat('lead','#14121c',.6),0); [box(s*5.35,.12,zz,1.15,.08,.05,mat('lead'),0) for zz in(2.3,3.1,3.9)]; box(s*5.35,.05,1.78,1.5,.5,.12,stone(),.03); box(s*5.35,-.02,1.9,1.35,.3,.09,snow(),.04)
        lamp('AREA',s*5.35,-.3,3.2,50,'#7f9cff',1.4,(math.radians(80),0,0))
        cl=mat('velvet','#7a1226',.85,bump=.5,scale=14); o=box(s*3.15,.12,3.55,.98,.05,2.9,cl,.01); box(s*3.15,.08,5.02,1.15,.09,.09,mat('gold','#d9a441',.3,1),.02); bpy.ops.mesh.primitive_cone_add(vertices=3,radius1=.56,radius2=.56,depth=.05,location=(s*3.15,.12,1.98),rotation=(math.pi/2,math.pi,0)); put(bpy.context.object,cl)
        gm=mat('gold')
        for a in range(6): c=math.radians(a*60); tube([(s*3.15,.06,3.7),(s*3.15+math.cos(c)*.16,.06,3.7+math.sin(c)*.16),(s*3.15+math.cos(c)*.32,.06,3.7+math.sin(c)*.32)],.018,gm); [tube([(s*3.15+math.cos(c)*.2,.06,3.7+math.sin(c)*.2),(s*3.15+math.cos(c+q)*.29,.06,3.7+math.sin(c+q)*.29)],.013,gm) for q in(.4,-.4)]
        for x in(1.3,1.62,1.9): candle(s*x,-.25,2.48,.16+.12*random.random())
        lamp('POINT',s*1.6,-.45,3.0,22,'#ffb060',.1)
        # a suit of armour's worth of candlestick by the wall
        cyl(s*6.75,-.7,.85,.05,1.9,gm); cyl(s*6.75,-.7,-.06,.3,.1,gm,.18); [candle(s*6.75+a,-.7,1.86+(.12 if a==0 else 0)) for a in(-.22,0,.22)]; tube([(s*6.75-.24,-.7,1.84),(s*6.75,-.7,1.62),(s*6.75+.24,-.7,1.84)],.025,gm); lamp('POINT',s*6.6,-1.1,2.2,40,'#ffae5c',.12)
    # greenery along the mantel, and a gold plaque where Sir Antlers hangs
    for i in range(70): x=-2+4*i/69; ball(x,-.5+random.uniform(-.05,.05),2.4-.16*abs(math.sin(x*1.57)),.1,mat('holly','#174a30',.6,bump=1,scale=20),(1,.7,.7)); (ball(x,-.6,2.36-.16*abs(math.sin(x*1.57)),.036,mat('berry','#d1202e',.25)) if i%4==0 else 0)
    for i in range(14): box(-7.5+i*1.12,-3.4,-.2,1.08,8,.1,mat('floor%d'%(i%3),['#3a2219','#44281c','#331d16'][i%3],.42,bump=.25,scale=3),.02)
    bpy.ops.mesh.primitive_circle_add(vertices=64,radius=3.6,fill_type='NGON',location=(0,-3,-.14)); bpy.context.object.scale=(1.3,.6,1); put(bpy.context.object,mat('rug','#5a0f22',.95,bump=.6,scale=30))
    box(0,-.4,6.1,16,.34,.4,mat('oak'),.04); [box(x,-2,6.3,.32,6,.4,mat('oak'),.04) for x in(-6,-3,3,6)]; lamp('AREA',0,-6.5,5.6,330,'#c9a9e8',5,(math.radians(-38),0,0))

def yard():
    nightsky('#46538f','#060a20',.5); camera((0,-9,1.7),(0,0,2.2),29); wall=mat('wall','#5b6185',.92,bump=.35,scale=5,mix='#858cb0'); r=random.Random(5)
    box(0,.62,3,18,.4,9,mat('mortar','#151829',.95),0); z=-.2; k=0
    while z<7:
        h=.46; x=-8.2+(k%2)*.4
        while x<8.2:
            w=r.uniform(.6,1.1)
            if not(abs(x+w/2)<1.62 and z<3.1): box(x+w/2,.4+r.uniform(-.03,.03),z+h/2,w-.05,.3,h-.05,wall,.035); (box(x+w/2,.2,z+h,w*.8,.12,.05,snow(),.03) if r.random()<.05 else 0)
            x+=w
        z+=h; k+=1
    # the open door, and the light of the hall behind it
    window(0,.36,1.2,2.5,2.6,mat('glowd','#ffb560',glow='#ff8a2a',power=2),frame=False)
    for i in range(11): a=math.pi*i/10; box(math.cos(a)*1.25,.12,2.5+math.sin(a)*1.0,.42,.62,.3,stone(),.04,(0,-a+math.pi/2,0))
    for s in(-1,1): box(s*1.25,.12,1.2,.36,.62,2.6,stone(),.05); box(s*2.15,-.08,1.35,.16,1.35,2.9,mat('door','#4a2618',.6,bump=.6,scale=5,mix='#6a3a22'),.03,(0,0,s*-1.32)); ball(s*3.3,-.05,2.5,.13,mat('flame','#ffd28a',glow='#ff9130',power=30)); lamp('POINT',s*3.3,-.5,2.5,55,'#ff9130',.1); box(s*3.3,.15,2.32,.3,.4,.06,mat('iron','#1a1a22',.5,.7))
    lamp('AREA',0,.2,1.6,420,'#ffa04a',2,(math.radians(-82),0,0)).visible_camera=False; [box(0,-.45-i*.38,.24-i*.17,3.2+i*.5,.5,.5,snow(),.08) for i in range(3)]
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=90,y_subdivisions=90,size=24,location=(0,-7,-.25)); g=bpy.context.object
    for v in g.data.vertices: v.co.z=.1*math.sin(v.co.x*1.1)*math.cos(v.co.y*.9)+.55*max(0,abs(v.co.x)-4)**1.3*.22
    put(g,snow(),True); lamp('SUN',0,-5,9,.7,'#8fa8ff',.08,(math.radians(42),0,math.radians(25)))
    for x,y,h in((-6.8,-1.4,3.8),(-5.4,-.8,2.6),(6.9,-1.5,4),(5.6,-.7,2.5)): pine(x,y,-.1,h,int(h*10))
    for s in(-1,1): window(s*5,.18,4.5,.7,1.3,warm(5))

def heart(ice):
    sky('#8aa0e0' if ice else '#40201a',.5); camera((0,-5.4,.1),(0,0,0),62); S.render.film_transparent=True
    o=[ball(0,0,-.12,.42,None,(1,.95,1.2))]
    for i in(-1,1): o.append(ball(i*.44,0,.3,.52,None,(1,.8,.96))); o.append(tube([(i*.5,0,.2),(i*.34,0,-.3),(0,0,-.86)],.46,None,.16))
    bpy.ops.object.select_all(action='DESELECT'); [q.select_set(True) for q in o]; bpy.context.view_layer.objects.active=o[0]; bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); o=bpy.context.object; bpy.ops.object.transform_apply(); o.data.materials.clear()
    m=o.modifiers.new('r','REMESH'); m.mode='VOXEL'; m.voxel_size=.035; bpy.ops.object.modifier_apply(modifier='r'); m=o.modifiers.new('s','SMOOTH'); m.iterations=14; bpy.ops.object.modifier_apply(modifier='s')
    if ice:
        d=o.modifiers.new('d','DECIMATE'); d.ratio=.03; put(o,mat('ice','#a9dcff',.08,trans=.55,ior=1.31,glow='#3f9dff',power=.35)); [setattr(p,'use_smooth',False) for p in o.data.polygons]; 0
        r=random.Random(4)
        for i in range(17): x=-.85+1.7*i/16; z=-.95+1.0*abs(x)+.12; h=r.uniform(.16,.5); cyl(x,-.1,z-h/2+.06,.055,h,mat('ice'),r2=0,v=7,rot=(math.pi,0,0),smooth=False)
        lamp('AREA',-3,-3,3,260,'#dff0ff',2,(math.radians(50),0,math.radians(-45))); lamp('AREA',3,-1,-2,160,'#4a7dff',2,(math.radians(110),0,math.radians(60))); lamp('AREA',1,2,3,200,'#ffffff',2,(math.radians(-40),0,0))
    else:
        put(o,mat('ember','#b3121f',.28,sss=.25,glow='#ff3a14',power=.5),True); g=mat('seam','#ffd070',glow='#ffa02c',power=9)
        for l in([(-.6,.5),(-.3,.3),(-.36,.05),(-.05,-.15),(-.08,-.45)],[(.6,.5),(.4,.22),(.12,.2),(-.05,-.15)],[(.4,.22),(.52,-.08),(.3,-.3)]): tube([(x,-.45+.32*(x*x+z*z*.6),z) for x,z in l],.014,g)
        lamp('AREA',-3,-3,3,300,'#ffe0b8',1.6,(math.radians(50),0,math.radians(-45))); lamp('AREA',3,-1,-2,140,'#ff7a2a',2,(math.radians(110),0,math.radians(60))); lamp('AREA',1,2,3,260,'#ffc070',2,(math.radians(-40),0,0))

def stag(face):
    sky('#4a3a5c',.45); camera((0,-7.4,.55),(0,0,.62),52); S.render.film_transparent=True
    fur=mat('fur','#8a4f2a',.85,bump=.5,scale=26,mix='#a5653a'); pale=mat('pale','#e2c39c',.85,bump=.4,scale=26); horn=mat('horn','#c9a877',.55,bump=.5,scale=9,mix='#8d6b45'); ink=mat('ink','#120b10',.12); oak=mat('oak','#3c2015',.45,bump=.3,scale=4,mix='#5e3621'); gold=mat('gold','#e0ab48',.25,1)
    # the shield he hangs on
    for k,m,y in((1.12,gold,.98),(1.03,oak,.88)): o=cyl(0,y,-.2,1.02*k,.16,m,rot=(math.pi/2,0,0)); o.scale=(1,1.22,1)
    ball(0,.45,-.55,.62,fur,(1,.95,1.15)); ball(0,.1,-.3,.5,fur,(1,1,1.1)); ball(0,-.02,-.7,.44,pale,(.8,.75,.95))
    ball(0,-.25,.3,.56,fur,(.92,.95,1)); ball(0,-.78,-.02,.33,fur,(.95,1.15,.8)); ball(0,-.98,-.06,.27,pale,(1.05,.85,.72)); ball(0,-1.2,.05,.13,ink,(1.25,.7,.8)); ball(-.035,-1.28,.09,.022,mat('shine','#ffffff',glow='#ffffff',power=2))
    if face=='talk': ball(0,-1.0,-.27,.17,ink,(1.05,.75,.85)); ball(0,-1.0,-.36,.12,mat('tongue','#c2455a',.5),(1,.7,.45)); ball(0,-.9,-.42,.2,pale,(1,.9,.42))
    else: ball(0,-.92,-.23,.2,pale,(1,.95,.6)); tube([(-.17,-1.13,-.17),(-.06,-1.2,-.205),(.06,-1.2,-.205),(.17,-1.13,-.16)],.013,ink)
    for s in(-1,1):
        ball(s*.7,-.05,.58,.24,fur,(1.35,.35,.62),(0,s*.45,s*.2)); ball(s*.71,-.12,.58,.16,mat('ear','#e0a08a',.8),(1.35,.3,.5),(0,s*.45,s*.2))
        if face=='blink': tube([(s*.4,-.7,.36),(s*.28,-.79,.32),(s*.16,-.77,.36)],.022,ink)
        else: ball(s*.27,-.66,.37,.155,mat('white','#fff7ea',.2)); ball(s*.25,-.775,.36,.078,ink); ball(s*.225,-.845,.395,.022,mat('shine')); ball(s*.27,-.64,.44,.168,fur,(1.05,1,.72),(.25,s*.22,0))
        ball(s*.27,-.7,.63,.12,mat('brow','#5a2f1a',.9,bump=.8,scale=30),(1.55,.5,.4),(0,s*-.28 if face=='talk' else s*.12,0))
        a=[(s*.2,-.1,.72),(s*.42,0,1.15),(s*.95,.1,1.45),(s*1.22,.05,1.95),(s*1.05,-.05,2.4)]; tube(a,.085,horn,.35)
        for p,q,t in(((s*.42,0,1.15),(s*.3,-.3,1.42),(s*.36,-.42,1.72)),((s*.8,.07,1.38),(s*.66,-.05,1.75),(s*.7,-.1,2.05)),((s*1.12,.07,1.72),(s*1.42,0,1.9),(s*1.55,-.05,2.2))): tube([p,q,t],.06,horn,.25)
        # baubles, because it is Christmas
        x,z=(s*1.42,1.62) if s<0 else (s*.7,1.12); cyl(x,-.08,z+.17,.03,.06,gold); ball(x,-.08,z,.15,mat('b%d'%s,'#c2182b' if s<0 else '#1f7a4a',.12))
    # a monocle on a chain, and a bow tie
    bpy.ops.mesh.primitive_torus_add(major_radius=.2,minor_radius=.02,location=(.265,-.85,.37),rotation=(math.pi/2,0,.1)); put(bpy.context.object,gold,True); tube([(.45,-.82,.32),(.55,-.6,0),(.5,-.5,-.4),(.3,-.5,-.62)],.011,gold)
    red=mat('bow','#a3142a',.6,bump=.3,scale=20)
    for s in(-1,1): ball(s*.25,-.55,-.78,.2,red,(1.15,.5,.8),(0,s*.25,0))
    ball(0,-.62,-.78,.09,red); lamp('AREA',-3,-4,3.5,330,'#ffd9a8',2.4,(math.radians(52),0,math.radians(-38))); lamp('AREA',3.4,-2,1,170,'#8fa6ff',2,(math.radians(80),0,math.radians(62))); lamp('POINT',0,-2.4,-2.2,140,'#ff8a34',.5); lamp('AREA',0,2.4,4,200,'#ffcf9a',2,(math.radians(-35),0,0))

{'castle':castle,'hall':hall,'yard':yard,'ember':lambda: heart(False),'ice':lambda: heart(True)}.get(WHAT,lambda: stag(WHAT[5:]))()
if FULL: WIDTH=1920 if WIDE else 640 if WHAT[:4]=='stag' else 420; SAMPLES=72 if WIDE else 64
S.render.engine='CYCLES'; c=S.cycles; c.samples=SAMPLES; c.use_denoising=True; c.max_bounces=6; c.use_adaptive_sampling=True
R=S.render; R.resolution_x=WIDTH; R.resolution_y=WIDTH*9//16 if WIDE else WIDTH*(9 if WHAT[:4]=='stag' else 8)//8; R.resolution_percentage=100; R.image_settings.file_format='PNG'; R.image_settings.color_mode='RGB' if WIDE else 'RGBA'
S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'
os.makedirs('/tmp/art',exist_ok=True); R.filepath='/tmp/art/%s.png'%WHAT; bpy.ops.render.render(write_still=True)
if FULL:
    from PIL import Image
    im=Image.open(R.filepath); name={'castle':'S9_cold','hall':'S9_cold_hall','yard':'S9_cold_yard'}.get(WHAT,'C9_cold_'+WHAT)
    if WIDE: im.convert('RGB').save(os.path.join(ART,name+'.jpg'),quality=86,optimize=True,progressive=True)
    else: im.save(os.path.join(ART,name+'.webp'),quality=88,method=6)
