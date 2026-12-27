# Makes the presenters: Cass, Panda and Logi as 3D cartoon figures, and Panda in the panda suit, photographed on nothing. Needs Python 3.13 and `pip install bpy pillow` (Blender).
#   python src/moon/figures.py                      every picture, into art/C7_moon_<who>_<face>.webp (about two minutes)
#   python src/moon/figures.py cass grin 0 480 24   one of them, to look at: who, mouth, eyes shut (1), width, samples. Goes to /tmp
import bpy, math, sys, random
from mathutils import Vector
if len(sys.argv) < 2:
    import subprocess, os, tempfile; from PIL import Image
    art=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','art'); tmp=tempfile.mkdtemp()
    for w in ('cass','panda','logi','suit'):
        for m,b in [('grin','0'),('talk','0'),('wide','0'),('grin','1')]+([('cheek','0')] if w=='cass' else []):
            subprocess.run([sys.executable,__file__,w,m,b,'600' if w=='suit' else '480','24',tmp],check=True,stdout=subprocess.DEVNULL); n=w+'_'+('shut' if b=='1' else m); im=Image.open(f'{tmp}/{w}_{m}{"_blink" if b=="1" else ""}.png'); im.save(f'{art}/C7_moon_{n}.webp',quality=84,method=6)
            if n.endswith('grin'): im.crop((150,25,450,325) if w=='suit' else (95,18,415,338)).resize((144,144),Image.LANCZOS).save(f'{art}/C7_moon_{w}_face.webp',quality=84)
    sys.exit()
who, mouth, blink = sys.argv[1], sys.argv[2], sys.argv[3]=='1'
RW=int(sys.argv[4]) if len(sys.argv)>4 else 300; S=int(sys.argv[5]) if len(sys.argv)>5 else 24
OUT=sys.argv[6] if len(sys.argv)>6 else '/tmp'; random.seed(4)
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
def lin(h): 
    v=[int(h[i:i+2],16)/255 for i in (1,3,5)]; return [c/12.92 if c<.04045 else ((c+.055)/1.055)**2.4 for c in v]+[1]
mats={}
def mat(h,rough=.5,sss=0,coat=0,metal=0,emit=0,bump=None,sheen=0):
    k=(h,rough,sss,coat,metal,emit,bump,sheen)
    if k in mats: return mats[k]
    m=bpy.data.materials.new(h); m.use_nodes=True; n=m.node_tree.nodes; b=[x for x in n if x.type=='BSDF_PRINCIPLED'][0]; I=b.inputs
    I['Base Color'].default_value=lin(h); I['Roughness'].default_value=rough; I['Metallic'].default_value=metal
    if sss: I['Subsurface Weight'].default_value=sss; I['Subsurface Radius'].default_value=(.12,.045,.025); I['Subsurface Scale'].default_value=.6
    if coat: I['Coat Weight'].default_value=coat; I['Coat Roughness'].default_value=.05 if coat>.5 else .4
    if emit: I['Emission Color'].default_value=lin(h); I['Emission Strength'].default_value=emit
    if sheen: I['Sheen Weight'].default_value=sheen; I['Sheen Roughness'].default_value=.4
    if bump:
        kind,scale,st=bump; L=m.node_tree.links; tc=n.new('ShaderNodeTexCoord'); bp=n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=st; bp.inputs['Distance'].default_value=.02
        if kind=='rib': t=n.new('ShaderNodeTexWave'); t.inputs['Scale'].default_value=scale; t.bands_direction='X'; L.new(tc.outputs['Object'],t.inputs['Vector']); L.new(t.outputs[0],bp.inputs['Height'])
        else: t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=scale; t.inputs['Detail'].default_value=4; L.new(tc.outputs['Object'],t.inputs['Vector']); L.new(t.outputs[0],bp.inputs['Height'])
        L.new(bp.outputs[0],I['Normal'])
    mats[k]=m; return m
def give(o,m): o.data.materials.clear(); o.data.materials.append(m); return o
def smooth(o):
    for p in o.data.polygons: p.use_smooth=True
    return o
def ball(x,y,z,a,b,c,m,rot=(0,0,0),fine=1):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48*fine,ring_count=32*fine,location=(x,y,z),rotation=rot); o=bpy.context.object; o.scale=(a,b,c); return give(smooth(o),m)
def tube(pts,r,m,taper=None,res=10):
    cu=bpy.data.curves.new('t','CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=res; cu.use_fill_caps=True; cu.resolution_u=16; s=cu.splines.new('NURBS'); s.points.add(len(pts)-1)
    for i,p in enumerate(pts): s.points[i].co=(*p,1); s.points[i].radius=taper[i] if taper else 1
    s.use_endpoint_u=True; s.order_u=min(4,len(pts)); o=bpy.data.objects.new('t',cu); sc.collection.objects.link(o); cu.materials.append(m); return o
def torus(x,y,z,R,r,m,rot=(0,0,0),scale=(1,1,1)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=r,major_segments=64,minor_segments=16,location=(x,y,z),rotation=rot); o=bpy.context.object; o.scale=scale; return give(smooth(o),m)
def blob(els,m,res=.05):
    mb=bpy.data.metaballs.new('b'); mb.resolution=mb.render_resolution=res; mb.threshold=.4; o=bpy.data.objects.new('b',mb); sc.collection.objects.link(o)
    for x,y,z,a,b,c in els: e=mb.elements.new(type='ELLIPSOID'); e.co=(x,y,z); e.size_x,e.size_y,e.size_z=a,b,c; e.radius=1.35; e.stiffness=2
    mb.materials.append(m); return o
def flat(pts,y,m,depth=.03,bev=.015):
    cu=bpy.data.curves.new('f','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=depth; cu.bevel_depth=bev; cu.bevel_resolution=3; s=cu.splines.new('POLY'); s.points.add(len(pts)-1); s.use_cyclic_u=True
    for i,p in enumerate(pts): s.points[i].co=(p[0],p[1],0,1)
    o=bpy.data.objects.new('f',cu); sc.collection.objects.link(o); o.rotation_euler=(math.pi/2,0,0); o.location=(0,y,0); cu.materials.append(m); return o
def melt(objs,m,vox=.045,it=8):
    # several solids into one soft one
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]; bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); o=bpy.context.object; bpy.ops.object.transform_apply(location=False,rotation=True,scale=True)
    a=o.modifiers.new('r','REMESH'); a.mode='VOXEL'; a.voxel_size=vox; a.use_smooth_shade=True; b=o.modifiers.new('s','SMOOTH'); b.factor=.6; b.iterations=it; return give(o,m)
P={ 'cass':dict(skin='#f0b592',hair='#3a2620',ends='#d79a45',eye='#6f9298',top='#24222b',mic='#9a78dc'), 'panda':dict(skin='#eeb48c',hair='#46301f',ends='#6b4a32',eye='#5a7f98',top='#d32c22',mic='#39424f'), 'logi':dict(skin='#eeb896',hair='#7b593a',ends='#e0b878',eye='#6d5540',top='#232838',mic='#e8ac2a') }
suit = who=='suit'; L=P['panda' if suit else who]
skin=mat(L['skin'],.42,.25); hair=mat(L['hair'],.36,coat=.25); hi=mat(L['ends'],.36,coat=.25); white=mat('#ffffff',.12,coat=1); ink=mat('#17121a',.3); lip=mat({'cass':'#b8434f'}.get(who,'#a85048'),.35)
# head: 1 wide, 1.12 tall, looking along -y
HX=.94; melt([ball(0,0,0,HX,.93,1.1,skin),ball(0,-.13,-.5,.66,.7,.62,skin),ball(0,-.95,-.13,.135,.17,.12,skin),ball(0,-.86,.02,.085,.12,.24,skin)],skin,.035,7)
for s in (-1,1):
    ball(s*.97,.05,-.05,.15,.1,.23,skin,(0,s*.18,0)); ball(s*1.02,-.03,-.05,.08,.06,.14,mat('#d98f70',.5,.2),(0,s*.18,0))
# eyes
def lid(X,Y,Z):
    import bmesh; o=ball(X,Y+.005,Z,.272,.212,.302,skin); bpy.context.view_layer.update(); b=bmesh.new(); b.from_mesh(o.data); k=.19 if mouth!='wide' else .27
    bmesh.ops.delete(b,geom=[v for v in b.verts if (o.matrix_world@v.co).z<Z+k-(.05 if mouth=='cheek' and X>0 else 0)],context='VERTS'); b.to_mesh(o.data); b.free()
for s in (-1,1):
    X=s*.34; Y=-.76; Z=.12; U=.07 if mouth=='wide' else 0
    if blink:
        tube([(X-.23,Y-.12,Z),(X,Y-.25,Z-.09),(X+.23,Y-.12,Z)],.035,ink)
    else:
        ball(X,Y,Z,.25,.19,.28,white); lid(X,Y,Z); ball(X-.0-s*.035,Y-.135,Z,.155,.09,.165,mat(L['eye'],.15,coat=1)); ball(X-s*.035,Y-.19,Z,.088,.05,.095,mat('#0a080c',.1,coat=1)); ball(X-s*.035-.06,Y-.245,Z+.075,.036,.016,.04,mat('#ffffff',.1,emit=1))
        tube([(X-s*.25,Y-.09,Z+.21+U*.6),(X-s*.14,Y-.18,Z+.22+U),(X,Y-.22,Z+.225+U),(X+s*.14,Y-.18,Z+.2+U),(X+s*.26,Y-.05,Z+.11)],.034 if who!='cass' else .045,ink)
        if who=='cass': tube([(X+s*.24,Y-.08,Z+.2),(X+s*.36,Y-.1,Z+.3)],.025,ink,[1,.2])
    up={'grin':.02,'talk':.03,'wide':.08,'cheek':.05}[mouth]+(.05 if s>0 and mouth in('grin','cheek') else 0)
    tube([(X-s*.22,Y-.12,Z+.46+up),(X+s*.02,Y-.14,Z+.55+up),(X+s*.28,Y+.05,Z+.4+up)],.05,hair if who!='logi' else mat('#5a4129',.5),[.8,1.15,.45])
    ball(s*.62,-.62,-.24,.2,.07,.13,mat('#ef9a80',.5,.3),(0,0,s*.75))
ball(0,-1.03,-.12,.1,.09,.085,skin)
# mouth
Z=-.5; Y=-.9
if mouth in('grin','cheek') :
    w=.34; tube([(-w,Y+.13,Z+.08),(-w*.5,Y+.0,Z-.045),(0,Y-.03,Z-.085),(w*.5,Y,Z-.03),(w,Y+.13,Z+.12)],.034,lip)
    if mouth=='grin':
        ball(0,Y+.075,Z-.02,.26,.1,.075,white)
    else: ball(.05,Y-.06,Z-.17,.125,.07,.15,mat('#ee6f80',.3,.2,coat=.6)); tube([(.05,Y-.135,Z-.1),(.05,Y-.135,Z-.2)],.01,mat('#c94d60',.4))
else:
    h=.2 if mouth=='talk' else .31; w=.27 if mouth=='talk' else .36
    ball(0,Y+.07,Z-.05,w,.125,h,mat('#5a1220',.4)); torus(0,Y+.01,Z-.05,1,.09,lip,(math.pi/2-.12,0,0),(w,h,.3)); ball(0,Y-.015,Z-.05+h*.62,w*.74,.05,h*.26,white); ball(0,Y-.02,Z-.05-h*.55,w*.6,.06,h*.36,mat('#ee6f80',.3,.2,coat=.5))
# hair, as thick strands lying on the skull: from a parting or crown down to the ends
def on(a,e,k=1.0): # a round (0 front, + to our right), e up from the ears
    return Vector((math.sin(a)*math.cos(e)*HX*k, -math.cos(a)*math.cos(e)*.93*k, math.sin(e)*1.1*k))
def cap(m,k=1.05,cut=None): 
    o=ball(0,.03,.03,HX*k,.93*k,1.1*k,mat(L['hair'],.7),fine=5); bpy.context.view_layer.update()
    import bmesh; b=bmesh.new(); b.from_mesh(o.data); dead=[v for v in b.verts if cut(o.matrix_world@v.co)]; bmesh.ops.delete(b,geom=dead,context='VERTS'); b.to_mesh(o.data); b.free(); return o
def lock(pts,r,m,t=None): return tube([tuple(p) for p in pts],r,m,t,6)
if who=='panda':
    cap(hair,1.06,lambda p:p.z<.42-max(0,p.y)*1.3 and p.y<.55 or p.z<-.5)
    for i in range(54): # the back and sides, short
        a=random.uniform(.95,2*math.pi-.95); e=random.uniform(.05,.9); p=on(a,e,1.07); q=on(a+random.uniform(-.12,.12),max(-.25,e-.75),1.06); mid=on(a,e-.35,1.14); lock([p,mid,q],.1,random.choice([hair,hair,hi]),[.7,1,.25])
    crown=Vector((.1,.35,1.12))
    for i in range(30): # the fringe: choppy, falling forward to just above the eyebrows
        a=-1.15+2.3*i/29+random.uniform(-.05,.05); e=.52+random.uniform(-.09,.1)-abs(a)*.32; q=on(a,e,1.1); m1=on(a*.8,1.12,1.16); m2=on(a*.95,.82,1.17); lock([crown+Vector((a*.12,0,0)),m1,m2,q],.115,random.choice([hair,hair,hair,hi]),[.6,1,1,.18])
    for i in range(5): a=random.uniform(-1,1); lock([on(a,1.25,1.0),on(a,1.3,1.13),on(a+.7,1.1,1.2)],.07,hair,[1,.8,.15])
if who=='cass':
    cap(hair,1.05,lambda p:p.z<.7-.95*max(0,p.y+.62) or p.z<-.62)
    part=Vector((.12,-.45,1.03)); tie=Vector((-.5,.95,.12))
    for s in (-1,1):
        for i in range(24): # combed back from the parting to the tie
            t=i/23; st=part+Vector((s*.03,t*.75,0.02-.05*t)); a=s*(.62+.75*t); m1=on(a*.62,.95-.12*t,1.09); m2=on(a+s*.45,.42-.3*t if t<.5 else .3-.2*t,1.1); en=tie if s<0 else on(math.pi*.92,-.05,1.05); lock([st,m1,m2,(m2+en)/2+Vector((0,.25,0)),en],.125,random.choice([hair,hair,mat('#4c3329',.36,coat=.25)]),[.5,1,1,.9,.6])
    for i in range(16): # the tail: curls, dark at the top and golden at the ends
        t=i/15; c=Vector((-1.12-.18*math.sin(t*3.1)+random.uniform(-.13,.13),.32+random.uniform(-.22,.12),.12-t*1.55)); m=mat(['#4c3329','#7a5230','#b07a3c','#d79a45','#e6b25e'][min(4,int(t*5))],.34,coat=.3); R=.22-.05*t; pts=[c+Vector((math.cos(u*.9+i)*R*(1-u*.04),math.sin(u*.9+i)*R*.9-.02*u,.2-u*.055)) for u in range(9)]; lock(pts,.075,m,[.4]+[1]*7+[.3])
    for s in (-1,1): lock([on(s*.8,.55,1.06),on(s*1.18,.15,1.13),on(s*1.25,-.3,1.14),on(s*1.12,-.52,1.2)],.035,hi,[1,1,.8,.3])
if who=='logi':
    cap(hair,1.05,lambda p:p.z<.72-.95*max(0,p.y+.62) or p.z<-.7); melt([ball(0,.5,-.45,1.08,.42,1.0,hair),ball(-.5,.4,-1.1,.5,.3,.75,hair),ball(.5,.4,-1.1,.5,.3,.75,hair)],mat('#6d4e33',.45)); part=Vector((0,-.5,1.02)); cols=['#7b593a','#7b593a','#8f6a44','#b98e58','#e0b878']
    for s in (-1,1):
        for i in range(40): # long and straight from the middle parting
            t=i/39; b=-.55+t*1.35; st=Vector((s*.02,-.55+t*1.2,1.06-.35*(t-.45)**2)); m1=Vector((s*(.68+.03*random.random()),-.66+t*1.2,.74)); m2=Vector((s*(1.08+.05*random.random()),-.42+t*1.05,.0)); m3=Vector((s*(1.13+.12*random.random()),-.42+t*.95,-.85)); en=Vector((s*(.98+.2*random.random()),-.42+t*.9,-1.62-random.random()*.25))
            lock([st,m1,m2,m3,en],.125,mat(random.choice(cols[:3]),.34,coat=.3),[.5,1,1,1,.35]); 
            if i%2==0: lock([m2+Vector((s*.05,-.03,-.35)),m3+Vector((s*.05,-.03,0)),en+Vector((s*.03,-.03,-.05))],.075,mat(random.choice(cols[3:]),.34,coat=.3),[.2,1,.35])
    for s in (-1,1): # the moustache
        for k in range(4): tube([(s*.02,-1.0,-.27-.02*k),(s*.2,-.99+.02*k,-.29-.03*k),(s*.4,-.82,-.4-.02*k)],.05,mat('#6a4a2e',.5),[.8,1,.2])
    ball(0,-.13,-.47,.7,.735,.6,mat('#d9a583',.7,.2)) # stubble, only just there
# glasses
if who=='cass':
    fr=mat('#7a4218',.15,coat=1)
    for s in (-1,1): torus(s*.37,-1.02,.1,.33,.042,fr,(math.pi/2,0,0),(1,1.02,1)); tube([(s*.7,-1.0,.16),(s*.97,-.6,.14),(s*1.02,-.05,.08)],.03,fr)
    for s in (-1,1):
        for k in range(9): u=k*.698+.2; ball(s*.37+math.cos(u)*.335,-1.055,.1+math.sin(u)*.34,.03,.02,.03,mat('#e0a050',.15,coat=1))
    tube([(-.06,-1.03,.14),(0,-1.06,.2),(.06,-1.03,.14)],.034,fr)
if who=='logi':
    fr=mat('#12151f',.15,coat=1)
    for s in (-1,1):
        c=[(s*.08,.36),(s*.68,.38),(s*.64,-.14),(s*.2,-.2)]; pts=[]
        for i in range(4):
            a,b=c[i],c[(i+1)%4]
            for u in (.12,.5,.88): pts.append((a[0]+(b[0]-a[0])*u,-1.02,a[1]+(b[1]-a[1])*u))
        cu=tube(pts,.048,fr); cu.data.splines[0].use_cyclic_u=True; cu.data.splines[0].use_endpoint_u=False; tube([(s*.68,-1.0,.3),(s*.98,-.6,.22),(s*1.02,-.05,.1)],.035,fr)
    tube([(-.12,-1.03,.27),(0,-1.06,.32),(.12,-1.03,.27)],.045,fr)
if who=='cass':
    g=mat('#ffc93c',.25,metal=.35,emit=.15)
    for s in (-1,1): star=[(math.sin(k*math.pi/5)*(.13 if k%2==0 else .058)+s*1.04,math.cos(k*math.pi/5)*(.13 if k%2==0 else .058)-.42) for k in range(10)]; flat(star,-.12,g,.02,.012); tube([(s*1.02,-.1,-.2),(s*1.04,-.12,-.32)],.012,g)
# body
before=set(sc.objects)
if not suit:
    top=mat(L['top'],.75 if who!='panda' else .7,bump=('rib',9,.9) if who=='cass' else ('noise',60,.12),sheen=.3); tube([(0,.12,-.8),(0,.12,-1.6)],.36,skin)
    parts=[ball(0,.18,-2.75,1.1,.64,1.25,top)]+[ball(s*.72,.18,-2.1,.45,.42,.4,top) for s in (-1,1)]+[tube([(-.85,.2,-2.05),(-1.2,.1,-2.7),(-1.25,.0,-3.7)],.34,top)]
    if who=='cass': 
        for k in range(3): torus(0,.13,-1.5-.07*k,.42+.03*k,.075,top,(.12,0,0),(1,.95,1))
    if who=='panda': torus(0,.1,-1.6,.47,.06,mat('#b32018',.7),(.22,0,0),(1.05,.98,1))
    arm=[(.85,.15,-2.05),(1.35,-.25,-2.75),(1.05,-.95,-2.85),(.52,-1.12,-2.25)]
    if who=='panda':
        melt(parts+[tube(arm[:2]+[(1.32,-.4,-2.72)],.36,top)],top,.05,6); tube([(1.32,-.3,-2.74),(1.08,-.92,-2.8),(.52,-1.12,-2.22)],.2,skin); torus(.72,-1.09,-2.42,.2,.055,mat('#f5f5f5',.4),(.4,.9,.3)); ball(.83,-1.3,-2.4,.13,.06,.13,mat('#1c1f26',.15,coat=1),(.2,.3,.3))
    else: melt(parts+[tube(arm,.31,top,[1.1,1.05,.95,.8])],top,.05,6)
    if who=='logi':
        flat([(-.42,-1.5),(.42,-1.5),(.2,-3.9),(-.2,-3.9)],-.52,mat('#f7f7fb',.6),.02,.03); ball(0,.0,-1.75,.5,.5,.4,mat('#f7f7fb',.6))
        for s in (-1,1): flat([(0,-1.72),(s*.4,-1.38),(s*.52,-1.62),(s*.3,-2.0)],-.56,mat('#ffffff',.55),.03,.03); flat([(s*.5,-1.55),(s*.9,-2.0),(s*.72,-2.5),(s*.86,-2.58),(s*.12,-3.7),(s*.24,-2.6)],-.6,mat('#30374c',.6,sheen=.4),.03,.03)
        t=mat('#13734a',.35,coat=.4); flat([(-.14,-1.72),(.14,-1.72),(.09,-1.98),(-.09,-1.98)],-.68,t,.05,.05); flat([(-.09,-2.0),(.09,-2.0),(.22,-3.6),(0,-3.9),(-.22,-3.6)],-.66,t,.02,.04)
    hx,hy,hz=.45,-1.2,-2.05
else:
    # the full panda suit, hood up: a big soft head with ears round the face, white tummy, black arms
    wf=mat('#f7f4ee',.95,sheen=1,bump=('noise',38,.55)); bf=mat('#1c1a22',.95,sheen=.7,bump=('noise',38,.55)); pink=mat('#f3a3b0',.9,sheen=.6)
    import bmesh
    o=ball(0,.18,.12,1.42,1.2,1.42,wf,fine=5); bpy.context.view_layer.update(); b=bmesh.new(); b.from_mesh(o.data); bmesh.ops.delete(b,geom=[v for v in b.verts if (lambda p:p.y<0 and (p.x/.86)**2+((p.z+.05)/.88)**2<1)(o.matrix_world@v.co)],context='VERTS'); b.to_mesh(o.data); b.free()
    ring=[]
    for k in range(40): u=k*math.pi/20; x=.87*math.cos(u); z=-.05+.89*math.sin(u); ring.append((x,.18-1.2*math.sqrt(max(0,1-(x/1.42)**2-((z-.12)/1.42)**2))+.02,z))
    q=tube(ring,.13,wf); q.data.splines[0].use_endpoint_u=False; q.data.splines[0].use_cyclic_u=True
    [ (ball(s*1.0,.1,1.22,.42,.26,.42,bf), ball(s*1.0,-.1,1.22,.25,.12,.25,pink)) for s in (-1,1) ]
    for s in (-1,1): ball(s*.5,-.72,1.12,.23,.12,.28,bf,(.7,0,s*.5)); ball(s*.47,-.8,1.17,.07,.07,.08,white)
    ball(0,-.88,.96,.11,.08,.08,bf)
    for i in range(6): a=(i-2.5)*.2; lock([on(a,.75,1.02),on(a,.66,1.1),on(a*1.1,.46-abs(a)*.12,1.07)],.1,hair,[.8,1,.2])
    ball(0,.2,-2.85,1.5,1.05,1.45,wf); ball(0,.2,-1.75,1.3,.85,.55,bf); ball(0,-.75,-3.0,.85,.2,.9,mat('#fffdf8',.95,sheen=1,bump=('noise',38,.4)))
    # both arms in the air
    for s in (-1,1): tube([(s*1.05,.1,-1.85),(s*1.75,-.15,-1.6),(s*2.0,-.35,-.75)],.42,bf,[1,1,1]); ball(s*2.02,-.4,-.5,.47,.42,.48,bf); ball(s*2.02,-.76,-.55,.2,.1,.19,pink); [ball(s*2.02+k*.2,-.72,-.24+(.06 if k==0 else 0),.08,.07,.09,pink) for k in(-1,0,1)]
if not suit:
    # the hand and microphone
    for k in range(4): tube([(hx-.17,hy-.12,hz-.28+.135*k),(hx+.02,hy-.24,hz-.28+.135*k),(hx+.2,hy-.08,hz-.28+.135*k)],.085,skin)
    ball(hx+.1,hy+.1,hz-.08,.22,.17,.29,skin); tube([(hx+.2,hy-.02,hz+.15),(hx+.06,hy-.2,hz+.25),(hx-.1,hy-.2,hz+.24)],.085,skin)
    d=Vector((-.28,-.02,1)).normalized(); base=Vector((hx,hy-.05,hz)); tube([tuple(base-d*.62),tuple(base+d*.45)],.1,mat('#20232c',.3,coat=.5)); hd=base+d*.68; ball(*hd,.25,.25,.27,mat(L['mic'],.3,metal=.35,bump=('noise',22,.8)),(0,-.27,0)); q=torus(*(base+d*.5),.15,.035,mat('#dfe3ea',.2,metal=1),(0,-.27,0))
if not suit:
    for o in set(sc.objects)-before: o.location.z+=.24
# light: warm key from the left, cool fill, a bright rim
def area(loc,size,power,col,at=(0,0,-.8)):
    l=bpy.data.lights.new('a','AREA'); l.size=size; l.energy=power; l.specular_factor=.12 if loc[1]>0 else 1; l.color=col; o=bpy.data.objects.new('a',l); sc.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(at)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
area((-4,-6,4.5),3.2,620,(1,.93,.84)); area((5,-5,.5),4,210,(.75,.84,1)); area((3.5,4,4),3.5,260,(.8,.86,1)); area((-4,3.5,2),2,330,(1,.8,.9))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.62,.68,.9,1); w.node_tree.nodes['Background'].inputs[1].default_value=.42
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co; cam.type='PERSP'; cam.lens=85
cx,top,bot=(-.1,1.42,-3.1) if not suit else (0,1.95,-3.6)
H=top-bot; W=H*300/380*(1 if not suit else 1.3); dist=13; cam.sensor_fit='VERTICAL'; cam.sensor_height=24; cam.lens=24*dist/H*1.0; co.location=(cx,-dist,(top+bot)/2+.25); co.rotation_euler=(Vector((cx,0,(top+bot)/2))-co.location).to_track_quat('-Z','Y').to_euler()
r=sc.render; r.engine='CYCLES'; r.resolution_x=RW; r.resolution_y=round(RW*380/300) if not suit else round(RW*380/390); r.film_transparent=True; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'; sc.cycles.samples=S; sc.cycles.use_denoising=True; sc.cycles.max_bounces=5; sc.view_settings.view_transform='Standard'; r.threads_mode='AUTO'
r.filepath=f'{OUT}/{who}_{mouth}{"_blink" if blink else ""}.png'; bpy.ops.render.render(write_still=True)
