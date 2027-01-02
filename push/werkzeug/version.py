# vor jedem Hochladen: Versionsnummer aus dem Inhalt bilden
import hashlib,re,json
D='/home/claude/haustierstall/docs/';h=hashlib.sha256()
R=r"window\.FN_VERSION='[0-9a-f]{12}'"
s=open(D+'index.html').read();assert len(re.findall(R,s))==1;h.update(re.sub(r'\.js\?v=[0-9a-f]{12}','.js',re.sub(R,'',s)).encode())
for f in ('schutz.js','online.js','chat.js','recht.js','admin.js','push.js','firebase-config.js','pfotania-deko.js','schmuck.js','hilfe.js','haus.js','sprache.js','sprache-en.js','sprache-pl.js','sprache-uk.js'):h.update(open(D+f,'rb').read())
v=h.hexdigest()[:12]
for f in (D+'index.html','/home/claude/haustierstall/app/src/main/assets/index.html'):
    t=open(f).read();open(f,'w').write(re.sub(R,"window.FN_VERSION='%s'"%v,t))
t=open(D+'index.html').read();N='schutz|online|chat|recht|admin|push|firebase-config|pfotania-deko|schmuck|hilfe|haus|sprache'
t,n=re.subn(r'src="(%s)\.js(\?v=[0-9a-f]{12})?"'%N,lambda m:'src="%s.js?v=%s"'%(m[1],v),t);assert n==12,n;open(D+'index.html','w').write(t)
open(D+'version.json','w').write(json.dumps({'v':v})+'\n');print('Version',v)
