const $=s=>document.querySelector(s),uid=()=>Math.random().toString(36).slice(2,9),sum=(a,f)=>a.reduce((s,x)=>s+f(x),0),
esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),
iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'),
today=()=>iso(new Date()),D=s=>new Date(s+'T12:00:00'),cm_=()=>today().slice(0,7),
fmt=n=>S.set.priv?'$•••':new Intl.NumberFormat('en-CA',{style:'currency',currency:S.set.cur||'CAD'}).format(n||0),
bar=(p,c)=>`<div class=bar><i style="width:${Math.max(0,Math.min(100,p))}%;${c?'background:'+c:''}"></i></div>`,
col=p=>p>=100?'var(--r)':p>=75?'var(--y)':'var(--g)',pc=(a,b)=>b>0?a/b*100:0;
const DC=['Housing','Groceries','Restaurants & Takeout','Transportation','Fuel','Vehicle','Utilities','Phone & Internet','Subscriptions','Entertainment','Shopping','Personal Care','Health & Fitness','Debt Payments','Miscellaneous'];
const PAL=['#34e8a0','#5ab8ff','#f4c553','#ff8a65','#b28dff','#ff6b9d','#4dd0c8','#9ccc65','#e0e0e0'];
let S,F={q:'',t:'',c:'',m:''},V='dash';
function load(){load0();norm()}
function norm(){S.shifts??=[];S.yearly??=[];S.stubs??=[];S.set={taxPct:25,ehrs:45,otm:'weekly',lump:{},o3:{},pe:15,...S.set};if(!S.set.pmig){if(S.set.p1==15&&S.set.p2==0){S.set.p1=20;S.set.p2=5}S.set.pmig=1}}
function load0(){try{S=JSON.parse(localStorage.getItem('stack'))}catch(e){}
S=S||{acc:[{id:'a1',name:'Chequing',type:'cash',open:0},{id:'a2',name:'Savings',type:'save',open:0}],tx:[],debts:[],goals:[],bills:[],bud:{},cats:[...DC],checks:[],badges:{},set:{cur:'CAD',p1:15,p2:0,rate:0,ot:1.5,ded:20,ret:0,total:0,week:0,theme:'dark',hide:[],notif:true,strat:'avalanche',extra:0}}}
function save(){try{localStorage.setItem('stack',JSON.stringify(S))}catch(e){toast('Storage unavailable: use Settings → Backup')}}
load();
// ---- derived data
const ab=a=>a.open+sum(S.tx,t=>(t.acct==a.id?(t.type=='income'?t.amt:-t.amt):0)+(t.to==a.id&&t.type=='transfer'?t.amt:0));
const db=d=>d.bal0+sum(S.tx,t=>(t.acct==d.id&&t.type=='expense'?t.amt:0)-(t.debt==d.id&&t.type=='debtpay'?t.amt-(t.int||0):0));
const cash=()=>sum(S.acc.filter(a=>a.type=='cash'),ab),sav=()=>sum(S.acc.filter(a=>a.type=='save'),ab),debt=()=>sum(S.debts,d=>Math.max(0,db(d)));
function mo(m){let r={inc:0,exp:0,cat:{},sv:0};S.tx.forEach(t=>{if(!t.date.startsWith(m))return;
 if(t.type=='income')r.inc+=t.amt;else if(t.type=='expense'){r.exp+=t.amt;r.cat[t.cat]=(r.cat[t.cat]||0)+t.amt}
 else if(t.type=='debtpay'&&t.int){r.exp+=t.int;r.cat['Debt Payments']=(r.cat['Debt Payments']||0)+t.int}
 else if(t.type=='transfer'&&t.goal)r.sv+=t.amt});return r}
const addM=(m,n)=>{let d=new Date(+m.slice(0,4),+m.slice(5)-1+n,1);return iso(d).slice(0,7)};
const budget=()=>S.set.total||sum(Object.values(S.bud),x=>x);
function addF(s,f){let d=D(s);if(f=='weekly')d.setDate(d.getDate()+7);else if(f=='biweekly')d.setDate(d.getDate()+14);else{let n={monthly:1,quarterly:3,annual:12}[f],day=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+n);d.setDate(Math.min(day,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()))}return iso(d)}
function paydays(n){let o=[],t=new Date(),e=new Date();e.setDate(e.getDate()+n);for(let i=0;i<4;i++){let d=new Date(t.getFullYear(),t.getMonth()+i,1);[S.set.p1,S.set.p2].forEach(p=>{let L=new Date(d.getFullYear(),d.getMonth()+1,0).getDate(),x=new Date(d.getFullYear(),d.getMonth(),p==0?L:Math.min(p,L),12);if(x>=new Date(today()+'T00:00')&&x<=e)o.push(iso(x))})}return o.sort()}
function sim(ord,ex){let d=S.debts.map(x=>({id:x.id,b:db(x),r:x.rate/1200,m:x.min})).filter(x=>x.b>0);if(!d.length)return{n:0,i:0,per:{},ok:1};d.sort(ord);let n=0,I=0,per={};
 while(d.some(x=>x.b>0)&&n<600){n++;let pool=ex;d.forEach(x=>{if(x.b>0){let i=x.b*x.r;x.b+=i;I+=i;x.b-=Math.min(x.m,x.b);if(x.b<.005){x.b=0;per[x.id]??=n}}else pool+=x.m});
 for(const x of d){if(pool<=0)break;if(x.b>0){let p=Math.min(pool,x.b);x.b-=p;pool-=p;if(x.b<.005){x.b=0;per[x.id]??=n}}}}
 return{n,i:I,per,ok:n<600}}
const SNOW=(a,b)=>a.b-b.b,AVAL=(a,b)=>b.r-a.r,SIM=(f)=>sim(f=='snowball'?SNOW:AVAL,+S.set.extra||0);
const gcur=g=>sum(S.tx.filter(t=>t.goal==g.id),t=>t.type=='expense'?-t.amt:t.amt);
function health(){let m=mo(cm_()),r=m.inc>0?(m.inc-m.exp)/m.inc:0,s=Math.round(Math.min(1,Math.max(0,r/.2))*40),B=budget(),b=B>0?Math.round(m.exp<=B?30:Math.max(0,30*(1-(m.exp-B)/B))):15,
 yr=sum(S.tx.filter(t=>t.type=='income'&&t.date>=addM(cm_(),-2)),t=>t.amt)*4,dd=debt(),d=dd==0?30:Math.round(30*(1-Math.min(1,dd/(yr||1e9))));
 return{s,b,d,tot:s+b+d,r}}
// ---- ui helpers
function toast(x,u){let e=document.createElement('div');e.className='toast';e.textContent=x;if(u){let b=document.createElement('button');b.className='btn s';b.style.marginLeft='12px';b.textContent='Undo';b.onclick=()=>{u();e.remove()};e.append(b)}$('#t').append(e);setTimeout(()=>e.remove(),u?6000:3200)}
function celebrate(h,x){let e=document.createElement('div');e.className='cel';e.innerHTML=`<b>${h}</b>${x}`;$('#t').append(e);setTimeout(()=>e.remove(),4200)}
const cm=()=>$('#m').innerHTML='';
function form(title,fs,cb,vals={}){$('#m').innerHTML=`<div class=mb onmousedown="if(event.target==this)cm()"><form class=md><h3>${title}</h3>${fs.map(f=>`<label>${f.l}${f.o?`<select name=${f.k}>${f.o.map(o=>{let[v,l]=Array.isArray(o)?o:[o,o];return`<option value="${esc(v)}" ${(vals[f.k]??f.v)==v?'selected':''}>${esc(l)}</option>`}).join('')}</select>`:`<input name=${f.k} type=${f.t||'text'} step=any ${f.r?'required':''} value="${esc(vals[f.k]??f.v??'')}">`}${f.h?`<span class=hint>${f.h}</span>`:''}</label>`).join('')}<div class=row><button class=btn>Save</button><button type=button class="btn gh" onclick=cm()>Cancel</button></div></form></div>`;
 let fm=$('#m form');fm.querySelector('input,select').focus();formHook(fm);fm.onsubmit=e=>{e.preventDefault();let o={};fs.forEach(f=>{let v=fm[f.k].value;o[f.k]=f.t=='number'?(+v||0):v});if(cb(o)===false)return;cm();save();render();toast('Saved')}}
const accO=(debts)=>[...S.acc.map(a=>[a.id,a.name]),...(debts?S.debts.map(d=>[d.id,'Charge to '+d.name]):[])];
// ---- transactions
function txForm(type,id,pre={}){let t=id?S.tx.find(x=>x.id==id):{},ty=type||t.type,v={date:today(),acct:S.acc[0].id,...pre,...t},warnedId=null;
 const dt={k:'date',l:'Date',t:'date',r:1};
 const F_={income:[{k:'name',l:'Pay source / description',r:1},{k:'amt',l:'Net amount (deposited)',t:'number',r:1},{k:'gross',l:'Gross amount (optional)',t:'number'},dt,{k:'kind',l:'Type',o:['Regular pay','Overtime','Bonus','Other income']},{k:'tax',l:'Tax',o:[['w','Tax withheld'],['n','No tax withheld']],v:'w'},{k:'acct',l:'Deposit to',o:accO()},{k:'rec',l:'Frequency',o:['One-time','Recurring']},{k:'note',l:'Notes'}],
 expense:[{k:'amt',l:'Amount',t:'number',r:1},{k:'name',l:'What was it for?',r:1},dt,{k:'cat',l:'Category',o:S.cats},{k:'acct',l:'Paid with',o:accO(1)},{k:'goal',l:'Take from a goal (optional)',o:[['','None'],...S.goals.map(g=>[g.id,g.name])],h:'For costs you saved up for. Also pick your savings account above.'},{k:'rec',l:'Frequency',o:['One-time','Recurring']},{k:'note',l:'Notes'}],
 transfer:[{k:'amt',l:'Amount',t:'number',r:1},{k:'acct',l:'From',o:accO()},{k:'to',l:'To',o:accO(),v:S.acc[1]?.id},{k:'goal',l:'Goal (optional)',o:[['','None'],...S.goals.map(g=>[g.id,g.name])]},dt,{k:'note',l:'Notes'}],
 debtpay:[{k:'debt',l:'Debt',o:S.debts.map(d=>[d.id,d.name])},{k:'amt',l:'Total payment',t:'number',r:1},{k:'int',l:'Of which interest',t:'number',h:'Shown on your statement. Leave blank if unsure.'},{k:'acct',l:'Paid from',o:accO()},dt,{k:'note',l:'Notes'}]}[ty];
 if(ty=='debtpay'&&!S.debts.length)return toast('Add a debt first');
 form((id?'Edit ':'Add ')+{income:'income',expense:'expense',transfer:'transfer / savings',debtpay:'debt payment'}[ty],F_,o=>{if(o.amt<=0){toast('Enter an amount above 0');return false}
  if(ty=='transfer'&&o.acct==o.to){toast('Choose two different accounts');return false}
  if(ty=='debtpay'){o.name='Payment: '+S.debts.find(d=>d.id==o.debt).name;o.cat='Debt Payments';if(o.int>o.amt){toast('Interest exceeds payment');return false}}
  if(ty=='transfer'){o.name=o.goal?'Goal: '+S.goals.find(g=>g.id==o.goal).name:'Transfer'}
  let dp=id?0:dupOf(ty,o);if(dp&&warnedId!=dp.id){warnedId=dp.id;dupWarn(dp);return false}
  let g=o.goal&&S.goals.find(x=>x.id==o.goal),before=g?pc(gcur(g),g.target):0;
  if(id)Object.assign(t,o);else S.tx.push({id:uid(),type:ty,...o});
  if(g){let a=pc(gcur(g),g.target);[100,75,50,25].some(m=>before<m&&a>=m&&(celebrate(m==100?'🏆':'✦',`${g.name}: ${m}% reached`),1))}
  setTimeout(badges,50)},v)}
const delTx=id=>{let i=S.tx.findIndex(t=>t.id==id),t=S.tx[i];S.tx.splice(i,1);save();render();toast('Deleted',()=>{S.tx.splice(i,0,t);save();render()})};
// ---- views
function head(t,s,b=''){return`<div class="row sp"><div><h1>${t}</h1><div class=sub>${s}</div></div><div class=row>${b}</div></div>`}
function dash(){let c=cm_(),m=mo(c),B=budget(),dd=debt(),h=health(),H=S.set.hide,on=k=>!H.includes(k),
 orig=sum(S.debts,d=>d.orig),paid=orig>0?pc(orig-dd,orig):0,cats=Object.entries(m.cat).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]),tot=sum(cats,x=>x[1]),acc=0,
 stops=cats.map(([k,v],i)=>{let a=acc/tot*100;acc+=v;return`${PAL[i%9]} ${a}% ${acc/tot*100}%`}).join(','),
 ms=[5,4,3,2,1,0].map(i=>addM(c,-i)),mx=Math.max(1,...ms.map(x=>Math.max(mo(x).inc,mo(x).exp))),
 sg=S.goals.reduce((a,g)=>(a.t+=g.target,a.c+=Math.min(gcur(g),g.target),a),{t:0,c:0});
 const W={outlook:coachH(0),chart:`<div class=card><h2>Income vs expenses</h2><div class=cols>${ms.map(x=>{let r=mo(x);return`<div><div class=p><i style="height:${r.inc/mx*100}%;background:var(--g)" title="${fmt(r.inc)}"></i><i style="height:${r.exp/mx*100}%;background:var(--r)" title="${fmt(r.exp)}"></i></div><span class="sm mut">${new Date(x+'-15').toLocaleString('en',{month:'short'})}</span></div>`}).join('')}</div><div class="sm mut" style="margin-top:8px"><span class=dot style="background:var(--g)"></span>Income <span class=dot style="background:var(--r);margin-left:10px"></span>Expenses</div></div>`,
 cats:`<div class=card><h2>Spending this month</h2>${tot?`<div class=donut style="background:conic-gradient(${stops})"></div><div style="margin-top:14px">${cats.slice(0,5).map(([k,v],i)=>`<div class="row sp sm"><span><span class=dot style="background:${PAL[i]}"></span>${esc(k)}</span><span>${fmt(v)}</span></div>`).join('')}</div>`:'<p class=mut>No spending recorded this month.</p>'}</div>`,
 sav:`<div class=card><h2>Savings & goals</h2><div class=v>${fmt(sav())}</div><div class="sm mut">Saved this month: ${fmt(m.sv)}</div>${bar(pc(sg.c,sg.t))}<div class="sm mut">${S.goals.length?`${Math.round(pc(sg.c,sg.t))}% of ${fmt(sg.t)} across ${S.goals.length} goal(s)`:'Create a goal to start tracking.'}</div></div>`,
 debt:`<div class=card><h2>Debt-free progress</h2><div class=v>${Math.round(paid)}%</div>${bar(paid)}<div class="sm mut">${S.debts.length?`${fmt(dd)} left of ${fmt(orig)}`:'No debts added.'}</div></div>`,
 health:`<div class=card><h2>Financial health</h2><div class=row><div class=ring style="background:conic-gradient(var(--g) ${h.tot}%,var(--c2) 0)"><span>${h.tot}</span></div><div class=sm><div>Savings rate: ${h.s}/40</div><div>Budget: ${h.b}/30</div><div>Debt load: ${h.d}/30</div></div></div></div>`,
 up:`<div class=card><h2>Coming up</h2>${upcoming(30).slice(0,5).map(u=>`<div class="li sm"><span class=f>${esc(u.n)}</span><span class=mut>${u.d.slice(5)}</span><span>${u.a?fmt(u.a):''}</span></div>`).join('')||'<p class=mut>Nothing scheduled.</p>'}</div>`,
 recent:recentW()};
 return head('Overview',new Date().toLocaleDateString('en-CA',{weekday:'long',month:'long',day:'numeric'}),`<button class="btn gh s" onclick="S.set.priv=!S.set.priv;save();render()">${S.set.priv?'Show':'Hide'} amounts</button><button class="btn gh s" onclick=checkin()>✓ Daily check-in</button><button class="btn gh s" onclick=custom()>Customize</button>`)+setup()+
 `<div class=row style="margin-bottom:16px"><button class="btn s" onclick="txForm('income')">+ Income</button><button class="btn s" onclick="txForm('expense')">+ Expense</button><button class="btn s" onclick="txForm('debtpay')">Debt payment</button><button class="btn s" onclick="txForm('transfer')">Transfer</button><button class="btn s" onclick="txForm('transfer',0,{goal:S.goals[0]?.id})">Add savings</button><button class="btn s" onclick="goalForm()">New goal</button></div>
 <div class="grid st">${[['Available cash',fmt(cash())],['Total savings',fmt(sav())],['Outstanding debt',fmt(dd)],['Net worth',fmt(cash()+sav()-dd),cash()+sav()-dd<0?'neg':'pos'],['Income this month',fmt(m.inc)],['Expenses this month',fmt(m.exp)],['Budget remaining',B?fmt(B-m.exp):'Set a budget',B&&B-m.exp<0?'neg':'']].map(([k,v,c])=>`<div class=card><div class=k>${k}</div><div class="v ${c||''}">${v}</div></div>`).join('')}</div>
 <div class="grid g2">${Object.keys(W).filter(on).map(k=>W[k]).join('')}</div>`}
function custom(){let n={outlook:'Outlook & next moves',chart:'Income vs expenses',cats:'Spending breakdown',sav:'Savings',debt:'Debt progress',health:'Health score',up:'Coming up',recent:'Recent activity'};
 $('#m').innerHTML=`<div class=mb onmousedown="if(event.target==this)cm()"><div class=md><h3>Dashboard widgets</h3>${Object.entries(n).map(([k,l])=>`<label class=row style="color:var(--tx)"><input type=checkbox style="width:auto" ${S.set.hide.includes(k)?'':'checked'} onchange="S.set.hide=S.set.hide.filter(x=>x!='${k}');if(!this.checked)S.set.hide.push('${k}');save();render()"> ${l}</label>`).join('')}<button class=btn onclick=cm()>Done</button></div></div>`}
function upcoming(n){let o=[],e=new Date();e.setDate(e.getDate()+n);e=iso(e);paydays(n).forEach(d=>o.push({d,n:'Payday',k:'pay'}));
 S.bills.forEach(b=>{let d=b.next;if(b.freq=='one-time'){if(d<=e)o.push({d,n:b.name,a:b.amt,k:'bill'});return}for(let i=0;i<60&&d<=e;i++){o.push({d,n:b.name,a:b.amt,k:'bill'});d=addF(d,b.freq)}});
 S.debts.forEach(x=>{if(x.due){let d=new Date(),dt=iso(new Date(d.getFullYear(),d.getMonth()+(d.getDate()>x.due?1:0),x.due,12));if(dt<=e)o.push({d:dt,n:x.name+' payment due',a:x.min,k:'debt'})}});
 S.goals.forEach(g=>{if(g.date&&g.date>=today()&&g.date<=e)o.push({d:g.date,n:'Goal date: '+g.name,k:'goal'})});return o.sort((a,b)=>a.d.localeCompare(b.d))}
function coach(){let c=cm_(),m=mo(c),W=[],M=[],P=[],dd=debt(),st=S.set.strat,ms=[1,2,3].map(i=>addM(c,-i)).filter(x=>S.tx.some(t=>t.date.startsWith(x))),
 avg=ms.length?sum(ms,x=>mo(x).exp)/ms.length:m.exp,prin=sum(S.tx.filter(t=>t.type=='debtpay'),t=>t.amt-(t.int||0)),tsv=sum(S.tx.filter(t=>t.type=='transfer'&&t.goal),t=>t.amt),ex=+S.set.extra||0;
 if(prin>0)W.push(`You have paid down ${fmt(prin)} of debt principal.`);
 if(tsv>0)W.push(`You have put ${fmt(tsv)} toward your goals.`);
 if(S.debts.some(d=>d.orig>0&&db(d)<=0))W.push('You have fully paid off a debt.');
 if(streak()>=2)W.push(`${streak()}-day check-in streak.`);
 if(m.inc>0&&m.inc>m.exp)W.push(`You are spending less than you earn this month, with ${fmt(m.inc-m.exp)} to spare.`);
 if(S.tx.length&&!W.length)W.push('You are tracking your money, the step most people skip.');
 let a=SIM(st);if(dd>0&&a.ok&&S.debts.some(d=>d.min>0)){let x=new Date();x.setMonth(x.getMonth()+a.n);P.push(`At your current plan you could be debt-free by ${x.toLocaleString('en',{month:'long',year:'numeric'})}.`)}
 let d90=iso(new Date(Date.now()-90*864e5));S.goals.forEach(g=>{let cu=gcur(g),rate=sum(S.tx.filter(t=>t.goal==g.id&&t.type=='transfer'&&t.date>=d90),t=>t.amt)/3;if(cu<g.target&&rate>0){let n=Math.ceil((g.target-cu)/rate);if(n<240)P.push(`${g.name} is about ${n} month${n>1?'s':''} away at your recent pace of ${fmt(rate)}/month.`)}});
 if(!S.tx.length)M.push('Start by setting your account balances in Settings, then log your next expense or paycheque. A few days of entries is enough for STACK to start finding patterns.');
 if(dd>0&&a.ok){let b=sim(st=='snowball'?SNOW:AVAL,ex+50);if(b.ok&&a.n>b.n)M.push(`An extra $50 a month toward debt would clear it ${a.n-b.n} month${a.n-b.n>1?'s':''} sooner and save about ${fmt(a.i-b.i)} in interest.`)}
 let hi=S.debts.filter(d=>db(d)>0).sort((x,y)=>y.rate-x.rate)[0];if(hi&&hi.rate>=15)M.push(`${hi.name} (${hi.rate}%) costs about ${fmt(db(hi)*hi.rate/1200)} a month in interest. Extra payments here save the most.`);
 S.debts.forEach(d=>{let b=db(d);if(b>0&&d.min>0&&d.min<=b*d.rate/1200)M.push(`The minimum on ${d.name} barely covers interest. Even a small extra payment makes it start shrinking.`);if(d.limit&&b/d.limit>.3)M.push(`${d.name} is at ${Math.round(b/d.limit*100)}% of its limit. Getting under 30% usually helps your credit score.`)});
 let ef=S.goals.find(g=>/emergency/i.test(g.name));if(!ef&&avg>0)M.push(`Create an emergency fund goal. One month of your expenses (about ${fmt(avg)}) is a strong first target, then build toward three.`);else if(ef&&gcur(ef)<ef.target)M.push(`Your emergency fund is ${Math.round(pc(gcur(ef),ef.target))}% there. Small steady transfers right after payday keep it growing.`);
 if(m.inc>0&&(m.inc-m.exp)/m.inc<.1)M.push(`Try paying yourself first: moving 5% of income (about ${fmt(m.inc*.05)} a month) to savings right after payday.`);
 if(!budget()&&m.exp>0)M.push('Set a monthly budget so STACK can warn you before you overspend, not after.');
 let ov=S.cats.filter(k=>S.bud[k]&&(m.cat[k]||0)>S.bud[k]).sort((x,y)=>(m.cat[y]-S.bud[y])-(m.cat[x]-S.bud[x]))[0];if(ov)M.push(`${ov} is ${fmt(m.cat[ov]-S.bud[ov])} over budget. A small trim here makes the biggest difference.`);
 let sb=m.cat['Subscriptions']||0;if(sb>=50)M.push(`Subscriptions come to ${fmt(sb)} this month. A quick review often finds something you no longer use.`);
 let td=m.cat['Restaurants & Takeout']||0;if(m.exp>0&&td/m.exp>.2)M.push(`Takeout is ${Math.round(td/m.exp*100)}% of spending. Cutting a quarter of it would free about ${fmt(td/4)} a month.`);
 let od=S.bills.filter(b=>b.next<today()).length;if(od)M.push(`${od} bill${od>1?'s are':' is'} overdue. Catching up on these first helps you avoid late fees.`);
 let dm=[1,2,3,4,5,6].map(i=>addM(c,-i)).filter(x=>S.tx.some(t=>t.date.startsWith(x))),need=sum(upcoming(30).filter(x=>x.a),x=>x.a);
 S.cats.forEach((k,i)=>{let b=S.bud[k]||0,lp=S.set.lump[k],sp=dm.map(x=>mo(x).cat[k]||0),z=sp.filter(v=>v==0).length;
  if(!lp&&dm.length>=4&&z>=2&&sp.some(v=>v>0))M.push({t:`${k} looks irregular: it was $0 in ${z} of the last ${dm.length} months. Marking it irregular tells STACK to treat unused budget there as money set aside for the next cost, not savings to cut.`,b:[['Mark as irregular',`S.set.lump[S.cats[${i}]]=1;save();render()`]]});
  let l3=[1,2,3].map(j=>addM(c,-j));if(!b||!l3.every(x=>S.tx.some(t=>t.date.startsWith(x))))return;let s3=l3.map(x=>mo(x).cat[k]||0);
  if(lp){let u=sum(s3,v=>Math.max(0,b-v));if(u>0)M.push(`${k} (irregular): ${fmt(u)} of unused budget is set aside over the last 3 months. Keep it for when the next cost arrives.`)}
  else if(s3.every(v=>v<=b*.85)){let av=sum(s3,v=>v)/3,nb=Math.ceil(av*1.1/5)*5,fr=b-nb;if(fr>=10){let t=`${k} finished at least 15% under budget 3 months running (average ${fmt(av)} of ${fmt(b)}). Lowering it to ${fmt(nb)} frees ${fmt(fr)} a month.`,bt=[[`Lower budget to ${fmt(nb)}`,`S.bud[S.cats[${i}]]=${nb};save();render()`]],ok=cash()>=need+fr,
   hd=S.debts.filter(d=>db(d)>0&&d.rate>=15).sort((x,y)=>y.rate-x.rate)[0],eg=S.goals.find(g=>/emergency/i.test(g.name)&&gcur(g)<g.target)||S.goals.find(g=>gcur(g)<g.target);
   if(ok&&hd){let a2=SIM(st),b2=sim(st=='snowball'?SNOW:AVAL,ex+fr);t+=b2.ok&&a2.ok&&a2.n>b2.n?` Putting it on debt would clear everything ${a2.n-b2.n} month(s) sooner and save about ${fmt(a2.i-b2.i)} in interest.`:` Best use: ${hd.name} at ${hd.rate}%.`;bt.push([`Pay ${fmt(fr)} to ${hd.name}`,`txForm('debtpay',0,{debt:'${hd.id}',amt:${fr}})`])}
   else if(ok&&eg){t+=` Best use: ${eg.name}.`;bt.push([`Send ${fmt(fr)} to ${eg.name}`,`txForm('transfer',0,{goal:'${eg.id}',amt:${fr}})`])}
   M.push({t,b:bt})}}});
 let pp_=pp(),ote=mpay().ote*pp_.nf;if(pp_.r&&ote>=50){let hd=S.debts.filter(d=>db(d)>0).sort((x,y)=>y.rate-x.rate)[0],g=S.goals.find(g=>gcur(g)<g.target),a=Math.round(ote),t=`You have earned about ${fmt(ote)} (after deductions) in overtime this month. Budget on your 40-hour floor and send overtime to ${hd?hd.name:g?g.name:'savings'} to move faster without changing your lifestyle.`;M.push({t,b:hd?[[`Pay ${fmt(a)} to ${hd.name}`,`txForm('debtpay',0,{debt:'${hd.id}',amt:${a}})`]]:g?[[`Send ${fmt(a)} to ${g.name}`,`txForm('transfer',0,{goal:'${g.id}',amt:${a}})`]]:[]})}
 let ty=today().slice(0,4),ti=sum(S.tx.filter(t=>t.type=='income'&&t.tax=='n'&&t.date.startsWith(ty)),t=>t.amt);if(ti>0){let nd=ti*(+S.set.taxPct||25)/100,tg=S.goals.find(g=>/tax/i.test(g.name)),gp=nd-(tg?gcur(tg):0);if(gp>=20)M.push({t:`You have ${fmt(ti)} of income with no tax withheld this year. Setting aside about ${fmt(gp)} more keeps tax time stress-free.`,b:[['Set aside',`taxSet(${nd.toFixed(2)},${gp.toFixed(2)})`]]})}
 if(S.tx.length&&!M.length)M.push('Your numbers look steady. Keep checking in and consider raising a goal contribution by a little.');
 return{W,M,P}}