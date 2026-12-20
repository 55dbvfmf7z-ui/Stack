// ---- PDF standard-security decryption for statements that open without a password (RC4 40/128, AES-128, AES-256)
const MD5=(()=>{const K=new Uint32Array(64),Sx=[7,12,17,22,5,9,14,20,4,11,16,23,6,10,15,21];for(let i=0;i<64;i++)K[i]=Math.floor(Math.abs(Math.sin(i+1))*2**32)>>>0;
 return b=>{let n=b.length,L=((n+8>>>6)+1)*64,m=new Uint8Array(L);m.set(b);m[n]=128;let bits=n*8;for(let i=0;i<8;i++)m[L-8+i]=Math.floor(bits/2**(8*i))&255;let a0=0x67452301,b0=0xefcdab89,c0=0x98badcfe,d0=0x10325476,W=new Uint32Array(16);
  for(let o=0;o<L;o+=64){for(let i=0;i<16;i++)W[i]=m[o+i*4]|m[o+i*4+1]<<8|m[o+i*4+2]<<16|m[o+i*4+3]<<24;let A=a0,B=b0,C=c0,D=d0;
   for(let i=0;i<64;i++){let F,g;if(i<16){F=B&C|~B&D;g=i}else if(i<32){F=D&B|~D&C;g=(5*i+1)%16}else if(i<48){F=B^C^D;g=(3*i+5)%16}else{F=C^(B|~D);g=7*i%16}
    F=F+A+K[i]+W[g]>>>0;A=D;D=C;C=B;let s=Sx[(i>>4)*4+i%4];B=B+(F<<s|F>>>32-s)>>>0}a0=a0+A>>>0;b0=b0+B>>>0;c0=c0+C>>>0;d0=d0+D>>>0}
  let r=new Uint8Array(16);[a0,b0,c0,d0].forEach((v,j)=>{for(let i=0;i<4;i++)r[j*4+i]=v>>>8*i&255});return r}})();
const RC4=(k,d)=>{let S=new Uint8Array(256),j=0,o=new Uint8Array(d.length);for(let i=0;i<256;i++)S[i]=i;for(let i=0;i<256;i++){j=j+S[i]+k[i%k.length]&255;[S[i],S[j]]=[S[j],S[i]]}let i=0;j=0;for(let x=0;x<d.length;x++){i=i+1&255;j=j+S[i]&255;[S[i],S[j]]=[S[j],S[i]];o[x]=d[x]^S[S[i]+S[j]&255]}return o};
const cat=(...a)=>{let n=a.reduce((s,x)=>s+x.length,0),o=new Uint8Array(n),p=0;a.forEach(x=>{o.set(x,p);p+=x.length});return o};
async function aesCbc(key,iv,data,decrypt,nopad){let k=await crypto.subtle.importKey('raw',key,'AES-CBC',false,['encrypt','decrypt']);
 if(!decrypt){let r=new Uint8Array(await crypto.subtle.encrypt({name:'AES-CBC',iv},k,data));return nopad?r.slice(0,data.length):r}
 if(nopad){let last=data.slice(data.length-16),extra=new Uint8Array(await crypto.subtle.encrypt({name:'AES-CBC',iv:last},k,new Uint8Array(16).fill(16))).slice(0,16);data=cat(data,extra)}
 return new Uint8Array(await crypto.subtle.decrypt({name:'AES-CBC',iv},k,data))}
function pdfStrAt(s,i){while(/\s/.test(s[i]))i++;let b=[];if(s[i]=='<'){let j=s.indexOf('>',i),h=s.slice(i+1,j).replace(/\s/g,'');if(h.length%2)h+='0';for(let k=0;k<h.length;k+=2)b.push(parseInt(h.substr(k,2),16));return new Uint8Array(b)}
 if(s[i]!='(')return null;let d=1;i++;while(i<s.length&&d){let c=s[i];if(c=='\\'){i++;let e=s[i];if(/[0-7]/.test(e)){let o=e;while(o.length<3&&/[0-7]/.test(s[i+1]))o+=s[++i];b.push(parseInt(o,8)&255)}else if(e=='\r'){if(s[i+1]=='\n')i++}else if(e!='\n')b.push(({n:10,r:13,t:9,b:8,f:12}[e]??e.charCodeAt(0))&255);i++;continue}if(c=='(')d++;else if(c==')'){d--;if(!d)break}b.push(c.charCodeAt(0)&255);i++}return new Uint8Array(b)}
async function pdfDecryptor(s){let m=s.match(/\/Encrypt\s+(\d+)\s+(\d+)\s+R/),E;if(m){let r=new RegExp('(?:^|[\\s>])'+m[1]+'\\s+'+m[2]+'\\s+obj\\b([\\s\\S]*?)endobj').exec(s);if(!r)throw new Error('encrypt-missing');E=r[1]}else{let d=s.match(/\/Encrypt\s*<<([\s\S]*?)>>\s*(?:\/|>>)/);if(!d)return null;E=d[1]}
 if(!/\/Filter\s*\/Standard/.test(E))throw new Error('encrypt-unsupported');let num=k=>{let x=E.match(new RegExp('/'+k+'\\s+(-?\\d+)'));return x?+x[1]:null},str=k=>{let x=E.search(new RegExp('/'+k+'(?=[\\s<(])'));return x<0?null:pdfStrAt(E,x+k.length+1)};
 let V=num('V')||0,R=num('R')||2,P=num('P')|0,O=str('O'),U=str('U'),len=V>=4?16:R==2?5:Math.min(16,Math.max(5,(+(E.replace(/\/CF\s*<<[\s\S]*?>>\s*>>/,'').match(/\/Length\s+(\d+)/)||[0,128])[1])/8)),idm=s.match(/\/ID\s*\[\s*(<[0-9a-fA-F\s]*>|\()/),id=idm?pdfStrAt(s,s.indexOf(idm[1],idm.index)):new Uint8Array(0),
  meta=!/\/EncryptMetadata\s+false/.test(E),cfm=(E.match(/\/StdCF\s*<<[\s\S]*?\/CFM\s*\/(\w+)/)||[])[1]||(V>=4?'V2':'RC4'),stmf=(E.match(/\/StmF\s*\/(\w+)/)||[])[1];
 if(stmf=='Identity')return null;
 if(V>=5){let ue=str('UE'),key;if(R==5){key=new Uint8Array(await crypto.subtle.digest('SHA-256',U.slice(40,48)))}else{key=await hash2B(new Uint8Array(0),U.slice(40,48),new Uint8Array(0))}
  let fk=await aesCbc(key,new Uint8Array(16),ue.slice(0,32),true,true);return async(n,g,d)=>d.length<32?d:aesCbc(fk,d.slice(0,16),d.slice(16),true)}
 const PAD=Uint8Array.from([0x28,0xbf,0x4e,0x5e,0x4e,0x75,0x8a,0x41,0x64,0x00,0x4e,0x56,0xff,0xfa,0x01,0x08,0x2e,0x2e,0x00,0xb6,0xd0,0x68,0x3e,0x80,0x2f,0x0c,0xa9,0xfe,0x64,0x53,0x69,0x7a]);
 let k=MD5(cat(PAD,O.slice(0,32),Uint8Array.from([P&255,P>>>8&255,P>>>16&255,P>>>24&255]),id,R>=4&&!meta?Uint8Array.from([255,255,255,255]):new Uint8Array(0))).slice(0,R==2?5:len);
 if(R>=3)for(let i=0;i<50;i++)k=MD5(k.slice(0,len)).slice(0,len);
 const aes=cfm=='AESV2';
 return async(n,g,d)=>{let ok=MD5(cat(k,Uint8Array.from([n&255,n>>8&255,n>>16&255,g&255,g>>8&255]),aes?Uint8Array.from([0x73,0x41,0x6c,0x54]):new Uint8Array(0))).slice(0,Math.min(k.length+5,16));
  if(aes)return d.length<32?d:aesCbc(ok,d.slice(0,16),d.slice(16),true);return RC4(ok,d)}}
async function hash2B(pw,salt,u){let K=new Uint8Array(await crypto.subtle.digest('SHA-256',cat(pw,salt,u))),i=0,E;
 while(true){let one=cat(pw,K,u),K1=new Uint8Array(one.length*64);for(let j=0;j<64;j++)K1.set(one,j*one.length);E=await aesCbc(K.slice(0,16),K.slice(16,32),K1,false,true);
  let s=0;for(let j=0;j<16;j++)s+=E[j];K=new Uint8Array(await crypto.subtle.digest(['SHA-256','SHA-384','SHA-512'][s%3],E));i++;if(i>=64&&E[E.length-1]<=i-32)break}return K.slice(0,32)}
