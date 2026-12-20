import {randomInt} from 'crypto';
const REFS=['psalm 23','psalm 1','proverbs 3:1-12','matthew 5:1-12','1 corinthians 13','ecclesiastes 3:1-15','philippians 4:4-13','james 1:2-12','romans 12:1-13','psalm 91'];
export const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const norm=w=>w.toLowerCase().replace(/[^a-z]/g,'');
export const letters=norm;
async function passage(){
  try{const ref=REFS[randomInt(REFS.length)];
    const r=await fetch('https://bible-api.com/'+encodeURIComponent(ref)+'?translation=kjv',{signal:AbortSignal.timeout(6000)});
    if(!r.ok)return null;const j=await r.json();
    const verses=(j.verses||[]).map(x=>({n:x.verse,s:String(x.text).replace(/\s+/g,' ').trim()}));
    return verses.length>=5?{ref:j.reference||ref,verses}:null}catch{return null}
}
export async function assign(n){
  const pool=['read','puzzle','copy'].sort(()=>randomInt(3)-1).slice(0,n),out=[];
  for(const t of pool){
    if(t==='puzzle'){out.push({t,done:false,seed:randomInt(1e9)});continue}
    const p=await passage();
    if(p)out.push({t,done:false,seed:randomInt(1e9),active:0,last:0,...p});
    else if(!out.some(x=>x.t==='puzzle'))out.push({t:'puzzle',done:false,seed:randomInt(1e9)});
  }
  return out;
}
export const puzzle=s=>{const R=rng(s);return [0,1,2,3,4].map(()=>{const a=2+Math.floor(R()*18),b=3+Math.floor(R()*17),c=10+Math.floor(R()*90);return{q:`${a} × ${b} + ${c} = ?`,a:String(a*b+c)}})};
export const minRead=x=>Math.min(600,Math.max(90,Math.round(x.verses.map(a=>a.s).join(' ').split(' ').length/200*60)));
export const copyText=x=>{const R=rng(x.seed),v=x.verses,i=Math.floor(R()*(v.length-2));return v.slice(i,i+3).map(a=>a.s).join(' ')};
export function quiz(x){
  const R=rng(x.seed),v=x.verses,words=v.flatMap(a=>a.s.split(' ').map(norm)).filter(Boolean),f={};
  words.forEach(w=>{if(w.length>=3)f[w]=(f[w]||0)+1});
  let c=Object.keys(f).filter(w=>f[w]>=2&&f[w]<=5);if(!c.length)c=Object.keys(f).filter(w=>f[w]>=2);
  const w=c.length?c[Math.floor(R()*c.length)]:'and',i=Math.floor(R()*v.length);let j=Math.floor(R()*v.length);if(j===i)j=(j+1)%v.length;
  const first=a=>norm(a.s.split(' ')[0]),last=a=>norm(a.s.split(' ').filter(norm).pop());
  return [{q:`How many times does the word "${w}" appear in the passage (ignoring punctuation and capitals)?`,a:String(words.filter(x=>x===w).length)},
    {q:`What is the first word of verse ${v[i].n}?`,a:first(v[i])},{q:`What is the last word of verse ${v[j].n}?`,a:last(v[j])}];
}
