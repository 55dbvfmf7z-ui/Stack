let IM=null;
const imD=s=>{s=String(s||'').trim().replace(/^"|"$/g,'');let m;if(/^\d{4}-\d{2}-\d{2}/.test(s))return s.slice(0,10);if(m=s.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})/))return m[1]+'-'+m[2].padStart(2,'0')+'-'+m[3].padStart(2,'0');
 if(m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/)){let a=+m[1],b=+m[2];let[mo_,d]=a>12?[b,a]:[a,b];return m[3]+'-'+String(mo_).padStart(2,'0')+'-'+String(d).padStart(2,'0')}
 let t=Date.parse(s);return isNaN(t)?null:iso(new Date(t))};
const imN=v=>{let s=String(v??'').trim();if(!s)return null;let neg=/^\(.*\)$/.test(s)||/-/.test(s)&&!/\d-\d/.test(s);let n=parseFloat(s.replace(/[^0-9.]/g,''));return isNaN(n)?null:neg?-n:n};
const IMCAT=[[/safeway|save-on|superstore|walmart|costco|\biga\b|nesters|no frills|loblaws|grocer|market|whole foods|t&t/i,'Groceries'],[/shell|petro|esso|chevron|husky|fas gas|co-op gas|gas bar|fuel|mobil/i,'Fuel'],[/mcdonald|starbucks|tim hortons|a&w|subway|pizza|restaurant|doordash|skip ?the|uber ?eats|cafe|coffee|burger|sushi|kitchen|grill/i,'Restaurants & Takeout'],[/netflix|spotify|disney|youtube|prime video|apple\.com\/bill|icloud|patreon|crave/i,'Subscriptions'],[/telus|rogers|bell\b|shaw|fido|koodo|freedom mobile|virgin|public mobile|internet/i,'Phone & Internet'],[/hydro|fortis|water|electric|utilit|enmax|bc hydro/i,'Utilities'],[/rent\b|mortgage|strata|landlord/i,'Housing'],[/translink|uber\b|lyft|parking|compass|transit|taxi/i,'Transportation'],[/pharmacy|shoppers|london drugs|gym|fitness|dental|clinic|physio|medical/i,'Health & Fitness'],[/amazon|best buy|ikea|winners|canadian tire|home depot|walmart\.com/i,'Shopping'],[/interest|intérêt|finance charge/i,'Debt Payments']];
const imKey=n=>String(n).toLowerCase().replace(/[^a-z ]/g,' ').split(/\s+/).filter(w=>w.length>2).slice(0,2).join(' ');
function imCat(name,hist){let k=imKey(name);if(k&&hist[k])return hist[k];for(const[r,c]of IMCAT)if(r.test(name)&&S.cats.includes(c))return c;return S.cats.includes('Miscellaneous')?'Miscellaneous':S.cats[0]}
function imDebt(name){const stop=['card','credit','loan','line','of','the','payment','bank','account','visa','mc','mastercard'],tk=s=>String(s).toLowerCase().replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(w=>w.length>1&&!stop.includes(w)),dn=tk(name);
 let best=null,sc=0;S.debts.forEach(d=>{if(db(d)<=0)return;let t=tk(d.name),n=t.filter(w=>dn.includes(w)).length,low=String(name).toLowerCase(),b=['visa','mastercard','mc','amex'].filter(w=>low.includes(w)&&d.name.toLowerCase().includes(w)).length;if(n+b>sc){sc=n+b;best=d}});return best}
function imGuess(r){r.on=1;let t=IM.target,v=r.raw*(IM.flip?-1:1),out=v<0,name=r.name;r.dup=0;r.note='';r.dsel='';r.tsel='';
 if(t.debt){if(out){r.type='expense';r.cat=imCat(name,IM.hist)}else{r.type='credit';r.on=!/payment|paiement|thank/i.test(name);if(!r.on)r.note='Payment received. Enter it from your bank statement instead.'}return}
 if(out){let dd=/payment|pmt|paiement|pay\b|loan|visa|mastercard|\bmc\b|amex|credit card/i.test(name)?imDebt(name):null;
  if(dd){r.type='debtpay';r.dsel=dd.id}
  else if(S.acc.length>1&&/(transfer|tfr|xfer).*(sav|chq|chequing|acct|account)|online banking transfer/i.test(name)){r.type='transfer';r.tsel=(S.acc.find(a=>a.id!=t.acc.id)||{}).id}
  else{r.type='expense';r.cat=imCat(name,IM.hist)}}
 else{if(S.acc.length>1&&/(transfer|tfr|xfer).*(sav|chq|chequing|acct|account)/i.test(name)){r.type='transfer';r.tsel=(S.acc.find(a=>a.id!=t.acc.id)||{}).id}else r.type='income'}}
function imParse(txt){let R=csvParse(txt);if(!R.length)return[];let first=R[0],hl=first.map(s=>String(s).toLowerCase().trim()),hasH=hl.some(s=>/date/.test(s)),rows=[];
 const fi=(re)=>hl.findIndex(s=>re.test(s));
 if(hasH){R.shift();let di=fi(/trans.*date/);if(di<0)di=fi(/date/);let ds=hl.map((s,i)=>/desc|name|payee|memo|details|merchant|narrative/.test(s)?i:-1).filter(i=>i>=0),ai=fi(/^(amount|amt|cad\$|cad|usd\$)|amount/),de=fi(/debit|withdraw|money out|paid out|spent/),cr=fi(/credit|deposit|money in|paid in|received/);
  if(di<0||(ai<0&&de<0&&cr<0))return null;
  R.forEach(c=>{let d=imD(c[di]);if(!d)return;let v=ai>=0?imN(c[ai]):((imN(c[cr])||0)-Math.abs(imN(c[de])||0));if(!v)return;let nm=ds.map(i=>String(c[i]||'').trim()).filter((x,i,a)=>x&&a.indexOf(x)==i).join(' ').replace(/\s+/g,' ').slice(0,70)||'Imported';rows.push({date:d,name:nm,raw:v})})}
 else{R.forEach(c=>{let d=imD(c[0]);if(!d)return;let a=imN(c[2]),b=imN(c[3]),v=(a!=null&&b!=null)?b-Math.abs(a):a!=null&&c.length>3&&c[3]===''?-Math.abs(a):a!=null?a:b;if(!v)return;if(a==null&&b!=null)v=Math.abs(b);rows.push({date:d,name:String(c[1]||'Imported').trim().replace(/\s+/g,' ').slice(0,70),raw:v})})}
 return rows}
function imp(el){let f=el.files[0];if(!f)return;f.text().then(x=>{el.value='';let rows=imParse(x);if(!rows)return toast('Could not find date and amount columns in that file');if(!rows.length)return toast('No transactions found in that file');
 if(rows.length>1&&rows[0].date>rows[rows.length-1].date)rows.reverse();;
 let hist={},cnt={};S.tx.filter(t=>t.type=='expense'&&t.cat).forEach(t=>{let k=imKey(t.name);if(!k)return;cnt[k]??={};cnt[k][t.cat]=(cnt[k][t.cat]||0)+1});Object.keys(cnt).forEach(k=>hist[k]=Object.entries(cnt[k]).sort((a,b)=>b[1]-a[1])[0][0]);
 IM={rows:rows.map((r,i)=>({...r,id:i,on:1})),flip:0,hist,tid:'a:'+S.acc[0].id,bal:'',file:f.name};imTarget();IM.rows.forEach(imGuess);imDups();imShow()})}
function imTarget(){let id=IM.tid.slice(2);IM.target=IM.tid[0]=='a'?{acc:S.acc.find(a=>a.id==id)}:{debt:S.debts.find(d=>d.id==id)}}
function imDups(){IM.rows.forEach(r=>{let t=IM.target,a=Math.abs(r.raw);let d=S.tx.some(x=>x.date==r.date&&Math.abs(x.amt-a)<.005&&(t.debt?(x.acct==t.debt.id||x.debt==t.debt.id):(x.acct==t.acc.id||x.to==t.acc.id)));r.dup=d;if(d){r.on=0;r.note='Looks already entered.'}})}
function imEff(r){let a=Math.abs(r.raw),t=IM.target;if(!r.on)return 0;if(t.debt)return r.type=='expense'?a:-a;if(r.type=='income')return a;if(r.type=='transfer'){let v=r.raw*(IM.flip?-1:1);return v<0?-a:a}return-a}
function imShow(){let sc=($('#m .md')||{}).scrollTop||0,t=IM.target,R=IM.rows,n=R.filter(r=>r.on).length,cur=t.debt?db(t.debt):ab(t.acc),after=cur+sum(R,imEff),bal=IM.bal===''?null:+IM.bal,
 opt=(a,v)=>a.map(([k,l])=>`<option value="${esc(k)}" ${k==v?'selected':''}>${esc(l)}</option>`).join(''),
 types=t.debt?[['expense','Charge'],['credit','Payment or credit']]:[['expense','Expense'],['income','Income'],['transfer','Transfer'],['debtpay','Debt payment']],
 oa=S.acc.map(a=>['a:'+a.id,a.name]).concat(S.debts.map(d=>['d:'+d.id,d.name+' (card/loan)']));
 $('#m').innerHTML=`<div class=mb onmousedown="if(event.target==this)cm()"><div class=md style="max-width:620px"><h3>Review statement</h3><p class="sm mut" style="margin-bottom:10px">${esc(IM.file)} · ${R.length} rows. Check each one, untick any to skip, then add them.</p>
 <label>This statement is for<select onchange="IM.tid=this.value;imTarget();IM.rows.forEach(imGuess);imDups();imShow()">${opt(oa,IM.tid)}</select></label>
 <div class=row style="margin:8px 0"><button class="btn gh s" onclick="IM.flip=!IM.flip;IM.rows.forEach(imGuess);imDups();imShow()">Flip money in / out${IM.flip?' (flipped)':''}</button><span class="sm mut">Tap if purchases show as income.</span></div>
 <label>Statement closing balance (optional)<input type=number step=any value="${IM.bal}" onchange="IM.bal=this.value;imShow()"></label>
 <div class="card" style="margin:10px 0;background:var(--c2)"><div class="sm">${n} of ${R.length} selected. STACK would show <b>${fmt(after)}</b>${t.debt?' owing':''} after adding.${bal!=null?(Math.abs(after-bal)<.005?' <b class=pos>Matches your statement.</b>':` Statement says ${fmt(bal)}, difference <b class=neg>${fmt(after-bal)}</b>. If earlier entries are missing or a row is wrong, look here first.`):''}</div></div>
 ${R.map((r,i)=>`<div class=li style="display:block;opacity:${r.on?1:.55}"><div class=row style="gap:8px;align-items:center"><input type=checkbox style="width:auto" ${r.on?'checked':''} onchange="IM.rows[${i}].on=this.checked;imShow()"><input type=date style="flex:1;min-width:130px" value="${r.date}" onchange="IM.rows[${i}].date=this.value"><input type=number step=any style="width:104px" value="${Math.abs(r.raw)}" onchange="IM.rows[${i}].raw=(IM.rows[${i}].raw<0?-1:1)*Math.abs(+this.value||0);imShow()"></div>
 <input style="width:100%;margin-top:6px" value="${esc(r.name)}" onchange="IM.rows[${i}].name=this.value"><div class=row style="margin-top:6px"><select style="flex:1" onchange="IM.rows[${i}].type=this.value;imFix(${i});imShow()">${opt(types,r.type)}</select>
 ${r.type=='expense'?`<select style="flex:1" onchange="IM.rows[${i}].cat=this.value">${opt(S.cats.map(c=>[c,c]),r.cat)}</select>`:r.type=='debtpay'?`<select style="flex:1" onchange="IM.rows[${i}].dsel=this.value">${opt(S.debts.map(d=>[d.id,d.name]),r.dsel)}</select>`:r.type=='transfer'?`<select style="flex:1" onchange="IM.rows[${i}].tsel=this.value">${opt(S.acc.filter(a=>t.debt||a.id!=t.acc.id).map(a=>[a.id,a.name]),r.tsel)}</select>`:''}</div>${r.note?`<div class="sm mut" style="margin-top:4px">${esc(r.note)}</div>`:''}</div>`).join('')}
 <div class=row style="margin-top:12px"><button class=btn onclick=imGo()>Add ${n} transaction${n==1?'':'s'}</button><button class="btn gh" onclick=cm()>Cancel</button></div></div></div>`;
 let md=$('#m .md');if(md)md.scrollTop=sc}
function imFix(i){let r=IM.rows[i];if(r.type=='expense'&&!r.cat)r.cat=imCat(r.name,IM.hist);if(r.type=='debtpay'&&!r.dsel)r.dsel=(S.debts.find(d=>db(d)>0)||S.debts[0]||{}).id||'';if(r.type=='transfer'&&!r.tsel)r.tsel=(S.acc.find(a=>a.id!=(IM.target.acc||{}).id)||{}).id||''}
function imGo(){let t=IM.target,n=0,bad=0;
 IM.rows.filter(r=>r.on).forEach(r=>{let a=Math.abs(r.raw),v=r.raw*(IM.flip?-1:1),o;
  if(t.debt){o=r.type=='expense'?{type:'expense',date:r.date,name:r.name,amt:a,cat:r.cat||imCat(r.name,IM.hist),acct:t.debt.id,rec:'One-time'}:{type:'debtpay',date:r.date,name:r.name,amt:a,int:0,debt:t.debt.id,acct:t.debt.id,cat:'Debt Payments'}}
  else if(r.type=='income')o={type:'income',date:r.date,name:r.name,amt:a,acct:t.acc.id,kind:/payroll|salary|pay\b|employer/i.test(r.name)?'Regular pay':'Other income',tax:'w',rec:'One-time'};
  else if(r.type=='transfer'){if(!r.tsel){bad++;return}o=v<0?{type:'transfer',date:r.date,name:'Transfer',amt:a,acct:t.acc.id,to:r.tsel}:{type:'transfer',date:r.date,name:'Transfer',amt:a,acct:r.tsel,to:t.acc.id}}
  else if(r.type=='debtpay'){if(!r.dsel){bad++;return}o={type:'debtpay',date:r.date,name:'Payment: '+(S.debts.find(d=>d.id==r.dsel)||{}).name,amt:a,int:0,debt:r.dsel,acct:t.acc.id,cat:'Debt Payments',note:r.name}}
  else o={type:'expense',date:r.date,name:r.name,amt:a,cat:r.cat||imCat(r.name,IM.hist),acct:t.acc.id,rec:'One-time'};
  S.tx.push({id:uid(),...o});n++});
 if(bad)toast(bad+' row(s) need a debt or account chosen');
 save();cm();render();toast(`Added ${n} transaction${n==1?'':'s'}`);setTimeout(badges,50)}
