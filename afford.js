// ---- "Can I afford it?" — runs your real forecast with the purchase added
let AF={name:'',amt:'',date:'',acct:'',cat:'',kind:'want'};
function affordOpen(pre={}){AF={...AF,date:today(),acct:(S.acc.find(a=>a.type=='cash')||S.acc[0]).id,cat:S.cats.includes('Shopping')?'Shopping':S.cats[0],...pre};
 let accs=[...S.acc.map(a=>[a.id,a.name+(a.type=='save'?' (savings)':'')]),...S.debts.filter(d=>d.type=='Credit card'||d.limit).map(d=>[d.id,d.name+' (credit card)'])];
 $('#m').innerHTML=`<div class=mb onmousedown="if(event.target==this)cm()"><div class="md afmd"><h3 style="margin-bottom:4px">Can I afford it?</h3><p class="sm mut" style="margin-bottom:12px">STACK runs your real forecast with this purchase added and checks your cash, budget, debt and emergency fund.</p>
 <div class=afgrid><label>What is it?<input id=af_name value="${esc(AF.name)}" placeholder="e.g. New headphones" oninput="AF.name=this.value;afRun()"></label>
 <label>Price<input id=af_amt type=number step=any inputmode=decimal value="${AF.amt}" placeholder="0.00" oninput="AF.amt=this.value;afRun()"></label>
 <label>When<input id=af_date type=date value="${AF.date}" onchange="AF.date=this.value;afRun()"></label>
 <label>Pay with<select id=af_acct onchange="AF.acct=this.value;afRun()">${accs.map(([v,l])=>`<option value="${v}" ${v==AF.acct?'selected':''}>${esc(l)}</option>`).join('')}</select></label>
 <label>Budget category<select id=af_cat onchange="AF.cat=this.value;afRun()">${S.cats.filter(c=>c!='Debt Payments'&&c!='Interest charges').map(c=>`<option ${c==AF.cat?'selected':''}>${esc(c)}</option>`).join('')}</select></label>
 <label>Is it a need or a want?<span class="chips" style="margin-top:6px">${[['need','Need'],['want','Want']].map(([v,l])=>`<button type=button class="${AF.kind==v?'on':''}" onclick="AF.kind='${v}';this.parentNode.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b==this));afRun()">${l}</button>`).join('')}</span></label></div>
 <div id=afr></div></div></div>`;setTimeout(()=>$('#af_name')?.focus(),30);afRun()}
let afT;function afRun(){clearTimeout(afT);afT=setTimeout(afCalc,120)}
function afCalc(){let el=$('#afr');if(!el)return;let p=+AF.amt||0;if(p<=0){el.innerHTML='<p class="sm mut" style="margin-top:10px">Enter a price to see the answer.</p>';return}
 let t=today(),d=AF.date<t?t:AF.date,o=AH(),acc=S.acc.find(a=>a.id==AF.acct),card=S.debts.find(x=>x.id==AF.acct),save=acc&&acc.type=='save',pd=x=>fd(x,1),
  due=card?(()=>{let n=D(d);if(card.due){let x=new Date(n.getFullYear(),n.getMonth(),Math.min(+card.due,28),12);if(iso(x)<=d)x.setMonth(x.getMonth()+1);return iso(x)}return addD(d,25)})():d,
  buy=save?[]:[{d:due,n:(AF.name||'This purchase')+(card?' (card bill)':''),a:-p,k:'buy'}],base=ahRun(),r=ahRun(buy),ok=r.low.bal>=o.cush,
  m=mo(cm_()),bud=S.bud[AF.cat]||0,spent=m.cat[AF.cat]||0,left=bud-spent,P=pp(),hr=P.r?P.r*P.nf:0,
  hi=S.debts.filter(x=>db(x)>0&&x.rate>=8).sort((a,b)=>b.rate-a.rate)[0],ef=S.goals.find(g=>/emergency/i.test(g.name)),
  avgExp=(()=>{let ms=[1,2,3].map(i=>addM(cm_(),-i)).filter(x=>mo(x).exp>0);return ms.length?sum(ms,x=>mo(x).exp)/ms.length:m.exp})(),
  sp=r.surplus,lines=[],good=0,warn=0,bad=0,add=(c,txt)=>{lines.push([c,txt]);c=='ok'?good++:c=='warn'?warn++:bad++};
 // cash
 if(save){let after=sav()-p;add(after>=0?(ef&&avgExp&&after/avgExp<RU().ef?'warn':'ok'):'bad',after>=0?`Comes out of savings, leaving ${fmt(after)}${avgExp?` (about ${(after/avgExp).toFixed(1)} months of expenses)`:''}. Your chequing forecast isn't affected.`:`Your savings only hold ${fmt(sav())}.`)}
 else add(ok?'ok':'bad',ok?`${card?`Paying it off when the ${esc(card.name)} bill is due (${pd(due)}), y`:'Y'}our balance stays above your ${fmt(o.cush)} cushion. Lowest point: ${fmt(r.low.bal)} on ${pd(r.low.d)}.`:`Your balance would drop to ${fmt(r.low.bal)} on ${pd(r.low.d)}, ${r.low.bal<0?'below zero':`below your ${fmt(o.cush)} cushion`}.`);
 // budget
 if(bud)add(left>=p?'ok':'warn',left>=p?`Fits your ${esc(AF.cat)} budget: ${fmt(left)} left this month, ${fmt(left-p)} after.`:`Goes ${fmt(p-Math.max(0,left))} over your ${esc(AF.cat)} budget this month (${fmt(Math.max(0,left))} left).`);
 else add('warn',`You don't have a ${esc(AF.cat)} budget, so STACK can't check it against your plan.`);
 // debt
 if(hi&&AF.kind=='want')add('warn',`${esc(hi.name)} is at ${hi.rate}%. Putting ${fmt(p)} on it instead would save about ${fmt(p*hi.rate/100)} in interest over a year.`);
 if(card){let nb=db(card)+p,ut=card.limit?nb/card.limit*100:0;add(card.limit&&ut>RU().util?'warn':'ok',`${esc(card.name)} would go to ${fmt(nb)}${card.limit?` (${Math.round(ut)}% of the limit)`:''}. If you don't pay it off in full, it costs about ${fmt(p*card.rate/1200)} a month in interest.`)}
 // effort and timing
 if(hr)lines.push(['info',`That's about ${(p/hr).toFixed(1)} hours of work after deductions.`]);
 if(sp>0)lines.push(['info',`It's ${p<=sp?Math.round(p/sp*100)+'% of':(p/sp).toFixed(1)+'×'} what you usually have left over each month (${fmt(sp)}).`]);
 if(AF.kind=='want'&&p>=RU().t24)lines.push(['info',`It's a want over ${fmt(RU().t24)}. Waiting 24 hours before buying is a good habit, and if you still want it tomorrow, it's probably worth it.`]);
 // verdict + better date
 let when=null;if(!save&&!ok){let cand=[...new Set([t,...base.P.map(x=>x.pay),...base.P.map(x=>addD(x.pay,1))])].filter(x=>x>d).sort();for(const c of cand){let rr=ahRun([{...buy[0],d:card?addD(c,25):c}]);if(rr.low.bal>=o.cush){when=c;break}}}
 let v=bad?(when?['wait','Wait until '+pd(when),`Buying on ${pd(when)} keeps you covered the whole way.`]:['no','Not right now','It would leave you short. A small plan gets you there instead.']):warn?['warn','Yes, but think it over','You can cover it. Check the notes below first.']:['ok','Yes, you can afford it','It fits your cash, your budget and your plan.'];
 let per=sp>0?Math.max(10,Math.ceil(sp/2/10)*10):0,n=per?Math.ceil(p/per):0,by=n?(base.P[n-1]||{}).pay:null;
 el.innerHTML=`<div class="afv ${v[0]=="warn"?"cau":v[0]}"><div class=afvh>${v[1]}</div><div class=sm>${v[2]}</div></div>
 <div class=aflist>${lines.map(([c,x])=>`<div class="afl ${c=="warn"?"cau":c}"><span class=afi>${{ok:'✓',warn:'!',bad:'✕',info:'i'}[c]}</span><span>${x}</span></div>`).join('')}</div>
 ${v[0]=='no'&&per?`<div class="card sm" style="background:var(--c2);margin-top:10px">Setting aside about <b>${fmt(per)}</b> from each paycheque would cover it in ${n} paycheque${n>1?'s':''}${by?` (around ${pd(by)})`:''}.</div>`:''}
 <div class=row style="margin-top:14px">${v[0]=='ok'||v[0]=='warn'?`<button class="btn s" onclick="cm();txForm('expense',0,{amt:${p},name:${JSON.stringify(AF.name||'Purchase').replace(/"/g,'&quot;')},cat:${JSON.stringify(AF.cat).replace(/"/g,'&quot;')},acct:'${AF.acct}',date:'${d}'})">I bought it, record it</button>`:''}
 ${v[0]!='ok'?`<button class="btn ${v[0]=='no'?'':'gh'} s" onclick="cm();S.goals.push({id:uid(),name:${JSON.stringify(AF.name||'Planned purchase').replace(/"/g,'&quot;')},target:${p},pri:'Low',desc:'Saving up instead of stretching'});save();go('goal');toast('Goal created')">Save up for it</button>`:''}
 <button class="btn gh s" onclick=cm()>Close</button></div>`}
// entry points: Home header, quick add, laptop sidebar, keyboard
{const h=NAV[0],h0=h[3];h[3]=function(){return h0().replace('<button class="ix eye"','<span class=row style="flex-wrap:nowrap;gap:8px"><button class="btn gh s" onclick=affordOpen()>Can I afford it?</button><button class="ix eye"').replace(/(<button class="ix eye"[\s\S]*?<\/button>)/,'$1</span>')}}
{const q0=qa;qa=function(){q0();let g=$('#m .md .grid');if(g)g.insertAdjacentHTML('afterend','<button class="btn gh" style="width:100%;margin-top:10px" onclick="cm();affordOpen()">Can I afford it?</button>')}}
KEYS.splice(KEYS.length-1,0,['a','Can I afford it?',()=>affordOpen()]);
{const r0=render;render=function(){r0();let f=$('.nfoot');if(f&&!f.querySelector('.afb'))f.insertAdjacentHTML('afterbegin','<button class="btn gh s afb" onclick=affordOpen()>Can I afford it?</button>')}}
render();
