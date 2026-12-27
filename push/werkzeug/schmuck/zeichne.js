// Schmuck: liegt als Zeichnung ueber dem Tier. SITZ hat fuer jede Tierzeichnung die Halslinie (in Bildpunkten), o = Schlappohr, das davor haengt
(function(){
const bez=(P,t)=>{let q=P.map(p=>[...p]);while(q.length>1)q=q.slice(1).map((b,i)=>[q[i][0]+(b[0]-q[i][0])*t,q[i][1]+(b[1]-q[i][1])*t]);return q[0]};
const f1=x=>Math.round(x*10)/10,pf=l=>'M'+l.map(p=>f1(p[0])+' '+f1(p[1])).join('L');
const SZ='#171719';
function bau(k,art){const s=SITZ[k];if(!s)return '';const {w,h,p}=s,P=[];for(let i=0;i<p.length;i+=2)P.push([p[i],p[i+1]]);
 const L=[];let len=0,v;for(let i=0;i<=40;i++){const q=bez(P,i/40);if(v)len+=Math.hypot(q[0]-v[0],q[1]-v[1]);v=q;L.push(q)}
 const ham=P.length>3,baby=k.startsWith('b:'),W=ham?w*.0235:Math.min(len*.105,w*(baby?.041:.034)),o=ham?w*.0062:Math.min(w*(baby?.011:.0085),W*.27); // Umriss und Bandbreite
 const bei=t=>bez(P,t),tan=t=>{const a=bei(Math.max(0,t-.02)),b=bei(Math.min(1,t+.02)),l=Math.hypot(b[0]-a[0],b[1]-a[1]);return[(b[0]-a[0])/l,(b[1]-a[1])/l]};
 // Band als Flaeche: beide Enden laufen genau an der Koerperkante entlang (s.k = Winkel der Kante)
 const flaeche=br=>{const N=60,M=[...Array(N+1)].map((_,i)=>[bei(i/N),tan(i/N)]),A=[0];for(let i=1;i<=N;i++)A.push(A[i-1]+Math.hypot(M[i][0][0]-M[i-1][0][0],M[i][0][1]-M[i-1][0][1]));
  const weg=(e,d)=>{const t=M[e?N:0][1],a=s.k&&s.k[e]!=null?s.k[e]*Math.PI/180:null;let x=0;if(a!=null){const m=[-Math.sin(a),Math.cos(a)],tm=t[0]*m[0]+t[1]*m[1],nm=-t[1]*m[0]+t[0]*m[1];if(Math.abs(tm)>.25)x=-nm*d/tm;x=Math.max(-br*.62,Math.min(br*.62,x))}return x};
  const seite=d=>{const v0=weg(0,d)-o*.4,v1=weg(1,d)+o*.4,q=(i,x)=>{const[c,t]=M[i];return[c[0]-t[1]*d+t[0]*x,c[1]+t[0]*d+t[1]*x]},l=[];
   const an=x=>{if(x<=0)return q(0,x);if(x>=len)return q(N,x-len);let i=0;while(i<N&&A[i+1]<x)i++;return q(i,x-A[i])};l.push(an(v0));for(let i=0;i<=N;i++)if(A[i]>v0+br*.12&&A[i]<len+v1-br*.12)l.push(q(i,0));l.push(an(len+v1));return l};
  return pf([...seite(-br/2),...seite(br/2).reverse()])+'Z'};
 const band=(br,c,gl)=>{const d=flaeche(br);return `<path d="${d}" fill="${c}" stroke="${SZ}" stroke-width="${f1(o*2)}" stroke-linejoin="round"/><path d="${d}" fill="${c}"/>`+`${gl?`<path d="${pf(L.slice(1,-1).map((q,i)=>{const t=tan((i+1)/40);return[q[0]+t[1]*br*.26,q[1]-t[0]*br*.26]}))}" fill="none" stroke="#fff" stroke-opacity=".38" stroke-width="${f1(br*.16)}" stroke-linecap="round"/>`:''}`};
 const T=.2,[mx,my]=bei(T),u=W*(ham?1.3:1.02);const g=(x,y,s,r,i)=>`<g transform="translate(${f1(x)} ${f1(y)})${r?` rotate(${f1(r)})`:''} scale(${(s).toFixed(3)})">${i}</g>`;const sw=o/u; // Strichstaerke in Einheiten
 const ring=y=>`<circle cx="0" cy="${y}" r=".3" fill="none" stroke="${SZ}" stroke-width="${(.2+sw*1.2).toFixed(3)}"/><circle cx="0" cy="${y}" r=".3" fill="none" stroke="#f2c230" stroke-width=".2"/>`;
 let r='',vor='';
 if(art==='herz')r=band(W,'#e23b4e',1)+g(mx,my,u,0,ring(.75)+`<path d="M0 2.75C-1.5 1.75-1.35.9-.68.9-.3.9 0 1.2 0 1.42 0 1.2.3.9.68.9 1.35.9 1.5 1.75 0 2.75Z" fill="#f7c531" stroke="${SZ}" stroke-width="${sw.toFixed(3)}" stroke-linejoin="round"/><path d="M-.75 1.35q.05-.2.25-.22" stroke="#fff" stroke-width=".14" fill="none" stroke-linecap="round"/>`);
 else if(art==='glocke')r=band(W,'#1f8a5b',1)+g(mx,my,u,0,ring(.72)+`<circle cx="0" cy="1.75" r=".88" fill="#f7c531" stroke="${SZ}" stroke-width="${sw.toFixed(3)}"/><path d="M-.86 1.62H.86" stroke="${SZ}" stroke-width="${(sw*.8).toFixed(3)}"/><circle cx="0" cy="2.05" r=".17" fill="${SZ}"/><path d="M0 2.1V2.6" stroke="${SZ}" stroke-width="${sw.toFixed(3)}"/><path d="M-.45 1.3q.12-.2.32-.22" stroke="#fff" stroke-width=".15" fill="none" stroke-linecap="round"/>`);
 else if(art==='tuch'){const a=.01,b=P.length>3?.56:.74,seg=[];for(let i=0;i<=16;i++)seg.push(bei(a+(b-a)*i/16));const e=bei(b),an=bei(a),tl=Math.min(len,w*(P.length>3?.34:.4)),sp=[mx+(e[0]-an[0])*.1,Math.max(an[1],my)+tl*.36];
  const d=pf(seg)+`Q${f1(e[0]*.6+sp[0]*.4)} ${f1(e[1]*.35+sp[1]*.65)} ${f1(sp[0])} ${f1(sp[1])}Q${f1(an[0]*.55+sp[0]*.45)} ${f1(an[1]*.45+sp[1]*.55)} ${f1(an[0])} ${f1(an[1])}Z`;
  const pt=(_,x,c)=>{const q=bei(a+(b-a)*x);return[q[0]+(sp[0]-q[0])*c,q[1]+(sp[1]-q[1])*c]};const id='sc'+Math.random().toString(36).slice(2,8);
  r=`<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="#d9333f" stroke="${SZ}" stroke-width="${f1(o*2)}" stroke-linejoin="round"/><g clip-path="url(#${id})">${[[.16,.3],[.42,.3],[.68,.27],[.92,.2],[.25,.55],[.62,.52],[.42,.78]].map(([x,c])=>{const q=pt(0,x,c);return`<circle cx="${f1(q[0])}" cy="${f1(q[1])}" r="${f1(W*.24)}" fill="#fff"/>`}).join('')}</g>`+band(W*.85,'#b5222e',0)}
 else if(art==='fliege'){const t=tan(T),deg=Math.atan2(t[1],t[0])*180/Math.PI;r=band(W*.72,'#1b2f66',0);vor=g(mx,my,u*1.05,deg*.55,`<path d="M-.3 0C-.9-1.05-1.75-1.2-2.1-.95-2.3-.5-2.3.5-2.1.95-1.75 1.2-.9 1.05-.3 0ZM.3 0C.9-1.05 1.75-1.2 2.1-.95 2.3-.5 2.3.5 2.1.95 1.75 1.2.9 1.05.3 0Z" fill="#2f5fd0" stroke="${SZ}" stroke-width="${sw.toFixed(3)}" stroke-linejoin="round"/><path d="M-1.8-.55-.9-.15M-1.8.55-.9.15M1.8-.55.9-.15M1.8.55.9.15" stroke="#17357f" stroke-width=".13" stroke-linecap="round"/><rect x="-.46" y="-.52" width=".92" height="1.04" rx=".32" fill="#3f74ea" stroke="${SZ}" stroke-width="${sw.toFixed(3)}"/>`)}
 else if(art==='perlen'||art==='blumen'){const pe=art==='perlen',ab=pe?W*.92:W*1.5,n=Math.max(6,Math.round(len/ab)),q=[];let i=0;const S=[0];for(let j=1;j<L.length;j++)S.push(S[j-1]+Math.hypot(L[j][0]-L[j-1][0],L[j][1]-L[j-1][1]));
  for(let a=0;a<=n;a++){const z=len*a/n;while(i<L.length-2&&S[i+1]<z)i++;const c=(z-S[i])/((S[i+1]-S[i])||1);q.push([L[i][0]+(L[i+1][0]-L[i][0])*c,L[i][1]+(L[i+1][1]-L[i][1])*c])}
  if(pe)r=q.map(x=>`<circle cx="${f1(x[0])}" cy="${f1(x[1])}" r="${f1(ab*.52)}" fill="#fbf4ea" stroke="${SZ}" stroke-width="${f1(o*.62)}"/><circle cx="${f1(x[0]-ab*.14)}" cy="${f1(x[1]-ab*.16)}" r="${f1(ab*.13)}" fill="#fff"/>`).join('');
  else{const F=['#f48fb1','#ffd54a','#ffffff','#b39ddb'];r=`<path d="${pf(L)}" fill="none" stroke="${SZ}" stroke-width="${f1(W*.36+2*o)}"/><path d="${pf(L)}" fill="none" stroke="#4c9a4a" stroke-width="${f1(W*.36)}"/>`+q.map((x,j)=>g(x[0],x[1],ab*.62,j*31,`<g stroke="${SZ}" stroke-width="${(o*.6/(ab*.62)).toFixed(3)}">${[0,72,144,216,288].map(a=>`<circle transform="rotate(${a})" cx="0" cy="-.5" r=".42" fill="${F[j%4]}"/>`).join('')}</g><circle r=".36" fill="${j%4===1?'#e8743b':'#f7c531'}"/>`)).join('')}}
 let fell='',haar='';if(ham){const T0=.26,T1=.66,k1=[],aus=a=>{const x=Math.max(0,Math.min(1,(a-T0)/(T1-T0)));return -W*.5-o+(W+2.4*o)*x*x*(3-2*x)};
  // die Backe liegt ueber dem Band: weiche Linie, die das Band nach hinten zudeckt
  for(let i=0;i<=30;i++){const a=T0+(T1-T0)*i/30,c=bei(a),t=tan(a),l=aus(a);k1.push([c[0]-t[1]*l,c[1]+t[0]*l])}
  const c0=bei(T0),t0=tan(T0),H=W*4,hin=[];for(let i=20;i>=0;i--){const a=T1+(1-T1)*i/20,c=bei(a),t=tan(a);hin.unshift([c[0]-t[1]*W*4,c[1]+t[0]*W*4])}
  const e=v,te=tan(1);fell=pf([[c0[0]+t0[1]*H,c0[1]-t0[0]*H],...k1,...hin,[e[0]+te[0]*W*6-te[1]*W*4,e[1]+te[1]*W*6+te[0]*W*4],[e[0]+te[0]*W*6+te[1]*W*6,e[1]+te[1]*W*6-te[0]*W*6]])+'Z';
  const m=k1.slice(art==='perlen'||art==='blumen'?9:5);
  haar=`<path d="${pf(m)}" fill="none" stroke="${SZ}" stroke-width="${f1(o*.75)}" stroke-linecap="round" stroke-linejoin="round"/>`}
 // Schlappohr: schaut hinter dem Ohr nur noch ein Rest heraus, bleibt er weg (sonst liegt dort eine einzelne Perle)
 let rest='';if(s.o){const in_=q=>{let d=false;for(let i=0,j=s.o.length-1;i<s.o.length;j=i++){const a=s.o[i],b=s.o[j];if(a[1]>q[1]!==b[1]>q[1]&&q[0]<(b[0]-a[0])*(q[1]-a[1])/(b[1]-a[1])+a[0])d=!d}return d};let i=L.length-1,vis=0;while(i>0&&!in_(L[i])){vis+=Math.hypot(L[i][0]-L[i-1][0],L[i][1]-L[i-1][1]);i--}
  if(i>0&&vis<w*.075)rest=`<circle cx="${f1(v[0])}" cy="${f1(v[1])}" r="${f1(vis+W*2)}"/>`}
 const cid='so'+Math.random().toString(36).slice(2,8);
 return `<svg class="smk" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">${s.o||fell?`<mask id="${cid}" maskUnits="userSpaceOnUse" x="-60" y="-60" width="${w+120}" height="${h+120}"><path fill="#fff" d="M-60-60H${w+60}V${h+60}H-60Z"/>${fell?`<path d="${fell}"/>`:`<path d="${pf(s.o)}Z" stroke="#000" stroke-width="${f1(w*.016)}" stroke-linejoin="round"/>${rest}`}</mask><g mask="url(#${cid})">${r}</g>${haar}`:r}${vor}</svg>`}
window.schmuckBild=bau;window.SCHMUCKARTEN=['herz','glocke','tuch','fliege','perlen','blumen'];
})();
