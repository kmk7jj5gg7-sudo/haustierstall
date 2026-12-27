import json,math
import numpy as np
from PIL import Image
o=json.load(open('img.json'));L=json.load(open('liste.json'));D='/home/claude/haustierstall/docs/';aus={};warn=[];o['IMG']['so:albneu']=o['S']['albneu'][0];o['MASK']['so:albneu']=o['S']['albneu'][1];L.append('so:albneu')
def bez(P,t):
    P=[np.array(p,float) for p in P]
    while len(P)>1:P=[a+(b-a)*t for a,b in zip(P,P[1:])]
    return P[0]
def teil(P,a,b):
    # Stueck der Kurve zwischen a und b
    def links(P,t):
        r=[];P=[np.array(p,float) for p in P]
        while P:r.append(P[0]);P=[x+(y-x)*t for x,y in zip(P,P[1:])]
        return r
    Q=links(P,b);R=links(Q[::-1],1-a/b);return R[::-1]
for z in open('punkte.txt'):
    t=z.split();i=int(t[0]);k=L[i];im=Image.open(D+o['MASK'][k]);w,h=im.size;m=np.array(im.getchannel('A'))>110
    A,B=np.array([float(t[1])*w/100,float(t[2])*h/100]),np.array([float(t[3])*w/100,float(t[4])*h/100]);d=B-A;l=math.hypot(*d);n=np.array([-d[1],d[0]])/l
    if n[1]<0:n=-n
    ohr=None;P=None;bk=.3
    for x in t[5:]:
        if x=='h':P=[A,A+np.array([.22*w,.2*h]),B+np.array([.12*w,.37*h]),B]
        elif x[0]=='q':a,b=map(float,x[1:].split(','));P=[A,np.array([a*w/100,b*h/100]),B]
        elif x[0]=='e':ohr=[[round(float(a)*w/100),round(float(b)*h/100)] for a,b in (y.split(',') for y in x[1:].split(';'))]
        else:bk=float(x)
    if P is None:P=[A,(A+B)/2+n*l*bk,B]
    drin=lambda p:0<=int(p[0])<w and 0<=int(p[1])<h and m[int(p[1]),int(p[0])]
    def rand(start,schritt,ende):
        t=start
        while (t-ende)*schritt<0:
            if not drin(bez(P,t)) :
                if not drin(bez(P,t+schritt*3)):return t
            t+=schritt
        return None
    a=rand(.15,-.004,-.35);b=rand(.85,.004,1.35)
    if a is None or b is None:warn.append((i,k,'kein Rand',a,b));a=a if a is not None else 0;b=b if b is not None else 1
    if a>.1 or b<.9 or a<-.2 or b>1.2:warn.append((i,k,round(a,2),round(b,2)))
    Q=teil(P,a,b) if a>=0 else None
    if Q is None:
        # Verlaengerung nach vorn: Kurve neu aus Punkten
        c=[bez(P,a+(b-a)*s) for s in np.linspace(0,1,9)];g=len(P)-1
        M=np.array([[math.comb(g,j)*(1-s)**(g-j)*s**j for j in range(g+1)] for s in np.linspace(0,1,9)]);Q=np.linalg.lstsq(M,np.array(c),rcond=None)[0]
    # Richtung der Koerperkante an beiden Enden (Winkel in Grad)
    def kante(p):
        R=w*.045;x0,y0=int(p[0]),int(p[1]);b=[]
        for y in range(max(1,int(y0-R)),min(h-1,int(y0+R)+1)):
            for x in range(max(1,int(x0-R)),min(w-1,int(x0+R)+1)):
                if math.hypot(x-p[0],y-p[1])<=R and m[y,x] and not(m[y-1,x] and m[y+1,x] and m[y,x-1] and m[y,x+1]):b.append((x,y))
        if len(b)<5:return None
        b=np.array(b,float);u,_,vt=np.linalg.svd(b-b.mean(0));return round(math.degrees(math.atan2(vt[0][1],vt[0][0])))
    ka=[kante(Q[0]),kante(Q[-1])]
    aus[k]=dict(k=ka,w=w,h=h,p=[round(float(v),1) for q in Q for v in q],**({'o':ohr} if ohr else {}))
gl={}
for k,v in o['IMG'].items():
    for q in L:
        if o['IMG'][q]==v:gl[k]=aus[q]
json.dump(gl,open('sitz.json','w'),separators=(',',':'));print(len(gl),len(json.dumps(gl)));print(*warn,sep='\n')
