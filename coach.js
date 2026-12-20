// ===== Debt coach =====
function dsim(extra=0,lump=0,strat){strat=strat||S.set.strat||'avalanche';let L=S.debts.filter(d=>db(d)>0).map(d=>({id:d.id,n:d.name,b:db(d),r:(d.rate||0)/1200,m:d.min>0?d.min:Math.max(10,db(d)*.03)}));
 const ord=()=>L.filter(x=>x.b>.005).sort(strat=='snowball'?(a,b)=>a.b-b.b:(a,b)=>b.r-a.r||a.b-b.b);let I=0,n=0,per={};
 for(const x of ord()){if(lump<=0)break;let p=Math.min(lump,x.b);x.b-=p;lump-=p;if(x.b<=.005)per[x.id]=0}
 while(L.some(x=>x.b>.005)&&n<600){n++;let pool=extra;L.forEach(x=>{if(x.b<=.005){pool+=x.m;return}let i=x.b*x.r;I+=i;x.b+=i;let p=Math.min(x.m,x.b);x.b-=p;pool+=x.m-p;if(x.b<=.005&&per[x.id]==null)per[x.id]=n});
  for(const x of ord()){if(pool<=0)break;let p=Math.min(pool,x.b);x.b-=p;pool-=p;if(x.b<=.005&&per[x.id]==null)per[x.id]=n}}
 return{n,I,per,ok:n<600}}
const mlab=n=>{let d=new Date();d.setMonth(d.getMonth()+n);return d.toLocaleDateString('en-CA',{month:'short',year:'numeric'})},ymn=n=>n>=12?`${Math.floor(n/12)}y ${n%12}m`:`${n} month${n==1?'':'s'}`;
let DCL=0;
function dcLumpTxt(){if(!(DCL>0))return'Type an amount to see what it saves.';let ex=+S.set.extra||0,L=S.debts.filter(d=>db(d)>0),st=S.set.strat||'avalanche',tg=[...L].sort(st=='snowball'?(a,b)=>db(a)-db(b):(a,b)=>b.rate-a.rate)[0],b=dsim(ex),l=dsim(ex,DCL);
 return`On ${esc(tg.name)}: saves about <b class=pos>${fmt(Math.max(0,b.I-l.I))}</b> in interest${b.n>l.n?` and gets you debt-free ${ymn(b.n-l.n)} sooner`:''}.`}
function dcLump(){let e=$('#dcl');if(e)e.innerHTML=dcLumpTxt()}
function coachCard(){let L=S.debts.filter(d=>db(d)>0);if(!L.length)return`<div class="card dc"><h2>Debt coach</h2><p class="sm mut">No balances owing. Nice work! Keep cards paid in full each month so interest never starts.</p></div>`;
 let st=S.set.strat||'avalanche',ex=+S.set.extra||0,ord=[...L].sort(st=='snowball'?(a,b)=>db(a)-db(b):(a,b)=>b.rate-a.rate||db(a)-db(b)),tg=ord[0],
  mint=L.map(d=>({d,i:db(d)*(d.rate||0)/1200})).sort((a,b)=>b.i-a.i),tI=sum(mint,x=>x.i),mins=sum(L,d=>d.min||0),
  r=typeof ahRun=='function'?ahRun():null,now=r?Math.max(0,r.low.bal-r.o.cush):0,sp=r?Math.max(0,r.surplus):0,sug=Math.max(0,Math.floor(sp/10)*10),
  pe=ex||sug,base=dsim(ex),zero=dsim(0),mid=dsim(pe),plus=dsim(pe+50),alt=dsim(ex,0,st=='snowball'?'avalanche':'snowball'),
  cards=L.filter(d=>d.type=='Credit card'||d.limit),hiCard=cards.sort((a,b)=>b.rate-a.rate)[0],ef=S.goals.find(g=>/emergency/i.test(g.name)),efv=ef?gcur(ef):sav(),
  why=(d,i)=>i==0?(st=='snowball'?`Smallest balance. Clearing it fast frees up its ${fmt(d.min||0)} minimum to roll into the next debt.`:`Highest rate (${d.rate}%). Every extra dollar here saves the most interest, about ${fmt(d.rate/100)} a year per dollar.`):(st=='snowball'?`Next smallest balance. Minimums only until ${esc(ord[i-1].name)} is gone.`:`${d.rate}% is lower than ${esc(ord[0].name)}'s ${ord[0].rate}%. Minimums only for now.`),
  tips=[];
 if(cards.some(d=>(d.rate||0)>=15))tips.push(['Pay the full statement balance on cards when you can','In Canada, carrying any balance past the due date means new purchases start charging interest right away. Paying the statement in full brings back the interest-free period.']);
 tips.push(['Split payments across your paydays',`Paying half on the ${S.set.p1||20}th and half on the ${S.set.p2||5}th lowers the average balance interest is charged on, and matches when the money arrives. It's a small saving that adds up, and it makes it harder to accidentally spend payment money.`]);
 if(cards.some(d=>d.limit&&db(d)/d.limit>.3))tips.push(['Pay before the statement date for your credit score','Balances are reported on the statement date. A payment a few days before it lowers your reported utilization. Under 30% helps, under 10% is best.']);
 if(hiCard&&hiCard.rate>=19)tips.push(['Ask for a lower rate',`Call and ask ${esc(hiCard.name)} to lower your ${hiCard.rate}% rate. 5 points lower would save about ${fmt(db(hiCard)*.05)} a year at today's balance.`]);
 if(cards.reduce((s,d)=>s+db(d),0)>=2000)tips.push(['Consider a balance transfer only with a plan','Promotional rates (often 0–3.99% for 6–12 months) can save a lot, but usually charge a 1–3% fee, and the rate jumps after. Only worth it if you can clear the balance during the promo and stop new charges on the card.']);
 tips.push(['Avoid cash advances','They start charging interest the same day, usually at a higher rate (around 22–23%), and add a fee.']);
 if(efv<1000)tips.push(['Keep a small cushion while paying debt',`With only ${fmt(efv)} saved, a surprise expense goes straight back on a card. Building a $1,000 starter cushion first protects your progress.`]);
 if(typeof R=='function'&&R().on&&MT(R())>0)tips.push(['Keep getting your full GRSP match',`The match is a 100% return, better than paying off even ${tg.rate}% debt. Keep your ${fmt(R().amt||0)} contribution going.`]);
 tips.push(['Freeze new charges on the card you are paying down','Use debit or one other card for daily spending so your payments actually shrink the balance.']);
 return`<div class="card dc"><div class="row sp"><h2 style="margin:0">Debt coach</h2><span class=tag>${st=='snowball'?'Snowball plan':'Avalanche plan'}</span></div>
 <p class="sm mut" style="margin:4px 0 12px">Built from your balances, rates and cash flow. General guidance, not personal financial advice.</p>
 <div class=dcsec><div class=k>Pay in this order</div>${ord.map((d,i)=>`<div class="dco ${i==0?'top':''}"><span class=dcn>${i+1}</span><div class=f><b>${esc(d.name)}</b> <span class="sm mut">${fmt(db(d))} at ${d.rate}%</span><div class=sm>${why(d,i)}</div><div class="sm mut">Costs about ${fmt(db(d)*(d.rate||0)/1200)}/month in interest${base.per[d.id]!=null?` · paid off around ${mlab(base.per[d.id])}`:''}</div></div></div>`).join('')}</div>
 <div class=dcsec><div class=k>This month</div><div class=sm>Pay the minimum on everything (${fmt(mins)} total)${ord.length>1?`, then put every extra dollar on <b>${esc(tg.name)}</b>`:''}.${now>=10?` STACK's forecast says you can put about <b class=pos>${fmt(Math.floor(now))}</b> extra on it now without missing a bill.`:''}${sug?` Going forward, your usual leftover is about ${fmt(sug)}/month.`:''}</div>
 <div class=row style="margin-top:8px">${now>=10?`<button class="btn s" onclick="txForm('transfer',0,{to:'d:${tg.id}',amt:${Math.floor(now)}})">Pay ${fmt(Math.floor(now))} to ${esc(tg.name)}</button>`:''}${sug&&sug!=ex?`<button class="btn gh s" onclick="S.set.extra=${sug};save();render()">Plan ${fmt(sug)}/month extra</button>`:''}</div></div>
 <div class=dcsec><div class=k>What extra payments are worth</div><div class=dcg>
  <div><span class=mut>Minimums only</span><b>${zero.ok?ymn(zero.n):'Never'}</b><small>${fmt(zero.I)} interest</small></div>
  <div class=hl><span class=mut>${ex?`Your plan (${fmt(ex)}/mo extra)`:pe?`With your usual ${fmt(pe)}/mo leftover`:'Your plan'}</span><b>${mid.ok?ymn(mid.n):'Never'}</b><small>${fmt(mid.I)} interest · debt-free ${mid.ok?mlab(mid.n):'—'}${!ex&&pe?` · saves ${fmt(Math.max(0,zero.I-mid.I))}`:''}</small></div>
  <div><span class=mut>+$50/month more</span><b>${plus.ok?ymn(plus.n):'Never'}</b><small>saves ${fmt(Math.max(0,mid.I-plus.I))}${mid.n>plus.n?` and ${ymn(mid.n-plus.n)}`:''} more</small></div></div>
  ${tI>0?`<div class="sm mut" style="margin-top:8px">Right now interest costs you about <b style="color:var(--tx)">${fmt(tI)}</b> a month${mint[0]?`, mostly ${esc(mint[0].d.name)} (${fmt(mint[0].i)})`:''}.</div>`:''}
  ${L.length>1?`<div class="sm mut" style="margin-top:4px">${Math.abs(alt.I-base.I)<1?'Snowball and avalanche cost about the same for you.':alt.I<base.I?`Switching to ${st=='snowball'?'avalanche':'snowball'} would save ${fmt(base.I-alt.I)} in interest. <a class=lnk onclick="S.set.strat='${st=='snowball'?'avalanche':'snowball'}';save();render()">Switch</a>`:`Your ${st} plan saves ${fmt(alt.I-base.I)} versus ${st=='snowball'?'avalanche':'snowball'}${st=='snowball'?' (avalanche is cheaper, but snowball\'s quick wins are a fine choice)':''}.`}</div>`:''}</div>
 <div class=dcsec><div class=k>Got a lump sum? (tax refund, bonus, overtime)</div><div class=row style="flex-wrap:nowrap;gap:10px;align-items:center"><input type=number inputmode=decimal min=0 step=50 value="${DCL||''}" placeholder="e.g. 1000" style="max-width:160px" oninput="DCL=Math.max(0,+this.value||0);dcLump()"><span class=sm id=dcl>${dcLumpTxt()}</span></div></div>
 <div class=dcsec><div class=k>Smart moves</div>${tips.map(([h,b])=>`<details class=dct><summary>${h}</summary><div class="sm">${b}</div></details>`).join('')}</div></div>`}
{const n=NAV.find(x=>x[0]=='debt'),d0=n[3];n[3]=function(){return d0()+coachCard()}}
render();
// ===== Debt Payments budget follows your minimum payments =====
function dpParts(){return S.debts.filter(d=>db(d)>.005&&(d.min||0)>0).map(d=>({d,m:+(d.st&&d.st.min!=null?d.st.min:d.min),src:d.st&&d.st.date?`${fd(d.st.date)} statement`:'debt details'}))}
function dpAutoVal(){let v=sum(dpParts(),x=>x.m)+(S.set.dpX?+S.set.extra||0:0);return Math.round(v*100)/100}
function dpSync(){if(S.set.dpAuto===false||!S.cats.includes('Debt Payments'))return;let v=dpAutoVal();if(v>0){if(S.bud['Debt Payments']!==v){S.bud['Debt Payments']=v;save()}}else if(S.bud['Debt Payments']){delete S.bud['Debt Payments'];save()}}
{const r0=render;render=function(){try{dpSync()}catch(e){}r0()}}
function dpDecor(){if(V!='bud')return;let a=[...$('#main').querySelectorAll('.catlink')].find(x=>x.textContent=='Debt Payments');if(!a)return;let row=a.closest('.row.sp');if(!row||row.dataset.dp)return;row.dataset.dp=1;let box=row.parentElement,inp=row.querySelector('input'),on=S.set.dpAuto!==false,P=dpParts();
 if(inp&&on){inp.disabled=true;inp.title='Set automatically from your minimum payments';inp.style.opacity=.75}
 box.insertAdjacentHTML('beforeend',`<div class="sm dpa">${on?`<b>Auto:</b> ${P.length?P.map(x=>`${esc(x.d.name)} ${fmt(x.m)} <span class=mut>(${x.src})</span>`).join(' + '):'no minimums set yet'}${S.set.dpX&&+S.set.extra?` + planned extra ${fmt(+S.set.extra)}`:''} = <b>${fmt(dpAutoVal())}</b>
  <div class=row style="margin-top:6px;gap:14px"><label class=row style="margin:0;flex-wrap:nowrap;gap:6px"><input type=checkbox ${S.set.dpX?'checked':''} onchange="S.set.dpX=this.checked;save();render()"><span>Include my planned extra (${fmt(+S.set.extra||0)}/mo)</span></label><a onclick="S.set.dpAuto=false;save();render()">Set it myself</a></div>`
  :`You're setting this budget yourself. <a onclick="S.set.dpAuto=true;save();render()">Match my minimum payments (${fmt(dpAutoVal())})</a>`}</div>`)}
new MutationObserver(()=>dpDecor()).observe($('#main'),{childList:true});
render();
