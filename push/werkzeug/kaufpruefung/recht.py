# Schreibt Kaufbedingungen und Widerrufsbelehrung in worker.js (fuer die Bestaetigungsmail). Nach jeder Aenderung der Texte: python3 recht.py
import re,sys,os,json
H=os.path.dirname(os.path.abspath(__file__));G=next(p for p in (H+'/../guthaben',) if os.path.isdir(p));sys.path.insert(0,G);sys.dont_write_bytecode=True;import rechtstexte as T
k=open(G+'/kaufen.js',encoding='utf8').read();b=re.findall(r"\['([^']+)', '([^']+)'\]",k[k.index('var BED'):k.index('window.kaufBedingungen')]);assert len(b)==6
x='<h2>Kaufbedingungen für Leckerlis</h2><ul>'+''.join('<li><b>%s:</b> %s</li>'%y for y in b)+'</ul><p>'+T.NUTZUNG['rechte']+'</p>'+re.sub(r'<h2 id="widerruf">\d+\. ','<h2>',T.NUTZUNG['belehrung']%T.TELEFON).strip()
f=H+'/worker.js';t=open(f,encoding='utf8').read();n=re.subn(r'/\*RECHT\*/.*?/\*ENDE\*/',lambda m:'/*RECHT*/const RECHT = '+json.dumps(x,ensure_ascii=False)+';/*ENDE*/',t,flags=re.S);assert n[1]==1
open(f,'w',encoding='utf8').write(n[0]);print('Rechtstexte in worker.js, Telefon fehlt noch' if '[Telefon' in x else 'Rechtstexte in worker.js')
