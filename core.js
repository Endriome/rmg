// ===================== the rules. The server runs these for accounts. The browser runs the same ones for guests =====================
if(typeof require==='function'&&typeof MATS==='undefined'){Object.assign(globalThis,require('./materials.js'))}
class Oops extends Error{}
const NM=MATS.length,HI=1e6;
// a key is one number for a material and its modification. The first 8 forms are material x 8 + modification, like in the first version. Newer modifications start at a million, so old saves stay right
const matOf=k=>(k>=HI?k-HI:k)>>3,modOf=k=>k>=HI?8+(k-HI&7):k&7,keyOf=(m,d)=>d<8?m*8+d:HI+m*8+d-8,okKey=k=>Number.isInteger(k)&&k>=0&&(k<NM*8||k>=HI&&k<HI+NM*8&&(k-HI&7)<MODS.length-8),ALLK=MATS.flatMap(m=>MODS.map(d=>keyOf(m.id,d.i)));
const rarOf=k=>MATS[matOf(k)].r*MODS[modOf(k)].x,priceOf=k=>Math.max(1,Math.round(1.6*rarOf(k)**.6)),mpOf=k=>Math.max(1,Math.round(rarOf(k)**.55));
const nameOf=k=>(modOf(k)?MODS[modOf(k)].n+' ':'')+MATS[matOf(k)].n,cutOf=k=>MATS[matOf(k)].song||rarOf(k)>=1e6; // cutOf: does it have a cutscene
// Luck: with 1x luck, every material and every modification has exactly the chance printed on it.
// With more luck, every material is that many times likelier, starting from the rarest, and the most common ones are pushed out.
function pick(luck,rnd){let u=rnd(),j=NM-1;for(;j>0;j--){const w=luck*MSUM/MATS[ORDER[j]].r;if(u<w)break;u-=w}let v=rnd()*MSUM,m=MODS.length-1;for(;m>0;m--){const w=1/MODS[m].x;if(v<w)break;v-=w}return keyOf(ORDER[j],m)}
// Rebirths: 50,000, then 5 million, then 500 million... 100 times more each time. Luck becomes 2x, 4x, 6x, 8x...
const rebCost=n=>5e4*100**n,rebX=n=>n?2*n:1;
const LUCK=[[2,'Lucky Pebble',50,1200],[5,'Jade Charm',40,5000],[10,'Sapphire of Chance',30,12000],[25,'Emerald of Fortune',25,28000],[50,'Ruby of Destiny',20,60000],[100,'Opal of Miracles',20,160000],[250,'Black Diamond of Fate',15,420000],[500,'Luck Gemstone',10,750000]].map(([x,n,rolls,cost])=>({id:'l'+x,kind:'luck',x,n,rolls,cost}));
const MPB=[[1.5,'MP Tonic',100,2500],[2,'MP Prism',100,9000],[3,'MP Engine',75,30000],[4,'MP Singularity',50,80000]].map(([x,n,rolls,cost])=>({id:'m'+x,kind:'mp',x,n,rolls,cost}));
const UPS=[['auto','Auto Roller','Rolls for you while the game is open.',[1500]],['hands','Quick Hands','Shorter wait between rolls: 1.7, 1.25, then 0.85 seconds.',[4000,30000,200000]],['charm','Forever Charm','Permanent luck: 1.25x, 1.5x, 2x, then 3x. Multiplies with luck boosters.',[12000,80000,500000,5000000]],['seller','Auto Seller','Sells new finds under a rarity you choose.',[6000]],['merge','Modification Merger','Merge 4 of the same material into 1 of the next modification.',[25000]]].map(([id,n,t,cost])=>({id,kind:'up',n,t,cost}));
const WAIT=[2200,1700,1250,850],CHARM=[1,1.25,1.5,2,3],MAXZ=1e200;
const newAcc=()=>({z:0,rolls:0,best:-1,reb:0,s:{l:{},m:{},u:{},off:0,as:0,v:[]},items:new Map,found:new Uint16Array(NM),next:0});
const topX=o=>Math.max(0,...Object.keys(o).filter(k=>o[k]>0).map(Number));
const luckOf=A=>rebX(A.reb)*CHARM[A.s.u.charm||0]*(A.s.off?1:topX(A.s.l)||1),mpX=A=>A.s.off?1:topX(A.s.m)||1,waitOf=A=>WAIT[A.s.u.hands||0];
const cnt=(v,max)=>{v=Math.floor(Number(v));if(!(v>=1))throw new Oops('Pick how many.');return Math.min(v,max)};
function give(A,k,n,mp){const i=A.items.get(k);if(i){i.n+=n;i.mp+=mp}else A.items.set(k,{n,mp});return k}
function take(A,k,n){const i=okKey(k)&&A.items.get(k);if(!i||i.n<n)throw new Oops('You do not have that many.');const mp=n===i.n?i.mp:Math.round(i.mp*n/i.n);i.n-=n;i.mp-=mp;if(!i.n)A.items.delete(k);return mp}
const find=(A,k)=>{const b=1<<modOf(k),m=matOf(k),old=A.found[m];A.found[m]=old|b;return!(old&b)},isFound=(A,k)=>!!(A.found[matOf(k)]>>modOf(k)&1),canSee=(A,k)=>isFound(A,k)||A.s.v.includes(k);
// does one thing for one player. ch: which stacks changed
function act(A,t,d,rnd,now){const ch=new Set,R={ch};d=d||{};switch(t){
 case'roll':{if(now<A.next)throw new Oops('Too fast.');A.next=now+waitOf(A)-120;const L=luckOf(A),X=mpX(A),k=pick(L,rnd),mp=Math.round(mpOf(k)*X);A.rolls++;if(!A.s.off){const l=topX(A.s.l),m=topX(A.s.m);if(l&&!--A.s.l[l])delete A.s.l[l];if(m&&!--A.s.m[m])delete A.s.m[m]}
  R.k=k;R.mp=mp;R.luck=L;R.fresh=find(A,k);if(A.best<0||rarOf(k)>rarOf(A.best))A.best=k;if(A.s.u.seller&&A.s.as&&rarOf(k)<A.s.as&&!R.fresh){R.sold=priceOf(k);A.z=Math.min(MAXZ,A.z+R.sold);R.mp=0}else{give(A,k,1,mp);ch.add(k)}return R}
 case'sell':{const n=cnt(d.n,1e9);take(A,d.k,n);R.z=priceOf(d.k)*n;A.z=Math.min(MAXZ,A.z+R.z);R.n=n;ch.add(d.k);return R}
 case'bulk':{const max=Number(d.max);if(!(max>1))throw new Oops('Pick a rarity.');R.z=0;R.n=0;for(const[k,i]of[...A.items])if(rarOf(k)<max){const n=i.n-(d.keep?1:0);if(n<1)continue;take(A,k,n);R.z+=priceOf(k)*n;R.n+=n;ch.add(k)}if(!R.n)throw new Oops('Nothing to sell under that rarity.');A.z=Math.min(MAXZ,A.z+R.z);return R}
 case'buy':{const b=[...LUCK,...MPB,...UPS].find(x=>x.id===d.id);if(!b)throw new Oops('That is not for sale.');if(b.kind==='up'){const l=A.s.u[b.id]||0;if(l>=b.cost.length)throw new Oops('You already have it.');if(A.z<b.cost[l])throw new Oops('Not enough Zycons.');A.z-=b.cost[l];A.s.u[b.id]=l+1;return R}const n=cnt(d.n||1,100);if(A.z<b.cost*n)throw new Oops('Not enough Zycons.');A.z-=b.cost*n;const o=b.kind==='luck'?A.s.l:A.s.m;o[b.x]=(o[b.x]||0)+b.rolls*n;return R}
 case'merge':{if(!A.s.u.merge)throw new Oops('Buy the Modification Merger first.');const k=d.k;if(!okKey(k))throw new Oops('Pick a material.');const kn=keyOf(matOf(k),modOf(k)+1);if(modOf(k)===MODS.length-1)throw new Oops('Oblivion is the highest modification.');const n=cnt(d.n||1,1e6),h=A.items.get(k);if(!h||h.n<4*n)throw new Oops('You need 4 of the same one.');const boost=Math.min(4,Math.max(1,h.mp/h.n/mpOf(k)));take(A,k,4*n);give(A,kn,n,Math.round(mpOf(kn)*boost*n));R.k=kn;R.n=n;R.fresh=find(A,kn);if(A.best<0||rarOf(kn)>rarOf(A.best))A.best=kn;ch.add(k);ch.add(kn);return R}
 case'reb':{const c=rebCost(A.reb);if(A.z<c)throw new Oops('Not enough Zycons.');A.z-=c;A.reb++;R.reb=A.reb;return R}
 case'view':{const k=d.k;if(!okKey(k)||!cutOf(k))throw new Oops('That one has no cutscene.');if(canSee(A,k))throw new Oops('You can already watch it.');if(A.s.v.length>4000)throw new Oops('That is a lot of cutscenes. Find some first!');const c=priceOf(k);if(A.z<c)throw new Oops('Not enough Zycons.');A.z-=c;A.s.v.push(k);R.k=k;return R}
 case'set':{if('off'in d)A.s.off=d.off?1:0;if('as'in d){if(!A.s.u.seller)throw new Oops('Buy the Auto Seller first.');const v=Number(d.as);A.s.as=v>1&&v<=1e20?v:0}return R}
 }throw new Oops('Unknown action.')}
// which forms someone has ever had: the first 8 modifications in one part, the newer ones after a dot
const b64=f=>{let s='';for(const b of f)s+=String.fromCharCode(b);return btoa(s)},packFound=f=>b64(f.map(v=>v&255))+'.'+b64(f.map(v=>v>>8)),openFound=s=>{const f=new Uint16Array(NM);String(s||'').split('.').slice(0,2).forEach((p,j)=>{try{const b=atob(p);for(let i=0;i<Math.min(NM,b.length);i++)f[i]|=b.charCodeAt(i)<<8*j}catch{}});return f};
if(typeof module!=='undefined')module.exports={Oops,NM,HI,matOf,modOf,keyOf,ALLK,rarOf,okKey,priceOf,mpOf,nameOf,cutOf,pick,LUCK,MPB,UPS,WAIT,CHARM,MAXZ,newAcc,luckOf,mpX,waitOf,rebCost,rebX,give,take,find,isFound,canSee,act,topX,packFound,openFound};
