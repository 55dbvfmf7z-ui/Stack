// ---- bills notice payments you enter yourself (or import), so they don't stay overdue or get counted twice
function billSync(){let t=today(),ch=0,used=new Set(S.tx.filter(x=>x.bill).map(x=>x.id));
 S.bills.forEach(b=>{for(let k=0;k<24;k++){if(!b.next||b.next>addD(t,7))break;let lo=addD(b.next,-10),hi=addD(b.next,10),
  m=S.tx.find(x=>!used.has(x.id)&&x.date>=lo&&x.date<=hi&&(x.type=='expense'||x.type=='debtpay')&&x.amt>0&&
   ((Math.abs(x.amt-b.amt)<=Math.max(.5,b.amt*.02)&&(ckSim(x.name,b.name)>0||x.cat==b.cat))||(ckSim(x.name,b.name)>0&&Math.abs(x.amt-b.amt)<=b.amt*.15)));
  if(!m)break;used.add(m.id);m.bill=b.id;b.last=m.date;ch++;if(b.freq=='one-time'){b.done=1;break}b.next=addF(b.next,b.freq)}});
 if(S.bills.some(b=>b.done))S.bills=S.bills.filter(b=>!b.done);if(ch)save();return ch}
{const r1=render;render=function(){try{billSync()}catch(e){}r1()}}
// ---- tidy list rows: tap the row to edit, small round delete button
function tidy(root){root.querySelectorAll('.li').forEach(li=>{if(li.dataset.t)return;li.dataset.t=1;let bs=[...li.querySelectorAll(':scope > button, :scope > .row > button')],e=bs.find(b=>b.innerText.trim()=='Edit'),f=li.querySelector(':scope > .f');
 if(e&&f){f.setAttribute('onclick',e.getAttribute('onclick'));f.classList.add('tap');f.setAttribute('role','button');f.tabIndex=0;f.onkeydown=ev=>{if(ev.key=='Enter')f.click()};e.remove()}
 bs.forEach(b=>{if(b.innerText.trim()=='✕'){b.className='ix del';b.setAttribute('aria-label','Delete')}})})}
new MutationObserver(()=>tidy($('#main'))).observe($('#main'),{childList:true,subtree:true});
// ---- transactions: say rows are tappable
{const n=NAV.find(x=>x[0]=='tx'),t0=n[3];n[3]=function(){return t0().replace('<div id=tl>','<div class="sm mut" style="margin:-2px 0 4px">Click any entry to edit it.</div><div id=tl>')}}
// ---- settings: pay lives in Hours now; add a name for the greeting
{const n=NAV.find(x=>x[0]=='set'),s0=n[3];n[3]=function(){let h=s0(),a=h.indexOf('<div class=card><h2>Pay & rates</h2>'),b=h.indexOf('<button class="btn s" onclick=render()>Apply</button></div>',a);
 if(a>=0&&b>a)h=h.slice(0,a)+`<div class=card><h2>You</h2><label>First name (for the greeting on Home)<input id=st_name value="${esc(S.set.name||'')}" placeholder="Optional" onchange="S.set.name=this.value.trim();save()"></label><div class=k style="margin-top:6px">Pay</div><p class=sm style="margin:4px 0 10px">Your rate, overtime, paydays and deductions are together on the Pay page.</p><button class="btn gh s" onclick="go('hrs');setTimeout(()=>document.querySelector('#main h2:nth-of-type(1)')&&[...document.querySelectorAll('#main h2')].find(x=>x.innerText=='Pay setup')?.scrollIntoView({behavior:'smooth'}),50)">Open pay setup</button></div>`+h.slice(b+'<button class="btn s" onclick=render()>Apply</button></div>'.length);
 return h}}
{const n=NAV.find(x=>x[0]=='bill'),b0=n[3];n[3]=function(){let y=new Date().getFullYear(),cm=new Date().getMonth()+1;return b0().replace(/(Due |Overdue · |last paid )(\d{4}-\d\d-\d\d)/g,(m,a,d)=>a+fd(d)).replace(/<span class=mut style="width:52px">(\d\d)-(\d\d)<\/span>/g,(m,mm,dd)=>`<span class=mut style="width:56px">${fd(((+mm<cm)?y+1:y)+'-'+mm+'-'+dd)}</span>`)}}
NAV.find(x=>x[0]=='hrs')[2]='Pay';
{const p0=paydays;paydays=function(n){return p0(n).filter(d=>!received(d,pp().floor/2))}}
// ---- budget: click a category to see its transactions
function catTx(i,m){let k=S.cats[i];m=m||cm_();let dp=k=='Debt Payments',L=S.tx.filter(t=>t.date.startsWith(m)&&(dp?t.type=='debtpay':((t.type=='expense'&&t.cat==k)||(k=='Interest charges'&&t.type=='debtpay'&&t.int>0)))).sort((a,b)=>b.date.localeCompare(a.date)),
 amt=t=>t.type=='debtpay'&&!dp?t.int:t.amt-(t.owed||0),tot=sum(L,amt),b=S.bud[k]||0,an=id=>((S.acc.find(a=>a.id==id)||S.debts.find(d=>d.id==id)||{}).name)||'',lbl=D(m+'-15').toLocaleDateString('en-CA',{month:'long',year:'numeric'});
 $('#m').innerHTML=`<div class=mb onmousedown="if(event.target==this)cm()"><div class=md style="max-width:560px"><div class="row sp" style="flex-wrap:nowrap"><h3 style="margin:0">${esc(k)}</h3><span class=row style="flex-wrap:nowrap"><button class=ix aria-label="Previous month" onclick="catTx(${i},'${addM(m,-1)}')">‹</button><span class=sm style="min-width:110px;text-align:center">${lbl}</span><button class=ix aria-label="Next month" onclick="catTx(${i},'${addM(m,1)}')" ${m>=cm_()?'disabled style="opacity:.3"':''}>›</button></span></div>
 <div class="sm mut" style="margin:6px 0 10px">${L.length} transaction${L.length==1?'':'s'} · <b style="color:var(--tx)">${fmt(tot)}</b> ${dp?'paid':'spent'}${b?` of ${fmt(b)} budget · ${b>=tot?fmt(b-tot)+' left':'<span class=cau>'+fmt(tot-b)+' over</span>'}`:''}</div>${b?bar(pc(tot,b),dp?'var(--g)':col(pc(tot,b))):''}${dp?'<div class="sm mut" style="margin-top:4px">Not counted as spending, because purchases on a card already are. Interest is under Interest charges.</div>':''}
 ${L.map(t=>`<div class=li><div class="f tap" onclick="cm();txForm(0,'${t.id}')"><div>${esc(t.name)}${t.refund?' <span class=tag>refund</span>':''}${t.type=='debtpay'&&!dp?' <span class=tag>interest part</span>':''}</div><div class="sm mut">${fd(t.date,1)} · ${esc(an(t.acct))}</div></div><b class="${amt(t)<0?'pos':''}">${amt(t)<0?'+':''}${fmt(Math.abs(amt(t)))}</b></div>`).join('')||'<p class="sm mut" style="padding:14px 0">Nothing in this category for '+lbl+'.</p>'}
 <div class=row style="margin-top:14px"><button class="btn gh s" onclick="cm();F.c=S.cats[${i}];F.m='${m}';F.t='';F.q='';go('tx')">Open in Transactions</button>${dp?`<button class="btn s" onclick="cm();txForm('debtpay')">+ Record a payment</button>`:`<button class="btn s" onclick="cm();txForm('expense',0,{cat:S.cats[${i}]})">+ Add to ${esc(k)}</button>`}<button class="btn gh s" onclick=cm()>Close</button></div></div></div>`}
render();
