// ---- Ahead: cash-flow forecast
const AH=()=>({days:45,cush:200,hrs:40,extra:0,...(S.set.ah||{})}),ahSet=(k,v)=>{(S.set.ah??={})[k]=v;save();render()};
const addD=(s,n)=>{let d=D(s);d.setDate(d.getDate()+n);return iso(d)},ymd=(y,m,d)=>iso(new Date(y,m,d,12)),dim=(y,m)=>new Date(y,m+1,0).getDate();
function ahPeriods(from,to){let o=[],f=D(from),pe=+S.set.pe||15,p1=+S.set.p1||20,p2=+S.set.p2;
 for(let i=-2;i<5;i++){let y=f.getFullYear(),m=f.getMonth()+i,a=new Date(y,m,1,12);y=a.getFullYear();m=a.getMonth();
  o.push({a:ymd(y,m,1),b:ymd(y,m,Math.min(pe,dim(y,m))),pay:ymd(y,m,Math.min(p1,dim(y,m)))});
  o.push({a:ymd(y,m,pe+1),b:ymd(y,m,dim(y,m)),pay:p2==0?ymd(y,m+1,dim(y,m+1)):ymd(y,m+1,Math.min(p2,dim(y,m+1)))})}
 return o.filter(p=>p.pay>=from&&p.pay<=to).sort((x,y)=>x.pay.localeCompare(y.pay))}
function ahPay(p,h){let P=pp(),t=today();
 if(!P.r){let inc=S.tx.filter(x=>x.type=='income'&&x.date>=addD(t,-92));return{net:inc.length?sum(inc,x=>x.amt)/6:0,how:'average of your recent paycheques'}}
 let logs=S.shifts.some(s=>s.date>=addD(t,-30)),R_=rg(p.a,p.b),lg=R_.g,days=(D(p.b)-D(p.a))/864e5+1,start=p.a>t?p.a:addD(t,1),left=start>p.b?0:(D(p.b)-D(start))/864e5+1,
  g=logs?lg+left/7*P.wk(h):days/7*P.wk(h),net=g*P.nf+P.fx;
 return{net:Math.max(0,net),how:logs&&lg>0?`${R_.h.toFixed(1)} h logged so far${left?` + about ${Math.round(left)} days at ${h} h/week`:''}`:`estimate at ${h} h/week`}}
function ahRun(){let o=AH(),t=today(),end=addD(t,o.days),ev=[],cashIds=S.acc.filter(a=>a.type=='cash').map(a=>a.id);
 const P=ahPeriods(t,end).filter(p=>!(p.pay==t&&S.tx.some(x=>x.type=='income'&&x.date==t)));
 P.forEach(p=>{let q=ahPay(p,o.hrs);ev.push({d:p.pay,n:'Payday',a:q.net,k:'pay',how:q.how,p})});
 S.bills.forEach(b=>{if(b.acct&&!cashIds.includes(b.acct))return;let d=b.next;if(d<t){ev.push({d:t,n:b.name+' (overdue)',a:-b.amt,k:'bill'});if(b.freq=='one-time')return;while(d<t)d=addF(d,b.freq)}
  if(b.freq=='one-time'){if(d<=end)ev.push({d,n:b.name,a:-b.amt,k:'bill'});return}for(let i=0;i<60&&d<=end;i++){ev.push({d,n:b.name,a:-b.amt,k:'bill'});d=addF(d,b.freq)}});
 S.debts.forEach(x=>{if(db(x)<=0||!(x.min>0))return;if(S.bills.some(b=>b.name.toLowerCase().includes(x.name.toLowerCase())))return;let f=D(t);for(let i=0;i<4;i++){let y=f.getFullYear(),m=f.getMonth()+i,mm=new Date(y,m,1);y=mm.getFullYear();m=mm.getMonth();let d=ymd(y,m,Math.min(+x.due||dim(y,m),dim(y,m)));if(d>=t&&d<=end)ev.push({d,n:x.name+' minimum'+(x.due?'':' (no due day set)'),a:-x.min,k:'debt'})}});
 let ex=+o.extra||0,yrm=sum(S.yearly,x=>x.amt*x.n/12);P.forEach(p=>{if(ex)ev.push({d:p.pay,n:'Extra debt payment',a:-ex/2,k:'debt'});if(yrm>0)ev.push({d:p.pay,n:'Set aside for irregular costs',a:-yrm/2,k:'save'})});
 // everyday spending per month: budget (or 3-month average) minus what bills already cover
 let c=cm_(),l3=[1,2,3].map(i=>addM(c,-i)),bm={};S.bills.forEach(b=>{let f={weekly:52/12,biweekly:26/12,monthly:1,quarterly:1/3,annual:1/12}[b.freq]||0;bm[b.cat]=(bm[b.cat]||0)+b.amt*f});
 let cats=S.cats.filter(k=>k!='Debt Payments'),mv=k=>Math.max(0,(S.bud[k]>0?S.bud[k]:sum(l3,x=>mo(x).cat[k]||0)/3)-(bm[k]||0)),mon=sum(cats,mv),spent=sum(cats,k=>Math.max(0,(mo(c).cat[k]||0)-(bm[k]||0))),
  T=D(t),leftNow=Math.max(0,mon-spent),dLeft=dim(T.getFullYear(),T.getMonth())-T.getDate()+1,daily=d=>{let x=D(d);return x.getMonth()==T.getMonth()&&x.getFullYear()==T.getFullYear()?leftNow/dLeft:mon/dim(x.getFullYear(),x.getMonth())};
 ev.sort((x,y)=>x.d.localeCompare(y.d)||(y.a-x.a));
 let nextPay=P[0]&&P[0].pay,bal=cash(),bal2=bal,ser=[],i=0,vs=0;
 for(let d=t;d<=end;d=addD(d,1)){let dv=daily(d);bal-=dv;vs+=dv;if(!nextPay||d>=nextPay)bal2-=dv;while(i<ev.length&&ev[i].d==d){bal+=ev[i].a;bal2+=ev[i].a;ev[i].bal=bal;i++}ser.push({d,bal,bal2})}
 let low=ser.reduce((m,s)=>s.bal<m.bal?s:m,ser[0]),safe=Math.max(0,Math.min(...ser.map(s=>s.bal2))-o.cush),short=ser.find(s=>s.bal<o.cush);
 return{o,t,end,ev,ser,low,safe,short,P,mon,leftNow,vs,nextPay:P[0]&&P[0].pay,yrm}}
function ahChart(r){let W=640,H=260,pl=8,pr=8,pt=22,pb=34,S_=r.ser,vals=S_.map(s=>s.bal).concat([0,r.o.cush]),mx=Math.max(...vals),mn=Math.min(...vals),sp=mx-mn||1,
 x=i=>pl+i*(W-pl-pr)/Math.max(1,S_.length-1),y=v=>pt+(mx-v)*(H-pt-pb)/sp,pts=S_.map((s,i)=>x(i).toFixed(1)+','+y(s.bal).toFixed(1)).join(' '),li=S_.indexOf(r.low),
 pays=r.ev.filter(e=>e.k=='pay').map(e=>S_.findIndex(s=>s.d==e.d)).filter(i=>i>=0);
 return`<svg viewBox="0 0 ${W} ${H}" width=100% style="display:block;overflow:visible" role=img aria-label="Projected balance">
 <line x1=${pl} x2=${W-pr} y1=${y(0)} y2=${y(0)} style="stroke:var(--line)"/><line x1=${pl} x2=${W-pr} y1=${y(r.o.cush)} y2=${y(r.o.cush)} style="stroke:var(--y)" stroke-dasharray="4 4" opacity=".7"/>
 ${pays.map(i=>`<line x1=${x(i)} x2=${x(i)} y1=${pt} y2=${H-pb} style="stroke:var(--g)" opacity=".25"/>`).join('')}
 <polyline points="${pts}" fill=none style="stroke:var(--g)" stroke-width=3 stroke-linejoin=round />
 <circle cx=${x(li)} cy=${y(r.low.bal)} r=7 style="fill:${r.low.bal<r.o.cush?'var(--r)':'var(--g)'}"/>
 <text x=${Math.min(W-pr-4,Math.max(pl+4,x(li)))} y=${Math.min(H-pb-8,y(r.low.bal)+26)} style="fill:var(--tx)" font-size=21 font-weight=600 text-anchor="${x(li)>W*.7?'end':x(li)<W*.3?'start':'middle'}">Low ${fmt(r.low.bal)} · ${r.low.d.slice(5)}</text>
 <text x=${pl} y=${H-6} style="fill:var(--mut)" font-size=18>Today</text><text x=${W-pr} y=${H-6} style="fill:var(--mut)" font-size=18 text-anchor=end>${r.end.slice(5)}</text>
 <text x=${W-pr} y=${y(r.o.cush)-6} style="fill:var(--mut)" font-size=18 text-anchor=end>cushion ${fmt(r.o.cush)}</text></svg>`}
function aheadv(){let r=ahRun(),o=r.o,P=pp(),pd=d=>D(d).toLocaleDateString('en-CA',{month:'short',day:'numeric'}),ok=!r.short,
 chip=(k,v,l)=>`<button class="${o[k]==v?'on':''}" onclick="ahSet('${k}',${v})">${l}</button>`,
 pays=r.ev.filter(e=>e.k=='pay'),rows=[{d:r.t,lab:'Now',a:cash()},...pays.map(e=>({d:e.d,lab:pd(e.d),a:e.a,how:e.how}))].map((p,i,A)=>{let nx=A[i+1]?A[i+1].d:addD(r.end,1),out=-sum(r.ev.filter(e=>e.k!='pay'&&e.d>=p.d&&e.d<nx),e=>e.a),endBal=(r.ser.filter(s=>s.d<nx).slice(-1)[0]||{}).bal;return{...p,out,nx,endBal}}),
 sh=r.short,sv=sav();
 return head('Ahead',`Your cash over the next ${o.days} days`)+
 `<div class=card style="margin-bottom:14px;border-color:${ok?'var(--g)':'var(--r)'}"><div class=grid style="margin:0"><div><div class=k>${ok?'You are on track':'Heads up'}</div><div class="v ${ok?'pos':'neg'}" style="font-size:26px">${ok?'Covered':'Short '+fmt(o.cush-r.low.bal)}</div><div class="sm mut">${ok?`Lowest point ${fmt(r.low.bal)} on ${pd(r.low.d)}, above your ${fmt(o.cush)} cushion.`:`Your balance drops below the ${fmt(o.cush)} cushion on ${pd(sh.d)}, lowest ${fmt(r.low.bal)} on ${pd(r.low.d)}.`}</div></div>
 <div><div class=k>Safe to spend${r.nextPay?' until '+pd(r.nextPay):''}</div><div class=v style="font-size:26px">${fmt(r.safe)}</div><div class="sm mut">For everyday spending, after bills and payments, keeping your cushion the whole way.</div></div></div></div>
 ${ok?'':`<div class=card style="margin-bottom:14px"><b>Ways to cover it</b><div class=sm style="margin-top:6px">${[sv>=o.cush-r.low.bal?`Move ${fmt(o.cush-r.low.bal)} from savings before ${pd(sh.d)} (you have ${fmt(sv)}).`:'',(bb=>bb?`Ask to move ${esc(bb.n)} (due ${pd(bb.d)}) to just after a payday.`:'')(r.ev.find(e=>e.k=='bill'&&e.d<=r.low.d&&e.d>=addD(sh.d,-3))),P.r&&o.hrs<55?`Working ${Math.min(55,o.hrs+5)} h/week instead of ${o.hrs} would add about ${fmt(P.wk(Math.min(55,o.hrs+5))*P.nf*2-P.wk(o.hrs)*P.nf*2)} per paycheque. Try it with the hours buttons below.`:'',`Trim everyday spending by about ${fmt((o.cush-r.low.bal)/Math.max(1,(D(r.low.d)-D(r.t))/864e5+1))} a day until ${pd(r.low.d)}.`].filter(Boolean).map(x=>'• '+x).join('<br>')}</div></div>`}
 <div class=card style="margin-bottom:14px"><div class="row sp"><h2>Projected balance</h2><span class="chips">${chip('days',30,'30d')}${chip('days',45,'45d')}${chip('days',60,'60d')}${chip('days',90,'90d')}</span></div>${ahChart(r)}
 <p class="sm mut" style="margin-top:8px">Green lines are paydays. Includes everyday spending of about ${fmt(r.mon)} a month (${fmt(r.leftNow)} left for this month), based on your budget${Object.keys(S.bud).length?'':' or recent average'}, minus what bills already cover. Card purchases count when you pay the card.</p></div>
 <div class=card style="margin-bottom:14px"><h2>Paycheque by paycheque</h2>${rows.map(p=>`<div class=li style="display:block"><div class="row sp"><b>${p.lab=='Now'?'Today to next payday':pd(p.d)+' payday'}</b><b class="${p.endBal<o.cush?'neg':''}">${fmt(p.endBal)} left</b></div><div class="sm mut">${p.lab=='Now'?`Starting with ${fmt(p.a)} in chequing`:`About ${fmt(p.a)} in (${esc(p.how)})`} · ${fmt(p.out)} in bills and payments before ${p.nx>r.end?'the end of this view':pd(p.nx)}, plus everyday spending</div></div>`).join('')}</div>
 <div class=card style="margin-bottom:14px"><h2>Coming up</h2>${r.ev.length?r.ev.map(e=>`<div class="li sm"><span class=mut style="width:52px">${e.d.slice(5)}</span><span class=f style="${e.k=='pay'?'color:var(--g)':''}">${esc(e.n)}</span><span class="${e.a>0?'pos':''}">${e.a>0?'+':'−'}${fmt(Math.abs(e.a))}</span><span class="mut ${e.bal<o.cush?'neg':''}" style="min-width:84px;text-align:right">${fmt(e.bal)}</span></div>`).join(''):'<p class=mut>Nothing scheduled. Add bills under Plan → Bills and debts with a due day to see them here.</p>'}<p class="sm mut" style="margin-top:6px">The last column is your projected balance after each item, including everyday spending up to that day.</p></div>
 <div class=card><h2>What if…</h2>${P.r?`<div class=k style="margin-top:6px">Hours per week</div><div class=chips>${[40,45,50,55].map(h=>chip('hrs',h,h+' h')).join('')}</div><div class="sm mut">40 h is your floor. Overtime shows here as a bonus, not a plan.</div>`:'<p class="sm mut">Add your hourly rate under More → Hours to forecast paycheques from your hours. For now STACK uses your recent average pay.</p>'}
 <label style="margin-top:10px">Extra debt payment per month<input type=number step=any value="${o.extra||''}" placeholder=0 onchange="ahSet('extra',+this.value||0)"></label>
 <label>Cushion to keep in chequing<input type=number step=any value="${o.cush}" onchange="ahSet('cush',+this.value||0)"></label></div>`}
NAV.push(['ahead','◷','Ahead',aheadv]);GR.find(g=>g[0]=='plan')[3].unshift('ahead');
{const h0=NAV[0][3];NAV[0][3]=function(){let h=h0();try{let r=ahRun();h=h.replace('onclick=chkOpen()>Check my balance</a>',`onclick=chkOpen()>Check my balance</a><br><a style="cursor:pointer;color:${r.short?'var(--r)':'var(--g)'}" onclick="go('ahead')">${r.short?'Short '+fmt(r.o.cush-r.low.bal)+' by '+D(r.short.d).toLocaleDateString('en-CA',{month:'short',day:'numeric'}):'Safe to spend'+(r.nextPay?' until '+D(r.nextPay).toLocaleDateString('en-CA',{month:'short',day:'numeric'}):'')+': '+fmt(r.safe)} →</a>`)}catch(e){}return h}}
render();
