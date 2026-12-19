# Builds the headline web font: the Aztec Beat letters embedded in the brand manual, plus the missing
# ones drawn in the same manner (heavy strokes, inline second line, frayed brush ends).
import io, os, random, math

HERE = os.path.dirname(os.path.abspath(__file__))  # run from anywhere
from fontTools.cffLib import CFFFontSet
from fontTools.pens.t2CharStringPen import T2CharStringPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.fontBuilder import FontBuilder

f=CFFFontSet(); f.decompile(io.BytesIO(open(os.path.join(HERE,'aztec-subset.cff'),'rb').read()), None)
top=f[f.fontNames[0]]; src=top.CharStrings
random.seed(7)

def ccw(p):
    a=sum(p[i][0]*p[(i+1)%len(p)][1]-p[(i+1)%len(p)][0]*p[i][1] for i in range(len(p)))
    return p if a>0 else p[::-1]

def stroke(x0,y0,x1,y1,w,fray=(True,True)):
    """A brush bar from (x0,y0) to (x1,y1) of width w; free ends are torn into bristles."""
    dx,dy=x1-x0,y1-y0; L=math.hypot(dx,dy); ux,uy=dx/L,dy/L; nx,ny=-uy,ux
    def P(t,s): return (round(x0+ux*t+nx*s), round(y0+uy*t+ny*s))
    R=26
    a=R if fray[0] else 0; b=L-R if fray[1] else L
    polys=[[P(a,-w/2),P(b,-w/2),P(b,w/2),P(a,w/2)]]
    for end,on in ((0,fray[0]),(1,fray[1])):
        if not on: continue
        s=-w/2
        while s<w/2-1:
            step=min(random.uniform(7,13), w/2-s)
            reach=random.uniform(R*0.35,R*1.05)
            base = a+2 if end==0 else b-2
            tip = a-reach if end==0 else b+reach
            polys.append([P(base,s),P(tip,s+step*random.uniform(0.3,0.7)),P(base,s+step)])
            s+=step*0.92
    return [ccw(p) for p in polys]

V=82   # main stem
H=74   # main bar
T=30   # inline (second) line
G=22   # gap

def v(x,y0=0,y1=700,w=V,fr=(True,True)): return stroke(x+w/2,y0,x+w/2,y1,w,fr)
def h(y,x0,x1,w=H,fr=(True,True)): return stroke(x0,y+w/2,x1,y+w/2,w,fr)
def d(x0,y0,x1,y1,w=V,fr=(True,True)): return stroke(x0,y0,x1,y1,w,fr)

X=20  # side bearing
def glyphs():
    g={}
    W=330; R=X+W
    g['H']=v(X)+v(R-V)+h(378,X+V-8,R-V+8,56,(False,False))+h(290,X+V-8,R-V+8,56,(False,False))+v(X+V+G,0,250,T)+v(R-V-G-T,450,700,T)
    g['J']=v(R-V,0,700)+h(0,X,R-20)+v(X,0,250)+h(626,X+60,R)+v(R-V-G-T,130,560,T)
    g['K']=v(X)+v(X+V+G,0,700,T)+d(X+V+G+T,330,R-20,690)+d(X+V+G+T+40,390,R-10,20)+d(X+V+G+T+90,520,R-60,660,T)
    g['Q']=None
    g['X']=d(X+40,8,R-40,692)+d(X+40,692,R-40,8)+d(X+130,8,R-5,540,T)+d(X+5,160,X+180,692,T)
    g['Y']=d(X+40,692,X+W/2,360)+d(R-40,692,X+W/2,360)+v(X+W/2-V/2,0,380,V,(True,False))+d(X+130,690,X+W/2,500,T)+d(R-130,690,X+W/2,500,T)
    w=470; r=X+w
    g['W']=v(X)+v(r-V)+d(X+50,40,X+w/2,260,70,(False,False))+d(r-50,40,X+w/2,260,70,(False,False))+d(X+60,230,X+w/2,440,58,(False,False))+d(r-60,230,X+w/2,440,58,(False,False))+d(X+w/2-55,590,X+w/2,540,50,(True,False))+d(X+w/2+55,590,X+w/2,540,50,(True,False))
    W=300; R=X+W; M=X+W/2
    g['zero']=v(X,110,590)+v(R-V,110,590)+d(X+45,560,M+12,705)+d(R-45,560,M-12,705)+d(X+45,140,M+12,-5)+d(R-45,140,M-12,-5)+v(M-T/2,170,530,T)
    g['one']=v(M-V/2+20,0,700)+d(X+30,540,M+30,680,66)+h(0,X+30,R-10,T+8)+h(62,X+55,R-35,T)
    g['two']=h(626,X,R)+v(R-V,372,660)+h(350,X,R)+v(X,30,390)+h(0,X,R)+h(540,X+20,R-V-G,T)+h(108,X+V+G,R-10,T)
    g['three']=h(626,X,R)+v(R-V,20,680)+h(350,X+45,R-20)+h(0,X,R)+h(540,X+25,R-V-G,T)+h(108,X+25,R-V-G,T)
    g['four']=v(R-V-20,0,700)+v(X,270,700)+h(270,X,R+10)+v(X+V+G,390,700,T)+h(174,X+60,R,T)
    g['five']=h(626,X,R)+v(X,350,690)+h(350,X,R)+v(R-V,20,390)+h(0,X,R)+h(540,X+V+G,R-10,T)+h(108,X+10,R-V-G,T)
    g['six']=h(626,X,R)+v(X,20,690)+h(0,X,R)+v(R-V,20,390)+h(330,X,R)+v(X+V+G,100,240,T)+h(540,X+V+G,R-10,T)
    g['seven']=h(626,X,R)+d(R-45,665,X+80,0)+h(330,X+60,R-25,56)+d(R-160,610,X+20,210,T)
    g['eight']=v(X,20,680)+v(R-V,20,680)+h(626,X,R)+h(0,X,R)+h(315,X+30,R-30)+v(M-T/2,110,280,T)+v(M-T/2,425,590,T)
    g['nine']=h(626,X,R)+v(R-V,20,690)+h(0,X,R)+v(X,320,680)+h(320,X,R)+v(R-V-G-T,450,590,T)+h(108,X+10,R-V-G,T)
    # punctuation
    g['period']=v(X,0,110,V)
    g['comma']=d(X+75,110,X+20,-110,V)
    g['colon']=v(X,0,110)+v(X,360,470)
    g['hyphen']=h(280,X,X+180,H)
    g['plus']=h(300,X,X+260,H)+v(X+89,180,500,V)
    g['exclam']=v(X,220,700)+v(X,0,110)
    g['exclamdown']=v(X,590,700)+v(X,0,480)
    g['question']=h(626,X,X+270)+v(X+270-V,400,680)+h(360,X+110,X+270)+v(X+110,210,420)+v(X+110,0,110)
    g['questiondown']=h(0,X,X+270)+v(X,20,300)+h(266,X,X+160)+v(X+160-V,280,490)+v(X+160-V,590,700)
    g['percent']=d(X+20,0,X+300,700,62)+v(X,520,700,90)+v(X+240,0,180,90)
    g['degree']=h(650,X,X+170,50)+h(500,X,X+170,50)+v(X,520,690,50)+v(X+120,520,690,50)
    g['slash']=d(X+20,0,X+250,700,66)
    g['star']=d(X+110,260,X+110,500,54)+d(X+6,320,X+214,440,54)+d(X+6,440,X+214,320,54)
    g['periodcentered']=v(X,300,410)
    g['ampersand']=v(X,20,330)+v(X+40,390,690)+h(626,X+40,X+260)+h(350,X,X+240)+h(0,X,X+240)+d(X+120,360,X+320,20)+v(X+190,430,650,T)
    g['quoteright']=d(X+80,700,X+30,520,66)
    return {k:val for k,val in g.items() if val is not None}

def draw_polys(pen,polys,dx=0,dy=0):
    for p in polys:
        pen.moveTo((p[0][0]+dx,p[0][1]+dy))
        for q in p[1:]: pen.lineTo((q[0]+dx,q[1]+dy))
        pen.closePath()

def bounds_of(polys):
    xs=[q[0] for p in polys for q in p]; return min(xs),max(xs)

order=['.notdef','space']; chars={}; widths={'.notdef':300,'space':190}
def add(name,drawfn,width):
    pen=T2CharStringPen(width,None); drawfn(pen); order.append(name); chars[name]=pen.getCharString(); widths[name]=width
for n in ('.notdef','space'):
    pen=T2CharStringPen(widths[n],None); chars[n]=pen.getCharString()
orig=[n for n in top.charset if n not in ('.notdef','space')]
def adv(n):
    bp=BoundsPen(None); src[n].draw(bp); return round(bp.bounds[2]+20)
for n in orig:
    add(n,lambda p,n=n: src[n].draw(p), adv(n))
new=glyphs()
for n,polys in new.items():
    add(n,lambda p,polys=polys: draw_polys(p,polys), round(bounds_of(polys)[1]+22))

# Q: the O with a tail; accented and ñ: the plain letter plus the brush accent
tail=d(200,190,385,-90,72)
add('Q',lambda p:(src['O'].draw(p),draw_polys(p,tail)),410)
def acc(cx): return d(cx-45,775,cx+55,865,56)
for base,name in (('E','Eacute'),('A','Aacute'),('U','Uacute')):
    w=adv(base); a=acc(w/2)
    add(name,lambda p,base=base,a=a:(src[base].draw(p),draw_polys(p,a)),w)
w=adv('N'); tilde=d(w/2-95,785,w/2-25,840,48)+d(w/2-30,835,w/2+30,790,48,(False,False))+d(w/2+25,792,w/2+100,850,48)
add('Ntilde',lambda p:(src['N'].draw(p),draw_polys(p,tilde)),w)
w=adv('U'); dots=v(w/2-90,770,850,50)+v(w/2+40,770,850,50)
add('Udieresis',lambda p:(src['U'].draw(p),draw_polys(p,dots)),w)

cmap={32:'space',160:'space'}
for n in order:
    if len(n)==1: cmap[ord(n)]=n; cmap[ord(n.lower())]=n
names={'zero':'0','one':'1','two':'2','three':'3','four':'4','five':'5','six':'6','seven':'7','eight':'8','nine':'9','period':'.','comma':',','colon':':','hyphen':'-','plus':'+','exclam':'!','exclamdown':'¡','question':'?','questiondown':'¿','percent':'%','degree':'°','slash':'/','star':'★','periodcentered':'·','ampersand':'&','quoteright':'’','Iacute':'Í','Oacute':'Ó','Eacute':'É','Aacute':'Á','Uacute':'Ú','Ntilde':'Ñ','Udieresis':'Ü'}
for n,c in names.items():
    cmap[ord(c)]=n
    if c.lower()!=c: cmap[ord(c.lower())]=n
cmap[ord("'")]='quoteright'; cmap[0x2013]='hyphen'; cmap[0x2014]='hyphen'

fb=FontBuilder(1000,isTTF=False)
fb.setupGlyphOrder(order); fb.setupCharacterMap(cmap)
fb.setupCFF('MGSHeadline',{'FullName':'MGS Headline'},chars,{})
lsb={}
for n in order:
    bp=BoundsPen(None); chars[n].draw(bp) if hasattr(chars[n],'draw') else None
    lsb[n]=(widths[n], int(bp.bounds[0]) if bp.bounds else 0)
fb.setupHorizontalMetrics(lsb)
fb.setupHorizontalHeader(ascent=900,descent=-150)
fb.setupNameTable({'familyName':'MGS Headline','styleName':'Regular'})
fb.setupOS2(sTypoAscender=900,sTypoDescender=-150,usWinAscent=920,usWinDescent=160,sCapHeight=700)
fb.setupPost()
fb.font.flavor='woff2'
fb.save(os.path.join(HERE,'..','..','src','assets','site','headline.woff2'))
import os; print(os.path.getsize(os.path.join(HERE,'..','..','src','assets','site','headline.woff2')), len(order))
