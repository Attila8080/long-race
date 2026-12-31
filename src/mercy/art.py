# Makes Snow Mercy's targets, creatures and blasters: 3D models like vinyl toys, photographed one at a time with nothing behind them.
# Needs Python 3.13 and `pip install bpy pillow` (Blender).
#   python src/mercy/art.py                 every one, into art/ as B2_mercy_<name>.webp (several minutes)
#   python src/mercy/art.py zombie0 300 12  one of them to look at, with its height and samples. Goes to /tmp/art
# Pictures from anywhere else can replace any of them under the same name.
import sys, os, math, random, subprocess
ALL='duck gold bull balloon star chest ball parcel gift saucer mother zombie0 zombie1 zombie2 zombie3 zombie4 brute alien0 alien1 alien2 alien3 bandit0 bandit1 bandit2 bandit3 sheriff pirate0 pirate1 pirate2 pirate3 captain robot0 robot1 robot2 boss popper blizzard flurry icicle snowball crate barrel'.split()
HERE=os.path.dirname(os.path.abspath(__file__)); ART=os.path.join(HERE,'..','..','art')
if len(sys.argv)<2:
    for w in ALL: subprocess.run([sys.executable,__file__,w,'full'],check=True)
    sys.exit()
import bpy
from mathutils import Vector
WHAT=sys.argv[1]; FULL=sys.argv[2:3]==['full']; TALL={'mother':420,'boss':900,'brute':520,'captain':480,'alien3':420}.get(WHAT,360); PX=TALL if FULL else int(sys.argv[2]) if len(sys.argv)>2 else 300; SAMPLES=28 if FULL else int(sys.argv[3]) if len(sys.argv)>3 else 14
random.seed(5); bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; PI=math.pi

def rgb(h): return tuple((x/12.92 if x<=.04045 else((x+.055)/1.055)**2.4) for x in (int(h[i:i+2],16)/255 for i in(1,3,5)))+(1,)
mats={}
def mat(col,rough=.38,metal=0,glow=0,trans=0,sss=0,coat=.35):
    k=(col,rough,metal,glow,trans)
    if k in mats: return mats[k]
    m=bpy.data.materials.new('m'); m.use_nodes=True; b=m.node_tree.nodes.get('Principled BSDF')
    if not b: n=m.node_tree.nodes; n.clear(); b=n.new('ShaderNodeBsdfPrincipled'); o=n.new('ShaderNodeOutputMaterial'); m.node_tree.links.new(b.outputs[0],o.inputs[0])
    i=b.inputs; i['Base Color'].default_value=rgb(col); i['Roughness'].default_value=rough; i['Metallic'].default_value=metal; i['Coat Weight'].default_value=coat; i['Coat Roughness'].default_value=.15
    if trans: i['Transmission Weight'].default_value=trans
    if sss: i['Subsurface Weight'].default_value=sss; i['Subsurface Radius'].default_value=(.2,.1,.05)
    if glow: i['Emission Color'].default_value=rgb(col); i['Emission Strength'].default_value=glow
    mats[k]=m; return m
M=lambda c,**k: c if not isinstance(c,str) else mat(c,**k)
def fin(m,smooth=True,bevel=0,sub=0):
    o=bpy.context.object; o.data.materials.append(M(m))
    if bevel: x=o.modifiers.new('b','BEVEL'); x.width=bevel; x.segments=4
    if sub: x=o.modifiers.new('s','SUBSURF'); x.levels=x.render_levels=sub
    if smooth: [setattr(p,'use_smooth',True) for p in o.data.polygons]
    return o
def ball(x,y,z,r,m,sc=(1,1,1),rot=(0,0,0)): bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=28,radius=r,location=(x,y,z),rotation=rot); o=fin(m); o.scale=sc; return o
def box(x,y,z,a,b,c,m,bevel=.05,rot=(0,0,0)): bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z),rotation=rot); o=bpy.context.object; o.scale=(a,b,c); bpy.ops.object.transform_apply(location=False,rotation=False); return fin(m,False,min(bevel,min(a,b,c)*.45))
def cone(x,y,z,r,h,m,r2=None,rot=(0,0,0),v=48,bevel=.03): bpy.ops.mesh.primitive_cone_add(vertices=v,radius1=r,radius2=r if r2 is None else r2,depth=h,location=(x,y,z),rotation=rot); o=fin(m,False,bevel); [setattr(p,'use_smooth',len(p.vertices)<5) for p in o.data.polygons]; return o
def ring(x,y,z,R,r,m,rot=(0,0,0)): bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=r,major_segments=64,minor_segments=20,location=(x,y,z),rotation=rot); return fin(m)
def tube(pts,r,m,ends=None):
    c=bpy.data.curves.new('t','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=8; c.use_fill_caps=True; s=c.splines.new('NURBS'); s.points.add(len(pts)-1); s.use_endpoint_u=True; s.order_u=min(4,len(pts)); s.resolution_u=16
    for i,p in enumerate(pts): s.points[i].co=(*p,1); s.points[i].radius=1+(ends-1)*i/(len(pts)-1) if ends else 1
    o=bpy.data.objects.new('t',c); S.collection.objects.link(o); c.materials.append(M(m)); return o
def star5(x,y,z,R,r,d,m,n=5,rot=0):
    v=[]; k=n*2
    for s in(-1,1): v+=[(math.sin(PI*i/n+rot)*(R if i%2==0 else r),s*d,math.cos(PI*i/n+rot)*(R if i%2==0 else r)) for i in range(k)]
    v+=[(0,-d*2.4,0),(0,d*2.4,0)]; f=[]
    for i in range(k): j=(i+1)%k; f+=[(i,j,2*k),(k+j,k+i,2*k+1),(j,i,k+i,k+j)]
    me=bpy.data.meshes.new('s'); me.from_pydata(v,[],f); o=bpy.data.objects.new('s',me); o.location=(x,y,z); S.collection.objects.link(o); bpy.context.view_layer.objects.active=o; me.materials.append(M(m)); b=o.modifiers.new('b','BEVEL'); b.width=.03; b.segments=3; return o
F=(PI/2,0,0) # a disc that faces the camera

# ---------- parts of a creature. It stands on z=0, two and a bit tall, and looks towards -y ----------
INK=lambda: mat('#120c18',.15); WHITE='#fdfbf4'
def eye(x,y,z,r,look=(0,-.1),iris='#120c18',lid=None,k=.5,white=WHITE,half=.35):
    ball(x,y,z,r,mat(white,.12)); d=Vector((look[0],-1,look[1])).normalized(); p=Vector((x,y,z))+d*r*(1-k*.42); ball(*p,r*k,mat(iris,.1),(1,.5,1)); q=p+d*r*.12; ball(*(q+Vector((0,-r*.05,0))),r*k*.55,INK(),(1,.5,1)); ball(p.x-r*k*.3,p.y-r*.32,p.z+r*k*.35,r*.13,mat('#ffffff',.1,glow=.6))
    if lid:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=24,radius=r*1.09,location=(x,y,z)); o=bpy.context.object
        import bmesh; b=bmesh.new(); b.from_mesh(o.data); bmesh.ops.delete(b,geom=[v for v in b.verts if v.co.z<r*half],context='VERTS'); b.to_mesh(o.data); b.free(); fin(lid); m=o.modifiers.new('s','SOLIDIFY'); m.thickness=r*.08
def grin(y,z,w,m=None,d=.12,r=.022): tube([(-w,y+.05,z+d),(-w*.5,y,z),(w*.5,y,z),(w,y+.05,z+d)],r,m or INK())
def mouth(y,z,w,h,teeth=2,col='#4a1026',tooth='#fff6d8'):
    ball(0,y,z,1,mat(col,.3),(w,.07,h))
    for i in range(teeth): x=(i-(teeth-1)/2)*w*1.5/max(1,teeth); box(x,y-.06,z+h*.55*(1 if i%2==0 else -1),w*.3,.05,h*.55,mat(tooth,.3),.02)
def santa(z,r,lean=.25,y=0,x=0):
    red=mat('#d8202c',.6); ring(x,y,z,r*.98,r*.2,mat('#ffffff',.9)); tube([(x,y,z),(x+.02,y,z+r*.7),(x+r*.45*lean*4,y,z+r*1.35),(x+r*1.15*lean*4,y-.05,z+r*.95)],r*.9,red,.18); ball(x+r*1.2*lean*4,y-.06,z+r*.85,r*.27,mat('#ffffff',.9))
def arm(x,z,to,r,m,hand=None,hr=1.35): s=1 if x>0 else -1; tube([(x*.7,0,z),(x*1.15,-.05,z-.02),to],r,m); ball(to[0],to[1],to[2],r*hr,hand or m)
def legs(m,shoe,w=.24,h=.35,r=.15):
    for s in(-1,1): tube([(s*w,0,h+.1),(s*w,0,.08)],r,m); ball(s*w,-.08,.09,r*1.25,shoe,(1,1.45,.7))
def body(m,z=.8,w=.46,h=.55,d=.38): return ball(0,0,z,1,m,(w,d,h))
def band(z,w,d,m,r=.045): o=ring(0,0,z,1,r/w,m); o.scale=(w,d,w); return o

def zombie(skin='#7fbf5a',shirt='#6a4a8a',trousers='#3b3f5c',head=.52,reach=1.0,wide=1.0,z=1.5,big=0):
    sk=mat(skin,.45,sss=.1); dk=mat('#4d7a3a',.5); legs(mat(trousers,.7),mat('#2a2230',.5),.25*wide,.4,.16*(1+big*.3)); body(mat(shirt,.75),.82,.5*wide,.52,.4*wide)
    for s in(-1,1): h=(s*.72*wide,-.75,1.02+.12*s) if reach else (s*.8*wide,-.1,.55); tube([(s*.36*wide,0,1.08),(s*.62*wide,-.25,1.08),h],.13*(1+big*.35),mat(shirt,.75)); tube([Vector(h)*.92+Vector((0,0,.09)),h],.105*(1+big*.35),sk); ball(h[0],h[1]-.05,h[2],.17*(1+big*.4),sk); [tube([(h[0]+i*.09,h[1]-.1,h[2]+.02),(h[0]+i*.12,h[1]-.2,h[2]-.13)],.05,sk) for i in(-1,0,1)]
    ball(0,-.02,z,head,sk,(1.03,.92,.98)); [ball(s*head*1.0,0,z-.02,.13,sk,(.6,.8,1)) for s in(-1,1)]
    eye(-.2*head/.52,-.4*head/.52,z+.1,.185*head/.52,(.12,-.05),'#d8a020',sk,.42,half=.3); eye(.2*head/.52,-.4*head/.52,z+.06,.14*head/.52,(-.15,.05),'#d8a020',None,.45); ball(0,-.5*head/.52,z-.06,.07,dk,(1,.8,.8))
    mouth(-.44*head/.52,z-.25*head/.52,.2,.1,3); [box(.3*head/.52+i*.045,-.36*head/.52,z+.33*head/.52-i*.03,.016,.03,.1,INK(),.005,(0,.5,0)) for i in(-1,0,1)]
def hair(z,c='#3a3348',n=9,r=.045): [tube([(math.sin(i*2.4)*.16,-.05+math.cos(i*2.4)*.12,z),(math.sin(i*2.4)*.3,-.08+math.cos(i*2.4)*.2,z+.2+.05*(i%3))],r,mat(c,.8),.3) for i in range(n)]
def fuzzy(c,cream,z=1.5,r=.5,ears='round',muzzle=True,mask=None,nose='#1a1218',sad=False,inner='#ffc9b0'):
    f=mat(c,.7,sss=.05,coat=.1); ball(0,0,z,r,f,(1.06,.92,.94))
    for s in(-1,1):
        if ears=='round': ball(s*.38,.03,z+.4,.17,f,(1,.6,1)); ball(s*.38,-.05,z+.4,.1,mat(inner,.7),(1,.5,1))
        elif ears=='point': o=cone(s*.33,.02,z+.5,.2,.48,f,.03,(0,s*.3,0)); cone(s*.33,-.1,z+.47,.11,.32,mat(inner,.7),.01,(0,s*.3,0))
        elif ears=='flop': ball(s*.5,.0,z+.08,.17,mat('#7a4a2a',.8),(.65,.7,1.7),(0,-s*.25,0))
    if mask: [ball(s*.2,-.3,z+.08,.22,mat(mask,.8),(1.15,.75,.8),(0,s*.35,0)) for s in(-1,1)]
    if muzzle: ball(0,-.38,z-.15,.23,mat(cream,.7),(1.15,.85,.78)); ball(0,-.59,z-.05,.075,mat(nose,.15),(1.25,.8,.85)); tube([(-.13,-.55,z-.22),(-.05,-.59,z-.25),(0,-.6,z-.2),(.05,-.59,z-.25),(.13,-.55,z-.22)],.016,INK())
    [eye(s*.19,-.4,z+.09,.115,(-s*.08,-.05),'#241018',None,.62) for s in(-1,1)]
def cowboy(z,c='#8a5a30',r=.42,b='#3a2418'): o=ring(0,0,z,.5,.16,mat(c,.7)); o.scale=(1.35,1.05,.35); ball(0,0,z+.13,r*.86,mat(c,.7),(1,.85,.95)); band(z+.06,r*.86,r*.76,mat(b,.5),.05)
def scarf(z,c,w=.42,d=.36): m=mat(c,.75); band(z,w,d,m,.09); o=cone(0,-d-.02,z-.17,.24,.05,m,.24,F,3,.02); o.scale=(1,1,1); o.rotation_euler=(PI/2,PI,0)
def eyemask(z,c='#241c30'): m=mat(c,.6); [ball(s*.2,-.345,z,.2,m,(1.15,.6,.8)) for s in(-1,1)]; ball(0,-.38,z,.12,m,(1,.6,.7)); band(z,.5,.43,m,.05)
def bandit(c,cream,ears,cl,neck,hat,mask=None):
    legs(mat('#4a5a86',.75),mat('#6a3a1c',.4)); body(mat(cl,.75),.82,.45,.52); band(.55,.44,.38,mat('#5a3218',.5),.05); box(0,-.4,.55,.16,.05,.13,mat('#ffc44a',.2,1),.02)
    for s in(-1,1): arm(s*.4,1.02,(s*.78,-.2,1.42),.12,mat(cl,.75),mat(c,.7),1.3)
    fuzzy(c,cream,1.52,.48,ears,mask=mask); eyemask(1.61); [eye(s*.19,-.44,1.61,.11,(-s*.1,-.12),'#241018',None,.62) for s in(-1,1)]; scarf(1.13,neck); cowboy(1.93,hat)
def skeleton(tall=1.0,wide=1.0,coat='#7a2230',z=1.5,hr=.46):
    bone=mat('#f6efdb',.4,sss=.05); legs(mat('#33405e',.8),mat('#241a22',.35),.2*wide,.4*tall,.11); ball(0,0,.62*tall,.3,mat('#33405e',.8),(1.1*wide,.85,.8)); tube([(0,0,.6*tall),(0,0,1.2*tall)],.08,bone)
    [band((.78+i*.13)*tall,(.3+.025*i)*wide,.24+.02*i,bone,.042) for i in range(3)]; o=body(mat(coat,.75),.92*tall,.42*wide,.4*tall,.3); o.location.y=.12
    for s in(-1,1): tube([(s*.34*wide,.05,1.12*tall),(s*.62*wide,-.05,1.0*tall),(s*.72*wide,-.2,1.32*tall)],.1,mat(coat,.75)); ball(s*.73*wide,-.22,1.4*tall,.12,bone); [tube([(s*.73*wide+i*.06,-.24,1.45*tall),(s*.73*wide+i*.09,-.26,1.58*tall)],.03,bone) for i in(-1,0,1)]
    ball(0,0,z,hr,bone,(1.04,.95,.92)); box(0,-.13,z-.38,.46,.42,.26,bone,.12); [ball(s*.18,-.37,z+.03,.15,mat('#1a1420',.6),(1,.5,1.08)) for s in(-1,1)]; [ball(s*.18,-.45,z+.03,.05,mat('#8ff0ff',.2,glow=5)) for s in(-1,1)]; cone(0,-.45,z-.12,.05,.06,mat('#1a1420',.6),.01,F,3)
    box(0,-.345,z-.3,.4,.04,.05,mat('#1a1420',.6),.01); [box(i*.075,-.36,z-.3,.055,.04,.12,mat('#fffdf2',.25),.02) for i in(-2,-1,0,1,2)]
def tricorn(z,k=1,c='#20243a',gold='#ffc44a'):
    m=mat(c,.7); ball(0,0,z+.1*k,.4*k,m,(1,.9,.8)); o=ring(0,0,z+.06*k,.46*k,.17*k,m); o.scale=(1.25,.95,.55); [ball(s*.42*k,-.12*k,z+.2*k,.26*k,m,(.9,.35,.75),(0,s*.5,0)) for s in(-1,1)]; ball(0,-.38*k,z+.24*k,.34*k,m,(1.1,.3,.9)); tube([(-.62*k,-.32*k,z+.18*k),(-.3*k,-.5*k,z+.48*k),(.3*k,-.5*k,z+.48*k),(.62*k,-.32*k,z+.18*k)],.03*k,mat(gold,.25,1)); ball(0,-.5*k,z+.26*k,.1*k,mat('#f6efdb',.4),(1,.4,.9)); [ball(s*.036*k,-.54*k,z+.27*k,.026*k,INK()) for s in(-1,1)]; box(0,-.5*k,z+.17*k,.09*k,.03,.05*k,mat('#f6efdb',.4),.01)
def bandana(z,c,r=.48): 
    ball(0,.02,z,r,mat(c,.75),(1.02,.96,.62)); band(z+.0,r*1.0,r*.93,mat('#ffffff',.8),.045); [tube([(.46,.05,z),(.62,.0,z-.1-i*.1),(.7+.04*i,-.05,z-.25-i*.12)],.06,mat(c,.75),.4) for i in(0,1)]
METAL=lambda c,r=.28: mat(c,r,.75)
def bolt(x,y,z,r=.05): ball(x,y,z,r,METAL('#ffd98a'),(1,.6,1))
def alien(skin,z=1.2,r=.55,eyes=2,legsn=2,belly='#e8ffd0',tall=1.0,ant=2):
    sk=mat(skin,.25,sss=.15); 
    for i in range(legsn): a=(i-(legsn-1)/2)*.34; tube([(a*.7,0,.5*tall),(a*1.2,-.03,.25),(a*1.35,-.05,.09)],.1,sk); ball(a*1.4,-.13,.08,.14,sk,(1.1,1.4,.6))
    ball(0,0,.72*tall,1,sk,(.38,.33,.42*tall)); ball(0,-.17,.68*tall,1,mat(belly,.4),(.25,.2,.29*tall))
    for s in(-1,1): tube([(s*.3,0,.85*tall),(s*.6,-.1,.8*tall),(s*.68,-.25,1.08*tall)],.075,sk); ball(s*.68,-.27,1.14*tall,.12,sk); [ball(s*.68+i*.1,-.3,1.27*tall-abs(i)*.03,.055,sk) for i in(-1,0,1)]
    ball(0,0,z,r,sk,(1.12,.9,.86))
    for i in range(ant): a=(i-(ant-1)/2)*.5; tube([(a*.6,0,z+r*.7),(a*1.1,0,z+r*1.05),(a*1.5,-.04,z+r*1.3)],.032,sk); ball(a*1.5,-.04,z+r*1.36,.085,mat('#ffe04a',.2,glow=2))
    if eyes==1: eye(0,-r*.72,z+.06,r*.5,(0,-.05),'#ff7a2a',sk,.52,half=.5); mouth(-r*.8,z-r*.5,.17,.055,2)
    elif eyes==3: [eye((i-1)*.3,-r*.72-(.05 if i==1 else 0),z+(.16 if i==1 else .04),.15,(-(i-1)*.1,-.05),'#7a3aff',None,.55) for i in range(3)]; mouth(-r*.84,z-r*.42,.22,.08,3)
    else: [eye(s*.23,-r*.7,z+.06,.2,(-s*.1,-.05),'#ff4a8a',sk,.55,half=.55) for s in(-1,1)]; grin(-r*.88,z-r*.5,.17)
def saucer(R=1.0,big=False):
    m=METAL('#b9c4e6',.22); o=ball(0,0,.42*R,R,m,(1,1,.27)); ring(0,0,.42*R,R*.98,R*.06,METAL('#ff5a6a',.3)); ball(0,0,.3*R,R*.62,METAL('#7a86b8',.3),(1,1,.42))
    n=14 if big else 10; [ball(math.sin(i*2*PI/n)*R*.8,-math.cos(i*2*PI/n)*R*.8,.55*R,R*.065,mat(['#ffe04a','#6affc8'][i%2],.2,glow=6)) for i in range(n)]
    ball(0,0,.62*R,R*.5,mat('#9fe8ff',.03,trans=.0,coat=1) if False else mat('#bff4ff',.02,trans=.96),(1,1,.95)); ring(0,0,.62*R,R*.5,R*.045,METAL('#ffc44a',.25))
    sk=mat('#8ee04a',.3); 
    for k,x in enumerate([-.18,.18] if big else [0]): q=R*(.2 if big else .25); ball(x*R,-.05*R,.8*R,q,sk,(1.05,.9,.95)); [ball(x*R+s*q*.42,-.05*R-q*.75,.84*R,q*.34,mat('#ffffff',.1)) for s in(-1,1)]; [ball(x*R+s*q*.4,-.05*R-q*1.02,.83*R,q*.17,INK()) for s in(-1,1)]
def robot(c,c2,head='box',z=1.5):
    m=METAL(c,.3); n=METAL(c2,.3); g=METAL('#ffc44a',.25); [box(s*.24,-.05,.1,.3,.46,.2,n,.06) for s in(-1,1)]; [cone(s*.24,0,.3,.09,.3,g) for s in(-1,1)]; box(0,0,.8,.86,.62,.8,m,.12); box(0,-.32,.82,.52,.06,.42,n,.04); [ball(-.15+i*.15,-.37,.9,.05,mat(['#ff5a5a','#ffe04a','#6aff9a'][i],.2,glow=3)) for i in range(3)]; cone(0,-.36,.72,.08,.05,g,None,F)
    for s in(-1,1): ball(s*.5,0,1.05,.15,g); tube([(s*.52,0,1.05),(s*.74,-.05,.85),(s*.76,-.3,1.0)],.075,n); ring(s*.76,-.4,1.04,.12,.05,m,(0,0,0))
    cone(.55,.1,.75,.05,.3,g,None,(0,PI/2,0)); [ring(.76,.1,.75+s*.13,.1,.035,g,(PI/2,0,0)) for s in(-1,1)]
    cone(0,0,1.25,.13,.16,g); box(0,0,z+.06,.8,.62,.6,m,.14)
    [ball(s*.2,-.32,z+.12,.13,mat('#fff2b0',.15,glow=2.2),(1,.5,1)) for s in(-1,1)]; [ball(s*.2,-.385,z+.12,.055,INK(),(1,.5,1)) for s in(-1,1)]; box(0,-.32,z-.13,.44,.06,.13,n,.03); [box(-.15+i*.1,-.36,z-.13,.02,.03,.12,g,.005) for i in range(4)]; [bolt(s*.42,0,z+.06,.1) for s in(-1,1)]

# ---------- the blasters, seen from behind the player's shoulder, pointing up and away ----------
def barrel(z0,z1,r,m,r2=None): return cone(0,0,(z0+z1)/2,r,z1-z0,m,r2)
def stripes(r,z0,z1,n,a='#e02838',b='#fff8ec'): h=(z1-z0)/n; [barrel(z0+i*h,z0+(i+1)*h+.001,r,mat([a,b][i%2],.25)) for i in range(n)]

def build(w):
    n=int(w[-1]) if w[-1].isdigit() else 0
    if w in('duck','gold'):
        a=mat('#ffd23a',.3) if w=='duck' else mat('#ffbe3c',.12,1); b=mat('#ff8a2a',.35) if w=='duck' else mat('#ff9a2a',.2,1); wing=mat('#f0a81c',.35) if w=='duck' else a
        ball(0,0,.62,.62,a,(1.15,.62,.82)); ball(.72,0,.86,.24,a,(1.25,.6,.7),(0,-.75,0)); ball(-.48,0,1.3,.4,a,(1,.88,.98)); ball(-.92,-.02,1.22,.18,b,(1.35,1,.45)); eye(-.6,-.3,1.4,.1,(-.4,0),'#241018',None,.7); ball(.12,-.36,.68,.36,wing,(1.15,.3,.7),(0,-.25,0)); box(0,0,.05,1.5,.4,.1,METAL('#c9483a'),.04)
        if w=='gold': cone(-.45,0,1.72,.2,.2,mat('#ffe27a',.1,1),.27,v=24); [ball(-.45+math.sin(i*1.05)*.25,-math.cos(i*1.05)*.25,1.86,.05,mat('#ff4a5a',.1)) for i in range(6)]
    elif w=='bull':
        for i,(r,c) in enumerate([(1,'#e02838'),(.8,'#fff8ec'),(.6,'#e02838'),(.4,'#fff8ec'),(.2,'#ffc44a')]): cone(0,-.05*i,1,r,.1,mat(c,.3),None,F,72,.02)
        ring(0,0,1,1,.05,METAL('#ffc44a'),F); cone(0,.12,.05,.1,.5,mat('#7a4a2a',.6))
    elif w=='balloon': ball(0,0,1.5,.72,mat('#ff3a5e',.08,sss=.2),(1,1,1.14)); cone(0,0,.64,.11,.14,mat('#d8204a',.2),.03); tube([(0,0,.6),(.1,0,.35),(-.08,0,.15),(.04,0,-.1)],.02,mat('#ffffff',.6))
    elif w=='star': star5(0,0,1,1,.5,.1,mat('#ffc23a',.18,1)); [ball(math.sin(i*2*PI/5)*1.0,-.02,1+math.cos(i*2*PI/5)*1.0,.1,mat('#ffd76a',.15,1)) for i in range(5)]; cone(0,-.18,1,.34,.06,mat('#e02838',.25),None,F); star5(0,-.24,1,.24,.1,.03,mat('#fff3c0',.2,1))
    elif w=='chest':
        wood=mat('#8a4a22',.6); g=mat('#ffbe3c',.2,1); box(0,0,.42,1.7,1,.8,wood,.05); o=cone(0,0,.85,.5,1.7,wood,None,(0,PI/2,0)); o.scale=(.8,1,1); [box(x,-.02,.45,.14,1.06,.86,g,.03) for x in(-.7,0,.7)]; [setattr(ring(x,0,.85,.5,.055,g,(0,PI/2,0)),'scale',(.85,1,1)) for x in(-.7,0,.7)]; box(0,-.55,.75,.3,.1,.32,g,.04); ball(0,-.61,.76,.05,INK()); [ball(random.uniform(-.75,.75),-.62-random.random()*.15,.08,.09,g,(1,1,.4)) for _ in range(9)]
    elif w=='ball': ball(0,0,1,.95,METAL('#4a5270',.35)); [bolt(math.sin(a)*.62,-.72,1+math.cos(a)*.62,.07) for a in(0,2.1,4.2)]; [eye(s*.32,-.82,1.18,.22,(-s*.15,-.1),'#d8202c',None,.5) for s in(-1,1)]; [box(s*.36,-1.0,1.46,.46,.1,.12,mat('#9aa4c4',.3),.03,(0,s*.45,0)) for s in(-1,1)]; box(0,-.93,.66,.66,.12,.24,INK(),.05); [box(-.22+i*.147,-1.0,.66,.115,.06,.18,mat('#ffffff',.3),.02) for i in range(4)]
    elif w=='parcel':
        box(0,0,.9,1.5,1.5,1.4,mat('#3a7ae0',.35),.08); m=mat('#ffd23a',.3); box(0,0,.9,.28,1.54,1.44,m,.02); box(0,0,1.62,1.62,1.62,.2,mat('#5a96f0',.35),.05); [ball(s*.36,-.1,1.9,.34,m,(1.1,.5,.7),(0,-s*.45,0)) for s in(-1,1)]; ball(0,-.12,1.82,.16,m); [eye(s*.4,-.74,1.1,.19,(-s*.15,-.05),'#d8202c',None,.5) for s in(-1,1)]; [box(s*.4,-.86,1.36,.42,.06,.1,INK(),.02,(0,s*.4,0)) for s in(-1,1)]; ball(0,-.76,.6,1,INK(),(.5,.06,.17)); [cone(-.36+i*.18,-.8,.7-(i%2)*.17,.08,.17,mat('#ffffff',.3),.005,(0 if i%2 else PI,0,0),16,0) for i in range(5)]
    elif w=='gift': box(0,0,.75,1.4,1.4,1.2,mat('#e02838',.3),.08); m=mat('#fff3d0',.25); g=mat('#ffbe3c',.15,1); box(0,0,.75,.26,1.44,1.24,g,.02); box(0,0,1.38,1.52,1.52,.22,mat('#f0444e',.3),.05); box(0,0,1.39,.28,1.56,.24,g,.02); [ring(s*.33,-.05,1.74,.25,.09,g,(PI/2,0,0)) for s in(-1,1)]; ball(0,-.08,1.66,.16,g); star5(0,-.78,.75,.42,.19,.05,mat('#ffffff',.2,glow=.8))
    elif w=='saucer': saucer()
    elif w=='mother': saucer(1.0,True); [ball(x,-.55,.24,.07,mat('#ff6ad0',.2,glow=6)) for x in(-.45,-.15,.15,.45)]; santa(1.06,.2,.2)
    elif w in('zombie0','zombie1','zombie2','zombie3','zombie4','brute'):
        if n==0 and w!='brute': zombie(); hair(1.92)
        elif w=='brute': zombie('#6fae62','#8a3030','#2f3450',.5,1,1.5,1.55,1); [band(.62+i*.2,.74+.02*i,.59,mat('#fff3d0',.8),.05) for i in range(3)]; tube([(-.2,-.2,1.95),(0,-.3,2.02),(.2,-.2,1.95)],.05,mat('#2a2430',.8)); hair(1.95,'#2a2430',5,.06); [bolt(s*.52,0,1.35,.1) for s in(-1,1)]
        elif n==1: zombie('#8fc86a','#c02838','#2f4a3a'); santa(1.86,.4); [star5(x,-.44+abs(x)*.12,.85,.1,.045,.02,mat('#ffffff',.6),6) for x in(-.24,0,.24)]; band(.62,.47,.38,mat('#ffffff',.8),.03)
        elif n==2: zombie('#a4d06a','#2f9a4a','#c02838',.5,1,.9,1.42); cone(0,.02,2.0,.4,.62,mat('#2f9a4a',.6),.03,(0,.12,0)); ball(.05,0,2.34,.09,mat('#ffc44a',.2,1)); band(1.76,.4,.38,mat('#ffc44a',.4),.05); [cone(s*.62,0,1.48,.12,.4,mat('#a4d06a',.45),.01,(0,s*1.2,0)) for s in(-1,1)]
        elif n==3:
            sn=mat('#dff0ea',.75,sss=.2); ball(0,0,.5,.55,sn,(1.1,1,.95)); ball(0,0,1.12,.42,sn); ball(0,0,1.68,.42,sn); [ball(0,-.41+.02*i,1.0+i*.2,.05,INK()) for i in range(2)]; ball(0,-.54,.62,.055,INK()); eye(-.16,-.33,1.76,.14,(.1,0),'#7ad040',mat('#bfe0b0',.6),.45); eye(.17,-.35,1.72,.1,(-.1,0),'#7ad040',None,.5); cone(.02,-.62,1.62,.07,.42,mat('#ff8a2a',.5),.01,F); mouth(-.34,1.45,.15,.07,3); [tube([(s*.4,0,1.2),(s*.65,-.35,1.25),(s*.72,-.75,1.15)],.045,mat('#5a3a24',.8)) for s in(-1,1)]; [tube([(s*.7,-.65,1.17),(s*(.7+k*.12),-.85,1.24)],.03,mat('#5a3a24',.8)) for s in(-1,1) for k in(-1,1)]; band(1.4,.36,.36,mat('#c02838',.8),.08); cone(0,0,2.02,.52,.06,mat('#1c1826',.5)); cone(0,0,2.25,.33,.44,mat('#1c1826',.5)); band(2.08,.34,.34,mat('#6fbf4a',.5),.04); [ball(x,-.46,z,.09,mat('#8fd060',.6),(1,.3,.7)) for x,z in((-.3,.75),(.25,.35))]
        else: zombie('#86b878','#fff6ea','#5a5a6a'); [ball(math.sin(i*1.05)*.24,math.cos(i*1.05)*.2,2.2,.24,mat('#ffffff',.8)) for i in range(6)]; ball(0,0,2.26,.28,mat('#ffffff',.8)); cone(0,0,1.98,.38,.26,mat('#ffffff',.8)); [ball(s*.14,-.36,.7+i*.2,.035,INK()) for s in(-1,1) for i in range(3)]; scarf(1.14,'#c02838',.36,.32)
    elif w=='alien0': alien('#7ade4a',1.35,.56,2,2)
    elif w=='alien1': alien('#b07aff',1.4,.55,1,3,'#ffe0ff',1.0,1)
    elif w=='alien2': alien('#ff8a4a',.95,.52,2,2,'#fff0c0',.62,1)
    elif w=='alien3': alien('#3ac8c0',1.42,.6,3,4,'#d8fff4',1.1,0); santa(1.86,.4,.22)
    elif w=='bandit0': bandit('#8e94a8','#eef0f6','round','#c0483a','#e02838','#8a5a30')
    elif w=='bandit1': bandit('#f0762a','#fff3e2','point','#3a6a5a','#ffc44a','#4a3040')
    elif w=='bandit2': bandit('#a8703a','#fff0d8','round','#6a4a8a','#3aa0e0','#2a2c40')
    elif w=='bandit3':
        bandit('#3c3a4a','#f4f4f8','round','#3a5aa0','#e02838','#5a3a28'); [ball(s*.0,-.05,1.78,.3,mat('#f8f8fc',.7),(.35,1.3,.7)) for s in(1,)]
    elif w=='sheriff':
        legs(mat('#6a4a30',.75),mat('#3a2418',.4)); body(mat('#f0dcb0',.75),.82,.46,.52); [ball(s*.27,-.12,.9,.3,mat('#8a5228',.65),(.75,1,1.35)) for s in(-1,1)]; band(.55,.45,.39,mat('#5a3218',.5),.05); [arm(s*.4,1.02,(s*.8,-.2,1.5),.12,mat('#f0dcb0',.75),mat('#d8a060',.7),1.35) for s in(-1,1)]; fuzzy('#d8a060','#fff3e0',1.52,.48,'flop'); tube([(-.16,-.6,1.27),(-.04,-.62,1.24),(.04,-.62,1.24),(.16,-.6,1.27)],.05,mat('#ffffff',.7)); cowboy(1.93,'#f2ead8',.42,'#ffc44a'); star5(.26,-.46,1.0,.2,.09,.03,mat('#ffc23a',.15,1)); star5(0,-.42,2.12,.14,.06,.03,mat('#ffc23a',.15,1))
    elif w=='pirate0': skeleton(); bandana(1.76,'#d8202c')
    elif w=='pirate1': skeleton(1,1.05,'#2a5a9a'); tricorn(1.86,.9); ball(.62,-.1,1.62,.2,mat('#3ac86a',.5),(.8,.8,1.2)); ball(.62,-.16,1.9,.16,mat('#3ac86a',.5)); cone(.6,-.34,1.88,.07,.14,mat('#ffc44a',.3),.01,(PI/2+.5,0,0)); eye(.68,-.29,1.94,.045,(0,0),'#120c18',None,.7); tube([(.7,0,1.5),(.85,.05,1.25)],.07,mat('#e02838',.5),.4)
    elif w=='pirate2': skeleton(.72,.9,'#e08a2a',1.15,.5); bandana(1.44,'#3aa0e0',.51)
    elif w=='pirate3': skeleton(1.55,.82,'#4a7a4a',2.2,.4); santa(2.46,.33)
    elif w=='captain': skeleton(1.05,1.35,'#a01c30',1.62,.52); tricorn(2.02,1.28,'#5a1020'); [ball(s*.6,0,1.32,.2,mat('#ffbe3c',.25,1),(1.1,1,.5)) for s in(-1,1)]; tube([(-.12,-.5,1.72),(-.3,-.42,1.66),(-.5,-.1,1.7)],.02,INK()); cone(-.18,-.53,1.66,.17,.05,INK(),None,F); band(.62,.44,.36,mat('#ffbe3c',.25,1),.06)
    elif w=='robot0': robot('#d8303a','#2a4a9a'); cone(0,0,2.1,.36,.5,mat('#1c2a5a',.4)); band(1.9,.38,.38,mat('#ffbe3c',.2,1),.05); ball(0,-.4,1.36,.2,mat('#ffffff',.8),(1.1,.5,.8))
    elif w=='robot1':
        m=mat('#3a9ae0',.35); box(0,0,.45,1.15,.95,.9,m,.07); [star5(0,-.49,.45,.28,.13,.03,mat('#ffe04a',.3))]; box(0,.52,1.05,1.15,.08,.7,mat('#2a7ac0',.35),.03,(.35,0,0)); [ring(0,0,.95+i*.13,.22,.05,METAL('#d8dce8')) for i in range(5)]; ball(0,0,1.9,.46,mat('#fff3e6',.35)); [cone(s*.36,0,2.28,.22,.55,mat(['#e02838','#ffc44a'][s>0],.5),.04,(0,s*.75,0)) for s in(-1,1)]; [ball(s*.62,0,2.44,.09,mat('#ffc44a',.2,1)) for s in(-1,1)]; [ball(s*.18,-.39,2.0,.12,mat('#8ff0ff',.2,glow=3),(1,.5,1)) for s in(-1,1)]; [ball(s*.18,-.45,2.0,.05,INK(),(1,.5,1)) for s in(-1,1)]; ball(0,-.47,1.87,.09,mat('#e02838',.2)); grin(-.43,1.68,.2,None,.1,.028); [tube([(s*.4,0,1.55),(s*.7,-.2,1.6),(s*.75,-.3,1.85)],.06,mat('#fff3e6',.4)) for s in(-1,1)]; [ball(s*.75,-.32,1.93,.12,mat('#e02838',.4)) for s in(-1,1)]
    elif w=='robot2':
        c='#b07a42'; f=mat(c,.8,coat=0); legs(f,f,.28,.4,.19); body(f,.8,.55,.55,.45); box(0,-.4,.85,.5,.12,.42,METAL('#8a94b0'),.05); [ring((-1)**i*.1,-.48,.85+(.06 if i else -.08),.1,.04,METAL('#ffc44a'),F) for i in range(2)]; [arm(s*.48,1.05,(s*.85,-.3,1.2),.15,f,f,1.3) for s in(-1,1)]; fuzzy(c,'#f0dcb0',1.52,.5); ball(.19,-.42,1.61,.16,mat('#ff3a3a',.15,glow=3.5),(1,.6,1)); ring(.19,-.45,1.61,.17,.035,METAL('#8a94b0'),F); tube([(0,-.0,2.0),(.05,0,2.2)],.03,METAL('#8a94b0')); ball(.05,0,2.25,.07,mat('#ff3a3a',.15,glow=4))
    elif w=='boss':
        red=METAL('#c81e2c',.32); g=METAL('#ffbe3c',.22); dk=METAL('#39405c',.35); wh=mat('#fbf8f2',.8)
        [box(s*.42,-.05,.16,.56,.8,.32,dk,.08) for s in(-1,1)]; [cone(s*.4,0,.42,.2,.3,g) for s in(-1,1)]; ball(0,0,1.2,1,red,(.92,.7,.82)); band(.95,.92,.71,dk,.1); box(0,-.72,.95,.42,.16,.32,g,.05); cone(0,-.66,1.32,.3,.14,g,None,F); ball(0,-.7,1.32,.22,mat('#ffb03a',.2,glow=3),(1,.5,1)); band(.55,.75,.56,wh,.13)
        for s in(-1,1): ball(s*.92,0,1.72,.34,g); tube([(s*.95,0,1.7),(s*1.22,-.1,1.4),(s*1.05,-.5,1.35)],.2,dk); cone(s*1.0,-.62,1.36,.26,.24,g,None,F); ball(s*1.0,-.72,1.36,.19,mat('#ffb03a',.2,glow=3),(1,.5,1)); [box(s*1.0+math.sin(a)*.24,-.86,1.36+math.cos(a)*.24,.12,.32,.12,dk,.03) for a in(0,2.1,4.2)]; [bolt(s*(.3+i*.2),-.68+i*.09,1.72,.05) for i in range(2)]
        box(0,-.02,2.28,1.02,.86,.8,mat('#e8b896',.4),.2); [ball(s*.24,-.46,2.4,.16,mat('#ff2a1a',.15,glow=7),(1,.5,1)) for s in(-1,1)]; [box(s*.26,-.5,2.62,.4,.12,.1,wh,.04,(0,s*.4,0)) for s in(-1,1)]; ball(0,-.52,2.2,.13,mat('#ff6a4a',.3)); [ball(math.sin(a)*.5,-.4,2.02+math.cos(a)*.12-.16*(1-abs(math.sin(a))),.23,wh) for a in[x*.35 for x in range(-4,5)]]; [ball(x,-.46,1.76-(.1 if x==0 else 0),.24,wh) for x in(-.26,0,.26)]; box(0,-.62,2.02,.42,.08,.13,INK(),.03); [box(-.14+i*.095,-.66,2.02,.075,.05,.11,g,.01) for i in range(4)]
        santa(2.72,.52,.22); [cone(s*.45,.35,2.1,.12,1.0,dk) for s in(-1,1)]
    elif w=='snowball': o=ball(0,0,1,.9,mat('#f2f8ff',.8,sss=.3,coat=0)); t=bpy.data.textures.new('t','CLOUDS'); t.noise_scale=.4; d=o.modifiers.new('d','DISPLACE'); d.texture=t; d.strength=.16
    elif w=='crate':
        a=mat('#a8703a',.65); d=mat('#7a4a22',.65); box(0,0,.7,1.5,1.2,1.3,a,.03); [box(0,-.61,.7+z,1.56,.1,.2,d,.03) for z in(-.55,.55)]; [box(x,-.61,.7,.2,.1,1.3,d,.03) for x in(-.68,.68)]; box(0,-.6,.7,.2,.08,1.5,d,.03,(0,.75,0)); sn=mat('#f4f9ff',.8,sss=.3,coat=0); ball(-.2,0,1.36,.8,sn,(1,.8,.22)); ball(.45,-.1,1.36,.45,sn,(1,1,.24)); ball(-.6,-.3,1.34,.3,sn,(1,1,.3))
    elif w=='barrel':
        a=mat('#8a5228',.6); ball(0,0,.8,.95,a,(.72,.72,1)); cone(0,0,.8,.6,1.5,a); [band(.8+z,r,r,METAL('#5a6488'),.055) for z,r in((-.5,.64),(-.2,.69),(.2,.69),(.5,.64))]; sn=mat('#f4f9ff',.8,sss=.3,coat=0); ball(0,0,1.56,.66,sn,(1,.95,.26)); ball(.3,-.2,1.6,.36,sn,(1,1,.4))
    elif w=='popper': stripes(.3,.5,2.0,5); barrel(1.95,2.3,.36,METAL('#ffbe3c')); barrel(2.28,2.34,.24,INK()); barrel(.2,.55,.4,mat('#2f9a5a',.3)); ball(0,-.3,.62,.42,mat('#d8f4ff',.03,trans=.9)); [ball(math.sin(i*2.1)*.2,-.32+math.cos(i*2.1)*.12,.55+(i%3)*.12,.15,mat('#ffffff',.8)) for i in range(7)]; box(0,-.2,-.05,.34,.34,.6,mat('#7a4a2a',.5),.1,(.3,0,0))
    elif w=='blizzard': barrel(.2,1.2,.45,mat('#3a7ae0',.3)); barrel(1.1,2.1,.36,METAL('#c9d4ee'),.72); ring(0,0,2.1,.72,.08,METAL('#ffbe3c')); [ring(0,0,z,.47,.05,METAL('#ffbe3c')) for z in(.4,.8)]; star5(0,-.5,.75,.28,.1,.04,mat('#ffffff',.3,glow=.7),6); box(0,-.2,-.1,.36,.36,.6,mat('#7a4a2a',.5),.1,(.3,0,0)); barrel(2.02,2.06,.6,INK())
    elif w=='flurry': [cone(math.sin(i*2*PI/6)*.24,math.cos(i*2*PI/6)*.24,1.55,.11,1.4,METAL('#d4dcf0')) for i in range(6)]; barrel(.3,1.0,.46,mat('#9a4ae0',.3)); [ring(0,0,z,.36,.06,METAL('#ffbe3c')) for z in(1.3,2.15)]; ring(0,0,.62,.48,.07,mat('#ffe04a',.3)); box(0,-.2,.0,.36,.36,.6,mat('#7a4a2a',.5),.1,(.3,0,0)); ball(.52,-.1,.62,.26,mat('#e02838',.3))
    elif w=='icicle': cone(0,0,1.65,.2,1.7,mat('#9fe4ff',.05,trans=.55),.07); [cone(math.sin(i*1.26)*.22,math.cos(i*1.26)*.22,1.15,.1,.8,mat('#d8f6ff',.05,trans=.4),.0,(math.cos(i*1.26)*-.12,math.sin(i*1.26)*.12,0)) for i in range(5)]; barrel(.25,.9,.4,mat('#1f8a8a',.3)); ring(0,0,.88,.38,.07,METAL('#ffbe3c')); cone(0,-.42,1.05,.13,.7,METAL('#39405c')); ring(0,-.42,1.4,.13,.04,METAL('#ffbe3c')); box(0,-.2,-.05,.34,.34,.6,mat('#7a4a2a',.5),.1,(.3,0,0))

build(WHAT)
if WHAT in('popper','blizzard','flurry','icicle'):
    e=bpy.data.objects.new('e',None); S.collection.objects.link(e)
    for o in list(S.objects):
        if o is not e and not o.parent: o.parent=e
    e.rotation_euler=(.35,.55,0)
if WHAT in('duck','gold','saucer','mother','chest','parcel','gift'):
    e=bpy.data.objects.new('e',None); S.collection.objects.link(e)
    for o in list(S.objects):
        if o is not e and not o.parent: o.parent=e
    e.rotation_euler=(.12 if WHAT not in('saucer','mother') else .2,0,.0 if WHAT in('duck','gold','saucer','mother') else .32)
bpy.context.view_layer.update()
# frame it: everything that is there, seen from the front and a little above
pts=[]; deps=bpy.context.evaluated_depsgraph_get()
for o in S.objects:
    if o.type in('MESH','CURVE'): e=o.evaluated_get(deps); pts+=[e.matrix_world@Vector(c) for c in e.bound_box]
lo=Vector([min(p[i] for p in pts) for i in range(3)]); hi=Vector([max(p[i] for p in pts) for i in range(3)]); mid=(lo+hi)/2
w,h=(hi.x-lo.x)*1.12+.1,(hi.z-lo.z)*1.12+.15; d=bpy.data.cameras.new('c'); d.type='ORTHO'; d.ortho_scale=max(w,h); cam=bpy.data.objects.new('c',d); S.collection.objects.link(cam); S.camera=cam
cam.location=mid+Vector((0,-20,2.0)); cam.rotation_euler=(mid-cam.location).to_track_quat('-Z','Y').to_euler()
def lamp(at,power,col,size): l=bpy.data.lights.new('l','AREA'); l.energy=power; l.color=rgb(col)[:3]; l.size=size; o=bpy.data.objects.new('l',l); o.location=mid+Vector(at); o.rotation_euler=(mid-o.location).to_track_quat('-Z','Y').to_euler(); S.collection.objects.link(o)
k=(max(w,h)/2.4)**2; lamp((-3,-5,4.5),470*k,'#fff0dc',3); lamp((4,-3,1),130*k,'#a8c4ff',4); lamp((3.5,4,3.5),620*k,'#8fc4ff',2.5); lamp((-3.5,4,2),380*k,'#ffb0d8',2.5)
wd=bpy.data.worlds.new('w'); S.world=wd; wd.use_nodes=True; b=wd.node_tree.nodes.get('Background') or wd.node_tree.nodes.new('ShaderNodeBackground'); b.inputs[0].default_value=rgb('#b8c4e8'); b.inputs[1].default_value=.55
if not any(l.to_node.type=='OUTPUT_WORLD' for l in wd.node_tree.links): o=wd.node_tree.nodes.new('ShaderNodeOutputWorld'); wd.node_tree.links.new(b.outputs[0],o.inputs[0])
S.render.engine='CYCLES'; S.cycles.samples=SAMPLES; S.cycles.use_denoising=True; S.cycles.device='CPU'; S.render.film_transparent=True; S.view_settings.view_transform='Standard'; S.view_settings.exposure=-.38; S.render.image_settings.file_format='PNG'; S.render.image_settings.color_mode='RGBA'
q=PX*1.7/h; S.render.resolution_x=max(16,round(w*q)); S.render.resolution_y=max(16,round(h*q)); S.render.resolution_percentage=100
os.makedirs('/tmp/art',exist_ok=True); S.render.filepath=f'/tmp/art/{WHAT}.png'; bpy.ops.render.render(write_still=True)
from PIL import Image
i=Image.open(S.render.filepath).convert('RGBA'); a=i.getchannel('A').point(lambda v: 255 if v>24 else 0); i=i.crop(a.getbbox()); i=i.resize((max(1,round(i.width*PX/i.height)),PX),Image.LANCZOS); i.save(S.render.filepath)
if FULL: i.save(os.path.join(ART,f'B2_mercy_{WHAT}.webp'),quality=86,method=6)
print(WHAT,i.size)
