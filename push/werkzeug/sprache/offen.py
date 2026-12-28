import json,re,sys
l=sys.argv[1];i={'en':0,'pl':1}[l]
D={}
s=open('/home/claude/haustierstall/docs/sprache-%s.js'%l,encoding='utf8').read();D=json.loads(s[s.index('(',s.index('spracheLos'))+1:s.rindex(')')])
wo=lambda x:set(re.findall('[a-zäöüßA-ZÄÖÜąćęłńóśźżĄĆĘŁŃÓŚŹŻ]{2,}',x))
de=set().union(*[wo(k) for k in D]);z=set().union(*[wo(k) for k in D.values()]);nur=de-z
n=0
for x in open('/tmp/offen_%s.txt'%l,encoding='utf8').read().split('\n'):
    a=x.rsplit('   <',1)[0]
    if wo(a)&nur: n+=1;print(x[:230])
print(n)

m=0
for u,g in json.load(open('/tmp/alle_%s.json'%l)):
    if wo(u)&nur: m+=1;print('GEMISCHT',u[:200],'  <=  ',g[:200])
print(m)
