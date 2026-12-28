import json,re
l=json.load(open('roh.json'));o=[];seen={}
L=r'A-Za-zÄÖÜäöüßé'
for x in l:
    s=x['s'];q=x['q']
    if re.fullmatch(r'[a-z_0-9]+(\+[a-z_0-9]+)*',s) and len(s)<30: 
        continue
    if re.search(r'data-|="|onclick|\bnull\b|[a-z]\(|\)\.|^\w+/¤$|^\w+/¤/\w+$|^#\w|[a-z]:¤|&&|\|\|',s):continue
    s2=re.sub(r'^[^'+L+r'0-9¤(„+−-]+','',s).strip()          # Symbole vorne weg
    s2=re.sub(r'[\s·🪙🦴🐾❤️✨🎉⭐🏆✅🔒›👑💎]+$','',s2)
    if len(re.sub('[^'+L+']','',s2))<2:continue
    if re.fullmatch(r'¤?[a-z]{1,3}¤?',s2) and s2 not in('von','und','mit','bis','ab','am','für','bei','vor','in'):continue
    if s2 in seen:continue
    seen[s2]=1;o.append((s2,q))
json.dump([a for a,_ in o],open('texte.json','w'),ensure_ascii=False)
open('texte.txt','w').write('\n'.join(f'{i}|{a}' for i,(a,q) in enumerate(o)))
import collections
print(len(o),sum(len(a) for a,_ in o),collections.Counter(q.split('@')[0] for _,q in o))
adm=[i for i,(a,q) in enumerate(o) if q=='admin'];print(adm[0],adm[-1])
