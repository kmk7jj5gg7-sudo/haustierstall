const fs=require('fs'),A=require('acorn'),W=require('acorn-walk'),D='/home/claude/haustierstall/docs/';
const erg=new Map();let q='';
const TX=/[a-zäöüß]{2,}/i;
const code=[];const h=fs.readFileSync(D+'index.html','utf8');
let re=/<script(?![^>]*src)[^>]*>([\s\S]*?)<\/script>/g,m;while(m=re.exec(h))code.push(['index@'+m.index,m[1]]);
for(const f of ['online','chat','recht','admin','push','hilfe','pfotania-deko','schmuck','kontakt'])code.push([f,fs.readFileSync(D+f+'.js','utf8')]);
const lit=n=>n.type==='Literal'&&typeof n.value==='string';
function teile(n){if(lit(n))return[n.value];if(n.type==='TemplateLiteral'){const r=[];n.quasis.forEach((x,i)=>{r.push(x.value.cooked);if(n.expressions[i])r.push(...slot(n.expressions[i]))});return r}
 if(n.type==='BinaryExpression'&&n.operator==='+'){return[...slot(n.left),...slot(n.right)]}return[n]}
function slot(e){if(lit(e)||e.type==='TemplateLiteral'||(e.type==='BinaryExpression'&&e.operator==='+'&&hatStr(e)))return teile(e);return[e]}
const hatStr=e=>lit(e)||e.type==='TemplateLiteral'||(e.type==='BinaryExpression'&&e.operator==='+'&&(hatStr(e.left)||hatStr(e.right)));
// kurze Auswahl aus reinen Texten ausschreiben
function wahl(e){if(e.type==='ConditionalExpression'){const a=wahl(e.consequent),b=wahl(e.alternate);return a&&b?[...a,...b]:null}if(lit(e))return[[e.value]];if(e.type==='TemplateLiteral'||(e.type==='BinaryExpression'&&hatStr(e))){const t=teile(e);return[t]}return null}
let zus=0;
function var_(t,n=0){let i=t.findIndex(x=>typeof x!=='string'&&wahl(x));if(i<0||n>3)return[t.map(x=>typeof x==='string'?x:'\u0001')];const w=wahl(t[i]);if(w.length>4)return var_([...t.slice(0,i),{type:'X'},...t.slice(i+1)],n+1);return w.flatMap(v=>var_([...t.slice(0,i),...v,...t.slice(i+1)],n+1))}
function nimm(s,src){s=s.replace(/<style[\s\S]*?<\/style>/g,'');
 for(const a of s.matchAll(/(?:placeholder|aria-label|title|alt)="([^"]*)"/g))rein(a[1],src);
 if(/[<>]/.test(s)){s=s.replace(/^[^<>]*>/,x=>/["=]|^\s*\u0001?\s*>/.test(x)?'>':x);s=s.replace(/<[^<>]*$/,'');s.split(/<[^<>]*>|>/).forEach(x=>rein(x,src))}else rein(s,src)}
const ent=s=>s.replace(/&nbsp;/g,'\u00a0').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&shy;/g,'\u00ad').replace(/&[a-z]+;/g,x=>x);
function rein(s,src){s=ent(s).replace(/\s+/g,' ').trim().replace(/\u0001(\s*\u0001)+/g,'\u0001');if(!s||s.length>900)return;const o=s.replace(/\u0001/g,'');if(!TX.test(o))return;
 if(/^[a-z0-9_\-.#:\/\[\]=*()%,;"'!?&@ {}]+$/.test(s)&&!/ [a-z]{3,} /.test(s)&&!/^[a-z]{3,}$/.test(s))return;
 if(/[{};]\s*$|^[.#][\w-]+|:\s*\d+px|rgba?\(|https?:|\bvar\(|=>|function|^M[\d.]|#[0-9a-f]{3,6}\b|linear-|font-|[a-z]-[a-z]+:|\\/.test(s))return;
 if(!erg.has(s))erg.set(s,new Set());erg.get(s).add(src)}
for(const[n,c]of code){let ast;try{ast=A.parse(c,{ecmaVersion:2023,allowReturnOutsideFunction:true})}catch(e){console.log('PARSE',n,e.message);continue}
 const inner=new Set();W.full(ast,x=>{if(x.type==='BinaryExpression'&&x.operator==='+'&&hatStr(x)){for(const y of[x.left,x.right])if(y.type==='BinaryExpression'&&hatStr(y)||lit(y)||y.type==='TemplateLiteral')inner.add(y)}
  if(x.type==='TemplateLiteral')x.expressions.forEach(y=>{if(lit(y)||y.type==='TemplateLiteral'||(y.type==='BinaryExpression'&&hatStr(y)))inner.add(y)})
  if(x.type==='Property'&&lit(x.key))inner.add(x.key);if(x.type==='MemberExpression'&&lit(x.property))inner.add(x.property);
  if(x.type==='BinaryExpression'&&/^[!=]=/.test(x.operator))[x.left,x.right].forEach(y=>lit(y)&&inner.add(y));if(x.type==='SwitchCase'&&x.test)inner.add(x.test);
  if(x.type==='CallExpression'&&x.callee.property&&/^(getElementById|querySelector|querySelectorAll|addEventListener|createElement|getItem|setItem|removeItem|add|remove|toggle|contains|closest|setAttribute|indexOf|startsWith|includes|toLocaleDateString|toLocaleString|doc|collection|where)$/.test(x.callee.property.name))x.arguments.forEach((y,i)=>{if(lit(y)&&!(x.callee.property.name==='setAttribute'&&i))inner.add(y)})});
 W.full(ast,x=>{if((lit(x)||x.type==='TemplateLiteral'||(x.type==='BinaryExpression'&&x.operator==='+'&&hatStr(x)))&&!inner.has(x)){for(const v of var_(teile(x)))nimm(v.join(''),n)}})}
nimm(h.replace(/<script[\s\S]*?<\/script>/g,'').replace(/<!--[\s\S]*?-->/g,''),'html');
const l=[...erg].map(([s,q])=>({s:s.replace(/\u0001/g,()=>'¤'),q:[...q][0]}));fs.writeFileSync('roh.json',JSON.stringify(l,null,0));
const z={};l.forEach(x=>{const k=x.q.split('@')[0];z[k]=z[k]||[0,0];z[k][0]++;z[k][1]+=x.s.length});console.log(l.length,l.reduce((a,x)=>a+x.s.length,0),z);
fs.writeFileSync('roh.txt',l.map((x,i)=>i+'|'+x.q.replace('index@','')+'|'+x.s).join('\n'))
