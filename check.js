let CK=null;
const ckDays=(a,b)=>Math.abs(D(a)-D(b))/864e5,ckTok=s=>String(s).toLowerCase().replace(/[^a-z ]/g,' ').split(/\s+/).filter(w=>w.length>2&&!['the','and','pos','purchase','payment','debit','credit','visa'].includes(w)),
ckSim=(a,b)=>{let x=ckTok(a),y=ckTok(b);return x.filter(w=>y.includes(w)).length};
function imHist(){let hist={},cnt={};S.tx.filter(t=>t.type=='expense'&&t.cat&&!t.refund).forEach(t=>{let k=imKey(t.name);if(!k)return;cnt[k]??={};cnt[k][t.cat]=(cnt[k][t.cat]||0)+1});Object.keys(cnt).forEach(k=>hist[k]=Object.entries(cnt[k]).sort((a,b)=>b[1]-a[1])[0][0]);return hist}
function ckFile(el,tid){let f=el.files[0];if(!f)return;f.text().then(x=>{el.value='';let rows=imParse(x);if(!rows)return toast('Could not find date and amount columns in that file');if(!rows.length)return toast('No transactions found in that file');
 if(rows.length>1&&rows[0].date>rows[rows.length-1].date)rows.reverse();let ds=rows.map(r=>r.date).sort();
 CK={rows,flip:0,tid:tid||'a:'+S.acc[0].id,file:f.name,from:ds[0],to:ds[ds.length-1]};ckShow()})}
function ckItems(){let id=CK.tid.slice(2),deb=CK.tid[0]=='d',o=[];
 S.tx.forEach(t=>{let e=0;
  if(deb){if(t.type=='expense'&&t.acct==id)e=-t.amt;else if(t.type=='debtpay'&&t.debt==id){o.push({t,date:t.date,name:t.name,eff:t.amt});if(t.int>0)o.push({t,syn:1,date:t.date,name:'Interest: '+t.name,eff:-t.int});return}}
  else{if(t.acct==id)e=t.type=='income'?t.amt:-t.amt;else if(t.type=='transfer'&&t.to==id)e=t.amt}
  if(e)o.push({t,date:t.date,name:t.name,eff:e})});return o}
function ckRun(){let f=CK.from,to=CK.to,C=CK.rows.map((r,i)=>({i,date:r.date,name:r.name,v:r.raw*(CK.flip?-1:1)})).filter(c=>c.date>=f&&c.date<=to),
 lo=iso(new Date(D(f)-3*864e5)),hi=iso(new Date(+D(to)+3*864e5)),St=ckItems().filter(s=>s.date>=lo&&s.date<=hi),uc=new Set(),us=new Set(),M=[],X=[];
 let P=[];C.forEach(c=>St.forEach((s,j)=>{let dd=ckDays(c.date,s.date);if(dd<=3&&Math.abs(s.eff-c.v)<.005)P.push([dd,-ckSim(c.name,s.name),c,j])}));
 P.sort((a,b)=>a[0]-b[0]||a[1]-b[1]).forEach(([dd,,c,j])=>{if(uc.has(c.i)||us.has(j))return;uc.add(c.i);us.add(j);M.push({c,s:St[j],dd})});
 P=[];C.forEach(c=>{if(uc.has(c.i))return;St.forEach((s,j)=>{if(us.has(j)||s.syn)return;let dd=ckDays(c.date,s.date),sm=ckSim(c.name,s.name);if(dd<=3&&Math.sign(s.eff)==Math.sign(c.v)&&(sm>0||dd==0))P.push([-sm,dd,c,j])})});
 P.sort((a,b)=>a[0]-b[0]||a[1]-b[1]).forEach(([,dd,c,j])=>{if(uc.has(c.i)||us.has(j))return;uc.add(c.i);us.add(j);X.push({c,s:St[j]})});
 let miss=C.filter(c=>!uc.has(c.i)),extra=St.filter((s,j)=>!us.has(j)&&s.date>=f&&s.date<=to);
 return{C,M,X,miss,extra,sn:sum(C,c=>c.v),kn:sum(St.filter(s=>s.date>=f&&s.date<=to),s=>s.eff),moved:M.filter(m=>m.dd>0).length}}
function ckShow(){let sc=($('#m .md')||{}).scrollTop||0,r=ckRun(),deb=CK.tid[0]=='d',sg=v=>(v<0?'−':'+')+fmt(Math.abs(v)),
 oa=S.acc.map(a=>['a:'+a.id,a.name]).concat(S.debts.map(d=>['d:'+d.id,d.name+' (card/loan)'])),n=r.miss.length+r.extra.length+r.X.length,
 row=(d,nm,amt,extra='')=>`<div class=li style="display:block"><div class="row sp"><span class=f><span class="sm mut">${d}</span> ${esc(nm)}</span><b>${amt}</b></div>${extra}</div>`;
 $('#m').innerHTML=`<div class=mb onmousedown="if(event.target==this)cm()"><div class=md style="max-width:620px"><h3>Check against statement</h3><p class="sm mut" style="margin-bottom:10px">${esc(CK.file)} · ${CK.rows.length} rows. STACK matches each statement line to your entries (same amount, within 3 days) and flags the rest. Nothing changes until you tap a button.</p>
 <label>Statement is for<select onchange="CK.tid=this.value;ckShow()">${S.acc.length+S.debts.length?oa.map(([k,l])=>`<option value="${k}" ${k==CK.tid?'selected':''}>${esc(l)}</option>`).join(''):''}</select></label>
 <div class=row><label style="flex:1">From<input type=date value="${CK.from}" onchange="CK.from=this.value;ckShow()"></label><label style="flex:1">To<input type=date value="${CK.to}" onchange="CK.to=this.value;ckShow()"></label></div>
 <div class=row style="margin:4px 0 8px"><button class="btn gh s" onclick="CK.flip=!CK.flip;ckShow()">Flip money in / out${CK.flip?' (flipped)':''}</button><span class="sm mut">Tap if almost nothing matches.</span></div>
 <div class=card style="background:var(--c2);margin-bottom:12px"><div class=sm><b>${r.M.length} of ${r.C.length}</b> statement lines match STACK.${r.moved?` ${r.moved} of those are a day or more apart (normal posting delays).`:''}<br>Statement net for the period: <b>${sg(r.sn)}</b> · STACK: <b>${sg(r.kn)}</b>${Math.abs(r.sn-r.kn)<.005?' <b class=pos>Same.</b>':` · difference <b class=neg>${fmt(Math.abs(r.sn-r.kn))}</b>`}</div>${n?'':'<div class="sm pos" style="margin-top:6px"><b>No discrepancies found.</b></div>'}</div>
 ${r.miss.length?`<div class="row sp" style="margin-top:6px"><h2 style="margin:0">On the statement, missing from STACK (${r.miss.length})</h2><button class="btn s" onclick=ckAdd()>Review and add</button></div><p class="sm mut">Not entered yet, or entered with a different amount, date or account.</p>${r.miss.map(c=>row(c.date,c.name,sg(c.v))).join('')}`:''}
 ${r.extra.length?`<h2 style="margin-top:14px">In STACK, not on the statement (${r.extra.length})</h2><p class="sm mut">Could be a duplicate, an entry under the wrong account, cash, or something not posted yet.</p>${r.extra.map(s=>row(s.date,s.name,sg(s.eff),s.syn?'<div class="sm mut">Interest you entered inside a payment. The statement may show it on a different date.</div>':`<div class=row style="margin-top:6px"><button class="btn gh s" onclick="cm();txForm(0,'${s.t.id}')">Edit</button><button class="btn d s" onclick="ckDel('${s.t.id}')">Delete</button></div>`)).join('')}`:''}
 ${r.X.length?`<h2 style="margin-top:14px">Amounts that differ (${r.X.length})</h2><p class="sm mut">Same item and date, different amount. Often a typo or a tip added later.</p>${r.X.map(x=>row(x.c.date,x.c.name,'Statement '+sg(x.c.v),`<div class="sm mut">STACK: ${esc(x.s.name)} on ${x.s.date}, ${sg(x.s.eff)}</div><div class=row style="margin-top:6px"><button class="btn s" onclick="ckFix('${x.s.t.id}',${Math.abs(x.c.v)})">Use statement amount</button><button class="btn gh s" onclick="cm();txForm(0,'${x.s.t.id}')">Edit</button></div>`)).join('')}`:''}
 <div class=row style="margin-top:14px"><button class="btn gh" onclick=cm()>Done</button></div></div></div>`;let md=$('#m .md');if(md)md.scrollTop=sc}
function ckDel(id){let i=S.tx.findIndex(t=>t.id==id),t=S.tx[i];if(i<0)return;S.tx.splice(i,1);save();render();ckShow();toast('Deleted',()=>{S.tx.splice(i,0,t);save();render();ckShow()})}
function ckFix(id,a){let t=S.tx.find(x=>x.id==id);if(!t)return;let old=t.amt;t.amt=t.amt<0?-a:a;if(t.type=='debtpay'&&t.int>t.amt)t.int=0;save();render();ckShow();toast('Amount updated',()=>{t.amt=old;save();render();ckShow()})}
function ckAdd(){let r=ckRun();IM={rows:r.miss.map((c,k)=>({id:k,date:c.date,name:c.name,raw:CK.rows[c.i].raw,on:1})),flip:CK.flip,hist:imHist(),tid:CK.tid,bal:'',file:CK.file+' · missing lines'};imTarget();IM.rows.forEach(imGuess);imShow()}
{const n=NAV.find(x=>x[0]=='tx'),t0=n[3];n[3]=function(){return t0().replace("+ Income</button>","+ Income</button><button class=\"btn gh s\" onclick=\"txForm('refund')\">+ Refund</button>").replace("onchange=imp(this)></label>",`onchange=imp(this)></label><button class="btn gh s" onclick=chkOpen()>Check my balance</button>`)}}
render();
