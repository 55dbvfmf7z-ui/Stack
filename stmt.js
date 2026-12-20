// ---- credit card statements: read a PDF (or CSV / pasted text), update balance, minimum, due date, rate and transactions
// --- minimal PDF text extraction (no libraries): inflate content streams, read text operators, map fonts via ToUnicode
async function pdfText(buf){let u=new Uint8Array(buf),L=u.length,s='';for(let i=0;i<L;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,Math.min(L,i+8192)));
 let dcr=null;if(/\/Encrypt\b/.test(s))dcr=await pdfDecryptor(s);
 let re=/(\d+)\s+(\d+)\s+obj\b((?:(?!endobj)[\s\S]){0,1500}?)\bstream\r?\n/g,m,outs=[];
 while(m=re.exec(s)){let dict=m[3],onum=+m[1],ogen=+m[2],st=re.lastIndex,en=s.indexOf('endstream',st);if(en<0)break;let e=en;while(e>st&&(s.charCodeAt(e-1)==10||s.charCodeAt(e-1)==13))e--;re.lastIndex=en;
  if(/\/Subtype\s*\/Image|\/DCTDecode|\/JPXDecode/.test(dict))continue;let data=u.subarray(st,e);if(dcr&&!/\/Type\s*\/XRef/.test(dict)){try{data=await dcr(onum,ogen,data)}catch(_){continue}}
  if(/\/ASCII85Decode/.test(dict)){let t=String.fromCharCode.apply(null,data).replace(/\s/g,'');t=t.replace(/^<~/,'');let z=t.indexOf('~>');if(z>=0)t=t.slice(0,z);let o=[],g=[];for(const ch of t){if(ch=='z'&&!g.length){o.push(0,0,0,0);continue}g.push(ch.charCodeAt(0)-33);if(g.length==5){let v=g.reduce((a,c)=>a*85+c,0);o.push(v>>>24&255,v>>>16&255,v>>>8&255,v&255);g=[]}}if(g.length){let k=g.length;while(g.length<5)g.push(84);let v=g.reduce((a,c)=>a*85+c,0);o.push(...[v>>>24&255,v>>>16&255,v>>>8&255,v&255].slice(0,k-1))}data=new Uint8Array(o);dict=dict.replace('/ASCII85Decode','')}
  if(/\/FlateDecode/.test(dict)){try{let ds=new DecompressionStream('deflate'),w=ds.writable.getWriter();w.write(data).catch(()=>{});w.close().catch(()=>{});let ab=await new Response(ds.readable).arrayBuffer(),b=new Uint8Array(ab),t='';for(let i=0;i<b.length;i+=8192)t+=String.fromCharCode.apply(null,b.subarray(i,Math.min(b.length,i+8192)));outs.push(t)}catch(_){}}
  else if(!/\/Filter/.test(dict)){let t='';for(let i=0;i<data.length;i+=8192)t+=String.fromCharCode.apply(null,data.subarray(i,Math.min(data.length,i+8192)));outs.push(t)}}
 let map={},w2=0,w1=0,hx=h=>h.replace(/\s/g,'').toUpperCase(),uni=h=>{let r='';for(let i=0;i<h.length;i+=4)r+=String.fromCharCode(parseInt(h.substr(i,4),16));return r};
 outs.filter(t=>/begincmap|beginbfchar|beginbfrange/.test(t)).forEach(t=>{let b;
  for(const blk of t.match(/beginbfchar([\s\S]*?)endbfchar/g)||[])for(const x of blk.matchAll(/<([0-9a-fA-F\s]+)>\s*<([0-9a-fA-F\s]+)>/g)){let k=hx(x[1]);map[k]=uni(hx(x[2]));k.length>2?w2++:w1++}
  for(const blk of t.match(/beginbfrange([\s\S]*?)endbfrange/g)||[])for(const x of blk.matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*(<[0-9a-fA-F]+>|\[[^\]]*\])/g)){let a=parseInt(x[1],16),z=parseInt(x[2],16),n=x[1].length;if(z-a>5000)continue;
   if(x[3][0]=='<'){let d=parseInt(hx(x[3].slice(1,-1)),16);for(let c=a;c<=z;c++){map[c.toString(16).toUpperCase().padStart(n,'0')]=String.fromCodePoint(d+c-a);n>2?w2++:w1++}}
   else{let arr=[...x[3].matchAll(/<([0-9a-fA-F]+)>/g)];arr.forEach((y,j)=>{map[(a+j).toString(16).toUpperCase().padStart(n,'0')]=uni(hx(y[1]))})}}});
 const dec=(bytes,isHex)=>{let H=bytes.map(c=>c.toString(16).toUpperCase().padStart(2,'0'));
  if(w2>w1&&bytes.length%2==0){let r='',ok=0;for(let i=0;i<H.length;i+=2){let k=H[i]+H[i+1];if(map[k]!=null){r+=map[k];ok++}else r+=String.fromCharCode(bytes[i+1])}if(ok>=H.length/4)return r}
  if(w1){let r='',ok=0;H.forEach((k,i)=>{if(map[k]!=null){r+=map[k];ok++}else r+=String.fromCharCode(bytes[i])});if(ok>H.length/2||!isHex)return ok?r:bytes.map(c=>String.fromCharCode(c)).join('')}
  return bytes.map(c=>String.fromCharCode(c)).join('')};
 let lines=[],cur='',lastY=null;const nl=()=>{if(cur.trim())lines.push(cur.replace(/\s+/g,' ').trim());cur=''};
 outs.filter(t=>/\bBT\b/.test(t)&&/T[jJ]/.test(t)).forEach(t=>{let i=0,n=t.length,st=[],y=0,lead=12;
  const lit=()=>{let b=[],d=1;i++;while(i<n&&d){let c=t[i];if(c=='\\'){i++;let e=t[i];if(/[0-7]/.test(e)){let o=e;while(o.length<3&&/[0-7]/.test(t[i+1]))o+=t[++i];b.push(parseInt(o,8)&255)}else if(e=='\n'||e=='\r'){if(e=='\r'&&t[i+1]=='\n')i++}else b.push(({n:10,r:13,t:9,b:8,f:12}[e]??e.charCodeAt(0))&255);i++;continue}if(c=='(')d++;else if(c==')'){d--;if(!d){i++;break}}b.push(c.charCodeAt(0)&255);i++}return{s:dec(b,0)}};
  const hexs=()=>{let j=t.indexOf('>',i);let h=t.slice(i+1,j).replace(/\s/g,'');i=j+1;if(h.length%2)h+='0';let b=[];for(let k=0;k<h.length;k+=2)b.push(parseInt(h.substr(k,2),16));return{s:dec(b,1)}};
  let gap=0;const moveY=ny=>{y=ny;gap=1},place=()=>{if(lastY!=null&&Math.abs(y-lastY)>1.5)nl();else if(gap&&cur&&!/\s$/.test(cur))cur+=' ';lastY=y;gap=0};
  while(i<n){let c=t[i];
   if(c=='%'){while(i<n&&t[i]!='\n'&&t[i]!='\r')i++;continue}
   if(/\s/.test(c)){i++;continue}
   if(c=='('){st.push(lit());continue}
   if(c=='<'&&t[i+1]=='<'){i+=2;continue}if(c=='>'&&t[i+1]=='>'){i+=2;continue}
   if(c=='<'){st.push(hexs());continue}
   if(c=='['){st.push('[');i++;continue}
   if(c==']'){let a=[];while(st.length&&st[st.length-1]!=='[')a.unshift(st.pop());st.pop();st.push({a});i++;continue}
   if(c=='/'){let j=i+1;while(j<n&&!/[\s\/\[\]()<>{}%]/.test(t[j]))j++;st.push(t.slice(i,j));i=j;continue}
   let j=i;while(j<n&&!/[\s\/\[\]()<>{}%]/.test(t[j]))j++;let w=t.slice(i,j);i=j||i+1;if(j==i)i++;
   if(/^[-+.\d]+$/.test(w)){st.push(+w);continue}
   switch(w){
    case'Tj':{let x=st.pop();if(x&&x.s!=null){place();cur+=x.s}break}
    case'TJ':{let x=st.pop();if(x&&x.a){place();x.a.forEach(e=>{if(typeof e=='number'){if(e<-180&&!/\s$/.test(cur))cur+=' '}else if(e&&e.s!=null)cur+=e.s})}break}
    case"'":case'"':{let x=st.pop();moveY(y-lead);if(x&&x.s!=null){place();cur+=x.s}break}
    case'Td':case'TD':{let ty=+st.pop(),tx=+st.pop();if(w=='TD')lead=-ty;if(Math.abs(ty)>.5)moveY(y+ty);else if(tx>0)gap=1;break}
    case'Tm':{let f=+st.pop();st.pop();st.pop();st.pop();st.pop();st.pop();moveY(f);break}
    case'T*':moveY(y-lead);break;
    case'TL':lead=+st.pop();break;
    case'ET':break;
    default:st.length=0}
   if(st.length>400)st.length=0}nl();lastY=null});
 return lines.join('\n')}
// --- read the statement text
const SMO={jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,sept:8,oct:9,nov:10,dec:11},
 stM=v=>{let s=String(v).replace(/[$\s,]/g,''),neg=/^-|^\(|CR$|-$/i.test(s);let n=parseFloat(s.replace(/[^\d.]/g,''));return isNaN(n)?null:neg?-n:n},
 MONEY=/-?\$?\s?\(?\d{1,3}(?:,\d{3})*\.\d{2}\)?(?:\s?CR\b)?|-?\$?\s?\d+\.\d{2}/i,
 DATEP=/(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})|([A-Za-z]{3,9})\.?\s+(\d{1,2}),?\s+(\d{4})|(\d{1,2})\s+([A-Za-z]{3,9})\.?,?\s+(\d{4})|(\d{1,2})\/(\d{1,2})\/(\d{2,4})/;
function stDate(s){let m=String(s).match(DATEP);if(!m)return null;let y,mo,d;
 if(m[1]){y=+m[1];mo=m[2]-1;d=+m[3]}else if(m[4]){mo=SMO[m[4].slice(0,m[4].toLowerCase().startsWith('sept')?4:3).toLowerCase()];d=+m[5];y=+m[6]}else if(m[7]){mo=SMO[m[8].slice(0,3).toLowerCase()];d=+m[7];y=+m[9]}else{mo=m[10]-1;d=+m[11];y=+m[12];if(y<100)y+=2000;if(mo>11){[mo,d]=[d-1,mo+1]}}
 if(mo==null||isNaN(mo)||!d||d>31)return null;return iso(new Date(y,mo,d,12))}
function stParse(txt){let T=txt.replace(/\u00a0/g,' ').replace(/[ \t]+/g,' '),o={},
 after=(re,kind,span=140)=>{let r=new RegExp(re.source,'gi'),m;while(m=r.exec(T)){let w=T.slice(m.index+m[0].length,m.index+m[0].length+span);if(kind=='$'){let a=w.match(MONEY);if(a)return stM(a[0])}else if(kind=='d'){let a=stDate(w);if(a)return a}else{let a=w.match(/(\d{1,2}(?:\.\d{1,3})?)\s?%/);if(a&&+a[1]>0&&+a[1]<40)return +a[1]}}return null};
 for(const re of[/new\s+balance/,/(?<!previous\s{1,3})statement\s+balance/,/closing\s+balance/,/total\s+balance/,/balance\s+owing/,/total\s+(?:amount\s+)?due(?!\s*date)/]){o.bal=after(re,'$');if(o.bal!=null)break}
 o.prev=after(/previous\s+(?:statement\s+)?balance/,'$');
 o.min=after(/minimum\s+(?:payment|amount)(?:\s+due)?/,'$');
 o.due=after(/payment\s+due\s+date|due\s+date|please\s+pay\s+by|pay\s+by/,'d',80);
 o.date=after(/statement\s+(?:closing\s+)?date|closing\s+date/,'d',80);
 if(!o.date){let p=T.match(new RegExp('statement\\s+period[^\\n]{0,10}?[:\\s]([^\\n]{6,60})','i'));if(p){let ds=[...p[1].matchAll(new RegExp(DATEP.source,'g'))].map(x=>stDate(x[0])).filter(Boolean);if(ds.length)o.date=ds[ds.length-1]}}
 o.limit=after(/credit\s+limit/,'$',60);
 o.rate=after(/purchases?\b[^\n%]{0,40}?(?=\d{1,2}\.\d)|annual\s+interest\s+rates?|interest\s+rates?|purchase\s+rate|\bAPR\b/,'%',160);
 o.int=after(/interest\s+charged|interest\s+charges|purchase\s+interest|total\s+interest/,'$',60);
 // transactions
 let ref=o.date?D(o.date):new Date(),rows=[],lineRe=/^\s*([A-Za-z]{3})\.?\s+(\d{1,2})(?:\s+([A-Za-z]{3})\.?\s+(\d{1,2}))?\s+(.+?)\s+(-?\$?\s?\(?[\d,]+\.\d{2}\)?)\s*(CR|-)?\s*$/i,
  numRe=/^\s*(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?(?:\s+\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)?\s+(.+?)\s+(-?\$?\s?\(?[\d,]+\.\d{2}\)?)\s*(CR|-)?\s*$/i,
  skip=/balance|minimum|payment\s+due|interest\s+rate|credit\s+limit|available\s+credit|statement|total\s|subtotal|amount\s+due|page\s+\d/i;
 T.split('\n').forEach(l=>{let m=l.match(lineRe),mo,d,y,desc,a,cr;
  if(m&&SMO[m[1].toLowerCase()]!=null){mo=SMO[m[1].toLowerCase()];d=+m[2];desc=m[5];a=m[6];cr=m[7]}
  else if(m=l.match(numRe)){mo=m[1]-1;d=+m[2];y=m[3]?(+m[3]<100?2000+ +m[3]:+m[3]):null;desc=m[4];a=m[5];cr=m[6];if(mo>11)return}else return;
  if(skip.test(desc)||desc.length<2)return;if(y==null){y=ref.getFullYear();if(mo>ref.getMonth()+1)y--}
  let v=stM(a);if(v==null)return;if(cr)v=-Math.abs(v);rows.push({date:iso(new Date(y,mo,d,12)),name:desc.replace(/\s+/g,' ').slice(0,70),raw:-v})});
 o.rows=rows;return o}
// --- review screen (reuses the statement-import review for the transaction list)
let CS=null;
function stOpen(id){let L=S.debts.filter(d=>d.type=='Credit card'||d.limit||/card|visa|master|amex/i.test(d.name));if(!L.length)L=S.debts;if(!L.length)return toast('Add your credit card under Debt first');id=id||L[0].id;
 $('#m').innerHTML=`<div class=mb onmousedown="if(event.target==this)cm()"><div class=md style="max-width:520px"><h3>Update from a card statement</h3><p class="sm mut" style="margin-bottom:12px">STACK reads the balance, minimum payment, due date, interest rate and transactions, then shows them to you before changing anything.</p>
 <label>Card<select id=st_card>${L.map(d=>`<option value="${d.id}" ${d.id==id?'selected':''}>${esc(d.name)}</option>`).join('')}</select></label>
 <label class="btn" style="display:flex;cursor:pointer;margin:6px 0 4px">Choose statement (PDF or CSV)<input type=file accept=".pdf,.csv,application/pdf,text/csv" hidden onchange="stFile(this)"></label>
 <div class="sm mut" style="margin:10px 0 4px">Or open the PDF, select all the text, copy it, and paste it here:</div><textarea id=st_txt rows=4 style="width:100%;background:var(--c2);border:1px solid var(--line);color:var(--tx);border-radius:12px;padding:10px;font:inherit;font-size:13px" placeholder="Paste statement text"></textarea>
 <div class=row style="margin-top:10px"><button class="btn gh s" onclick="let t=$('#st_txt').value;if(t.trim())stReview(stParse(t),'Pasted text');else toast('Paste the statement text first')">Read pasted text</button><button class="btn gh s" onclick=cm()>Cancel</button></div>
 <p class="sm mut" style="margin-top:12px">The file is read on this device only and is not saved or uploaded anywhere.</p></div></div>`}
async function stFile(el){let f=el.files[0];if(!f)return;el.value='';
 if(/\.csv$/i.test(f.name)||f.type=='text/csv'){let rows=imParse(await f.text());if(!rows)return toast('Could not find date and amount columns in that file');return stReview({rows},f.name)}
 toast('Reading statement…');let t='',why='',enc=false;try{let buf=await f.arrayBuffer(),hd=new TextDecoder('latin1').decode(new Uint8Array(buf).subarray(0,Math.min(buf.byteLength,4e6)));enc=/\/Encrypt\b/.test(hd);t=await pdfText(buf)}catch(e){why=String(e.message||e)}
 let o=stParse(t);if(!t.trim()){let msg=enc?"This PDF is locked in a way STACK can't open (it may need a password). Open it, select all the text, copy it, and paste it below.":/unsupported/.test(why)?"This PDF uses protection STACK doesn't support. Copy and paste its text below instead.":"STACK couldn't find any text in this PDF. It may be a scanned image. Copy and paste the text below if you can, or download the CSV version.";
  let el=$('#st_txt');if(el){el.focus();el.insertAdjacentHTML('beforebegin',`<div class="warn" style="margin-top:8px">${msg}</div>`)}else toast(msg);return}
 o.text=t;if(o.bal==null&&o.min==null&&!o.rows.length)toast("STACK read the PDF but couldn't spot the totals. Fill them in, or see the text it read at the bottom.");
 stReview(o,f.name)}
function stReview(o,file){let id=$('#st_card')?.value||CS?.debt;let d=S.debts.find(x=>x.id==id);if(!d)return;
 CS={text:o.text||'',debt:id,file,date:o.date||'',bal:o.bal??'',prev:o.prev??'',min:o.min??'',due:o.due||'',rate:o.rate??'',limit:o.limit??'',int:o.int??'',sync:o.bal!=null};
 let rows=(o.rows||[]).slice().sort((a,b)=>a.date.localeCompare(b.date));IM={rows:rows.map((r,i)=>({...r,id:i,on:1})),flip:0,hist:imHist(),tid:'d:'+id,bal:'',file:file+' · '+d.name};imTarget();IM.rows.forEach(imGuess);imDups();imShow()}
const stAt=(d,date)=>d.bal0+sum(S.tx.filter(t=>t.date<=date),t=>(t.acct==d.id&&t.type=='expense'?t.amt:0)-(t.debt==d.id&&t.type=='debtpay'?t.amt-(t.int||0):0));
{const s0=imShow;imShow=function(){s0();if(!CS||IM.tid!='d:'+CS.debt)return;let md=$('#m .md'),d=S.debts.find(x=>x.id==CS.debt);if(!md||!d)return;
 md.querySelector('h3').textContent='Review card statement';[...md.querySelectorAll('label')].find(l=>/This statement is for/.test(l.textContent))?.remove();[...md.querySelectorAll('label')].find(l=>/closing balance/i.test(l.textContent))?.remove();
 let f=(k,l,ty,cur)=>`<label style="margin:0">${l}<input type=${ty} step=any value="${CS[k]}" onchange="CS.${k}=this.value;imShow()">${cur!=null&&cur!==''?`<span class=hint>STACK now: ${cur}</span>`:''}</label>`;
 let n=IM.rows.filter(r=>r.on).length,eff=sum(IM.rows,imEff),bal=CS.bal===''?null:+CS.bal,at=CS.date?stAt(d,CS.date)+eff:null,diff=bal!=null&&at!=null?bal-at:null;
 md.querySelector('h3').insertAdjacentHTML('afterend',`<div class="card" style="background:var(--c2);margin:4px 0 12px"><b>${esc(d.name)} statement</b><div class=stgrid style="margin-top:8px">
  ${f('date','Statement date','date')}${f('bal','Statement balance','number',fmt(db(d)))}${f('min','Minimum payment','number',fmt(d.min||0))}${f('due','Payment due date','date',d.due?'day '+d.due:'')}${f('rate','Interest rate %','number',d.rate+'%')}${f('limit','Credit limit','number',d.limit?fmt(d.limit):'')}${f('prev','Previous balance','number')}${f('int','Interest charged','number')}</div>
  ${bal!=null&&diff!=null?`<label class=row style="margin:10px 0 0;flex-wrap:nowrap"><input type=checkbox ${CS.sync?'checked':''} onchange="CS.sync=this.checked;imShow()"><span class=sm>${Math.abs(diff)<.005?'<b class=pos>STACK will match the statement balance.</b>':`Match STACK to the statement balance. After adding ${n} transaction${n==1?'':'s'}, STACK would show ${fmt(at)} on ${fd(CS.date)}, ${fmt(Math.abs(diff))} ${diff>0?'less':'more'} than the statement. Ticking this adjusts the card by ${diff>0?'+':'−'}${fmt(Math.abs(diff))}.`}</span></label>`:bal!=null?'<div class="sm mut" style="margin-top:8px">Add the statement date to check the balance.</div>':''}
  <div class="sm mut" style="margin-top:8px">Check these against your statement. Blank fields are left unchanged.</div>${CS.text?`<details style="margin-top:10px"><summary class=sm style="cursor:pointer;color:var(--g)">See the text STACK read from your PDF</summary><pre class=sttxt>${esc(CS.text.slice(0,6000))}</pre><button type=button class="btn gh s" onclick="stCopy()">Copy it (long numbers hidden)</button><div class="sm mut" style="margin-top:6px">If a total wasn't picked up, paste this to Claude and the reader can be adjusted for your bank.</div></details>`:''}</div>`);
 let b=[...md.querySelectorAll('button')].find(x=>/^Add \d+ transaction/.test(x.textContent));if(b)b.textContent=n?`Update card and add ${n} transaction${n==1?'':'s'}`:'Update card'}}
{const g0=imGo;imGo=function(){if(!CS||IM.tid!='d:'+CS.debt){CS=null;return g0()}let c=CS,d=S.debts.find(x=>x.id==c.debt);CS=null;
 if(IM.rows.some(r=>r.on))g0();else{cm()}if(!d)return;let num=v=>v===''||v==null||isNaN(+v)?null:+v,adj=0;
 if(num(c.min)!=null)d.min=num(c.min);if(c.due)d.due=D(c.due).getDate();if(num(c.rate)!=null&&num(c.rate)>0)d.rate=num(c.rate);if(num(c.limit)!=null&&num(c.limit)>0)d.limit=num(c.limit);
 if(c.sync&&num(c.bal)!=null&&c.date){adj=num(c.bal)-stAt(d,c.date);if(Math.abs(adj)>=.005)d.bal0+=adj;else adj=0}
 d.st={date:c.date,bal:num(c.bal),prev:num(c.prev),min:num(c.min),due:c.due,rate:num(c.rate),limit:num(c.limit),int:num(c.int),file:c.file,at:today(),adj:+adj.toFixed(2)};(d.stH??=[]).push(d.st);if(d.stH.length>24)d.stH.shift();
 save();render();toast(`${d.name} updated from statement${adj?` (balance adjusted ${adj>0?'+':'−'}${fmt(Math.abs(adj))})`:''}`)}}
{const d0=imDups;imDups=function(){d0();let t=IM.target;if(!t.debt)return;IM.rows.forEach(r=>{if(r.dup||!/interest|intérêt/i.test(r.name))return;let a=Math.abs(r.raw);if(S.tx.some(x=>((x.type=='debtpay'&&x.debt==t.debt.id&&Math.abs((x.int||0)-a)<.005)||(x.type=='expense'&&x.acct==t.debt.id&&Math.abs(x.amt-a)<.005&&/interest/i.test(x.name+x.cat)))&&Math.abs((D(x.date)-D(r.date))/864e5)<=25)){r.dup=1;r.on=0;r.note='Interest already recorded.'}})}}
function stCopy(){let t=(CS&&CS.text||'').replace(/\b\d[\d ]{6,}\d\b/g,m=>m.replace(/\d/g,'#'));navigator.clipboard?.writeText(t).then(()=>toast('Copied, with long numbers hidden'),()=>toast('Could not copy'))}
const stPaid=(d,since)=>sum(S.tx.filter(t=>t.type=='debtpay'&&t.debt==d.id&&t.date>since),t=>t.amt)+sum(S.tx.filter(t=>t.type=='expense'&&t.refund&&t.acct==d.id&&t.date>since),t=>-t.amt);
// --- advice panel on each card
function stPanel(d){let st=d.st,b=db(d),t=today();
 if(!st)return`<div class="stp sm mut">Upload a statement to track the due date, minimum and the best time to pay. <a onclick="stOpen('${d.id}')">Update from statement</a></div>`;
 let paid=stPaid(d,st.date),sb=st.bal||0,mn=st.min||d.min||0,leftMin=Math.max(0,mn-paid),leftFull=Math.max(0,sb-paid),due=st.due,days=due?Math.round((D(due)-D(t))/864e5):null,
  payBy=due?(()=>{let x=D(due);x.setDate(x.getDate()-3);while(x.getDay()==0||x.getDay()==6||/-(01-01|12-25|12-26|07-01)$/.test(iso(x)))x.setDate(x.getDate()-1);return iso(x)})():null,
  nextSt=st.date?(()=>{let x=D(st.date);x.setMonth(x.getMonth()+1);return iso(x)})():null,mi=b*(d.rate||0)/1200,
  run=extra=>{let x=b,n=0,I=0,p=(d.min||0)+extra;if(p<=x*(d.rate||0)/1200)return null;while(x>.01&&n<600){let i=x*d.rate/1200;I+=i;x=x+i-p;n++}return{n,I}},m0=run(0),m1=run(50),
  util=d.limit?b/d.limit*100:0,state=leftFull<=.005?['ok','Statement paid in full ✓']:leftMin<=.005?['mid',`Minimum covered. ${fmt(leftFull)} left on the statement balance.`]:days!=null&&days<0?['bad',`Payment overdue by ${-days} day${days==-1?'':'s'}. Pay at least ${fmt(leftMin)} now.`]:['due',`${fmt(leftMin)} minimum due ${due?fd(due,1):''}${days!=null?` (${days==0?'today':days==1?'tomorrow':'in '+days+' days'})`:''}`],ym=n=>`${Math.floor(n/12)}y ${n%12}m`;
 return`<div class="stp"><div class="row sp" style="flex-wrap:nowrap"><span class=k>Statement ${st.date?fd(st.date):''}</span><a class=sm onclick="stOpen('${d.id}')">Update</a></div>
 <div class="stst ${state[0]}">${state[1]}</div>
 <div class="sm stg"><span>Statement balance</span><b>${fmt(sb)}</b><span>Minimum</span><b>${fmt(mn)}</b><span>Due date</span><b>${due?fd(due,1):'—'}</b>${st.int?`<span>Interest charged</span><b class=neg>${fmt(st.int)}</b>`:''}</div>
 ${leftFull>.005?`<div class="sm stadv">${payBy&&days>=0?`<b>When to pay:</b> by ${fd(payBy,1)}, a few business days before the due date so it posts in time. `:''}<b>Pay ${fmt(leftFull)}</b> (the full statement balance) to stop interest on new purchases. In Canada, any balance left after the due date also removes the interest-free period on new purchases, so they start charging interest right away.</div>`:''}
 ${b>0&&d.rate?`<div class="sm stadv"><b>Is paying extra worth it?</b> Carrying ${fmt(b)} at ${d.rate}% costs about <b>${fmt(mi)}</b> a month in interest. ${m0?`At the minimum it takes ${ym(m0.n)} and about ${fmt(m0.I)} in interest${m1?`. An extra $50 a month cuts that to ${ym(m1.n)} and saves about ${fmt(m0.I-m1.I)}`:''}.`:'The minimum barely covers the interest, so extra payments are the only way the balance shrinks.'}</div>`:''}
 ${d.limit&&util>30&&nextSt?`<div class="sm stadv"><b>Credit score tip:</b> you're at ${Math.round(util)}% of your limit. A payment before your next statement date (around ${fd(nextSt)}) lowers the balance reported to the credit bureaus. Under 30% is good.</div>`:''}
 <div class=row style="margin-top:8px">${leftMin>.005?`<button class="btn s" onclick="txForm('transfer',0,{to:'d:${d.id}',amt:${leftMin.toFixed(2)}})">Pay minimum ${fmt(leftMin)}</button>`:''}${leftFull>.005?`<button class="btn ${leftMin>.005?'gh':''} s" onclick="txForm('transfer',0,{to:'d:${d.id}',amt:${leftFull.toFixed(2)}})">Pay statement ${fmt(leftFull)}</button>`:''}</div></div>`}
{const n=NAV.find(x=>x[0]=='debt'),d0=n[3];n[3]=function(){return d0().replace('<button class="btn gh" onclick="txForm(\'debtpay\')">Record payment</button>','<button class="btn gh" onclick="txForm(\'debtpay\')">Record payment</button><button class="btn gh" onclick="stOpen()">Upload card statement</button>')
 .replace(/(<button class="btn d s" onclick="if\(confirm\('Delete this debt\?[^"]*?x\.id!='([^']+)'[^"]*">Delete<\/button><\/div>)/g,(m,a,id)=>{let d=S.debts.find(x=>x.id==id);return a+(d&&(d.type=='Credit card'||d.limit||d.st)?stPanel(d):'')})}}
// forecast: don't count a minimum you've already paid this cycle
KEYS.splice(KEYS.length-1,0,['u','Upload a card statement',()=>stOpen()]);
render();
