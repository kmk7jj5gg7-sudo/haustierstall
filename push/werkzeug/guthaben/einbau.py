# Baut das Leckerli-Konto in eine Kopie ein: python3 einbau.py <docs-Ordner> <firestore.rules oder -> [an]
# Mit "an kauf=https://…/kauf" wird auch das Kaufen eingeschaltet (Fenster, Kaufbedingungen, Nutzungsbedingungen).
# Ohne "an" bleibt der Schalter aus, dann aendert sich fuer die Spieler nichts.
import sys,shutil,os
D,R=sys.argv[1].rstrip('/')+'/',sys.argv[2];AN=len(sys.argv)>3 and sys.argv[3]=='an';KAUF=next((a[5:] for a in sys.argv if a.startswith('kauf=https://')),'') if AN else '';H=os.path.dirname(os.path.abspath(__file__))+'/'
def pat(f,l):
    t=open(f,encoding='utf8').read()
    for a,b in l:
        assert t.count(a)==1,(f,t.count(a),a[:80]);t=t.replace(a,b)
    open(f,'w',encoding='utf8').write(t)
P="S.treats=(S.treats||0)+"
import re
s=open(D+'index.html',encoding='utf8').read()
m=re.findall(r'<script src="hilfe\.js[^"]*"></script>',s);assert len(m)==1
pat(D+'index.html',[
 (m[0],m[0]+"<script>window.GUTHABEN_AN=%s;window.lkGut=(g,b)=>{S.treats=(S.treats||0)+b}</script><script src=\"guthaben.js\"></script><script>window.KAUF_AN=%s;window.KAUF_URL='%s'</script><script src=\"kaufen.js\"></script>"%('true' if AN else 'false','true' if KAUF else 'false',KAUF)),
 ("Das Kaufen ist noch nicht möglich, es kommt bald.","${window.KAUF_AN?'Bezahlt wird über Google Play oder den App Store. <a href=\"#\" onclick=\"kaufBedingungen();return false\">Kaufbedingungen</a>':'Das Kaufen ist noch nicht möglich, es kommt bald.'}"),
 ('<b style="display:block;margin-bottom:8px">${e}</b>','<b style="display:block;margin-bottom:8px">${window.KAUF_AN?kaufPreis(k):e}</b>'),
 ('<button class="b s" style="width:100%" disabled>Bald</button></div>`).join',"${window.KAUF_AN?kaufKnopf(k):'<button class=\"b s\" style=\"width:100%\" disabled>Bald</button>'}</div>`).join"),
 ("</div>`).join('')}</div></div>`+\n `<div class=\"card\"><h3>So bekommst du","</div>`).join('')}</div>${window.KAUF_AN?'<button class=\"b o big\" style=\"margin-top:12px\" onclick=\"meineKaeufe()\">'+(window.verwalterDa&&verwalterDa()?'Alle Käufe':'Meine Käufe')+'</button>':''}</div>`+\n `<div class=\"card\"><h3>So bekommst du"),
 ("if(!h[k]&&hat>=z){h[k]=1;m+=muenzen;t+=kekse;neu=true}","if(!h[k]&&hat>=z){h[k]=1;m+=muenzen;t+=kekse;if(kekse)lkGut('ml_'+k,kekse);neu=true}"),
 ("if(m||t){S.money+=m;"+P+"t;save();render()}","if(m||t){S.money+=m;save();render()}"),
 ("if(lang){"+P+"5;S.pets","if(lang){lkGut('wieder_'+Math.floor((Math.floor(Date.now()/864e5)+3)/7),5);S.pets"),
 (P+"e[1];toast('💌","lkGut('einl_'+e[0],e[1]);toast('💌"),
 ("S.money+=30;"+P+"20;neu.push","S.money+=30;lkGut('ziel_'+w,20);neu.push"),
 (P+"TPREIS;news","lkGut('tdw_'+w,TPREIS);news"),
 (P+"PREIS[x.r-1];news","lkGut('rang_'+w,PREIS[x.r-1]);news"),
 ("const t=10*(i-(+S.zs||0));S.zs=i;"+P+"t;","const t=10*(i-(+S.zs||0));for(let n=(+S.zs||0)+1;n<=i;n++)lkGut('stufe_'+n,10);S.zs=i;"),
])
pat(D+'admin.js',[
 ("S.money += z; S.treats = (S.treats || 0) + lk; S.geschenke","S.money += z; if (lk) lkGut('gesch_' + d.id, lk); S.geschenke"),
 ("' 🍪' : ''].filter(Boolean).join(' und '));\n    }\n    d.ref.delete()","' 🍪' : ''].filter(Boolean).join(' und '));\n    }\n    if (window.lkWartet && lkWartet('gesch_' + d.id)) return; // das Leckerli-Konto loescht das Geschenk nach der Buchung\n    d.ref.delete()"),
])
pat(D+'recht.js',[("fs.doc('kauf/' + uid).delete().catch(function () {});","fs.doc('kauf/' + uid).delete().catch(function () {});\n        if (window.GUTHABEN_AN) fs.doc('lk/' + uid).delete().then(function () { fs.doc('ks/' + uid).delete().catch(function () {}); return alle(fs.collection('lkb').where('u', '==', uid)); }).catch(function () {});")])
pat(D+'online.js',[("'#blatt,#fest,","'#blatt,#kauf,#fest,")])
shutil.copy(H+'guthaben.js',D+'guthaben.js');shutil.copy(H+'kaufen.js',D+'kaufen.js')
if KAUF:
    k=open(H+'kaufen.js',encoding='utf8').read();import json
    b=re.findall(r"\['([^']+)', '([^']+)'\]",k[k.index('var BED'):k.index('window.kaufBedingungen')]);assert len(b)==6
    sys.path.insert(0,H);import datetime,rechtstexte as T;TEST='.test/' in KAUF
    assert TEST or not any(x.startswith('[') for x in (T.MAIL,T.TELEFON)),'Erst Mail-Dienst und Telefon in rechtstexte.py eintragen'
    M='Januar Februar März April Mai Juni Juli August September Oktober November Dezember'.split();h=datetime.date.today();ST='Stand: %d. %s %d'%(h.day,M[h.month-1],h.year)
    for f in ('nutzung.html','datenschutz.html'):
        x=open(D+f,encoding='utf8').read();x,n=re.subn(r'Stand: \d+\. [A-Za-zä]+ \d{4}',ST,x);assert n==1;open(D+f,'w',encoding='utf8').write(x)
    N=T.NUTZUNG;pat(D+'nutzung.html',[
     ('brauchst du die Erlaubnis deiner Eltern. ','brauchst du die Erlaubnis deiner Eltern.'+N['minderjaehrig']+' '),
     ('Zurzeit kann man nichts für echtes Geld kaufen.</p>',N['kauf']+'\n<h2 id="kauf">7. Kaufbedingungen für Leckerlis</h2><ul>'+''.join('<li><b>%s:</b> %s</li>'%x for x in b)+'</ul><p>'+N['rechte']+'</p>\n'+N['belehrung']%T.TELEFON),
     ('<h2>7. Testphase und Änderungen</h2><p>Das Spiel ist noch in der Entwicklung. Funktionen, Preise und Chancen können sich ändern, Spielstände können verloren gehen oder zurückgesetzt werden.','<h2>9. Änderungen</h2><p>Funktionen, Preise und Chancen im Spiel können sich ändern. Gekaufte Leckerlis bleiben dir dabei erhalten.'),
     ('<h2>8. Haftung</h2>','<h2>10. Haftung</h2>'),('<h2>9. Beenden</h2>','<h2>11. Beenden</h2>')])
    X=T.DATENSCHUTZ;pat(D+'datenschutz.html',[
     ('<li><b>Auf deinem Gerät:</b>',X['kaeufe']+'<li><b>Auf deinem Gerät:</b>'),
     ('indem du die Benachrichtigungen ausschaltest.</p>','indem du die Benachrichtigungen ausschaltest.'+X['grund']+'</p>'),
     ('deines Browsers für Benachrichtigungen.</li></ul>','deines Browsers für Benachrichtigungen.</li>'+X['dienste']%T.MAIL+'</ul>'),
     ('Die Anbieter können technische Protokolle','</p>\n<p>'+X['dauer'].strip()+'</p>\n<p>Die Anbieter können technische Protokolle')])
    pat(D+'loeschen.html',[('Namen können auch in Stammbäumen anderer Züchter stehen bleiben.</p>','Namen können auch in Stammbäumen anderer Züchter stehen bleiben.</p>\n<h2>Was bleiben muss</h2><p>Belege über gekaufte Leckerlis müssen wir nach dem Steuerrecht 8 Jahre aufbewahren. Sie enthalten keinen Namen und keine E-Mail-Adresse. Ungenutzte Leckerlis verfallen mit dem Konto.</p>')])
    o='/'.join(KAUF.split('/')[:3])
    for f in ('index.html',):pat(D+f,[('https://securetoken.googleapis.com','https://securetoken.googleapis.com '+o)])
if R!='-':
    t=open(R).read();z="    // Zoohandlung: jedes Angebot kann nur einmal";assert t.count(z)==1 and 'match /lk/' not in t
    open(R,'w').write(t.replace(z,open(H+'regeln-teil.txt').read()+z))
