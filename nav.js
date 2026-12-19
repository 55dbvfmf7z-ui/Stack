// ---- 5-tab navigation with sub-tabs
const GR=[['home','◧','Home',['dash']],['money','⇄','Money',['tx','inc']],['plan','◔','Plan',['bud','bill','goal']],['debt','▾','Debt',['debt','rsp']],['more','☰','More',['hrs','ins','set']]],LSUB={};
const grOf=v=>GR.find(g=>g[3].includes(v))||GR[0],pgName=v=>(NAV.find(n=>n[0]==v)||[])[2];
function goG(k){let g=GR.find(x=>x[0]==k);go(LSUB[k]&&g[3].includes(LSUB[k])?LSUB[k]:g[3][0])}
render=function(){applyTheme();let g=grOf(V);LSUB[g[0]]=V;
 $('#nav').innerHTML='<div class=logo>ST<b>A</b>CK</div>'+GR.map(([k,i,l])=>`<a tabindex=0 class="${g[0]==k?'on':''}" onclick="goG('${k}')" onkeydown="if(event.key=='Enter')goG('${k}')"><span>${i}</span>${l}</a>`).join('');
 let tabs=g[3].length>1?`<div class="chips subtabs" style="margin:0 0 16px">${g[3].map(v=>`<button class="${v==V?'on':''}" onclick="go('${v}')">${pgName(v)=='Overview'?'Home':pgName(v)}</button>`).join('')}</div>`:'';
 $('#main').innerHTML=tabs+(NAV.find(n=>n[0]==V)||NAV[0])[3]();if(V=='inc')pcalc();else if(V!='ins')badges()};
{let st=document.createElement('style');st.textContent='@media(max-width:760px){nav{overflow-x:hidden}nav a{flex:1;min-width:0;padding:6px 2px}}';document.head.append(st)}
// ---- calmer home
function home(){let c=cm_(),m=mo(c),B=budget(),dd=debt(),orig=sum(S.debts,d=>d.orig),paid=orig>0?pc(orig-dd,orig):0,ca=S.acc.filter(a=>a.type=='cash'),
 dl=new Date(new Date().getFullYear(),new Date().getMonth()+1,0).getDate()-new Date().getDate(),more=S.set.more,full=dash(),wi=full.lastIndexOf('<div class="grid g2">'),widgets=wi<0?'':full.slice(wi),
 rsp=typeof R=='function'&&R().on?rspBal():0,nx=null;
 if(typeof ruList=='function'){let H=S.set.rh||[];nx=ruList().find(x=>!H.includes(x.id)&&x.st=='warn')}
 const big=(k,v,sub,cls='')=>`<div><div class=k>${k}</div><div class="v ${cls}" style="font-size:30px">${v}</div><div class="sm mut">${sub}</div></div>`;
 return head('Overview',new Date().toLocaleDateString('en-CA',{weekday:'long',month:'long',day:'numeric'}),`<button class="btn gh s" onclick="S.set.priv=!S.set.priv;save();render()">${S.set.priv?'Show':'Hide'} amounts</button><button class="btn gh s" onclick=checkin()>✓ Check in</button>`)+setup()+
 `<div class=card style="margin-bottom:14px"><div class=grid style="margin:0">
 ${big(ca.length>1?'Cash in chequing (all accounts)':'Cash in '+(ca[0]?esc(ca[0].name):'chequing'),fmt(cash()),(ca.length>1?ca.map(a=>esc(a.name)+' '+fmt(ab(a))).join(' · ')+'<br>':'')+`<a style="cursor:pointer;color:var(--g)" onclick=chkOpen()>Check my balance</a>`)}
 ${big('Left in budget this month',B?fmt(B-m.exp):'—',B?`of ${fmt(B)} · ${dl} day${dl==1?'':'s'} left`:`<a style="cursor:pointer;color:var(--g)" onclick="go('bud')">Set a budget</a>`,B&&B-m.exp<0?'neg':'')}
 ${big('Debt remaining',fmt(dd),S.debts.length?`${Math.round(paid)}% paid off`:`<a style="cursor:pointer;color:var(--g)" onclick="debtForm()">Add a debt</a>`)}</div></div>
 ${nx?`<div class=card style="margin-bottom:14px;cursor:pointer" onclick="go('ins')"><div class=k>Next step</div><b>${esc(nx.name)}</b><div class=sm style="margin-top:4px">${nx.line}</div><div class=sm style="margin-top:6px;color:var(--g)">See all money rules →</div></div>`:S.tx.length?'<div class="card sm" style="margin-bottom:14px">Every money rule that applies to you is on track. Nice work.</div>':''}
 <button class="btn gh s" style="margin-bottom:14px" onclick="S.set.more=!S.set.more;save();render()">${more?'Show less':'See more'}</button>
 ${more?`<div class="grid st">${[['Total savings',fmt(sav())],['Net worth',fmt(cash()+sav()-dd+rsp),cash()+sav()-dd+rsp<0?'neg':'pos'],['Income this month',fmt(m.inc)],['Spent this month',fmt(m.exp)],...(rsp?[['RSP balance',fmt(rsp)]]:[])].map(([k,v,cl])=>`<div class=card><div class=k>${k}</div><div class="v ${cl||''}">${v}</div></div>`).join('')}</div>${widgets}<div style="margin-top:10px"><button class="btn gh s" onclick=custom()>Choose widgets</button></div>`:''}`}
NAV[0][3]=home;
// ---- one "Check my balance" screen
function chkOpen(tid){let oa=S.acc.map(a=>['a:'+a.id,a.name]).concat(S.debts.map(d=>['d:'+d.id,d.name+' (card/loan)']));tid=tid||'a:'+S.acc[0].id;
 $('#m').innerHTML=`<div class=mb onmousedown="if(event.target==this)cm()"><form class=md id=chf><h3>Check my balance</h3><p class="sm mut" style="margin-bottom:10px">Make sure STACK matches your bank.</p>
 <label>Account or card<select name=acct>${oa.map(([k,l])=>`<option value="${k}" ${k==tid?'selected':''}>${esc(l)}</option>`).join('')}</select></label>
 <div class=card style="background:var(--c2);margin:8px 0"><b>Quick check</b><div class="sm mut" style="margin-bottom:8px">Type the balance your bank shows. If they differ, STACK looks for the likely cause.</div>
 <label>Balance your bank shows<input name=bank type=number step=any placeholder="0.00"></label><label>As of<input name=date type=date value="${today()}"></label><button class=btn>Compare</button></div>
 <div class=card style="background:var(--c2);margin:8px 0"><b>Line by line</b><div class="sm mut" style="margin-bottom:8px">Download your statement as CSV. STACK matches every line and flags what's missing, extra or different.</div>
 <label class="btn gh" style="margin:0;cursor:pointer;display:inline-block">Choose statement CSV<input type=file accept=.csv hidden onchange="ckFile(this,$('#chf').acct.value)"></label>${CK?' <button type=button class="btn gh s" onclick=ckShow()>Reopen last check</button>':''}</div>
 <div class=row><button type=button class="btn gh" onclick=cm()>Cancel</button></div></form></div>`;
 let f=$('#chf');formHook(f);f.onsubmit=e=>{e.preventDefault();if(f.bank.value===''){toast('Type the balance your bank shows');return}let v=f.acct.value,bk=+f.bank.value,d=f.date.value||today();
  if(v[0]=='a'){RC={a:v.slice(2),bank:bk,date:d};reconRun()}else{let dt=S.debts.find(x=>x.id==v.slice(2)),s=db(dt),df=bk-s;
   $('#m').innerHTML=`<div class=mb onmousedown="if(event.target==this)cm()"><div class=md><h3>Check: ${esc(dt.name)}</h3><div class=grid style="margin:0"><div><div class=k>STACK says you owe</div><div class=v>${fmt(s)}</div></div><div><div class=k>Your statement</div><div class=v>${fmt(bk)}</div></div><div><div class=k>Difference</div><div class="v ${Math.abs(df)<.005?'pos':'neg'}">${fmt(df)}</div></div></div><p class=sm style="margin-top:10px">${Math.abs(df)<.005?'Matches.':df>0?'Your statement shows more owing. Often a missing charge or interest, which you can add with Add interest on the card.':'STACK shows more owing. Often a payment or refund not entered yet.'} For the exact lines, check against the card's statement CSV.</p><div class=row style="margin-top:12px"><label class="btn gh" style="margin:0;cursor:pointer">Choose statement CSV<input type=file accept=.csv hidden onchange="ckFile(this,'${v}')"></label><button class=btn onclick=cm()>Done</button></div></div></div>`}}}
{const r0=reconRun;reconRun=function(){r0();let md=$('#m .md');if(md&&!md.querySelector('.ckline'))md.insertAdjacentHTML('beforeend',`<div class="ckline sm" style="margin-top:12px;border-top:1px solid var(--line);padding-top:10px">Want the exact lines? <label class="btn gh s" style="margin:0 0 0 6px;cursor:pointer">Check line by line with a statement CSV<input type=file accept=.csv hidden onchange="ckFile(this,'a:${RC.a}')"></label></div>`)}}
{const sn=NAV.find(n=>n[0]=='set'),s0=sn[3];sn[3]=function(){return s0().replace('onclick=reconOpen()>Reconcile</button>','onclick=chkOpen()>Check my balance</button>')}}
render();
