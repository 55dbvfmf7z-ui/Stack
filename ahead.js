// ---- Ahead: cash-flow forecast
const AH=()=>({days:45,cush:200,hrs:40,extra:0,...(S.set.ah||{})}),ahSet=(k,v)=>{(S.set.ah??={})[k]=v;save();render()};
const addD=(s,n)=>{let d=D(s);d.setDate(d.getDate()+n);return iso(d)},ymd=(y,m,d)=>iso(new Date(y,m,d,12)),dim=(y,m)=>new Date(y,m+1,0).getDate();
function ahPeriods(from,to){let o=[],d=addD(from,-75);for(let k=0;k<12;k++){let p=perOf(d);o.push(p);d=addD(p.b,1)}
 return o.filter(p=>p.pay>=from&&p.pay<=to).sort((x,y)=>x.pay.localeCompare(y.pay))}
function ahPay(p,h){let P=pp(),t=today();
 if(!P.r){let inc=S.tx.filter(x=>x.type=='income'&&x.date>=addD(t,-92));return{net:inc.length?sum(inc,x=>x.amt)/6:0,how:'average of your recent paycheques'}}
 let fs=p.a>t?p.a:addD(t,1),ex=h>40&&fs<=p.b?(h-40)/5*wdays(fs,p.b):0,q=perPay(p,ex);
 return{net:Math.max(0,q.net),how:`${q.wd} weekdays × 8 h${q.oth?`, +${q.oth} h overtime`:''}${q.off?`, −${q.off} h off`:''}${ex?`, +${+ex.toFixed(1)} h what-if overtime`:''}`}}
function ahRun(X){let o=AH(),t=today(),end=addD(t,o.days),ev=[],cashIds=S.acc.filter(a=>a.type=='cash').map(a=>a.id);
 const P=ahPeriods(t,end).filter(p=>!received(p.pay,perPay(p).net));
 P.forEach(p=>{let q=ahPay(p,o.hrs);ev.push({d:p.pay,n:'Payday',a:q.net,k:'pay',how:q.how,p})});
 S.bills.forEach(b=>{if(b.acct&&!cashIds.includes(b.acct))return;let d=b.next;if(d<t){ev.push({d:t,n:b.name+' (overdue)',a:-b.amt,k:'bill'});if(b.freq=='one-time')return;while(d<t)d=addF(d,b.freq)}
  if(b.freq=='one-time'){if(d<=end)ev.push({d,n:b.name,a:-b.amt,k:'bill'});return}for(let i=0;i<60&&d<=end;i++){ev.push({d,n:b.name,a:-b.amt,k:'bill'});d=addF(d,b.freq)}});
 S.debts.forEach(x=>{if(db(x)<=0||!(x.min>0))return;if(S.bills.some(b=>b.name.toLowerCase().includes(x.name.toLowerCase())))return;let f=D(t);for(let i=0;i<4;i++){let y=f.getFullYear(),m=f.getMonth()+i,mm=new Date(y,m,1);y=mm.getFullYear();m=mm.getMonth();let d=ymd(y,m,Math.min(+x.due||dim(y,m),dim(y,m)));if(d>=t&&d<=end&&!(x.st&&x.st.due&&Math.abs(D(x.st.due)-D(d))<5*864e5&&typeof stPaid=='function'&&stPaid(x,x.st.date)>=(x.st.min||x.min)))ev.push({d,n:x.name+' minimum'+(x.due?'':' (no due day set)'),a:-x.min,k:'debt'})}});
 let ex=+o.extra||0,yrm=sum(S.yearly,x=>x.amt*x.n/12);P.forEach(p=>{if(ex)ev.push({d:p.pay,n:'Extra debt payment',a:-ex/2,k:'debt'});if(yrm>0)ev.push({d:p.pay,n:'Set aside for irregular costs',a:-yrm/2,k:'save'})});
 // everyday spending per month: budget (or 3-month average) minus what bills already cover
 let c=cm_(),l3=[1,2,3].map(i=>addM(c,-i)),bm={};S.bills.forEach(b=>{let f={weekly:52/12,biweekly:26/12,monthly:1,quarterly:1/3,annual:1/12}[b.freq]||0;bm[b.cat]=(bm[b.cat]||0)+b.amt*f});S.yearly.forEach(x=>bm[x.cat]=(bm[x.cat]||0)+x.amt*x.n/12);
 let cats=S.cats.filter(k=>k!='Debt Payments'&&k!='Interest charges'),mv=k=>Math.max(0,(S.bud[k]>0?S.bud[k]:sum(l3,x=>mo(x).cat[k]||0)/3)-(bm[k]||0)),mon=sum(cats,mv),spent=sum(cats,k=>Math.max(0,(mo(c).cat[k]||0)-(bm[k]||0))),
  T=D(t),leftNow=Math.max(0,mon-spent),dLeft=dim(T.getFullYear(),T.getMonth())-T.getDate()+1,daily=d=>{let x=D(d);return x.getMonth()==T.getMonth()&&x.getFullYear()==T.getFullYear()?leftNow/dLeft:mon/dim(x.getFullYear(),x.getMonth())};
 if(X)X.forEach(e=>{if(e.d>=t&&e.d<=end)ev.push({...e})});
 ev.sort((x,y)=>x.d.localeCompare(y.d)||(y.a-x.a));
 let nextPay=P[0]&&P[0].pay,bal=cash(),bal2=bal,ser=[],i=0,vs=0;
 let nb=0,nv=0;for(const e of ev)if(e.k!='pay'&&(!nextPay||e.d<nextPay))nb-=e.a;
 let lk={},nvc={};cats.forEach(k=>lk[k]=Math.max(0,mv(k)-Math.max(0,(mo(c).cat[k]||0)-(bm[k]||0))));let lks=sum(cats,k=>lk[k]);
 for(let d=t;d<=end;d=addD(d,1)){let dv=daily(d);bal-=dv;vs+=dv;if(!nextPay||d<nextPay){nv+=dv;let x=D(d),cur=x.getMonth()==T.getMonth()&&x.getFullYear()==T.getFullYear();cats.forEach(k=>{let w=cur?(lks?lk[k]/lks:0):(mon?mv(k)/mon:0);if(w)nvc[k]=(nvc[k]||0)+dv*w})}if(!nextPay||d>=nextPay)bal2-=dv;while(i<ev.length&&ev[i].d==d){bal+=ev[i].a;bal2+=ev[i].a;ev[i].bal=bal;i++}ser.push({d,bal,bal2})}
 let low=ser.reduce((m,s)=>s.bal<m.bal?s:m,ser[0]),safe=Math.max(0,Math.min(...ser.map(s=>s.bal2))-o.cush),short=ser.find(s=>s.bal<o.cush);
 let Pp=pp(),payM=Pp.r?Pp.wk(o.hrs)*52/12*Pp.nf+Pp.fx*2:sum(S.tx.filter(x=>x.type=='income'&&x.date>=addD(t,-92)),x=>x.amt)/3,
  billM=sum(S.bills.filter(b=>b.freq!='one-time'&&!(b.acct&&!cashIds.includes(b.acct))),b=>b.amt*({weekly:52/12,biweekly:26/12,monthly:1,quarterly:1/3,annual:1/12}[b.freq]||0)),
  minM=sum(S.debts.filter(x=>db(x)>0&&x.min>0&&!S.bills.some(b=>b.name.toLowerCase().includes(x.name.toLowerCase()))),x=>x.min),
  surplus=payM-billM-minM-mon-yrm;
 return{o,t,end,ev,ser,low,safe,short,P,mon,leftNow,vs,nextPay:P[0]&&P[0].pay,yrm,needBills:nb,needVar:nv,needCats:nvc,payM,billM,minM,surplus}}
// ---- interactive projected-balance chart (drawn at real size, hover/tap/arrow keys for details)
let AHR=null,AHI=-1;
function ahChart(r){AHR=r;setTimeout(ahDraw,0);return`<div id=ahc class=ahc tabindex=0 aria-label="Projected balance chart. Use left and right arrow keys to step through days." onkeydown="ahKey(event)"></div><div class="ahleg sm mut"><span><i class=lg-line></i>Balance</span><span><i class=lg-cush></i>Cushion ${fmt(r.o.cush)}</span><span><i class=lg-pay></i>Payday</span><span><i class=lg-bill></i>Bill or payment</span></div>`}
function ahDays(r){let prev=cash();return r.ser.map(s=>{let ev=r.ev.filter(e=>e.d==s.d),v=Math.max(0,prev+sum(ev,e=>e.a)-s.bal);prev=s.bal;return{...s,ev,v}})}
function ahNice(mn,mx,n){let sp=(mx-mn)||1,st=Math.pow(10,Math.floor(Math.log10(sp/n))),e=sp/n/st;st*=e<1.5?1:e<3?2:e<7?5:10;return{lo:Math.floor(mn/st)*st,hi:Math.ceil(mx/st)*st,st}}
function ahDraw(){let el=$('#ahc');if(!el||!AHR)return;let r=AHR,Dd=ahDays(r),W=Math.max(280,el.clientWidth),sm=W<520,H=sm?250:330,pl=sm?50:64,pr=14,pt=26,pb=30,
 vals=Dd.map(d=>d.bal).concat([0,r.o.cush]),nc=ahNice(Math.min(...vals),Math.max(...vals),sm?4:6),lo=nc.lo,hi=nc.hi,
 X=i=>pl+i*(W-pl-pr)/Math.max(1,Dd.length-1),Y=v=>pt+(hi-v)*(H-pt-pb)/((hi-lo)||1),k$=v=>{let a=Math.abs(v),t=a>=1e4?(a/1e3).toFixed(0)+'k':a>=1e3?(a/1e3).toFixed(1).replace(/\.0$/,'')+'k':a.toFixed(0);return(v<0?'−$':'$')+t},
 pts=Dd.map((d,i)=>X(i).toFixed(1)+','+Y(d.bal).toFixed(1)).join(' '),li=Dd.indexOf(Dd.reduce((m,d)=>d.bal<m.bal?d:m,Dd[0])),step=Math.max(7,Math.ceil(Dd.length*62/(W-pl-pr)/7)*7),g='',x='',mk='';
 for(let v=lo;v<=hi+1e-9;v+=nc.st)g+=`<line x1=${pl} x2=${W-pr} y1=${Y(v)} y2=${Y(v)} class=gl /><text x=${pl-8} y=${Y(v)+4} class=yl text-anchor=end>${k$(v)}</text>`;
 Dd.forEach((d,i)=>{if(i%step==0||(i==Dd.length-1&&i%step>=step*.6))x+=`<text x=${X(i)} y=${H-8} class=xl text-anchor=${i==0?'start':i==Dd.length-1?'end':'middle'}>${i==0?'Today':fd(d.d)}</text>`;
  if(d.ev.some(e=>e.k=='pay'))mk+=`<line x1=${X(i)} x2=${X(i)} y1=${pt-6} y2=${H-pb} class=pl /><text x=${X(i)} y=${pt-10} class=pt text-anchor=middle>Payday</text><circle cx=${X(i)} cy=${Y(d.bal)} r=5 class=mp />`;
  else if(d.ev.some(e=>e.a<0))mk+=`<circle cx=${X(i)} cy=${Y(d.bal)} r=${sm?3.5:4} class=mb2 />`});
 let low=Dd[li],lx=X(li),ly=Y(low.bal),lowBad=low.bal<r.o.cush;
 el.innerHTML=`<svg width=${W} height=${H} viewBox="0 0 ${W} ${H}" role=img aria-label="Projected balance">
 <defs><linearGradient id=ahg x1=0 y1=0 x2=0 y2=1><stop offset=0 style="stop-color:var(--g);stop-opacity:.28"/><stop offset=1 style="stop-color:var(--g);stop-opacity:0"/></linearGradient>
 <clipPath id=ahlow><rect x=0 y=${Y(r.o.cush)} width=${W} height=${H} /></clipPath><clipPath id=ahneg><rect x=0 y=${Y(0)} width=${W} height=${H} /></clipPath></defs>
 ${g}${0>=lo&&0<=hi?`<line x1=${pl} x2=${W-pr} y1=${Y(0)} y2=${Y(0)} class=zl />`:''}
 <polygon points="${X(0)},${H-pb} ${pts} ${X(Dd.length-1)},${H-pb}" style="fill:url(#ahg)"/>
 <line x1=${pl} x2=${W-pr} y1=${Y(r.o.cush)} y2=${Y(r.o.cush)} class=cl />
 ${mk}<polyline points="${pts}" class=ln /><polyline points="${pts}" class="ln low" clip-path="url(#ahlow)"/><polyline points="${pts}" class="ln bad" clip-path="url(#ahneg)"/>
 <circle cx=${lx} cy=${ly} r=6 class="${low.bal<0?'mlb':lowBad?'mlc':'ml'}"/><text x=${Math.min(W-pr-4,Math.max(pl+4,lx))} y=${Math.min(H-pb-8,ly+22)} class=lt text-anchor=${lx>W*.7?'end':lx<W*.3?'start':'middle'}>Low ${fmt(low.bal)} · ${fd(low.d)}</text>
 ${x}<line id=ahx x1=0 x2=0 y1=${pt} y2=${H-pb} class=xh style="display:none"/><circle id=ahd r=6 class=hd style="display:none"/>
 <rect x=${pl} y=0 width=${W-pl-pr} height=${H} fill=transparent style="cursor:crosshair;touch-action:pan-y" onpointermove="ahHover(event)" onpointerdown="ahHover(event)" onpointerleave="ahHide()"/></svg><div id=aht class=aht hidden></div>`;
 el._m={Dd,X,Y,W,H,pl,pr};if(AHI>=0)ahShow(Math.min(AHI,Dd.length-1))}
function ahHover(e){let el=$('#ahc'),m=el&&el._m;if(!m)return;let b=el.getBoundingClientRect(),px=e.clientX-b.left,i=Math.round((px-m.pl)/((m.W-m.pl-m.pr)/Math.max(1,m.Dd.length-1)));ahShow(Math.max(0,Math.min(m.Dd.length-1,i)))}
function ahShow(i){let el=$('#ahc'),m=el._m,d=m.Dd[i],x=m.X(i),y=m.Y(d.bal),t=$('#aht'),xh=$('#ahx'),dot=$('#ahd'),o=AHR.o;AHI=i;
 xh.setAttribute('x1',x);xh.setAttribute('x2',x);xh.style.display='';dot.setAttribute('cx',x);dot.setAttribute('cy',y);dot.style.display='';
 let rows=d.ev.map(e=>`<div class=tr><span>${e.k=='pay'?'💰 ':''}${esc(e.n)}</span><b class="${e.a>0?'pos':''}">${e.a>0?'+':'−'}${fmt(Math.abs(e.a))}</b></div>`).join('')+(d.v>=.5?`<div class="tr mut"><span>Everyday spending (estimate)</span><span>−${fmt(d.v)}</span></div>`:'');
 t.innerHTML=`<div class=th>${D(d.d).toLocaleDateString('en-CA',{weekday:'long',month:'long',day:'numeric'})}</div><div class=tb><span>Projected balance</span><b class="${d.bal<0?'neg':d.bal<o.cush?'cau':''}">${fmt(d.bal)}</b></div>${rows||'<div class="tr mut"><span>Nothing scheduled</span></div>'}${d.bal<0?`<div class="tr neg">Below zero</div>`:d.bal<o.cush?`<div class="tr cau">Below your ${fmt(o.cush)} cushion</div>`:''}`;
 t.hidden=false;let tw=t.offsetWidth,th=t.offsetHeight,lx=x+14+tw>m.W?x-14-tw:x+14,ty=Math.max(4,Math.min(m.H-th-4,y-th/2));t.style.left=Math.max(4,lx)+'px';t.style.top=ty+'px'}
function ahHide(){AHI=-1;let t=$('#aht');if(t)t.hidden=true;['#ahx','#ahd'].forEach(s=>{let e=$(s);if(e)e.style.display='none'})}
function ahKey(e){let m=$('#ahc')?._m;if(!m)return;if(e.key=='ArrowRight'||e.key=='ArrowLeft'){e.preventDefault();e.stopPropagation();ahShow(Math.max(0,Math.min(m.Dd.length-1,(AHI<0?0:AHI+(e.key=='ArrowRight'?1:-1)))))}else if(e.key=='Escape')ahHide()}
{let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{if($('#ahc'))ahDraw()},120)})}
function ahTarget(){let L=S.debts.filter(d=>db(d)>0);if(!L.length)return null;return L.sort(S.set.strat=='snowball'?(a,b)=>db(a)-db(b):(a,b)=>b.rate-a.rate)[0]}
function ahMoney(home){let r=ahRun(),o=r.o,pd=d=>D(d).toLocaleDateString('en-CA',{weekday:'short',month:'short',day:'numeric'}),have=cash(),need=r.needBills+r.needVar,np=r.nextPay,
 ex=Math.max(0,r.low.bal-o.cush),held=Math.max(0,have-need-o.cush-ex),tg=ahTarget(),sp=r.surplus,ca=S.acc.filter(a=>a.type=='cash'),
 last=S.tx.filter(t=>S.acc.some(a=>a.type=='cash'&&(a.id==t.acct||a.id==t.to))).map(t=>t.date).filter(d=>d<=r.t).sort().pop(),stale=last&&(D(r.t)-D(last))/864e5>4,
 pay=r.ev.find(e=>e.k=='pay'),dn=np?Math.round((D(np)-D(r.t))/864e5):0;
 return`<div class="card hero ${r.short?'bad':''}">
 ${np&&pay?`<div class=payday><span class=pdot></span><span>Next payday <b>${pd(np)}</b>${dn==0?' (today)':dn==1?' (tomorrow)':` (in ${dn} days)`}</span><b class=pos>≈ ${fmt(pay.a)}</b></div>`:''}
 <div class=duo><div><div class=k>You have</div><div class=big>${fmt(have)}</div><div class="sm mut">${ca.length>1?ca.map(a=>esc(a.name)+' '+fmt(ab(a))).join(' · '):'In '+esc((ca[0]||{}).name||'chequing')}${last?`<br><span class="${stale?'warnc':''}">Up to date through ${D(last).toLocaleDateString('en-CA',{month:'short',day:'numeric'})}</span>`:''}</div></div>
 <div class=needc tabindex=0 role=button title="See what this covers" onclick="needOpen()" onkeydown="if(event.key=='Enter')needOpen()"><div class=k>${np?'Needed before payday':'Needed next '+o.days+' days'} <span class=needi>›</span></div><div class=big>${fmt(need)}</div><div class="sm mut">${r.needBills>=.005?`${fmt(r.needBills)} bills · ${fmt(r.needVar)} everyday`:'Everyday spending only'}</div></div></div>
 ${stale?`<div class="sm warnbox">Your last chequing entry is from ${D(last).toLocaleDateString('en-CA',{month:'short',day:'numeric'})}. Add newer transactions so these numbers match your bank. <a onclick="go('tx')">Add or import</a></div>`:''}
 ${r.short?`<div class="xtra bad"><div class=k>Heads up</div><div class=big>Short ${fmt(o.cush-r.low.bal)}</div><div class=sm>Your balance would drop to ${fmt(r.low.bal)} around ${pd(r.low.d)}. <a onclick="go('ahead')">See how to cover it</a></div></div>`
 :`<div class=xtra><div class=k>Extra you can put on debt now</div><div class="big pos">${fmt(ex)}</div><div class=sm>Covers every bill and payment through ${pd(r.end)} and keeps your ${fmt(o.cush)} cushion.${held>=1?` ${fmt(held)} is held back for bills after payday.`:''}</div>
 ${tg&&ex>=10?`<button class="btn" style="margin-top:10px" onclick="txForm('transfer',0,{to:'d:${tg.id}',amt:${Math.floor(ex)}})">Pay ${fmt(Math.floor(ex))} to ${esc(tg.name)}</button>`:''}</div>`}
 <div class="sm monthly">${sp>=0?`Each month after that, about <b class=pos>${fmt(sp)}</b> is left over`:`A usual month runs about <b class=cau>${fmt(-sp)}</b> short`} on ${S.set.rate?`${o.hrs}-hour weeks`:'your recent pay'}, after bills ${fmt(r.billM)}, minimums ${fmt(r.minM)} and everyday spending ${fmt(r.mon)}.${tg&&sp>=10&&(+S.set.extra||0)!=Math.floor(sp/10)*10?` <a onclick="S.set.extra=${Math.floor(sp/10)*10};save();go('debt')">Use ${fmt(Math.floor(sp/10)*10)}/month in my debt plan</a>`:''}</div></div>`}
function needOpen(){let r=ahRun(),np=r.nextPay,til=np?addD(np,-1):r.end,pd=d=>fd(d,1),
 E=r.ev.filter(e=>e.k!='pay'&&(!np||e.d<np)),cats=Object.entries(r.needCats||{}).filter(([k,v])=>v>=.5).sort((a,b)=>b[1]-a[1]),
 tot=r.needBills+r.needVar,ic={bill:'Bill',debt:'Debt payment',save:'Set-aside'},days=Math.round((D(til)-D(r.t))/864e5)+1;
 $('#m').innerHTML=`<div class=mb onmousedown="if(event.target==this)cm()"><div class=md style="max-width:540px"><h3 style="margin-bottom:4px">Needed before payday</h3>
 <div class="sm mut" style="margin-bottom:12px">${np?`Today through ${pd(til)} (${days} day${days==1?'':'s'}). Your next paycheque lands ${pd(np)}.`:`The next ${r.o.days} days.`}</div>
 <div class=card style="background:var(--c2);padding:12px 14px;margin-bottom:14px"><div class="row sp"><span>Total</span><b style="font-size:20px">${fmt(tot)}</b></div>
 <div class="row sp sm mut"><span>Bills and payments</span><span>${fmt(r.needBills)}</span></div><div class="row sp sm mut"><span>Everyday spending (estimate)</span><span>${fmt(r.needVar)}</span></div>
 <div class="row sp sm" style="margin-top:6px;padding-top:6px;border-top:1px solid var(--line)"><span>You have in chequing</span><b>${fmt(cash())}</b></div>
 <div class="row sp sm"><span>${cash()>=tot?'Left after these':'Short by'}</span><b class="${cash()>=tot?'pos':'neg'}">${fmt(Math.abs(cash()-tot))}</b></div></div>
 <h2 style="margin-bottom:4px">Bills and payments</h2>${E.length?E.map(e=>`<div class="li sm nw"><span class=mut style="min-width:88px">${pd(e.d)}</span><span class=f>${esc(e.n)}<div class=mut>${ic[e.k]||''}</div></span><b>${fmt(-e.a)}</b></div>`).join(''):'<p class="sm mut" style="padding:8px 0">Nothing due before payday.</p>'}
 <h2 style="margin:16px 0 4px">Everyday spending</h2><div class="sm mut" style="margin-bottom:4px">What's left in each budget for this stretch, spread evenly over the days. Bills already listed above are taken out so nothing is counted twice.</div>
 ${cats.length?cats.map(([k,v])=>`<div class="li sm nw"><span class="f catlink" style="border:0" onclick="cm();catTx(S.cats.indexOf(${JSON.stringify(k).replace(/"/g,'&quot;')}))">${esc(k)}</span><span class=mut>${fmt(v/days)}/day</span><b style="min-width:76px;text-align:right">${fmt(v)}</b></div>`).join(''):'<p class="sm mut" style="padding:8px 0">No everyday spending expected. Set category budgets on the Budget page to plan for it.</p>'}
 <div class=row style="margin-top:14px"><button class="btn gh s" onclick="cm();go('ahead')">Full forecast</button><button class="btn gh s" onclick="cm();go('bill')">Bills</button><button class="btn gh s" onclick="cm();go('bud')">Budget</button><button class="btn s" onclick=cm()>Close</button></div></div></div>`}
function aheadv(){let r=ahRun(),o=r.o,P=pp(),pd=d=>D(d).toLocaleDateString('en-CA',{month:'short',day:'numeric'}),ok=!r.short,
 chip=(k,v,l)=>`<button class="${o[k]==v?'on':''}" onclick="ahSet('${k}',${v})">${l}</button>`,
 pays=r.ev.filter(e=>e.k=='pay'),rows=[{d:r.t,lab:'Now',a:cash()},...pays.map(e=>({d:e.d,lab:pd(e.d),a:e.a,how:e.how}))].map((p,i,A)=>{let nx=A[i+1]?A[i+1].d:addD(r.end,1),out=-sum(r.ev.filter(e=>e.k!='pay'&&e.d>=p.d&&e.d<nx),e=>e.a),endBal=(r.ser.filter(s=>s.d<nx).slice(-1)[0]||{}).bal;return{...p,out,nx,endBal}}),
 sh=r.short,sv=sav();
 return head('Ahead',`Your cash over the next ${o.days} days`)+
 ahMoney(0)+`${ok?'':`<div class=card style="margin-bottom:14px"><b>Ways to cover it</b><div class=sm style="margin-top:6px">${[sv>=o.cush-r.low.bal?`Move ${fmt(o.cush-r.low.bal)} from savings before ${pd(sh.d)} (you have ${fmt(sv)}).`:'',(bb=>bb?`Ask to move ${esc(bb.n)} (due ${pd(bb.d)}) to just after a payday.`:'')(r.ev.find(e=>e.k=='bill'&&e.d<=r.low.d&&e.d>=addD(sh.d,-3))),P.r&&o.hrs<55?`Working ${Math.min(55,o.hrs+5)} h/week instead of ${o.hrs} would add about ${fmt(P.wk(Math.min(55,o.hrs+5))*P.nf*2-P.wk(o.hrs)*P.nf*2)} per paycheque. Try it with the hours buttons below.`:'',`Trim everyday spending by about ${fmt((o.cush-r.low.bal)/Math.max(1,(D(r.low.d)-D(r.t))/864e5+1))} a day until ${pd(r.low.d)}.`].filter(Boolean).map(x=>'• '+x).join('<br>')}</div></div>`}
 <div class=card style="margin-bottom:14px"><div class="row sp"><h2>Projected balance</h2><span class="chips">${chip('days',30,'30d')}${chip('days',45,'45d')}${chip('days',60,'60d')}${chip('days',90,'90d')}</span></div>${ahChart(r)}
 <p class="sm mut" style="margin-top:8px">Hover over the chart (or tap it on your phone) to see what is expected on any day. Includes everyday spending of about ${fmt(r.mon)} a month (${fmt(r.leftNow)} left for this month), based on your budget${Object.keys(S.bud).length?'':' or recent average'}, minus what bills already cover. Card purchases count when you pay the card.</p></div>
 <div class=card style="margin-bottom:14px"><h2>Paycheque by paycheque</h2>${rows.map(p=>`<div class=li style="display:block"><div class="row sp"><b>${p.lab=='Now'?'Today to next payday':pd(p.d)+' payday'}</b><b class="${p.endBal<0?'neg':p.endBal<o.cush?'cau':''}">${fmt(p.endBal)} left</b></div><div class="sm mut">${p.lab=='Now'?`Starting with ${fmt(p.a)} in chequing`:`About ${fmt(p.a)} in (${esc(p.how)})`} · ${fmt(p.out)} in bills and payments before ${p.nx>r.end?'the end of this view':pd(p.nx)}, plus everyday spending</div></div>`).join('')}</div>
 <div class=card style="margin-bottom:14px"><h2>Coming up</h2>${r.ev.length?r.ev.map(e=>`<div class="li sm"><span class=mut style="width:56px">${fd(e.d)}</span><span class=f style="${e.k=='pay'?'color:var(--g)':''}">${esc(e.n)}</span><span class="${e.a>0?'pos':''}">${e.a>0?'+':'−'}${fmt(Math.abs(e.a))}</span><span class="mut ${e.bal<0?'neg':e.bal<o.cush?'cau':''}" style="min-width:84px;text-align:right">${fmt(e.bal)}</span></div>`).join(''):'<p class=mut>Nothing scheduled. Add bills under Plan → Bills and debts with a due day to see them here.</p>'}<p class="sm mut" style="margin-top:6px">The last column is your projected balance after each item, including everyday spending up to that day.</p></div>
 <div class=card><h2>What if…</h2>${P.r?`<div class=k style="margin-top:6px">Hours per week</div><div class=chips>${[40,45,50,55].map(h=>chip('hrs',h,h+' h')).join('')}</div><div class="sm mut">40 h is your normal week. Anything above is a what-if for overtime you haven't added yet. To plan real overtime, add it on the Pay page.</div>`:'<p class="sm mut">Add your hourly rate under More → Pay to forecast each paycheque. For now STACK uses your recent average pay.</p>'}
 <label style="margin-top:10px">Extra debt payment per month<input type=number step=any value="${o.extra||''}" placeholder=0 onchange="ahSet('extra',+this.value||0)"></label>
 <label>Cushion to keep in chequing<input type=number step=any value="${o.cush}" onchange="ahSet('cush',+this.value||0)"></label></div>`}
NAV.push(['ahead','◷','Ahead',aheadv]);GR.find(g=>g[0]=='plan')[3].unshift('ahead');
render();
