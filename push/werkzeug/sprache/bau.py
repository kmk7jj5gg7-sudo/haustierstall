# Woerterbuecher fuer das Spiel bauen: texte.json + u1..u4.txt (en, pl) + uk.txt + extra.txt (de|en|pl|uk) -> docs/sprache-en.js, -pl.js, -uk.js
import json,os
H=os.path.dirname(os.path.abspath(__file__));A='/home/claude/haustierstall/'
t=json.load(open(H+'/texte.json'));D={}
def zeilen(f):return [z for z in open(H+'/'+f,encoding='utf8').read().split('\n') if z]
U=dict(z.split('|',1) for z in zeilen('uk.txt'))
for f in('u1.txt','u2.txt','u3.txt','u4.txt'):
    for z in zeilen(f):
        i,b,c=z.split('|');D[t[int(i)]]=[b,c,U[i]]
for z in zeilen('extra.txt'):
    a,b,c,d=z.split('|');assert a.count('¤')==b.count('¤')==c.count('¤')==d.count('¤'),z;D[a]=[b,c,d]
for i,l in enumerate(('en','pl','uk')):
    s='// Woerter fuer sprache.js, erzeugt mit push/werkzeug/sprache/bau.py\n(typeof module!=="undefined"?function(b){module.exports=b}:window.spracheLos)('+json.dumps({k:v[i] for k,v in D.items()},ensure_ascii=False,separators=(',\n',':'))+');\n'
    for o in('docs/','app/src/main/assets/'):open(A+o+'sprache-%s.js'%l,'w',encoding='utf8').write(s)
print(len(D),'Texte')
