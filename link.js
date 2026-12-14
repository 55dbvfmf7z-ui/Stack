{const f0=form;form=function(title,fs,cb,vals){
 if(/^Add transfer/.test(title)&&!(vals&&vals.goal)&&S.debts.some(d=>db(d)>0)){
  fs=fs.flatMap(f=>f.k=='to'?[{...f,o:[...f.o,...S.debts.filter(d=>db(d)>0).map(d=>['d:'+d.id,'Pay '+d.name+' (debt)'])],h:'Pick a card or loan to apply the payment to that debt.'},{k:'int',l:'If paying a debt: of which interest',t:'number',h:'Shown on your statement. Leave blank if unsure.'}]:[f]);
  const c0=cb;cb=o=>{if(!String(o.to).startsWith('d:'))return c0(o);
   let id=o.to.slice(2),d=S.debts.find(x=>x.id==id);
   if(o.amt<=0){toast('Enter an amount above 0');return false}
   if(o.int>o.amt){toast('Interest exceeds payment');return false}
   S.tx.push({id:uid(),type:'debtpay',date:o.date,name:'Payment: '+d.name,amt:o.amt,int:o.int||0,debt:id,acct:o.acct,cat:'Debt Payments',note:o.note});setTimeout(badges,50)}}
 return f0(title,fs,cb,vals)}}
