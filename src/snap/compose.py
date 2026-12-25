# Snap Crackers' three tunes, made from scratch: plucked strings, vibes, finger snaps, brushes and sleigh bells. Loops are circular, tails and all.
import numpy as np, sys
SR=44100; rng=np.random.default_rng(7)
hz=lambda n:440*2**((n-69)/12)
class Song:
  def __init__(s,bpm,beats): s.b=60/bpm; s.n=int(round(beats*s.b*SR)); s.dry=np.zeros((s.n,2),np.float32); s.wet=np.zeros((s.n,2),np.float32)
  def put(s,x,beat,vol,pan=0,wet=.25):
    i=int(beat*s.b*SR)%s.n; idx=(i+np.arange(len(x)))%s.n; l=x*vol*np.sqrt((1-pan)/2); r=x*vol*np.sqrt((1+pan)/2)
    np.add.at(s.dry,(idx,0),l); np.add.at(s.dry,(idx,1),r)
    if wet: np.add.at(s.wet,(idx,0),l*wet); np.add.at(s.wet,(idx,1),r*wet)
  def out(s,name):
    m=int(1.6*SR); t=np.arange(m)/SR; o=s.dry.copy()
    for c in (0,1):
      ir=rng.normal(size=m)*np.exp(-t*4.2)*(1-np.exp(-t*160)); F=np.fft.rfft(ir); f=np.fft.rfftfreq(m,1/SR); ir=np.fft.irfft(F/(1+(f/3800)**2)*(f/(f+180)),m); ir/=np.sqrt((ir**2).sum())
      z=np.zeros(max(s.n,m)); z[:m]=ir; o[:,c]+=np.fft.irfft(np.fft.rfft(s.wet[:,c],len(z))*np.fft.rfft(z),len(z))[:s.n]
    o=np.tanh(o/np.abs(o).max()*1.25); o*=.89/np.abs(o).max(); (o*32767).astype('<i2').tofile(name+'.raw'); print(name,s.n/SR,'s rms',20*np.log10(np.sqrt((o**2).mean())))
def env(x,a=.003,r=.02): n=len(x);k=min(n,int(a*SR));x[:k]*=np.linspace(0,1,k);k=min(n,int(r*SR));x[-k:]*=np.linspace(1,0,k);return x
def pluck(n,d,bright=.5,decay=.996):  # a plucked string: decaying partials, brighter at first
  f=hz(n); t=np.arange(int(d*SR))/SR; x=np.zeros(len(t))
  for k in range(1,22):
    if f*k*np.sqrt(1+.00012*k*k)>9000: break
    x+=np.sin(2*np.pi*f*k*np.sqrt(1+.00012*k*k)*t+k)*np.sin(np.pi*k*.19)/k**(1.7-bright)*np.exp(-t*(1.6+f/260)*(1+k*.55))
  return env(x)
def vibe(n,d):  # vibraphone and celesta
  f=hz(n); t=np.arange(int((d+1.1)*SR))/SR; trem=1+.16*np.sin(2*np.pi*5.2*t)
  x=(np.sin(2*np.pi*f*t)*np.exp(-t*2.1)+.28*np.sin(2*np.pi*f*4*t)*np.exp(-t*7)+.10*np.sin(2*np.pi*f*9.9*t)*np.exp(-t*22))*trem; return env(x,.002,.2)
def cel(n,d):
  f=hz(n); t=np.arange(int((d+.9)*SR))/SR; return env(np.sin(2*np.pi*f*t)*np.exp(-t*3.4)+.35*np.sin(2*np.pi*f*2*t)*np.exp(-t*5)+.2*np.sin(2*np.pi*f*5.4*t)*np.exp(-t*16),.001,.2)
def brass(n,d):
  f=hz(n); t=np.arange(int(d*SR))/SR; x=np.zeros(len(t)); a=1-np.exp(-t*38)
  for k in range(1,15):
    if f*k>8000: break
    x+=np.sin(2*np.pi*f*k*t+.12*np.sin(2*np.pi*5*t)*k*.3)/k*np.exp(-k*(.10+.20*(1-a)+t*.25))
  return env(x*a,.008,.06)
def band(n,lo,hi):
  X=np.fft.rfft(rng.normal(size=n)); f=np.fft.rfftfreq(n,1/SR); X*=np.exp(-((np.log(np.maximum(f,1))-np.log((lo*hi)**.5))/np.log((hi/lo)**.5))**2); x=np.fft.irfft(X,n); return x/np.abs(x).max()
def snap(): n=int(.09*SR);t=np.arange(n)/SR;return env(band(n,1500,3200)*np.exp(-t*75)+.5*np.sin(2*np.pi*1750*t)*np.exp(-t*120),.0006)
def brush(d=.16,lo=2500,hi=9000): n=int(d*SR);t=np.arange(n)/SR;return env(band(n,lo,hi)*np.exp(-t*(3/d)),.012)
def tickh(): n=int(.05*SR);t=np.arange(n)/SR;return env(band(n,6500,13000)*np.exp(-t*90),.0008)
def bells(): n=int(.22*SR);t=np.arange(n)/SR;return env(sum(np.sin(2*np.pi*f*t+rng.random()*6) for f in rng.uniform(4200,9500,16))/16*np.exp(-t*17)+.25*band(n,6000,12000)*np.exp(-t*30),.002)
def kick(): n=int(.2*SR);t=np.arange(n)/SR;return env(np.sin(2*np.pi*(48*t+22*(1-np.exp(-t*30))/30*4))*np.exp(-t*17),.002)
def block(f=900): n=int(.09*SR);t=np.arange(n)/SR;return env((np.sin(2*np.pi*f*t)+.4*np.sin(2*np.pi*f*2.6*t))*np.exp(-t*60),.0008)
SW=2/3
def walk(S,ch,start,vol=.55):  # a walking bass through the chords; each chord is (beats, root, notes)
  b=start
  for i,(n,root,ns) in enumerate(ch):
    nxt=ch[(i+1)%len(ch)][1]; low=root-12 if root>45 else root; tones=[low,low+(ns[1]-ns[0]),low+7,low+(ns[2]-ns[0]) if len(ns)>2 else low+7]
    line=[low]+[tones[(k+i%2)%4] for k in range(1,n-1)]+[ (nxt-12 if nxt>45 else nxt)+(1 if (i%3) else -1)]
    for k in range(n): S.put(pluck(line[k]-0,S.b*1.15,.25),b+k,vol*(1 if k%2==0 else .88),-.05,.06)
    b+=n
def mel(S,notes,start,ins,vol,pan=0,up=0,wet=.35):
  for b,n,d in notes: S.put(ins(n+up,d*S.b),start+b,vol*(.92+.16*rng.random()),pan,wet)
def e(l):  # (bar beat with .5 meaning a swung off-beat, note, length)
  return [(int(b)+(SW if b%1 else 0),n,d) for b,n,d in l]
# ---- 1. the theme: finger-snapping swing in F, 32 bars
F6=(4,41,[53,57,60,62]);D7=(4,38,[54,57,60,64]);Gm=(4,43,[53,58,62,65]);C7=(4,36,[52,58,62,64]);Bb=(4,46,[53,57,62,65]);Bm=(4,46,[53,58,61,67]);FA=(4,45,[53,57,60,65]);G7=(4,43,[53,59,62,64]);h=lambda c:(2,c[1],c[2])
A=[F6,D7,Gm,C7,F6,D7,h(Gm),h(C7),F6]; B=[Bb,Bm,FA,D7,G7,G7,C7,C7]
mA=e([(0,72,.5),(.5,74,.5),(1,77,1.4),(2.5,74,.5),(3,72,1),(4,69,1.4),(5.5,72,.5),(6,66,1.6),(8,70,.5),(8.5,72,.5),(9,74,1.4),(10.5,77,.5),(11,74,1),(12,76,1.4),(13.5,74,.5),(14,72,1),(15,70,1),
 (16,69,.5),(16.5,72,.5),(17,77,1.4),(18.5,79,.5),(19,81,1),(20,78,1.4),(21.5,81,.5),(22,74,1.6),(24,79,.5),(24.5,77,.5),(25,74,1),(26,76,.5),(26.5,74,.5),(27,70,1)])
end1=e([(28,72,.5),(28.5,74,.5),(29,77,1.5)]); end2=e([(28,77,1),(29.5,84,.5),(30,89,1)])
mB=e([(0,81,1.4),(1.5,79,.5),(2,77,2),(4,79,1.4),(5.5,77,.5),(6,73,2),(8,72,.5),(8.5,77,.5),(9,81,1),(10,84,2),(12,84,.5),(12.5,81,.5),(13,78,1),(14,74,2),(16,71,.5),(16.5,74,.5),(17,77,1),(18,81,1),(19,79,1),(20,77,.5),(20.5,74,.5),(21,71,1),(22,67,2),(24,72,1),(25,76,1),(26,79,1),(27,82,1),(28,84,1.5)])
def theme():
  S=Song(136,128); full=A+A+B+A; b=0
  walk(S,full,0)
  for n,root,ns in full:
    for k in ([1.0,2+SW] if n==4 else [SW]):
      if b+k>=96-2.1 and b+k<96: continue
      for j,x in enumerate(ns): S.put(pluck(x,.42,.75),b+k+j*.012,.13,.35,.2)
    b+=n
  for k in range(128):
    if k%2: S.put(snap(),k,.62,-.2+.4*(k%4==3),.5)
    S.put(brush(),k,.10,.15,.1)
    if k%2: S.put(brush(.09),k+SW,.09,.15,.1)
    if k%4==0: S.put(kick(),k,.35,0,.05)
    if k>=32: S.put(bells(),k,.13 if k%2==0 else .2,.4,.25)
    if k>=96: S.put(bells(),k+SW,.09,.4,.25)
  mel(S,mA+end1,0,vibe,.36,-.12); mel(S,mA+end2,32,vibe,.34,-.12); mel(S,mA+end2,32,cel,.15,.25,12)
  mel(S,mB,64,vibe,.36,-.12); mel(S,[(b0,n-(3 if i%3 else 4),d) for i,(b0,n,d) in enumerate(mB) if d>=1],64,cel,.10,.3,12)
  mel(S,mA+end2,96,vibe,.36,-.12); mel(S,mA+end2,96,cel,.18,.25,12)
  for bar in (32,48,96,112): # little brass answers
    for k,ns in ((6,[60,66,69]),(6+SW,[62,66,72])):
      for x in ns: S.put(brass(x,.16 if k==6 else .3),bar+k,.10,.3,.4)
  for k,ns in ((126,[65,69,74,77]),(126+SW,[65,69,72,77])):
    for x in ns: S.put(brass(x,.2),k,.11,.2,.4)
  S.out('K1_snap_theme')
# ---- 2. while people think: the same band on tiptoe, D minor, 24 bars
def play():
  S=Song(112,96); Dm=(4,38,[53,57,62,64]);Gm6=(4,43,[53,58,62,64]);A7=(4,45,[55,61,64,67]);Bb7=(4,46,[56,62,65,68]);full=[Dm,Dm,Gm6,Dm,Bb7,A7,Dm,A7]*3; walk(S,full,0,.48); b=0
  for i,(n,root,ns) in enumerate(full):
    if i%2==1:
      for j,x in enumerate(ns): S.put(pluck(x,.35,.6),b+2+SW+j*.01,.10,.35,.3)
    b+=n
  for k in range(96):
    if k%2: S.put(snap(),k,.42,-.25,.5)
    if k%2: S.put(brush(.12),k,.05,.2,.1)
    if k%8==7: S.put(block(1100),k+SW,.10,.5,.4)
    if k%16==14: S.put(block(820),k,.10,.5,.4)
  p1=e([(1,74,.5),(1.5,76,.5),(2,77,1),(5.5,81,.5),(6,80,.5),(6.5,81,.5),(9,79,.5),(9.5,77,.5),(10,74,1),(14.5,69,.5),(15,74,1)])
  p2=e([(1,80,.5),(1.5,77,.5),(2,74,1),(5,79,.5),(5.5,76,.5),(6,73,1),(9.5,74,.5),(10,77,.5),(10.5,81,.5),(11,86,1),(14,85,.5),(14.5,81,.5),(15,76,1)])
  for r in range(3):
    ins,v=((vibe,.20),(cel,.17),(vibe,.20))[r]; mel(S,p1,r*32,ins,v,-.1,0,.6); mel(S,p2,r*32+16,ins,v,-.1,0,.6)
  mel(S,p1,64,cel,.07,.3,12,.6); S.out('K2_snap_play')
# ---- 3. the last round: quick, driving, climbing, with a clock in it; 40 bars
def final():
  S=Song(168,160); prog=[(38,[62,65,69]),(38,[62,65,69]),(46,[62,65,70]),(45,[61,64,69]),(38,[62,65,69]),(41,[60,65,69]),(43,[62,67,70]),(45,[61,64,69])]
  riff=[0,12,7,12,0,12,10,7]
  for bar in range(40):
    sec=bar//8; root,ns=prog[bar%8]; up=0 if sec<4 else 2; hot=sec in(1,3,4); 
    for k in range(8): S.put(pluck(root+riff[k]+up,.26,.6),bar*4+k*.5,.50 if k%2==0 else .36,-.05,.06)
    for k in range(8): S.put(tickh(),bar*4+k*.5,.10 if k%2 else .17,.3,.1)
    for k in range(4): S.put(block(1500 if k%2==0 else 1150),bar*4+k,.10,-.4,.2)
    for k in (0,2) if sec else (0,): S.put(kick(),bar*4+k,.5,0,.05)
    for k in (1,3): S.put(snap(),bar*4+k,.6,.1,.5); S.put(brush(.12,1500,7000),bar*4+k,.22 if hot else .1,.1,.2)
    if hot:
      for k in range(8): S.put(bells(),bar*4+k*.5,.17 if k%2==0 else .10,.4,.25)
    arp=[0,1,2,1]
    if sec!=2:
      for k in range(8): S.put(cel(ns[arp[k%4]]+12+up+(12 if k in(4,5) and hot else 0),.2),bar*4+k*.5,.11,.25,.4)
    if hot or sec==2:
      hits=[(0,.35),(1.5,.2),(3,.2)] if bar%2==0 else [(0.5,.2),(2,.5)]
      for k,d in hits:
        for x in ns: S.put(brass(x+up,d),bar*4+k,.10 if hot else .06,-.2,.4)
  T=[(0,74,2),(2,77,1),(3,81,1),(4,82,2),(6,81,2),(8,82,1.5),(9.5,81,.5),(10,77,2),(12,76,2),(14,73,2),(16,74,2),(18,81,1),(19,86,1),(20,84,2),(22,81,2),(24,82,1),(25,79,1),(26,74,1),(27,82,1),(28,81,3)]
  for s,v in ((1,.24),(3,.26),(4,.28)): mel(S,T,s*32,vibe,v,-.1,0 if s<4 else 2,.4); mel(S,T,s*32,cel,v*.5,.2,12+(0 if s<4 else 2),.4)
  for k in range(8): S.put(brush(.3,1200,8000),156+k*.5,.08+.03*k,0,.3)
  S.out('K3_snap_final')
{'1':theme,'2':play,'3':final}[sys.argv[1]]()
